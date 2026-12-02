import type { CombatContentCatalog } from '../combat/types';
import { getFootprintHexes, hexDistance, hexKey, minHexSetDistance, type HexCoord } from '../hex';
import { computeUnitStats } from '../modifiers';
import { canDrawBoundary, FERRY_LINE_LIMIT, FERRY_LINE_MIN } from './ferryBoundary';
import { DEFLECTOR_WALL_LENGTH } from './orderTech';
import type { BattleState, BattleUnit, SpellDef } from '../types';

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

export function isGroundStroke(spell: SpellDef | null | undefined): spell is SpellDef & {specialEffect: 'quicksand' | 'ferry_boundary' | 'deflector_wall'} {
  return spell?.specialEffect === 'quicksand' || spell?.specialEffect === 'ferry_boundary' || spell?.specialEffect === 'deflector_wall';
}

export function groundStrokeRules(spell: SpellDef, state: BattleState, caster: BattleUnit, catalog: CombatContentCatalog) {
  if (spell.specialEffect === 'deflector_wall') return {
    label: '绘制力场', minLength: DEFLECTOR_WALL_LENGTH, limit: DEFLECTOR_WALL_LENGTH, canDraw: canDrawBoundary,
    startHint: `请连续划过射程内的 ${DEFLECTOR_WALL_LENGTH} 格`,
  };
  return spell.specialEffect === 'ferry_boundary'
    ? { label: '绘制界限', minLength: FERRY_LINE_MIN, limit: FERRY_LINE_LIMIT, canDraw: canDrawBoundary, startHint: '请从射程内的战场格起笔' }
    : { label: '绘制泥沼', minLength: 1, limit: getQuicksandLimit(state, caster, catalog), canDraw: canDrawQuicksand, startHint: '请从射程内可通行的陆地起笔' };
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
