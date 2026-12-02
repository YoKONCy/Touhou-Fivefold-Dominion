/**
 * 统一属性修饰器管线（Modifier Stack）+ 全 36 技能树数值引擎 + 全 48 职业判定与光环引擎 + DLC 组合神器套装引擎
 */

import { hasResonance, nearestSpiritGuard } from './spells/forestSpirits';
import { hasActiveStealth, inRadarCoverage } from './spells/orderTech';
import { computeArmyAlignmentMorale } from './alignment';
import { creatureSpellTitle } from './spells/titles';
import { getMountHp, MOUNTED_SPEED_BONUS } from './combat/shields';
import { isEngagedInMelee } from './combat/footprints';
import { getEquippedSets, resolveHeroEquipment } from './equipment';
import { isImmuneToMorale, isUndeadUnit } from './creatureTypes';
import { getFootprintHexes, minHexSetDistance } from './hex';
import {
  ALL_PRIMARY_SKILL_IDS,
  ALL_SECONDARY_SKILL_IDS,
  COMBAT_DEFENSE_PCT_BY_RANK,
  COMBAT_GRAZE_BONUS_BY_RANK,
  MAGIC_MANA_BONUS_BY_RANK,
  MAGIC_PRIMARY_SKILL_IDS,
  MAGIC_RESISTANCE_BY_RANK,
  resolveActiveHeroClass,
  resolveEligibleAdvancedClasses,
  TACTICS_DEFENSE_PCT_BY_RANK,
  TACTICS_INITIATIVE_BY_RANK,
  TACTICS_OFFENSE_PCT_BY_RANK,
  TACTICS_SPEED_BY_RANK,
} from './h4Skills';
import { HERO_TRAIT_REGISTRY } from './traits';
import { resolveUnitSummonKind } from './types';
import type {
  ActiveFieldAura,
  AdvancedClassDef,
  ArtifactDef,
  ArtifactSetDef,
  BattleState,
  BattleUnit,
  ComputedUnitStats,
  PrimarySkillId,
  SecondarySkillId,
  SkillRank,
  StatBreakdownItem,
  StatKey,
  StatModifier,
} from './types';

import { blocksNewFieldBuff } from './spells/buffSeal';

export function getFieldAuraModifiers(unit: BattleUnit, aura: ActiveFieldAura) {
  if (unit.abilities.magicImmune) return [];
  if (unit.side === aura.casterSide) return blocksNewFieldBuff(unit, aura.appliedCommand) ? [] : aura.allyModifiers;
  return unit.abilities.debuffWard && !aura.damageBearing ? [] : aura.enemyModifiers;
}

/**
 * 核心数据注册表接口（供引擎解耦注入，方便测试与后期扩展）
 */
export interface GameDataRegistry {
  advancedClasses: Record<string, AdvancedClassDef>;
  artifacts: Record<string, ArtifactDef>;
  artifactSets: Record<string, ArtifactSetDef>;
}

/**
 * 根据 HoMM4 完整 36 技能树规则实时判定英雄当前生效的进阶/基础职业
 * 支持玩家在战斗场景外主动切换至任意已满足条件的进阶组合职业（selectedClassId）。
 */
export function resolveAdvancedClass(
  skills: Partial<Record<PrimarySkillId, SkillRank>>,
  advancedClasses: Record<string, AdvancedClassDef>,
  subSkills?: Partial<Record<SecondarySkillId, SkillRank>>,
  selectedClassId?: string | null,
): AdvancedClassDef | null {
  return resolveActiveHeroClass(skills, subSkills, advancedClasses, selectedClassId);
}

/** 便捷重导出：查询英雄已解锁的全部可切换进阶职业 */
export { resolveEligibleAdvancedClasses };

/** 兵种、附魔和当前英雄职业提供的近战吸血共用同一比例。 */
export function getMeleeLifeDrainRatio(
  unit: BattleUnit, registry: GameDataRegistry,
  heroClass = unit.kind === 'hero' ? resolveActiveHeroClass(unit.skills, unit.subSkills, registry.advancedClasses, unit.selectedAdvancedClassId) : null,
): number {
  if (unit.abilities.lifeDraining || unit.statusEffects.vampiricTouch) return 0.5;
  return heroClass?.passive?.grantVampiric ? heroClass.passive.vampiricRatio ?? 0.5 : 0;
}

/** 幽冥威慑授予骨龙的击退型恐惧，普通恐惧仅压制反击。 */
export function getMeleeFearEffect(unit: BattleUnit) {
  return unit.statusEffects.auraOfFear ? 'knockback' : unit.abilities.fearAttack;
}

/**
 * 计算英雄当前激活的《极速风暴》组合神器套装
 */
export function resolveActiveArtifactSets(
  equippedIds: readonly string[],
  artifacts: Record<string, ArtifactDef>,
  sets: Record<string, ArtifactSetDef>,
): ArtifactSetDef[] {
  return getEquippedSets(resolveHeroEquipment(equippedIds, artifacts).equipped, sets);
}

/** 影遁潜行深潜安全距离：周围 6 格内无存活敌军时效果翻倍 */
export const STEALTH_DEEP_SAFE_RANGE = 6;

/** 替身雏偶优先承伤，承伤者自身的减免和护盾随后生效。 */
export function getDamageRecipient(state: BattleState, target: BattleUnit): BattleUnit {
  const martyr = state.units[target.statusEffects.martyrProtectedByUnitId ?? ''];
  return martyr?.status === 'alive' && martyr.side === target.side ? martyr : target;
}

export const PUPPET_SWAP_REDUCTION_PERCENT = 25;
export const PUPPET_SWAP_ARMOR_PIERCE_PERCENT = 50;
export const SUMMON_WARD_REDUCTION_PERCENT = 40;

/** 承伤者的减免在护盾前生效，预估与实扣使用同一来源并只取整一次。 */
export function getDamageAfterGuards(unit: BattleUnit, damage: number, source: BattleUnit | undefined): number {
  if (damage <= 0) return damage;
  const swap = unit.statusEffects.puppetSwapGuard ? 1 - PUPPET_SWAP_REDUCTION_PERCENT / 100 : 1;
  const ward = unit.abilities.summonWard && source && resolveUnitSummonKind(source) ? 1 - SUMMON_WARD_REDUCTION_PERCENT / 100 : 1;
  return swap === 1 && ward === 1 ? damage : Math.max(1, Math.round(damage * swap * ward));
}

/** 判断具备「影遁潜行」的单位周围 6 格内是否没有任何存活敌军（满足时潜行额外获得一倍效果） */
export function isStealthDeepened(unit: BattleUnit, state: BattleState): boolean {
  if (!hasActiveStealth(state, unit) || unit.status !== 'alive') return false;
  const myHexes = getFootprintHexes(unit.pos, unit.footprint);
  for (const other of Object.values(state.units)) {
    if (other.status !== 'alive' || other.side === unit.side) continue;
    const otherHexes = getFootprintHexes(other.pos, other.footprint);
    if (minHexSetDistance(myHexes, otherHexes) <= STEALTH_DEEP_SAFE_RANGE) {
      return false;
    }
  }
  return true;
}

/** 计算某阶梯等级在给定阈值数组下达成的段数（例如 [2, 4, 5] 下 Lv.4 返回 2） */
function countThresholds(rank: number, thresholds: readonly number[]): number {
  let c = 0;
  for (const t of thresholds) {
    if (rank >= t) c += 1;
  }
  return c;
}

export function getSpiritDamageShare(state: BattleState, recipient: BattleUnit, damage: number, registry: GameDataRegistry) {
  const guard = nearestSpiritGuard(state, recipient);
  if (!guard) return;
  const hp = (guard.count - 1) * computeUnitStats(guard, state, registry).maxHp + guard.currentHp;
  return { guard, amount: Math.min(hp, Math.round(damage * 0.35)) };
}

export function previewGuardedDamage(state: BattleState, recipient: BattleUnit, damage: number, source: BattleUnit, registry: GameDataRegistry) {
  const incoming = getDamageAfterGuards(recipient, damage, source);
  return incoming - (getSpiritDamageShare(state, recipient, incoming, registry)?.amount ?? 0);
}

/**
 * 聚合单位当前全部生效的 StatModifier
 * 完整覆盖：阵营士气、同队英雄 36 技能全军光环、英雄个人技能树与 48 职业被动、
 * 敌方威压职业光环、特质、神器套装、符卡领域、防御姿态与 20 槽位运行时 Buff/Debuff。
 */
export function collectUnitModifiers(
  unit: BattleUnit,
  state: BattleState,
  registry: GameDataRegistry,
): StatModifier[] {
  const list: StatModifier[] = [];

  if (getMountHp(unit) > 0) {
    list.push({ id: 'steeds:speed', sourceName: '冥驹骑乘', stat: 'speed', value: MOUNTED_SPEED_BONUS, mode: 'flat', remainingRounds: null });
  }

  // 1. 阵营五角星混编士气修正（机械与不死完全免疫正负士气）
  const aliveAllies = Object.values(state.units).filter((u) => u.side === unit.side && u.status === 'alive');
  if (hasResonance(state, unit, 'air', aliveAllies)) {
    list.push({ id: 'resonance:windMove', sourceName: '风之灵脉', stat: 'speed', mode: 'flat', value: 2, remainingRounds: null },
      { id: 'resonance:windGraze', sourceName: '风之灵脉', stat: 'grazeChance', mode: 'flat', value: 0.1, remainingRounds: null });
  }
  if (hasResonance(state, unit, 'earth', aliveAllies)) {
    list.push({ id: 'resonance:earthArmor', sourceName: '岩之灵脉', stat: 'defense', mode: 'percent', value: 0.15, remainingRounds: null },
      { id: 'resonance:earthResist', sourceName: '岩之灵脉', stat: 'magicResistance', mode: 'flat', value: 0.15, remainingRounds: null });
  }
  if (unit.abilities.puppet && aliveAllies.some(a => a.abilities.puppeteer)) {
    for (const [stat, value] of [['grazeChance', 0.1], ['attack', 2], ['defense', 2], ['speed', 2]] as const) {
      list.push({ id: 'puppet:' + stat, sourceName: '密偶连线', stat, value, mode: 'flat', remainingRounds: null });
    }
  }
  if (!isImmuneToMorale(unit) && aliveAllies.some(a => a.abilities.taiko)) {
    list.push({ id: 'taiko', sourceName: '太鼓齐鸣', stat: 'morale', value: 1, mode: 'flat', remainingRounds: null });
  }
  if (unit.statusEffects.arcaneHex === 'misfortune') {
    list.push({ id: 'arcane:misfortune', sourceName: '厄运流转', stat: 'luck', value: -10, mode: 'flat', remainingRounds: null });
  }
  const allyAlignments = aliveAllies.map((u) => u.alignment);
  const alignmentMorale = computeArmyAlignmentMorale(allyAlignments);
  const moraleImmune = isImmuneToMorale(unit);
  if (alignmentMorale.moraleDelta !== 0 && !moraleImmune) {
    list.push({
      id: 'sys:alignment_morale',
      stat: 'morale',
      mode: 'flat',
      value: alignmentMorale.moraleDelta,
      sourceName: alignmentMorale.reason,
      remainingRounds: null,
    });
  }

  // 1b. 原版 HoMM4 不死同队士气惩罚：同队存在不死生物时，令所有非死亡阵营且吃士气的友军额外 -2 士气
  const hasAliveUndeadAlly = aliveAllies.some((a) => isUndeadUnit(a));
  if (hasAliveUndeadAlly && unit.alignment !== 'death' && !moraleImmune) {
    list.push({
      id: 'sys:undead_ally_morale',
      stat: 'morale',
      mode: 'flat',
      value: -2,
      sourceName: '同队不死威压 (-2)',
      remainingRounds: null,
    });
  }

  // 2. 同队存活英雄的 HoMM4 指挥型主/子技能全军光环 + 职业全军光环（取己方最高阶位防无限叠乘）
  const bestPrimary: Partial<Record<PrimarySkillId, number>> = {};
  const bestSub: Partial<Record<SecondarySkillId, number>> = {};
  let bestClassAllyMorale = 0;
  let bestClassAllyLuck = 0;
  let bestClassAllySpeed = 0;
  let bestClassAllyInit = 0;
  let bestClassAllyOff = 0;
  let bestClassAllyDef = 0;
  let bestClassAllyHp = 0;
  let worstEnemyMorale = 0;

  for (const other of Object.values(state.units)) {
    if (other.status !== 'alive' || other.kind !== 'hero') continue;
    const otherClass = resolveAdvancedClass(
      other.skills,
      registry.advancedClasses,
      other.subSkills,
      other.selectedAdvancedClassId,
    );
    const p = otherClass?.passive;

    if (other.side === unit.side) {
      for (const pk of ALL_PRIMARY_SKILL_IDS) {
        const r = other.skills[pk] ?? 0;
        if (r > (bestPrimary[pk] ?? 0)) bestPrimary[pk] = r;
      }
      if (other.subSkills) {
        for (const sk of ALL_SECONDARY_SKILL_IDS) {
          const r = other.subSkills[sk] ?? 0;
          if (r > (bestSub[sk] ?? 0)) bestSub[sk] = r;
        }
      }
      if (p) {
        bestClassAllyMorale = Math.max(bestClassAllyMorale, p.allyMoraleDelta ?? 0);
        bestClassAllyLuck = Math.max(bestClassAllyLuck, p.allyLuckDelta ?? 0);
        bestClassAllySpeed = Math.max(bestClassAllySpeed, p.allySpeedDelta ?? 0);
        bestClassAllyInit = Math.max(bestClassAllyInit, p.allyInitiativeDelta ?? 0);
        bestClassAllyOff = Math.max(bestClassAllyOff, p.allyOffensePct ?? 0);
        bestClassAllyDef = Math.max(bestClassAllyDef, p.allyDefensePct ?? 0);
        bestClassAllyHp = Math.max(bestClassAllyHp, p.allyHpPct ?? 0);
      }
    } else if (p?.enemyMoraleDelta) {
      worstEnemyMorale = Math.min(worstEnemyMorale, p.enemyMoraleDelta);
    }
  }

  // 2a. 战术主技能（移速 +1/+1/+2/+2/+3，先手 +1~+5）+ 进攻/防御/领导子技能全军光环
  const tacticsRank = bestPrimary.tactics ?? 0;
  if (tacticsRank > 0) {
    const tacSpd = TACTICS_SPEED_BY_RANK[tacticsRank] ?? 0;
    const tacInit = TACTICS_INITIATIVE_BY_RANK[tacticsRank] ?? 0;
    if (tacSpd > 0) {
      list.push({
        id: 'sys:tactics_spd',
        stat: 'speed',
        mode: 'flat',
        value: tacSpd,
        sourceName: `战术行军 Lv.${tacticsRank}`,
        remainingRounds: null,
      });
    }
    if (tacInit > 0) {
      list.push({
        id: 'sys:tactics_init',
        stat: 'initiative',
        mode: 'flat',
        value: tacInit,
        sourceName: `战术先手 Lv.${tacticsRank}`,
        remainingRounds: null,
      });
    }
  }
  const offenseRank = bestSub.offense ?? 0;
  if (offenseRank > 0) {
    list.push({
      id: 'sys:sub_offense',
      stat: 'attack',
      mode: 'percent',
      value: TACTICS_OFFENSE_PCT_BY_RANK[offenseRank] ?? offenseRank * 0.1,
      sourceName: `子技能·进攻 Lv.${offenseRank}`,
      remainingRounds: null,
    });
  }
  const defenseRank = bestSub.defense ?? 0;
  if (defenseRank > 0) {
    list.push({
      id: 'sys:sub_defense',
      stat: 'defense',
      mode: 'percent',
      value: TACTICS_DEFENSE_PCT_BY_RANK[defenseRank] ?? defenseRank * 0.1,
      sourceName: `子技能·防御 Lv.${defenseRank}`,
      remainingRounds: null,
    });
  }
  const leadershipRank = bestSub.leadership ?? 0;
  if (leadershipRank > 0) {
    if (!moraleImmune) {
      list.push({
        id: 'sys:sub_leadership_morale',
        stat: 'morale',
        mode: 'flat',
        value: leadershipRank,
        sourceName: `子技能·领导 Lv.${leadershipRank}`,
        remainingRounds: null,
      });
    }
    list.push({
      id: 'sys:sub_leadership_luck',
      stat: 'luck',
      mode: 'flat',
      value: leadershipRank,
      sourceName: `子技能·领导 Lv.${leadershipRank}`,
      remainingRounds: null,
    });
  }

  // 2b. 侦查下属全军光环（寻路移速 / 航海闪避敏捷）
  const pathRank = bestSub.pathfinding ?? 0;
  const pathSpd = countThresholds(pathRank, [3, 5]);
  if (pathSpd > 0) {
    list.push({
      id: 'sys:sub_pathfinding',
      stat: 'speed',
      mode: 'flat',
      value: pathSpd,
      sourceName: `子技能·寻路 Lv.${pathRank}`,
      remainingRounds: null,
    });
  }
  const seamRank = bestSub.seamanship ?? 0;
  if (seamRank > 0) {
    list.push(
      {
        id: 'sys:sub_seam_graze',
        stat: 'grazeChance',
        mode: 'flat',
        value: seamRank * 0.02,
        sourceName: `子技能·航海 Lv.${seamRank}`,
        remainingRounds: null,
      },
      {
        id: 'sys:sub_seam_atk',
        stat: 'attack',
        mode: 'percent',
        value: seamRank * 0.02,
        sourceName: `子技能·航海 Lv.${seamRank}`,
        remainingRounds: null,
      },
      {
        id: 'sys:sub_seam_def',
        stat: 'defense',
        mode: 'percent',
        value: seamRank * 0.02,
        sourceName: `子技能·航海 Lv.${seamRank}`,
        remainingRounds: null,
      },
    );
  }

  // 2c. 贵族主/子技能战斗等价（精锐动员/理财幸运/采矿锻甲/外交士气）
  const nobilityRank = bestPrimary.nobility ?? 0;
  if (nobilityRank > 0) {
    list.push({
      id: 'sys:nobility_hp',
      stat: 'maxHp',
      mode: 'percent',
      value: nobilityRank * 0.03,
      sourceName: `贵族·精锐动员 Lv.${nobilityRank}`,
      remainingRounds: null,
    });
  }
  const estatesRank = bestSub.estates ?? 0;
  const estatesLuck = countThresholds(estatesRank, [2, 4, 5]);
  if (estatesLuck > 0) {
    list.push({
      id: 'sys:sub_estates',
      stat: 'luck',
      mode: 'flat',
      value: estatesLuck,
      sourceName: `子技能·理财 Lv.${estatesRank}`,
      remainingRounds: null,
    });
  }
  const miningRank = bestSub.mining ?? 0;
  if (miningRank > 0) {
    list.push({
      id: 'sys:sub_mining',
      stat: 'defense',
      mode: 'percent',
      value: miningRank * 0.02,
      sourceName: `子技能·采矿锻甲 Lv.${miningRank}`,
      remainingRounds: null,
    });
  }
  const diploRank = bestSub.diplomacy ?? 0;
  const diploMorale = countThresholds(diploRank, [2, 4, 5]);
  if (diploMorale > 0 && !moraleImmune) {
    list.push({
      id: 'sys:sub_diplomacy',
      stat: 'morale',
      mode: 'flat',
      value: diploMorale,
      sourceName: `子技能·外交号召 Lv.${diploRank}`,
      remainingRounds: null,
    });
  }

  // 2d. 进阶职业全军光环（注意 H4 原版中 General / Lord Commander / Field Marshal / Warden 仅加成己方生物部队，不叠英雄本身）
  const isCreature = unit.kind === 'creature';
  if (bestClassAllyMorale > 0 && !moraleImmune && isCreature) {
    list.push({ id: 'class_aura:morale', stat: 'morale', mode: 'flat', value: bestClassAllyMorale, sourceName: '职业光环·战意鼓舞', remainingRounds: null });
  }
  if (bestClassAllyLuck > 0 && isCreature) {
    list.push({ id: 'class_aura:luck', stat: 'luck', mode: 'flat', value: bestClassAllyLuck, sourceName: '职业光环·福运伴身', remainingRounds: null });
  }
  if (bestClassAllySpeed > 0 && isCreature) {
    list.push({ id: 'class_aura:spd', stat: 'speed', mode: 'flat', value: bestClassAllySpeed, sourceName: '职业光环·疾行军令', remainingRounds: null });
  }
  if (bestClassAllyInit > 0 && isCreature) {
    list.push({ id: 'class_aura:init', stat: 'initiative', mode: 'flat', value: bestClassAllyInit, sourceName: '职业光环·奇袭先手', remainingRounds: null });
  }
  if (bestClassAllyOff > 0 && isCreature) {
    list.push({ id: 'class_aura:off', stat: 'attack', mode: 'percent', value: bestClassAllyOff, sourceName: '职业光环·全军突击', remainingRounds: null });
  }
  if (bestClassAllyDef > 0 && isCreature) {
    list.push({ id: 'class_aura:def', stat: 'defense', mode: 'percent', value: bestClassAllyDef, sourceName: '职业光环·铁壁方阵', remainingRounds: null });
  }
  if (bestClassAllyHp > 0 && isCreature) {
    list.push({ id: 'class_aura:hp', stat: 'maxHp', mode: 'percent', value: bestClassAllyHp, sourceName: '职业光环·军魂强体', remainingRounds: null });
  }
  if (worstEnemyMorale < 0 && !moraleImmune && !unit.abilities.magicImmune) {
    list.push({ id: 'class_aura:enemy_fear', stat: 'morale', mode: 'flat', value: worstEnemyMorale, sourceName: '敌方职业威压', remainingRounds: null });
  }

  // 3. 英雄固有特质静态加成
  for (const traitId of unit.innateTraitIds) {
    const trait = HERO_TRAIT_REGISTRY[traitId];
    if (trait?.getPassiveModifiers) {
      list.push(...trait.getPassiveModifiers(unit, state));
    }
  }

  // 4. 英雄个人 36 技能树静态加成 + 激活职业加成 + 神器套装
  let heroMaxMoraleOverride = false;
  let heroMaxLuckOverride = false;

  if (unit.kind === 'hero') {
    const sk = unit.skills;
    const sub = unit.subSkills ?? {};

    // 格斗主技能提升英雄自身的防御力与擦弹率。
    const combatRank = sk.combat ?? 0;
    if (combatRank > 0) {
      list.push({
        id: 'hero_sk:combat_def',
        stat: 'defense',
        mode: 'percent',
        value: COMBAT_DEFENSE_PCT_BY_RANK[combatRank] ?? combatRank * 0.2,
        sourceName: `格斗防卫 Lv.${combatRank}`,
        remainingRounds: null,
      });
      list.push({
        id: 'hero_sk:combat_graze',
        stat: 'grazeChance',
        mode: 'flat',
        value: COMBAT_GRAZE_BONUS_BY_RANK[combatRank],
        sourceName: `格斗擦弹 Lv.${combatRank}`,
        remainingRounds: null,
      });
    }
    const mrRank = sub.magic_resistance ?? 0;
    if (mrRank > 0) {
      list.push({
        id: 'hero_sub:mres',
        stat: 'magicResistance',
        mode: 'flat',
        value: MAGIC_RESISTANCE_BY_RANK[mrRank] ?? mrRank * 0.2,
        sourceName: `子技能·魔抗 Lv.${mrRank}`,
        remainingRounds: null,
      });
    }

    // 侦查主技能 & 潜行子技能
    const scoutRank = sk.scouting ?? 0;
    if (scoutRank > 0) {
      list.push(
        { id: 'hero_sk:scout_init', stat: 'initiative', mode: 'flat', value: scoutRank, sourceName: `侦查 Lv.${scoutRank}`, remainingRounds: null },
        { id: 'hero_sk:scout_graze', stat: 'grazeChance', mode: 'flat', value: scoutRank * 0.03, sourceName: `侦查洞察 Lv.${scoutRank}`, remainingRounds: null },
      );
    }
    if ((sub.stealth ?? 0) > 0 && !inRadarCoverage(state, unit)) {
      list.push({ id: 'hero_sub:stealth', stat: 'grazeChance', mode: 'flat', value: sub.stealth! * 0.05, sourceName: `子技能·潜行 Lv.${sub.stealth}`, remainingRounds: null });
    }

    // 五系魔法主技能法强 + 五系对称灵力上限子技能（灵性/巫术/神秘/魔咒/冥想：各 +10/阶 最大灵力）
    let magicRankSum = 0;
    for (const mk of MAGIC_PRIMARY_SKILL_IDS) {
      magicRankSum += sk[mk] ?? 0;
    }
    if (magicRankSum > 0) {
      const spBonus = Math.min(12, Math.floor(magicRankSum * 0.5));
      if (spBonus > 0) {
        list.push({ id: 'hero_sk:magic_sp', stat: 'spellPower', mode: 'flat', value: spBonus, sourceName: `五系魔导修为 (+${spBonus})`, remainingRounds: null });
      }
    }
    const manaSubList: Array<{ key: SecondarySkillId; name: string }> = [
      { key: 'spirituality', name: '灵性' },
      { key: 'wizardry', name: '巫术' },
      { key: 'occultism', name: '神秘' },
      { key: 'conjuration', name: '魔咒' },
      { key: 'meditation', name: '冥想' },
    ];
    for (const ms of manaSubList) {
      const r = sub[ms.key] ?? 0;
      if (r > 0) {
        list.push({
          id: `hero_sub:${ms.key}`,
          stat: 'maxMana',
          mode: 'flat',
          value: MAGIC_MANA_BONUS_BY_RANK[r] ?? r * 10,
          sourceName: `子技能·${ms.name} Lv.${r}`,
          remainingRounds: null,
        });
      }
    }

    // 激活进阶/基础职业属性加成与专属被动（如幻冥魔导常驻残影、先知灵甲）
    const advClass = resolveAdvancedClass(
      unit.skills,
      registry.advancedClasses,
      unit.subSkills,
      unit.selectedAdvancedClassId,
    );
    if (advClass) {
      advClass.bonuses.forEach((b, idx) => {
        list.push({
          ...b,
          id: `class:${advClass.id}:${idx}`,
          remainingRounds: null,
        });
      });
      if (advClass.passive?.grantPermanentBlur && !unit.statusEffects?.blur) {
        list.push({
          id: `class:${advClass.id}:blur_graze`,
          stat: 'grazeChance',
          mode: 'flat',
          value: 0.25,
          sourceName: `职业·${advClass.name}`,
          remainingRounds: null,
        });
      }
      if (advClass.passive?.heroMaxMorale) heroMaxMoraleOverride = true;
      if (advClass.passive?.heroMaxLuck) heroMaxLuckOverride = true;
    }

    // 5. 装备单件与组合神器套装加成
    const { equipped } = resolveHeroEquipment(unit.equippedArtifactIds, registry.artifacts);
    for (const [index, art] of equipped.entries()) {
      art.modifiers.forEach((m, idx) => {
        list.push({ ...m, id: `art:${art.id}:${index}:${idx}`, remainingRounds: null });
      });
    }
    const activeSets = getEquippedSets(equipped, registry.artifactSets);
    for (const setDef of activeSets) {
      setDef.modifiers.forEach((m, idx) => {
        list.push({ ...m, id: `set:${setDef.id}:${idx}`, remainingRounds: null });
      });
    }
  }

  // 6. 战场符卡结界领域加成（全魔法免疫单位同时无视友方增益与敌方减益魔法结界！）
  if (state.activeFieldAura && !unit.abilities.magicImmune) {
    const aura = state.activeFieldAura;
    const mods = getFieldAuraModifiers(unit, aura);
    mods.forEach((m, idx) => {
      list.push({ ...m, id: `aura:${aura.id}:${idx}`, remainingRounds: aura.remainingRounds });
    });
  }

  // 7. 单位自身运行时临时修饰器（法术、药水）
  list.push(...unit.modifiers);

  // 8. 防御姿态（叠加生命系「守护者 Defender」法术时额外再 +50% 防御！）
  if (unit.isDefending) {
    list.push({
      id: 'sys:defend_stance',
      stat: 'defense',
      mode: 'percent',
      value: 0.35,
      sourceName: '防御姿态 (+35%)',
      remainingRounds: 1,
    });
    if (unit.statusEffects?.defenderBonus) {
      list.push({
        id: 'sys:defender_spell_stance',
        stat: 'defense',
        mode: 'percent',
        value: 0.5,
        sourceName: '术式·不动如山 (+50%)',
        remainingRounds: 1,
      });
    }
  }

  if (unit.statusEffects.industryLinkRounds) {
    for (const [stat, value] of [['attack', 2], ['defense', 3], ['magicResistance', 0.2]] as const) {
      list.push({ id: 'industry:' + stat, stat, value, mode: 'flat', sourceName: '重工联网', remainingRounds: unit.statusEffects.industryLinkRounds });
    }
  }
  if (unit.statusEffects.moduleOverclock) list.push({ id: 'overclock:speed', stat: 'speed', mode: 'flat', value: 3, sourceName: '模块超频', remainingRounds: unit.statusEffects.moduleOverclock.rounds });
  if (unit.statusEffects.empDisabled) list.push({ id: 'emp:initiative', stat: 'initiative', mode: 'flat', value: -3, sourceName: '电磁失能', remainingRounds: 1 });
  // 9. 特技被动与异常状态修正
  if (hasActiveStealth(state, unit)) {
    const deepened = isStealthDeepened(unit, state);
    list.push({
      id: 'sys:stealth_graze',
      stat: 'grazeChance',
      mode: 'flat',
      value: deepened ? 0.32 : 0.16,
      sourceName: deepened ? '特技·影遁潜行·深潜×2' : '特技·影遁潜行',
      remainingRounds: null,
    });
  }
  if (unit.statusEffects?.blur) {
    list.push({
      id: 'sys:spell_blur_graze',
      stat: 'grazeChance',
      mode: 'flat',
      value: 0.25,
      sourceName: '术式·蜃气残影',
      remainingRounds: null,
    });
  }
  if (unit.statusEffects?.terrifiedRounds > 0) {
    list.push({
      id: 'sys:status_terrified',
      stat: 'defense',
      mode: 'percent',
      value: -0.15,
      sourceName: '状态·噩梦震慑 (-15%防)',
      remainingRounds: unit.statusEffects.terrifiedRounds,
    });
  }

  // 10. 博丽圣军师（极高士气）/ 幻想乐师（极高幸运）恒定上限锁定标记
  if (heroMaxMoraleOverride && !moraleImmune) {
    list.push({
      id: 'class:hero_max_morale',
      stat: 'morale',
      mode: 'flat',
      value: 10,
      sourceName: '职业·神佑信念(士气恒定满值)',
      remainingRounds: null,
    });
  }
  if (heroMaxLuckOverride) {
    list.push({
      id: 'class:hero_max_luck',
      stat: 'luck',
      mode: 'flat',
      value: 10,
      sourceName: '职业·神乐吉祥(幸运恒定满值)',
      remainingRounds: null,
    });
  }

  return list;
}

/**
 * 单独计算实时魔法抗性，供施法判定使用。
 */
export function getUnitEffectiveMagicResistance(
  unit: BattleUnit,
  state: BattleState,
  registry: GameDataRegistry,
): number {
  if (unit.abilities.magicImmune) return 1;
  const rockBonus = hasResonance(state, unit, 'earth') ? 0.15 : 0;
  let total = rockBonus + unit.baseStats.magicResistance + (unit.statusEffects.industryLinkRounds ? 0.2 : 0);

  for (const traitId of unit.innateTraitIds) {
    const trait = HERO_TRAIT_REGISTRY[traitId];
    if (trait?.getPassiveModifiers) {
      for (const m of trait.getPassiveModifiers(unit, state)) {
        if (m.stat === 'magicResistance') {
          total += m.mode === 'percent' ? unit.baseStats.magicResistance * m.value : m.value;
        }
      }
    }
  }

  if (unit.kind === 'hero') {
    const mrRank = unit.subSkills?.magic_resistance ?? 0;
    if (mrRank > 0) {
      total += MAGIC_RESISTANCE_BY_RANK[mrRank] ?? mrRank * 0.2;
    }
    const advClass = resolveAdvancedClass(
      unit.skills,
      registry.advancedClasses,
      unit.subSkills,
      unit.selectedAdvancedClassId,
    );
    if (advClass) {
      for (const b of advClass.bonuses) {
        if (b.stat === 'magicResistance') {
          total += b.mode === 'percent' ? unit.baseStats.magicResistance * b.value : b.value;
        }
      }
    }
    const { equipped } = resolveHeroEquipment(unit.equippedArtifactIds, registry.artifacts);
    for (const art of equipped) {
      for (const m of art.modifiers) {
        if (m.stat === 'magicResistance') {
          total += m.mode === 'percent' ? unit.baseStats.magicResistance * m.value : m.value;
        }
      }
    }
    for (const setDef of getEquippedSets(equipped, registry.artifactSets)) {
      for (const m of setDef.modifiers) {
        if (m.stat === 'magicResistance') {
          total += m.mode === 'percent' ? unit.baseStats.magicResistance * m.value : m.value;
        }
      }
    }
  }

  if (state.activeFieldAura && !unit.abilities.magicImmune) {
    const aura = state.activeFieldAura;
    const mods = getFieldAuraModifiers(unit, aura);
    for (const m of mods) {
      if (m.stat === 'magicResistance') {
        total += m.mode === 'percent' ? unit.baseStats.magicResistance * m.value : m.value;
      }
    }
  }

  for (const m of unit.modifiers) {
    if (m.stat === 'magicResistance') {
      total += m.mode === 'percent' ? unit.baseStats.magicResistance * m.value : m.value;
    }
  }

  const capped = Math.max(-0.5, Math.min(1, total));
  return Number((unit.statusEffects.boundaryMark ? capped / 2 : capped).toFixed(3));
}

const STAT_KEYS: readonly StatKey[] = [
  'attack',
  'defense',
  'minDamage',
  'maxDamage',
  'maxHp',
  'speed',
  'initiative',
  'range',
  'morale',
  'luck',
  'magicResistance',
  'grazeChance',
  'spellPower',
  'maxMana',
];

/**
 * 计算单位的最终有效属性与每一条修饰器的中文明细
 */
export function computeUnitStats(
  unit: BattleUnit,
  state: BattleState,
  registry: GameDataRegistry,
): ComputedUnitStats {
  const mods = collectUnitModifiers(unit, state, registry);
  const breakdowns: Partial<Record<StatKey, StatBreakdownItem[]>> = {};

  const result = {
    attack: unit.baseStats.attack,
    defense: unit.baseStats.defense,
    minDamage: unit.baseStats.minDamage,
    maxDamage: unit.baseStats.maxDamage,
    maxHp: unit.baseStats.maxHp,
    speed: unit.baseStats.speed,
    initiative: unit.baseStats.initiative,
    range: unit.baseStats.range,
    morale: unit.baseStats.morale,
    luck: unit.baseStats.luck,
    magicResistance: unit.baseStats.magicResistance,
    grazeChance: unit.baseStats.grazeChance,
    spellPower: unit.baseStats.spellPower,
    maxMana: unit.baseStats.maxMana,
  };

  for (const key of STAT_KEYS) {
    const base = unit.baseStats[key];
    let percentSum = 0;
    let flatSum = 0;
    const items: StatBreakdownItem[] = [];

    for (const mod of mods) {
      if (mod.stat !== key) continue;
      if (mod.mode === 'percent') {
        percentSum += mod.value;
        const pct = Math.round(mod.value * 100);
        items.push({
          sourceName: mod.sourceName,
          deltaText: `${pct >= 0 ? '+' : ''}${pct}%`,
        });
      } else {
        flatSum += mod.value;
        const text =
          key === 'grazeChance' || key === 'magicResistance'
            ? `${mod.value >= 0 ? '+' : ''}${Math.round(mod.value * 100)}%`
            : `${mod.value >= 0 ? '+' : ''}${mod.value}`;
        items.push({
          sourceName: mod.sourceName,
          deltaText: text,
        });
      }
    }

    let finalVal = base * (1 + percentSum) + flatSum;
    if (key === 'defense' && state.controlledPuppetId === unit.id) {
      finalVal *= 1.5;
      items.push({ sourceName: creatureSpellTitle('puppet_control'), deltaText: '+50%' });
    }
    if (unit.statusEffects.boundaryMark && (key === 'defense' || key === 'magicResistance')) {
      finalVal = (key === 'magicResistance' ? Math.max(-0.5, Math.min(1, finalVal)) : finalVal) / 2;
      items.push({ sourceName: creatureSpellTitle('ferry_boundary'), deltaText: '减半' });
    }
    if (key === 'speed' && unit.statusEffects.hookSlow) {
      finalVal *= 0.5;
      items.push({ sourceName: '链钩减速', deltaText: '-50%' });
    }
    if (key === 'speed' && !unit.abilities.teleport && !unit.abilities.globalTeleport && isEngagedInMelee(state, unit)) {
      finalVal *= 0.6;
      items.push({ sourceName: '近战交战', deltaText: '-40%' });
    }
    if (key === 'grazeChance') {
      finalVal = Math.max(0, Math.min(0.85, Number(finalVal.toFixed(3))));
      if (inRadarCoverage(state, unit)) {
        finalVal = Math.max(0, Number((finalVal - 0.05).toFixed(3)));
        items.push({ sourceName: '雷达反隐', deltaText: '-5%' });
      }
    } else if (key === 'magicResistance') {
      finalVal = unit.abilities.magicImmune
        ? 1
        : Math.max(-0.5, Math.min(1.0, Number(finalVal.toFixed(3))));
    } else if (key === 'morale' || key === 'luck') {
      finalVal = Math.max(-10, Math.min(10, Math.round(finalVal)));
    } else if (key === 'maxMana' || key === 'spellPower') {
      finalVal = Math.max(0, Math.round(finalVal));
    } else {
      finalVal = Math.max(1, Math.round(finalVal));
    }

    result[key] = finalVal;
    if (items.length > 0) {
      breakdowns[key] = items;
    }
  }

  if (result.maxDamage < result.minDamage) {
    result.maxDamage = result.minDamage;
  }

  return {
    ...result,
    breakdowns,
  };
}
