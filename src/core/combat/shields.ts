import type { BattleUnit } from '../types';

/** 各层护盾共用最近一次施加后的总量作为刻度，分层耗尽时仍连续下降。 */
export function getUnitShield(unit: BattleUnit) {
  const se = unit.statusEffects;
  const barrier = se.tempShieldHp ?? 0;
  const blood = se.bloodSacrificeShieldHp ?? 0;
  const hp = unit.status === 'alive' ? barrier + blood : 0;
  const capacity = Math.max(hp, se.shieldCapacity ?? 0);
  return { hp, fraction: capacity > 0 ? hp / capacity : 0 };
}
