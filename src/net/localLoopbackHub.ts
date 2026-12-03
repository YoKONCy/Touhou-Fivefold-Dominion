/**
 * 内存双端模拟联机房间中心（100% 遵循 v1 WebSocket 协议）
 *
 * 用途：
 * 1. 作为 Go 服务端的精确行为参考实现，保证客户端联机协议、定序广播、状态指纹校验与断线重连重演全链路可测；
 * 2. 在 Vitest 自动化测试中驱动双客户端完整对局、断线重连与不同步告警验证。
 */

import { validateAndApplyDeploymentSlots } from '@core/combatEngine';
import type { SideId } from '@core/types';
import { buildFactionArmySlots, TOUHOU_CATALOG } from '@data/battlePresets';
import { buildShrineNightBattleMap, SHRINE_FIELD_PROJECTION } from '@data/definitions';
import {
  ONLINE_PROTOCOL_VERSION,
  type BalancePreset,
  type ClientMessage,
  type DeploymentPlacement,
  type HeroBuildSnapshot,
  type OnlineDeploymentDraft,
  type OnlineMatchConfig,
  type OnlinePlayerSlot,
  type OnlineRoomSnapshot,
  type SequencedCommand,
  type ServerMessage,
} from './protocol';
import type { RealtimeTransport, TransportState } from './transport';

interface InternalPlayer {
  playerId: string;
  resumeToken: string;
  roomCode: string;
  side: SideId;
  transport: LoopbackTransport | null;
}

interface InternalDeploymentSubmission {
  placements: DeploymentPlacement[];
  heroBuild?: HeroBuildSnapshot;
}

interface InternalRoom {
  roomCode: string;
  status: 'lobby' | 'deploying' | 'playing' | 'finished';
  balancePreset: BalancePreset;
  hostPlayerId: string;
  slots: Record<SideId, OnlinePlayerSlot | null>;
  deploymentDraft?: OnlineDeploymentDraft;
  deploymentSubmissions: Partial<Record<SideId, InternalDeploymentSubmission>>;
  matchConfig?: OnlineMatchConfig;
  history: SequencedCommand[];
  hashesBySeq: Map<number, Partial<Record<SideId, string>>>;
  rematchVotes: Set<SideId>;
}

/** 单客户端对应的内存回环传输实例 */
export class LoopbackTransport implements RealtimeTransport {
  private state: TransportState = 'disconnected';
  private readonly messageHandlers = new Set<(msg: ServerMessage) => void>();
  private readonly stateHandlers = new Set<(state: TransportState, detail?: string) => void>();

  constructor(private readonly hub: LocalLoopbackRoomHub) {}

  getState(): TransportState {
    return this.state;
  }

  onMessage(handler: (message: ServerMessage) => void): () => void {
    this.messageHandlers.add(handler);
    return () => this.messageHandlers.delete(handler);
  }

  onStateChange(handler: (state: TransportState, detail?: string) => void): () => void {
    this.stateHandlers.add(handler);
    return () => this.stateHandlers.delete(handler);
  }

  private setState(next: TransportState, detail?: string): void {
    this.state = next;
    for (const h of this.stateHandlers) h(next, detail);
  }

  async connect(_url: string): Promise<void> {
    this.setState('connecting');
    this.hub.registerTransport(this);
    this.setState('connected');
  }

  send(message: ClientMessage): void {
    if (this.state !== 'connected') {
      throw new Error('回环连接尚未建立');
    }
    this.hub.handleClientMessage(this, message);
  }

  close(_code = 1000, reason = '主动断开'): void {
    if (this.state === 'disconnected') return;
    this.hub.handleTransportClosed(this);
    this.setState('disconnected', reason);
  }

  /** 测试辅助：模拟网络意外掉线（触发断线状态与重连逻辑） */
  simulateNetworkDrop(): void {
    if (this.state === 'disconnected') return;
    this.hub.handleTransportClosed(this);
    this.setState('disconnected', '模拟网络意外断开');
  }

  /** @internal 供 Hub 下发服务端消息 */
  deliver(message: ServerMessage): void {
    if (this.state !== 'connected') return;
    const copy = structuredClone(message);
    for (const h of this.messageHandlers) h(copy);
  }
}

/** 内存双端模拟房间中心（与 Go 服务端协议严格一致） */
export class LocalLoopbackRoomHub {
  private readonly rooms = new Map<string, InternalRoom>();
  private readonly transportToPlayer = new Map<LoopbackTransport, InternalPlayer>();
  private readonly playersById = new Map<string, InternalPlayer>();
  private readonly validationMap = buildShrineNightBattleMap();
  private seqSeedCounter = 1000;
  private fixedSeed: number | null;

  constructor(fixedSeed?: number) {
    this.fixedSeed = fixedSeed ?? null;
  }

  createTransport(): LoopbackTransport {
    return new LoopbackTransport(this);
  }

  registerTransport(_transport: LoopbackTransport): void {
    // 连接登记占位，正式入房时绑定玩家身份
  }

  private nextId(prefix: string): string {
    this.seqSeedCounter += 1;
    return `${prefix}_${this.seqSeedCounter}`;
  }

  private generateRoomCode(): string {
    for (let i = 0; i < 32; i += 1) {
      const code = String(100000 + ((this.seqSeedCounter * 7919 + i * 104729) % 900000));
      this.seqSeedCounter += 1;
      if (!this.rooms.has(code)) return code;
    }
    return String(Date.now()).slice(-6);
  }

  private toSnapshot(room: InternalRoom): OnlineRoomSnapshot {
    return structuredClone({
      roomCode: room.roomCode,
      status: room.status,
      balancePreset: room.balancePreset,
      hostPlayerId: room.hostPlayerId,
      slots: room.slots,
      deploymentDraft: room.deploymentDraft,
      matchConfig: room.matchConfig,
      lastSeq: room.history.length,
    });
  }

  private broadcastToRoom(room: InternalRoom, message: ServerMessage): void {
    for (const side of ['left', 'right'] as const) {
      const slot = room.slots[side];
      if (!slot) continue;
      const player = this.playersById.get(slot.playerId);
      player?.transport?.deliver(message);
    }
  }

  /** 双方在大厅准备就绪或达成再来一局共识后，进入战前暗摆位布阵阶段 */
  private startDeployment(room: InternalRoom): void {
    const left = room.slots.left;
    const right = room.slots.right;
    if (!left || !right) return;
    left.deploymentLocked = false;
    right.deploymentLocked = false;
    const draft: OnlineDeploymentDraft = {
      roomCode: room.roomCode,
      balancePreset: room.balancePreset,
      left: {
        faction: left.faction,
        lineup: left.lineup,
        nickname: left.nickname,
      },
      right: {
        faction: right.faction,
        lineup: right.lineup,
        nickname: right.nickname,
      },
    };
    room.status = 'deploying';
    room.deploymentDraft = draft;
    room.deploymentSubmissions = {};
    room.matchConfig = undefined;
    room.history = [];
    room.hashesBySeq.clear();
    room.rematchVotes.clear();
    this.broadcastToRoom(room, {
      type: 'deployment_started',
      room: this.toSnapshot(room),
      draft: structuredClone(draft),
    });
  }

  private startMatch(room: InternalRoom): void {
    const left = room.slots.left;
    const right = room.slots.right;
    if (!left || !right) return;
    const seed = this.fixedSeed !== null ? this.fixedSeed : ((Date.now() ^ (this.seqSeedCounter * 2654435761)) >>> 0);
    if (this.fixedSeed !== null) {
      this.fixedSeed = (this.fixedSeed + 17) >>> 0;
    }
    const leftSub = room.deploymentSubmissions.left;
    const rightSub = room.deploymentSubmissions.right;
    const matchConfig: OnlineMatchConfig = {
      roomCode: room.roomCode,
      matchId: this.nextId('match'),
      seed,
      balancePreset: room.balancePreset,
      left: {
        faction: left.faction,
        lineup: left.lineup,
        placements: leftSub?.placements ? structuredClone(leftSub.placements) : undefined,
        heroBuild: leftSub?.heroBuild ? structuredClone(leftSub.heroBuild) : left.heroBuild,
      },
      right: {
        faction: right.faction,
        lineup: right.lineup,
        placements: rightSub?.placements ? structuredClone(rightSub.placements) : undefined,
        heroBuild: rightSub?.heroBuild ? structuredClone(rightSub.heroBuild) : right.heroBuild,
      },
    };
    left.deploymentLocked = false;
    right.deploymentLocked = false;
    room.status = 'playing';
    room.deploymentDraft = undefined;
    room.deploymentSubmissions = {};
    room.matchConfig = matchConfig;
    room.history = [];
    room.hashesBySeq.clear();
    room.rematchVotes.clear();
    this.broadcastToRoom(room, {
      type: 'match_started',
      room: this.toSnapshot(room),
      matchConfig: structuredClone(matchConfig),
    });
  }

  handleTransportClosed(transport: LoopbackTransport): void {
    const player = this.transportToPlayer.get(transport);
    if (!player) return;
    this.transportToPlayer.delete(transport);
    if (player.transport === transport) {
      player.transport = null;
    }
    const room = this.rooms.get(player.roomCode);
    if (!room) return;
    const slot = room.slots[player.side];
    if (slot && slot.playerId === player.playerId) {
      slot.connected = false;
      this.broadcastToRoom(room, { type: 'room_updated', room: this.toSnapshot(room) });
    }
  }

  handleClientMessage(transport: LoopbackTransport, msg: ClientMessage): void {
    if (msg.type === 'ping') {
      transport.deliver({ type: 'pong', ts: msg.ts, serverTs: Date.now() });
      return;
    }

    if (msg.type === 'create_room') {
      if (msg.protocolVersion !== ONLINE_PROTOCOL_VERSION) {
        transport.deliver({ type: 'error', code: 'PROTOCOL_MISMATCH', message: '客户端协议版本与服务端不一致' });
        return;
      }
      const roomCode = this.generateRoomCode();
      const playerId = this.nextId('p');
      const resumeToken = this.nextId('tok');
      const slot: OnlinePlayerSlot = {
        side: 'left',
        playerId,
        nickname: msg.nickname.trim() || '阵营A玩家',
        faction: msg.faction,
        lineup: msg.lineup,
        ready: false,
        connected: true,
      };
      const room: InternalRoom = {
        roomCode,
        status: 'lobby',
        balancePreset: msg.balancePreset,
        hostPlayerId: playerId,
        slots: { left: slot, right: null },
        deploymentSubmissions: {},
        history: [],
        hashesBySeq: new Map(),
        rematchVotes: new Set(),
      };
      const player: InternalPlayer = { playerId, resumeToken, roomCode, side: 'left', transport };
      this.rooms.set(roomCode, room);
      this.playersById.set(playerId, player);
      this.transportToPlayer.set(transport, player);
      transport.deliver({
        type: 'room_joined',
        playerId,
        side: 'left',
        resumeToken,
        room: this.toSnapshot(room),
      });
      return;
    }

    if (msg.type === 'join_room') {
      if (msg.protocolVersion !== ONLINE_PROTOCOL_VERSION) {
        transport.deliver({ type: 'error', code: 'PROTOCOL_MISMATCH', message: '客户端协议版本与服务端不一致' });
        return;
      }
      const room = this.rooms.get(msg.roomCode.trim());
      if (!room) {
        transport.deliver({ type: 'error', code: 'ROOM_NOT_FOUND', message: '未找到对应房间号，请检查后重试' });
        return;
      }
      const freeSide: SideId | null = !room.slots.left ? 'left' : !room.slots.right ? 'right' : null;
      if (!freeSide || room.status !== 'lobby') {
        transport.deliver({ type: 'error', code: 'ROOM_FULL', message: '该房间已满员或对局已经开始' });
        return;
      }
      const playerId = this.nextId('p');
      const resumeToken = this.nextId('tok');
      room.slots[freeSide] = {
        side: freeSide,
        playerId,
        nickname: msg.nickname.trim() || (freeSide === 'left' ? '阵营A玩家' : '阵营B玩家'),
        faction: msg.faction,
        lineup: msg.lineup,
        ready: false,
        connected: true,
      };
      const player: InternalPlayer = { playerId, resumeToken, roomCode: room.roomCode, side: freeSide, transport };
      this.playersById.set(playerId, player);
      this.transportToPlayer.set(transport, player);
      const snap = this.toSnapshot(room);
      transport.deliver({
        type: 'room_joined',
        playerId,
        side: freeSide,
        resumeToken,
        room: snap,
      });
      this.broadcastToRoom(room, { type: 'room_updated', room: snap });
      return;
    }

    if (msg.type === 'reconnect_room') {
      const room = this.rooms.get(msg.roomCode.trim());
      const player = this.playersById.get(msg.playerId);
      if (!room || !player || player.roomCode !== room.roomCode || player.resumeToken !== msg.resumeToken) {
        transport.deliver({ type: 'error', code: 'RESUME_FAILED', message: '断线重连凭据已失效或房间已关闭' });
        return;
      }
      if (player.transport && player.transport !== transport) {
        this.transportToPlayer.delete(player.transport);
      }
      player.transport = transport;
      this.transportToPlayer.set(transport, player);
      const slot = room.slots[player.side];
      if (slot) slot.connected = true;
      const snap = this.toSnapshot(room);
      transport.deliver({
        type: 'room_joined',
        playerId: player.playerId,
        side: player.side,
        resumeToken: player.resumeToken,
        room: snap,
      });
      if (room.status === 'deploying' && room.deploymentDraft) {
        transport.deliver({
          type: 'deployment_started',
          room: snap,
          draft: structuredClone(room.deploymentDraft),
        });
      } else if (room.matchConfig) {
        transport.deliver({
          type: 'sync_snapshot',
          room: snap,
          matchConfig: structuredClone(room.matchConfig),
          history: structuredClone(room.history),
        });
      }
      this.broadcastToRoom(room, { type: 'room_updated', room: snap });
      return;
    }

    const player = this.transportToPlayer.get(transport);
    if (!player) {
      transport.deliver({ type: 'error', code: 'NOT_IN_ROOM', message: '尚未加入任何联机房间' });
      return;
    }
    const room = this.rooms.get(player.roomCode);
    if (!room) {
      transport.deliver({ type: 'error', code: 'ROOM_NOT_FOUND', message: '房间已不存在' });
      return;
    }

    if (msg.type === 'leave_room') {
      this.transportToPlayer.delete(transport);
      this.playersById.delete(player.playerId);
      room.slots[player.side] = null;
      if (!room.slots.left && !room.slots.right) {
        this.rooms.delete(room.roomCode);
      } else {
        const remaining = room.slots.left ?? room.slots.right;
        if (remaining && room.hostPlayerId === player.playerId) {
          room.hostPlayerId = remaining.playerId;
        }
        if ((room.status === 'lobby' || room.status === 'deploying') && remaining) {
          room.status = 'lobby';
          room.deploymentDraft = undefined;
          room.deploymentSubmissions = {};
          remaining.ready = false;
          remaining.deploymentLocked = false;
        }
        this.broadcastToRoom(room, { type: 'room_updated', room: this.toSnapshot(room) });
      }
      return;
    }

    if (msg.type === 'update_setup') {
      if (room.status !== 'lobby' && room.status !== 'deploying') {
        transport.deliver({ type: 'error', code: 'INVALID_PHASE', message: '正式开战后无法修改阵容配置' });
        return;
      }
      const slot = room.slots[player.side];
      if (!slot) return;
      if (msg.faction) slot.faction = msg.faction;
      if (msg.lineup) slot.lineup = msg.lineup;
      if (msg.heroBuild !== undefined) slot.heroBuild = msg.heroBuild;
      if (msg.balancePreset && room.hostPlayerId === player.playerId) {
        room.balancePreset = msg.balancePreset;
      }
      if (room.status === 'lobby') {
        // 大厅配置变动后重置该方准备态，避免对手没看清配置就进入布阵
        slot.ready = false;
      } else if (room.status === 'deploying') {
        // 战术布阵期开战前允许临时换阵：实时更新明牌草稿并解除双方锁定以防偷换阵容
        if (room.deploymentDraft) {
          room.deploymentDraft.balancePreset = room.balancePreset;
          if (room.slots.left) {
            room.deploymentDraft.left = {
              faction: room.slots.left.faction,
              lineup: room.slots.left.lineup,
              nickname: room.slots.left.nickname,
            };
          }
          if (room.slots.right) {
            room.deploymentDraft.right = {
              faction: room.slots.right.faction,
              lineup: room.slots.right.lineup,
              nickname: room.slots.right.nickname,
            };
          }
        }
        room.deploymentSubmissions = {};
        if (room.slots.left) room.slots.left.deploymentLocked = false;
        if (room.slots.right) room.slots.right.deploymentLocked = false;
      }
      this.broadcastToRoom(room, { type: 'room_updated', room: this.toSnapshot(room) });
      return;
    }

    if (msg.type === 'set_ready') {
      if (room.status !== 'lobby') return;
      const slot = room.slots[player.side];
      if (!slot) return;
      slot.ready = msg.ready;
      this.broadcastToRoom(room, { type: 'room_updated', room: this.toSnapshot(room) });
      if (room.slots.left?.ready && room.slots.right?.ready) {
        this.startDeployment(room);
      }
      return;
    }

    if (msg.type === 'submit_deployment') {
      if (room.status !== 'deploying' || !room.deploymentDraft) {
        transport.deliver({
          type: 'error',
          code: 'INVALID_PHASE',
          message: '当前房间未处于战术布阵阶段',
        });
        return;
      }
      const slot = room.slots[player.side];
      if (!slot) return;
      const defaultSlots = buildFactionArmySlots(slot.faction, player.side, slot.lineup);
      const checked = validateAndApplyDeploymentSlots({
        tiles: this.validationMap.tiles,
        defaultSlots,
        placements: msg.placements,
        side: player.side,
        catalog: TOUHOU_CATALOG,
        projection: SHRINE_FIELD_PROJECTION,
      });
      if (!checked.ok) {
        transport.deliver({
          type: 'error',
          code: 'INVALID_DEPLOYMENT',
          message: `布阵方案未通过校验：${checked.reason ?? '站位不合法'}`,
        });
        return;
      }
      room.deploymentSubmissions[player.side] = {
        placements: structuredClone(msg.placements),
        heroBuild: msg.heroBuild ? structuredClone(msg.heroBuild) : undefined,
      };
      slot.deploymentLocked = true;
      this.broadcastToRoom(room, { type: 'room_updated', room: this.toSnapshot(room) });
      if (room.deploymentSubmissions.left && room.deploymentSubmissions.right) {
        this.startMatch(room);
      }
      return;
    }

    if (msg.type === 'unlock_deployment') {
      if (room.status !== 'deploying') return;
      const slot = room.slots[player.side];
      if (!slot) return;
      delete room.deploymentSubmissions[player.side];
      slot.deploymentLocked = false;
      this.broadcastToRoom(room, { type: 'room_updated', room: this.toSnapshot(room) });
      return;
    }

    if (msg.type === 'submit_command') {
      if (room.status !== 'playing' || !room.matchConfig) {
        transport.deliver({
          type: 'error',
          code: 'NOT_PLAYING',
          message: '当前房间未在对局中',
          clientReqId: msg.clientReqId,
        });
        return;
      }
      if (msg.command.type === 'SURRENDER' && msg.command.side !== player.side) {
        transport.deliver({
          type: 'error',
          code: 'INVALID_COMMAND',
          message: '投降指令阵营归属不合法',
          clientReqId: msg.clientReqId,
        });
        return;
      }
      const nextSeq = room.history.length + 1;
      if (msg.expectedSeq !== nextSeq) {
        transport.deliver({
          type: 'error',
          code: 'SEQ_MISMATCH',
          message: `指令序号不匹配（期望 #${nextSeq}，收到 #${msg.expectedSeq}），请同步最新战局`,
          clientReqId: msg.clientReqId,
        });
        return;
      }
      const entry: SequencedCommand = {
        seq: nextSeq,
        side: player.side,
        command: structuredClone(msg.command),
      };
      room.history.push(entry);
      for (const side of ['left', 'right'] as const) {
        const slot = room.slots[side];
        if (!slot) continue;
        const targetPlayer = this.playersById.get(slot.playerId);
        targetPlayer?.transport?.deliver({
          type: 'command_broadcast',
          entry: structuredClone(entry),
          clientReqId: side === player.side ? msg.clientReqId : undefined,
        });
      }
      return;
    }

    if (msg.type === 'sync_hash') {
      const bucket = room.hashesBySeq.get(msg.seq) ?? {};
      bucket[player.side] = msg.stateHash;
      room.hashesBySeq.set(msg.seq, bucket);
      if (bucket.left && bucket.right && bucket.left !== bucket.right) {
        for (const side of ['left', 'right'] as const) {
          const slot = room.slots[side];
          if (!slot) continue;
          const targetPlayer = this.playersById.get(slot.playerId);
          targetPlayer?.transport?.deliver({
            type: 'desync_detected',
            seq: msg.seq,
            localHash: side === 'left' ? bucket.left : bucket.right,
            peerHash: side === 'left' ? bucket.right : bucket.left,
          });
        }
      }
      return;
    }

    if (msg.type === 'request_sync') {
      if (!room.matchConfig) return;
      transport.deliver({
        type: 'sync_snapshot',
        room: this.toSnapshot(room),
        matchConfig: structuredClone(room.matchConfig),
        history: structuredClone(room.history),
      });
      return;
    }

    if (msg.type === 'request_rematch') {
      if (!room.slots.left || !room.slots.right) return;
      room.rematchVotes.add(player.side);
      this.broadcastToRoom(room, { type: 'rematch_requested', bySide: player.side });
      if (room.rematchVotes.has('left') && room.rematchVotes.has('right')) {
        this.startDeployment(room);
      }
    }
  }
}
