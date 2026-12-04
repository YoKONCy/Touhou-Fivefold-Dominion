import type { BattleState, BattleUnit } from '../types';
import { UNHOLY_SONG_HEALING_REDUCTION } from '../spells/deathMagic';

export const WOUND_HEALING_REDUCTION_PERCENT = 65;

/** 直接读取存活狂战士的锁定关系，多队锁定同一宿敌时共享一份重伤。 */
export function isWoundedByDuel(state: BattleState, unit: BattleUnit): boolean {
  return Object.values(state.units).some(source => source.status === 'alive' && source.abilities.berserkDuel &&
    source.statusEffects.duelTargetUnitId === unit.id);
}

export function getReceivedHealing(unit: BattleUnit, amount: number, state?: BattleState): number {
  if (unit.statusEffects.buffSeal) return 0;
  const song = unit.modifiers.some(mod => mod.spellId === 'death_unholy_song');
  const wounded = unit.statusEffects.woundRounds || (state && isWoundedByDuel(state, unit));
  const healing = amount * (song ? 1 - UNHOLY_SONG_HEALING_REDUCTION : 1);
  return Math.max(0, Math.round(wounded ? healing * (100 - WOUND_HEALING_REDUCTION_PERCENT) / 100 : healing));
}

/** 只治疗当前首兵，并返回实际恢复的生命。 */
export function healFrontUnit(unit: BattleUnit, maxHp: number, amount: number, state: BattleState): number {
  const gained = Math.min(Math.max(0, maxHp - unit.currentHp), getReceivedHealing(unit, amount, state));
  unit.currentHp += gained;
  return gained;
}

/** 可恢复的兵力上限。被勾魂的士兵仍计入原始兵力和招魂残骸。 */
export function getRevivalCountLimit(unit: BattleUnit): number {
  return Math.max(0, unit.maxCount - (unit.soulReapedCount ?? 0));
}
