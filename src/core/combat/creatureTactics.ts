import { isAnchored } from '../spells/forestSpirits';
import type { BattleState, BattleUnit, CombatEvent, SpellDef, StrikeReport } from '../types';
import { getFootprintHexes, hexDistance, hexEquals, hexKey, minHexSetDistance, type HexCoord } from '../hex';
import { ARCANE_HEX_DURATION_ROUNDS, ARCANE_POISON_ROUNDS, ARCANE_SHOT_DAMAGE_MULTIPLIER, ARCANE_SHOT_EFFECTS, ARCANE_SHOT_POOL } from '../spells/arcaneHex';
import { addTimedPoison } from '../spells/poison';
import { resolveSparks } from '../spells/sparks';
import { createSpellCastPowerContext } from '../spells/summonForecast';
import { syncMidRoundMorale } from './turnQueue';
import { applyTimedWound } from './strikeEffects';
import { nextRandom } from '../rng';
import { computeUnitStats } from '../modifiers';
import { enforceUnitStatusSlotCap, markStatusEffectOrder, upsertUnitModifier } from '../statusCap';
import { computeAndApplySpellDamage, validateSpellUnitTarget } from '../spells/helpers';
import { applyGaleBleedDamage, dealDamageToUnit, applyMagicDamageToUnit, clearBindingsFromSource, grantGrazeReward, handlePostKillRewards } from './damage';
import { canPlaceFootprintAt, getOniThrowDamage, getThrowLandings, traceChainPull } from './displacement';
import { EMBER_LIFETIME_ROUNDS, recordEmber } from './emberTrail';
import type { CombatContentCatalog } from './types';

import { crossEmpMines } from './empMines';
import { mineMovementPath } from '../spells/orderTech';
import { markBoundaryCrossing } from '../spells/ferryBoundary';
import { ONI_THROW_TITLE } from '../spells/titles';

function magicDamageDeps() {
  return { applyDamageToUnit: applyMagicDamageToUnit, grantGrazeReward, handlePostKillRewards };
}

function abilityMagicDamage(state: BattleState, source: BattleUnit, target: BattleUnit, spell: SpellDef, power: number, catalog: CombatContentCatalog, events: CombatEvent[], grazeFactor = 0.7) {
  return computeAndApplySpellDamage(state, source, target, spell, power, catalog, events, magicDamageDeps(), grazeFactor);
}

/** 沿实际路线结算越界与余烬。瞬移跳过界限，但仍会接触落脚处的余烬。 */
export function moveThroughEmbers(
  state: BattleState, unit: BattleUnit, path: HexCoord[], catalog: CombatContentCatalog, events: CombatEvent[],
  options: { teleport?: boolean; forced?: boolean; spellMovement?: boolean; chainPullSourceId?: string } = {},
) {
  if (options.forced && isAnchored(unit)) return;
  if (path.length < 2) return;
  const teleport = Boolean(options.teleport || (!options.forced && (unit.abilities.teleport || unit.abilities.globalTeleport)));
  if (state.battleSpellFlags.empMines?.length) path = mineMovementPath(path, Boolean(unit.abilities.flying), teleport);
  else if (teleport) path = [path[0], path[path.length - 1]];
  if (path.length < 2 || (path.length === 2 && hexEquals(path[0], path[1]))) return;
  const hit = new Set<string>();
  let walked = [path[0]];
  let lastFree = path[0];
  let stoppedByMine = false;
  let voluntarySteps = 0;
  const leavesEmbers = !options.forced && unit.abilities.emberTrail;
  const emitMovement = () => {
    if (!options.spellMovement && walked.length > 1) {
      events.push({ type: 'UNIT_MOVED', unitId: unit.id, path: walked,
        ...(leavesEmbers && { leavesEmbers: true }),
        ...(options.forced && { forcedMovement: options.teleport ? 'teleport' as const : 'push' as const }),
        ...(options.chainPullSourceId && { chainPullSourceId: options.chainPullSourceId }),
      });
    }
  };
  const flags = state.battleSpellFlags;
  for (let step = 1; step < path.length; step++) {
    const pos = path[step];
    const previous = path[step - 1];
    const flying = !options.forced && unit.abilities.flying;
    const crossings = !teleport && (!flying || step === path.length - 1)
      ? markBoundaryCrossing(state, unit, flying ? path[0] : previous, pos) : [];
    if (!teleport && !options.forced) voluntarySteps += hexDistance(previous, pos);
    unit.pos = { ...pos };
    if (unit.abilities.kudzuBind) clearBindingsFromSource(state, unit.id);
    const binder = unit.statusEffects.boundByUnitId;
    if (binder && state.units[binder]?.abilities.kudzuBind) clearBindingsFromSource(state, binder);
    walked.push(pos);
    if (crossings.length) {
      emitMovement();
      walked = [pos];
      for (const hex of crossings) events.push({ type: 'BOUNDARY_CROSSED', unitId: unit.id, hex });
    }
    if (leavesEmbers) {
      flags.embers = recordEmber(flags.embers ?? [], {
        key: hexKey(previous), sourceId: unit.id, side: unit.side,
        power: 5 * unit.count, expiresRound: state.round + EMBER_LIFETIME_ROUNDS,
      });
    }
    if (flags.empMines?.length) {
      if (options.forced && canPlaceFootprintAt(state, pos, unit.footprint, unit.id, unit.abilities.flying)) lastFree = pos;
      const mineEvents: CombatEvent[] = [];
      stoppedByMine = crossEmpMines(state, unit, previous, pos, teleport, Boolean(unit.abilities.flying), step === path.length - 1, catalog, mineEvents);
      // 被钩起或投出的地面部队可能经过其他单位头顶，截停后必须有合法的整队落点。
      if (stoppedByMine && options.forced && !hexEquals(lastFree, pos)) {
        unit.pos = { ...lastFree };
        walked.push(lastFree);
      }
      if (mineEvents.length) {
        emitMovement();
        walked = [unit.pos];
        events.push(...mineEvents);
      }
    }
    if (unit.status !== 'alive') break;
    if (!flags.embers?.length) {
      if (stoppedByMine) break;
      continue;
    }
    const skipsIntermediateHexes = unit.abilities.flying || unit.abilities.teleport || unit.abilities.globalTeleport;
    if (skipsIntermediateHexes && step < path.length - 1 && !stoppedByMine) continue;
    const cells = new Set(getFootprintHexes(unit.pos, unit.footprint).map(hexKey));
    const previousCells = new Set(getFootprintHexes(skipsIntermediateHexes ? path[0] : previous, unit.footprint).map(hexKey));
    for (const ember of flags.embers) {
      if (ember.side === unit.side || hit.has(ember.sourceId) || !cells.has(ember.key) || previousCells.has(ember.key)) continue;
      hit.add(ember.sourceId);
      const source = state.units[ember.sourceId];
      if (!source) continue;
      emitMovement();
      walked = [pos];
      const spell = catalog.spells.chaos_fire_bolt;
      const damage = abilityMagicDamage(state, source, unit, spell, ember.power, catalog, events);
      const { q, r } = state.tiles[ember.key];
      events.push({ type: 'SPELL_CAST', phase: 'impact', casterId: source.id, spellId: 'cinder_embers', spellName: '炉灰余烬', targetHex: { q, r },
        vfxKey: spell.vfxKey, affectedUnitIds: [unit.id], damageMap: { [unit.id]: damage } });
      state.actionLog.push(`${unit.name}踏入余烬，受到 ${damage.damage} 点火伤。`);
      if (unit.status !== 'alive') break;
    }
    if (unit.status !== 'alive' || stoppedByMine) break;
  }
  emitMovement();
  clearBindingsFromSource(state, unit.id);
  const bleed = unit.statusEffects.galeBleed;
  if (bleed && voluntarySteps && unit.status === 'alive') {
    applyGaleBleedDamage(state, unit, Math.round(bleed.power * voluntarySteps * 0.45), catalog, events);
  }
  return stoppedByMine || unit.status !== 'alive';
}

export function applyArcaneShot(state: BattleState, attacker: BattleUnit, target: BattleUnit, strike: StrikeReport, catalog: CombatContentCatalog, events: CombatEvent[], firingCount = attacker.count) {
  const hits = strike.secondaryHits ??= [];
  if (target.status === 'alive') {
    const damage = abilityMagicDamage(state, attacker, target, catalog.spells.chaos_magic_arrow, strike.damage * 0.25, catalog, events);
    hits.push({ targetId: target.id, kind: 'arcane_shot', damage: damage.damage, kills: damage.kills });
  }
  const effect = ARCANE_SHOT_POOL[Math.floor(nextRandom(state.rng) * ARCANE_SHOT_POOL.length)];
  const spell = catalog.spells[ARCANE_SHOT_EFFECTS[effect].spellId];
  if (effect !== 'sparks') {
    // 咒弹本身会造成伤害，附带减益仍须遵守目标固有的心智与生物类型免疫。
    const valid = validateSpellUnitTarget(spell, attacker, target, state, catalog, false, true);
    if (!valid.ok) {
      state.actionLog.push(`${attacker.name}的咒弹抽中「${spell.name}」，${valid.reason}。`);
      return;
    }
  }
  // 同时交锋时，施法威力按发射瞬间的兵力计算。
  const firingUnit = firingCount === attacker.count ? attacker : { ...attacker, count: firingCount };
  const se = target.statusEffects;
  const previousMorale = effect === 'sorrow' ? computeUnitStats(target, state, catalog).morale : undefined;
  let duration = ARCANE_HEX_DURATION_ROUNDS;
  switch (effect) {
    case 'sparks': {
      const { calcPower } = createSpellCastPowerContext(state, firingUnit, spell, catalog, false);
      const damageMap = resolveSparks({ state, unit: attacker, spell, catalog, events, deps: magicDamageDeps(), calcPower }, target, ARCANE_SHOT_DAMAGE_MULTIPLIER);
      for (const [targetId, damage] of Object.entries(damageMap)) hits.push({ targetId, kind: 'sparks', ...damage });
      state.actionLog.push(`${attacker.name}的咒弹在${target.name}处触发「${spell.name}」，波及 ${Object.keys(damageMap).length} 支敌军。`);
      return;
    }
    case 'poison': {
      const { calcPower } = createSpellCastPowerContext(state, firingUnit, spell, catalog, false);
      const power = Math.max(1, Math.round(calcPower(spell.damageBase ?? 15, 0.4) * ARCANE_SHOT_DAMAGE_MULTIPLIER));
      duration = ARCANE_POISON_ROUNDS;
      addTimedPoison(se, power, attacker.id, duration);
      markStatusEffectOrder(target, state, 'poisonPower');
      const damage = abilityMagicDamage(state, attacker, target, spell, power, catalog, events, 0);
      hits.push({ targetId: target.id, kind: 'poison', ...damage });
      break;
    }
    case 'confusion':
      duration = 1;
      se.confusionRounds = Math.max(duration, se.confusionRounds ?? 0);
      markStatusEffectOrder(target, state, 'confusionRounds');
      break;
    case 'ray':
    case 'fatigue':
    case 'sorrow':
      if (effect === 'fatigue') duration = spell.debuffDuration!;
      for (const mod of spell.debuffModifiers!) {
        upsertUnitModifier(target, state, { ...mod, id: `spell:${spell.id}:${state.commandSeq}:${mod.stat}`,
          spellId: spell.id, remainingRounds: duration });
      }
      break;
    default:
      if (effect === 'curse') se.bless = false;
      se.arcaneHex = effect;
      se.arcaneHexExpiresRound = state.round + duration;
      markStatusEffectOrder(target, state, 'arcaneHex');
  }
  enforceUnitStatusSlotCap(target, undefined, state);
  if (previousMorale !== undefined && computeUnitStats(target, state, catalog).morale !== previousMorale) {
    syncMidRoundMorale(state, [target.id], catalog, events);
  }
  state.actionLog.push(`${target.name}受到「${spell.name}」，持续 ${duration} 回合。`);
}

export function pullWithChain(state: BattleState, attacker: BattleUnit, target: BattleUnit, catalog: CombatContentCatalog, events: CombatEvent[]) {
  const { path, toRear } = traceChainPull(state, attacker, target);
  if (toRear && target.side !== attacker.side) applyTimedWound(state, target, 1);
  if (path.length < 2) return;
  moveThroughEmbers(state, target, path, catalog, events, { forced: true, chainPullSourceId: attacker.id });
  if (target.status !== 'alive') return;
  if (!toRear) {
    state.actionLog.push(`${attacker.name}用长链将${target.name}拉近 ${hexDistance(path[0], target.pos)} 格。`);
    return;
  }
  target.statusEffects.hookSlow = true;
  markStatusEffectOrder(target, state, 'hookSlow');
  enforceUnitStatusSlotCap(target, undefined, state);
  state.actionLog.push(`${attacker.name}将${target.name}拉到身后，目标移动力减半。`);
}

export function resolveOniThrow(state: BattleState, carrier: BattleUnit, to: HexCoord | undefined, catalog: CombatContentCatalog, events: CombatEvent[]): boolean {
  const pending = state.pendingOniThrow;
  if (!pending || pending.attackerId !== carrier.id) return false;
  const target = state.units[pending.targetId];
  if (to && (!target || target.status !== 'alive' || !getThrowLandings(state, carrier, target).some(h => hexEquals(h, to)))) return false;
  delete state.pendingOniThrow;
  if (!to) return true;
  applyTimedWound(state, target, 1);
  const originHex = { ...target.pos };
  const consequences: CombatEvent[] = [];
  moveThroughEmbers(state, target, [originHex, to], catalog, consequences, { forced: true, spellMovement: true });
  const landing = target.pos;
  const damage = getOniThrowDamage(pending.damage);
  const damageMap: Record<string, { damage: number; kills: number; grazed: boolean }> = {};
  for (const victim of Object.values(state.units)) {
    if (victim.id === carrier.id || victim.status !== 'alive' || victim.statusEffects.sanctuary ||
        minHexSetDistance([landing], getFootprintHexes(victim.pos, victim.footprint)) > 1) continue;
    const hit = dealDamageToUnit(state, victim, damage, catalog, consequences, true, 'physical', carrier);
    if (victim.side !== carrier.side) handlePostKillRewards(state, carrier, victim, hit.kills);
    damageMap[victim.id] = { ...hit, grazed: false };
  }
  events.push({ type: 'SPELL_CAST', casterId: carrier.id, spellId: 'oni_throw', spellName: ONI_THROW_TITLE, originHex, targetHex: landing,
    displacedUnits: [{ unitId: target.id, to: landing }], vfxKey: 'oni_throw', affectedUnitIds: Object.keys(damageMap), damageMap }, ...consequences);
  state.actionLog.push(`${carrier.name}发动${ONI_THROW_TITLE}，投出${target.name}，落点周围受到 ${damage} 点冲击伤害。`);
  return true;
}
