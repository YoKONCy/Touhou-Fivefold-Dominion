import { getUnitMinDistance } from '../combat/spatial';
import type { BattleUnit } from '../types';
import type { SpellCastContext, SpellExecutionDeps } from './context';
import { computeAndApplySpellDamage } from './helpers';

/** 主动施法以施法者为中心，咒弹以受击者为中心。每队敌军按其最近占地只结算一次。 */
export function resolveSparks(
  ctx: Pick<SpellCastContext, 'state' | 'unit' | 'spell' | 'calcPower' | 'catalog' | 'events'> &
    { deps: Pick<SpellExecutionDeps, 'applyDamageToUnit' | 'grantGrazeReward' | 'handlePostKillRewards'> },
  center: BattleUnit, multiplier = 1,
): SpellCastContext['damageMap'] {
  const { state, unit, spell, catalog, events, deps } = ctx;
  const raw = ctx.calcPower(spell.damageBase ?? 18, 0.45) * multiplier;
  const damageMap: SpellCastContext['damageMap'] = {};
  for (const enemy of Object.values(state.units)) {
    if (enemy.status !== 'alive' || enemy.side === unit.side || getUnitMinDistance(center, enemy) > 2) continue;
    damageMap[enemy.id] = computeAndApplySpellDamage(state, unit, enemy, spell, raw, catalog, events, deps, 0.5);
  }
  return damageMap;
}
