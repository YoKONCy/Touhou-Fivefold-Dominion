import type { CombatContentCatalog } from '@core/combatEngine';
import { syncHeroDerivedState } from '@core/combatEngine';
import {
  getPrimarySkillMaxAllowedRank,
  getSubSkillMaxAllowedRank,
  H4_BASE_CLASS_STARTER_BUILDS,
} from '@core/h4Skills';
import type { BattleState, PrimarySkillId, SecondarySkillId, SkillRank } from '@core/types';

/** 构造技能组合以验证职业和法术公式，正式对局从英雄定义读取阶位。 */
export function setHeroPrimarySkillRank(
  state: BattleState, id: string, skill: PrimarySkillId, rank: SkillRank, catalog: CombatContentCatalog,
) {
  const hero = state.units[id];
  if (state.hasCombatStarted || rank > getPrimarySkillMaxAllowedRank(hero.skills, hero.subSkills, skill)) {
    return { ok: false, error: '场景未满足主技能前置' };
  }
  if (rank === 0) delete hero.skills[skill];
  else hero.skills[skill] = rank;
  syncHeroDerivedState(state, hero, catalog, true);
  return { ok: true };
}

export function setHeroSecondarySkillRank(
  state: BattleState, id: string, skill: SecondarySkillId, rank: SkillRank, catalog: CombatContentCatalog,
) {
  const hero = state.units[id];
  if (state.hasCombatStarted || rank > getSubSkillMaxAllowedRank(hero.skills, skill)) {
    return { ok: false, error: '场景未满足子技能前置' };
  }
  if (rank === 0) delete hero.subSkills[skill];
  else hero.subSkills[skill] = rank;
  syncHeroDerivedState(state, hero, catalog, true);
  return { ok: true };
}

export function applyHeroBaseClassTemplate(
  state: BattleState, id: string, classId: string, catalog: CombatContentCatalog,
) {
  const template = H4_BASE_CLASS_STARTER_BUILDS[classId];
  const hero = state.units[id];
  hero.skills = { ...template.skills };
  hero.subSkills = { ...template.subSkills };
  hero.selectedAdvancedClassId = null;
  syncHeroDerivedState(state, hero, catalog, true);
  return { ok: true };
}
