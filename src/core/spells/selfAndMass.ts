/**
 * 全场与自身即时术式（targetType === 'self'）执行器
 */

import {
  isImmuneToLivingEffects,
  isImmuneToLivingHeal,
  isImmuneToMorale,
  isImmuneToPoisonSpell,
  isUndeadUnit,
} from '../creatureTypes';
import { getSpellShieldHp } from '../combat/shields';
import { healFrontUnit } from '../combat/stackHealth';
import { LIFE_DRAIN_BASE_DAMAGE, UNHOLY_SONG_HEALING_REDUCTION } from './deathMagic';
import { blocksSelfBuff, blocksUnitBuff, BUFF_SEAL_REASON } from './buffSeal';
import { resolveSparks } from './sparks';
import { clearPoison } from './poison';
import { computeUnitStats } from '../modifiers';
import { nextRandom } from '../rng';
import type { StatModifier } from '../types';
import type { SpellBranchOutcome, SpellCastContext } from './context';
import {
  canReceiveDivineIntervention,
  getDivineInterventionHealing,
  getWarBloodSacrificeShield,
  reviveAndHealUnit,
  cleanseNegativeEffects,
  cleansePositiveEffects,
  computeAndApplySpellDamage,
  getLifeDrainMultiplier,
  grantTempAbility,
  blocksPureDebuff,
  isTargetResistingHostileSpell,
} from './helpers';

export function executeSelfAndMassSpell(ctx: SpellCastContext): SpellBranchOutcome {
  const {
    state,
    unit,
    spell,
    eff,
    command,
    catalog,
    events,
    deps,
    casterStats,
    lifeDurationBonus,
    calcPower,
    touchStatusFlag,
    pushSpellModifier,
    isTargetBlockedByLiving,
    isTargetBlockedByMind,
  } = ctx;

  ctx.targetHex = unit.pos;
  if (blocksSelfBuff(unit, spell)) return { ok: false, error: BUFF_SEAL_REASON, events: [] };
  const allies = Object.values(state.units).filter((u) => u.status === 'alive' && u.side === unit.side && !blocksUnitBuff(u, spell));
  const enemies = Object.values(state.units).filter((u) => u.status === 'alive' && u.side !== unit.side);
  const allAlive = Object.values(state.units).filter((u) => u.status === 'alive');

  if (eff === 'universal_silence') {
    for (const target of Object.values(state.units)) {
      cleansePositiveEffects(target, state);
      cleanseNegativeEffects(target, true);
      target.modifiers = target.modifiers.filter(m => m.remainingRounds === null);
      target.isDefending = false;
      delete target.statusEffects.rootedGuard;
      delete target.statusEffects.duelTargetUnitId;
      delete target.statusEffects.shieldCapacity;
      delete target.statusEffects.entryOrder;
      if (target.status === 'alive') ctx.affectedUnitIds.push(target.id);
    }
    state.activeFieldAura = null;
    // 解除祈祷、古龙神力或领域后，队首生命不能高于新的上限。
    for (const target of allAlive) target.currentHp = Math.min(target.currentHp, computeUnitStats(target, state, catalog).maxHp);
    const flags = state.battleSpellFlags;
    delete flags.manaFlareSides;
    delete flags.manaFlareAppliedCommand;
    flags.necromancyWardActive = false;
    flags.silenceEndsAtRound = state.round + spell.debuffDuration!;
    ctx.noteText = '全场禁法';
    state.actionLog.push(`${unit.name}施放「万法归一」，清除双方增减益。第 ${flags.silenceEndsAtRound} 轮开始时恢复施法。`);
    return null;
  }
  if (eff === 'heavy_industry_link') {
    for (const ally of allies.filter(a => a.abilities.mechanical)) {
      ally.statusEffects.industryLinkRounds = 3;
      touchStatusFlag(ally, 'industryLinkRounds');
      ctx.affectedUnitIds.push(ally.id);
    }
    ctx.noteText = '机械已联网';
    return null;
  }
  if (eff === 'rabbit_transform') {
    if (command.targetUnitId && command.targetUnitId !== unit.id) {
      return { ok: false, error: '「兔化」仅可对自己施放', events: [] };
    }
    if (unit.abilities.magicImmune) {
      return { ok: false, error: '全魔法免疫状态下无法施放「兔化」', events: [] };
    }
    const duration = 3;
    if (!unit.statusEffects.rabbitFormOriginalBlueprintId) {
      unit.statusEffects.rabbitFormOriginalBlueprintId = unit.voxelBlueprintId;
    }
    unit.voxelBlueprintId = 'creature_rabbit_transformed';
    unit.statusEffects.rabbitFormRounds = duration;
    if (!unit.abilities.firstStrike) {
      grantTempAbility(unit, 'firstStrike');
      unit.statusEffects.rabbitFormGrantedFirstStrike = true;
    }
    touchStatusFlag(unit, 'rabbitFormRounds');
    unit.modifiers = unit.modifiers.filter((m) => m.spellId !== spell.id);
    const rabbitMods: Array<Omit<StatModifier, 'id' | 'remainingRounds'>> = [
      { stat: 'speed', mode: 'percent', value: 0.5, sourceName: '兔符·兔化', spellPolarity: 'positive', spellId: spell.id },
      { stat: 'initiative', mode: 'percent', value: 0.5, sourceName: '兔符·兔化', spellPolarity: 'positive', spellId: spell.id },
      { stat: 'grazeChance', mode: 'flat', value: 0.5, sourceName: '兔符·兔化', spellPolarity: 'positive', spellId: spell.id },
    ];
    rabbitMods.forEach((m, idx) => {
      pushSpellModifier(unit, {
        ...m,
        id: `spell:${spell.id}:${state.commandSeq}:${idx}`,
        remainingRounds: duration,
      });
    });
    ctx.affectedUnitIds.push(unit.id);
    ctx.noteText = '兔化真身!';
    state.actionLog.push(
      `🐇 ${unit.name} 发动「兔化」，化作月光白兔真身！获得先攻且位移距离、先手主动与擦弹率 +50%（持续 3 回合）！`,
    );
    return null;
  }

  if (eff === 'heavenly_shield') {
    const shield = Math.round(calcPower(spell.healBase ?? 48, 1.0));
    unit.statusEffects.tempShieldHp = (unit.statusEffects.tempShieldHp ?? 0) + shield;
    unit.statusEffects.shieldCapacity = getSpellShieldHp(unit);
    touchStatusFlag(unit, 'tempShieldHp');
    ctx.affectedUnitIds.push(unit.id);
    ctx.noteText = `二重结界 +${shield}!`;
    state.actionLog.push(`🛡 ${unit.name} 展开「二重结界」，获得 ${shield} 点临时护盾生命！`);
  } else if (eff === 'war_blood_sacrifice') {
    if (command.targetUnitId && command.targetUnitId !== unit.id) {
      return { ok: false, error: '命符「战争血祭」仅可对自身施放', events: [] };
    }
    if (unit.abilities.magicImmune) {
      return { ok: false, error: '全魔法免疫状态下无法施放命符「战争血祭」', events: [] };
    }
    const { totalDamage, cap, shield } = getWarBloodSacrificeShield(state, unit);
    if (totalDamage <= 0) {
      return { ok: false, error: '上一回合双方均未承受物理伤害，尚无法发动命符「战争血祭」', events: [] };
    }
    unit.statusEffects.bloodSacrificeShieldHp = shield;
    unit.statusEffects.shieldCapacity = getSpellShieldHp(unit);
    unit.statusEffects.bloodSacrificeShieldRounds = 3;
    touchStatusFlag(unit, 'bloodSacrificeShieldHp');
    const moraleImmune = isImmuneToMorale(unit);
    unit.modifiers = unit.modifiers.filter((m) => m.spellId !== spell.id);
    for (const mod of spell.buffModifiers ?? []) {
      if (mod.stat === 'morale' && moraleImmune) continue;
      pushSpellModifier(unit, { ...mod, id: `spell:${spell.id}:${mod.stat}`, remainingRounds: spell.buffDuration! });
    }
    ctx.affectedUnitIds.push(unit.id);
    const bonusText = moraleImmune ? '行动力 +5' : '行动力 +5、士气 +5';
    ctx.noteText = `战争血祭 护盾+${shield}，${bonusText}`;
    state.actionLog.push(
      `🩸 ${unit.name} 发动命符「战争血祭」，上回合双方共承受 ${totalDamage} 点物理伤害，按 35% 获得 ${shield} 点护盾（上限 ${cap}，持续 3 回合）。${bonusText}，持续 ${spell.buffDuration} 回合。`,
    );
  } else if (eff === 'mana_flare') {
    if (!state.battleSpellFlags.manaFlareSides?.[unit.side]) {
      (state.battleSpellFlags.manaFlareAppliedCommand ??= {})[unit.side] = state.commandSeq;
    }
    (state.battleSpellFlags.manaFlareSides ??= {})[unit.side] = true;
    ctx.affectedUnitIds.push(...allies.map((ally) => ally.id));
    ctx.noteText = '灵脉沸腾 -2MP!';
    state.actionLog.push(`⚡ ${unit.name} 发动「灵脉沸腾」，己方施法者本场法术灵力消耗减少 2 点！`);
  } else if (eff === 'necromancy_ward') {
    state.battleSpellFlags.necromancyWardActive = true;
    ctx.affectedUnitIds.push(unit.id);
    ctx.noteText = '净土封冥!';
    state.actionLog.push(`🌿 ${unit.name} 张开「净土封冥」，本场战斗禁止一切冥府招魂与反魂起尸术！`);
  } else if (eff === 'defender') {
    for (const a of allies) {
      if (a.abilities.magicImmune) continue;
      a.statusEffects.defenderBonus = true;
      touchStatusFlag(a, 'defenderBonus');
      ctx.affectedUnitIds.push(a.id);
    }
    ctx.noteText = '不动如山+50%!';
    state.actionLog.push(`🛡 ${unit.name} 施放「不动如山」，全队防御姿态护甲额外 +50%！`);
  } else if (eff === 'soul_slash') {
    for (const ally of allies) {
      if (ally.abilities.magicImmune) continue;
      ally.statusEffects.soulSlashRounds = spell.buffDuration!;
      touchStatusFlag(ally, 'soulSlashRounds');
      ctx.affectedUnitIds.push(ally.id);
    }
    ctx.noteText = '封魔斩魂';
    state.actionLog.push(`${unit.name}为全军施加「封魔斩魂」，持续 ${spell.buffDuration} 轮。`);
  } else if (eff === 'mass_bless') {
    for (const a of allies) {
      if (a.abilities.magicImmune) continue;
      a.statusEffects.bless = true;
      if (a.statusEffects.arcaneHex === 'curse') {
        delete a.statusEffects.arcaneHex;
        delete a.statusEffects.arcaneHexExpiresRound;
      }
      a.statusEffects.curse = false;
      touchStatusFlag(a, 'bless');
      ctx.affectedUnitIds.push(a.id);
    }
    ctx.noteText = '八百万神祝!';
    state.actionLog.push(`✨ ${unit.name} 施放「八百万神祝」，全队攻击恒定打出最大伤害！`);
  } else if (eff === 'mass_curse') {
    for (const e of enemies) {
      if (blocksPureDebuff(e, spell)) continue;
      if (e.abilities.magicImmune || e.statusEffects?.sanctuary || isTargetResistingHostileSpell(state, unit, e, catalog)) {
        continue;
      }
      e.statusEffects.curse = true;
      e.statusEffects.bless = false;
      touchStatusFlag(e, 'curse');
      ctx.affectedUnitIds.push(e.id);
    }
    ctx.noteText = '百鬼厄祟!';
    state.actionLog.push(`☠ ${unit.name} 施放「百鬼厄祟」，全体非免疫敌军只能打出最小伤害！`);
  } else if (eff === 'ward_mass' && spell.wardSchool) {
    for (const a of allies) {
      if (a.abilities.magicImmune) continue;
      a.statusEffects.schoolWards = { ...(a.statusEffects.schoolWards ?? {}), [spell.wardSchool]: true };
      touchStatusFlag(a, 'schoolWards');
      ctx.affectedUnitIds.push(a.id);
    }
    ctx.noteText = `${spell.name}!`;
    state.actionLog.push(`🛡 ${unit.name} 展开「${spell.name}」，全队获得该系 35% 魔法与防卫抗性！`);
  } else if (eff === 'mass_exorcism') {
    let total = 0;
    for (const a of allies) {
      if (a.abilities.magicImmune) continue;
      total += cleanseNegativeEffects(a, true);
      ctx.affectedUnitIds.push(a.id);
    }
    ctx.noteText = `大祓净世 (${total})!`;
    state.actionLog.push(`✨ ${unit.name} 举行「大祓净世」，净化全队 ${total} 项负面诅咒与异常状态！`);
  } else if (eff === 'mass_cancellation') {
    let total = 0;
    for (const e of enemies) {
      if (e.abilities.magicImmune || isTargetResistingHostileSpell(state, unit, e, catalog)) continue;
      total += cleansePositiveEffects(e, state).length;
      ctx.affectedUnitIds.push(e.id);
    }
    ctx.noteText = '幽冥剥法!';
    state.actionLog.push(`☠ ${unit.name} 施放「幽冥剥法」，剥除了敌军全部有益增益（${total} 项）！`);
  } else if (eff === 'mass_dispel') {
    for (const u of allAlive) {
      if (u.abilities.magicImmune || isTargetResistingHostileSpell(state, unit, u, catalog)) continue;
      cleansePositiveEffects(u, state);
      cleanseNegativeEffects(u, false); // H4 规则：驱散不解除中毒与瘟疫
      ctx.affectedUnitIds.push(u.id);
    }
    ctx.noteText = '万法归零!';
    state.actionLog.push(`✦ ${unit.name} 施放「万法归零」，涤荡了全场敌我法术状态！`);
  } else if (eff === 'steal_all_enchantments') {
    const eligibleAllies = allies.filter((a) => !a.abilities.magicImmune && !a.statusEffects.buffSeal);
    let stolenCount = 0;
    for (const e of enemies) {
      if (e.abilities.magicImmune || isTargetResistingHostileSpell(state, unit, e, catalog)) continue;
      const stolen = cleansePositiveEffects(e, state);
      ctx.affectedUnitIds.push(e.id);
      for (const mod of stolen) {
        if (eligibleAllies.length === 0) break;
        const pick = eligibleAllies[Math.floor(nextRandom(state.rng) * eligibleAllies.length)];
        pushSpellModifier(pick, { ...mod, id: `stolen:${state.commandSeq}:${stolenCount}` });
        stolenCount++;
      }
    }
    ctx.noteText = `大盗窃法 ×${stolenCount}!`;
    state.actionLog.push(`✦ ${unit.name} 发动「大盗窃法」，共将 ${stolenCount} 项敌军增益夺归己用！`);
  } else if (eff === 'mass_blur') {
    for (const a of allies) {
      if (a.abilities.magicImmune) continue;
      a.statusEffects.blur = true;
      touchStatusFlag(a, 'blur');
      ctx.affectedUnitIds.push(a.id);
    }
    ctx.noteText = '万象蜃楼!';
    state.actionLog.push(`✦ ${unit.name} 展开「万象蜃楼」，全队远程减伤与擦弹率大幅提升！`);
  } else if (eff === 'mass_precision') {
    for (const a of allies) {
      if (a.abilities.magicImmune || !(a.abilities.ranged || a.abilities.closeDefenseShot) || a.abilities.noRanged) continue;
      a.statusEffects.precisionRounds = 6;
      touchStatusFlag(a, 'precisionRounds');
      grantTempAbility(a, 'longRange');
      grantTempAbility(a, 'noObstaclePenalty');
      ctx.affectedUnitIds.push(a.id);
    }
    ctx.noteText = '百步星瞳!';
    state.actionLog.push(`✦ ${unit.name} 发动「百步星瞳」，全体有效远程友军远程攻击 +25% 且无视距离与普通障碍！`);
  } else if (eff === 'mass_bloodlust') {
    for (const a of allies) {
      if (a.abilities.magicImmune || a.abilities.noMelee) continue;
      a.statusEffects.bloodlustRounds = 6;
      touchStatusFlag(a, 'bloodlustRounds');
      ctx.affectedUnitIds.push(a.id);
    }
    ctx.noteText = '百鬼狂潮+25%!';
    state.actionLog.push(`🔥 ${unit.name} 发动「百鬼狂潮」，全体近战友军近战伤害 +25%！`);
  } else if (eff === 'mass_first_strike') {
    for (const a of allies) {
      if (a.abilities.magicImmune || a.abilities.noMelee) continue;
      grantTempAbility(a, 'firstStrike');
      ctx.affectedUnitIds.push(a.id);
    }
    ctx.noteText = `${spell.name}!`;
    state.actionLog.push(`⚡ ${unit.name} 施放「${spell.name}」，全体非魔免友军获得「先攻」特技！`);
  } else if (eff === 'mass_slayer') {
    for (const a of allies) {
      if (a.abilities.magicImmune) continue;
      a.statusEffects.slayer = true;
      touchStatusFlag(a, 'slayer');
      ctx.affectedUnitIds.push(a.id);
    }
    ctx.noteText = '众刃屠龙+50%!';
    state.actionLog.push(`🔥 ${unit.name} 施放「众刃屠龙」，全队对 4 阶巨兽伤害 +50%！`);
  } else if (eff === 'prayer') {
    for (const a of allies) {
      if (a.abilities.magicImmune || a.alignment !== 'life') continue;
      const oldMax = computeUnitStats(a, state, catalog).maxHp;
      const dur = 6 + lifeDurationBonus;
      pushSpellModifier(a, { id: `spell:prayer:hp:${state.commandSeq}:${a.id}`, stat: 'maxHp', mode: 'percent', value: 0.25, sourceName: '祈符·巫女祈祷', remainingRounds: dur, spellPolarity: 'positive' });
      pushSpellModifier(a, { id: `spell:prayer:d1:${state.commandSeq}:${a.id}`, stat: 'minDamage', mode: 'percent', value: 0.25, sourceName: '祈符·巫女祈祷', remainingRounds: dur, spellPolarity: 'positive' });
      pushSpellModifier(a, { id: `spell:prayer:d2:${state.commandSeq}:${a.id}`, stat: 'maxDamage', mode: 'percent', value: 0.25, sourceName: '祈符·巫女祈祷', remainingRounds: dur, spellPolarity: 'positive' });
      const newMax = computeUnitStats(a, state, catalog).maxHp;
      a.currentHp = Math.min(newMax, a.currentHp + Math.max(0, newMax - oldMax));
      ctx.affectedUnitIds.push(a.id);
    }
    ctx.noteText = '巫女祈祷+25%!';
    state.actionLog.push(`✝ ${unit.name} 献上「巫女祈祷」，己方全体生命系部队生命与伤害 +25%！`);
  } else if (eff === 'divine_intervention') {
    for (const a of allies) {
      if (!canReceiveDivineIntervention(a)) continue;
      cleanseNegativeEffects(a, true);
      const { maxHp } = computeUnitStats(a, state, catalog);
      const healing = getDivineInterventionHealing(state, a, maxHp, catalog);
      if (healing > 0) {
        const res = reviveAndHealUnit(state, a, healing, catalog);
        if (res.revivedCount > 0) ctx.reviveMap[a.id] = res;
        ctx.healMap[a.id] = res.healedHp;
      }
      ctx.affectedUnitIds.push(a.id);
    }
    ctx.noteText = '八百万神降!';
    state.actionLog.push(`✨ ${unit.name} 发动「八百万神降」，治愈在场友军，为幸存兵队补回阵亡士兵，并净化负面状态与毒疫！`);
  } else if (eff === 'holy_shout') {
    for (const e of enemies) {
      const isUnholy = isUndeadUnit(e) || e.alignment === 'death' || e.abilities.darkNature;
      const isChaos = e.alignment === 'chaos';
      if (!isUnholy && !isChaos) continue;
      ctx.affectedUnitIds.push(e.id);
      const mult = isUnholy ? 1.0 : 0.55;
      const raw = calcPower(spell.damageBase ?? 24, 0.5) * mult;
      ctx.damageMap[e.id] = computeAndApplySpellDamage(state, unit, e, spell, raw, catalog, events, deps, 0.5);
    }
    state.actionLog.push(`✝ ${unit.name} 发出「阴阳叱咤」，退魔灵光震慑全场 ${ctx.affectedUnitIds.length} 支异变敌军！`);
  } else if (eff === 'life_drain') {
    const raw = calcPower(spell.damageBase ?? LIFE_DRAIN_BASE_DAMAGE, 0.45) * getLifeDrainMultiplier(unit.currentHp, casterStats.maxHp);
    // 汇总敌方实际生命差，计入替身承伤，扣除护盾、溢出伤害及护命恢复。
    const stacks = enemies.map((enemy) => ({ enemy, maxHp: computeUnitStats(enemy, state, catalog).maxHp }));
    const remainingHp = () => stacks.reduce((sum, { enemy, maxHp }) =>
      sum + (enemy.status === 'alive' ? (enemy.count - 1) * maxHp + enemy.currentHp : 0), 0);
    const beforeHp = remainingHp();
    for (const e of enemies) {
      if (e.status !== 'alive' || isImmuneToLivingEffects(e)) continue;
      ctx.affectedUnitIds.push(e.id);
      ctx.damageMap[e.id] = computeAndApplySpellDamage(state, unit, e, spell, raw, catalog, events, deps, 0.4);
    }
    const totalDrained = Math.max(0, beforeHp - remainingHp());
    const selfHeal = Math.round(totalDrained * 0.5);
    if (selfHeal > 0 && unit.status === 'alive' && !unit.abilities.magicImmune && (!isImmuneToLivingHeal(unit) || isUndeadUnit(unit))) {
      const recovery = reviveAndHealUnit(state, unit, selfHeal, catalog);
      ctx.healMap[unit.id] = recovery.healedHp;
      if (recovery.revivedCount > 0) ctx.reviveMap[unit.id] = recovery;
    }
    const revived = ctx.reviveMap[unit.id]?.revivedCount ?? 0;
    state.actionLog.push(`☠ ${unit.name} 施放「冥樱吸魂」，吸取 ${totalDrained} 点生机，回复 ${ctx.healMap[unit.id] ?? 0} 点生命${revived ? `，补回 ${revived} 名${unit.name}` : ''}。`);
  } else if (eff === 'unholy_song') {
    for (const e of enemies) {
      if (e.abilities.magicImmune || e.alignment !== 'life' || isTargetResistingHostileSpell(state, unit, e, catalog)) {
        continue;
      }
      for (const stat of ['minDamage', 'maxDamage', 'defense'] as const) {
        pushSpellModifier(e, { id: `spell:unholy:${stat}:${state.commandSeq}:${e.id}`, stat, mode: 'percent', value: -0.2,
          sourceName: '幽曲·反魂幽曲', remainingRounds: spell.debuffDuration!, spellPolarity: 'negative' });
      }
      ctx.affectedUnitIds.push(e.id);
    }
    ctx.noteText = '反魂幽曲!';
    state.actionLog.push(`${unit.name}奏响「反魂幽曲」，敌方生命系单位伤害、防御降低 20%，受到的治疗降低 ${UNHOLY_SONG_HEALING_REDUCTION * 100}%。`);
  } else if (eff === 'plague') {
    const tickDmg = Math.round(calcPower(spell.damageBase ?? 14, 0.4));
    for (const u of allAlive) {
      if (u.id === unit.id || u.abilities.magicImmune || isImmuneToLivingEffects(u) || isImmuneToPoisonSpell(u, spell) || u.statusEffects?.sanctuary) continue;
      if (isTargetResistingHostileSpell(state, unit, u, catalog)) continue;
      if (tickDmg >= (u.statusEffects.plaguePower ?? 0)) u.statusEffects.plagueSourceId = unit.id;
      u.statusEffects.plaguePower = Math.max(u.statusEffects.plaguePower ?? 0, tickDmg);
      touchStatusFlag(u, 'plaguePower');
      ctx.affectedUnitIds.push(u.id);
      ctx.damageMap[u.id] = computeAndApplySpellDamage(state, unit, u, spell, tickDmg, catalog, events, deps, 0);
    }
    state.actionLog.push(`☣ ${unit.name} 散布禁术「黄泉瘴疫」，全场 ${ctx.affectedUnitIds.length} 支活体部队染疫流血！`);
  } else if (eff === 'sparks') {
    const damageMap = resolveSparks(ctx, unit);
    ctx.affectedUnitIds.push(...Object.keys(damageMap));
    Object.assign(ctx.damageMap, damageMap);
    state.actionLog.push(`⚡ ${unit.name} 释放「星尘迸裂」，灼烧近身 ${ctx.affectedUnitIds.length} 支敌军！`);
  } else if (eff === 'armageddon') {
    for (const u of allAlive) {
      if (u.id === unit.id) continue;
      ctx.affectedUnitIds.push(u.id);
      const raw = calcPower(spell.damageBase ?? 52, 0.6);
      ctx.damageMap[u.id] = computeAndApplySpellDamage(state, unit, u, spell, raw, catalog, events, deps, 0.45);
    }
    state.actionLog.push(`☄ ${unit.name} 发动「星陨终末」，焚世陨星席卷施法者以外的 ${ctx.affectedUnitIds.length} 支单位！`);
  } else if (spell.massScope) {
    const pool =
      spell.massScope === 'all_allies' ? allies : spell.massScope === 'all_enemies' ? enemies : allAlive;
    const isMoraleMassSpell = Boolean(
      spell.buffModifiers?.some((m) => m.stat === 'morale') ||
        spell.debuffModifiers?.some((m) => m.stat === 'morale'),
    );
    for (const t of pool) {
      if (blocksPureDebuff(t, spell)) continue;
      if (t.abilities.magicImmune || t.statusEffects?.sanctuary) continue;
      if (isTargetResistingHostileSpell(state, unit, t, catalog)) continue;
      if (isTargetBlockedByMind(t) || isTargetBlockedByLiving(t)) continue;
      if (spell.healBase && isImmuneToLivingHeal(t)) continue;
      if (isMoraleMassSpell && isImmuneToMorale(t)) continue;
      ctx.affectedUnitIds.push(t.id);
      if (spell.healBase) {
        const tStats = computeUnitStats(t, state, catalog);
        const amt = Math.round(calcPower(spell.healBase, 0.5));
        ctx.healMap[t.id] = healFrontUnit(t, tStats.maxHp, amt, state);
        clearPoison(t.statusEffects);
        t.statusEffects.plaguePower = 0;
      }
      if (spell.buffModifiers && spell.buffDuration) {
        spell.buffModifiers.forEach((m, idx) => {
          pushSpellModifier(t, {
            ...m,
            id: `spell:${spell.id}:${state.commandSeq}:${t.id}:${idx}`,
            remainingRounds: spell.buffDuration! + lifeDurationBonus,
            spellPolarity: m.spellPolarity ?? 'positive',
          });
        });
      }
      if (spell.debuffModifiers && spell.debuffDuration) {
        spell.debuffModifiers.forEach((m, idx) => {
          pushSpellModifier(t, {
            ...m,
            id: `spell:${spell.id}:${state.commandSeq}:${t.id}:${idx}`,
            remainingRounds: spell.debuffDuration!,
            spellPolarity: m.spellPolarity ?? 'negative',
          });
        });
      }
    }
    state.actionLog.push(`✦ ${unit.name} 施放群体术式「${spell.name}」，覆盖 ${ctx.affectedUnitIds.length} 支单位！`);
  }

  return null;
}
