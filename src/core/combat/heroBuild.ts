/**
 * 英雄预设技能、进阶职业选择与派生属性同步
 */

import {
  clampSkillsToPrerequisites,
  getDemonSummonRank,
  resolveActiveHeroClass,
  resolveEligibleAdvancedClasses,
} from '../h4Skills';
import { computeUnitStats } from '../modifiers';
import type {
  BattleState,
  BattleUnit,
} from '../types';
import { buildRoundTurnQueue } from './turnQueue';
import type { CombatContentCatalog } from './types';

/** 判断当前是否处于「战斗场景外」（战前整备阶段或战斗结束后），允许切换进阶职业 */
export function canModifyHeroClassOrBuild(state: BattleState): boolean {
  return !state.hasCombatStarted || state.phase === 'finished';
}

/** 根据英雄当前 36 技能树与激活职业，执行双向阶梯收敛并无损重算派生特技与血蓝上限 */
export function syncHeroDerivedState(
  state: BattleState,
  hero: BattleUnit,
  catalog: CombatContentCatalog,
  refillIfPrep = false,
): void {
  if (hero.kind !== 'hero') return;

  const normalized = clampSkillsToPrerequisites(hero.skills, hero.subSkills ?? {});
  hero.skills = normalized.skills;
  hero.subSkills = normalized.subSkills;

  // 使用收敛后的阶位更新双修法术，兼顾初始配置、重置模板和两棵技能树的降阶。
  const demonRank = getDemonSummonRank(hero);
  const known = new Set(hero.knownSpellIds);
  for (const spell of Object.values(catalog.spells)) {
    if (!spell.isDemonSummon) continue;
    if (spell.level <= demonRank) known.add(spell.id);
    else known.delete(spell.id);
  }
  hero.knownSpellIds = Array.from(known);

  const eligible = resolveEligibleAdvancedClasses(hero.skills, hero.subSkills, catalog.advancedClasses);
  if (hero.selectedAdvancedClassId && !eligible.some((c) => c.id === hero.selectedAdvancedClassId)) {
    hero.selectedAdvancedClassId = null;
  }

  const activeCls = resolveActiveHeroClass(
    hero.skills,
    hero.subSkills,
    catalog.advancedClasses,
    hero.selectedAdvancedClassId,
  );
  hero.advancedClassId = activeCls?.id;

  const baseAb = hero.baseAbilities ?? { ...hero.abilities };
  hero.baseAbilities = { ...baseAb };
  const nextAb = { ...baseAb };
  const sub = hero.subSkills ?? {};
  const p = activeCls?.passive;

  // 1. 格斗·近战子技能派生态（3 阶先攻、5 阶近战双重攻击）
  if ((sub.melee ?? 0) >= 3) nextAb.firstStrike = true;
  if ((sub.melee ?? 0) >= 5) nextAb.meleeDoubleStrike = true;

  // 2. 格斗·射击子技能 & 游侠职业（1 阶解锁远程、2 阶无视障碍、3 阶精准射击、4 阶远程先攻、5 阶远程双重攻击）
  if ((sub.archery ?? 0) >= 1 || p?.grantRanged) {
    nextAb.ranged = true;
    hero.baseStats.range = Math.max(hero.baseStats.range, 10);
    if (hero.maxAmmo < 16) {
      hero.maxAmmo = 16;
      hero.ammo = Math.max(hero.ammo, 16);
    }
  }
  if ((sub.archery ?? 0) >= 2) nextAb.noObstaclePenalty = true;
  if ((sub.archery ?? 0) >= 3 || p?.grantLongRange) nextAb.longRange = true;
  if ((sub.archery ?? 0) >= 4) nextAb.rangedFirstStrike = true;
  if ((sub.archery ?? 0) >= 5) nextAb.rangedDoubleStrike = true;

  // 3. 侦查·潜行与进阶职业赋予的战斗特技
  if ((sub.stealth ?? 0) >= 3) nextAb.stealth = true;
  if (p?.grantDeathWard) nextAb.deathWard = true;
  if (p?.grantChaosWard) nextAb.chaosWard = true;
  if (p?.grantFireShield) nextAb.fireShield = true;
  if (p?.grantFireResistant) nextAb.fireResistant = true;
  if (p?.grantFirstStrike) nextAb.firstStrike = true;
  if (p?.grantStunOnHit) nextAb.stunOnHit = true;
  if (p?.grantAgingOnHit) nextAb.agingOnHit = true;
  if (p?.grantPoisonAttack) nextAb.poisonAttack = true;
  if (p?.grantFearAttack) nextAb.fearAttack = true;

  if (hero.statusEffects.grantedAbilities) {
    for (const ga of hero.statusEffects.grantedAbilities) {
      nextAb[ga] = true;
    }
  }
  hero.abilities = nextAb;

  const stats = computeUnitStats(hero, state, catalog);
  if (refillIfPrep && !state.hasCombatStarted) {
    hero.currentHp = stats.maxHp;
    hero.mana = stats.maxMana;
  } else {
    hero.currentHp = Math.min(hero.currentHp, stats.maxHp);
    if (hero.mana !== undefined) {
      hero.mana = Math.min(hero.mana, stats.maxMana);
    }
  }
}

/** 战前调整成功后统一刷新血蓝并重排开战行动队列 */
function refreshPrepStateAfterBuildChange(state: BattleState, catalog: CombatContentCatalog): void {
  if (!state.hasCombatStarted) {
    for (const u of Object.values(state.units)) {
      const s = computeUnitStats(u, state, catalog);
      u.currentHp = s.maxHp;
      if (s.maxMana > 0) u.mana = s.maxMana;
    }
    state.turnQueue = buildRoundTurnQueue(state, catalog);
    state.activeUnitId = state.turnQueue[0] ?? null;
  }
}

/** 战斗场景外自由切换英雄进阶职业 */
export function selectHeroAdvancedClass(
  state: BattleState,
  heroId: string,
  classId: string | null,
  catalog: CombatContentCatalog,
): { ok: boolean; error?: string } {
  if (!canModifyHeroClassOrBuild(state)) {
    return { ok: false, error: '战斗进行中不可切换进阶职业，请于战前整备或战斗结束后切换' };
  }
  const hero = state.units[heroId];
  if (!hero || hero.kind !== 'hero') return { ok: false, error: '仅英雄可切换进阶职业' };

  if (classId !== null) {
    const eligible = resolveEligibleAdvancedClasses(hero.skills, hero.subSkills, catalog.advancedClasses);
    if (!eligible.some((c) => c.id === classId)) {
      return { ok: false, error: '尚未满足该进阶职业的技能树组合条件' };
    }
  }

  hero.selectedAdvancedClassId = classId;
  syncHeroDerivedState(state, hero, catalog, true);
  refreshPrepStateAfterBuildChange(state, catalog);
  const activeCls = resolveActiveHeroClass(
    hero.skills,
    hero.subSkills,
    catalog.advancedClasses,
    hero.selectedAdvancedClassId,
  );
  if (activeCls) {
    state.actionLog.push(`✦ ${hero.name} 于战前整备切换进阶职业为【${activeCls.name}】！`);
  }
  return { ok: true };
}
