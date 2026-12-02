import { getFootprintHexes, hexDistance, minHexSetDistance } from '../hex';
import type { BattleState, BattleUnit } from '../types';
import { unitVisibleTo } from '../spells/stealth';

export function getUnitOccupiedHexes(unit: BattleUnit) {
  return getFootprintHexes(unit.pos, unit.footprint);
}

export function getUnitMinDistance(a: BattleUnit, b: BattleUnit): number {
  if (a.footprint === '1x1' && b.footprint === '1x1') return hexDistance(a.pos, b.pos);
  return minHexSetDistance(getUnitOccupiedHexes(a), getUnitOccupiedHexes(b));
}

/** 双方各有至少一格占地相邻时，存活单位处于近战交战。 */
export function isEngagedInMelee(state: BattleState, unit: BattleUnit): boolean {
  return unit.status === 'alive' && Object.values(state.units).some(
    other => other.status === 'alive' && other.side !== unit.side && getUnitMinDistance(unit, other) <= 1 && unitVisibleTo(state, other, unit.side),
  );
}
