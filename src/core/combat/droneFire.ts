import { getFootprintHexes } from '../hex';
import { distanceToUnit, FIRE_CONTROL_LINK_PERCENT } from '../spells/orderTech';
import { isConcealed, revealOnAttack } from '../spells/stealth';
import type { BattleState, BattleUnit, CombatEvent, StrikeReport } from '../types';
import { getAttackStatusRestriction, isRangedSealed } from './actionRestrictions';
import { dealDamageToUnit, grantGrazeReward, handlePostKillRewards } from './damage';
import { applyPhysicalStrike, rollStrikeDamage } from './strikeEffects';
import type { CombatContentCatalog } from './types';

export function splashMissile(state: BattleState, attacker: BattleUnit, primary: BattleUnit, strike: StrikeReport, catalog: CombatContentCatalog, events: CombatEvent[]) {
  const cells = getFootprintHexes(primary.pos, primary.footprint);
  for (const target of Object.values(state.units)) {
    if (target.status !== 'alive' || target.side === attacker.side || target.id === primary.id || target.statusEffects.sanctuary || distanceToUnit(target, cells) > 1) continue;
    const hit = dealDamageToUnit(state, target, Math.max(1, Math.round(strike.damage * 0.5)), catalog, events, true, 'rangedPhysical', attacker, attacker.count, true);
    (strike.secondaryHits ??= []).push({ targetId: target.id, kind: 'missile', ...hit });
    handlePostKillRewards(state, attacker, target, hit.kills);
  }
}

export function fireLinkedDrones(state: BattleState, ally: BattleUnit, target: BattleUnit, catalog: CombatContentCatalog, events: CombatEvent[]) {
  const cells = getFootprintHexes(target.pos, target.footprint);
  for (const drone of Object.values(state.units)) {
    if (target.status !== 'alive') break;
    if (drone.id === ally.id || drone.side !== ally.side || drone.status !== 'alive' || !drone.abilities.fireControlLink ||
        isRangedSealed(drone) || distanceToUnit(drone, cells) > 7 || getAttackStatusRestriction(state, drone, target, catalog)) continue;
    const se = drone.statusEffects;
    if (se.stunnedRounds || se.terrifiedRounds || se.frozenRounds || se.blindRounds || se.confusionRounds) continue;
    const used = drone.droneLinkShots?.round === state.round ? drone.droneLinkShots.used : 0;
    if (used >= 2) continue;
    drone.droneLinkShots = { round: state.round, used: used + 1 };
    revealOnAttack(drone, isConcealed(state, drone), events);
    const hit = rollStrikeDamage(state, drone, target, true, false, 1, 'clear', 1, catalog, 0, FIRE_CONTROL_LINK_PERCENT / 100);
    if (!hit.blocked) {
      hit.kills = applyPhysicalStrike(state, drone, target, hit, catalog, events);
      if (hit.grazed) grantGrazeReward(state, target, hit.grazeManaGain, catalog, drone, events);
      handlePostKillRewards(state, drone, target, hit.kills);
    }
    events.push({ type: 'SPELL_CAST', phase: 'impact', casterId: drone.id, spellId: 'fire_control_link', spellName: '火控连携',
      targetHex: target.pos, vfxKey: 'fire_control_link', affectedUnitIds: [target.id], damageMap: { [target.id]: { damage: hit.damage, kills: hit.kills, grazed: hit.grazed } } });
    state.actionLog.push(drone.name + '火控追射' + target.name + '，造成 ' + hit.damage + ' 点伤害。');
  }
}
