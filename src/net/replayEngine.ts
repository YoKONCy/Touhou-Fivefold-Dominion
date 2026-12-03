/**
 * 联机确定性指令排序缓冲器与断线重连快进重演器
 */

import { dispatchCombatCommand } from '@core/combatEngine';
import type { BattleState, SideId } from '@core/types';
import { createOnlineMatchBattle, TOUHOU_CATALOG } from '@data/battlePresets';
import type { OnlineMatchConfig, SequencedCommand } from './protocol';
import { computeBattleStateHash } from './stateHash';

/** 按严格递增序号 seq 维护远端广播指令的轻量缓冲队列 */
export class OrderedCommandBuffer {
  private appliedSeq = 0;
  private readonly pending = new Map<number, SequencedCommand>();

  getAppliedSeq(): number {
    return this.appliedSeq;
  }

  getBufferedCount(): number {
    return this.pending.size;
  }

  reset(appliedSeq = 0): void {
    this.appliedSeq = Math.max(0, appliedSeq);
    this.pending.clear();
  }

  /** 推入一条服务端广播指令；若已应用过则自动去重忽略 */
  push(entry: SequencedCommand): 'queued' | 'duplicate' {
    if (entry.seq <= this.appliedSeq || this.pending.has(entry.seq)) {
      return 'duplicate';
    }
    this.pending.set(entry.seq, entry);
    return 'queued';
  }

  /** 仅当下一条严格连续的 seq === appliedSeq + 1 已就绪时弹出 */
  shiftNext(): SequencedCommand | null {
    const nextSeq = this.appliedSeq + 1;
    const item = this.pending.get(nextSeq);
    if (!item) return null;
    this.pending.delete(nextSeq);
    return item;
  }

  /** 标记该序号指令已落地应用 */
  markApplied(seq: number): void {
    if (seq > this.appliedSeq) {
      this.appliedSeq = seq;
    }
    for (const k of this.pending.keys()) {
      if (k <= this.appliedSeq) this.pending.delete(k);
    }
  }

  /** 是否存在跳号缺口（例如已收到 #5 但 #4 尚未到达） */
  hasGap(): boolean {
    if (this.pending.size === 0) return false;
    return !this.pending.has(this.appliedSeq + 1);
  }
}

export interface ReplaySnapshotResult {
  ok: boolean;
  state: BattleState;
  appliedSeq: number;
  stateHash: string;
  error?: string;
}

/** 根据权威开局配置与历史指令数组，在数毫秒内同步快进重建完整战局状态 */
export function replayOnlineHistory(
  config: OnlineMatchConfig,
  localSide: SideId,
  history: SequencedCommand[],
): ReplaySnapshotResult {
  const created = createOnlineMatchBattle(config, localSide);
  const state = created.state;
  const sorted = [...history].sort((a, b) => a.seq - b.seq);
  let appliedSeq = 0;

  for (const item of sorted) {
    if (item.seq !== appliedSeq + 1) {
      return {
        ok: false,
        state,
        appliedSeq,
        stateHash: computeBattleStateHash(state),
        error: `历史指令序号断层：期望 #${appliedSeq + 1}，实际 #${item.seq}`,
      };
    }
    const unit = state.units[item.command.unitId];
    if (
      !unit ||
      unit.side !== item.side ||
      (item.command.type === 'SURRENDER' && item.command.side !== item.side)
    ) {
      return {
        ok: false,
        state,
        appliedSeq,
        stateHash: computeBattleStateHash(state),
        error: `第 #${item.seq} 步指令归属阵营不合法`,
      };
    }
    const res = dispatchCombatCommand(state, item.command, TOUHOU_CATALOG);
    if (!res.ok) {
      return {
        ok: false,
        state,
        appliedSeq,
        stateHash: computeBattleStateHash(state),
        error: `重演第 #${item.seq} 步指令失败：${res.error ?? '未知错误'}`,
      };
    }
    appliedSeq = item.seq;
  }

  return {
    ok: true,
    state,
    appliedSeq,
    stateHash: computeBattleStateHash(state),
  };
}
