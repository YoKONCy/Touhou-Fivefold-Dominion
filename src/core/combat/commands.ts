/**
 * 确定性战斗指令总分发器（MOVE / ATTACK / CAST_SPELL / DECLARE_SPELL_CARD / USE_POTION / WAIT / DEFEND）
 */

import {
  DARK_MAGIC_VULNERABILITY_MULT,
  isDarkMagicVulnerable,
  isImmuneToLivingEffects,
  isImmuneToLivingHeal,
  isImmuneToMorale,
  isUndeadUnit,
} from '../creatureTypes';
import { resolveActiveHeroClass } from '../h4Skills';
import { hasActiveStealth, usesCloseMissile } from '../spells/orderTech';
import { isConcealed, revealOnAttack } from '../spells/stealth';
import { cannonBlastScale, cannonMagicBonus, castBreaksSanctuary, clearSanctuary, OMAMORI_INTERCEPT_RADIUS, sanctuaryActionBlocked } from '../spells/sanctuary';
import { classifySpellCardPolarity } from '../spells/polarity';
import { BOULDER_THROW_TITLE } from '../spells/titles';
import { executeH4CastSpell } from '../h4SpellExecutor';
import { getReceivedHealing, getRevivalCountLimit, healFrontUnit } from './stackHealth';
import { BUFF_SEAL_REASON } from '../spells/buffSeal';
import { hexEquals, hexKey, spellCardRay, reconstructHexPath, type HexCoord } from '../hex';
import { computeUnitStats, getMeleeLifeDrainRatio, getUnitEffectiveMagicResistance } from '../modifiers';
import { nextRandom } from '../rng';
import { fireLinkedDrones, splashMissile } from './droneFire';
import { applyPhysicalStrike } from './strikeEffects';
import {
  enforceUnitStatusSlotCap,
  markStatusEffectOrder,
  upsertUnitModifier,
} from '../statusCap';
import { HERO_TRAIT_REGISTRY, type SpellPowerHookContext } from '../traits';
import type {
  BattleState,
  BattleUnit,
  CombatCommand,
  CombatEvent,
  CommandResult,
  StrikeReport,
} from '../types';
import {
  applyBonusKills,
  dealDamageToUnit,
  applyMagicDamageToUnit,
  applyHitStatusEffect,

  computeLightningStrikeDamage,
  getPoisonAttackPower,
  getPoisonTickDamage,
  grantGrazeReward,
  handlePostKillRewards,
  hasDoubleStrikeForMode,
  hasUnlimitedRetaliationForMode,
  previewAreaRangedAttack,
  previewAttack,
  resolveAreaMeleeEffects,
  resolveFireShield,
  resolveStoneGazeOnHit,
  rollStrikeDamage,
} from './damage';
import {
  findUnitAtHex,
  getFearKnockbackPath,
  getUnitMinDistance,
  getUnitOccupiedHexes,
  getUnitReachableMap,
} from './spatial';
import {
  checkRangedCapability,
  checkSpellLineOfSight,
  evaluateRangedRetaliation,
} from './terrainAndTrajectory';
import { advanceTurn } from './turnFlow';
import { consumeActiveUnitTurn, syncMidRoundMorale } from './turnQueue';
import { getCastingRestriction, getPeaceRestriction } from './actionRestrictions';
import { applyArcaneShot, moveThroughEmbers, pullWithChain, resolveOniThrow } from './creatureTactics';
import { getThrowLandings } from './displacement';
import type { CombatContentCatalog } from './types';

/** 唯一入口：执行任意确定性战斗指令，返回校验结果与结构化演出事件流 */
export function dispatchCombatCommand(
  state: BattleState,
  command: CombatCommand,
  catalog: CombatContentCatalog,
): CommandResult {
  if (state.phase !== 'active') {
    return { ok: false, error: '战斗已结束', events: [] };
  }

  // 主动申请投降：任意时刻（无需等待己方行动回合）均可触发，严格校验指令归属阵营并确定性终结战局
  if (command.type === 'SURRENDER') {
    const repUnit = state.units[command.unitId];
    if (!repUnit || repUnit.side !== command.side) {
      return { ok: false, error: '投降指令阵营归属不合法', events: [] };
    }
    const winner: 'left' | 'right' = command.side === 'left' ? 'right' : 'left';
    const loserLabel = command.side === 'left' ? '红方' : '蓝方';
    const winnerLabel = winner === 'left' ? '红方' : '蓝方';
    state.commandSeq += 1;
    state.hasCombatStarted = true;
    state.phase = 'finished';
    state.winner = winner;
    state.surrenderedSide = command.side;
    state.activeUnitId = null;
    state.turnQueue = [];
    state.waitQueue = [];
    state.pendingOniThrow = undefined;
    state.pendingPostSpellActionUnitId = undefined;
    state.controlledPuppetId = undefined;
    state.actionLog.push(`🏳️ ${loserLabel} 主动申请投降认输，${winnerLabel} 赢得本局胜利！`);
    return { ok: true, events: [{ type: 'BATTLE_ENDED', winner }] };
  }

  if (state.activeUnitId !== command.unitId) {
    return { ok: false, error: '尚未轮到该单位行动', events: [] };
  }

  const unit = state.units[command.unitId];
  if (!unit || unit.status !== 'alive') {
    return { ok: false, error: '单位无法行动', events: [] };
  }

  const events: CombatEvent[] = [];
  if (command.type === 'CAST_SPELL' || command.type === 'DECLARE_SPELL_CARD') {
    const restriction = getCastingRestriction(state, unit);
    if (restriction) return { ok: false, error: restriction.reason, events: [] };
  }
  if (unit.encoreNoCast && !['MOVE', 'ATTACK', 'ATTACK_HEX', 'DEFEND', 'WAIT'].includes(command.type)) {
    return { ok: false, error: '应舞期间仅可移动、普攻、防御或等待', events: [] };
  }
  const postSpellAction = state.pendingPostSpellActionUnitId === unit.id;
  if (command.type === 'END_POST_SPELL_ACTION') {
    if (!postSpellAction) return { ok: false, error: '当前没有待结束的施法后行动', events: [] };
    state.commandSeq++;
    state.actionLog.push(`${unit.name}在施法后结束行动。`);
    consumeActiveUnitTurn(state, unit, events, catalog, command.type);
    advanceTurn(state, catalog, events);
    return { ok: true, events };
  }
  if (postSpellAction && command.type !== 'MOVE' && command.type !== 'ATTACK' && command.type !== 'ATTACK_HEX') {
    return { ok: false, error: '此次施法后仅可移动或攻击一次，也可直接结束行动。', events: [] };
  }
  if (state.pendingOniThrow || command.type === 'THROW') {
    if (command.type !== 'THROW' || !resolveOniThrow(state, unit, command.to, catalog, events)) {
      return { ok: false, error: '请选择合法投掷落点，或放弃投掷', events: [] };
    }
    state.commandSeq++;
    consumeActiveUnitTurn(state, unit, events, catalog, 'ATTACK');
    advanceTurn(state, catalog, events);
    return { ok: true, events };
  }
  if (state.controlledPuppetId === unit.id && command.type === 'WAIT') {
    return { ok: false, error: '操纵行动须立即执行', events: [] };
  }
  state.commandSeq += 1;

  // ====== 1. 移动指令 ======
  if (command.type === 'MOVE') {
    const reachable = getUnitReachableMap(state, unit, catalog);
    const path = reconstructHexPath(reachable, command.to);
    if (!path || path.length <= 1) {
      return { ok: false, error: '目标格子不可到达', events: [] };
    }
    const prevQ = unit.pos.q;
    moveThroughEmbers(state, unit, path, catalog, events);
    if (unit.pos.q !== prevQ) {
      unit.facing = unit.pos.q > prevQ ? 'right' : 'left';
    }
    state.hasCombatStarted = true;
    state.actionLog.push(
      isConcealed(state, unit) ? '暗影中传来轻微的动静。' : unit.abilities.teleport || unit.abilities.globalTeleport
        ? `✦ ${unit.name} 瞬移至 (${unit.pos.q}, ${unit.pos.r})。`
        : `${unit.name} 移动至 (${unit.pos.q}, ${unit.pos.r})。`,
    );
    consumeActiveUnitTurn(state, unit, events, catalog, command.type);
    advanceTurn(state, catalog, events);
    return { ok: true, events };
  }

  // ====== 2. 攻击指令（含 HoMM4 两阶段同时反击与远程互射反击） ======
  if (command.type === 'ATTACK') {
    return executeAttackCommand(state, unit, command, catalog, events);
  }

  // ====== 2B. 区域飞石轰击指令（支持瞄准空地或单位格，超射程按距离衰减，2 环全员敌我不分 100% 物理伤害） ======
  if (command.type === 'ATTACK_HEX') {
    return executeAreaRangedCommand(state, unit, command.targetHex, catalog, events, command.targetUnitId);
  }

  // ====== 3. 通用五系法术指令 ======
  if (command.type === 'CAST_SPELL') {
    const res = executeH4CastSpell(state, unit, command, catalog, events, {
      getUnitOccupiedHexes,
      getUnitMinDistance,
      findUnitAtHex,
      checkSpellLineOfSight,
      applyDamageToUnit: applyMagicDamageToUnit,
      applyBonusKills: (s, target, count, out, cause) => applyBonusKills(s, target, count, out, undefined, unit, catalog, cause),
      grantGrazeReward,
      handlePostKillRewards,
      consumeActiveUnitTurn,
      advanceTurn,
      syncMidRoundMorale,
    });
    if (res.ok) state.hasCombatStarted = true;
    return res;
  }

  // ====== 4. 东方专属符卡宣言指令 ======
  if (command.type === 'DECLARE_SPELL_CARD') {
    return executeSpellCardCommand(state, unit, command, catalog, events);
  }

  // ====== 5. 英雄腰带战斗秘药 ======
  if (command.type === 'USE_POTION') {
    return executePotionCommand(state, unit, command, catalog, events);
  }

  // ====== 6. 等待指令 ======
  if (command.type === 'WAIT') {
    if (unit.hasWaitedThisRound) {
      return { ok: false, error: '本回合已等待过一次', events: [] };
    }
    state.hasCombatStarted = true;
    unit.hasWaitedThisRound = true;
    state.turnQueue = state.turnQueue.filter((id) => id !== unit.id);
    state.waitQueue.unshift(unit.id);
    state.actionLog.push(`${unit.name} 暂缓行动，静待时机。`);
    events.push({ type: 'UNIT_WAITING', unitId: unit.id });
    advanceTurn(state, catalog, events);
    return { ok: true, events };
  }

  // ====== 7. 防御姿态指令 ======
  if (command.type === 'DEFEND') {
    state.hasCombatStarted = true;
    unit.isDefending = true;
    if (unit.abilities.deepRootGuard && !unit.statusEffects.buffSeal) unit.statusEffects.rootedGuard = true;
    state.actionLog.push(`${unit.name} 进入防御姿态（护甲 +35%）。`);
    events.push({ type: 'UNIT_DEFENDING', unitId: unit.id });
    consumeActiveUnitTurn(state, unit, events, catalog, command.type);
    advanceTurn(state, catalog, events);
    return { ok: true, events };
  }

  return { ok: false, error: '未知指令类型', events: [] };
}

/** 执行区域飞石轰击指令（掷山大力鬼：可瞄准任意空地或单位格，超射程按常规距离衰减，2 环全员 100% 物理远程伤害） */
function executeAreaRangedCommand(
  state: BattleState,
  unit: BattleUnit,
  targetHex: HexCoord,
  catalog: CombatContentCatalog,
  events: CombatEvent[],
  targetUnitId?: string,
): CommandResult {
  const areaPreview = previewAreaRangedAttack(state, unit.id, targetHex, catalog, targetUnitId, true);
  if (!areaPreview.valid) {
    return { ok: false, error: areaPreview.reason ?? '无法向目标格投掷巨岩', events: [] };
  }

  if (unit.statusEffects.sanctuary) clearSanctuary(unit);
  revealOnAttack(unit, isConcealed(state, unit), events);
  unit.facing = targetHex.q >= unit.pos.q ? 'right' : 'left';
  if (!unit.abilities.unlimitedShots) {
    unit.ammo = Math.max(0, unit.ammo - 1);
  }

  const hits: Array<{ targetId: string; isFriendly: boolean; strike: StrikeReport }> = [];
  const logParts: string[] = [];

  for (const tInfo of areaPreview.targets) {
    const victim = state.units[tInfo.unitId];
    if (!victim || victim.status !== 'alive') continue;
    const strike = rollStrikeDamage(
      state,
      unit,
      victim,
      true,
      false,
      1,
      areaPreview.losStatus,
      areaPreview.rangedMultiplier,
      catalog, 0, cannonBlastScale(unit, victim, targetHex), areaPreview.trajectory ?? undefined,
    );
    if (!strike.blocked) {
      strike.kills = applyPhysicalStrike(state, unit, victim, strike, catalog, events);
      const bonus = cannonMagicBonus(unit, victim, strike.damage, getUnitEffectiveMagicResistance(victim, state, catalog));
      if (bonus && victim.status === 'alive') {
        const hit = dealDamageToUnit(state, victim, bonus, catalog, events, true, 'magic', unit);
        (strike.secondaryHits ??= []).push({ targetId: victim.id, kind: 'exorcism', ...hit });
        strike.kills += hit.kills;
      }
      if (strike.grazed) grantGrazeReward(state, victim, strike.grazeManaGain, catalog, unit, events);
      if (victim.side !== unit.side) {
        handlePostKillRewards(state, unit, victim, strike.kills);
      }
      applyHitStatusEffect(state, victim, strike.appliedStatus);
    }
    if (victim.status === 'alive' && victim.kind === 'hero') {
      victim.spellCardCharge = Math.min(100, (victim.spellCardCharge ?? 0) + 6);
    }
    hits.push({ targetId: victim.id, isFriendly: victim.side === unit.side, strike });
    const tag = victim.side === unit.side ? '【误伤友军】' : '';
    const lossTxt = victim.kind === 'creature' ? `(-${strike.kills}兵)` : '';
    logParts.push(
      strike.blocked
        ? `${tag}${victim.name} 格挡`
        : `${tag}${victim.name} ${strike.damage}${lossTxt}`,
    );
  }

  if (unit.status === 'alive' && unit.kind === 'hero') {
    unit.spellCardCharge = Math.min(100, (unit.spellCardCharge ?? 0) + 5);
  }

  state.actionLog.push(
    unit.abilities.exorcismBonusMagic ? `${unit.name}炮击 (${targetHex.q}, ${targetHex.r})，波及：${logParts.join('、')}。` : hits.length > 0
      ? `🪨 ${unit.name}发动${BOULDER_THROW_TITLE}，巨岩砸向 (${targetHex.q}, ${targetHex.r})，2 环波及：${logParts.join('、')}！`
      : `🪨 ${unit.name}发动${BOULDER_THROW_TITLE}，巨岩砸向空地 (${targetHex.q}, ${targetHex.r})，烟尘四起但未击中任何单位。`,
  );

  events.push({
    type: 'AREA_RANGED_ATTACK',
    attackerId: unit.id,
    targetHex,
    affectedHexes: areaPreview.affectedHexes,
    hits,
  });

  state.hasCombatStarted = true;
  const primary = hits.find(h => !h.isFriendly && (targetUnitId ? h.targetId === targetUnitId :
    getUnitOccupiedHexes(state.units[h.targetId]).some(cell => hexEquals(cell, targetHex))));
  if (primary) fireLinkedDrones(state, unit, state.units[primary.targetId], catalog, events);
  consumeActiveUnitTurn(state, unit, events, catalog, 'ATTACK_HEX');
  advanceTurn(state, catalog, events);
  return { ok: true, events };
}

/** 内部单次攻防交锋核心结算（不推进回合队列，供常规指令与狂战士自动死斗复用） */
export function performAttackResolution(
  state: BattleState,
  unit: BattleUnit,
  target: BattleUnit,
  preview: ReturnType<typeof previewAttack>,
  catalog: CombatContentCatalog,
  events: CombatEvent[],
): void {
  const originPos: HexCoord = { ...unit.pos };
  const ambush = isConcealed(state, unit);
  const didMove = Boolean(preview.moveTo && preview.movePath && preview.movePath.length > 1);
  const chargeSteps = !preview.isRanged && didMove && preview.movePath ? preview.movePath.length - 1 : 0;
  if (preview.moveTo && preview.movePath && preview.movePath.length > 1) {
    const stopped = moveThroughEmbers(state, unit, preview.movePath, catalog, events);
    if (stopped || unit.status !== 'alive' || target.status !== 'alive') return;
  }
  if (unit.statusEffects.sanctuary) clearSanctuary(unit);

  revealOnAttack(unit, ambush, events);
  unit.facing = target.pos.q >= unit.pos.q ? 'right' : 'left';
  target.facing = unit.pos.q >= target.pos.q ? 'right' : 'left';

  const useRanged = preview.isRanged;
  const guards = useRanged ? [] : Object.values(state.units).filter(guard => guard.abilities.omamoriIntercept &&
    guard.side === target.side && guard.id !== target.id && guard.side !== unit.side && getUnitMinDistance(guard, target) <= OMAMORI_INTERCEPT_RADIUS);
  const rangedCheck = useRanged ? checkRangedCapability(state, unit, target, catalog) : null;
  const missile = Boolean(rangedCheck && usesCloseMissile(unit, rangedCheck.distance));
  const shotMultiplier = (rangedCheck?.rangePenalty ?? 1) * (missile ? 1.2 : 1);
  const defRangedCheck =
    useRanged && preview.willRetaliate ? evaluateRangedRetaliation(state, target, unit, catalog) : null;
  const counterMissile = Boolean(defRangedCheck && usesCloseMissile(target, defRangedCheck.distance));
  const counterMultiplier = (defRangedCheck?.rangePenalty ?? 1) * (counterMissile ? 1.2 : 1);
  const retaliationInterceptor = defRangedCheck?.interceptedBy ?? null;
  const retaliationTarget = retaliationInterceptor ?? unit;

  let attackerStrike: StrikeReport | null = null;
  let defenderStrike: StrikeReport | null = null;

  const finalizeStrikeOnTarget = (
    striker: BattleUnit,
    victim: BattleUnit,
    strike: StrikeReport,
    strikerCountOverride?: number,
  ) => {
    if (strike.isRetaliation ? counterMissile : missile) strike.closeMissile = true;
    if (strike.blocked) return;

    strike.kills = applyPhysicalStrike(state, striker, victim, strike, catalog, events, undefined, strikerCountOverride);
    if (strike.grazed) grantGrazeReward(state, victim, strike.grazeManaGain, catalog, striker, events);
    handlePostKillRewards(state, striker, victim, strike.kills);
    resolveStoneGazeOnHit(state, striker, victim, strike, catalog, events, strikerCountOverride);
    applyHitStatusEffect(state, victim, strike.appliedStatus, striker);

    if (strike.closeMissile && strike.damage > 0) {
      splashMissile(state, striker, victim, strike, catalog, events);
    }
    if (striker.abilities.arcaneShot && strike.isRanged) {
      applyArcaneShot(state, striker, victim, strike, catalog, events, strikerCountOverride);
    }
    const strikerHeroCls =
      striker.kind === 'hero'
        ? resolveActiveHeroClass(
            striker.skills,
            striker.subSkills,
            catalog.advancedClasses,
            striker.selectedAdvancedClassId,
          )
        : null;

    if (
      striker.abilities.poisonAttack &&
      strike.damage > 0 &&
      victim.status === 'alive' &&
      !isImmuneToLivingEffects(victim) &&
      !victim.abilities.magicImmune
    ) {
      const power = getPoisonAttackPower(striker, victim, catalog, strikerCountOverride);
      const incoming = getPoisonTickDamage(power, getUnitEffectiveMagicResistance(victim, state, catalog));
      if (incoming > 0) {
        const { damage: pDmg, kills: pKills } = dealDamageToUnit(state, victim, incoming, catalog, events, true, 'magic', striker);
        strike.poisonInstantDamage = pDmg;
        strike.poisonInstantKills = pKills;
        handlePostKillRewards(state, striker, victim, pKills);
        if (victim.status === 'alive') {
          if (power >= (victim.statusEffects.poisonPower ?? 0)) victim.statusEffects.poisonSourceId = striker.id;
          victim.statusEffects.poisonPower = Math.max(victim.statusEffects.poisonPower ?? 0, power);
          markStatusEffectOrder(victim, state, 'poisonPower');
          enforceUnitStatusSlotCap(victim, undefined, state);
        }
        if (!strike.appliedStatus) strike.appliedStatus = 'poisoned';
        state.actionLog.push(
          `☠ ${striker.name} 触发「剧毒喷射」，瞬发毒伤 ${pDmg}${victim.kind === 'creature' ? `（折损 ${pKills} 兵）` : ''}${victim.status === 'alive' ? `，并令 ${victim.name} 每回合按当前魔抗承受持续毒伤！` : `，直接毒杀 ${victim.name}！`}`,
        );
      }
    }

    // 赤雷巨鹏「赤雷天罚」：近战命中后 100% 稳定劈落雷电魔法追击（不计入物理伤害）
    if (
      !strike.isRanged &&
      striker.abilities.lightningStrike &&
      strike.damage > 0 &&
      victim.status === 'alive' &&
      !victim.abilities.magicImmune
    ) {
      const incoming = computeLightningStrikeDamage(striker, victim, state, catalog, strikerCountOverride);
      if (incoming > 0) {
        const { damage: lDmg, kills: lKills } = dealDamageToUnit(state, victim, incoming, catalog, events, true, 'magic', striker);
        strike.lightningDamage = lDmg;
        strike.lightningKills = lKills;
        strike.secondaryHits = strike.secondaryHits ?? [];
        strike.secondaryHits.push({
          targetId: victim.id,
          damage: lDmg,
          kills: lKills,
          kind: 'lightning',
        });
        handlePostKillRewards(state, striker, victim, lKills);
        state.actionLog.push(
          `⚡ ${striker.name} 触发「赤雷天罚」，稳定劈落 ${lDmg} 点雷电魔法伤害${victim.kind === 'creature' ? `（折损 ${lKills} 兵）` : ''}！`,
        );
      }
    }

    if (
      !strike.isRanged &&
      strike.damage > 0 &&
      victim.status === 'alive' &&
      strikerHeroCls?.passive?.inflictMinMoraleOnHit &&
      !isImmuneToMorale(victim) &&
      !victim.abilities.magicImmune
    ) {
      upsertUnitModifier(victim, state, {
        id: 'ability:inflict_min_morale',
        stat: 'morale',
        mode: 'flat',
        value: -20,
        sourceName: `职业·${strikerHeroCls.name}威压破胆`,
        remainingRounds: 3,
        spellPolarity: 'negative',
      });
      enforceUnitStatusSlotCap(victim, undefined, state);
      state.actionLog.push(`💀 ${striker.name} 的王者威压震撼 ${victim.name}，令其士气骤降至最低 -10（持续 3 回合）！`);
    }
    resolveFireShield(state, striker, victim, strike, catalog, events);

    if (strike.damage > 0 && striker.status === 'alive' && !striker.abilities.magicImmune && !striker.statusEffects?.sanctuary) {
      const mirrorRatio = victim.statusEffects?.painMirror
        ? 0.5
        : !strike.isRanged && victim.statusEffects?.retribution
          ? 0.35
          : 0;
      if (mirrorRatio > 0) {
        const incoming = Math.max(1, Math.round(strike.damage * mirrorRatio));
        const { damage: refDmg, kills: refKills } = dealDamageToUnit(state, striker, incoming, catalog, events, true, 'magic', victim);
        strike.secondaryHits = strike.secondaryHits ?? [];
        strike.secondaryHits.push({
          targetId: striker.id,
          damage: refDmg,
          kills: refKills,
          kind: 'fire_shield',
        });
        state.actionLog.push(
          `🪞 ${victim.name} 的「${victim.statusEffects?.painMirror ? '因果水镜' : '因果报应'}」将 ${refDmg} 点伤害反射给 ${striker.name}！`,
        );
      }
    }

    const drainRatio = getMeleeLifeDrainRatio(striker, catalog, strikerHeroCls);
    if (
      !strike.isRanged &&
      strike.damage > 0 &&
      striker.status === 'alive' &&
      drainRatio > 0 &&
      (!isImmuneToLivingHeal(striker) || isUndeadUnit(striker)) &&
      !isImmuneToLivingEffects(victim)
    ) {
      const drain = getReceivedHealing(striker, Math.max(1, strike.damage * drainRatio), state);
      const sStats = computeUnitStats(striker, state, catalog);
      const maxHp = Math.max(1, sStats.maxHp);
      const curTotal = (striker.count - 1) * maxHp + striker.currentHp;
      const capTotal = getRevivalCountLimit(striker) * maxHp;
      const nextTotal = Math.min(capTotal, curTotal + drain);
      if (nextTotal > curTotal) {
        const nextCount = Math.max(1, Math.ceil(nextTotal / maxHp));
        striker.count = nextCount;
        striker.currentHp = nextTotal - (nextCount - 1) * maxHp;
        state.actionLog.push(
          `🩸 ${striker.name} 触发「${striker.statusEffects.vampiricTouch ? '绯红吸血' : '吸血复苏'}」，吸取了 ${nextTotal - curTotal} 点生命！`,
        );
      }
    }
  };

  if (preview.exchangeMode === 'simultaneous') {
    attackerStrike = rollStrikeDamage(
      state, unit, target, useRanged, false, 1,
      rangedCheck ? rangedCheck.los.status : 'clear',
      shotMultiplier,
      catalog, chargeSteps, 1, rangedCheck ?? undefined,
    );
    defenderStrike = rollStrikeDamage(
      state, target, retaliationTarget, useRanged, true, 1,
      defRangedCheck ? defRangedCheck.los.status : 'clear',
      counterMultiplier,
      catalog, 0, 1, defRangedCheck?.ray,
    );
    if (retaliationInterceptor) {
      defenderStrike.interceptedByUnitId = retaliationInterceptor.id;
    }
    const attackerPreCount = unit.count;
    const defenderPreCount = target.count;
    finalizeStrikeOnTarget(unit, target, attackerStrike, attackerPreCount);
    finalizeStrikeOnTarget(target, retaliationTarget, defenderStrike, defenderPreCount);
  } else if (preview.exchangeMode === 'attacker_first' || preview.exchangeMode === 'one_way') {
    attackerStrike = rollStrikeDamage(
      state, unit, target, useRanged, false, 1,
      rangedCheck ? rangedCheck.los.status : 'clear',
      shotMultiplier,
      catalog, chargeSteps, 1, rangedCheck ?? undefined,
    );
    finalizeStrikeOnTarget(unit, target, attackerStrike);

    if (preview.exchangeMode === 'attacker_first' && target.status === 'alive') {
      defenderStrike = rollStrikeDamage(
        state, target, retaliationTarget, useRanged, true, 1,
        defRangedCheck ? defRangedCheck.los.status : 'clear',
        counterMultiplier,
        catalog, 0, 1, defRangedCheck?.ray,
      );
      if (retaliationInterceptor) {
        defenderStrike.interceptedByUnitId = retaliationInterceptor.id;
      }
      finalizeStrikeOnTarget(target, retaliationTarget, defenderStrike);
    }
  } else {
    defenderStrike = rollStrikeDamage(
      state, target, retaliationTarget, useRanged, true, 1,
      defRangedCheck ? defRangedCheck.los.status : 'clear',
      counterMultiplier,
      catalog, 0, 1, defRangedCheck?.ray,
    );
    if (retaliationInterceptor) {
      defenderStrike.interceptedByUnitId = retaliationInterceptor.id;
    }
    finalizeStrikeOnTarget(target, retaliationTarget, defenderStrike);

    if (unit.status === 'alive') {
      attackerStrike = rollStrikeDamage(
        state, unit, target, useRanged, false, 1,
        rangedCheck ? rangedCheck.los.status : 'clear',
        shotMultiplier,
        catalog, chargeSteps, 1, rangedCheck ?? undefined,
      );
      finalizeStrikeOnTarget(unit, target, attackerStrike);
    }
  }

  if (useRanged && attackerStrike && !unit.abilities.unlimitedShots) {
    unit.ammo = Math.max(0, unit.ammo - 1);
  }
  if (defRangedCheck?.canRetaliate && defenderStrike && !target.abilities.unlimitedShots) {
    target.ammo = Math.max(0, target.ammo - 1);
  }
  if (defenderStrike && !hasUnlimitedRetaliationForMode(target, defenderStrike.isRanged)) {
    target.hasRetaliatedThisRound = true;
  }

  if (attackerStrike && !useRanged) {
    // 沿出手时确定的路线结算，主目标被一击消灭也不会改变喷吐方向。
    if (preview.dragonBreath) attackerStrike.dragonBreath = preview.dragonBreath;
    resolveAreaMeleeEffects(state, unit, target, attackerStrike, chargeSteps, catalog, events);
  }

  // 先结算反击造成的实际位移，移动演出排在本次交锋之后。
  const counterMoveEvents: CombatEvent[] = [];
  let pushedByCounter = false;
  if (preview.retaliationFearKnockback && defenderStrike && !defenderStrike.blocked && unit.status === 'alive') {
    const path = getFearKnockbackPath(state, target, unit);
    if (path.length > 1) {
      moveThroughEmbers(state, unit, path, catalog, counterMoveEvents, { forced: true });
      pushedByCounter = !hexEquals(path[0], unit.pos);
      if (pushedByCounter) {
        const interrupted = hasDoubleStrikeForMode(unit, false) ? '，连击中断' : '';
        state.actionLog.push(`${target.name}的「死灵恐惧」随反击逼退${unit.name}${interrupted}。`);
      }
    }
  }

  if (
    attackerStrike &&
    !pushedByCounter &&
    hasDoubleStrikeForMode(unit, useRanged) &&
    unit.status === 'alive' &&
    target.status === 'alive' &&
    unit.statusEffects.stunnedRounds === 0 &&
    unit.statusEffects.terrifiedRounds === 0 &&
    (unit.statusEffects.blindRounds ?? 0) === 0
  ) {
    const follow = rollStrikeDamage(
      state, unit, target, useRanged, false, 1,
      rangedCheck ? rangedCheck.los.status : 'clear',
      shotMultiplier,
      catalog, 0, 1, rangedCheck ?? undefined,
    );
    finalizeStrikeOnTarget(unit, target, follow);
    attackerStrike.followUpStrike = {
      damage: follow.damage,
      kills: follow.kills,
      blocked: follow.blocked,
      luckyCrit: follow.luckyCrit,
      unluckyHit: follow.unluckyHit,
      defenderLucky: follow.defenderLucky,
      defenderUnlucky: follow.defenderUnlucky,
      grazed: follow.grazed,
      petrifyKills: follow.petrifyKills,
      petrifyDamage: follow.petrifyDamage,
    };
    if (follow.secondaryHits && follow.secondaryHits.length > 0) {
      attackerStrike.secondaryHits = [...(attackerStrike.secondaryHits ?? []), ...follow.secondaryHits];
    }
  }

  const modeLabel =
    preview.exchangeMode === 'simultaneous'
      ? '同时交锋'
      : preview.exchangeMode === 'attacker_first'
        ? '先攻压制'
        : preview.exchangeMode === 'defender_first'
          ? '遭遇先攻反击'
          : useRanged
            ? '远程弹幕射击'
            : '单向突袭';
  const formatLoss = (victim: BattleUnit, kills: number) =>
    victim.kind === 'creature' ? `，折损 ${kills} 兵` : '';
  const describeStrike = (actor: BattleUnit, victim: BattleUnit, s: StrikeReport | null) => {
    if (!s) return `${actor.name} 未能出手`;
    if (s.blocked) return `${actor.name} 的攻击被 ${victim.name} 完全格挡!`;
    const followTxt = s.followUpStrike
      ? s.followUpStrike.blocked
        ? ' + 二段追击被格挡'
        : ` + 二段连击 ${s.followUpStrike.damage}${victim.kind === 'creature' ? `(-${s.followUpStrike.kills}兵)` : ''}`
      : '';
    const petrifyTxt = s.petrifyKills
      ? `(石化-${s.petrifyKills}兵)`
      : s.petrifyDamage
        ? `(石化+${s.petrifyDamage}伤)`
        : '';
    const lightningTxt = s.lightningDamage ? `(赤雷+${s.lightningDamage})` : '';
    const luckTags = [
      s.grazed ? '(擦弹!)' : '',
      s.luckyCrit ? '(幸运暴击!)' : '',
      s.unluckyHit ? '(厄运减半!)' : '',
      s.defenderLucky ? '(幸运护身!)' : '',
      s.defenderUnlucky ? '(厄运破防!)' : '',
    ].join('');
    return `${actor.name} 造成 ${s.damage} 伤害${formatLoss(victim, s.kills)}${petrifyTxt}${lightningTxt}${luckTags}${followTxt}`;
  };
  const atkSummary = describeStrike(unit, target, attackerStrike);
  const defSummary = defenderStrike
    ? retaliationInterceptor
      ? `；前卫 ${retaliationInterceptor.name} 替伤挡下远程反击，${describeStrike(target, retaliationTarget, defenderStrike)}`
      : `；${describeStrike(target, retaliationTarget, defenderStrike)}`
    : '';
  state.actionLog.push(`【${modeLabel}】${atkSummary}${defSummary}`);

  if (unit.status === 'alive' && unit.kind === 'hero') {
    unit.spellCardCharge = Math.min(100, (unit.spellCardCharge ?? 0) + 5);
  }
  if (target.status === 'alive' && target.kind === 'hero') {
    target.spellCardCharge = Math.min(100, (target.spellCardCharge ?? 0) + 6);
  }

  events.push({
    type: 'COMBAT_EXCHANGE',
    attackerId: unit.id,
    defenderId: target.id,
    retaliationTargetId: retaliationInterceptor ? retaliationInterceptor.id : undefined,
    mode: preview.exchangeMode,
    attackerStrike,
    defenderStrike,
  });
  events.push(...counterMoveEvents);

  if (attackerStrike && target.status === 'alive') fireLinkedDrones(state, unit, target, catalog, events);
  const hookHit = attackerStrike?.blocked ? attackerStrike.followUpStrike : attackerStrike;
  if (unit.abilities.chainHook && rangedCheck &&
      hookHit && !hookHit.blocked && target.status === 'alive' && unit.status === 'alive') {
    pullWithChain(state, unit, target, catalog, events);
  }

  // 连击共用一次击退，在交锋结束后按双方实际接触格推动目标。
  if (preview.fearKnockback && target.status === 'alive' && attackerStrike &&
      (!attackerStrike.blocked || (attackerStrike.followUpStrike && !attackerStrike.followUpStrike.blocked))) {
    const path = getFearKnockbackPath(state, unit, target);
    if (path.length > 1) {
      moveThroughEmbers(state, target, path, catalog, events, { forced: true });
    }
    target.statusEffects.fearShotSeal = true;
    markStatusEffectOrder(target, state, 'fearShotSeal');
    enforceUnitStatusSlotCap(target, undefined, state);
    const movement = path.length > 1 ? `被击退 ${path.length - 1} 格` : '退路受阻';
    state.actionLog.push(`${unit.name}发动「死灵恐惧」，${target.name}${movement}，至下次行动结束前无法射击。`);
  }

  // 狂战士「死斗狂暴」：近战交手或被近战打击时锁定首个对手直至一方倒下或目标隐身
  if (!useRanged) {
    if (
      unit.abilities.berserkDuel &&
      unit.status === 'alive' &&
      !unit.statusEffects.duelTargetUnitId &&
      target.status === 'alive' &&
      !hasActiveStealth(state, target) &&
      !target.statusEffects?.sanctuary
    ) {
      unit.statusEffects.duelTargetUnitId = target.id;
      events.push({ type: 'DUEL_LOCKED', unitId: unit.id, targetId: target.id });
      state.actionLog.push(`🔥 ${unit.name} 触发「死斗狂暴」，死死锁定宿敌 ${target.name}（宿敌外承伤 -10%）！`);
    }
    if (
      target.abilities.berserkDuel &&
      target.status === 'alive' &&
      !target.statusEffects.duelTargetUnitId &&
      unit.status === 'alive' &&
      !hasActiveStealth(state, unit) &&
      !unit.statusEffects?.sanctuary
    ) {
      target.statusEffects.duelTargetUnitId = unit.id;
      events.push({ type: 'DUEL_LOCKED', unitId: target.id, targetId: unit.id });
      state.actionLog.push(`🔥 ${target.name} 受创激怒进入「死斗狂暴」，死死锁定宿敌 ${unit.name}（宿敌外承伤 -10%）！`);
    }
  }

  for (const guard of guards) {
    if (unit.status !== 'alive') break;
    if (!attackerStrike || guard.status !== 'alive' || guard.lastInterceptRound === state.round || sanctuaryActionBlocked(guard) || getPeaceRestriction(guard)) continue;
    guard.lastInterceptRound = state.round;
    revealOnAttack(guard, isConcealed(state, guard), events);
    const slash = rollStrikeDamage(state, guard, unit, false, true, 1, 'clear', 1, catalog, 0, 0.6);
    slash.kills = applyPhysicalStrike(state, guard, unit, slash, catalog, events);
    handlePostKillRewards(state, guard, unit, slash.kills);
    events.push({ type: 'COMBAT_EXCHANGE', attackerId: guard.id, defenderId: unit.id, mode: 'one_way', attackerStrike: slash, defenderStrike: null });
    state.actionLog.push(guard.name + '发动居合护主，反斩' + unit.name + '，造成 ' + slash.damage + ' 点伤害。');
  }

  // 巡回猎犬「巡回突袭」：移动后发动近战攻击且存活未被控，交锋结束自动折返起跳原格
  if (
    !useRanged &&
    unit.abilities.strikeAndReturn &&
    !pushedByCounter &&
    didMove &&
    preview.movePath &&
    unit.status === 'alive' &&
    unit.statusEffects.stunnedRounds === 0 &&
    (unit.statusEffects.frozenRounds ?? 0) === 0 &&
    unit.statusEffects.terrifiedRounds === 0 &&
    !findUnitAtHex(state, originPos, false)
  ) {
    moveThroughEmbers(state, unit, [...preview.movePath].reverse(), catalog, events);
    unit.facing = target.pos.q >= unit.pos.q ? 'right' : 'left';
    state.actionLog.push(`🐕 ${unit.name} 发动「巡回突袭」，扑咬后疾速折返原位！`);
  }
}

/** 执行近战/远程攻击与两阶段反击结算 */
function executeAttackCommand(
  state: BattleState,
  unit: BattleUnit,
  command: Extract<CombatCommand, { type: 'ATTACK' }>,
  catalog: CombatContentCatalog,
  events: CombatEvent[],
): CommandResult {
  const target = state.units[command.targetId];
  if (!target || target.status !== 'alive' || target.side === unit.side) {
    return { ok: false, error: '目标无效', events: [] };
  }

  const preview = previewAttack(
    state,
    unit.id,
    target.id,
    catalog,
    command.moveTo,
    Boolean(command.forceMelee),
  );
  if (!preview.valid) {
    return { ok: false, error: preview.reason ?? '无法攻击该目标', events: [] };
  }

  // 区域飞石轰击单位在远程模式下点击敌军时，直接以目标格为中心执行 100% 完全 AOE 轰击
  if (preview.isRanged && unit.abilities.areaRanged) {
    return executeAreaRangedCommand(state, unit, target.pos, catalog, events);
  }

  performAttackResolution(state, unit, target, preview, catalog, events);
  state.hasCombatStarted = true;
  if (!unit.encoreNoCast && unit.abilities.oniThrow && !preview.isRanged && unit.status === 'alive' && target.status === 'alive' &&
      target.footprint !== '2x2' && getThrowLandings(state, unit, target).length) {
    const exchange = events.find(e => e.type === 'COMBAT_EXCHANGE' && e.attackerId === unit.id && e.defenderId === target.id);
    const primary = exchange?.type === 'COMBAT_EXCHANGE' ? exchange.attackerStrike : null;
    const hit = primary?.blocked ? primary.followUpStrike : primary;
    if (hit && !hit.blocked && hit.damage > 0) {
      state.pendingOniThrow = { attackerId: unit.id, targetId: target.id, damage: hit.damage };
      return { ok: true, events };
    }
  }
  consumeActiveUnitTurn(state, unit, events, catalog, command.type);
  advanceTurn(state, catalog, events);
  return { ok: true, events };
}

/** 执行东方英雄专属符卡宣言指令 */
function executeSpellCardCommand(
  state: BattleState,
  unit: BattleUnit,
  command: Extract<CombatCommand, { type: 'DECLARE_SPELL_CARD' }>,
  catalog: CombatContentCatalog,
  events: CombatEvent[],
): CommandResult {
  if (unit.isIllusion) {
    return { ok: false, error: '幻象分身无法宣言符卡', events: [] };
  }
  if (unit.kind !== 'hero' || !unit.signatureSpellCardId) {
    return { ok: false, error: '该单位没有专属符卡', events: [] };
  }
  const card = catalog.spellCards[unit.signatureSpellCardId];
  if (!card) return { ok: false, error: '符卡数据缺失', events: [] };
  if ((unit.mana ?? 0) < card.manaCost) return { ok: false, error: '灵力不足', events: [] };
  if ((unit.spellCardCharge ?? 0) < card.chargeCost) {
    return { ok: false, error: `符卡充能不足 (${unit.spellCardCharge ?? 0}/${card.chargeCost}%)`, events: [] };
  }
  const casterStats = computeUnitStats(unit, state, catalog);
  const castHook: SpellPowerHookContext = {
    state,
    caster: unit,
    isSpellCard: true,
    damageMultiplier: 1,
    notes: [],
  };
  for (const traitId of unit.innateTraitIds) {
    HERO_TRAIT_REGISTRY[traitId]?.onBeforeCast?.(castHook);
  }

  let lineHexes: HexCoord[] | undefined;
  const damageMap: Record<string, { damage: number; kills: number; grazed: boolean }> = {};

  if (card.targetType === 'hex_line') {
    const targetHex = command.targetHex;
    if (!targetHex || hexEquals(targetHex, unit.pos)) {
      return { ok: false, error: '请指定符卡炮击方向格', events: [] };
    }
    unit.facing = targetHex.q >= unit.pos.q ? 'right' : 'left';
    lineHexes = spellCardRay(
      unit.pos,
      targetHex,
      card.lineLength ?? 9,
      (c) => Boolean(state.tiles[hexKey(c)]),
      card.lineWidth,
    );
  }
  if (unit.statusEffects.sanctuary && castBreaksSanctuary(classifySpellCardPolarity(card))) clearSanctuary(unit);
  if (lineHexes) {
    const lineKeySet = new Set(lineHexes.map(hexKey));
    for (const candidate of Object.values(state.units)) {
      if (candidate.status !== 'alive' || candidate.side === unit.side || candidate.statusEffects.sanctuary) continue;
      const hitAny = getUnitOccupiedHexes(candidate).some((h) => lineKeySet.has(hexKey(h)));
      if (!hitAny) continue;

      const isMightPhysicalCard = card.alignment === 'might';
      if (!isMightPhysicalCard && candidate.abilities.magicImmune) {
        damageMap[candidate.id] = { damage: 0, kills: 0, grazed: false };
        state.actionLog.push(`${candidate.name} 全魔法免疫，完全无视了符卡【${card.name}】！`);
        continue;
      }

      const cStats = computeUnitStats(candidate, state, catalog);
      if (!isMightPhysicalCard && cStats.magicResistance >= 1) {
        damageMap[candidate.id] = { damage: 0, kills: 0, grazed: false };
        state.actionLog.push(`${candidate.name} 凭 100% 魔法抗性，完全抵挡了符卡【${card.name}】！`);
        continue;
      }
      let dmg = isMightPhysicalCard
        ? ((card.damageBase ?? 105) + casterStats.attack * 2.8) * castHook.damageMultiplier
        : ((card.damageBase ?? 85) + casterStats.spellPower * 4.2) * castHook.damageMultiplier;
      if (!isMightPhysicalCard && isDarkMagicVulnerable(candidate)) {
        dmg *= DARK_MAGIC_VULNERABILITY_MULT;
      }
      if (candidate.abilities.chaosResistant && card.alignment === 'chaos') {
        dmg *= 0.75;
      }
      if (!isMightPhysicalCard) {
        dmg *= 1 - cStats.magicResistance * 0.7;
      }
      if (
        candidate.abilities.berserkDuel &&
        candidate.statusEffects?.duelTargetUnitId &&
        unit.id !== candidate.statusEffects.duelTargetUnitId
      ) {
        dmg *= 0.9;
      }
      let grazed = false;
      if (cStats.grazeChance > 0 && nextRandom(state.rng) < cStats.grazeChance * 0.65) {
        grazed = true;
        dmg *= 0.75;
      }
      const finalDmg = Math.max(1, Math.round(dmg));
      const { damage, kills } = dealDamageToUnit(
        state,
        candidate,
        finalDmg,
        catalog,
        events,
        true,
        isMightPhysicalCard ? 'physical' : 'magic', unit,
      );
      if (grazed) grantGrazeReward(state, candidate, 4, catalog, unit, events);
      damageMap[candidate.id] = { damage, kills, grazed };
      handlePostKillRewards(state, unit, candidate, kills);
    }
    if (card.id === 'remilia_gungnir' && unit.status === 'alive') {
      const totalLineDmg = Object.values(damageMap).reduce((sum, entry) => sum + entry.damage, 0);
      const vampHeal = healFrontUnit(unit, casterStats.maxHp, Math.min(75, Math.round(totalLineDmg * 0.3)), state);
      if (vampHeal > 0) {
        state.actionLog.push(`🩸 蕾米莉亚以神枪汲取绯红生机，回复 ${vampHeal} 点生命！`);
      }
    }
  } else if (card.targetType === 'field_self') {
    for (const ally of Object.values(state.units)) {
      if (ally.status !== 'alive' || ally.side !== unit.side) continue;
      if (ally.abilities.magicImmune) continue;
      const aStats = computeUnitStats(ally, state, catalog);
      if (!isImmuneToLivingHeal(ally)) {
        healFrontUnit(ally, aStats.maxHp, 35, state);
      }
      if (card.id === 'eirin_astronomical_entombing' && aStats.maxMana > 0) {
        ally.mana = Math.min(aStats.maxMana, (ally.mana ?? 0) + 4);
      }
    }
  }

  if (card.fieldAura) {
    state.activeFieldAura = {
      appliedCommand: state.commandSeq,
      id: card.fieldAura.id,
      spellCardId: card.id,
      damageBearing: Boolean(card.damageBase),
      name: card.fieldAura.name,
      casterUnitId: unit.id,
      casterSide: unit.side,
      remainingRounds: card.fieldAura.durationRounds,
      themeColor: card.fieldAura.themeColor,
      accentColor: card.fieldAura.accentColor,
      pattern: card.fieldAura.pattern,
      allyModifiers: card.fieldAura.allyModifiers,
      enemyModifiers: card.fieldAura.enemyModifiers,
      captured: false,
    };
  }

  unit.mana = Math.max(0, (unit.mana ?? 0) - card.manaCost);
  unit.spellCardCharge = 0;

  state.actionLog.push(`✦ 符卡宣言！${unit.name} 发动【${card.name}】！`);
  events.push({
    type: 'SPELL_CARD_DECLARED',
    casterId: unit.id,
    spellCardId: card.id,
    spellCardName: card.name,
    subtitle: card.subtitle,
    vfxKey: card.vfxKey,
    themeColor: card.fieldAura?.themeColor ?? unit.themeColor,
    accentColor: card.fieldAura?.accentColor ?? unit.accentColor,
    lineHexes,
    damageMap: Object.keys(damageMap).length > 0 ? damageMap : undefined,
    fieldActivated: Boolean(card.fieldAura),
  });

  state.hasCombatStarted = true;
  consumeActiveUnitTurn(state, unit, events, catalog, command.type);
  advanceTurn(state, catalog, events);
  return { ok: true, events };
}

/** 执行英雄腰带战斗秘药指令（不消耗行动权，每名英雄每回合限用 1 次） */
function executePotionCommand(
  state: BattleState,
  unit: BattleUnit,
  command: Extract<CombatCommand, { type: 'USE_POTION' }>,
  catalog: CombatContentCatalog,
  events: CombatEvent[],
): CommandResult {
  if (unit.kind !== 'hero') {
    return { ok: false, error: '仅英雄可使用腰带药水', events: [] };
  }
  if (unit.hasUsedPotionThisRound) {
    return { ok: false, error: '本回合已饮用过秘药，每名英雄每回合限用 1 次', events: [] };
  }
  const slot = unit.potions.find((p) => p.potionId === command.potionId && p.charges > 0);
  const def = catalog.potions[command.potionId];
  if (!slot || !def) {
    return { ok: false, error: '药水已耗尽', events: [] };
  }
  if (unit.statusEffects.buffSeal && def.effectType !== 'mana_charge') {
    return { ok: false, error: BUFF_SEAL_REASON, events: [] };
  }

  slot.charges -= 1;
  unit.hasUsedPotionThisRound = true;
  state.hasCombatStarted = true;
  const stats = computeUnitStats(unit, state, catalog);
  const herbMult = 1 + (unit.subSkills?.herbalism ?? 0) * 0.15;
  const scaledPower = Math.round(def.power * herbMult);
  let summary = '';

  if (def.effectType === 'heal') {
    summary = `回复 ${healFrontUnit(unit, stats.maxHp, scaledPower, state)} 生命`;
  } else if (def.effectType === 'mana_charge') {
    unit.mana = Math.min(stats.maxMana, (unit.mana ?? 0) + scaledPower);
    unit.spellCardCharge = Math.min(100, (unit.spellCardCharge ?? 0) + 15);
    summary = `灵力 +${scaledPower}、符卡充能 +15%`;
  } else {
    upsertUnitModifier(unit, state, {
      id: `potion:def:${state.commandSeq}`,
      stat: 'defense',
      mode: 'percent',
      value: scaledPower / 100,
      sourceName: `药水·${def.name}`,
      remainingRounds: 2,
      spellPolarity: 'positive',
    });
    upsertUnitModifier(unit, state, {
      id: `potion:graze:${state.commandSeq}`,
      stat: 'grazeChance',
      mode: 'flat',
      value: 0.15,
      sourceName: `药水·${def.name}`,
      remainingRounds: 2,
      spellPolarity: 'positive',
    });
    enforceUnitStatusSlotCap(unit, undefined, state);
    summary = `防御 +${scaledPower}%、擦弹 +15% (2回合)`;
  }

  state.actionLog.push(`${unit.name} 饮下「${def.name}」：${summary}。`);
  events.push({
    type: 'POTION_USED',
    unitId: unit.id,
    potionName: def.name,
    summary,
    color: def.color,
  });
  return { ok: true, events };
}
