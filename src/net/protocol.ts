/**
 * 客户端联机协议定义（WebSocket JSON 协议 v1）
 *
 * 设计原则：
 * - 字段统一使用小驼峰 JSON，消息类型使用 snake_case，便于 Go 服务端 1:1 结构化映射。
 * - 所有对局操作均通过确定性 CombatCommand + 递增序号 seq 同步，避免两端战斗公式重复实现。
 * - 断线重连只需拉取开局配置 matchConfig 与历史指令数组 history，客户端可在数毫秒内确定性重演恢复。
 */

import type { DeploymentSlotPlacement } from '@core/combatEngine';
import type {
  CombatCommand,
  PrimarySkillId,
  SecondarySkillId,
  SideId,
  SkillRank,
} from '@core/types';
import type { LineupVariant, PlayableFactionId } from '@data/battlePresets';

/** 当前联机协议版本号（客户端与 Go 服务端握手校验用） */
export const ONLINE_PROTOCOL_VERSION = 1;

/** 对局平衡规则集类型 */
export type BalancePreset = 'classic_h4' | 'equilibris_tuned';

/** 联机战前单个编队槽位的布阵坐标（轴坐标 q/r） */
export type DeploymentPlacement = DeploymentSlotPlacement;

/** 战前可选英雄自定义配点快照（布阵阶段可调） */
export interface HeroBuildSnapshot {
  skills: Partial<Record<PrimarySkillId, SkillRank>>;
  subSkills: Partial<Record<SecondarySkillId, SkillRank>>;
  selectedAdvancedClassId?: string | null;
}

/** 房间内单侧玩家席位信息 */
export interface OnlinePlayerSlot {
  side: SideId;
  playerId: string;
  nickname: string;
  faction: PlayableFactionId;
  lineup: LineupVariant;
  ready: boolean;
  connected: boolean;
  /** 战术布阵阶段是否已提交并锁定己方布阵 */
  deploymentLocked?: boolean;
  heroBuild?: HeroBuildSnapshot;
}

/** 进入战前暗摆位布阵阶段时，服务端下发的双侧明牌阵容信息（不含对方摆位与配点） */
export interface OnlineDeploymentDraft {
  roomCode: string;
  balancePreset: BalancePreset;
  left: {
    faction: PlayableFactionId;
    lineup: LineupVariant;
    nickname: string;
  };
  right: {
    faction: PlayableFactionId;
    lineup: LineupVariant;
    nickname: string;
  };
}

/** 双方就绪并完成战术布阵后，由服务端锁定的权威开局配置 */
export interface OnlineMatchConfig {
  roomCode: string;
  matchId: string;
  seed: number;
  balancePreset: BalancePreset;
  left: {
    faction: PlayableFactionId;
    lineup: LineupVariant;
    placements?: DeploymentPlacement[];
    heroBuild?: HeroBuildSnapshot;
  };
  right: {
    faction: PlayableFactionId;
    lineup: LineupVariant;
    placements?: DeploymentPlacement[];
    heroBuild?: HeroBuildSnapshot;
  };
}

/** 房间整体状态快照 */
export interface OnlineRoomSnapshot {
  roomCode: string;
  /** 房间展示名称（可选，未设时服务端自动生成） */
  roomName?: string;
  /** 是否公开展示于联机大厅列表（false 表示仅可凭 6 位房号加入的私密房） */
  isPublic?: boolean;
  status: 'lobby' | 'deploying' | 'playing' | 'finished';
  balancePreset: BalancePreset;
  hostPlayerId: string;
  slots: Record<SideId, OnlinePlayerSlot | null>;
  deploymentDraft?: OnlineDeploymentDraft;
  matchConfig?: OnlineMatchConfig;
  lastSeq: number;
}

/** 联机大厅内单条公开房间摘要 */
export interface LobbyRoomSummary {
  roomCode: string;
  roomName: string;
  status: 'lobby' | 'deploying' | 'playing' | 'finished';
  balancePreset: BalancePreset;
  hostNickname: string;
  hostFaction: PlayableFactionId;
  hostLineup: LineupVariant;
  playerCount: number;
  maxPlayers: number;
  createdAtMs: number;
}

/** 联机大厅公屏单条约战聊天记录 */
export interface LobbyChatMessage {
  id: string;
  nickname: string;
  text: string;
  ts: number;
}

/** 全服联机大厅实时快照 */
export interface LobbySnapshot {
  onlineCount: number;
  queueCount: number;
  rooms: LobbyRoomSummary[];
  /** 初次订阅大厅时随附的近期公屏聊天记录 */
  recentChat?: LobbyChatMessage[];
}

/** 经服务端定序并广播的单条确定性战斗指令 */
export interface SequencedCommand {
  seq: number;
  side: SideId;
  command: CombatCommand;
}

/** 检测到双端状态指纹不一致时的诊断信息 */
export interface DesyncReport {
  seq: number;
  localHash: string;
  peerHash: string;
}

/** 客户端发往服务端的消息联合类型 */
export type ClientMessage =
  | {
      type: 'subscribe_lobby';
      protocolVersion: number;
      nickname?: string;
    }
  | {
      type: 'unsubscribe_lobby';
    }
  | {
      type: 'join_matchmaking';
      protocolVersion: number;
      nickname: string;
      faction: PlayableFactionId;
      lineup: LineupVariant;
      balancePreset: BalancePreset;
    }
  | {
      type: 'cancel_matchmaking';
    }
  | {
      type: 'lobby_chat';
      nickname: string;
      text: string;
    }
  | {
      type: 'create_room';
      protocolVersion: number;
      nickname: string;
      faction: PlayableFactionId;
      lineup: LineupVariant;
      balancePreset: BalancePreset;
      roomName?: string;
      isPublic?: boolean;
    }
  | {
      type: 'join_room';
      protocolVersion: number;
      roomCode: string;
      nickname: string;
      faction: PlayableFactionId;
      lineup: LineupVariant;
    }
  | {
      type: 'reconnect_room';
      protocolVersion: number;
      roomCode: string;
      playerId: string;
      resumeToken: string;
      lastAppliedSeq: number;
    }
  | {
      type: 'leave_room';
    }
  | {
      type: 'update_setup';
      faction?: PlayableFactionId;
      lineup?: LineupVariant;
      balancePreset?: BalancePreset;
      heroBuild?: HeroBuildSnapshot;
    }
  | {
      type: 'set_ready';
      ready: boolean;
    }
  | {
      type: 'submit_deployment';
      placements: DeploymentPlacement[];
      heroBuild?: HeroBuildSnapshot;
    }
  | {
      type: 'unlock_deployment';
    }
  | {
      type: 'submit_command';
      clientReqId: string;
      expectedSeq: number;
      command: CombatCommand;
    }
  | {
      type: 'sync_hash';
      seq: number;
      stateHash: string;
    }
  | {
      type: 'request_sync';
    }
  | {
      type: 'request_rematch';
    }
  | {
      type: 'ping';
      ts: number;
    };

/** 服务端下发至客户端的消息联合类型 */
export type ServerMessage =
  | {
      type: 'lobby_snapshot';
      lobby: LobbySnapshot;
    }
  | {
      type: 'matchmaking_status';
      queued: boolean;
      balancePreset?: BalancePreset;
      queueCount: number;
      matchedRoomCode?: string;
    }
  | {
      type: 'lobby_chat_message';
      message: LobbyChatMessage;
    }
  | {
      type: 'room_joined';
      playerId: string;
      side: SideId;
      resumeToken: string;
      room: OnlineRoomSnapshot;
    }
  | {
      type: 'room_updated';
      room: OnlineRoomSnapshot;
    }
  | {
      type: 'deployment_started';
      room: OnlineRoomSnapshot;
      draft: OnlineDeploymentDraft;
    }
  | {
      type: 'match_started';
      room: OnlineRoomSnapshot;
      matchConfig: OnlineMatchConfig;
    }
  | {
      type: 'command_broadcast';
      entry: SequencedCommand;
      clientReqId?: string;
    }
  | {
      type: 'sync_snapshot';
      room: OnlineRoomSnapshot;
      matchConfig: OnlineMatchConfig;
      history: SequencedCommand[];
    }
  | {
      type: 'desync_detected';
      seq: number;
      localHash: string;
      peerHash: string;
    }
  | {
      type: 'rematch_requested';
      bySide: SideId;
    }
  | {
      type: 'error';
      code: string;
      message: string;
      clientReqId?: string;
    }
  | {
      type: 'pong';
      ts: number;
      serverTs: number;
    };

/** 本地保存的会话恢复凭据（供刷新页面或断线自动续连使用） */
export interface StoredResumeCredentials {
  serverUrl: string;
  roomCode: string;
  playerId: string;
  side: SideId;
  resumeToken: string;
  nickname: string;
}

/** 粗略校验服务端发来的 JSON 是否满足协议消息基本形态 */
export function isServerMessage(raw: unknown): raw is ServerMessage {
  if (!raw || typeof raw !== 'object') return false;
  const t = (raw as { type?: unknown }).type;
  return (
    t === 'lobby_snapshot' ||
    t === 'matchmaking_status' ||
    t === 'lobby_chat_message' ||
    t === 'room_joined' ||
    t === 'room_updated' ||
    t === 'deployment_started' ||
    t === 'match_started' ||
    t === 'command_broadcast' ||
    t === 'sync_snapshot' ||
    t === 'desync_detected' ||
    t === 'rematch_requested' ||
    t === 'error' ||
    t === 'pong'
  );
}
