import { getFootprintHexes } from '../hex';
import type { BattleState, BattleUnit, CombatEvent, SideId } from '../types';
import { distanceToUnit, hasActiveStealth, inRadarCoverage } from './orderTech';

export const STEALTH_DEEP_SAFE_RANGE = 6;
export const STEALTH_DETECTION_RANGE = 4;

function hasEnemyWithin(state: BattleState, unit: BattleUnit, range: number): boolean {
  const cells = getFootprintHexes(unit.pos, unit.footprint);
  return Object.values(state.units).some(enemy => enemy.status === 'alive' && enemy.side !== unit.side &&
    distanceToUnit(enemy, cells) <= range);
}

export function isStealthDeepened(unit: BattleUnit, state: BattleState): boolean {
  return unit.status === 'alive' && hasActiveStealth(state, unit) && !hasEnemyWithin(state, unit, STEALTH_DEEP_SAFE_RANGE);
}

export function isWithinStealthDetection(state: BattleState, unit: BattleUnit): boolean {
  return hasEnemyWithin(state, unit, STEALTH_DETECTION_RANGE) || inRadarCoverage(state, unit);
}

/** 天生潜行与术式潜行共用敌方视野，深潜的防御加成另行判定。 */
export function isConcealed(state: BattleState, unit: BattleUnit): boolean {
  if (unit.status !== 'alive') return false;
  const nativeAmbush = unit.abilities.shadowAmbush && unit.abilities.stealth && !unit.statusEffects.shadowAmbushRevealed;
  return Boolean(unit.statusEffects.shadowVeilRounds || nativeAmbush) && !isWithinStealthDetection(state, unit);
}

export function unitVisibleTo(state: BattleState, unit: BattleUnit, viewer: SideId): boolean {
  return viewer === unit.side || !isConcealed(state, unit);
}

/** 只在攻击真正出手时消耗潜行；移动攻击使用起步时的隐蔽状态。 */
export function revealOnAttack(unit: BattleUnit, wasConcealed: boolean, events: CombatEvent[]) {
  delete unit.statusEffects.shadowVeilRounds;
  if (unit.abilities.shadowAmbush) unit.statusEffects.shadowAmbushRevealed = true;
  if (wasConcealed) events.push({ type: 'UNIT_REVEALED', unitId: unit.id, pos: { ...unit.pos } });
}
