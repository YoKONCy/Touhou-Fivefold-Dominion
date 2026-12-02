import type { BattleUnit } from '../types';
import { UNHOLY_SONG_HEALING_REDUCTION } from '../spells/deathMagic';

/** 反魂幽曲可驱散，重复施法只刷新同一组减益。 */
export function getReceivedHealing(unit: BattleUnit, amount: number): number {
  if (unit.statusEffects.buffSeal) return 0;
  const reduced = unit.modifiers.some(mod => mod.spellId === 'death_unholy_song');
  return Math.max(0, Math.round(amount * (reduced ? 1 - UNHOLY_SONG_HEALING_REDUCTION : 1)));
}

/** 只治疗当前首兵，并返回实际恢复的生命。 */
export function healFrontUnit(unit: BattleUnit, maxHp: number, amount: number): number {
  const gained = Math.min(Math.max(0, maxHp - unit.currentHp), getReceivedHealing(unit, amount));
  unit.currentHp += gained;
  return gained;
}

/** 可恢复的兵力上限。被勾魂的士兵仍计入原始兵力和招魂残骸。 */
export function getRevivalCountLimit(unit: BattleUnit): number {
  return Math.max(0, unit.maxCount - (unit.soulReapedCount ?? 0));
}
