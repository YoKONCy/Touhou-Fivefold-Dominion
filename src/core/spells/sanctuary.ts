import { findClosestHexPair, getFootprintHexes, HEX_DIRECTIONS, hexDistance, hexEquals, hexKey, hexLine, minHexSetDistance, type HexCoord } from '../hex';
import { isLivingUnit, isUndeadUnit } from '../creatureTypes';
import type { BattleState, BattleUnit } from '../types';
import type { SpellPolarityKind } from './polarity';

export const OMAMORI_INTERCEPT_RADIUS = 2;
export const SANCTUARY_ROUNDS = 3;

export function castBreaksSanctuary(polarity: SpellPolarityKind): boolean {
  return polarity === 'damage' || polarity === 'utility';
}

export function clearSanctuary(unit: BattleUnit): void {
  unit.statusEffects.sanctuary = false;
  delete unit.statusEffects.sanctuaryRounds;
}

const step = (cell: HexCoord, dir: HexCoord) => ({ q: cell.q + dir.q, r: cell.r + dir.r });

export function hundredRendHexes(state: BattleState, origin: HexCoord, aim: HexCoord) {
  const facing = HEX_DIRECTIONS.findIndex(dir => hexEquals(step(origin, dir), aim));
  if (facing < 0 || !state.tiles[hexKey(aim)]) return [];
  const first = [-1, 0, 1].map(offset => step(origin, HEX_DIRECTIONS[(facing + offset + 6) % 6]));
  return [...first, ...first.map(cell => step(cell, HEX_DIRECTIONS[facing]))].filter(cell => state.tiles[hexKey(cell)]);
}

export function cannonAimHexes(state: BattleState, cannon: BattleUnit, enemy?: BattleUnit): HexCoord[] {
  if (!enemy || enemy.side === cannon.side || enemy.status !== 'alive' || enemy.statusEffects.sanctuary) return [];
  const body = getFootprintHexes(cannon.pos, cannon.footprint);
  const target = getFootprintHexes(enemy.pos, enemy.footprint);
  const { fromHex, toHex } = findClosestHexPair(target, body);
  if (inCannonBlindZone(cannon, hexDistance(fromHex, toHex))) return [];
  const toward = hexLine(fromHex, toHex)[1];
  if (!toward) return [];
  const front = HEX_DIRECTIONS.findIndex(dir => hexEquals(step(fromHex, dir), toward));
  return [-1, 0, 1].map(offset => {
    const dir = HEX_DIRECTIONS[(front + offset + 6) % 6];
    let cell = step(fromHex, dir);
    while (target.some(h => hexEquals(h, cell))) cell = step(cell, dir);
    return cell;
  }).filter(h => state.tiles[hexKey(h)] && !inCannonBlindZone(cannon, minHexSetDistance(body, [h])));
}

export function inCannonBlindZone(unit: BattleUnit, distance: number): boolean {
  const radius = unit.abilities.cannonMinRange;
  return radius !== undefined && distance <= radius;
}

export function cannonBlastScale(attacker: BattleUnit, target: BattleUnit, center: HexCoord) {
  return attacker.abilities.cannonMinRange && minHexSetDistance(getFootprintHexes(target.pos, target.footprint), [center]) === 2 ? 0.6 : 1;
}

export function cannonMagicBonus(attacker: BattleUnit, target: BattleUnit, damage: number, resistance: number) {
  if (!attacker.abilities.exorcismBonusMagic || target.abilities.magicImmune ||
      !(isUndeadUnit(target) || target.alignment === 'death' || target.abilities.darkNature)) return 0;
  return Math.max(0, Math.round(damage * 0.15 * (1 - resistance)));
}

export function sanctuaryActionBlocked(unit: BattleUnit) {
  const se = unit.statusEffects;
  return Boolean(se.stunnedRounds || se.terrifiedRounds || se.frozenRounds || se.blindRounds || se.confusionRounds || se.boundRounds);
}

export function canReceiveEncore(state: BattleState, unit: BattleUnit) {
  return unit.status === 'alive' && isLivingUnit(unit) && unit.defId !== 'kagura_dancer' && unit.hasActedThisRound &&
    unit.lastEncoreRound !== state.round && !sanctuaryActionBlocked(unit);
}
