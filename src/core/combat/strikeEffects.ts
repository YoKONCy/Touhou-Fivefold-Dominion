/**
 * 随机打击掷骰、命中控场与异常、烈焰反伤、周身全扫/三翼裂袭/贯穿吐息与击杀/擦弹奖励子模块
 */

import { clearPoison } from '../spells/poison';
import { hasResonance } from '../spells/forestSpirits';
import { isLivingUnit, isImmuneToLivingEffects, isImmuneToMindSpells, isImmuneToMorale, isUndeadUnit } from '../creatureTypes';
import { hexDistance, hexKey, hexRay, minHexSetDistance } from '../hex';
import type { ShotRay } from '../spells/orderTech';
import { computeUnitStats, getDamageRecipient, getUnitEffectiveMagicResistance } from '../modifiers';
import { computeAndApplySpellDamage } from '../spells/helpers';
import { ringGrazeBells } from '../spells/bellBond';
import { nextInt, nextRandom } from '../rng';
import { enforceUnitStatusSlotCap, markStatusEffectOrder, upsertUnitModifier } from '../statusCap';
import { HERO_TRAIT_REGISTRY } from '../traits';
import type {
  BattleState,
  BattleUnit,
  CombatEvent,
  ComputedUnitStats,
  SecondaryHitReport,
  StatModifier,
  StrikeReport,
} from '../types';
import {
  dealDamageToUnit,
  applyMagicDamageToUnit,
  calculateDamageRange,
  canRebirth,
  getRebirthCount,
  canStrikeDefeatUnit,
  onUnitDefeated,
  clearBindingsFromSource,
  clearDuelLocksOnTarget,
  getMeleeCleaveDamageMultiplier,
} from './damage';
import { findUnitAtHex, getMeleeCleaveTargets, getUnitOccupiedHexes } from './spatial';
import { computeMoraleLuckRates } from './turnQueue';
import type { CombatContentCatalog } from './types';

/** 禁忌之书「魔眼石化」触发概率（35%）与每单位增加的石化生命阈值（12 点） */
export const STONE_GAZE_TRIGGER_CHANCE = 0.35;
export const STONE_GAZE_THRESHOLD_PER_UNIT = 12;

/** 计算魔眼石化总生命阈值（单位存活数量 × 12） */
export function computeStoneGazeThreshold(strikerCount: number): number {
  return Math.max(1, strikerCount) * STONE_GAZE_THRESHOLD_PER_UNIT;
}

/** 计算魔眼石化对活体兵种堆叠可抹杀的整兵数量（首兵当前血量高于阈值则无法触发） */
export function computeStoneGazeCreatureKills(
  frontCurrentHp: number,
  unitMaxHp: number,
  aliveCount: number,
  threshold: number,
): number {
  if (aliveCount <= 0 || frontCurrentHp <= 0 || frontCurrentHp > threshold) {
    return 0;
  }
  const safeMaxHp = Math.max(1, unitMaxHp);
  const remaining = threshold - frontCurrentHp;
  const extraFullKills = Math.floor(remaining / safeMaxHp);
  return Math.min(aliveCount, 1 + extraFullKills);
}

/** 计算魔眼石化对英雄造成的直接伤害（阈值 - 阈值 × 魔抗比例） */
export function computeStoneGazeHeroDamage(threshold: number, magicResistance: number): number {
  if (magicResistance >= 1 || threshold <= 0) return 0;
  return Math.max(0, Math.round(threshold - threshold * magicResistance));
}

/** 按当前单位快照计算一次正式的打击伤害（支持两阶段同时反击与全 H4 特技） */
export function rollStrikeDamage(
  state: BattleState,
  attacker: BattleUnit,
  defender: BattleUnit,
  isRanged: boolean,
  isRetaliation: boolean,
  losMultiplier: number,
  losStatus: 'clear' | 'partial' | 'blocked',
  rangePenalty: number,
  catalog: CombatContentCatalog,
  chargeSteps = 0,
  extraMult = 1,
  shotRay?: ShotRay,
  allowMeleeGraze = false,
  attackSnapshot?: Pick<ComputedUnitStats, 'attack' | 'minDamage' | 'maxDamage'>,
): StrikeReport {
  const atkStats = computeUnitStats(attacker, state, catalog);
  const range = calculateDamageRange(
    state,
    attacker,
    defender,
    attacker.pos,
    isRanged,
    losMultiplier,
    rangePenalty,
    catalog,
    chargeSteps,
    false,
    shotRay,
    undefined,
    attackSnapshot ?? atkStats,
  );
  const defStats = computeUnitStats(defender, state, catalog);

  if (defender.abilities.block && nextRandom(state.rng) < 0.35) {
    return {
      attackerId: attacker.id,
      defenderId: defender.id,
      damage: 0,
      kills: 0,
      isRanged,
      isRetaliation,
      grazed: false,
      grazeManaGain: 0,
      luckyCrit: false,
      highGroundBonus: range.highGroundBonus,
      losStatus,
      traitNotes: [...range.notes, '绝对格挡!'],
      blocked: true,
    };
  }

  const rolledDamage = nextInt(state.rng, range.minDamage, range.maxDamage);

  const atkRates = computeMoraleLuckRates(
    atkStats.morale,
    atkStats.luck,
    state.balancePreset,
    isImmuneToMorale(attacker),
  );
  const defRates = computeMoraleLuckRates(
    defStats.morale,
    defStats.luck,
    state.balancePreset,
    isImmuneToMorale(defender),
  );

  let luckyCrit = false;
  let unluckyHit = false;
  if (atkRates.attackLuckChance > 0 && nextRandom(state.rng) < atkRates.attackLuckChance) {
    luckyCrit = true;
    range.notes.push('幸运暴击 ×1.5');
  } else if (atkRates.attackBadLuckChance > 0 && nextRandom(state.rng) < atkRates.attackBadLuckChance) {
    unluckyHit = true;
    range.notes.push('厄运减半 ×0.5');
  }

  let defenderLucky = false;
  let defenderUnlucky = false;
  if (defRates.defenseLuckChance > 0 && nextRandom(state.rng) < defRates.defenseLuckChance) {
    defenderLucky = true;
    range.notes.push('幸运护身 ×0.5');
  } else if (defRates.defenseBadLuckChance > 0 && nextRandom(state.rng) < defRates.defenseBadLuckChance) {
    defenderUnlucky = true;
    range.notes.push('厄运破防 ×1.25');
  }

  let grazed = false;
  let grazeManaGain = 0;
  if ((isRanged || allowMeleeGraze) && defStats.grazeChance > 0) {
    if (nextRandom(state.rng) < defStats.grazeChance) {
      grazed = true;
      grazeManaGain = 3;
    }
  }

  // 实际掷出的幸运和擦弹同时作用于普通伤害和上限，逐段取整与攻击结算一致。
  const resolveRoll = (base: number) => {
    let result = Math.max(1, Math.round(base * extraMult));
    if (luckyCrit || unluckyHit) result = Math.max(1, Math.round(result * (luckyCrit ? 1.5 : 0.5)));
    if (defenderLucky || defenderUnlucky) result = Math.max(1, Math.round(result * (defenderLucky ? 0.5 : 1.25)));
    if (grazed) result = Math.max(1, Math.round(result * 0.75));
    return result;
  };
  let damage = resolveRoll(rolledDamage);
  if (attacker.abilities.puppetConversion) {
    const maximum = resolveRoll(range.maxDamage);
    if (canStrikeDefeatUnit(state, defender, maximum, catalog, attacker, isRanged)) {
      damage = maximum;
      range.notes.push('密偶化（本击可灭队，取最高伤害）');
    }
  }

  const immuneToControl = Boolean(isImmuneToLivingEffects(defender) || defender.abilities.magicImmune);
  let appliedStatus: 'stunned' | 'terrified' | 'frozen' | 'aged' | 'poisoned' | 'blinded' | 'bound' | 'weakened' | undefined;

  if (!isRanged && attacker.abilities.freezingAttack && !defender.abilities.debuffWard && !defender.abilities.coldResistant && !defender.abilities.magicImmune) {
    if (nextRandom(state.rng) < 0.3) {
      appliedStatus = 'frozen';
    }
  }

  // 大天狗「天狗风缚」（遵循 H4 螳螂捆绑定身）：近战命中非魔免目标必定束缚定身
  if (!appliedStatus && !isRanged && attacker.abilities.bindOnHit && !defender.abilities.debuffWard && !defender.abilities.magicImmune) {
    appliedStatus = 'bound';
  }

  if (!immuneToControl) {
    if (!appliedStatus && !isRanged && attacker.abilities.terrorOnHit && nextRandom(state.rng) < 0.38) {
      appliedStatus = 'terrified';
    } else if (!appliedStatus && !isRanged && attacker.abilities.blindOnHit && !isImmuneToMindSpells(defender)) {
      const totalDefHp = Math.max(1, (defender.count - 1) * defStats.maxHp + defender.currentHp);
      const blindChance = Math.min(0.65, 0.25 + (damage / totalDefHp) * 0.45);
      if (nextRandom(state.rng) < blindChance) {
        appliedStatus = 'blinded';
      }
    } else if (!appliedStatus && !isRanged && attacker.abilities.stunOnHit) {
      const totalDefHp = Math.max(1, (defender.count - 1) * defStats.maxHp + defender.currentHp);
      const stunChance = Math.min(0.65, 0.28 + (damage / totalDefHp) * 0.35);
      if (nextRandom(state.rng) < stunChance) {
        appliedStatus = 'stunned';
      }
    } else if (
      !appliedStatus && !isRanged && attacker.abilities.agingOnHit &&
      (attacker.abilities.agingOnHit === 'guaranteed' || nextRandom(state.rng) < 0.35)
    ) {
      appliedStatus = 'aged';
    } else if (!appliedStatus && attacker.abilities.weaknessOnHit) {
      appliedStatus = 'weakened';
    }
  }

  return {
    attackerId: attacker.id,
    defenderId: defender.id,
    damage,
    kills: 0,
    isRanged,
    isRetaliation,
    grazed,
    grazeManaGain,
    luckyCrit,
    unluckyHit: unluckyHit || undefined,
    defenderLucky: defenderLucky || undefined,
    defenderUnlucky: defenderUnlucky || undefined,
    highGroundBonus: range.highGroundBonus,
    losStatus,
    traitNotes: range.notes,
    blocked: false,
    appliedStatus,
  };
}

/** 命中后结算魔眼石化（35% 概率触发，按 12 点/单位石化阈值抹杀敌兵或按魔抗折算伤害英雄） */
export function resolveStoneGazeOnHit(
  state: BattleState,
  striker: BattleUnit,
  victim: BattleUnit,
  strike: StrikeReport,
  catalog: CombatContentCatalog,
  events: CombatEvent[],
  strikerCountOverride?: number,
): void {
  if (!striker.abilities.stoneGaze || strike.blocked || strike.damage <= 0) return;
  if (victim.status !== 'alive') return;
  if (isImmuneToLivingEffects(victim) || victim.abilities.magicImmune) return;

  const threshold = computeStoneGazeThreshold(strikerCountOverride ?? striker.count);

  if (victim.kind === 'creature') {
    const vStats = computeUnitStats(victim, state, catalog);
    const potentialKills = computeStoneGazeCreatureKills(
      victim.currentHp,
      vStats.maxHp,
      victim.count,
      threshold,
    );
    if (potentialKills <= 0) return;
    if (nextRandom(state.rng) >= STONE_GAZE_TRIGGER_CHANCE) return;

    const actualKills = applyBonusKills(state, victim, potentialKills, events, vStats.maxHp, striker, catalog);
    if (actualKills > 0) {
      strike.petrifyKills = actualKills;
      strike.kills += actualKills;
      handlePostKillRewards(state, striker, victim, actualKills);
      if (victim.status === 'alive') {
        state.actionLog.push(
          `🪨 ${striker.name} 触发「魔眼石化」（阈值 ${threshold}），瞬间石化抹杀 ${victim.name} ${actualKills} 名兵力！`,
        );
      }
    }
    return;
  }

  // 英雄目标触发石化：直接造成 阈值 - 阈值 × 魔抗比例 的石化伤害
  const victimMr = getUnitEffectiveMagicResistance(victim, state, catalog);
  const incoming = computeStoneGazeHeroDamage(threshold, victimMr);
  if (incoming <= 0) return;
  if (nextRandom(state.rng) >= STONE_GAZE_TRIGGER_CHANCE) return;

  const { damage: heroDmg } = dealDamageToUnit(state, victim, incoming, catalog, events, true, 'magic', striker);
  strike.petrifyDamage = heroDmg;
  state.actionLog.push(
    `🪨 ${striker.name} 触发「魔眼石化」（阈值 ${threshold}，魔抗 ${Math.round(victimMr * 100)}%），对 ${victim.name} 造成 ${heroDmg} 点石化伤害！`,
  );
}

/** 对存活小兵堆叠施加石化即死等额外折损人数（可选将新首兵血量重置为满额 maxHp） */
export function applyBonusKills(
  state: BattleState,
  target: BattleUnit,
  bonusKills: number,
  events: CombatEvent[],
  resetTopHpToMax?: number,
  source?: BattleUnit,
  catalog?: CombatContentCatalog,
  cause: 'petrify' | 'hand_of_death' = 'petrify',
): number {
  if (target.status !== 'alive' || target.kind !== 'creature' || bonusKills <= 0) return 0;
  const actual = Math.min(target.count, bonusKills);
  if (target.abilities.mountHpPerRider) {
    target.mountHp = Math.min(target.mountHp ?? 0, (target.count - actual) * target.abilities.mountHpPerRider);
  }
  if (cause === 'hand_of_death' || source?.abilities.finalJudgment) target.soulReapedCount = (target.soulReapedCount ?? 0) + actual;
  if (actual === target.count) {
    if (canRebirth(target)) {
      target.statusEffects.rebirthUsed = true;
      delete target.statusEffects.woundRounds;
      const rebornCount = getRebirthCount(target);
      target.count = rebornCount;
      target.currentHp = resetTopHpToMax && resetTopHpToMax > 0 ? resetTopHpToMax : target.baseStats.maxHp;
      target.statusEffects.stunnedRounds = 0;
      target.statusEffects.terrifiedRounds = 0;
      target.statusEffects.frozenRounds = 0;
      target.statusEffects.blindRounds = 0;
      target.statusEffects.confusionRounds = 0;
      target.statusEffects.boundRounds = 0;
      target.statusEffects.boundByUnitId = undefined;
      clearPoison(target.statusEffects);
      target.statusEffects.plaguePower = 0;
      target.modifiers = target.modifiers.filter((m) => m.spellPolarity !== 'negative');
      events.push({ type: 'UNIT_REBORN', unitId: target.id, rebornCount });
      state.actionLog.push(
        `🔥 【浴火重生】${target.name} 自灰烬中涅槃复生，重聚 ${rebornCount} 只满血不死鸟（每战限 1 次）！`,
      );
      return actual;
    }
    const maxHp = catalog ? computeUnitStats(target, state, catalog).maxHp : target.baseStats.maxHp;
    const lostHp = (actual - 1) * maxHp + target.currentHp;
    target.count = 0;
    target.currentHp = 0;
    target.status = 'dead';
    target.statusEffects.duelTargetUnitId = undefined;
    events.push({ type: 'UNIT_DIED', unitId: target.id });
    state.actionLog.push(cause === 'hand_of_death' ? `${target.name}被冥府勾魂抹杀，全军覆没。` : `${target.name} 在魔眼石化下全军化作雕像！`);
    clearDuelLocksOnTarget(state, target.id, 'target_defeated', events);
    clearBindingsFromSource(state, target.id);
    if (catalog) onUnitDefeated(state, target, source, catalog, events, lostHp);
  } else {
    target.count -= actual;
    if (resetTopHpToMax && resetTopHpToMax > 0) target.currentHp = resetTopHpToMax;
  }
  return actual;
}

/** 命中后施加定身/震慑/冰封/衰老/致盲/风缚/虚弱状态 */
export function applyHitStatusEffect(
  state: BattleState,
  target: BattleUnit,
  status: 'stunned' | 'terrified' | 'frozen' | 'aged' | 'poisoned' | 'blinded' | 'bound' | 'weakened' | undefined,
  sourceUnit?: BattleUnit,
): void {
  if (!status || target.status !== 'alive') return;
  if (status === 'terrified') {
    target.statusEffects.terrifiedRounds = Math.max(target.statusEffects.terrifiedRounds, 1);
    markStatusEffectOrder(target, state, 'terrifiedRounds');
    enforceUnitStatusSlotCap(target, undefined, state);
    state.actionLog.push(`${target.name} 陷入「噩梦震慑」，下回合无法行动且防御下降！`);
  } else if (status === 'blinded') {
    target.statusEffects.blindRounds = Math.max(target.statusEffects.blindRounds ?? 0, 2);
    markStatusEffectOrder(target, state, 'blindRounds');
    enforceUnitStatusSlotCap(target, undefined, state);
    state.actionLog.push(`✨ ${target.name} 被圣林白泽灵角「圣光致盲」，2 回合无法行动（受伤害即惊醒解除）！`);
  } else if (status === 'bound') {
    target.statusEffects.boundRounds = Math.max(target.statusEffects.boundRounds ?? 0, 2);
    target.statusEffects.boundByUnitId = sourceUnit?.id;
    target.modifiers = target.modifiers.filter((m) => m.spellId !== 'ability:binding');
    const bindMods: Array<Omit<StatModifier, 'id' | 'remainingRounds'>> = [
      { stat: 'attack', mode: 'percent', value: -0.2, sourceName: '特技·天狗风缚', spellPolarity: 'negative', spellId: 'ability:binding' },
      { stat: 'defense', mode: 'percent', value: -0.2, sourceName: '特技·天狗风缚', spellPolarity: 'negative', spellId: 'ability:binding' },
    ];
    bindMods.forEach((m, idx) => {
      target.modifiers.push({
        ...m,
        id: `ability:binding:${state.commandSeq}:${idx}`,
        remainingRounds: 2,
      });
    });
    markStatusEffectOrder(target, state, 'boundRounds');
    enforceUnitStatusSlotCap(target, undefined, state);
    state.actionLog.push(`🌪 ${target.name} 被「天狗风缚」定身束缚，2 回合内无法移动且攻防 -20%！`);
  } else if (status === 'stunned') {
    target.statusEffects.stunnedRounds = Math.max(target.statusEffects.stunnedRounds, 1);
    markStatusEffectOrder(target, state, 'stunnedRounds');
    enforceUnitStatusSlotCap(target, undefined, state);
    state.actionLog.push(`${target.name} 被「符箓定身」，下回合将跳过行动！`);
  } else if (status === 'frozen') {
    target.statusEffects.frozenRounds = Math.max(target.statusEffects.frozenRounds ?? 0, 2);
    markStatusEffectOrder(target, state, 'frozenRounds');
    enforceUnitStatusSlotCap(target, undefined, state);
    state.actionLog.push(`❄ ${target.name} 被「寒霜冻结」，2 回合内无法行动！`);
  } else if (status === 'aged') {
    target.statusEffects.agedRounds = 3;
    target.modifiers = target.modifiers.filter((m) => m.spellId !== 'ability:aging');
    const ageMods: Array<Omit<StatModifier, 'id' | 'remainingRounds'>> = [
      { stat: 'attack', mode: 'percent', value: -0.25, sourceName: '特技·衰老触碰', spellPolarity: 'negative', spellId: 'ability:aging' },
      { stat: 'defense', mode: 'percent', value: -0.2, sourceName: '特技·衰老触碰', spellPolarity: 'negative', spellId: 'ability:aging' },
      { stat: 'speed', mode: 'percent', value: -0.5, sourceName: '特技·衰老触碰', spellPolarity: 'negative', spellId: 'ability:aging' },
      { stat: 'initiative', mode: 'percent', value: -0.5, sourceName: '特技·衰老触碰', spellPolarity: 'negative', spellId: 'ability:aging' },
    ];
    ageMods.forEach((m, idx) => {
      target.modifiers.push({
        ...m,
        id: `ability:aging:${state.commandSeq}:${idx}`,
        remainingRounds: 3,
      });
    });
    markStatusEffectOrder(target, state, 'agedRounds');
    enforceUnitStatusSlotCap(target, undefined, state);
    state.actionLog.push(`⏳ ${target.name} 遭受「衰老触碰」，3 回合内攻 -25%、防 -20%、速与先手减半！`);
  } else if (status === 'weakened') {
    // 虚弱攻击（荆棘妖花专属）：命中活体非魔免目标必定施加 4 回合虚弱，造成的所有伤害降低 25%
    const weakMods: StatModifier[] = [
      { id: 'ability:weakness:min', stat: 'minDamage', mode: 'percent', value: -0.25, sourceName: '特技·虚弱', remainingRounds: 4, spellPolarity: 'negative', spellId: 'ability:weakness' },
      { id: 'ability:weakness:max', stat: 'maxDamage', mode: 'percent', value: -0.25, sourceName: '特技·虚弱', remainingRounds: 4, spellPolarity: 'negative', spellId: 'ability:weakness' },
    ];
    for (const mod of weakMods) {
      upsertUnitModifier(target, state, mod);
    }
    enforceUnitStatusSlotCap(target, undefined, state);
    state.actionLog.push(`🥀 ${target.name} 陷入「虚弱侵蚀」，4 回合内造成的所有伤害降低 25%！`);
  }
}

/** 结算近战命中「烈焰护盾」时的自动火焰反伤 */
export function resolveFireShield(
  state: BattleState,
  attacker: BattleUnit,
  defender: BattleUnit,
  strike: StrikeReport,
  catalog: CombatContentCatalog,
  events: CombatEvent[],
): void {
  if (strike.isRanged || strike.blocked || strike.damage <= 0) return;
  if (!defender.abilities.fireShield || attacker.status !== 'alive') return;
  if (attacker.abilities.fireResistant || attacker.abilities.magicImmune) return;

  const fireResistMult = attacker.abilities.fireResist25 ? 0.75 : 1;
  const duelMult =
    attacker.abilities.berserkDuel &&
    attacker.statusEffects?.duelTargetUnitId &&
    defender.id !== attacker.statusEffects.duelTargetUnitId
      ? 0.9
      : 1;
  const incoming = Math.max(1, Math.round(strike.damage * 0.22 * fireResistMult * duelMult));
  const { damage: fsDamage, kills: fsKills } = dealDamageToUnit(state, attacker, incoming, catalog, events, true, 'magic', defender);
  strike.secondaryHits = strike.secondaryHits ?? [];
  strike.secondaryHits.push({
    targetId: attacker.id,
    damage: fsDamage,
    kills: fsKills,
    kind: 'fire_shield',
  });
  const loss = attacker.kind === 'creature' ? `（折损 ${fsKills} 兵）` : '';
  const resistTxt = attacker.abilities.fireResist25 ? '（抗火 -25%）' : '';
  state.actionLog.push(`🔥 ${defender.name} 的「烈焰护盾」灼伤 ${attacker.name}，反弹 ${fsDamage} 点火焰伤害${resistTxt}${loss}！`);
}

/** 每轮第一次对敌擦弹时，以挂符时的七曜火矢威力还击。 */
function triggerGrazeEmber(
  state: BattleState, defender: BattleUnit, attacker: BattleUnit, catalog: CombatContentCatalog, events: CombatEvent[],
): void {
  const mark = defender.statusEffects.grazeEmber;
  if (!mark || mark.lastRound === state.round || attacker.side === defender.side ||
      attacker.status !== 'alive' || defender.status !== 'alive') return;
  const caster = state.units[mark.casterId];
  if (!caster) return;
  mark.lastRound = state.round;
  const hit = computeAndApplySpellDamage(state, caster, attacker, catalog.spells.chaos_fire_bolt, mark.power, catalog, events, {
    applyDamageToUnit: applyMagicDamageToUnit, handlePostKillRewards,
    // 还礼火矢仍可擦弹领取奖励，但不会再次引发还礼。
    grantGrazeReward: (st, target, mana, content) => grantGrazeReward(st, target, mana, content),
  });
  const spell = catalog.spells.chaos_graze_ember;
  events.push({ type: 'SPELL_CAST', casterId: defender.id, spellId: spell.id, spellName: spell.name,
    phase: 'impact', originHex: { ...defender.pos }, targetHex: { ...attacker.pos }, vfxKey: spell.vfxKey,
    affectedUnitIds: [attacker.id], damageMap: { [attacker.id]: hit } });
  state.actionLog.push(`${defender.name}触发「擦火还礼」，向${attacker.name}回敬火矢，造成 ${hit.damage} 点伤害。`);
}

/** 擦弹成功后，为己方英雄补充灵力与符卡充能 */
export function grantGrazeReward(
  state: BattleState,
  defender: BattleUnit,
  manaGain: number,
  catalog: CombatContentCatalog,
  source?: BattleUnit,
  events?: CombatEvent[],
): void {
  ringGrazeBells(state, defender, catalog);
  if (source && events) triggerGrazeEmber(state, defender, source, catalog, events);
  if (manaGain <= 0) return;
  const heroes = Object.values(state.units).filter(
    (u) => u.side === defender.side && u.status === 'alive' && u.kind === 'hero',
  );
  for (const h of heroes) {
    const hStats = computeUnitStats(h, state, catalog);
    h.mana = Math.min(hStats.maxMana, (h.mana ?? 0) + manaGain);
    h.spellCardCharge = Math.min(100, (h.spellCardCharge ?? 0) + 5);
  }
}

/** 击杀后触发 P 点成长、符卡充能与特质 onAfterKill 钩子 */
export function handlePostKillRewards(
  state: BattleState,
  killer: BattleUnit,
  victim: BattleUnit,
  kills: number,
): void {
  if (kills <= 0 || killer.status !== 'alive') return;
  if (killer.kind === 'hero') {
    const maxP = killer.maxPowerPoints ?? 4;
    killer.powerPoints = Math.min(maxP, Number(((killer.powerPoints ?? 0) + 0.35).toFixed(2)));
    killer.spellCardCharge = Math.min(100, (killer.spellCardCharge ?? 0) + 8);
  } else {
    for (const u of Object.values(state.units)) {
      if (u.side === killer.side && u.status === 'alive' && u.kind === 'hero') {
        u.spellCardCharge = Math.min(100, (u.spellCardCharge ?? 0) + 3);
      }
    }
  }

  for (const traitId of killer.innateTraitIds) {
    HERO_TRAIT_REGISTRY[traitId]?.onAfterKill?.({ state, killer, victim, kills });
  }
}

export function applyTimedWound(state: BattleState, target: BattleUnit, rounds: number): void {
  target.statusEffects.woundRounds = Math.max(rounds, target.statusEffects.woundRounds ?? 0);
  markStatusEffectOrder(target, state, 'woundRounds');
  enforceUnitStatusSlotCap(target, undefined, state);
}

/** 先结算物理打击，再以承伤单位实际损失的生命计算斩魂附伤。 */
export function applyPhysicalStrike(
  state: BattleState, attacker: BattleUnit, target: BattleUnit, strike: StrikeReport,
  catalog: CombatContentCatalog, events: CombatEvent[], secondaryHits?: SecondaryHitReport[], attackerCount = attacker.count,
): number {
  if (strike.blocked) return 0;
  const victim = getDamageRecipient(state, target);
  if (attacker.abilities.woundingStrike && victim.side !== attacker.side && victim.status === 'alive') {
    applyTimedWound(state, victim, 2);
  }
  const soulSlash = !strike.isRanged && attacker.statusEffects.soulSlashRounds;
  const fire = hasResonance(state, attacker, 'fire');
  const maxHp = soulSlash || fire ? computeUnitStats(victim, state, catalog).maxHp : 0;
  const previousCount = victim.count;
  const previousHp = victim.currentHp;
  const { damage, kills } = dealDamageToUnit(state, target, strike.damage, catalog, events, true, strike.isRanged ? 'rangedPhysical' : 'physical', attacker, attackerCount, true);
  strike.damage = damage;
  if (!strike.isRanged && damage > 0 && victim.status === 'alive' && victim.side !== attacker.side) {
    if (attacker.abilities.kudzuBind) {
      victim.statusEffects.boundRounds = 1;
      victim.statusEffects.boundByUnitId = attacker.id;
      markStatusEffectOrder(victim, state, 'boundRounds');
    }
    if (attacker.abilities.galeLaceration && !strike.isRetaliation && isLivingUnit(victim) && nextRandom(state.rng) < 0.45) {
      const old = victim.statusEffects.galeBleed;
      const power = Math.ceil(attackerCount * 2.5);
      victim.statusEffects.galeBleed = { rounds: 3, power: Math.max(old?.power ?? 0, power),
        sourceId: old && old.power > power ? old.sourceId : attacker.id };
      markStatusEffectOrder(victim, state, 'galeBleed');
    }
    if (attacker.abilities.kudzuBind || attacker.abilities.galeLaceration) enforceUnitStatusSlotCap(victim, undefined, state);
  }
  if (!soulSlash && !fire) return kills;
  const lostHp = Math.min(strike.damage, (previousCount - victim.count) * maxHp + previousHp - victim.currentHp);
  if (fire && victim.status === 'alive' && lostHp > 0) {
    const hit = computeAndApplySpellDamage(state, attacker, victim, catalog.spells.chaos_fire_bolt, lostHp * 0.15,
      catalog, events, { applyDamageToUnit: applyMagicDamageToUnit, grantGrazeReward, handlePostKillRewards }, 0);
    if (hit.damage > 0) (secondaryHits ?? (strike.secondaryHits ??= [])).push({
      targetId: victim.id, damage: hit.damage, kills: hit.kills, kind: 'resonance_fire',
    });
  }
  if (soulSlash && victim.status === 'alive' && lostHp > 0) {
    const ratio = isUndeadUnit(victim) || victim.abilities.darkNature ? 0.30 : 0.15;
    const hit = computeAndApplySpellDamage(state, attacker, victim, catalog.spells.life_soul_slash, lostHp * ratio,
      catalog, events, { applyDamageToUnit: applyMagicDamageToUnit, grantGrazeReward, handlePostKillRewards }, 0);
    if (hit.damage > 0) {
      const hits = secondaryHits ?? (strike.secondaryHits ??= []);
      hits.push({ targetId: victim.id, damage: hit.damage, kills: hit.kills, kind: 'soul_slash' });
      state.actionLog.push(`${attacker.name}的「封魔斩魂」对${victim.name}追加 ${hit.damage} 点生命系魔法伤害。`);
    }
  }
  return kills;
}

/** 结算主动近战附带的「周身全扫」「三翼裂袭」与「贯穿吐息」 */
export function resolveAreaMeleeEffects(
  state: BattleState,
  attacker: BattleUnit,
  primaryTarget: BattleUnit,
  strike: StrikeReport,
  chargeSteps: number,
  catalog: CombatContentCatalog,
  events: CombatEvent[],
): void {
  if (strike.isRanged) return;
  const secondaryHits: SecondaryHitReport[] = strike.secondaryHits ?? [];

  if (attacker.abilities.multipleAttack || attacker.abilities.threeHeadedAttack) {
    const targets = getMeleeCleaveTargets(state, attacker, getUnitOccupiedHexes(attacker), primaryTarget);
    const damageMultiplier = getMeleeCleaveDamageMultiplier(attacker);
    for (const candidate of targets) {
      // 更早受击的单位可能已将伤害转移给当前副目标。
      if (candidate.status !== 'alive') continue;
      const sub = rollStrikeDamage(state, attacker, candidate, false, false, 1, 'clear', 1, catalog, chargeSteps, damageMultiplier);
      const kills = applyPhysicalStrike(state, attacker, candidate, sub, catalog, events, secondaryHits);
      secondaryHits.push({
        targetId: candidate.id,
        damage: sub.damage,
        kills,
        kind: 'cleave',
        blocked: sub.blocked,
      });
      if (!sub.blocked) {
        handlePostKillRewards(state, attacker, candidate, kills);
        resolveFireShield(state, attacker, candidate, { ...sub, secondaryHits }, catalog, events);
      }
    }
  }

  // 炽焰不死鸟「直线三格全额穿透火焰吐息」：主目标（第 1 格）+ 沿攻势射线身后连续 2 格全额火焰吐息伤害
  if (attacker.abilities.flameBreath3) {
    const atkHexes = getUnitOccupiedHexes(attacker);
    const tgtHexes = getUnitOccupiedHexes(primaryTarget);
    const atkKeySet = new Set(atkHexes.map(hexKey));
    const tgtKeySet = new Set(tgtHexes.map(hexKey));

    let bestA = attacker.pos;
    let bestT = primaryTarget.pos;
    let bestD = Infinity;
    for (const ah of atkHexes) {
      for (const th of tgtHexes) {
        const d = hexDistance(ah, th);
        if (d < bestD) {
          bestD = d;
          bestA = ah;
          bestT = th;
        }
      }
    }
    const ray = hexRay(bestA, bestT, 8, (c) => Boolean(state.tiles[hexKey(c)]));
    const hitUnitIds = new Set<string>([primaryTarget.id]);
    let trailingHexCount = 0;
    let passedTarget = false;
    for (const step of ray) {
      const k = hexKey(step);
      if (atkKeySet.has(k)) continue;
      if (tgtKeySet.has(k)) {
        passedTarget = true;
        continue;
      }
      if (!passedTarget && minHexSetDistance([step], tgtHexes) > 1) continue;
      passedTarget = true;
      trailingHexCount += 1;
      if (trailingHexCount > 2) break;
      const behind = findUnitAtHex(state, step, false);
      if (behind && behind.side !== attacker.side && !hitUnitIds.has(behind.id)) {
        hitUnitIds.add(behind.id);
        const fireMult = behind.abilities.fireResistant ? 0.5 : behind.abilities.fireResist25 ? 0.75 : 1.0;
        const sub = rollStrikeDamage(state, attacker, behind, false, false, 1, 'clear', 1, catalog, 0, fireMult);
        const kills = applyPhysicalStrike(state, attacker, behind, sub, catalog, events, secondaryHits);
        secondaryHits.push({
          targetId: behind.id,
          damage: sub.damage,
          kills,
          kind: 'breath',
          blocked: sub.blocked,
        });
        if (!sub.blocked) {
          handlePostKillRewards(state, attacker, behind, kills);
        }
        state.actionLog.push(
          `🔥 ${attacker.name} 的「炽焰三格吐息」直线穿透灼烧 ${behind.name}，造成 ${sub.damage} 全额火焰伤害！`,
        );
      }
    }
  } else if (attacker.abilities.breathAttack) {
    const atkHexes = getUnitOccupiedHexes(attacker);
    const tgtHexes = getUnitOccupiedHexes(primaryTarget);
    const atkKeySet = new Set(atkHexes.map(hexKey));
    const tgtKeySet = new Set(tgtHexes.map(hexKey));

    let bestA = attacker.pos;
    let bestT = primaryTarget.pos;
    let bestD = Infinity;
    for (const ah of atkHexes) {
      for (const th of tgtHexes) {
        const d = hexDistance(ah, th);
        if (d < bestD) {
          bestD = d;
          bestA = ah;
          bestT = th;
        }
      }
    }
    const ray = hexRay(bestA, bestT, 4, (c) => Boolean(state.tiles[hexKey(c)]));
    const hitUnitIds = new Set<string>();
    for (const step of ray) {
      const k = hexKey(step);
      if (atkKeySet.has(k) || tgtKeySet.has(k)) continue;
      if (minHexSetDistance([step], tgtHexes) !== 1) continue;
      const behind = findUnitAtHex(state, step, false);
      if (behind && behind.id !== primaryTarget.id && behind.side !== attacker.side && !hitUnitIds.has(behind.id)) {
        hitUnitIds.add(behind.id);
        const fireMult = behind.abilities.fireResistant ? 0.5 : behind.abilities.fireResist25 ? 0.75 : 1.0;
        const sub = rollStrikeDamage(state, attacker, behind, false, false, 1, 'clear', 1, catalog, 0, fireMult);
        const kills = applyPhysicalStrike(state, attacker, behind, sub, catalog, events, secondaryHits);
        secondaryHits.push({
          targetId: behind.id,
          damage: sub.damage,
          kills,
          kind: 'breath',
          blocked: sub.blocked,
        });
        if (!sub.blocked) {
          handlePostKillRewards(state, attacker, behind, kills);
        }
        state.actionLog.push(
          `🐉 ${attacker.name} 的「贯穿吐息」波及身后 ${behind.name}，造成 ${sub.damage} 伤害！`,
        );
      }
      break;
    }
  }

  if (secondaryHits.length > 0) {
    strike.secondaryHits = secondaryHits;
  }
}
