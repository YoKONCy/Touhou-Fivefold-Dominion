/**
 * 确定性战局状态指纹（FNV-1a 32-bit）
 *
 * 每次执行完联机同步指令后计算一次轻量 8 位十六进制指纹，上报服务端与对手比对：
 * - 忽略客户端本地控制端身份（controllers），确保阵营A 与阵营B 算出的指纹完全一致！
 * - 对对象键递归按字典序规范化序列化，杜绝因属性插入顺序差异导致的误报。
 */

import type { BattleState, BattleUnit } from '@core/types';
import { getRaisedPlatformKeys } from '@core/spells/raisePlatform';

/** 规范化任意 JSON 值（对象键按字典序排序、剔除 undefined），保证双端输出逐字节一致 */
function canonicalize(value: unknown): unknown {
  if (value === null || typeof value !== 'object') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map(canonicalize);
  }
  const obj = value as Record<string, unknown>;
  const sorted: Record<string, unknown> = {};
  const keys = Object.keys(obj).sort();
  for (const k of keys) {
    const v = obj[k];
    if (v !== undefined) {
      sorted[k] = canonicalize(v);
    }
  }
  return sorted;
}

/** 抽取单个单位中影响战斗演进的核心确定性快照 */
function summarizeUnit(u: BattleUnit) {
  return {
    id: u.id,
    defId: u.defId,
    kind: u.kind,
    side: u.side,
    status: u.status,
    pos: { q: u.pos.q, r: u.pos.r },
    count: u.count,
    maxCount: u.maxCount,
    currentHp: u.currentHp,
    mountHp: u.mountHp ?? null,
    mana: u.mana ?? null,
    ammo: u.ammo,
    maxAmmo: u.maxAmmo,
    hasActedThisRound: u.hasActedThisRound,
    hasWaitedThisRound: u.hasWaitedThisRound,
    isDefending: u.isDefending,
    hasRetaliatedThisRound: Boolean(u.hasRetaliatedThisRound),
    spellCardCharge: u.spellCardCharge ?? null,
    powerPoints: u.powerPoints ?? null,
    soulReapedCount: u.soulReapedCount ?? 0,
    isIllusion: Boolean(u.isIllusion),
    encoreNoCast: Boolean(u.encoreNoCast),
    roundMoraleState: u.roundMoraleState ?? null,
    statusEffects: canonicalize(u.statusEffects),
    modifiers: u.modifiers.map((m) => ({
      id: m.id,
      stat: m.stat,
      mode: m.mode,
      value: m.value,
      remainingRounds: m.remainingRounds,
    })),
    potions: u.potions.map((p) => ({ id: p.potionId, charges: p.charges })),
  };
}

/** 计算字符串 FNV-1a 32-bit 哈希，返回定长 8 位小写十六进制 */
function fnv1aHex(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

/** 计算当前战局状态的确定性校验指纹（视角无关，双端严格一致） */
export function computeBattleStateHash(state: BattleState): string {
  const unitIds = Object.keys(state.units).sort();
  const platforms = getRaisedPlatformKeys(state);
  const payload = {
    battleId: state.battleId,
    round: state.round,
    phase: state.phase,
    winner: state.winner,
    surrenderedSide: state.surrenderedSide ?? null,
    commandSeq: state.commandSeq,
    rngSeed: state.rng.seed >>> 0,
    activeUnitId: state.activeUnitId,
    turnQueue: state.turnQueue,
    waitQueue: state.waitQueue,
    controlledPuppetId: state.controlledPuppetId ?? null,
    pendingPostSpellActionUnitId: state.pendingPostSpellActionUnitId ?? null,
    pendingOniThrow: state.pendingOniThrow ?? null,
    activeFieldAura: state.activeFieldAura
      ? {
          id: state.activeFieldAura.spellCardId,
          casterUnitId: state.activeFieldAura.casterUnitId,
          casterSide: state.activeFieldAura.casterSide,
          remainingRounds: state.activeFieldAura.remainingRounds,
          captured: state.activeFieldAura.captured,
        }
      : null,
    battleSpellFlags: canonicalize(state.battleSpellFlags),
    raisedPlatforms: platforms.length ? platforms : undefined,
    capturedCount: state.capturedSpellCards.length,
    physThisRound: state.physicalDamageTakenThisRound ?? null,
    physLastRound: state.physicalDamageTakenLastRound ?? null,
    units: unitIds.map((id) => summarizeUnit(state.units[id])),
  };
  return fnv1aHex(JSON.stringify(payload));
}
