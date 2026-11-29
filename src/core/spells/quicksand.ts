import type { CombatContentCatalog } from '../combat/types';
import { getFootprintHexes, hexDistance, hexKey, minHexSetDistance, type HexCoord } from '../hex';
import { computeUnitStats } from '../modifiers';
import type { BattleState, BattleUnit } from '../types';

export function getQuicksandLimit(state: BattleState, caster: BattleUnit, catalog: CombatContentCatalog): number {
  const power = caster.kind === 'hero' ? computeUnitStats(caster, state, catalog).spellPower : caster.count;
  return 2 + Math.floor(Math.max(0, power) / 3);
}

/** 绘制、指令与 AI 共用每格的地形及射程校验。 */
export function canDrawQuicksand(state: BattleState, caster: BattleUnit, pos: HexCoord, range: number): boolean {
  const tile = state.tiles[hexKey(pos)];
  return Boolean(tile && !tile.blocksGround && tile.terrain !== 'water' &&
    minHexSetDistance(getFootprintHexes(caster.pos, caster.footprint), [pos]) <= range);
}

export function validateQuicksandPath(state: BattleState, caster: BattleUnit, path: HexCoord[], range: number, limit: number): string | undefined {
  if (!path.length || path.length > limit) return `本次泥沼须绘制 1 至 ${limit} 格`;
  const seen = new Set<string>();
  for (const [i, pos] of path.entries()) {
    if (!canDrawQuicksand(state, caster, pos, range)) return '泥沼只能画在射程内可通行的陆地上';
    const key = hexKey(pos);
    if (seen.has(key) || (i > 0 && hexDistance(path[i - 1], pos) !== 1)) return '泥沼路径须逐格相邻且不能重复';
    seen.add(key);
  }
  if (path.every((pos) => state.battleSpellFlags.quicksandHexKeys.includes(hexKey(pos)))) return '这条路径已全部覆盖泥沼';
}
