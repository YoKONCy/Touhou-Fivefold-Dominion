/**
 * 客户端联机房间与指令同步会话管理器
 *
 * 职责：
 * - 管理服务器地址、玩家昵称与断线重连凭据的本地持久化；
 * - 驱动心跳 Ping / RTT 延迟统计与指数退避自动重连；
 * - 维护房间快照、己方阵营身份、在途指令去重与不同步诊断态；
 * - 通过清晰回调将 match_started / command_broadcast / sync_snapshot 交给战斗状态桥消费。
 */

import type { CombatCommand, SideId } from '@core/types';
import type { LineupVariant, PlayableFactionId } from '@data/battlePresets';
import {
  ONLINE_PROTOCOL_VERSION,
  type BalancePreset,
  type DeploymentPlacement,
  type DesyncReport,
  type HeroBuildSnapshot,
  type LobbyChatMessage,
  type LobbySnapshot,
  type OnlineDeploymentDraft,
  type OnlineMatchConfig,
  type OnlineRoomSnapshot,
  type SequencedCommand,
  type ServerMessage,
  type StoredResumeCredentials,
} from './protocol';
import {
  normalizeServerUrl,
  resolveDefaultOnlineServerUrl,
  WebSocketTransport,
  type RealtimeTransport,
  type TransportState,
} from './transport';

const STORAGE_SERVER_URL = 'touhou_h4_online_server_url';
const STORAGE_NICKNAME = 'touhou_h4_online_nickname';
const SESSION_RESUME_KEY = 'touhou_h4_online_resume';

/** 供 Vue UI 订阅的只读联机会话视图快照 */
export interface OnlineSessionView {
  serverUrl: string;
  /** 是否正使用用户自定义的联机节点地址（非默认官方地址） */
  isCustomServerUrl: boolean;
  nickname: string;
  transportState: TransportState;
  connectionDetail: string | null;
  latencyMs: number | null;
  playerId: string | null;
  localSide: SideId | null;
  room: OnlineRoomSnapshot | null;
  /** 全服联机大厅实时快照（在线人数、匹配人数、公开房列表） */
  lobby: LobbySnapshot | null;
  /** 大厅公屏约战聊天记录 */
  lobbyChat: LobbyChatMessage[];
  /** 一键快速匹配队列状态 */
  matchmaking: {
    queued: boolean;
    balancePreset: BalancePreset | null;
    queueCount: number;
  };
  pendingReqId: string | null;
  rematchRequestedBySide: SideId | null;
  desync: DesyncReport | null;
  lastError: string | null;
  savedResume: StoredResumeCredentials | null;
}

/** 会话层向战斗状态桥抛出的关键同步事件 */
export interface OnlineSessionCallbacks {
  onViewChanged?: (view: OnlineSessionView) => void;
  onDeploymentStarted?: (draft: OnlineDeploymentDraft, localSide: SideId) => void;
  onMatchStarted?: (config: OnlineMatchConfig, localSide: SideId) => void;
  onCommandBroadcast?: (entry: SequencedCommand, isLocalAck: boolean) => void;
  onSyncSnapshot?: (config: OnlineMatchConfig, localSide: SideId, history: SequencedCommand[]) => void;
  onDesyncDetected?: (report: DesyncReport) => void;
  onRematchRequested?: (bySide: SideId) => void;
  onLobbyChatMessage?: (message: LobbyChatMessage) => void;
  onMatchmakingMatched?: (roomCode: string) => void;
  onServerError?: (code: string, message: string) => void;
}

export interface OnlineSessionOptions {
  transportFactory?: () => RealtimeTransport;
  enablePersistence?: boolean;
  heartbeatIntervalMs?: number;
  maxAutoReconnectAttempts?: number;
}

function safeStorageGet(storage: Storage | undefined, key: string): string | null {
  try {
    return storage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

function safeStorageSet(storage: Storage | undefined, key: string, value: string | null): void {
  try {
    if (!storage) return;
    if (value === null) storage.removeItem(key);
    else storage.setItem(key, value);
  } catch {
    // 隐私模式或无存储环境静默降级
  }
}

export class OnlineSessionClient {
  private readonly transportFactory: () => RealtimeTransport;
  private readonly enablePersistence: boolean;
  private readonly heartbeatIntervalMs: number;
  private readonly maxAutoReconnectAttempts: number;
  private transport: RealtimeTransport | null = null;
  private unsubMessage: (() => void) | null = null;
  private unsubState: (() => void) | null = null;
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectAttempts = 0;
  private manualDisconnect = false;
  private reqCounter = 0;
  private lastAppliedSeq = 0;
  private callbacks: OnlineSessionCallbacks = {};

  private serverUrl: string;
  private nickname: string;
  private transportState: TransportState = 'disconnected';
  private connectionDetail: string | null = null;
  private latencyMs: number | null = null;
  private playerId: string | null = null;
  private localSide: SideId | null = null;
  private resumeToken: string | null = null;
  private room: OnlineRoomSnapshot | null = null;
  private lobby: LobbySnapshot | null = null;
  private lobbyChat: LobbyChatMessage[] = [];
  private matchmaking: {
    queued: boolean;
    balancePreset: BalancePreset | null;
    queueCount: number;
  } = {
    queued: false,
    balancePreset: null,
    queueCount: 0,
  };
  private pendingReqId: string | null = null;
  private rematchRequestedBySide: SideId | null = null;
  private desync: DesyncReport | null = null;
  private lastError: string | null = null;
  private savedResume: StoredResumeCredentials | null = null;

  constructor(options: OnlineSessionOptions = {}) {
    this.transportFactory = options.transportFactory ?? (() => new WebSocketTransport());
    this.enablePersistence = options.enablePersistence ?? (typeof window !== 'undefined');
    this.heartbeatIntervalMs = options.heartbeatIntervalMs ?? 15000;
    this.maxAutoReconnectAttempts = options.maxAutoReconnectAttempts ?? 5;

    const local = this.enablePersistence && typeof window !== 'undefined' ? window.localStorage : undefined;
    const session = this.enablePersistence && typeof window !== 'undefined' ? window.sessionStorage : undefined;

    this.serverUrl = safeStorageGet(local, STORAGE_SERVER_URL) || resolveDefaultOnlineServerUrl();
    this.nickname = safeStorageGet(local, STORAGE_NICKNAME) || '幻想乡棋手';
    const savedRaw = safeStorageGet(session, SESSION_RESUME_KEY);
    if (savedRaw) {
      try {
        const parsed = JSON.parse(savedRaw) as StoredResumeCredentials;
        if (parsed?.roomCode && parsed?.playerId && parsed?.resumeToken) {
          this.savedResume = parsed;
        }
      } catch {
        safeStorageSet(session, SESSION_RESUME_KEY, null);
      }
    }
  }

  setCallbacks(callbacks: OnlineSessionCallbacks): void {
    this.callbacks = callbacks;
  }

  getView(): OnlineSessionView {
    const defaultUrl = normalizeServerUrl(resolveDefaultOnlineServerUrl());
    const currentUrl = normalizeServerUrl(this.serverUrl);
    return {
      serverUrl: this.serverUrl,
      isCustomServerUrl: currentUrl !== defaultUrl,
      nickname: this.nickname,
      transportState: this.transportState,
      connectionDetail: this.connectionDetail,
      latencyMs: this.latencyMs,
      playerId: this.playerId,
      localSide: this.localSide,
      room: this.room,
      lobby: this.lobby,
      lobbyChat: this.lobbyChat,
      matchmaking: { ...this.matchmaking },
      pendingReqId: this.pendingReqId,
      rematchRequestedBySide: this.rematchRequestedBySide,
      desync: this.desync,
      lastError: this.lastError,
      savedResume: this.savedResume,
    };
  }

  private emitView(): void {
    this.callbacks.onViewChanged?.(this.getView());
  }

  setServerUrl(url: string): void {
    const nextUrl = normalizeServerUrl(url);
    const changed = nextUrl !== this.serverUrl;
    this.serverUrl = nextUrl;
    if (this.enablePersistence && typeof window !== 'undefined') {
      const defaultUrl = normalizeServerUrl(resolveDefaultOnlineServerUrl());
      safeStorageSet(window.localStorage, STORAGE_SERVER_URL, nextUrl === defaultUrl ? null : nextUrl);
    }
    if (changed && this.transport && !this.room) {
      this.manualDisconnect = true;
      this.detachTransport(true);
      this.transportState = 'disconnected';
      this.connectionDetail = null;
      this.latencyMs = null;
      this.lobby = null;
      this.lobbyChat = [];
      this.matchmaking = { queued: false, balancePreset: null, queueCount: 0 };
    }
    this.emitView();
  }

  /** 恢复使用默认官方联机节点地址 */
  resetServerUrlToDefault(): void {
    this.setServerUrl(resolveDefaultOnlineServerUrl());
  }

  setNickname(name: string): void {
    this.nickname = name.trim().slice(0, 16) || '幻想乡棋手';
    if (this.enablePersistence && typeof window !== 'undefined') {
      safeStorageSet(window.localStorage, STORAGE_NICKNAME, this.nickname);
    }
    this.emitView();
  }

  setLastAppliedSeq(seq: number): void {
    this.lastAppliedSeq = Math.max(0, seq);
  }

  private persistResume(): void {
    if (!this.enablePersistence || typeof window === 'undefined') return;
    if (this.room && this.playerId && this.resumeToken && this.localSide) {
      const creds: StoredResumeCredentials = {
        serverUrl: this.serverUrl,
        roomCode: this.room.roomCode,
        playerId: this.playerId,
        side: this.localSide,
        resumeToken: this.resumeToken,
        nickname: this.nickname,
      };
      this.savedResume = creds;
      safeStorageSet(window.sessionStorage, SESSION_RESUME_KEY, JSON.stringify(creds));
    } else {
      this.savedResume = null;
      safeStorageSet(window.sessionStorage, SESSION_RESUME_KEY, null);
    }
  }

  private clearTimers(): void {
    if (this.heartbeatTimer !== null) {
      globalThis.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    if (this.reconnectTimer !== null) {
      globalThis.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private startHeartbeat(): void {
    if (this.heartbeatTimer !== null) {
      globalThis.clearInterval(this.heartbeatTimer);
    }
    if (this.heartbeatIntervalMs <= 0) return;
    this.heartbeatTimer = globalThis.setInterval(() => {
      if (this.transport?.getState() === 'connected') {
        try {
          this.transport.send({ type: 'ping', ts: Date.now() });
        } catch {
          // 忽略发送瞬间断连
        }
      }
    }, this.heartbeatIntervalMs);
  }

  private async ensureConnected(urlOverride?: string): Promise<RealtimeTransport> {
    if (urlOverride) {
      const normalized = normalizeServerUrl(urlOverride);
      if (normalized !== this.serverUrl && this.transport) {
        this.detachTransport(true);
      }
      this.setServerUrl(normalized);
    }
    if (this.transport && this.transport.getState() === 'connected') {
      return this.transport;
    }
    this.manualDisconnect = false;
    this.lastError = null;
    this.detachTransport(false);

    const transport = this.transportFactory();
    this.transport = transport;
    this.unsubMessage = transport.onMessage((msg) => this.handleServerMessage(msg));
    this.unsubState = transport.onStateChange((state, detail) => this.handleTransportState(state, detail));

    await transport.connect(this.serverUrl);
    this.reconnectAttempts = 0;
    this.startHeartbeat();
    // 建连后立刻发一次 ping 测算延迟
    try {
      transport.send({ type: 'ping', ts: Date.now() });
    } catch {
      // 忽略
    }
    return transport;
  }

  private detachTransport(closeSocket: boolean): void {
    this.clearTimers();
    this.unsubMessage?.();
    this.unsubState?.();
    this.unsubMessage = null;
    this.unsubState = null;
    if (closeSocket && this.transport) {
      this.transport.close(1000, '会话关闭');
    }
    this.transport = null;
  }

  private handleTransportState(state: TransportState, detail?: string): void {
    this.transportState = state;
    this.connectionDetail = detail ?? null;
    if (state === 'disconnected') {
      this.pendingReqId = null;
      this.latencyMs = null;
      this.matchmaking = { queued: false, balancePreset: null, queueCount: 0 };
      // 若仍处于活跃房间且非用户主动退出，则触发指数退避自动重连
      if (!this.manualDisconnect && this.room && this.playerId && this.resumeToken) {
        this.scheduleAutoReconnect();
      }
    }
    this.emitView();
  }

  private scheduleAutoReconnect(): void {
    if (this.reconnectTimer !== null) return;
    if (this.reconnectAttempts >= this.maxAutoReconnectAttempts) {
      this.lastError = '多次自动重连失败，请点击「重新连接」手动重试';
      this.emitView();
      return;
    }
    this.reconnectAttempts += 1;
    const delayMs = Math.min(8000, 1000 * 2 ** (this.reconnectAttempts - 1));
    this.transportState = 'reconnecting';
    this.connectionDetail = `连接中断，${Math.round(delayMs / 1000)} 秒后第 ${this.reconnectAttempts} 次自动重连…`;
    this.emitView();

    this.reconnectTimer = globalThis.setTimeout(() => {
      this.reconnectTimer = null;
      void this.reconnect().catch(() => {
        if (!this.manualDisconnect && this.room) {
          this.scheduleAutoReconnect();
        }
      });
    }, delayMs);
  }

  private handleServerMessage(msg: ServerMessage): void {
    switch (msg.type) {
      case 'pong': {
        this.latencyMs = Math.max(1, Date.now() - msg.ts);
        this.emitView();
        return;
      }
      case 'lobby_snapshot': {
        this.lobby = msg.lobby;
        if (Array.isArray(msg.lobby.recentChat)) {
          this.lobbyChat = msg.lobby.recentChat.slice(-30);
        }
        this.matchmaking = {
          ...this.matchmaking,
          queueCount: msg.lobby.queueCount,
        };
        this.emitView();
        return;
      }
      case 'matchmaking_status': {
        this.matchmaking = {
          queued: msg.queued,
          balancePreset: msg.queued ? (msg.balancePreset ?? this.matchmaking.balancePreset) : null,
          queueCount: msg.queueCount,
        };
        this.emitView();
        if (msg.matchedRoomCode) {
          this.callbacks.onMatchmakingMatched?.(msg.matchedRoomCode);
        }
        return;
      }
      case 'lobby_chat_message': {
        if (this.lobbyChat.every((item) => item.id !== msg.message.id)) {
          this.lobbyChat = [...this.lobbyChat, msg.message].slice(-30);
        }
        this.emitView();
        this.callbacks.onLobbyChatMessage?.(msg.message);
        return;
      }
      case 'room_joined': {
        this.playerId = msg.playerId;
        this.localSide = msg.side;
        this.resumeToken = msg.resumeToken;
        this.room = msg.room;
        this.matchmaking = {
          queued: false,
          balancePreset: null,
          queueCount: this.matchmaking.queueCount,
        };
        this.lastError = null;
        this.desync = null;
        this.persistResume();
        this.emitView();
        return;
      }
      case 'room_updated': {
        this.room = msg.room;
        this.emitView();
        return;
      }
      case 'deployment_started': {
        this.room = msg.room;
        this.pendingReqId = null;
        this.rematchRequestedBySide = null;
        this.desync = null;
        this.lastError = null;
        this.lastAppliedSeq = 0;
        this.persistResume();
        this.emitView();
        if (this.localSide) {
          this.callbacks.onDeploymentStarted?.(msg.draft, this.localSide);
        }
        return;
      }
      case 'match_started': {
        this.room = msg.room;
        this.pendingReqId = null;
        this.rematchRequestedBySide = null;
        this.desync = null;
        this.lastError = null;
        this.lastAppliedSeq = 0;
        this.persistResume();
        this.emitView();
        if (this.localSide) {
          this.callbacks.onMatchStarted?.(msg.matchConfig, this.localSide);
        }
        return;
      }
      case 'command_broadcast': {
        const isLocalAck = Boolean(msg.clientReqId && msg.clientReqId === this.pendingReqId);
        if (isLocalAck) {
          this.pendingReqId = null;
        }
        if (this.room) {
          this.room = { ...this.room, lastSeq: Math.max(this.room.lastSeq, msg.entry.seq) };
        }
        this.emitView();
        this.callbacks.onCommandBroadcast?.(msg.entry, isLocalAck);
        return;
      }
      case 'sync_snapshot': {
        this.room = msg.room;
        this.pendingReqId = null;
        this.desync = null;
        this.lastError = null;
        this.emitView();
        if (this.localSide) {
          this.callbacks.onSyncSnapshot?.(msg.matchConfig, this.localSide, msg.history);
        }
        return;
      }
      case 'desync_detected': {
        const report: DesyncReport = {
          seq: msg.seq,
          localHash: msg.localHash,
          peerHash: msg.peerHash,
        };
        this.desync = report;
        this.lastError = `第 #${msg.seq} 步检测到双端状态不一致 (${msg.localHash} ≠ ${msg.peerHash})`;
        this.emitView();
        this.callbacks.onDesyncDetected?.(report);
        return;
      }
      case 'rematch_requested': {
        this.rematchRequestedBySide = msg.bySide;
        this.emitView();
        this.callbacks.onRematchRequested?.(msg.bySide);
        return;
      }
      case 'error': {
        if (msg.clientReqId && msg.clientReqId === this.pendingReqId) {
          this.pendingReqId = null;
        }
        this.lastError = msg.message;
        // 若重连凭据彻底失效，则清理本地残余凭据
        if (msg.code === 'RESUME_FAILED' || msg.code === 'ROOM_NOT_FOUND') {
          if (!this.room) {
            this.savedResume = null;
            if (this.enablePersistence && typeof window !== 'undefined') {
              safeStorageSet(window.sessionStorage, SESSION_RESUME_KEY, null);
            }
          }
        }
        this.emitView();
        this.callbacks.onServerError?.(msg.code, msg.message);
        return;
      }
    }
  }

  /** 连接官方/自定义节点并订阅联机大厅实时快照（公开房间列表、在线人数、公屏记录） */
  async connectLobby(serverUrlOverride?: string): Promise<void> {
    if (this.room) return;
    try {
      const t = await this.ensureConnected(serverUrlOverride);
      t.send({
        type: 'subscribe_lobby',
        protocolVersion: ONLINE_PROTOCOL_VERSION,
        nickname: this.nickname,
      });
    } catch (err) {
      this.lastError = err instanceof Error ? err.message : '连接联机大厅失败';
      this.emitView();
      throw err;
    }
  }

  /** 退订联机大厅（可选，用于离开大厅视图时释放服务端推送） */
  unsubscribeLobby(): void {
    if (this.transport?.getState() === 'connected' && !this.room) {
      try {
        this.transport.send({ type: 'unsubscribe_lobby' });
      } catch {
        // 忽略断开瞬间发送异常
      }
    }
    this.matchmaking = {
      queued: false,
      balancePreset: null,
      queueCount: this.matchmaking.queueCount,
    };
    this.emitView();
  }

  /** 加入一键快速匹配队列（按平衡规则集自动匹配对手并建房） */
  async joinMatchmaking(params: {
    serverUrl?: string;
    nickname?: string;
    faction: PlayableFactionId;
    lineup: LineupVariant;
    balancePreset: BalancePreset;
  }): Promise<void> {
    if (params.nickname) this.setNickname(params.nickname);
    try {
      const t = await this.ensureConnected(params.serverUrl);
      t.send({
        type: 'join_matchmaking',
        protocolVersion: ONLINE_PROTOCOL_VERSION,
        nickname: this.nickname,
        faction: params.faction,
        lineup: params.lineup,
        balancePreset: params.balancePreset,
      });
    } catch (err) {
      this.lastError = err instanceof Error ? err.message : '加入快速匹配失败';
      this.emitView();
      throw err;
    }
  }

  /** 取消一键快速匹配 */
  cancelMatchmaking(): void {
    if (this.transport?.getState() === 'connected') {
      try {
        this.transport.send({ type: 'cancel_matchmaking' });
      } catch {
        // 忽略
      }
    }
    this.matchmaking = {
      queued: false,
      balancePreset: null,
      queueCount: this.matchmaking.queueCount,
    };
    this.emitView();
  }

  /** 在联机大厅公屏发送一条约战发言 */
  async sendLobbyChat(text: string): Promise<void> {
    const trimmed = text.trim();
    if (!trimmed) return;
    try {
      const t = await this.ensureConnected();
      t.send({
        type: 'lobby_chat',
        nickname: this.nickname,
        text: trimmed,
      });
    } catch (err) {
      this.lastError = err instanceof Error ? err.message : '发送大厅发言失败';
      this.emitView();
      throw err;
    }
  }

  /** 创建联机房间（成为阵营A 房主） */
  async createRoom(params: {
    serverUrl?: string;
    nickname?: string;
    faction: PlayableFactionId;
    lineup: LineupVariant;
    balancePreset: BalancePreset;
    roomName?: string;
    isPublic?: boolean;
  }): Promise<void> {
    if (params.nickname) this.setNickname(params.nickname);
    try {
      const t = await this.ensureConnected(params.serverUrl);
      t.send({
        type: 'create_room',
        protocolVersion: ONLINE_PROTOCOL_VERSION,
        nickname: this.nickname,
        faction: params.faction,
        lineup: params.lineup,
        balancePreset: params.balancePreset,
        roomName: params.roomName?.trim() || undefined,
        isPublic: params.isPublic,
      });
    } catch (err) {
      this.lastError = err instanceof Error ? err.message : '创建房间失败';
      this.emitView();
      throw err;
    }
  }

  /** 通过 6 位房间号加入已有联机房间（成为阵营B） */
  async joinRoom(params: {
    serverUrl?: string;
    roomCode: string;
    nickname?: string;
    faction: PlayableFactionId;
    lineup: LineupVariant;
  }): Promise<void> {
    if (params.nickname) this.setNickname(params.nickname);
    const code = params.roomCode.trim();
    if (!code) {
      this.lastError = '请输入房间号';
      this.emitView();
      throw new Error('请输入房间号');
    }
    try {
      const t = await this.ensureConnected(params.serverUrl);
      t.send({
        type: 'join_room',
        protocolVersion: ONLINE_PROTOCOL_VERSION,
        roomCode: code,
        nickname: this.nickname,
        faction: params.faction,
        lineup: params.lineup,
      });
    } catch (err) {
      this.lastError = err instanceof Error ? err.message : '加入房间失败';
      this.emitView();
      throw err;
    }
  }

  /** 使用当前或缓存的会话凭据断线重连并请求历史指令重演 */
  async reconnect(credsOverride?: StoredResumeCredentials): Promise<void> {
    const creds = credsOverride ?? (
      this.room && this.playerId && this.resumeToken && this.localSide
        ? {
            serverUrl: this.serverUrl,
            roomCode: this.room.roomCode,
            playerId: this.playerId,
            side: this.localSide,
            resumeToken: this.resumeToken,
            nickname: this.nickname,
          }
        : this.savedResume
    );
    if (!creds) {
      throw new Error('没有可恢复的联机会话');
    }
    this.playerId = creds.playerId;
    this.localSide = creds.side;
    this.resumeToken = creds.resumeToken;
    this.setNickname(creds.nickname);
    try {
      const t = await this.ensureConnected(creds.serverUrl);
      t.send({
        type: 'reconnect_room',
        protocolVersion: ONLINE_PROTOCOL_VERSION,
        roomCode: creds.roomCode,
        playerId: creds.playerId,
        resumeToken: creds.resumeToken,
        lastAppliedSeq: this.lastAppliedSeq,
      });
    } catch (err) {
      this.lastError = err instanceof Error ? err.message : '断线重连失败';
      this.emitView();
      throw err;
    }
  }

  /** 房间准备阶段修改己方阵营、编队路线、规则集或英雄配点 */
  updateSetup(patch: {
    faction?: PlayableFactionId;
    lineup?: LineupVariant;
    balancePreset?: BalancePreset;
    heroBuild?: HeroBuildSnapshot;
  }): void {
    if (this.transport?.getState() !== 'connected' || !this.room) return;
    this.transport.send({ type: 'update_setup', ...patch });
  }

  /** 切换房间准备状态 */
  setReady(ready: boolean): void {
    if (this.transport?.getState() !== 'connected' || !this.room) return;
    this.transport.send({ type: 'set_ready', ready });
  }

  /** 提交并锁定己方战术布阵坐标及英雄自定义配点 */
  submitDeployment(placements: DeploymentPlacement[], heroBuild?: HeroBuildSnapshot): void {
    if (this.transport?.getState() !== 'connected' || !this.room) {
      this.lastError = '尚未连接服务端，无法提交布阵方案';
      this.emitView();
      return;
    }
    this.lastError = null;
    this.emitView();
    this.transport.send({
      type: 'submit_deployment',
      placements,
      heroBuild,
    });
  }

  /** 取消锁定己方战术布阵（在对手尚未锁定前允许继续微调站位与配点） */
  unlockDeployment(): void {
    if (this.transport?.getState() !== 'connected' || !this.room) return;
    this.transport.send({ type: 'unlock_deployment' });
  }

  /** 提交本回合战斗指令至服务端定序广播（含在途去重保护） */
  submitCommand(expectedSeq: number, command: CombatCommand): string | null {
    if (this.transport?.getState() !== 'connected' || !this.room) {
      this.lastError = '尚未连接服务端，无法提交操作';
      this.emitView();
      return null;
    }
    if (this.pendingReqId) {
      return null;
    }
    this.reqCounter += 1;
    const clientReqId = `req_${Date.now()}_${this.reqCounter}`;
    this.pendingReqId = clientReqId;
    this.lastError = null;
    this.emitView();
    this.transport.send({
      type: 'submit_command',
      clientReqId,
      expectedSeq,
      command,
    });
    return clientReqId;
  }

  /** 向服务端上报指定指令序号执行后的战局指纹（用于双端防不同步校验） */
  reportStateHash(seq: number, stateHash: string): void {
    if (this.transport?.getState() !== 'connected' || !this.room) return;
    try {
      this.transport.send({ type: 'sync_hash', seq, stateHash });
    } catch {
      // 忽略上报瞬时网络抖动
    }
  }

  /** 主动请求服务端重发权威历史快照以强制对齐状态 */
  requestResync(): void {
    if (this.transport?.getState() !== 'connected' || !this.room) return;
    this.transport.send({ type: 'request_sync' });
  }

  /** 战后请求再来一局 */
  requestRematch(): void {
    if (this.transport?.getState() !== 'connected' || !this.room) return;
    this.transport.send({ type: 'request_rematch' });
  }

  /** 主动离开房间并关闭连接 */
  leaveRoom(): void {
    this.manualDisconnect = true;
    if (this.transport?.getState() === 'connected' && this.room) {
      try {
        this.transport.send({ type: 'leave_room' });
      } catch {
        // 忽略
      }
    }
    this.detachTransport(true);
    this.transportState = 'disconnected';
    this.connectionDetail = null;
    this.latencyMs = null;
    this.playerId = null;
    this.localSide = null;
    this.resumeToken = null;
    this.room = null;
    this.lobby = null;
    this.lobbyChat = [];
    this.matchmaking = { queued: false, balancePreset: null, queueCount: 0 };
    this.pendingReqId = null;
    this.rematchRequestedBySide = null;
    this.desync = null;
    this.lastError = null;
    this.lastAppliedSeq = 0;
    this.persistResume();
    this.emitView();
  }
}
