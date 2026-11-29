import { computeUnitStats } from '../modifiers';
import type { BattleState, BattleUnit } from '../types';
import type { CombatContentCatalog } from '../combat/types';

export function untieBells(unit: BattleUnit, state?: BattleState): void {
  const bond = unit.statusEffects.bellBond;
  if (!bond) return;
  delete unit.statusEffects.bellBond;
  const partner = state?.units[bond.partnerId];
  if (partner?.statusEffects.bellBond?.partnerId === unit.id) delete partner.statusEffects.bellBond;
}

export function ringGrazeBells(state: BattleState, unit: BattleUnit, catalog: CombatContentCatalog): void {
  const bond = unit.statusEffects.bellBond;
  if (!bond || bond.lastRound === state.round) return;
  const partner = state.units[bond.partnerId];
  const other = partner?.statusEffects.bellBond;
  if (!other || other.partnerId !== unit.id || partner.status !== 'alive' || unit.status !== 'alive') {
    untieBells(unit, state);
    return;
  }
  if (partner.side !== unit.side) return;
  bond.lastRound = other.lastRound = state.round;
  for (const recipient of [unit, partner]) {
    const before = recipient.currentHp;
    recipient.currentHp = Math.min(computeUnitStats(recipient, state, catalog).maxHp, before + bond.healing);
    if (recipient.currentHp > before) state.actionLog.push(`「缘结双铃」为${recipient.name}恢复 ${recipient.currentHp - before} 生命。`);
  }
}
