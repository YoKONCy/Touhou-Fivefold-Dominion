/**
 * 召唤、死亡招魂与秩序幻象实时数量预测与共用计算核心
 *
 * 与实际法术结算共享完全相同的双轨法强、技能倍率、残骸生命池截断、
 * 幻象实力门槛与同种叠堆合并算法，确保悬浮提示/战场瞄准数字与实战结算 100% 一致。
 */

import { fieldRepairBudget } from './orderTech';
import { getPuppetRecycleHp, getPuppetRepairHp, getPuppetSummonHp } from './puppets';
import { getUnitMinDistance } from '../combat/spatial';
import { createCreatureUnit } from '../combat/battleSetup';
import { getRevivalCountLimit } from '../combat/stackHealth';
import type { CombatContentCatalog } from '../combat/types';
import { computeHeroSpellEffectivenessMultiplier, resolveActiveHeroClass } from '../h4Skills';
import { computeUnitStats } from '../modifiers';
import { getSpellCastTraitContext } from '../traits';
import type { BattleState, BattleUnit, CreatureDefinition, SpellDef } from '../types';
import {
  allocateHpPoolToStack,
  computeDualTrackSpellPower,
  computeMergedStackProjection,
  computeReviveAndHealProjection,
  evaluateIllusionSpell,
  findStackableSummonUnit,
  getAvailableCorpseHp,
  getEffectiveSpellRange,
  getSchoolSpellMultiplier,
  usesManaOverload,
  MANA_OVERLOAD_MULTIPLIER,
  validateCorpseSpellTarget,
} from './helpers';

export { getPuppetRepairHp } from './puppets';

export type HeroSpellCategory =
  | 'damage'
  | 'heal'
  | 'revive'
  | 'summon'
  | 'raise'
  | 'mind'
  | 'buff_debuff';

export interface SpellSummonMergePreview {
  existingUnitId: string;
  existingName: string;
  prevCount: number;
  nextCount: number;
  addedCount: number;
  nextCurrentHp: number;
}

export interface SpellSummonForecast {
  kind: 'summon' | 'raise_undead' | 'animate_ally' | 'animate_enemy' | 'illusion' | 'repair' | 'recycle';
  unitName: string;
  count: number;
  currentHp: number;
  unitMaxHp: number;
  hpPool: number;
  mergedIntoExisting?: SpellSummonMergePreview;
  /** 悬停棋盘目标时的简短战术浮标文本 */
  shortLabel: string;
  /** 右侧施法预测面板与触控栏展示的实时数量说明（无圆括号） */
  hoverDetail: string;
  /** 法术书与单位详情悬浮框展示的实时数量分析（无圆括号） */
  tooltipLines: string[];
}

/** 统一判别术式所属技能树分类（与结算总控严格保持一致） */
export function classifySpellCategory(spell: SpellDef): HeroSpellCategory {
  const eff = spell.specialEffect ?? 'standard';
  if (eff === 'summon_creature') return 'summon';
  if (eff === 'raise_undead' || eff === 'animate_dead' || eff === 'death_call') return 'raise';
  if (spell.reviveBase || eff === 'guardian_angel') return 'revive';
  if (
    spell.healBase ||
    eff === 'puppet_recycle' ||
    eff === 'divine_intervention' ||
    eff === 'heavenly_shield' ||
    eff === 'regeneration'
  ) {
    return 'heal';
  }
  if (
    eff === 'blind' ||
    eff === 'hypnotize' ||
    eff === 'berserk' ||
    eff === 'confusion' ||
    eff === 'cloud_of_confusion' ||
    eff === 'cowardice' ||
    eff === 'song_of_peace'
  ) {
    return 'mind';
  }
  if (
    spell.damageBase ||
    eff === 'holy_word' ||
    eff === 'holy_shout' ||
    eff === 'hand_of_death' ||
    eff === 'disintegrate' ||
    eff === 'chain_lightning' ||
    eff === 'armageddon' ||
    eff === 'life_drain' ||
    eff === 'sparks' ||
    eff === 'banish'
  ) {
    return 'damage';
  }
  return 'buff_debuff';
}

/** 统一构造双轨施法法强上下文（不修改任何状态，仅供结算与 UI 预览复用） */
export function createSpellCastPowerContext(
  state: BattleState,
  unit: BattleUnit,
  spell: SpellDef,
  catalog: CombatContentCatalog,
  activeCast = true,
) {
  const casterStats = computeUnitStats(unit, state, catalog);
  const castHook = getSpellCastTraitContext(state, unit);

  const eff = spell.specialEffect ?? 'standard';
  const schoolMult = getSchoolSpellMultiplier(unit, spell);
  const activeHeroClass =
    unit.kind === 'hero'
      ? resolveActiveHeroClass(
          unit.skills,
          unit.subSkills,
          catalog.advancedClasses,
          unit.selectedAdvancedClassId,
        )
      : null;
  const spellCategory = classifySpellCategory(spell);
  const subAndClassMult =
    unit.kind === 'hero' && spell.alignment !== 'might'
      ? computeHeroSpellEffectivenessMultiplier(
          unit.skills,
          unit.subSkills,
          activeHeroClass,
          spell.alignment,
          spellCategory,
          {
            spellId: spell.id,
            isFireSpell: Boolean(spell.isFireSpell),
            isIllusion: eff === 'create_illusion' || eff === 'phantom_image',
          },
        )
      : 1;

  const calcPower = (baseValue: number, heroSpWeight: number): number =>
    computeDualTrackSpellPower({
      caster: unit,
      spellId: spell.id,
      baseValue,
      heroSpWeight,
      casterSpellPower: casterStats.spellPower,
      schoolMult,
      subAndClassMult,
      traitMult: castHook.damageMultiplier * (activeCast && usesManaOverload(unit, spell) ? MANA_OVERLOAD_MULTIPLIER : 1),
      catalog,
    });

  return {
    casterStats,
    castHook,
    eff,
    schoolMult,
    activeHeroClass,
    spellCategory,
    subAndClassMult,
    calcPower,
  };
}

/** 取施法者的七曜火矢威力，被动还击不消耗魔力过载。 */
export function getFireBoltPower(state: BattleState, caster: BattleUnit, catalog: CombatContentCatalog, activeCast: boolean) {
  const bolt = catalog.spells.chaos_fire_bolt;
  return createSpellCastPowerContext(state, caster, bolt, catalog, activeCast).calcPower(bolt.damageBase!, 0.5);
}

/** 自然召唤按战场上的单兵生命上限拆分预算，包含首次落地即生效的全军光环。 */
export function getSummonUnitMaxHp(
  state: BattleState, caster: BattleUnit, spell: SpellDef, template: CreatureDefinition,
  existing: BattleUnit | null | undefined, catalog: CombatContentCatalog,
): number {
  if (existing) return computeUnitStats(existing, state, catalog).maxHp;
  if (spell.alignment !== 'nature') return template.baseStats.maxHp;
  const unit = createCreatureUnit(`${caster.id}_summon_preview`, caster.side, template, 1, caster.pos);
  unit.summonKind = 'summoned';
  unit.isSummoned = true;
  unit.summonedByNature = true;
  return computeUnitStats(unit, state, catalog).maxHp;
}

/** 计算召唤类术式的生命预算与基础生成数量 */
export function computeSummonCreaturePlan(
  spell: SpellDef,
  template: CreatureDefinition,
  calcPower: (baseValue: number, heroSpWeight: number) => number,
  caster: Pick<BattleUnit, 'kind' | 'alignment' | 'count'>,
  unitMaxHp = template.baseStats.maxHp,
  spellPower = 0,
) {
  if (spell.id === 'puppet_summon' || spell.id === 'puppet_summon_armed') {
    const hpPool = getPuppetSummonHp(caster.count, unitMaxHp);
    return { budgetHp: hpPool, hpPool, ...allocateHpPoolToStack(hpPool, unitMaxHp) };
  }
  const levelFactor = 0.75 + spell.level * 0.25;
  if (spell.alignment === 'nature') {
    const tierFactor = (template.tier >= 3 ? 0.75 : 1) * (template.tier === 4 ? 0.85 : 1);
    const baseBudget = spell.id.startsWith('caller_summon_')
      ? caster.count * 65 + spellPower * 9
      : calcPower(45, 3) * levelFactor * 0.8832 * tierFactor;
    const heroFactor = caster.kind === 'hero' && caster.alignment === 'nature' ? 0.85 : 1;
    const budgetHp = baseBudget * 1.1 * heroFactor;
    const hpPool = Math.floor(budgetHp);
    return { budgetHp, hpPool, ...allocateHpPoolToStack(hpPool, unitMaxHp) };
  }
  const budgetHp = calcPower(45, 3) * levelFactor;
  const count = Math.max(1, Math.round(budgetHp / Math.max(10, template.baseStats.maxHp)));
  return { budgetHp, count, hpPool: count * unitMaxHp, currentHp: unitMaxHp };
}

/** 计算死亡招魂在残骸充足时可唤起的生命上限。 */
export function getRaiseUndeadBudget(
  spell: SpellDef,
  calcPower: (baseValue: number, heroSpWeight: number) => number,
) {
  if (spell.level <= 1) return calcPower(36, 2.0);
  if (spell.level <= 3) return calcPower(48, 2.8);
  return calcPower(68, 3.8) * (spell.id === 'death_raise_vampires' ? 0.9215 : 1);
}

/** 计算死亡招魂（骷髅/幽魂/血族）的预算、可用生命池与拆分结果 */
export function computeRaiseUndeadPlan(
  spell: SpellDef,
  availableCorpseHp: number,
  template: CreatureDefinition,
  calcPower: (baseValue: number, heroSpWeight: number) => number,
) {
  const budgetHp = getRaiseUndeadBudget(spell, calcPower);
  const effectiveHpPool = Math.floor(Math.min(availableCorpseHp, budgetHp));
  const allocated = allocateHpPoolToStack(effectiveHpPool, template.baseStats.maxHp);
  return { template, budgetHp, effectiveHpPool, allocated };
}

/** 原地复生的生命上限，供结算与无目标施法预览共用。 */
function getAllyRevivalBudget(eff: string, spell: SpellDef, calcPower: (base: number, weight: number) => number) {
  const weight = eff === 'death_call' ? 1.45 : 1.06;
  return Math.max(1, Math.round(calcPower(spell.reviveBase ?? 55, weight)));
}

/** 计算「反魂起尸 / 黄泉呼唤」友军原地复生的可恢复生命与预期结果 */
export function computeAnimateAllyPlan(
  state: BattleState,
  tUnit: BattleUnit,
  eff: string,
  spell: SpellDef,
  calcPower: (baseValue: number, heroSpWeight: number) => number,
  catalog: CombatContentCatalog,
) {
  const unitMaxHp = Math.max(1, computeUnitStats(tUnit, state, catalog).maxHp);
  const curTotal = tUnit.status === 'dead' ? 0 : (tUnit.count - 1) * unitMaxHp + tUnit.currentHp;
  const maxRecoverableTotal = Math.min(
    getRevivalCountLimit(tUnit) * unitMaxHp,
    tUnit.maxCount * unitMaxHp - (tUnit.statusEffects?.consumedCorpseHp ?? 0),
  );
  const recoverableMissing = Math.max(0, maxRecoverableTotal - curTotal);
  const rawBudget = getAllyRevivalBudget(eff, spell, calcPower);
  const revBudget = Math.min(recoverableMissing, rawBudget);
  const proj =
    recoverableMissing > 0
      ? computeReviveAndHealProjection(tUnit, revBudget, unitMaxHp, true, state)
      : {
          revivedCount: 0,
          healedHp: 0,
          nextCount: tUnit.count,
          nextCurrentHp: tUnit.currentHp,
          shouldRestoreAlive: false,
        };
  return {
    unitMaxHp,
    recoverableMissing,
    rawBudget,
    revBudget,
    proj,
  };
}

/** 计算「操纵死尸 / 黄泉呼唤」敌军残骸转化为僵尸 / 怨灵的生命池与拆分结果 */
export function computeEnemyCorpseConversionPlan(
  eff: string,
  availableCorpseHp: number,
  catalog: CombatContentCatalog,
  calcPower: (baseValue: number, heroSpWeight: number) => number,
) {
  const template = eff === 'death_call' ? catalog.creatures.wraith_spirit : catalog.creatures.zombie;
  if (!template) return null;
  const budgetHp = eff === 'death_call' ? calcPower(55.8, 2.88) : calcPower(42, 2.15);
  const effectiveHpPool = Math.floor(Math.min(availableCorpseHp, budgetHp));
  const allocated = allocateHpPoolToStack(effectiveHpPool, template.baseStats.maxHp);
  return { template, budgetHp, effectiveHpPool, allocated };
}

/** 构建叠加合并预览元数据 */
function buildMergePreview(
  state: BattleState,
  existing: BattleUnit,
  addedHpPool: number,
  catalog: CombatContentCatalog,
): SpellSummonMergePreview & { unitMaxHp: number } {
  const unitMaxHp = Math.max(1, computeUnitStats(existing, state, catalog).maxHp);
  const proj = computeMergedStackProjection(existing.count, existing.currentHp, unitMaxHp, addedHpPool);
  return {
    existingUnitId: existing.id,
    existingName: existing.name,
    prevCount: proj.prevCount,
    nextCount: proj.nextCount,
    addedCount: proj.addedCount,
    nextCurrentHp: proj.nextCurrentHp,
    unitMaxHp,
  };
}

/** 构造「召唤生物」预测结果 */
function forecastSummonCreature(
  state: BattleState,
  caster: BattleUnit,
  spell: SpellDef,
  catalog: CombatContentCatalog,
  calcPower: (baseValue: number, heroSpWeight: number) => number,
  targetUnit?: BattleUnit,
): SpellSummonForecast | null {
  const template = spell.summonTemplateId ? catalog.creatures[spell.summonTemplateId] : undefined;
  if (!template) return null;

  const existing = findStackableSummonUnit(state, caster.side, template.id, 'summoned', targetUnit?.pos);

  const effUnitMaxHp = getSummonUnitMaxHp(state, caster, spell, template, existing, catalog);
  const { count, currentHp, hpPool } = computeSummonCreaturePlan(spell, template, calcPower, caster, effUnitMaxHp, computeUnitStats(caster, state, catalog).spellPower);
  if (existing) {
    const merge = buildMergePreview(state, existing, hpPool, catalog);
    return {
      kind: 'summon',
      unitName: template.name,
      count,
      currentHp: merge.nextCurrentHp,
      unitMaxHp: effUnitMaxHp,
      hpPool,
      mergedIntoExisting: {
        existingUnitId: merge.existingUnitId,
        existingName: merge.existingName,
        prevCount: merge.prevCount,
        nextCount: merge.nextCount,
        addedCount: merge.addedCount,
        nextCurrentHp: merge.nextCurrentHp,
      },
      shortLabel: `叠加召唤·${existing.name} +${merge.addedCount || `${hpPool} HP`}`,
      hoverDetail: `并入 ${existing.name}：+${hpPool} HP · 数量 ${existing.count} → ${merge.nextCount} · 队首 ${merge.nextCurrentHp}/${effUnitMaxHp} HP`,
      tooltipLines: [
        `预计召唤：${template.name} ×${count}，共 ${hpPool} HP`,
        `战场已有同种单位：直接并入 ${existing.name}，总数 ${existing.count} → ${merge.nextCount}`,
      ],
    };
  }

  const healthDetail = currentHp < effUnitMaxHp ? `队首 ${currentHp}/${effUnitMaxHp} HP` : `单体 ${effUnitMaxHp} HP`;
  return {
    kind: 'summon',
    unitName: template.name,
    count,
    currentHp,
    unitMaxHp: effUnitMaxHp,
    hpPool,
    shortLabel: `召唤·${template.name} ×${count}`,
    hoverDetail: `预计召唤 ${template.name} ×${count} · ${healthDetail} · 总计 ${hpPool} HP`,
    tooltipLines: [
      `预计召唤：${template.name} ×${count}，${healthDetail} · 共 ${hpPool} HP`,
    ],
  };
}

/** 构造「死亡招魂 / 操纵死尸 / 黄泉呼唤」预测结果 */
function forecastNecromancy(
  state: BattleState,
  caster: BattleUnit,
  spell: SpellDef,
  catalog: CombatContentCatalog,
  calcPower: (baseValue: number, heroSpWeight: number) => number,
  targetUnit?: BattleUnit,
): SpellSummonForecast | null {
  if (state.battleSpellFlags?.necromancyWardActive) return null;
  const eff = spell.specialEffect ?? 'standard';
  const effRange = getEffectiveSpellRange(state, caster, spell);

  // 一、指定了具体残骸目标（棋盘悬停选点）
  if (targetUnit) {
    if (targetUnit.kind !== 'creature') return null;
    if (!validateCorpseSpellTarget(spell, caster, targetUnit, state, catalog).ok) return null;

    if (eff === 'raise_undead') {
      const template = spell.summonTemplateId ? catalog.creatures[spell.summonTemplateId] : undefined;
      if (!template) return null;
      const availableCorpseHp = getAvailableCorpseHp(state, targetUnit, catalog);
      if (availableCorpseHp <= 0) return null;
      const { effectiveHpPool, allocated } = computeRaiseUndeadPlan(
        spell,
        availableCorpseHp,
        template,
        calcPower,
      );
      if (allocated.count <= 0) return null;

      const existing = findStackableSummonUnit(state, caster.side, template.id, 'raised');
      if (existing) {
        const merge = buildMergePreview(state, existing, effectiveHpPool, catalog);
        return {
          kind: 'raise_undead',
          unitName: template.name,
          count: allocated.count,
          currentHp: merge.nextCurrentHp,
          unitMaxHp: merge.unitMaxHp,
          hpPool: effectiveHpPool,
          mergedIntoExisting: {
            existingUnitId: merge.existingUnitId,
            existingName: merge.existingName,
            prevCount: merge.prevCount,
            nextCount: merge.nextCount,
            addedCount: merge.addedCount,
            nextCurrentHp: merge.nextCurrentHp,
          },
          shortLabel:
            merge.addedCount > 0
              ? `招魂·${existing.name} +${merge.addedCount}`
              : `招魂·${existing.name} +${effectiveHpPool}HP`,
          hoverDetail: `汲取 ${effectiveHpPool} HP 叠入 ${existing.name}：+${merge.addedCount} 只 · 数量 ${existing.count} → ${merge.nextCount}，末体 ${merge.nextCurrentHp}/${merge.unitMaxHp} HP`,
          tooltipLines: [],
        };
      }

      const woundedSuffix =
        allocated.currentHp < template.baseStats.maxHp
          ? `，末体 ${allocated.currentHp}/${template.baseStats.maxHp} HP`
          : '';
      return {
        kind: 'raise_undead',
        unitName: template.name,
        count: allocated.count,
        currentHp: allocated.currentHp,
        unitMaxHp: template.baseStats.maxHp,
        hpPool: effectiveHpPool,
        shortLabel: `招魂·${template.name} ×${allocated.count}`,
        hoverDetail: `预计唤起 ${template.name} ×${allocated.count}${woundedSuffix} · 转化 ${effectiveHpPool} HP · 残骸可用 ${availableCorpseHp} HP`,
        tooltipLines: [],
      };
    }

    // Animate Dead / Death Call：友军复生 vs 敌军转化
    if (targetUnit.side === caster.side && !targetUnit.abilities.magicImmune) {
      const plan = computeAnimateAllyPlan(state, targetUnit, eff, spell, calcPower, catalog);
      if (plan.recoverableMissing <= 0 || plan.proj.healedHp <= 0) return null;
      return {
        kind: 'animate_ally',
        unitName: targetUnit.name,
        count: plan.proj.revivedCount,
        currentHp: plan.proj.nextCurrentHp,
        unitMaxHp: plan.unitMaxHp,
        hpPool: plan.proj.healedHp,
        shortLabel:
          plan.proj.revivedCount > 0
            ? `复生·${targetUnit.name} +${plan.proj.revivedCount}`
            : `复生·${targetUnit.name} +${plan.proj.healedHp}HP`,
        hoverDetail:
          plan.proj.revivedCount > 0
            ? `原地复生 +${plan.proj.revivedCount} 名友军 · 数量 ${targetUnit.count} → ${plan.proj.nextCount}，生命池 +${plan.proj.healedHp} HP`
            : `修复前排伤势 +${plan.proj.healedHp} HP · 当前体 ${plan.proj.nextCurrentHp}/${plan.unitMaxHp} HP`,
        tooltipLines: [],
      };
    }

    const availableCorpseHp = getAvailableCorpseHp(state, targetUnit, catalog);
    if (availableCorpseHp <= 0) return null;
    const conv = computeEnemyCorpseConversionPlan(eff, availableCorpseHp, catalog, calcPower);
    if (!conv || conv.allocated.count <= 0) return null;
    const { template, effectiveHpPool, allocated } = conv;

    const existing = findStackableSummonUnit(state, caster.side, template.id, 'raised');
    if (existing) {
      const merge = buildMergePreview(state, existing, effectiveHpPool, catalog);
      return {
        kind: 'animate_enemy',
        unitName: template.name,
        count: allocated.count,
        currentHp: merge.nextCurrentHp,
        unitMaxHp: merge.unitMaxHp,
        hpPool: effectiveHpPool,
        mergedIntoExisting: {
          existingUnitId: merge.existingUnitId,
          existingName: merge.existingName,
          prevCount: merge.prevCount,
          nextCount: merge.nextCount,
          addedCount: merge.addedCount,
          nextCurrentHp: merge.nextCurrentHp,
        },
        shortLabel:
          merge.addedCount > 0
            ? `转化·${existing.name} +${merge.addedCount}`
            : `转化·${existing.name} +${effectiveHpPool}HP`,
        hoverDetail: `汲取 ${effectiveHpPool} HP 转化并入 ${existing.name}：+${merge.addedCount} 只 · 数量 ${existing.count} → ${merge.nextCount}，末体 ${merge.nextCurrentHp}/${merge.unitMaxHp} HP`,
        tooltipLines: [],
      };
    }

    const woundedSuffix =
      allocated.currentHp < template.baseStats.maxHp
        ? `，末体 ${allocated.currentHp}/${template.baseStats.maxHp} HP`
        : '';
    return {
      kind: 'animate_enemy',
      unitName: template.name,
      count: allocated.count,
      currentHp: allocated.currentHp,
      unitMaxHp: template.baseStats.maxHp,
      hpPool: effectiveHpPool,
      shortLabel: `转化·${template.name} ×${allocated.count}`,
      hoverDetail: `敌骸将转化为 ${template.name} ×${allocated.count}${woundedSuffix} · 共 ${effectiveHpPool} HP`,
      tooltipLines: [],
    };
  }

  // 二、未指定具体目标（法术书 / 单位详情悬浮总览：给出法强上限 + 当前场上可用残骸实算）
  if (eff === 'raise_undead') {
    const template = spell.summonTemplateId ? catalog.creatures[spell.summonTemplateId] : undefined;
    if (!template) return null;
    const capBudget = Math.floor(getRaiseUndeadBudget(spell, calcPower));
    const capAlloc = allocateHpPoolToStack(capBudget, template.baseStats.maxHp);
    const existing = findStackableSummonUnit(state, caster.side, template.id, 'raised');

    const corpseCandidates: Array<{
      label: string;
      inRange: boolean;
      score: number;
    }> = [];
    for (const u of Object.values(state.units)) {
      if (u.kind !== 'creature') continue;
      if (!validateCorpseSpellTarget(spell, caster, u, state, catalog).ok) continue;
      const avail = getAvailableCorpseHp(state, u, catalog);
      if (avail <= 0) continue;
      const plan = computeRaiseUndeadPlan(spell, avail, template, calcPower);
      if (plan.allocated.count <= 0) continue;
      const inRange = effRange <= 0 || getUnitMinDistance(caster, u) <= effRange;
      const merge = existing ? buildMergePreview(state, existing, plan.effectiveHpPool, catalog) : null;
      const countText = merge
        ? merge.addedCount > 0
          ? `+${merge.addedCount}至${merge.nextCount}`
          : `+${plan.effectiveHpPool}HP`
        : `×${plan.allocated.count}`;
      corpseCandidates.push({
        label: `${u.name}残骸 ${countText}${inRange ? '' : '·超距'}`,
        inRange,
        score: plan.allocated.count * 10000 + plan.effectiveHpPool,
      });
    }
    corpseCandidates.sort((a, b) => Number(b.inRange) - Number(a.inRange) || b.score - a.score);

    const line1 = existing
      ? `当前法强上限：${template.name} 最多 ×${capAlloc.count} · 法强池 ${capBudget} HP，已有 ${existing.name} ×${existing.count} 可直接叠加`
      : `当前法强上限：${template.name} 最多 ×${capAlloc.count} · 单体 ${template.baseStats.maxHp} HP，法强池 ${capBudget} HP`;
    const line2 =
      corpseCandidates.length > 0
        ? `当前可用残骸：${corpseCandidates.slice(0, 2).map((c) => c.label).join('；')}`
        : '当前战场暂无可用残骸，需等待活体敌军减员或阵亡';

    return {
      kind: 'raise_undead',
      unitName: template.name,
      count: capAlloc.count,
      currentHp: capAlloc.currentHp,
      unitMaxHp: template.baseStats.maxHp,
      hpPool: capBudget,
      shortLabel: `招魂·${template.name} ≤×${capAlloc.count}`,
      hoverDetail: line1,
      tooltipLines: [line1, line2],
    };
  }

  // Animate Dead / Death Call 无指定目标总览
  const allyBudgetCap = getAllyRevivalBudget(eff, spell, calcPower);
  const enemyPlan = computeEnemyCorpseConversionPlan(eff, Infinity, catalog, calcPower);
  const enemyTemplate = enemyPlan?.template;
  const enemyBudgetCap = enemyPlan?.effectiveHpPool ?? 0;
  const enemyCapAlloc = enemyPlan?.allocated ?? { count: 0, currentHp: 0 };

  const samples: Array<{ label: string; inRange: boolean; score: number }> = [];
  for (const u of Object.values(state.units)) {
    if (u.kind !== 'creature') continue;
    if (!validateCorpseSpellTarget(spell, caster, u, state, catalog).ok) continue;
    const inRange = effRange <= 0 || getUnitMinDistance(caster, u) <= effRange;
    if (u.side === caster.side && !u.abilities.magicImmune) {
      const plan = computeAnimateAllyPlan(state, u, eff, spell, calcPower, catalog);
      if (plan.recoverableMissing > 0 && plan.proj.healedHp > 0) {
        const txt =
          plan.proj.revivedCount > 0
            ? `${u.name} 复生+${plan.proj.revivedCount}`
            : `${u.name} 回血+${plan.proj.healedHp}HP`;
        samples.push({
          label: `${txt}${inRange ? '' : '·超距'}`,
          inRange,
          score: plan.proj.revivedCount * 10000 + plan.proj.healedHp,
        });
      }
      continue;
    }
    const avail = getAvailableCorpseHp(state, u, catalog);
    if (avail <= 0) continue;
    const conv = computeEnemyCorpseConversionPlan(eff, avail, catalog, calcPower);
    if (conv && conv.allocated.count > 0) {
      samples.push({
        label: `${u.name}残骸 转${conv.template.name} ×${conv.allocated.count}${inRange ? '' : '·超距'}`,
        inRange,
        score: conv.allocated.count * 10000 + conv.effectiveHpPool,
      });
    }
  }
  samples.sort((a, b) => Number(b.inRange) - Number(a.inRange) || b.score - a.score);

  const line1 = enemyTemplate
    ? `当前上限：友军复生 ${allyBudgetCap} HP · 敌骸转化为 ${enemyTemplate.name} 最多 ×${enemyCapAlloc.count}`
    : `当前上限：友军复生 ${allyBudgetCap} HP`;
  const line2 =
    samples.length > 0
      ? `当前可用残骸：${samples.slice(0, 2).map((s) => s.label).join('；')}`
      : '当前战场暂无可复生友军或可转化敌骸';

  return {
    kind: 'animate_enemy',
    unitName: enemyTemplate?.name ?? '亡灵',
    count: enemyCapAlloc.count,
    currentHp: enemyCapAlloc.currentHp,
    unitMaxHp: enemyTemplate?.baseStats.maxHp ?? 16,
    hpPool: enemyBudgetCap,
    shortLabel: enemyTemplate ? `转化·${enemyTemplate.name} ≤×${enemyCapAlloc.count}` : spell.name,
    hoverDetail: line1,
    tooltipLines: [line1, line2],
  };
}

/** 构造「蜃楼幻影 / 月镜分身」预测结果 */
function forecastIllusion(
  state: BattleState,
  caster: BattleUnit,
  spell: SpellDef,
  catalog: CombatContentCatalog,
  traitMult: number,
  targetUnit?: BattleUnit,
): SpellSummonForecast | null {
  if (targetUnit) {
    const evalRes = evaluateIllusionSpell(spell, caster, targetUnit, state, catalog, traitMult);
    if (!evalRes.ok) return null;
    const cDef = catalog.creatures[targetUnit.defId];
    if (!cDef) return null;
    const existing = findStackableSummonUnit(state, caster.side, cDef.id, 'illusion');
    if (existing) {
      const merge = buildMergePreview(state, existing, evalRes.illusionHpPool, catalog);
      return {
        kind: 'illusion',
        unitName: cDef.name,
        count: evalRes.count,
        currentHp: merge.nextCurrentHp,
        unitMaxHp: merge.unitMaxHp,
        hpPool: evalRes.illusionHpPool,
        mergedIntoExisting: {
          existingUnitId: merge.existingUnitId,
          existingName: merge.existingName,
          prevCount: merge.prevCount,
          nextCount: merge.nextCount,
          addedCount: merge.addedCount,
          nextCurrentHp: merge.nextCurrentHp,
        },
        shortLabel:
          merge.addedCount > 0
            ? `叠加幻象·${cDef.name} +${merge.addedCount}`
            : `叠加幻象·${cDef.name} +${evalRes.illusionHpPool}HP`,
        hoverDetail: `幻化 ${evalRes.illusionHpPool} HP 叠入已有幻象：+${merge.addedCount} 只 · 数量 ${existing.count} → ${merge.nextCount} · 幻象无法施法`,
        tooltipLines: [],
      };
    }

    const woundedSuffix =
      evalRes.currentHp < cDef.baseStats.maxHp
        ? `，末体 ${evalRes.currentHp}/${cDef.baseStats.maxHp} HP`
        : '';
    return {
      kind: 'illusion',
      unitName: cDef.name,
      count: evalRes.count,
      currentHp: evalRes.currentHp,
      unitMaxHp: cDef.baseStats.maxHp,
      hpPool: evalRes.illusionHpPool,
      shortLabel: `幻象·${cDef.name} ×${evalRes.count}`,
      hoverDetail: `可复制 ${cDef.name} ×${evalRes.count}${woundedSuffix} · 复制池 ${evalRes.illusionHpPool} HP · 幻象无法施法`,
      tooltipLines: [],
    };
  }

  // 未指定具体目标：枚举场上全部存活兵种，调用 evaluateIllusionSpell 实算可复制数量
  const effRange = getEffectiveSpellRange(state, caster, spell);
  const candidates: Array<{
    target: BattleUnit;
    cDef: CreatureDefinition;
    count: number;
    currentHp: number;
    hpPool: number;
    inRange: boolean;
    mergeNextCount?: number;
  }> = [];

  for (const u of Object.values(state.units)) {
    if (u.status !== 'alive' || u.kind !== 'creature') continue;
    const evalRes = evaluateIllusionSpell(spell, caster, u, state, catalog, traitMult);
    if (!evalRes.ok) continue;
    const cDef = catalog.creatures[u.defId];
    if (!cDef) continue;
    const existing = findStackableSummonUnit(state, caster.side, cDef.id, 'illusion');
    const merge = existing ? buildMergePreview(state, existing, evalRes.illusionHpPool, catalog) : null;
    candidates.push({
      target: u,
      cDef,
      count: evalRes.count,
      currentHp: evalRes.currentHp,
      hpPool: evalRes.illusionHpPool,
      inRange: effRange <= 0 || getUnitMinDistance(caster, u) <= effRange,
      mergeNextCount: merge?.nextCount,
    });
  }

  candidates.sort((a, b) => Number(b.inRange) - Number(a.inRange) || b.hpPool - a.hpPool);
  const top = candidates[0];
  const line1 =
    candidates.length > 0
      ? `当前可复制数量：${candidates
          .slice(0, 3)
          .map((c) => {
            const mergeText = c.mergeNextCount ? `，并入共${c.mergeNextCount}` : '';
            return `${c.target.name} ×${c.count}${mergeText}${c.inRange ? '' : '·超距'}`;
          })
          .join('；')}`
      : '当前战力对比无法复制场上任何兵种，可提高施法威力或选择较弱的兵种';
  const line2 = '幻化出的分身不保留施法能力';

  return {
    kind: 'illusion',
    unitName: top?.cDef.name ?? '幻象',
    count: top?.count ?? 0,
    currentHp: top?.currentHp ?? 0,
    unitMaxHp: top?.cDef.baseStats.maxHp ?? 1,
    hpPool: top?.hpPool ?? 0,
    shortLabel: top ? `幻象·${top.cDef.name} ×${top.count}` : spell.name,
    hoverDetail: line1,
    tooltipLines: [line1, line2],
  };
}

/**
 * 为「召唤 / 招魂 / 复生 / 幻象复制」生成实时预测对象
 *
 * - 传入 `targetUnit` 时返回精准到具体目标堆叠的结算预测
 * - 不传 `targetUnit` 时返回法术书悬停所需的当前战场实时估算行
 */
export function previewSpellSummonForecast(
  state: BattleState,
  caster: BattleUnit,
  spell: SpellDef,
  catalog: CombatContentCatalog,
  targetUnit?: BattleUnit,
): SpellSummonForecast | null {
  if (!caster || caster.isIllusion) return null;
  const eff = spell.specialEffect ?? 'standard';
  if (eff === 'field_repair' || eff === 'puppet_repair' || eff === 'puppet_recycle') {
    if (!targetUnit || !(eff === 'field_repair' ? targetUnit.abilities.mechanical : targetUnit.abilities.puppet) || targetUnit.side !== caster.side || targetUnit.status !== 'alive') return null;
    const puppetMaxHp = computeUnitStats(targetUnit, state, catalog).maxHp;
    const recycle = eff === 'puppet_recycle';
    const recipient = recycle ? caster : targetUnit;
    const unitMaxHp = recycle ? computeUnitStats(caster, state, catalog).maxHp : puppetMaxHp;
    const hp = eff === 'field_repair' ? fieldRepairBudget(caster.count, computeUnitStats(caster, state, catalog).spellPower)
      : recycle ? getPuppetRecycleHp(targetUnit, puppetMaxHp) : getPuppetRepairHp(caster.count, puppetMaxHp);
    const repair = computeReviveAndHealProjection(recipient, hp, unitMaxHp, false, state);
    const prefix = recycle ? `消耗${targetUnit.name} ×${targetUnit.count}，${caster.name}` : '';
    const detail = `${prefix}恢复 ${repair.healedHp} 生命 · 数量 ${recipient.count} → ${repair.nextCount} · 队首 ${repair.nextCurrentHp}/${unitMaxHp} HP`;
    return {
      kind: recycle ? 'recycle' : 'repair', unitName: recipient.name, count: repair.revivedCount, currentHp: repair.nextCurrentHp,
      unitMaxHp, hpPool: repair.healedHp, shortLabel: `${recycle ? '回收' : '修缮'}·${targetUnit.name}`, hoverDetail: detail, tooltipLines: [detail],
    };
  }
  const isSummon = eff === 'summon_creature';
  const isNecro = eff === 'raise_undead' || eff === 'animate_dead' || eff === 'death_call';
  const isIllusion = eff === 'create_illusion' || eff === 'phantom_image';
  if (!isSummon && !isNecro && !isIllusion) return null;

  const { castHook, calcPower } = createSpellCastPowerContext(state, caster, spell, catalog);
  if (isSummon) return forecastSummonCreature(state, caster, spell, catalog, calcPower, targetUnit);
  if (isNecro) return forecastNecromancy(state, caster, spell, catalog, calcPower, targetUnit);
  return forecastIllusion(state, caster, spell, catalog, castHook.damageMultiplier, targetUnit);
}
