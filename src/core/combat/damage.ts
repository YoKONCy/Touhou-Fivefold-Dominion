/**
 * 战斗基础伤害区间计算与伤害/减员落地核心子模块
 * 攻击预览已拆分至 attackPreview.ts，随机打击掷骰与命中特技已拆分至 strikeEffects.ts，并在此统一重导出。
 */

import { recordSpiritLoss } from '../spells/forestSpirits';
import { clearPoison } from '../spells/poison';
import { GUARDIAN_ANGEL_PERCENT } from '../spells/lifeRecovery';
import { FAREWELL_DAMAGE_MULTIPLIER } from '../spells/deathMagic';
import { creatureSpellTitle } from '../spells/titles';
import {
  DARK_VS_LIVING_DAMAGE_MULT,
  isDarkBonusTarget,
  isUndeadUnit,
} from '../creatureTypes';
import {
  ARCHERY_ATTACK_FLAT_BY_RANK,
  ARCHERY_DEFENSE_DIVISOR_BY_RANK,
  MELEE_ATTACK_FLAT_BY_RANK,
  MELEE_DEFENSE_DIVISOR_BY_RANK,
  resolveActiveHeroClass,
} from '../h4Skills';
import { getFootprintHexes, hexKey, type HexCoord } from '../hex';
import { computeUnitStats, PUPPET_SWAP_ARMOR_PIERCE_PERCENT, PUPPET_SWAP_REDUCTION_PERCENT, SUMMON_WARD_REDUCTION_PERCENT, getDamageAfterGuards, getSpiritDamageShare, previewGuardedDamage, getDamageRecipient, getUnitEffectiveMagicResistance, isStealthDeepened } from '../modifiers';
import { HERO_TRAIT_REGISTRY, type AttackHookContext } from '../traits';
import type { BattleState, BattleUnit, CombatEvent, ComputedUnitStats, SideId } from '../types';
import { getUnitMinDistance, getUnitOccupiedHexes } from './spatial';
import type { CombatContentCatalog } from './types';
import { CLOSE_DEFENSE_REDUCTION_PERCENT, POINT_DEFENSE_REDUCTION_PERCENT, hasActiveStealth, inRadarCoverage, physicalShotProtection, type ShotRay } from '../spells/orderTech';
import { applyPhysicalStrike, rollStrikeDamage, grantGrazeReward } from './strikeEffects';
import { convertDefeatedUnitToPuppets } from '../spells/puppets';
import { resolveUnitSummonKind } from '../types';
import { getUnitShield, getMountHp, getSpellShieldHp } from './shields';
import { getRevivalCountLimit } from './stackHealth';
import { untieBells } from '../spells/bellBond';

/** 护命、重生判定完成后，结算密偶化与亡者谢幕。 */
export function onUnitDefeated(
  state: BattleState, target: BattleUnit, source: BattleUnit | undefined, catalog: CombatContentCatalog,
  events: CombatEvent[], lostHp: number, sourceCount = source?.count ?? 0,
): void {
  recordSpiritLoss(state, target);
  delete target.statusEffects.rootedGuard;
  delete target.statusEffects.galeBleed;
  delete target.statusEffects.rockBind;
  untieBells(target, state);
  delete target.pendingStarfall;
  delete target.statusEffects.puppetSwapGuard;
  delete target.statusEffects.yesterdayAnchor;
  if (source?.abilities.puppetConversion) {
    convertDefeatedUnitToPuppets(state, source, sourceCount, target, lostHp, catalog, events);
  }
  const farewell = target.statusEffects.farewell;
  delete target.statusEffects.farewell;
  if (!farewell || !source || source.side === target.side || source.status !== 'alive' || source.statusEffects.sanctuary) return;
  const echo = { ...target, count: farewell.count };
  const strike = rollStrikeDamage(state, echo, source, Boolean(target.abilities.ranged), true, 1, 'clear', 1,
    catalog, 0, FAREWELL_DAMAGE_MULTIPLIER, undefined, false, farewell.attackStats);
  if (!strike.blocked) {
    strike.kills = applyPhysicalStrike(state, target, source, strike, catalog, events);
    if (strike.grazed) grantGrazeReward(state, source, strike.grazeManaGain, catalog);
  }
  const damageMap = { [source.id]: { damage: strike.damage, kills: strike.kills, grazed: strike.grazed } };
  for (const hit of strike.secondaryHits ?? []) {
    const total = damageMap[hit.targetId] ??= { damage: 0, kills: 0, grazed: false };
    total.damage += hit.damage;
    total.kills += hit.kills;
  }
  events.push({ type: 'SPELL_CAST', casterId: target.id, spellId: 'death_farewell', spellName: '亡者谢幕',
    vfxKey: 'soul_rise', targetHex: source.pos, affectedUnitIds: Object.keys(damageMap), damageMap });
  state.actionLog.push(`「亡者谢幕」令${target.name}以 ${farewell.count} 名兵力向${source.name}还击，造成 ${strike.damage} 点伤害。`);
}

export { AREA_RANGED_RADIUS, previewAreaRangedAttack, previewAttack } from './attackPreview';
export {
  applyBonusKills,
  applyHitStatusEffect,
  computeStoneGazeCreatureKills,
  computeStoneGazeHeroDamage,
  computeStoneGazeThreshold,
  grantGrazeReward,
  handlePostKillRewards,
  resolveAreaMeleeEffects,
  resolveFireShield,
  resolveStoneGazeOnHit,
  rollStrikeDamage,
  STONE_GAZE_THRESHOLD_PER_UNIT,
  STONE_GAZE_TRIGGER_CHANCE,
} from './strikeEffects';

/** 未单独指定威力时，「剧毒喷射」的每单位基础毒伤。 */
export const POISON_ATTACK_DAMAGE_PER_UNIT = 13;

/** 赤雷巨鹏「赤雷天罚」每只固定雷电魔法追击威力（无视物理防御，受雷抗与魔抗减免） */
export const LIGHTNING_STRIKE_DAMAGE_PER_UNIT = 28;

/** 当目标倒下或失去可见性时，清理战场上所有锁定该目标的狂战士死斗状态 */
export function clearDuelLocksOnTarget(
  state: BattleState,
  targetId: string,
  reason: 'target_defeated' | 'target_hidden',
  events: CombatEvent[],
): void {
  for (const unit of Object.values(state.units)) {
    if (unit.status !== 'alive') continue;
    if (unit.statusEffects?.duelTargetUnitId !== targetId) continue;
    unit.statusEffects.duelTargetUnitId = undefined;
    events.push({ type: 'DUEL_CLEARED', unitId: unit.id, reason });
    state.actionLog.push(
      reason === 'target_defeated'
        ? `🔥 ${unit.name} 的死斗宿敌已倒下，狂暴锁定解除，重归掌控！`
        : `🔥 ${unit.name} 失去了死斗宿敌的踪迹，狂暴锁定解除！`,
    );
  }
}

/** 计算赤雷天罚单次稳定落雷魔法伤害（按攻击方兵力独立结算，无视物理防御，受雷抗与魔法抗性减免，绝不计入物理伤害） */
export function computeLightningStrikeDamage(
  striker: BattleUnit,
  victim: BattleUnit,
  state: BattleState,
  catalog: CombatContentCatalog,
  strikerCountOverride?: number,
): number {
  if (victim.abilities.magicImmune) return 0;
  const victimMr = getUnitEffectiveMagicResistance(victim, state, catalog);
  if (victim.side !== striker.side && victimMr >= 1) {
    return 0;
  }
  const unitCount = Math.max(1, strikerCountOverride ?? striker.count);
  let dmg = unitCount * LIGHTNING_STRIKE_DAMAGE_PER_UNIT;
  if (victim.abilities.lightningResistant) {
    dmg *= 0.75;
  }
  if (
    victim.abilities.berserkDuel &&
    victim.statusEffects?.duelTargetUnitId &&
    striker.id !== victim.statusEffects.duelTargetUnitId
  ) {
    dmg *= 0.9;
  }
  dmg *= Math.max(0, 1 - victimMr);
  if (dmg <= 0) return 0;
  return Math.max(1, Math.round(dmg));
}

export function hasUnlimitedRetaliationForMode(unit: BattleUnit, isRanged: boolean): boolean {
  return Boolean(unit.abilities.unlimitedRetaliation || (isRanged && unit.abilities.unlimitedRangedRetaliation));
}

/** 远程与近战共用常规反击次数，各自的无限反击特技按交锋方式生效。 */
export function canUnitRetaliateThisRound(unit: BattleUnit, isRanged = false): boolean {
  return !unit.statusEffects.empDisabled && (!unit.hasRetaliatedThisRound || hasUnlimitedRetaliationForMode(unit, isRanged));
}

/** 顺劈副目标伤害倍率：周身全扫为 85%，三翼裂袭为全额。 */
export function getMeleeCleaveDamageMultiplier(unit: Pick<BattleUnit, 'abilities'>): number {
  return unit.abilities.multipleAttack ? 0.85 : 1;
}

/** 判定单位在当前攻击模式（近战 / 远程）下是否触发二段连击（兼容近战宗师与射击宗师各自独立双打） */
export function hasDoubleStrikeForMode(
  unit: Pick<BattleUnit, 'abilities'>,
  isRanged: boolean,
): boolean {
  return Boolean(
    unit.abilities.doubleStrike ||
      (isRanged ? unit.abilities.rangedDoubleStrike : unit.abilities.meleeDoubleStrike),
  );
}

/** 判定攻防双方的结算模式（同时反击 / 攻击方先攻 / 防守方先攻 / 单向无反击） */
export function resolveExchangeMode(
  attacker: BattleUnit,
  defender: BattleUnit,
  willRetaliate: boolean,
  isRanged: boolean,
): 'simultaneous' | 'attacker_first' | 'defender_first' | 'one_way' {
  if (!willRetaliate) return 'one_way';
  const atkRawFS = isRanged
    ? Boolean(attacker.abilities.rangedFirstStrike)
    : Boolean(attacker.abilities.firstStrike);
  const defRawFS = isRanged
    ? Boolean(defender.abilities.rangedFirstStrike)
    : Boolean(defender.abilities.firstStrike);
  const atkFS = atkRawFS && !defender.abilities.negateFirstStrike;
  const defFS = defRawFS && !attacker.abilities.negateFirstStrike;
  if (atkFS && !defFS) return 'attacker_first';
  if (!atkFS && defFS) return 'defender_first';
  return 'simultaneous';
}

/** 计算剧毒喷射单次毒伤（按施毒方兵力独立结算，无视物理防御，受抗死结界与魔法抗性减免，异端者无视结界） */
export function computePoisonAttackDamage(
  striker: BattleUnit,
  victim: BattleUnit,
  state: BattleState,
  catalog: CombatContentCatalog,
  strikerCountOverride?: number,
): number {
  const power = getPoisonAttackPower(striker, victim, catalog, strikerCountOverride);
  return getPoisonTickDamage(power, getUnitEffectiveMagicResistance(victim, state, catalog));
}

/** 剧毒与瘴疫在每轮分别取整，满魔抗免伤，负魔抗增伤。 */
export function getPoisonTickDamage(power: number, resistance: number): number {
  if (power <= 0 || resistance >= 1) return 0;
  return Math.max(1, Math.round(power * (1 - resistance)));
}

export function getPoisonAttackPower(
  striker: BattleUnit, victim: BattleUnit, catalog: CombatContentCatalog, strikerCountOverride?: number,
): number {
  const strikerCls =
    striker.kind === 'hero'
      ? resolveActiveHeroClass(
          striker.skills,
          striker.subSkills,
          catalog.advancedClasses,
          striker.selectedAdvancedClassId,
        )
      : null;
  const unitCount = Math.max(1, strikerCountOverride ?? striker.count);
  let dmg = unitCount * (striker.abilities.poisonDamagePerUnit ?? POISON_ATTACK_DAMAGE_PER_UNIT);
  if (!strikerCls?.passive?.ignoreEnemyWards) {
    if (victim.abilities.deathWard) {
      dmg *= 0.5;
    } else if (victim.statusEffects?.schoolWards?.death) {
      dmg *= 0.65;
    }
  }
  return dmg;
}

export function getRebirthCount(unit: BattleUnit): number {
  return Math.min(Math.ceil(unit.maxCount * 0.5), getRevivalCountLimit(unit));
}

export function canRebirth(unit: BattleUnit): boolean {
  return unit.kind === 'creature' && Boolean(unit.abilities.rebirth) && !unit.statusEffects.rebirthUsed && !unit.statusEffects.buffSeal
    && !unit.statusEffects.disintegrated && !unit.isIllusion && getRebirthCount(unit) > 0;
}

/** 密偶化比较的是实际承伤者的整队生命与护盾。护命或重生可保住该队。 */
export function canStrikeDefeatUnit(state: BattleState, target: BattleUnit, damage: number, catalog: CombatContentCatalog, attacker: BattleUnit, isRanged = false): boolean {
  const recipient = getDamageRecipient(state, target);
  if (target.status !== 'alive' || target.statusEffects.sanctuary || recipient.statusEffects.sanctuary ||
      (!recipient.statusEffects.buffSeal && (recipient.statusEffects.guardianAngelLives ?? 0) > 0) || canRebirth(recipient)) return false;
  const maxHp = computeUnitStats(recipient, state, catalog).maxHp;
  const totalHp = (recipient.count - 1) * maxHp + recipient.currentHp;
  return previewGuardedDamage(state, recipient, damage, attacker, catalog, isRanged) >= totalHp + getUnitShield(recipient).hp;
}

/** 计算一次打击的期望伤害区间（纯函数，用于攻击预测与正式结算） */
export function calculateDamageRange(
  state: BattleState,
  attacker: BattleUnit,
  defender: BattleUnit,
  attackerPos: HexCoord,
  isRanged: boolean,
  losMultiplier: number,
  rangePenalty: number,
  catalog: CombatContentCatalog,
  chargeSteps = 0,
  forPreview = true,
  shotRay?: ShotRay,
  previewStrike?: { scale?: number; wardConsumed?: boolean },
  atkStats: Pick<ComputedUnitStats, 'attack' | 'minDamage' | 'maxDamage'> = computeUnitStats(attacker, state, catalog),
): {
  minDamage: number;
  maxDamage: number;
  highGroundBonus: boolean;
  notes: string[];
} {
  const defStats = computeUnitStats(defender, state, catalog);

  const hookCtx: AttackHookContext = {
    state,
    attacker,
    defender,
    isRanged,
    damageMultiplier: 1,
    defensePenetration: 0,
    notes: [],
  };
  if (state.controlledPuppetId === attacker.id) {
    hookCtx.damageMultiplier *= 1.5;
    hookCtx.defensePenetration = 0.3;
    hookCtx.notes.push(`${creatureSpellTitle('puppet_control')}（伤害 +50%，穿甲 30%）`);
  }
  if (attacker.statusEffects.puppetSwapGuard) {
    hookCtx.defensePenetration = Math.max(hookCtx.defensePenetration, PUPPET_SWAP_ARMOR_PIERCE_PERCENT / 100);
    hookCtx.notes.push(`${creatureSpellTitle('puppet_swap')}（无视 ${PUPPET_SWAP_ARMOR_PIERCE_PERCENT}% 防御）`);
  }
  if (attacker.statusEffects.moduleOverclock) {
    hookCtx.defensePenetration = Math.max(hookCtx.defensePenetration, 0.25);
    hookCtx.damageMultiplier *= 1.25;
    hookCtx.notes.push('模块超频（增伤、穿甲各25%）');
  }
  if (isRanged && attacker.side !== defender.side) {
    const protection = physicalShotProtection(state, attacker, attackerPos, defender, shotRay);
    if (protection.pointDefense) {
      hookCtx.damageMultiplier *= 1 - POINT_DEFENSE_REDUCTION_PERCENT / 100;
      hookCtx.notes.push(`点防御（减伤 ${POINT_DEFENSE_REDUCTION_PERCENT}%）`);
    }
    if (protection.deflected) { hookCtx.damageMultiplier *= 0.5; hookCtx.notes.push('偏置力场（减伤50%）'); }
  }
  if (attacker.abilities.puppeteer && defender.abilities.mechanical) hookCtx.damageMultiplier *= 1.25;
  if (isRanged && attacker.statusEffects.spiderWeb) hookCtx.damageMultiplier *= 0.65;
  if (attacker.statusEffects.arcaneHex === 'weakness') hookCtx.damageMultiplier *= 0.75;
  for (const traitId of attacker.innateTraitIds) {
    HERO_TRAIT_REGISTRY[traitId]?.onBeforeAttack?.(hookCtx);
  }

  // 熔岩巨兽「碎甲重击」：近战忽略目标 50% 防御力
  if (!isRanged && attacker.abilities.armorPierce) {
    hookCtx.defensePenetration = Math.max(hookCtx.defensePenetration, 0.5);
    hookCtx.notes.push('碎甲重击(无视50%防御)');
  }

  const atkCls =
    attacker.kind === 'hero'
      ? resolveActiveHeroClass(
          attacker.skills,
          attacker.subSkills,
          catalog.advancedClasses,
          attacker.selectedAdvancedClassId,
        )
      : null;
  const defCls =
    defender.kind === 'hero'
      ? resolveActiveHeroClass(
          defender.skills,
          defender.subSkills,
          catalog.advancedClasses,
          defender.selectedAdvancedClassId,
        )
      : null;

  // 异端者（Heretic = 生命+混沌）无视敌方一切抗系结界与派系守护
  const ignoresWards = Boolean(atkCls?.passive?.ignoreEnemyWards);
  const deathWardActive =
    !ignoresWards &&
    Boolean(
      defender.abilities.deathWard &&
        (attacker.alignment === 'death' ||
          attacker.alignment === 'chaos' ||
          attacker.abilities.darkNature ||
          isUndeadUnit(attacker)),
    );
  const lifeWardActive = !ignoresWards && Boolean(defender.abilities.lifeWard && attacker.alignment === 'life');
  const chaosWardActive = !ignoresWards && Boolean(defender.abilities.chaosWard && attacker.alignment === 'chaos');
  const schoolWardActive = !ignoresWards && Boolean(defender.statusEffects?.schoolWards?.[attacker.alignment]);
  const wardDefenseMult =
    lifeWardActive || chaosWardActive ? 1.5 : schoolWardActive ? 1.35 : deathWardActive ? 1.25 : 1;
  const bodyDefenseMult =
    (defender.abilities.insubstantial ? 2 : 1) * (isRanged && defender.abilities.skeletal ? 2 : 1);

  // 原版 HoMM4 格斗·近战/射击：按对应等级除以非英雄兵种的天然防御（下限保底 10），绝不削减敌方英雄防御！
  let creatureNatReduction = 0;
  if (attacker.kind === 'hero' && defender.kind === 'creature') {
    const defDivisor = !isRanged
      ? (MELEE_DEFENSE_DIVISOR_BY_RANK[attacker.subSkills?.melee ?? 0] ?? 1)
      : (ARCHERY_DEFENSE_DIVISOR_BY_RANK[attacker.subSkills?.archery ?? 0] ?? 1);
    if (defDivisor > 1 && defender.baseStats.defense > 10) {
      const reducedNatural = Math.max(10, defender.baseStats.defense / defDivisor);
      creatureNatReduction = defender.baseStats.defense - reducedNatural;
      hookCtx.notes.push(
        `${!isRanged ? '近战' : '射击'}破甲(÷${defDivisor}保底10)`,
      );
    }
  }
  const baseDefAfterHeroPierce = Math.max(
    Math.min(10, defStats.defense),
    defStats.defense - creatureNatReduction,
  );
  const effectiveDefense = Math.max(
    1,
    baseDefAfterHeroPierce * wardDefenseMult * bodyDefenseMult * (1 - hookCtx.defensePenetration),
  );
  if (ignoresWards && (defender.abilities.deathWard || defender.abilities.lifeWard || defender.abilities.chaosWard || defender.statusEffects?.schoolWards?.[attacker.alignment])) {
    hookCtx.notes.push('破界贯通(无视结界)');
  } else if (lifeWardActive) {
    hookCtx.notes.push('敌方抗生结界(防+50%)');
  } else if (chaosWardActive) {
    hookCtx.notes.push('敌方抗混结界(防+50%)');
  } else if (schoolWardActive) {
    hookCtx.notes.push('敌方派系守护(防+35%)');
  } else if (deathWardActive) {
    hookCtx.notes.push('敌方抗死结界(防+25%)');
  }
  if (defender.abilities.insubstantial) {
    hookCtx.notes.push('敌方虚无体质(双防+100%)');
  }
  if (isRanged && defender.abilities.skeletal) {
    hookCtx.notes.push('敌方骸骨体质(远防+100%)');
  }

  let heroModeAttackFlat = 0;
  if (attacker.kind === 'hero') {
    if (!isRanged) {
      const mRank = attacker.subSkills?.melee ?? 0;
      heroModeAttackFlat += MELEE_ATTACK_FLAT_BY_RANK[mRank] ?? 0;
      heroModeAttackFlat += atkCls?.passive?.heroMeleeAttackFlat ?? 0;
    } else {
      const aRank = attacker.subSkills?.archery ?? 0;
      heroModeAttackFlat += ARCHERY_ATTACK_FLAT_BY_RANK[aRank] ?? 0;
      heroModeAttackFlat += atkCls?.passive?.heroRangedAttackFlat ?? 0;
    }
    if (heroModeAttackFlat > 0) {
      hookCtx.notes.push(`${!isRanged ? '近战攻击' : '远程攻击'}+${heroModeAttackFlat}`);
    }
  }

  const precisionActive = Boolean(isRanged && (attacker.statusEffects?.precisionRounds ?? 0) > 0);
  const effectiveAttack = (precisionActive ? atkStats.attack * 1.25 : atkStats.attack) + heroModeAttackFlat;
  if (precisionActive) {
    hookCtx.notes.push('天眼狙定(+25%远攻)');
  }

  const atkDefRatio = Math.max(0.35, Math.min(2.6, (effectiveAttack + 10) / (effectiveDefense + 10)));

  // 高台远程减伤判定：目标处于更高地势且遭受来自低处的远程射击时，远程伤害 -25%（×0.75）
  const atkElev = Math.max(
    ...getFootprintHexes(attackerPos, attacker.footprint).map((h) => state.tiles[hexKey(h)]?.elevation ?? 1),
  );
  const defElev = Math.max(
    ...getUnitOccupiedHexes(defender).map((h) => state.tiles[hexKey(h)]?.elevation ?? 1),
  );
  const highGroundBonus = isRanged && defElev > atkElev;
  const highGroundMult = highGroundBonus ? 0.75 : 1;
  if (highGroundBonus) {
    hookCtx.notes.push('敌方高台掩护(-25%远伤)');
  }

  const chargeMult =
    !isRanged && attacker.abilities.charge && (!attacker.abilities.mountHpPerRider || getMountHp(attacker) > 0) && chargeSteps > 0
      ? 1 + Math.min(0.45, chargeSteps * 0.05)
      : 1;
  if (chargeMult > 1) {
    hookCtx.notes.push(`冲锋突击(+${Math.round((chargeMult - 1) * 100)}%)`);
  }

  const defenderTier = defender.kind === 'creature' ? catalog.creatures[defender.defId]?.tier ?? 1 : 0;
  const slayerMult = attacker.statusEffects?.slayer && defenderTier >= 4 ? 1.5 : 1;
  if (slayerMult > 1) {
    hookCtx.notes.push('屠龙魔刃(+50%)');
  }
  const giantSlayerMult = attacker.abilities.giantSlayer && defenderTier >= 4 ? 1.5 : 1;
  if (giantSlayerMult > 1) {
    hookCtx.notes.push('巨人杀手(+50%)');
  }

  const orderPurgeMult =
    isRanged && attacker.abilities.orderPurgeRanged && defender.alignment !== 'order' ? 1.2 : 1;
  if (orderPurgeMult > 1) {
    hookCtx.notes.push('净秽裁决(+20%)');
  }

  const fireAuraMult =
    !isRanged && attacker.statusEffects?.fireAura && !defender.abilities.fireResistant
      ? defender.abilities.fireResist25
        ? 1 + 0.25 * 0.75
        : 1.25
      : 1;
  if (fireAuraMult > 1) {
    hookCtx.notes.push(defender.abilities.fireResist25 ? '不死炎缠(+19%·抗火25%)' : '不死炎缠(+25%)');
  }

  // 狂战士「死斗狂暴」：锁定宿敌期间承受来自宿敌以外单位的伤害 -10%
  const duelOutsideResistMult =
    defender.abilities.berserkDuel &&
    defender.statusEffects?.duelTargetUnitId &&
    attacker.id !== defender.statusEffects.duelTargetUnitId
      ? 0.9
      : 1;
  if (duelOutsideResistMult < 1) {
    hookCtx.notes.push('死斗专注(-10%外伤)');
  }

  const bloodlustMult =
    !isRanged && ((attacker.statusEffects?.bloodlustRounds ?? 0) > 0 || atkCls?.passive?.grantPermanentBloodlust)
      ? 1.25
      : 1;
  if (bloodlustMult > 1) {
    hookCtx.notes.push('鬼神狂战(+25%近战)');
  }

  const stealthMult = isRanged && hasActiveStealth(state, defender) ? (isStealthDeepened(defender, state) ? 0.7 : 0.85) : 1;
  if (stealthMult < 1) {
    hookCtx.notes.push(stealthMult === 0.7 ? '影遁深潜(-30%)' : '影遁减伤(-15%)');
  }
  const defenderStealthSub = defender.kind === 'hero' ? (defender.subSkills?.stealth ?? 0) : 0;
  const subStealthMult = isRanged && defenderStealthSub > 0 && !inRadarCoverage(state, defender) ? Math.max(0.7, 1 - defenderStealthSub * 0.05) : 1;
  if (subStealthMult < 1) {
    hookCtx.notes.push(`潜行规避(-${Math.round((1 - subStealthMult) * 100)}%)`);
  }
  const blurMult = isRanged && (defender.statusEffects?.blur || defCls?.passive?.grantPermanentBlur) ? 0.65 : 1;
  if (blurMult < 1) {
    hookCtx.notes.push('蜃气残影(-35%)');
  }

  let heroCombatSkillMult = 1;
  if (atkCls?.passive) {
    if (!isRanged && atkCls.passive.heroMeleeDamagePct) {
      heroCombatSkillMult += atkCls.passive.heroMeleeDamagePct;
    } else if (isRanged && atkCls.passive.heroRangedDamagePct) {
      heroCombatSkillMult += atkCls.passive.heroRangedDamagePct;
    }
  }

  const powerMult = attacker.kind === 'hero' ? 1 + (attacker.powerPoints ?? 0) * 0.05 : 1;

  // 远程单位被迫近身肉搏时伤害衰减 -60%（英雄或拥有「近战无衰减」特技者免衰减）
  const meleePenalty =
    !isRanged && attacker.abilities.ranged && !attacker.abilities.noMeleePenalty && attacker.kind === 'creature'
      ? 0.4
      : 1;
  if (meleePenalty < 1) {
    hookCtx.notes.push('射手近战衰减(-60%)');
  }

  const moraleMult =
    attacker.roundMoraleState === 'good'
      ? 1.25
      : attacker.roundMoraleState === 'bad'
        ? 0.8
        : 1;
  if (moraleMult > 1) {
    hookCtx.notes.push('高士气(+25%)');
  } else if (moraleMult < 1) {
    hookCtx.notes.push('低士气(-20%)');
  }

  const darkVsLivingMult = isDarkBonusTarget(attacker, defender) ? DARK_VS_LIVING_DAMAGE_MULT : 1;
  if (darkVsLivingMult > 1) {
    hookCtx.notes.push('暗系蚀生(+15%)');
  }

  const coldResistMult = attacker.abilities.freezingAttack && defender.abilities.coldResistant ? 0.5 : 1;
  if (coldResistMult < 1) {
    hookCtx.notes.push('寒冰抗性(-50%)');
  }

  const balanceMult =
    state.balancePreset === 'equilibris_tuned' && attacker.kind === 'hero' ? 0.94 : 1;

  const judgment = Boolean(attacker.abilities.finalJudgment && resolveUnitSummonKind(defender));
  const ferryman = defender.statusEffects.boundaryMark?.casterIds.includes(attacker.id);
  if (judgment) hookCtx.notes.push('阎魔裁决（对召唤物与幻象增伤150%）');
  if (ferryman) hookCtx.notes.push(`${creatureSpellTitle('ferry_boundary')}（摆渡人增伤50%）`);
  const totalMult =
    (judgment ? 2.5 : 1) * (ferryman ? 1.5 : 1) *
    atkDefRatio *
    highGroundMult *
    chargeMult *
    slayerMult *
    giantSlayerMult *
    orderPurgeMult *
    fireAuraMult *
    duelOutsideResistMult *
    bloodlustMult *
    stealthMult *
    subStealthMult *
    blurMult *
    heroCombatSkillMult *
    powerMult *
    meleePenalty *
    moraleMult *
    darkVsLivingMult *
    coldResistMult *
    balanceMult *
    (isRanged ? losMultiplier * rangePenalty : 1) *
    hookCtx.damageMultiplier;

  const count = Math.max(1, attacker.count);
  let minDamage = Math.max(1, Math.round(atkStats.minDamage * count * totalMult));
  let maxDamage = Math.max(minDamage, Math.round(atkStats.maxDamage * count * totalMult));

  const cursed = attacker.statusEffects?.curse || attacker.statusEffects.arcaneHex === 'curse';
  if (attacker.statusEffects?.bless && !cursed) {
    minDamage = maxDamage;
    hookCtx.notes.push('神祝(满伤)');
  } else if (cursed && !attacker.statusEffects?.bless) {
    maxDamage = minDamage;
    hookCtx.notes.push('厄祟(低伤)');
  }

  if (forPreview && attacker.abilities.puppetConversion && canStrikeDefeatUnit(state, defender, maxDamage, catalog, attacker, isRanged)) {
    minDamage = maxDamage;
    hookCtx.notes.push('密偶化（本击可灭队，取最高伤害）');
  }
  const recipient = getDamageRecipient(state, defender);
  if (isRanged && recipient.abilities.closeDefenseShot) {
    hookCtx.notes.push(`近防炮（远程物理减伤 ${CLOSE_DEFENSE_REDUCTION_PERCENT}%）`);
  }
  if (recipient.statusEffects.puppetSwapGuard) {
    hookCtx.notes.push(`${creatureSpellTitle('puppet_swap')}（所受伤害降低 ${PUPPET_SWAP_REDUCTION_PERCENT}%）`);
  }
  if (recipient.abilities.summonWard && resolveUnitSummonKind(attacker)) {
    hookCtx.notes.push(`幽冥法衣（召唤物伤害降低 ${SUMMON_WARD_REDUCTION_PERCENT}%）`);
  }
  if (forPreview) {
    if (previewStrike?.scale !== undefined) {
      minDamage = Math.max(1, Math.round(minDamage * previewStrike.scale));
      maxDamage = Math.max(1, Math.round(maxDamage * previewStrike.scale));
    }
    if (recipient.statusEffects.shideWardRounds && !previewStrike?.wardConsumed) {
      minDamage = Math.round(minDamage * 0.8);
      maxDamage = Math.round(maxDamage * 0.8);
      hookCtx.notes.push('纸垂御符（首击减伤 20%）');
    }
    minDamage = previewGuardedDamage(state, recipient, minDamage, attacker, catalog, isRanged);
    maxDamage = previewGuardedDamage(state, recipient, maxDamage, attacker, catalog, isRanged);
  }
  return { minDamage, maxDamage, highGroundBonus, notes: hookCtx.notes };
}

/** 估算指定伤害对目标造成的减员数（不改动状态） */
export function simulateKills(
  target: BattleUnit,
  damage: number,
  maxHpPerUnit: number,
): number {
  if (target.status !== 'alive' || damage <= 0) return 0;
  const totalHp = (target.count - 1) * maxHpPerUnit + target.currentHp;
  const remaining = Math.max(0, totalHp - Math.max(0, damage - getUnitShield(target).hp));
  if (remaining === 0) return target.count;
  const newCount = Math.ceil(remaining / maxHpPerUnit);
  return Math.max(0, target.count - newCount);
}

export function applyMagicDamageToUnit(
  state: BattleState, target: BattleUnit, damage: number, catalog: CombatContentCatalog,
  events: CombatEvent[], source?: BattleUnit,
): number {
  return applyDamageToUnit(state, target, damage, catalog, events, true, 'magic', source);
}

type DamageCategory = 'physical' | 'rangedPhysical' | 'magic' | 'other';

/** 真正将伤害施加到目标单位（含替身雏偶、致盲/和平破控、战争血祭护盾、二重结界、御神护命、死斗解锁与符卡收取） */
export function applyDamageToUnit(
  state: BattleState,
  target: BattleUnit,
  damage: number,
  catalog: CombatContentCatalog,
  events: CombatEvent[],
  allowMartyrRedirect = true,
  damageCategory: DamageCategory = 'other',
  source?: BattleUnit,
): number {
  return dealDamageToUnit(state, target, damage, catalog, events, allowMartyrRedirect, damageCategory, source).kills;
}

/** 战报与伤害结算共用实际承伤者的减免结果。 */
export function dealDamageToUnit(
  state: BattleState, target: BattleUnit, incoming: number, catalog: CombatContentCatalog, events: CombatEvent[],
  allowMartyrRedirect = true, damageCategory: DamageCategory = 'other', source?: BattleUnit,
  sourceCount = source?.count ?? 0, isAttack = false, periodic = false,
): { damage: number; kills: number } {
  if (target.status !== 'alive' || target.statusEffects.sanctuary || incoming <= 0) return { damage: 0, kills: 0 };
  const recipient = allowMartyrRedirect ? getDamageRecipient(state, target) : target;
  if (recipient !== target) {
    state.actionLog.push(`✝ 「替身雏偶」生效：${recipient.name} 替 ${target.name} 承受伤害！`);
    if (recipient.statusEffects.sanctuary) return { damage: 0, kills: 0 };
  } else if (allowMartyrRedirect && target.statusEffects.martyrProtectedByUnitId) {
    delete target.statusEffects.martyrProtectedByUnitId;
  }
  if (isAttack && recipient.statusEffects.shideWardRounds) {
    incoming = Math.round(incoming * 0.8);
    delete recipient.statusEffects.shideWardRounds;
    state.actionLog.push(recipient.name + '的纸垂御符抵消了两成攻击伤害。');
  }
  let damage = getDamageAfterGuards(recipient, incoming, source, damageCategory === 'rangedPhysical');
  const share = !periodic && damageCategory !== 'other' && getSpiritDamageShare(state, recipient, damage, catalog);
  if (share && share.amount > 0) {
    damage -= share.amount;
    applyResolvedDamage(state, share.guard, share.amount, catalog, events, damageCategory, source, sourceCount);
    state.actionLog.push(share.guard.name + '以灵脉护主分担 ' + share.amount + ' 点伤害。');
  }
  const kills = applyResolvedDamage(state, recipient, damage, catalog, events, damageCategory, source, sourceCount);
  return { damage, kills };
}

export function applyGaleBleedDamage(state: BattleState, target: BattleUnit, power: number, catalog: CombatContentCatalog, events: CombatEvent[]) {
  const bleed = target.statusEffects.galeBleed;
  if (!bleed) return;
  const source = state.units[bleed.sourceId];
  const hit = dealDamageToUnit(state, target, power, catalog, events, false, 'physical', source, source?.count, false, true);
  if (hit.damage > 0) {
    events.push({ type: 'STATUS_DOT_TICK', unitId: target.id, kind: 'bleeding', ...hit });
    state.actionLog.push(target.name + '因裂风流血损失 ' + hit.damage + ' 点生命。');
  }
}

/** 消耗整队兵力，不留下可供复活或招魂的残骸。 */
export function consumeBattleStack(state: BattleState, target: BattleUnit, catalog: CombatContentCatalog, events: CombatEvent[]) {
  target.count = 0;
  target.currentHp = 0;
  target.status = 'dead';
  target.statusEffects.disintegrated = true;
  state.turnQueue = state.turnQueue.filter(id => id !== target.id);
  state.waitQueue = state.waitQueue.filter(id => id !== target.id);
  onUnitDefeated(state, target, undefined, catalog, events, 0);
  clearDuelLocksOnTarget(state, target.id, 'target_defeated', events);
  clearBindingsFromSource(state, target.id);
  events.push({ type: 'UNIT_DIED', unitId: target.id });
}

function applyResolvedDamage(
  state: BattleState, target: BattleUnit, damage: number, catalog: CombatContentCatalog, events: CombatEvent[],
  damageCategory: DamageCategory, source: BattleUnit | undefined, sourceCount: number,
): number {
  // 统计本回合双方各阵营累计承受的真实物理伤害（供下回合混沌四阶法术「命符·战争血祭」核算）
  if (damageCategory === 'physical' || damageCategory === 'rangedPhysical') {
    if (!state.physicalDamageTakenThisRound) {
      state.physicalDamageTakenThisRound = { left: 0, right: 0 };
    }
    state.physicalDamageTakenThisRound[target.side] =
      (state.physicalDamageTakenThisRound[target.side] ?? 0) + damage;
  }

  if (target.statusEffects?.blindRounds && target.statusEffects.blindRounds > 0) {
    target.statusEffects.blindRounds = 0;
    state.actionLog.push(`${target.name} 受创惊醒，破除了「宵暗蔽目」！`);
  }
  if (target.statusEffects?.songOfPeaceRounds && target.statusEffects.songOfPeaceRounds > 0) {
    target.statusEffects.songOfPeaceRounds = 0;
  }

  let effectiveDamage = damage;
  const overclock = target.statusEffects.moduleOverclock;
  if (overclock && overclock.shieldHp > 0) {
    const absorbed = Math.min(effectiveDamage, overclock.shieldHp);
    overclock.shieldHp -= absorbed;
    effectiveDamage -= absorbed;
    if (effectiveDamage <= 0) return 0;
  }
  const mountHp = getMountHp(target);
  if (mountHp > 0) {
    const absorbed = Math.min(mountHp, effectiveDamage);
    target.mountHp = mountHp - absorbed;
    effectiveDamage -= absorbed;
    if (target.mountHp === 0) {
      events.push({ type: 'UNIT_DISMOUNTED', unitId: target.id });
      state.actionLog.push(target.name + '的冥驹耗尽，全队落马。');
    }
    if (effectiveDamage <= 0) return 0;
  }
  if (target.statusEffects.shieldCapacity === undefined && (target.statusEffects.bloodSacrificeShieldHp || target.statusEffects.tempShieldHp)) {
    target.statusEffects.shieldCapacity = getSpellShieldHp(target);
  }
  // 优先消耗限时 3 回合的「战争血祭」护盾，再消耗常规「二重结界」护盾
  if (target.statusEffects?.bloodSacrificeShieldHp && target.statusEffects.bloodSacrificeShieldHp > 0) {
    const absorbed = Math.min(target.statusEffects.bloodSacrificeShieldHp, effectiveDamage);
    target.statusEffects.bloodSacrificeShieldHp -= absorbed;
    effectiveDamage -= absorbed;
    if (target.statusEffects.bloodSacrificeShieldHp <= 0) {
      target.statusEffects.bloodSacrificeShieldHp = 0;
      target.statusEffects.bloodSacrificeShieldRounds = 0;
    }
    if (absorbed > 0) {
      state.actionLog.push(
        `🩸 「战争血祭」护盾为 ${target.name} 吸收了 ${absorbed} 点伤害（剩余护盾 ${target.statusEffects.bloodSacrificeShieldHp}）！`,
      );
    }
    if (effectiveDamage <= 0) return 0;
  }
  if (target.statusEffects?.tempShieldHp && target.statusEffects.tempShieldHp > 0) {
    const absorbed = Math.min(target.statusEffects.tempShieldHp, effectiveDamage);
    target.statusEffects.tempShieldHp -= absorbed;
    effectiveDamage -= absorbed;
    if (absorbed > 0) {
      state.actionLog.push(`🛡 「二重结界」为 ${target.name} 吸收了 ${absorbed} 点伤害（剩余护盾 ${target.statusEffects.tempShieldHp}）！`);
    }
    if (effectiveDamage <= 0) return 0;
  }

  const stats = computeUnitStats(target, state, catalog);
  const maxHp = stats.maxHp;
  const oldCount = target.count;
  const sealCasualties = (lost: number) => {
    if (source?.abilities.finalJudgment && target.kind === 'creature' && lost > 0) {
      target.soulReapedCount = (target.soulReapedCount ?? 0) + lost;
    }
  };
  const totalHp = (target.count - 1) * maxHp + target.currentHp;
  const remaining = Math.max(0, totalHp - effectiveDamage);

  if (remaining <= 0) {
    if (!target.statusEffects.buffSeal && target.statusEffects.guardianAngelLives && target.statusEffects.guardianAngelLives > 0) {
      target.statusEffects.guardianAngelLives = Math.max(0, target.statusEffects.guardianAngelLives - 1);
      const remainNote =
        target.statusEffects.guardianAngelLives > 0
          ? `剩余护命 ${target.statusEffects.guardianAngelLives} 次`
          : '护命神力耗尽';
      if (target.kind === 'hero' || oldCount <= 1) {
        const rescuedHp = Math.max(1, Math.round(maxHp * GUARDIAN_ANGEL_PERCENT[target.kind] / 100));
        target.count = 1;
        target.currentHp = rescuedHp;
        state.actionLog.push(
          `👼 「御神护命」降临救赎 ${target.name}！抵消致命打击并保留 ${rescuedHp} 点生命（${remainNote}）！`,
        );
        return 0;
      }
      const savedCount = Math.max(1, Math.round(oldCount * GUARDIAN_ANGEL_PERCENT.creature / 100));
      sealCasualties(oldCount - savedCount);
      target.count = savedCount;
      target.currentHp = maxHp;
      state.actionLog.push(
        `👼 「御神护命」降临救赎 ${target.name}！抵消全灭并从 ${oldCount} 名战力中重聚 ${savedCount} 名（${remainNote}）！`,
      );
      return Math.max(0, oldCount - savedCount);
    }

    // 炽焰不死鸟「浴火重生」：每战限 1 次，全灭时自灰烬涅槃复活一半初始兵力（向上取整，满血并清负面）
    sealCasualties(oldCount);
    if (canRebirth(target)) {
      target.statusEffects.rebirthUsed = true;
      delete target.statusEffects.woundRounds;
      const rebornCount = getRebirthCount(target);
      target.count = rebornCount;
      target.currentHp = maxHp;
      target.statusEffects.stunnedRounds = 0;
      target.statusEffects.terrifiedRounds = 0;
      target.statusEffects.frozenRounds = 0;
      target.statusEffects.blindRounds = 0;
      target.statusEffects.confusionRounds = 0;
      target.statusEffects.boundRounds = 0;
      target.statusEffects.boundByUnitId = undefined;
      clearPoison(target.statusEffects);
      target.statusEffects.plaguePower = 0;
      target.statusEffects.agedRounds = 0;
      target.modifiers = target.modifiers.filter((m) => m.spellPolarity !== 'negative');
      events.push({ type: 'UNIT_REBORN', unitId: target.id, rebornCount });
      state.actionLog.push(
        `🔥 【浴火重生】${target.name} 化作灰烬又自炽焰中涅槃复生，重聚 ${rebornCount} 只满血不死鸟（每战限 1 次）！`,
      );
      return Math.max(0, oldCount - rebornCount);
    }

    target.count = 0;
    target.currentHp = 0;
    if (target.kind === 'hero') {
      target.status = 'knocked_out';
      target.powerPoints = 0;
      events.push({ type: 'UNIT_KNOCKED_OUT', unitId: target.id });
      state.actionLog.push(`${target.name} 满身疮痍倒下，P 点散落！`);

      if (
        state.activeFieldAura &&
        state.activeFieldAura.casterUnitId === target.id &&
        !state.activeFieldAura.captured
      ) {
        state.activeFieldAura.captured = true;
        const capturerSide: SideId = target.side === 'left' ? 'right' : 'left';
        const bonusText = '敌方符卡收取成功！己方存活英雄 P 点 +1.0、灵力 +10！';
        state.capturedSpellCards.push({
          spellCardName: state.activeFieldAura.name,
          bySide: capturerSide,
          bonusText,
        });
        for (const u of Object.values(state.units)) {
          if (u.side === capturerSide && u.status === 'alive' && u.kind === 'hero') {
            const uStats = computeUnitStats(u, state, catalog);
            u.powerPoints = Math.min(u.maxPowerPoints ?? 4, (u.powerPoints ?? 0) + 1.0);
            u.mana = Math.min(uStats.maxMana, (u.mana ?? 0) + 10);
          }
        }
        events.push({
          type: 'SPELL_CARD_CAPTURED',
          spellCardName: state.activeFieldAura.name,
          bySide: capturerSide,
          bonusText,
        });
        state.actionLog.push(`★ 符卡收取成功！击破 ${state.activeFieldAura.name}，${bonusText}`);
      }
    } else {
      target.status = 'dead';
      events.push({ type: 'UNIT_DIED', unitId: target.id });
      state.actionLog.push(`${target.name} 全军覆没。`);
    }
    target.statusEffects.duelTargetUnitId = undefined;
    clearDuelLocksOnTarget(state, target.id, 'target_defeated', events);
    clearBindingsFromSource(state, target.id);
    onUnitDefeated(state, target, source, catalog, events, totalHp, sourceCount);
    return oldCount;
  }

  const newCount = Math.ceil(remaining / maxHp);
  const topHp = remaining - (newCount - 1) * maxHp;
  sealCasualties(oldCount - newCount);
  target.count = newCount;
  target.currentHp = topHp;
  return oldCount - newCount;
}

/** 当施缚单位阵亡或位移离开相邻格时，自动解除其维持的天狗风缚定身状态 */
export function clearBindingsFromSource(state: BattleState, binderId: string): void {
  for (const unit of Object.values(state.units)) {
    if (unit.statusEffects?.boundByUnitId !== binderId) continue;
    const binder = state.units[binderId];
    if (binder?.abilities.kudzuBind && binder.status === 'alive' && getUnitMinDistance(binder, unit) <= 1) continue;
    unit.statusEffects.boundRounds = 0;
    unit.statusEffects.boundByUnitId = undefined;
    unit.modifiers = unit.modifiers.filter((m) => m.spellId !== 'ability:binding');
    if (unit.status === 'alive') {
      state.actionLog.push(`🌪 ${unit.name} 挣脱了缠绕！`);
    }
  }
}
