import type { BattleUnit } from '../types';

/** 可恢复的兵力上限。被勾魂的士兵仍计入原始兵力和招魂残骸。 */
export function getRevivalCountLimit(unit: BattleUnit): number {
  return Math.max(0, unit.maxCount - (unit.soulReapedCount ?? 0));
}
