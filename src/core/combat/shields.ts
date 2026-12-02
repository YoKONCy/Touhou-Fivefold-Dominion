import type { BattleUnit } from '../types';

export const MOUNTED_SPEED_BONUS = 3;

export function getMountCapacity(unit: BattleUnit): number {
  return unit.count * (unit.abilities.mountHpPerRider ?? 0);
}

export function getMountHp(unit: BattleUnit): number {
  return unit.status === 'alive' ? Math.min(unit.mountHp ?? 0, getMountCapacity(unit)) : 0;
}

export function getSpellShieldHp(unit: BattleUnit): number {
  return (unit.statusEffects.tempShieldHp ?? 0) + (unit.statusEffects.bloodSacrificeShieldHp ?? 0);
}

/** 马血与法术护盾共用血条，法术盾的容量单独记录。 */
export function getUnitShield(unit: BattleUnit) {
  const spellHp = getSpellShieldHp(unit);
  const hp = unit.status === 'alive' ? spellHp + (unit.statusEffects.moduleOverclock?.shieldHp ?? 0) + getMountHp(unit) : 0;
  const capacity = Math.max(spellHp, unit.statusEffects.shieldCapacity ?? 0) + (unit.statusEffects.moduleOverclock?.capacity ?? 0) + getMountCapacity(unit);
  return { hp, fraction: capacity > 0 ? hp / capacity : 0 };
}
