/**
 * 《英雄无敌 IV (HoMM4)》全 142 法术统一结算总控入口
 *
 * 实际执行逻辑已按职责拆解至 `./spells/` 子目录：
 * - `helpers.ts`：射程/蓝耗/双轨威力/合法性校验/驱散/召唤与伤害通用辅助
 * - `summonAndNecromancy.ts`：自然召唤、死亡招魂复生、秩序幻象分身
 * - `targetedAndAoe.ts`：两步点选（瞬移/替身/献祭）与区域范围术式（hex_aoe）
 * - `selfAndMass.ts`：全场与自身即时术式
 * - `singleUnit.ts`：单体单位术式（特殊效果 + 标准结算）
 */

import { executeSpiritDetonation } from './spells/spiritDetonation';
import { getCastingRestriction } from './combat/actionRestrictions';
import { checkVictory } from './combat/turnQueue';
import { getDirectSpellOrigin } from './combat/terrainAndTrajectory';
import { getDemonSummonRank } from './h4Skills';
import type { CombatContentCatalog } from './combatEngine';
import {
  isImmuneToLivingEffects,
  isImmuneToMindSpells,
  isMindSpellDef,
} from './creatureTypes';
import { computeUnitStats, getDamageAfterGuards, getDamageRecipient } from './modifiers';
import {
  enforceUnitStatusSlotCap,
  markStatusEffectOrder,
  upsertUnitModifier,
} from './statusCap';
import type {
  BattleState,
  BattleUnit,
  CombatCommand,
  CombatEvent,
  CommandResult,
  StatModifier,
} from './types';
import { executeSanctuarySpell } from './spells/sanctuaryExecutor';
import { castBreaksSanctuary, clearSanctuary } from './spells/sanctuary';
import { classifySpellPolarity } from './spells/polarity';
import type { SpellBranchOutcome, SpellCastContext, SpellExecutionDeps } from './spells/context';
import {
  getEffectiveSpellManaCost,
  getEffectiveSpellRange,
  validateSpellUnitTarget,
} from './spells/helpers';
import { executeSelfAndMassSpell } from './spells/selfAndMass';
import { formatBattleSpellTitle } from './spells/titles';
import { executeRaiseSteeds, executeCorpseLantern, placeRiftMirror } from './spells/battlefieldSpells';
import { executeSingleUnitSpell } from './spells/singleUnit';
import {
  executeIllusionSpell,
  executeNecromancySpell,
  executeSummonCreatureSpell,
} from './spells/summonAndNecromancy';
import { usesManaOverload } from './spells/helpers';
import { createSpellCastPowerContext } from './spells/summonForecast';
import {
  executeAllyToAllySpell,
  executeHexAoeSpell,
  executeTeleportSpell,
} from './spells/targetedAndAoe';

export type { SpellExecutionDeps } from './spells/context';
export {
  allocateHpPoolToStack,
  canPlaceFootprintAt,
  cleanseNegativeEffects,
  cleansePositiveEffects,
  computeDualTrackSpellPower,
  computeMergedStackProjection,
  computeReviveAndHealProjection,
  evaluateIllusionSpell,
  findNearestOpenAnchor,
  findStackableSummonUnit,
  getAvailableCorpseHp,
  getCasterSchoolRank,
  getCreaturePerUnitSpellFactor,
  getEffectiveSpellManaCost,
  getEffectiveSpellRange,
  getNecromancyCorpseRejection,
  getSchoolSpellMultiplier,
  isTargetResistingHostileSpell,
  isUnitOnHighlandPlatform,
  mergeHpPoolIntoExistingStack,
  validateCorpseSpellTarget,
  validateSpellUnitTarget,
} from './spells/helpers';
export type { IllusionCastEvaluation, SpellTargetValidationResult } from './spells/helpers';
export { previewSpellSummonForecast } from './spells/summonForecast';
export type { SpellSummonForecast, SpellSummonMergePreview } from './spells/summonForecast';

/** 统一执行任意 HoMM4 五系法术指令（CAST_SPELL） */
export function executeH4CastSpell(
  state: BattleState,
  unit: BattleUnit,
  command: Extract<CombatCommand, { type: 'CAST_SPELL' }>,
  catalog: CombatContentCatalog,
  events: CombatEvent[],
  deps: SpellExecutionDeps,
): CommandResult {
  const spell = catalog.spells[command.spellId];
  if (unit.isIllusion) {
    return { ok: false, error: '幻象分身无法施放任何法术', events: [] };
  }
  if (!spell || !unit.knownSpellIds.includes(spell.id)) {
    return { ok: false, error: '未习得该术式', events: [] };
  }
  if (spell.isDemonSummon && getDemonSummonRank(unit) < spell.level) {
    return { ok: false, error: `自然魔法与恶魔学均需达到 ${spell.level} 阶`, events: [] };
  }
  if (spell.isAdventureOnly || spell.targetType === 'adventure') {
    return { ok: false, error: `「${spell.name}」为大地图行军术式，战斗棋盘中不可施放`, events: [] };
  }
  const restriction = getCastingRestriction(state, unit);
  if (restriction) {
    return { ok: false, error: restriction.reason, events: [] };
  }

  const overloaded = usesManaOverload(unit, spell);
  const effectiveCost = getEffectiveSpellManaCost(state, unit, spell, catalog.advancedClasses);
  if ((unit.mana ?? 0) < effectiveCost) {
    return { ok: false, error: `灵力不足（需要 ${effectiveCost} MP）`, events: [] };
  }

  const { casterStats, castHook, eff, schoolMult, spellCategory, calcPower } =
    createSpellCastPowerContext(state, unit, spell, catalog);
  const lifeDurationBonus =
    unit.kind === 'hero' && spell.alignment === 'life' && (unit.subSkills?.spirituality ?? 0) >= 3 ? 1 : 0;
  const mindDurationBonus =
    unit.kind === 'hero' && (unit.subSkills?.charm ?? 0) >= 3 ? 1 : 0;

  // 记录施法前各存活单位的有效士气，以便士气法术或驱散后即时重排回合梯队
  const preMoraleByUnitId = new Map<string, number>();
  for (const u of Object.values(state.units)) {
    if (u.status === 'alive') {
      preMoraleByUnitId.set(u.id, computeUnitStats(u, state, catalog).morale);
    }
  }
  const statusModifiedTargets = new Set<BattleUnit>();
  const touchStatusFlag = (t: BattleUnit, flagKey: string) => {
    markStatusEffectOrder(t, state, flagKey);
    statusModifiedTargets.add(t);
  };
  const pushSpellModifier = (t: BattleUnit, mod: StatModifier) => {
    upsertUnitModifier(t, state, { ...mod, spellId: mod.spellId ?? spell.id });
    statusModifiedTargets.add(t);
  };

  const isMindSpell = spellCategory === 'mind' || isMindSpellDef(spell);
  const isTargetBlockedByLiving = (t: BattleUnit) => Boolean(spell.livingOnly && isImmuneToLivingEffects(t));
  const isTargetBlockedByMind = (t: BattleUnit) => Boolean(isMindSpell && isImmuneToMindSpells(t));
  const effectiveRange = getEffectiveSpellRange(state, unit, spell);

  const requireSingleUnit = (allowDead = false): BattleUnit | string => {
    const tUnit = command.targetUnitId ? state.units[command.targetUnitId] : undefined;
    if (!tUnit) return '请选择有效目标单位';
    const check = validateSpellUnitTarget(spell, unit, tUnit, state, catalog, allowDead);
    if (!check.ok) return check.reason;
    const castOrigin = getDirectSpellOrigin(state, unit, spell, tUnit);
    ctx.castOrigin = castOrigin;
    const range = castOrigin === unit ? effectiveRange : getEffectiveSpellRange(state, castOrigin, spell);
    if (range > 0 && deps.getUnitMinDistance(castOrigin, tUnit) > range) {
      return '目标超出施法距离';
    }
    if (!spell.ignoreLos && !allowDead && !deps.checkSpellLineOfSight(state, castOrigin, deps.getUnitOccupiedHexes(tUnit), tUnit).canCast) {
      return '视线被高耸障碍或单位阻挡，无法施法';
    }
    return tUnit;
  };

  const ctx: SpellCastContext = {
    state,
    unit,
    spell,
    eff,
    command,
    catalog,
    events,
    deps,
    casterStats,
    castHook,
    schoolMult,
    lifeDurationBonus,
    mindDurationBonus,
    effectiveRange,
    castOrigin: unit,
    calcPower,
    touchStatusFlag,
    pushSpellModifier,
    isTargetBlockedByLiving,
    isTargetBlockedByMind,
    requireSingleUnit,
    affectedUnitIds: [],
    damageMap: {},
    healMap: {},
    reviveMap: {},
    summonedUnitIds: [],
    displacedUnits: [],
    targetHex: unit.pos,
    noteText: undefined,
  };

  // 净域须在伤害与反射结算前解除；若子执行器拒绝施法，则恢复原有庇护和剩余轮数。
  const breaksSanctuary = unit.statusEffects.sanctuary && castBreaksSanctuary(classifySpellPolarity(spell));
  const priorSanctuaryRounds = unit.statusEffects.sanctuaryRounds;
  if (breaksSanctuary) clearSanctuary(unit);

  // 按目标模型与术式类型分发至对应子执行器
  let abortResult: SpellBranchOutcome = null;
  if (eff === 'shide_ward' || eff === 'hundred_rend_slash' || eff === 'kagura_wind_dance' || eff === 'kagura_encore_dance') {
    abortResult = executeSanctuarySpell(ctx);
  } else if (eff === 'spirit_detonation') {
    abortResult = executeSpiritDetonation(ctx);
  } else if (eff === 'raise_steeds') {
    abortResult = executeRaiseSteeds(ctx);
  } else if (eff === 'corpse_lantern') {
    abortResult = executeCorpseLantern(ctx);
  } else if (eff === 'rift_mirror') {
    abortResult = placeRiftMirror(ctx);
  } else if (eff === 'summon_creature') {
    abortResult = executeSummonCreatureSpell(ctx);
  } else if (eff === 'raise_undead' || eff === 'animate_dead' || eff === 'death_call') {
    abortResult = executeNecromancySpell(ctx);
  } else if (eff === 'teleport') {
    abortResult = executeTeleportSpell(ctx);
  } else if (eff === 'martyr' || eff === 'sacrifice' || eff === 'bell_bond') {
    abortResult = executeAllyToAllySpell(ctx);
  } else if (eff === 'create_illusion' || eff === 'phantom_image') {
    abortResult = executeIllusionSpell(ctx);
  } else if (spell.targetType === 'hex_aoe' || spell.targetType === 'hex_path' || spell.targetType === 'hex_trap') {
    abortResult = executeHexAoeSpell(ctx);
  } else if (spell.targetType === 'self') {
    abortResult = executeSelfAndMassSpell(ctx);
  } else {
    abortResult = executeSingleUnitSpell(ctx);
  }

  if (abortResult) {
    if (!abortResult.ok && breaksSanctuary) {
      unit.statusEffects.sanctuary = true;
      if (priorSanctuaryRounds !== undefined) unit.statusEffects.sanctuaryRounds = priorSanctuaryRounds;
    }
    return abortResult;
  }
  const { castOrigin } = ctx;
  if (castOrigin !== unit) state.actionLog.push(`「${spell.name}」经隙间折镜射出。`);

  // 统一执行单单位最多 20 个 Buff/Debuff 的 FIFO 自动顶替校验
  for (const modTarget of statusModifiedTargets) {
    const evicted = enforceUnitStatusSlotCap(modTarget, undefined, state);
    if (evicted.length > 0) {
      state.actionLog.push(`ℹ ${modTarget.name} 状态栏已满（20/20），自动顶替最早状态：${evicted.join('、')}。`);
    }
  }

  // 若法术或驱散改变了任何单位的有效士气，立即重检本回合士气态并刷新剩余行动梯队
  const moraleChangedIds: string[] = [];
  for (const [uid, prevMorale] of preMoraleByUnitId.entries()) {
    const u = state.units[uid];
    if (!u || u.status !== 'alive') continue;
    const nextMorale = computeUnitStats(u, state, catalog).morale;
    if (nextMorale !== prevMorale) {
      moraleChangedIds.push(uid);
    }
  }
  if (moraleChangedIds.length > 0) {
    deps.syncMidRoundMorale(state, moraleChangedIds, catalog, events);
  }

  // 结算灵力扣除、魔力虹吸与法术枷锁反伤
  unit.mana = Math.max(0, (unit.mana ?? 0) - effectiveCost);
  const overload = unit.statusEffects.manaOverload;
  if (overloaded && overload && --overload.charges === 0) delete unit.statusEffects.manaOverload;
  if (unit.kind === 'hero') {
    unit.spellCardCharge = Math.min(100, (unit.spellCardCharge ?? 0) + 5);
  }
  if (unit.statusEffects?.magicLeechCasterId) {
    const leecher = state.units[unit.statusEffects.magicLeechCasterId];
    if (leecher && leecher.status === 'alive') {
      const lStats = computeUnitStats(leecher, state, catalog);
      leecher.mana = Math.min(lStats.maxMana, (leecher.mana ?? 0) + effectiveCost);
      state.actionLog.push(`☠ 「噬灵魔蛭」从 ${unit.name} 处为 ${leecher.name} 吸取了 ${effectiveCost} 点灵力！`);
    }
  }
  if (unit.statusEffects?.spellShacklePower && unit.statusEffects.spellShacklePower > 0 && unit.status === 'alive') {
    const shackleDmg = Math.max(1, Math.round(unit.statusEffects.spellShacklePower * Math.max(1, effectiveCost / 3)));
    const sourceId = unit.statusEffects.spellShackleCasterId;
    const recipient = getDamageRecipient(state, unit);
    const source = sourceId ? state.units[sourceId] : undefined;
    const damage = recipient.statusEffects.sanctuary ? 0 : getDamageAfterGuards(recipient, shackleDmg, source);
    const kills = deps.applyDamageToUnit(state, unit, shackleDmg, catalog, events, source);
    ctx.damageMap[unit.id] = { damage, kills, grazed: false };
    state.actionLog.push(`⛓ 「咒缚反噬」灼伤施法者 ${unit.name}，造成 ${damage} 点法力反噬！`);
  }

  events.push({
    type: 'SPELL_CAST',
    phase: eff === 'starfall' ? 'mark' : undefined,
    bounceTargetId: ctx.bounceTargetId,
    originHex: castOrigin !== unit ? castOrigin.pos : undefined,
    casterId: unit.id,
    spellId: spell.id,
    spellName: formatBattleSpellTitle(spell),
    vfxKey: spell.vfxKey,
    targetHex: ctx.targetHex,
    targetPath: spell.targetType === 'hex_path' ? command.targetPath?.map(({ q, r }) => ({ q, r })) : undefined,
    affectedUnitIds: ctx.affectedUnitIds,
    damageMap: Object.keys(ctx.damageMap).length > 0 ? ctx.damageMap : undefined,
    healMap: Object.keys(ctx.healMap).length > 0 ? ctx.healMap : undefined,
    reviveMap: Object.keys(ctx.reviveMap).length > 0 ? ctx.reviveMap : undefined,
    summonedUnitIds: ctx.summonedUnitIds.length > 0 ? ctx.summonedUnitIds : undefined,
    displacedUnits: ctx.displacedUnits.length > 0 ? ctx.displacedUnits : undefined,
    noteText: ctx.noteText,
  });

  // 兔化、换位和回收只占本次行动的前半段，保留行动权与行动结束时才消退的状态。
  if ((eff === 'rabbit_transform' || eff === 'puppet_swap' || eff === 'puppet_recycle') && unit.status === 'alive') {
    if (!checkVictory(state, events)) state.pendingPostSpellActionUnitId = unit.id;
    return { ok: true, events };
  }

  deps.consumeActiveUnitTurn(state, unit, events, catalog, command.type);
  if (eff === 'kagura_encore_dance' && command.targetUnitId) {
    const ally = state.units[command.targetUnitId];
    ally.lastEncoreRound = state.round;
    ally.encoreNoCast = true;
    ally.hasWaitedThisRound = false;
    ally.hasActedThisRound = false;
    state.waitQueue = state.waitQueue.filter(id => id !== ally.id);
    state.turnQueue = [ally.id, ...state.turnQueue.filter(id => id !== ally.id)];
  }
  const doll = eff === 'puppet_control' && command.targetUnitId ? state.units[command.targetUnitId] : undefined;
  if (doll?.status === 'alive' && unit.status === 'alive') {
    state.controlledPuppetId = doll.id;
    state.activeUnitId = doll.id;
    events.push({ type: 'TURN_STARTED', unitId: doll.id });
  } else {
    deps.advanceTurn(state, catalog, events);
  }
  return { ok: true, events };
}
