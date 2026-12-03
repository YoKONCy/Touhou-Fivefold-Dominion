import { clearBindingsFromSource } from '../combat/damage';
import { SACRIFICE_HEALING_MULTIPLIER } from './deathMagic';
import { blocksLinkedBuff, BUFF_SEAL_REASON } from './buffSeal';
import { isAnchored, recordSpiritLoss } from './forestSpirits';
/**
 * 两步点选术式（隙间瞬移 / 替身雏偶 / 彼岸献祭）与区域范围术式（hex_aoe）执行器
 */

import { isImmuneToLivingHeal, isUndeadUnit } from '../creatureTypes';
import { getHexRange, hexDistance, hexKey } from '../hex';
import { nextRandom } from '../rng';
import { computeUnitStats } from '../modifiers';
import type { SpellBranchOutcome, SpellCastContext } from './context';
import { FERRY_BOUNDARY_ROUNDS, validateBoundary } from './ferryBoundary';
import { formatSpellCardTitle } from './titles';
import { getQuicksandLimit, validateQuicksandPath } from './quicksand';
import { applyRearSplash, findRearSplash } from './battlefieldSpells';
import { previewWindmill } from './windmill';
import { getPlatformLiftTiles, raisePlatform } from './raisePlatform';
import { DEFLECTOR_WALL_LENGTH, inBeaconRange, minePlacementError, minePower, distanceToUnit } from './orderTech';
import { moveThroughEmbers } from '../combat/creatureTactics';
import { untieBells } from './bellBond';
import {
  canPlaceFootprintAt,
  computeAndApplySpellDamage,
  getSoulReapingRevivalRejection,
  isTargetResistingHostileSpell,
  reviveAndHealUnit,
} from './helpers';

/** 两步点选：隙间瞬移（unit_to_hex） */
export function executeTeleportSpell(ctx: SpellCastContext): SpellBranchOutcome {
  const { state, unit, spell, command, deps, effectiveRange } = ctx;
  const tUnit = command.targetUnitId ? state.units[command.targetUnitId] : undefined;
  const dest = command.secondTargetHex ?? command.targetHex;
  if (!tUnit || tUnit.status !== 'alive' || tUnit.side !== unit.side) {
    return { ok: false, error: '请先选择一名己方存活单位作为传送目标', events: [] };
  }
  if (isAnchored(tUnit)) return { ok: false, error: '不动如山免疫强制位移', events: [] };
  if (tUnit.abilities.magicImmune) {
    return { ok: false, error: '全魔法免疫目标无法被传送术指定', events: [] };
  }
  if (effectiveRange > 0 && deps.getUnitMinDistance(unit, tUnit) > effectiveRange) {
    return { ok: false, error: '传送目标超出施法距离', events: [] };
  }
  if (!dest || !canPlaceFootprintAt(state, dest, tUnit.footprint, tUnit.id, Boolean(tUnit.abilities.flying))) {
    return { ok: false, error: '目标落点不可通行或已被占据', events: [] };
  }
  moveThroughEmbers(state, tUnit, [tUnit.pos, dest], ctx.catalog, ctx.events, { forced: true, teleport: true, spellMovement: true });
  ctx.targetHex = dest;
  ctx.affectedUnitIds.push(tUnit.id);
  ctx.displacedUnits.push({ unitId: tUnit.id, to: { ...dest } });
  ctx.noteText = '隙间瞬移!';
  state.actionLog.push(`✦ ${unit.name} 施放「${spell.name}」，撕开隙间将 ${tUnit.name} 瞬移至指定坐标！`);
  return null;
}

/** 两步点选：替身雏偶（Martyr）与彼岸献祭（Sacrifice） */
export function executeAllyToAllySpell(ctx: SpellCastContext): SpellBranchOutcome {
  const { state, unit, eff, command, catalog, events, deps, effectiveRange, schoolMult, touchStatusFlag } = ctx;
  const first = command.targetUnitId ? state.units[command.targetUnitId] : undefined;
  const second = command.secondTargetUnitId ? state.units[command.secondTargetUnitId] : undefined;
  if (!first || first.status !== 'alive' || first.side !== unit.side) {
    return { ok: false, error: '请先选择第一位己方友军单位', events: [] };
  }
  if (!second || second.status !== 'alive' || second.side !== unit.side || second.id === first.id) {
    return { ok: false, error: '请选择另一位不同的己方友军单位', events: [] };
  }
  if (first.abilities.magicImmune || second.abilities.magicImmune) {
    return { ok: false, error: '全魔法免疫单位不受该法术影响', events: [] };
  }
  if (blocksLinkedBuff(ctx.spell.specialEffect, first, true) || blocksLinkedBuff(ctx.spell.specialEffect, second, false)) {
    return { ok: false, error: BUFF_SEAL_REASON, events: [] };
  }
  if (
    effectiveRange > 0 &&
    (deps.getUnitMinDistance(unit, first) > effectiveRange ||
      deps.getUnitMinDistance(unit, second) > effectiveRange)
  ) {
    return { ok: false, error: '目标友军超出施法距离', events: [] };
  }
  ctx.targetHex = second.pos;
  ctx.affectedUnitIds.push(first.id, second.id);
  if (eff === 'bell_bond') {
    if ([first, second].some((u) => isImmuneToLivingHeal(u) || u.statusEffects.sanctuary)) {
      return { ok: false, error: '缘结双铃需要两名可受治疗且未受圣域庇护的友军', events: [] };
    }
    const healing = Math.max(1, Math.round(ctx.calcPower(ctx.spell.healBase!, 0.6)));
    const lastRound = Math.max(first.statusEffects.bellBond?.lastRound ?? 0, second.statusEffects.bellBond?.lastRound ?? 0);
    untieBells(first, state);
    untieBells(second, state);
    for (const [bearer, partner] of [[first, second], [second, first]]) {
      bearer.statusEffects.bellBond = { partnerId: partner.id, rounds: ctx.spell.buffDuration!, healing, lastRound };
      touchStatusFlag(bearer, 'bellBond');
    }
    ctx.noteText = '双铃结缘';
    state.actionLog.push(`${first.name}与${second.name}系上「缘结双铃」，每轮首次擦弹各恢复 ${healing} 生命。`);
    return null;
  }
  if (eff === 'martyr') {
    second.statusEffects.martyrProtectedByUnitId = first.id;
    touchStatusFlag(second, 'martyrProtectedByUnitId');
    ctx.noteText = `${first.name} 替身承伤!`;
    state.actionLog.push(`✝ ${unit.name} 施放「替身雏偶」：${second.name} 所受的一切伤害将由 ${first.name} 代为承受！`);
    return null;
  }

  if (first.kind === 'hero') {
    return { ok: false, error: '不可献祭英雄单位，请选择普通友军兵种', events: [] };
  }
  if (isImmuneToLivingHeal(second) && !isUndeadUnit(second)) {
    return { ok: false, error: '机械/元素/幻象单位无法接受彼岸献祭复生', events: [] };
  }
  const rejection = getSoulReapingRevivalRejection(second, state, catalog);
  if (rejection) return { ok: false, error: rejection.reason, events: [] };
  const fStats = computeUnitStats(first, state, catalog);
  const sacrificedHp = (first.count - 1) * fStats.maxHp + first.currentHp;
  untieBells(first, state);
  delete first.pendingStarfall;
  delete first.statusEffects.yesterdayAnchor;
  delete first.statusEffects.farewell;
  first.count = 0;
  first.currentHp = 0;
  first.status = 'dead';
  recordSpiritLoss(state, first);
  clearBindingsFromSource(state, first.id);
  events.push({ type: 'UNIT_DIED', unitId: first.id });
  const res = reviveAndHealUnit(state, second, sacrificedHp * SACRIFICE_HEALING_MULTIPLIER * schoolMult, catalog, false);
  ctx.reviveMap[second.id] = res;
  if (res.healedHp > 0) ctx.healMap[second.id] = res.healedHp;
  ctx.noteText = `彼岸献祭 +${res.revivedCount}!`;
  state.actionLog.push(`☠ ${unit.name} 施放「彼岸献祭」，献祭 ${first.name}（${sacrificedHp} HP），令 ${second.name} 复生 ${res.revivedCount} 兵！`);
  return null;
}

/** 区域范围术式（Fireball / Inferno / Fire Ring / Cloud of Confusion / Quicksand） */
export function executeHexAoeSpell(ctx: SpellCastContext): SpellBranchOutcome {
  const {
    state,
    unit,
    spell,
    eff,
    command,
    catalog,
    events,
    deps,
    effectiveRange,
    mindDurationBonus,
    calcPower,
    touchStatusFlag,
    isTargetBlockedByLiving,
    isTargetBlockedByMind,
  } = ctx;
  if (eff === 'deflector_wall') {
    const path = command.targetPath ?? [];
    const error = path.length !== DEFLECTOR_WALL_LENGTH ? `力场必须连续绘制 ${DEFLECTOR_WALL_LENGTH} 格` : validateBoundary(state, unit, path, effectiveRange);
    if (error) return { ok: false, error, events: [] };
    (state.battleSpellFlags.deflectorWalls ??= []).push({ side: unit.side, keys: path.map(hexKey), expiresRound: state.round + 4 });
    ctx.targetHex = path[0];
    ctx.noteText = '力场展开';
    return null;
  }
  if (eff === 'ferry_boundary') {
    const path = command.targetPath ?? [];
    const error = validateBoundary(state, unit, path, effectiveRange);
    if (error) return { ok: false, error, events: [] };
    (state.battleSpellFlags.ferryBoundaries ??= []).push({ casterId: unit.id, keys: path.map(hexKey), expiresRound: state.round + FERRY_BOUNDARY_ROUNDS });
    ctx.targetHex = path[0];
    ctx.noteText = '界限已成';
    state.actionLog.push(`${unit.name}施放${formatSpellCardTitle(spell)}，划下持续两轮的界限。`);
    return null;
  }
  if (eff === 'quicksand') {
    const path = command.targetPath ?? (command.targetHex ? [command.targetHex] : []);
    const error = validateQuicksandPath(state, unit, path, effectiveRange, getQuicksandLimit(state, unit, catalog));
    if (error) return { ok: false, error, events: [] };
    const mud = new Set(state.battleSpellFlags.quicksandHexKeys);
    for (const pos of path) mud.add(hexKey(pos));
    state.battleSpellFlags.quicksandHexKeys = [...mud];
    ctx.targetHex = path[0];
    ctx.noteText = `泥沼路径（${path.length}格）`;
    state.actionLog.push(`${unit.name}施放「泥沼陷地」，沿连续 ${path.length} 格布下流沙。`);
    return null;
  }
  const center = command.targetHex;
  if (!center || !state.tiles[hexKey(center)]) {
    return { ok: false, error: '请选择有效目标区域', events: [] };
  }
  const distance = eff === 'raise_platform' || spell.targetType === 'hex_trap' ? distanceToUnit(unit, [center]) : hexDistance(unit.pos, center);
  if (effectiveRange > 0 && distance > effectiveRange) {
    return { ok: false, error: '目标区域超出射程', events: [] };
  }
  if (!spell.ignoreLos && !deps.checkSpellLineOfSight(state, unit, [center]).canCast) {
    return { ok: false, error: '视线被高耸障碍或单位阻挡，无法施法', events: [] };
  }
  ctx.targetHex = center;

  if (eff === 'raise_platform') {
    const tiles = getPlatformLiftTiles(state, center, spell.aoeRadius ?? 1);
    if (!tiles.length) return { ok: false, error: '此处没有可升起的地格', events: [] };
    raisePlatform(state, tiles);
    ctx.noteText = '高台升起';
    return null;
  }
  if (eff === 'emp_mine') {
    const error = minePlacementError(state, unit.side, center);
    if (error) return { ok: false, error, events: [] };
    const revealedToEnemy = Object.values(state.units).some(u => u.side !== unit.side && u.status === 'alive' && distanceToUnit(u, [center]) <= 2);
    (state.battleSpellFlags.empMines ??= []).push({ casterId: unit.id, side: unit.side, center: { ...center },
      power: minePower(unit.count, ctx.casterStats.spellPower), revealedToEnemy });
    if (revealedToEnemy) state.actionLog.push('敌军发现了刚布设的磁暴绊雷。');
    ctx.noteText = '绊雷已布设';
    return null;
  }
  if (eff === 'orbital_laser' && !inBeaconRange(state, unit.side, center)) return { ok: false, error: '落点需要友军机械在两格内提供信标', events: [] };
  const radius = spell.aoeRadius ?? 1;
  if (eff === 'hell_windmill') {
    if (command.rotation !== 'clockwise' && command.rotation !== 'counterclockwise') {
      return { ok: false, error: '请选择地狱风车的转向', events: [] };
    }
    const moves = previewWindmill(state, center, command.rotation, radius);
    if (!moves.length) return { ok: false, error: '这个方向没有可移动的单位', events: [] };
    const movements = moves.map(move => ({ ...move, from: move.unit.pos }));
    for (const move of movements) move.unit.pos = { ...move.to };
    for (const { unit: moved, from, to } of movements) {
      moveThroughEmbers(state, moved, [from, to], catalog, events, { forced: true, spellMovement: true });
      ctx.affectedUnitIds.push(moved.id);
      ctx.displacedUnits.push({ unitId: moved.id, to: { ...to } });
    }
    const direction = command.rotation === 'clockwise' ? '顺时针' : '逆时针';
    ctx.noteText = direction + '转动';
    state.actionLog.push(`${unit.name}施放「地狱风车」，${moves.length} 支部队沿各自的环${direction}转动。`);
    return null;
  }
  if (eff === 'starfall') {
    unit.pendingStarfall = { center: { q: center.q, r: center.r }, radius, power: calcPower(spell.damageBase!, spell.damageSpellPowerFactor!) };
    ctx.noteText = '天罚标记';
    state.actionLog.push(`${unit.name}标记了「灭世天罚」的落点（${center.q}, ${center.r}），下次行动开始时落星。`);
    return null;
  }
  const areaHexes = getHexRange(center, radius).filter((h) =>
    eff === 'fire_ring' ? hexDistance(center, h) === 1 : true,
  );
  const areaKeys = new Set(areaHexes.map(hexKey));
  const splash = findRearSplash(state, unit, spell, center, catalog);
  const rawPower = calcPower(spell.damageBase ?? 26, spell.damageSpellPowerFactor ?? (spell.level >= 4 ? 0.6 : 0.5));

  for (const candidate of Object.values(state.units)) {
    if (candidate.status !== 'alive' || candidate.side === unit.side) continue;
    const hitAny = deps.getUnitOccupiedHexes(candidate).some((h) => areaKeys.has(hexKey(h)));
    if (!hitAny) continue;
    ctx.affectedUnitIds.push(candidate.id);
    if (
      candidate.abilities.magicImmune ||
      candidate.statusEffects?.sanctuary ||
      isTargetResistingHostileSpell(state, unit, candidate, catalog)
    ) {
      ctx.damageMap[candidate.id] = { damage: 0, kills: 0, grazed: false };
      state.actionLog.push(`${candidate.name} 免疫并抵挡了「${spell.name}」！`);
      continue;
    }
    if (eff === 'cloud_of_confusion') {
      if (!candidate.abilities.debuffWard && !isTargetBlockedByLiving(candidate) && !isTargetBlockedByMind(candidate)) {
        candidate.statusEffects.confusionRounds = Math.max(
          candidate.statusEffects.confusionRounds ?? 0,
          1 + mindDurationBonus,
        );
        touchStatusFlag(candidate, 'confusionRounds');
      }
      continue;
    }
    ctx.damageMap[candidate.id] = computeAndApplySpellDamage(
      state,
      unit,
      candidate,
      spell,
      rawPower,
      catalog,
      events,
      deps,
      0.8,
    );
    if (spell.freezeChance && candidate.status === 'alive' && ctx.damageMap[candidate.id].damage > 0 &&
        nextRandom(state.rng) < spell.freezeChance) {
      candidate.statusEffects.frozenRounds = Math.max(candidate.statusEffects.frozenRounds ?? 0, spell.debuffDuration ?? 1);
      touchStatusFlag(candidate, 'frozenRounds');
      state.actionLog.push(`❄ ${candidate.name} 被「${spell.name}」冰冻！`);
    }
  }
  applyRearSplash(ctx, splash, rawPower, 0.8);
  state.actionLog.push(
    eff === 'cloud_of_confusion'
      ? `☁ ${unit.name} 释放「浓雾迷心」，令范围内 ${ctx.affectedUnitIds.length} 支敌军神志迷乱！`
      : `${spell.isColdSpell ? '❄' : '🔥'} ${unit.name} 轰出范围术式「${spell.name}」，波及 ${ctx.affectedUnitIds.length} 支敌军！`,
  );
  return null;
}
