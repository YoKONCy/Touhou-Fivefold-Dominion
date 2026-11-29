import type { BattleState, BattleUnit, CombatEvent, SpellDef, StrikeReport } from '../types';
import { getFootprintHexes, hexEquals, hexKey, minHexSetDistance, type HexCoord } from '../hex';
import { ARCANE_HEXES, ARCANE_HEX_DURATION_ROUNDS, type ArcaneHex } from '../spells/arcaneHex';
import { nextRandom } from '../rng';
import { enforceUnitStatusSlotCap, markStatusEffectOrder } from '../statusCap';
import { computeAndApplySpellDamage, validateSpellUnitTarget } from '../spells/helpers';
import { dealDamageToUnit, applyMagicDamageToUnit, clearBindingsFromSource, grantGrazeReward, handlePostKillRewards } from './damage';
import { getThrowLandings, hookLanding } from './displacement';
import { EMBER_LIFETIME_ROUNDS, recordEmber } from './emberTrail';
import type { CombatContentCatalog } from './types';

function abilityMagicDamage(state: BattleState, source: BattleUnit, target: BattleUnit, spell: SpellDef, power: number, catalog: CombatContentCatalog, events: CombatEvent[]) {
  return computeAndApplySpellDamage(state, source, target, spell, power, catalog, events,
    { applyDamageToUnit: applyMagicDamageToUnit, grantGrazeReward, handlePostKillRewards });
}

/** 沿实际路线逐格结算。每队火鼠对同一次移动仅灼伤一次，瞬移只检查落脚格。 */
export function moveThroughEmbers(
  state: BattleState, unit: BattleUnit, path: HexCoord[], catalog: CombatContentCatalog, events: CombatEvent[],
  options: { forced?: boolean; spellMovement?: boolean; chainPullSourceId?: string } = {},
) {
  if (path.length < 2 || (path.length === 2 && hexEquals(path[0], path[1]))) return;
  const hit = new Set<string>();
  let walked = [path[0]];
  const leavesEmbers = !options.forced && unit.abilities.emberTrail;
  const emitMovement = () => {
    if (!options.spellMovement && walked.length > 1) {
      events.push({ type: 'UNIT_MOVED', unitId: unit.id, path: walked, leavesEmbers, chainPullSourceId: options.chainPullSourceId });
    }
  };
  const flags = state.battleSpellFlags;
  for (let step = 1; step < path.length; step++) {
    const pos = path[step];
    const previous = path[step - 1];
    unit.pos = { ...pos };
    walked.push(pos);
    if (leavesEmbers) {
      flags.embers = recordEmber(flags.embers ?? [], {
        key: hexKey(previous), sourceId: unit.id, side: unit.side,
        power: 5 * unit.count, expiresRound: state.round + EMBER_LIFETIME_ROUNDS,
      });
    }
    if (!flags.embers?.length) continue;
    const skipsIntermediateHexes = unit.abilities.flying || unit.abilities.teleport || unit.abilities.globalTeleport;
    if (skipsIntermediateHexes && step < path.length - 1) continue;
    const cells = new Set(getFootprintHexes(pos, unit.footprint).map(hexKey));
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
    if (unit.status !== 'alive') break;
  }
  emitMovement();
  clearBindingsFromSource(state, unit.id);
}

export function applyArcaneShot(state: BattleState, attacker: BattleUnit, target: BattleUnit, strike: StrikeReport, catalog: CombatContentCatalog, events: CombatEvent[]) {
  const damage = abilityMagicDamage(state, attacker, target, catalog.spells.chaos_magic_arrow, strike.damage * 0.25, catalog, events);
  (strike.secondaryHits ??= []).push({ targetId: target.id, kind: 'arcane_shot', damage: damage.damage, kills: damage.kills });
  if (target.status !== 'alive') return;
  const choices = (Object.keys(ARCANE_HEXES) as ArcaneHex[])
    .filter(effect => validateSpellUnitTarget(catalog.spells[ARCANE_HEXES[effect].spellId], attacker, target, state, catalog).ok);
  if (!choices.length) return;
  const effect = choices[Math.floor(nextRandom(state.rng) * choices.length)];
  if (effect === 'curse') target.statusEffects.bless = false;
  target.statusEffects.arcaneHex = effect;
  target.statusEffects.arcaneHexExpiresRound = state.round + ARCANE_HEX_DURATION_ROUNDS;
  markStatusEffectOrder(target, state, 'arcaneHex');
  enforceUnitStatusSlotCap(target, undefined, state);
  state.actionLog.push(`${target.name}受到「${ARCANE_HEXES[effect].name}」，持续 ${ARCANE_HEX_DURATION_ROUNDS} 轮。`);
}

export function pullWithChain(state: BattleState, attacker: BattleUnit, target: BattleUnit, catalog: CombatContentCatalog, events: CombatEvent[]) {
  const pos = hookLanding(state, attacker, target);
  if (!pos) return;
  moveThroughEmbers(state, target, [target.pos, pos], catalog, events, { forced: true, chainPullSourceId: attacker.id });
  if (target.status !== 'alive') return;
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
  moveThroughEmbers(state, target, [target.pos, to], catalog, events, { forced: true });
  const damage = Math.max(1, Math.round(pending.damage * 0.3));
  const damageMap: Record<string, { damage: number; kills: number; grazed: boolean }> = {};
  for (const victim of Object.values(state.units)) {
    if (victim.id === carrier.id || victim.status !== 'alive' || victim.statusEffects.sanctuary ||
        minHexSetDistance([to], getFootprintHexes(victim.pos, victim.footprint)) > 1) continue;
    const hit = dealDamageToUnit(state, victim, damage, catalog, events, true, 'physical', carrier);
    if (victim.side !== carrier.side) handlePostKillRewards(state, carrier, victim, hit.kills);
    damageMap[victim.id] = { ...hit, grazed: false };
  }
  events.push({ type: 'SPELL_CAST', casterId: carrier.id, spellId: 'oni_throw', spellName: '鬼王摔投', targetHex: to,
    vfxKey: 'star_burst', affectedUnitIds: Object.keys(damageMap), damageMap });
  state.actionLog.push(`${carrier.name}投出${target.name}，落点周围受到 ${damage} 点冲击伤害。`);
  return true;
}
