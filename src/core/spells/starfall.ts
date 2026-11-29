import { applyMagicDamageToUnit, grantGrazeReward, handlePostKillRewards } from '../combat/damage';
import { getUnitOccupiedHexes } from '../combat/spatial';
import type { CombatContentCatalog } from '../combat/types';
import { hexDistance } from '../hex';
import type { BattleState, BattleUnit, CombatEvent } from '../types';
import type { SpellExecutionDeps } from './context';
import { computeAndApplySpellDamage } from './helpers';

/** 威力取施法时的数值，命中名单与抗性取落星这一刻的战场状态。 */
export function resolveStarfall(state: BattleState, caster: BattleUnit, catalog: CombatContentCatalog, events: CombatEvent[]) {
  const mark = caster.pendingStarfall;
  if (!mark) return;
  delete caster.pendingStarfall;
  const spell = catalog.spells.chaos_starfall;
  type SpellEvent = Extract<CombatEvent, { type: 'SPELL_CAST' }>;
  const damageMap: NonNullable<SpellEvent['damageMap']> = {};
  const impact: SpellEvent = {
    type: 'SPELL_CAST', phase: 'impact', casterId: caster.id, spellId: spell.id, spellName: spell.name,
    targetHex: mark.center, vfxKey: spell.vfxKey, affectedUnitIds: [], damageMap,
  };
  events.push(impact);
  state.actionLog.push(`${caster.name}引下「灭世天罚」，落星击中标记区域！`);
  const targets = Object.values(state.units).filter((u) => u.status === 'alive' &&
    getUnitOccupiedHexes(u).some((h) => hexDistance(mark.center, h) <= mark.radius));
  const deps: Pick<SpellExecutionDeps, 'applyDamageToUnit' | 'grantGrazeReward' | 'handlePostKillRewards'> = {
    applyDamageToUnit: applyMagicDamageToUnit,
    grantGrazeReward,
    handlePostKillRewards: (s, source, victim, kills) => {
      if (victim.side !== source.side) handlePostKillRewards(s, source, victim, kills);
    },
  };
  for (const target of targets) {
    if (target.status !== 'alive') continue;
    impact.affectedUnitIds.push(target.id);
    damageMap[target.id] = computeAndApplySpellDamage(state, caster, target, spell, mark.power, catalog, events, deps, 0.35);
  }
}
