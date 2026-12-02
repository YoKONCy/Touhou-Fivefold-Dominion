import type { BattleUnit, SpellDef } from '../types';
import { classifySpellPolarity } from './polarity';

export const BUFF_SEAL_REASON = '破万法生效中，无法获得增益、治疗或复活';

/** 按实际受益者判定；回收人形与献祭的施术材料本身不受益。 */
export function blocksUnitBuff(unit: BattleUnit, spell: SpellDef): boolean {
  if (!unit.statusEffects.buffSeal) return false;
  const polarity = classifySpellPolarity(spell);
  return polarity === 'buff' || polarity === 'heal' || spell.specialEffect === 'yesterday_anchor' || spell.specialEffect === 'puppet_control';
}

export function blocksSelfBuff(unit: BattleUnit, spell: SpellDef): boolean {
  return Boolean(unit.statusEffects.buffSeal &&
    (spell.specialEffect === 'rabbit_transform' || spell.specialEffect === 'heavenly_shield' || spell.specialEffect === 'war_blood_sacrifice'));
}

/** 只隔绝封印生效后新展开的友方领域。 */
export function blocksNewFieldBuff(unit: BattleUnit, appliedCommand?: number): boolean {
  const seal = unit.statusEffects.buffSeal;
  return Boolean(seal && appliedCommand !== undefined && appliedCommand > seal.sinceCommand);
}

export function blocksLinkedBuff(effect: SpellDef['specialEffect'], target: BattleUnit, firstPick: boolean): boolean {
  return Boolean(target.statusEffects.buffSeal && (effect === 'bell_bond' || !firstPick));
}
