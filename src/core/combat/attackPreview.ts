import { isAnchored, windStrikeExposed } from '../spells/forestSpirits';
import { isConcealed, unitVisibleTo } from '../spells/stealth';
/**
 * 攻击预估器（悬停敌方单位时实时计算精确伤害、弹道阻挡诊断与反击风险）
 */

import { cannonAimHexes, cannonBlastScale, cannonMagicBonus } from '../spells/sanctuary';
import { isImmuneToLivingEffects, isUndeadUnit } from '../creatureTypes';
import { BOULDER_THROW_TITLE, formatBattleSpellTitle } from '../spells/titles';
import {
  getFootprintHexes,
  getHexRange,
  hexEquals,
  hexKey,
  minHexSetDistance,
  reconstructHexPath,
  type HexCoord,
} from '../hex';
import { computeUnitStats, getDamageAfterGuards, getDamageRecipient, getUnitEffectiveMagicResistance, getMeleeFearEffect, getMeleeLifeDrainRatio } from '../modifiers';
import type { AreaRangedPreview, AttackPreview, BattleState, BattleUnit } from '../types';
import { getAttackStatusRestriction, getPeaceRestriction, getRangedSealLabel, isRangedSealed } from './actionRestrictions';
import { ONI_THROW_DAMAGE_PERCENT, traceChainPull } from './displacement';
import {
  calculateDamageRange,
  canRebirth,
  canUnitRetaliateThisRound,
  computeLightningStrikeDamage,
  computePoisonAttackDamage,
  computeStoneGazeThreshold,
  hasDoubleStrikeForMode,
  resolveExchangeMode,
  simulateKills,
} from './damage';
import {
  findBestMeleeApproachHex,
  getDragonBreathPath,
  getFearKnockbackPath,
  getMeleeReachAgainst,
  getThreeWingArcHexes,
  getUnitOccupiedHexes,
  getUnitReachableMap,
} from './spatial';
import {
  buildAreaRangedTrajectoryPreview,
  buildRangedTrajectoryPreview,
  checkAreaRangedCapability,
  legalCannonAimHexes,
  checkRangedCapability,
  evaluateRangedRetaliation,
} from './terrainAndTrajectory';
import { crossesKnownMine, hasPhysicalShot, inRadarCoverage, usesCloseMissile } from '../spells/orderTech';

import { projectedBoundaryMark } from '../spells/ferryBoundary';
import type { CombatContentCatalog } from './types';

/** 飞石轰击（areaRanged）完全范围溅射半径：落点中心 + 周围 2 环（共 19 格） */
export const AREA_RANGED_RADIUS = 2;

function isReplySuppressed(attacker: BattleUnit, defender: BattleUnit, ranged: boolean, state: BattleState, ambush: boolean): boolean {
  if (!ranged && defender.abilities.exorcismBonusMagic) return true;
  if (!ranged && defender.abilities.counterSuppression) return false;
  if (ambush) return true;
  if (!ranged && attacker.abilities.windStrikeNoRetal && windStrikeExposed(state, defender)) return true;
  return Boolean(attacker.abilities.noRetaliation || (ranged ? attacker.abilities.preventReturnFire : state.controlledPuppetId === attacker.id));
}

/** 攻击预估器：悬停敌方单位时实时计算精确伤害、弹道阻挡诊断与反击风险 */
export function previewAttack(
  state: BattleState,
  attackerId: string,
  targetId: string,
  catalog: CombatContentCatalog,
  preferredMoveTo?: HexCoord,
  forceMelee = false,
): AttackPreview {
  const invalid = (reason: string): AttackPreview => ({
    valid: false,
    reason,
    isRanged: false,
    rangedPenaltyTier: 'full',
    rangedMultiplier: 1,
    exchangeMode: 'one_way',
    expectedMinDamage: 0,
    expectedMaxDamage: 0,
    expectedMinKills: 0,
    expectedMaxKills: 0,
    willRetaliate: false,
    retaliationMinDamage: 0,
    retaliationMaxDamage: 0,
    retaliationMinKills: 0,
    retaliationMaxKills: 0,
    losStatus: 'blocked',
    highGroundBonus: false,
    targetGrazeChance: 0,
    notes: [],
  });

  let attacker = state.units[attackerId];
  const defender = state.units[targetId];
  if (!attacker || !defender || attacker.status !== 'alive' || defender.status !== 'alive') {
    return invalid('无效目标');
  }
  if (attacker.side === defender.side) {
    return invalid('不可攻击友军');
  }
  const restriction = getAttackStatusRestriction(state, attacker, defender, catalog);
  if (restriction) {
    return { ...invalid(restriction.reason), blockedLabel: restriction.label };
  }
  let ambush = isConcealed(state, attacker);

  const rangedCheck = checkRangedCapability(state, attacker, defender, catalog);
  const useRanged = !forceMelee && !preferredMoveTo && (attacker.abilities.cannonMinRange
    ? legalCannonAimHexes(state, attacker, defender, catalog).length > 0
    : rangedCheck.canRanged);
  const rangedTrajectory =
    hasPhysicalShot(attacker) && !forceMelee
      ? buildRangedTrajectoryPreview(state, attacker, defender, rangedCheck)
      : null;
  const rangedBlockReason =
    rangedTrajectory && rangedTrajectory.blocked ? rangedTrajectory.reason : undefined;

  let finalAtkPos = attacker.pos;
  let movePath: HexCoord[] | undefined;

  if (!useRanged) {
    const rangedSeal = isRangedSealed(attacker) && rangedBlockReason ? getRangedSealLabel(attacker) : undefined;
    if (attacker.abilities.noMelee) {
      const blockedReason = rangedSeal
        ? `${rangedBlockReason}，该单位也无法主动近战。`
        : rangedBlockReason ?? '近战禁手：无法发起近战攻击';
      const baseInvalid = invalid(blockedReason);
      return {
        ...baseInvalid,
        blockedLabel: rangedSeal,
        rangedBlockReason,
        trajectory: rangedTrajectory,
        losStatus: rangedCheck.los.status,
      };
    }
    const approach = findBestMeleeApproachHex(state, attacker, defender, catalog, preferredMoveTo);
    if (!approach) {
      let blockedReason = forceMelee
        ? '超出本回合近战移动范围'
        : rangedBlockReason ?? '超出本回合移动与攻击范围';
      if (rangedSeal) blockedReason += '，本回合近战也无法触及目标。';
      const atkHasAmmoHyp = Boolean(attacker.abilities.unlimitedShots) || attacker.ammo > 0;
      const defHasAmmoHyp = Boolean(defender.abilities.unlimitedShots) || defender.ammo > 0;
      const hypotheticalRanged = Boolean(
        !forceMelee && attacker.abilities.ranged && !isRangedSealed(attacker) && atkHasAmmoHyp && rangedCheck.distance > 1,
      );
      const hypAtk = calculateDamageRange(
        state,
        attacker,
        defender,
        attacker.pos,
        hypotheticalRanged,
        1,
        1,
        catalog,
      );
      const defStatsHyp = computeUnitStats(defender, state, catalog);
      const atkStatsHyp = computeUnitStats(attacker, state, catalog);
      const hypWillRet =
        !isReplySuppressed(attacker, defender, hypotheticalRanged, state, ambush) &&
        canUnitRetaliateThisRound(defender, hypotheticalRanged) &&
        (!hypotheticalRanged || Boolean(defender.abilities.ranged && !isRangedSealed(defender) && defHasAmmoHyp));
      const hypRet = hypWillRet
        ? calculateDamageRange(state, defender, attacker, defender.pos, hypotheticalRanged, 1, 1, catalog)
        : { minDamage: 0, maxDamage: 0 };
      const hypMode = resolveExchangeMode(attacker, defender, hypWillRet, hypotheticalRanged);
      return {
        valid: false,
        reason: blockedReason,
        blockedLabel: rangedSeal,
        rangedBlockReason,
        trajectory: rangedTrajectory,
        isRanged: hypotheticalRanged,
        rangedPenaltyTier: hypotheticalRanged ? rangedCheck.penaltyTier : 'full',
        rangedMultiplier: hypotheticalRanged ? rangedCheck.rangePenalty || 1 : 1,
        exchangeMode: hypMode,
        expectedMinDamage: hypAtk.minDamage,
        expectedMaxDamage: hypAtk.maxDamage,
        expectedMinKills: simulateKills(defender, hypAtk.minDamage, defStatsHyp.maxHp),
        expectedMaxKills: simulateKills(defender, hypAtk.maxDamage, defStatsHyp.maxHp),
        willRetaliate: hypWillRet,
        retaliationMinDamage: hypRet.minDamage,
        retaliationMaxDamage: hypRet.maxDamage,
        retaliationMinKills: simulateKills(attacker, hypRet.minDamage, atkStatsHyp.maxHp),
        retaliationMaxKills: simulateKills(attacker, hypRet.maxDamage, atkStatsHyp.maxHp),
        losStatus: hypotheticalRanged ? rangedCheck.los.status : 'clear',
        highGroundBonus: hypAtk.highGroundBonus,
        targetGrazeChance: hypotheticalRanged ? defStatsHyp.grazeChance : 0,
        notes: [...hypAtk.notes, blockedReason],
      };
    }
    finalAtkPos = approach;
    if (!hexEquals(approach, attacker.pos)) {
      const reachable = getUnitReachableMap(state, attacker, catalog);
      movePath = reconstructHexPath(reachable, approach) ?? undefined;
    }
  }

  if (movePath) {
    const observedPath = attacker.abilities.teleport || attacker.abilities.globalTeleport ? [finalAtkPos] : movePath;
    if (ambush && observedPath.some(pos => inRadarCoverage(state, attacker, pos))) ambush = false;
    const mark = projectedBoundaryMark(state, attacker, movePath);
    if (mark) attacker = { ...attacker, statusEffects: { ...attacker.statusEffects, boundaryMark: mark } };
  }
  const chargeSteps = !useRanged && movePath && movePath.length > 1 ? movePath.length - 1 : 0;

  const shotMultiplier = useRanged ? rangedCheck.rangePenalty * (usesCloseMissile(attacker, rangedCheck.distance) ? 1.2 : 1) : 1;
  const atkRange = calculateDamageRange(
    state,
    attacker,
    defender,
    finalAtkPos,
    useRanged,
    1,
    shotMultiplier,
    catalog,
    chargeSteps, true, useRanged ? rangedCheck : undefined,
  );
  const defStats = computeUnitStats(defender, state, catalog);
  const atkStats = computeUnitStats(attacker, state, catalog);

  const hasDoubleStrike = hasDoubleStrikeForMode(attacker, useRanged);

  const finalAtkHexes = getFootprintHexes(finalAtkPos, attacker.footprint);
  const defenderHexes = getUnitOccupiedHexes(defender);
  const finalMeleeDist = minHexSetDistance(finalAtkHexes, defenderHexes);
  const defenderMeleeReach = getMeleeReachAgainst(defender, attacker);
  const isLongWeaponPoke = !useRanged && finalMeleeDist > defenderMeleeReach;

  const fear = getMeleeFearEffect(attacker);
  const fearSuppressRetaliation = Boolean(
    !useRanged &&
      fear &&
      !isImmuneToLivingEffects(defender) &&
      !defender.abilities.magicImmune,
  );
  const fearKnockback = fearSuppressRetaliation && fear === 'knockback';
  const defenderRetaliationReady = canUnitRetaliateThisRound(defender, useRanged);
  let willRetaliate = false;
  let retaliationTarget: BattleUnit = attacker;
  let retaliationInterceptedBy: BattleUnit | null = null;
  let counterMissile = false;
  let retRange = { minDamage: 0, maxDamage: 0, highGroundBonus: false, notes: [] as string[] };
  const suppressReply = isReplySuppressed(attacker, defender, useRanged, state, ambush);
  if (!suppressReply && !fearSuppressRetaliation && defenderRetaliationReady && !(useRanged && attacker.abilities.areaRanged)) {
    if (!useRanged) {
      if (!isLongWeaponPoke) {
        willRetaliate = true;
        retRange = calculateDamageRange(state, defender, attacker, defender.pos, false, 1, 1, catalog);
      }
    } else {
      const defRet = evaluateRangedRetaliation(state, defender, attacker, catalog);
      if (defRet.canRetaliate) {
        willRetaliate = true;
        retaliationTarget = defRet.actualTarget;
        retaliationInterceptedBy = defRet.interceptedBy;
        counterMissile = usesCloseMissile(defender, defRet.distance);
        retRange = calculateDamageRange(
          state,
          defender,
          retaliationTarget,
          defender.pos,
          true,
          1,
          defRet.rangePenalty * (counterMissile ? 1.2 : 1),
          catalog, 0, true, defRet.ray,
        );
      }
    }
  }

  const retTargetStats =
    retaliationTarget.id === attacker.id
      ? atkStats
      : computeUnitStats(retaliationTarget, state, catalog);

  const exchangeMode = resolveExchangeMode(attacker, defender, willRetaliate, useRanged);
  const retaliationFearKnockback = !useRanged && willRetaliate && getMeleeFearEffect(defender) === 'knockback' &&
    !attacker.abilities.magicImmune && !isImmuneToLivingEffects(attacker);
  const fearInterruptsFollowUp = retaliationFearKnockback && hasDoubleStrike &&
    getFearKnockbackPath(state, defender, { ...attacker, pos: finalAtkPos }).length > 1;
  const followUp = hasDoubleStrike && getDamageRecipient(state, defender).statusEffects.shideWardRounds
    ? calculateDamageRange(state, attacker, defender, finalAtkPos, useRanged, 1, shotMultiplier,
        catalog, chargeSteps, true, useRanged ? rangedCheck : undefined, { wardConsumed: true })
    : atkRange;
  const totalMinDmg = atkRange.minDamage + (hasDoubleStrike && !fearInterruptsFollowUp ? followUp.minDamage : 0);
  const totalMaxDmg = atkRange.maxDamage + (hasDoubleStrike && (!fearInterruptsFollowUp || attacker.abilities.block) ? followUp.maxDamage : 0);
  const atkRawFS = useRanged
    ? Boolean(attacker.abilities.rangedFirstStrike)
    : Boolean(attacker.abilities.firstStrike);
  const defRawFS = useRanged
    ? Boolean(defender.abilities.rangedFirstStrike)
    : Boolean(defender.abilities.firstStrike);
  const notes = [...atkRange.notes];
  if (attacker.abilities.woundingStrike && attacker.side !== defender.side) notes.push('命中造成重伤 2 回合，回复量降低 65%');
  if (!useRanged && defender.abilities.exorcismBonusMagic) notes.push('破魔巨炮无法近战反击');
  if (movePath && crossesKnownMine(state, attacker, movePath)) notes.push('路径经过已显形的绊雷，触雷将中断移动和攻击。');
  if (useRanged && usesCloseMissile(attacker, rangedCheck.distance)) notes.push('近防导弹（主目标120%，一格内其他敌军受到50%溅射）');
  if (counterMissile) notes.push('敌方以导弹回击，主目标受到 120% 伤害，相邻友军受到一半溅射伤害。');
  if (suppressReply && (useRanged ? attacker.abilities.preventReturnFire : state.controlledPuppetId === attacker.id)) notes.push(useRanged ? '远程禁手（敌方无法回击）' : '操纵近战禁手（敌方无法反击）');
  if (useRanged && attacker.abilities.arcaneShot) {
    notes.push('秘法咒弹（追加 25% 魔法伤害，九种效果等概率触发，星尘迸裂可波及目标周围 2 格内的敌军）');
  }
  if (useRanged && attacker.abilities.chainHook) {
    const { path, toRear } = traceChainPull(state, attacker, defender);
    if (toRear && attacker.side !== defender.side) notes.push('链钩命中造成重伤 1 回合，回复量降低 65%');
    if (path.length < 2) notes.push('链钩落点受阻');
    else notes.push(toRear ? '赤链命中将拉至身后，移动力减半' : `赤链命中将目标拉近 ${path.length - 1} 格`);
  }
  if (!useRanged && !attacker.encoreNoCast && attacker.abilities.oniThrow && !isAnchored(defender) && defender.footprint !== '2x2') {
    notes.push(`投掷使目标重伤 1 回合，落点一圈敌我受到本次近战伤害的 ${ONI_THROW_DAMAGE_PERCENT}%`);
  }
  if (!useRanged && attacker.statusEffects.soulSlashRounds && !defender.abilities.magicImmune) {
    notes.push(`封魔斩魂（物伤的${isUndeadUnit(defender) || defender.abilities.darkNature ? 30 : 15}%作为魔法附伤）`);
  }
  if (fearSuppressRetaliation) {
    notes.push(attacker.abilities.fearAttack ? '死灵恐惧(免反击)' : '幽冥威慑(免反击)');
    if (fearKnockback && isAnchored(defender)) notes.push('不动如山免疫击退，禁射仍生效');
    else if (fearKnockback) notes.push('命中后击退最多 2 格，禁射至目标下次行动结束');
  }
  if (!defenderRetaliationReady) notes.push('敌方本巡已反击');
  if (retaliationFearKnockback) notes.push(fearInterruptsFollowUp ? '死灵恐惧：被反击推退会中断第二击' : '死灵恐惧：反击命中可击退最多 2 格');
  if (retaliationInterceptedBy) notes.push(`前卫替伤(${retaliationInterceptedBy.name})`);
  if (useRanged && rangedCheck.penaltyTier === 'half') notes.push('远程衰减 1/2');
  if (useRanged && rangedCheck.penaltyTier === 'quarter') notes.push('远程衰减 1/4');
  if (useRanged && attacker.abilities.longRange) notes.push('精准无衰减');
  if (useRanged && attacker.abilities.noObstaclePenalty) notes.push('无视普通障碍');
  if (isLongWeaponPoke) notes.push('长手隔格(免反击)');
  if (hasDoubleStrike && !fearInterruptsFollowUp) {
    notes.push(
      attacker.abilities.doubleStrike
        ? '双重攻击(×2)'
        : useRanged
          ? '远程连射(×2)'
          : '近战双打(×2)',
    );
  }
  if (!useRanged && attacker.abilities.multipleAttack) notes.push('周身全扫');
  if (!useRanged && attacker.abilities.threeHeadedAttack) notes.push('三翼裂袭');
  if (!useRanged && attacker.abilities.flameBreath3) notes.push('炽焰三格吐息(100%穿透)');
  else if (!useRanged && attacker.abilities.breathAttack) notes.push('龙息贯穿');
  if (!useRanged && attacker.abilities.bindOnHit && !defender.abilities.debuffWard && !defender.abilities.magicImmune) notes.push('天狗风缚(定身禁足)');
  if (!useRanged && attacker.abilities.blindOnHit && !isImmuneToLivingEffects(defender) && !defender.abilities.magicImmune) notes.push('圣光致盲');
  if (canRebirth(defender)) notes.push('敌方浴火重生待命');
  if (!useRanged && !isImmuneToLivingEffects(defender)) {
    const drainRatio = getMeleeLifeDrainRatio(attacker, catalog);
    if (drainRatio > 0) notes.push(`吸血复苏(${Math.round(drainRatio * 100)}%)`);
  }
  if (attacker.abilities.poisonAttack && !isImmuneToLivingEffects(defender) && !defender.abilities.magicImmune) {
    const previewPoison = computePoisonAttackDamage(attacker, defender, state, catalog);
    notes.push(`剧毒喷射(瞬发+${previewPoison}/每回${previewPoison})`);
  }
  if (attacker.abilities.weaknessOnHit && !isImmuneToLivingEffects(defender) && !defender.abilities.magicImmune) {
    notes.push('虚弱攻击(4回伤害-25%)');
  }
  if (!useRanged && attacker.abilities.lightningStrike && !defender.abilities.magicImmune) {
    const previewLightning = computeLightningStrikeDamage(attacker, defender, state, catalog);
    if (previewLightning > 0) {
      notes.push(`赤雷天罚(+${previewLightning}雷法伤)`);
    }
  }
  if (useRanged && attacker.abilities.areaRanged) {
    notes.push(`${BOULDER_THROW_TITLE}（${AREA_RANGED_RADIUS}环全员100%物伤·敌我不分）`);
  }
  if (!useRanged && attacker.abilities.strikeAndReturn) {
    notes.push('巡回突袭(攻后折返)');
  }
  if (!useRanged && attacker.abilities.berserkDuel && !attacker.statusEffects?.duelTargetUnitId) {
    notes.push('死斗狂暴（锁定期间宿敌重伤，回复量降低 65%）');
  }
  if (attacker.abilities.stoneGaze && !isImmuneToLivingEffects(defender) && !defender.abilities.magicImmune) {
    const sgThreshold = computeStoneGazeThreshold(attacker.count);
    notes.push(`魔眼石化(35%·阈值${sgThreshold})`);
  }
  if (!useRanged && attacker.abilities.agingOnHit && !isImmuneToLivingEffects(defender) && !defender.abilities.magicImmune) notes.push('衰老触碰');
  if (!useRanged && attacker.abilities.freezingAttack && !defender.abilities.debuffWard && !defender.abilities.coldResistant && !defender.abilities.magicImmune) notes.push('寒霜冻结');
  if (!useRanged && defender.abilities.fireShield && !attacker.abilities.fireResistant && !attacker.abilities.magicImmune) {
    notes.push(attacker.abilities.fireResist25 ? '敌方烈焰反伤(抗火-25%)' : '敌方烈焰反伤!');
  }
  if (defender.abilities.block) notes.push('敌方格挡(35%)');
  if (attacker.abilities.noRetaliation) notes.push(!useRanged && defender.abilities.counterSuppression ? '反禁手（可近战反击）' : '不受反击');
  if (ambush) notes.push(!useRanged && defender.abilities.counterSuppression ? '破隐禁手被反禁手抵消' : '破隐禁手');
  if (attacker.abilities.negateFirstStrike && defRawFS) notes.push('破先攻生效');
  if (defender.abilities.negateFirstStrike && atkRawFS) notes.push(useRanged ? '远程先攻被破除' : '先攻被破除');
  if (exchangeMode === 'simultaneous') notes.push('同时反击');
  if (exchangeMode === 'attacker_first') notes.push(useRanged ? '我方远程先攻压制' : '我方先攻压制');
  if (exchangeMode === 'defender_first') notes.push(useRanged ? '敌方远程先攻警告!' : '敌方先攻警告!');

  return {
    valid: true,
    rangedBlockReason: !useRanged ? rangedBlockReason : undefined,
    trajectory: useRanged ? rangedTrajectory : null,
    isRanged: useRanged,
    isLongWeaponPoke,
    fearKnockback,
    retaliationFearKnockback,
    fearInterruptsFollowUp,
    rangedPenaltyTier: useRanged ? rangedCheck.penaltyTier : 'full',
    rangedMultiplier: useRanged ? rangedCheck.rangePenalty : 1,
    moveTo: hexEquals(finalAtkPos, attacker.pos) ? undefined : finalAtkPos,
    threeWingArcHexes: !useRanged && attacker.abilities.threeHeadedAttack && !attacker.abilities.multipleAttack
      ? getThreeWingArcHexes(state.tiles, finalAtkHexes, defenderHexes)
      : undefined,
    dragonBreath: !useRanged && attacker.abilities.breathAttack
      ? getDragonBreathPath(state, attacker, finalAtkHexes, defenderHexes)
      : undefined,
    movePath,
    exchangeMode,
    expectedMinDamage: totalMinDmg,
    expectedMaxDamage: totalMaxDmg,
    expectedMinKills: simulateKills(defender, totalMinDmg, defStats.maxHp),
    expectedMaxKills: simulateKills(defender, totalMaxDmg, defStats.maxHp),
    willRetaliate,
    retaliationTargetId: retaliationInterceptedBy ? retaliationInterceptedBy.id : undefined,
    retaliationTargetName: retaliationInterceptedBy ? retaliationInterceptedBy.name : undefined,
    retaliationMinDamage: retRange.minDamage,
    retaliationMaxDamage: retRange.maxDamage,
    retaliationMinKills: simulateKills(retaliationTarget, retRange.minDamage, retTargetStats.maxHp),
    retaliationMaxKills: simulateKills(retaliationTarget, retRange.maxDamage, retTargetStats.maxHp),
    losStatus: useRanged ? rangedCheck.los.status : 'clear',
    highGroundBonus: atkRange.highGroundBonus,
    targetGrazeChance: useRanged ? defStats.grazeChance : 0,
    notes,
  };
}

/** 飞石轰击（areaRanged）落点预估：支持瞄准任意格子（含超射程与敌人附近空地），2 环全员 100% 物理远程伤害 */
export function previewAreaRangedAttack(
  state: BattleState,
  attackerId: string,
  targetHex: HexCoord,
  catalog: CombatContentCatalog,
  targetUnitId?: string,
  includeConcealedHits = false,
): AreaRangedPreview {
  const affectedHexes = getHexRange(targetHex, AREA_RANGED_RADIUS).filter((h) => Boolean(state.tiles[hexKey(h)]));
  const invalid = (reason: string, trajectory?: AreaRangedPreview['trajectory']): AreaRangedPreview => ({
    valid: false,
    reason,
    targetHex,
    affectedHexes,
    trajectory: trajectory ?? null,
    rangedPenaltyTier: 'full',
    rangedMultiplier: 1,
    losStatus: 'blocked',
    targets: [],
    notes: [reason],
  });

  const attacker = state.units[attackerId];
  if (!attacker || attacker.status !== 'alive') {
    return invalid('攻击单位无效');
  }
  if (!attacker.abilities.areaRanged) {
    return invalid(`该单位无法发动${formatBattleSpellTitle(BOULDER_THROW_TITLE)}`);
  }
  const peace = getPeaceRestriction(attacker);
  if (peace) {
    return { ...invalid(peace.reason), blockedLabel: peace.label };
  }

  if (attacker.abilities.cannonMinRange) {
    const enemy = targetUnitId ? state.units[targetUnitId] : undefined;
    if (!enemy || getAttackStatusRestriction(state, attacker, enemy, catalog) ||
        !cannonAimHexes(state, attacker, enemy).some(cell => hexKey(cell) === hexKey(targetHex))) {
      return invalid(`先选敌军，再选其迎炮一侧的相邻格。炮身周围 ${attacker.abilities.cannonMinRange} 格内为盲区。`);
    }
  }
  const areaCheck = checkAreaRangedCapability(state, attacker, targetHex, catalog);
  const trajectory = buildAreaRangedTrajectoryPreview(state, attacker, targetHex, areaCheck);
  if (!areaCheck.canRanged) {
    return invalid(trajectory.reason ?? '无法向目标格投掷巨岩', trajectory);
  }

  const affectedKeySet = new Set(affectedHexes.map(hexKey));
  const hitUnits: BattleUnit[] = [];
  for (const candidate of Object.values(state.units)) {
    if (candidate.status !== 'alive') continue;
    if (!includeConcealedHits && !unitVisibleTo(state, candidate, attacker.side)) continue;
    if (candidate.statusEffects?.sanctuary) continue;
    const occ = getUnitOccupiedHexes(candidate);
    if (occ.some((h) => affectedKeySet.has(hexKey(h)))) {
      hitUnits.push(candidate);
    }
  }

  const targets = hitUnits.map((victim) => {
    const dmg = calculateDamageRange(
      state,
      attacker,
      victim,
      attacker.pos,
      true,
      1,
      areaCheck.rangePenalty,
      catalog, 0, true, areaCheck, { scale: cannonBlastScale(attacker, victim, targetHex) },
    );
    const resistance = getUnitEffectiveMagicResistance(victim, state, catalog);
    const total = (physical: number) => physical +
      getDamageAfterGuards(getDamageRecipient(state, victim), cannonMagicBonus(attacker, victim, physical, resistance), attacker);
    dmg.minDamage = total(dmg.minDamage);
    dmg.maxDamage = total(dmg.maxDamage);
    const vStats = computeUnitStats(victim, state, catalog);
    return {
      unitId: victim.id,
      unitName: victim.name,
      isFriendly: victim.side === attacker.side,
      minDamage: dmg.minDamage,
      maxDamage: dmg.maxDamage,
      minKills: simulateKills(victim, dmg.minDamage, vStats.maxHp),
      maxKills: simulateKills(victim, dmg.maxDamage, vStats.maxHp),
      notes: dmg.notes,
    };
  });

  const notes: string[] = [attacker.abilities.cannonMinRange ? '破魔炮击（内圈全伤、外圈六成，波及敌我）' : `${BOULDER_THROW_TITLE}（${AREA_RANGED_RADIUS}环全员100%物伤·敌我不分）`];
  if (areaCheck.penaltyTier === 'half') notes.push('远程衰减 1/2');
  if (areaCheck.penaltyTier === 'quarter') notes.push('远程衰减 1/4');
  const friendlyCount = targets.filter((t) => t.isFriendly).length;
  if (friendlyCount > 0) {
    notes.push(`⚠ 将误伤 ${friendlyCount} 支友军！`);
  }

  return {
    valid: true,
    targetHex,
    affectedHexes,
    trajectory,
    rangedPenaltyTier: areaCheck.penaltyTier,
    rangedMultiplier: areaCheck.rangePenalty,
    losStatus: areaCheck.los.status,
    targets,
    notes,
  };
}
