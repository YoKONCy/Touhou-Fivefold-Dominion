import { findClosestHexPair, getFootprintHexes, hexDistance, hexEquals, hexKey, hexLine, minHexSetDistance, type HexCoord } from '../hex';
import type { BattleState, BattleUnit, EmpMineTrap, SideId } from '../types';

export const CLOSE_DEFENSE_RANGE = 6;
export const CLOSE_DEFENSE_REDUCTION_PERCENT = 65;
export const POINT_DEFENSE_REDUCTION_PERCENT = 25;
export const FIRE_CONTROL_LINK_PERCENT = 45;
export const DEFLECTOR_WALL_LENGTH = 4;

export function hasPhysicalShot(unit: Pick<BattleUnit, 'abilities'>) {
  return Boolean(unit.abilities.ranged || unit.abilities.closeDefenseShot);
}

export function fieldRepairBudget(count: number, spellPower: number) {
  return Math.round(count * 28 + spellPower * 6);
}

export function minePower(count: number, spellPower: number) {
  return Math.round((count * 16 + spellPower * 5) * 1.6);
}

export function moduleShieldCapacity(count: number) {
  return Math.round(count * 75);
}

export function usesCloseMissile(unit: BattleUnit, distance: number) {
  return Boolean(unit.abilities.closeDefenseMissile && distance <= 7);
}

export function distanceToUnit(unit: BattleUnit, cells: HexCoord[]) {
  return minHexSetDistance(getFootprintHexes(unit.pos, unit.footprint), cells);
}

export function inRadarCoverage(state: BattleState, target: BattleUnit, pos = target.pos) {
  const cells = getFootprintHexes(pos, target.footprint);
  return Object.values(state.units).some(u => u.status === 'alive' && u.side !== target.side && u.abilities.radarReveal && distanceToUnit(u, cells) <= 12);
}

export function hasActiveStealth(state: BattleState, target: BattleUnit) {
  return Boolean(target.abilities.stealth && !inRadarCoverage(state, target));
}

export function inBeaconRange(state: BattleState, side: SideId, pos: HexCoord) {
  return Object.values(state.units).some(u => u.status === 'alive' && u.side === side && u.abilities.mechanical && distanceToUnit(u, [pos]) <= 2);
}

export function minePlacementError(state: BattleState, side: SideId, pos: HexCoord) {
  const tile = state.tiles[hexKey(pos)];
  if (!tile || tile.blocksGround || tile.terrain === 'water') return '请在可通行的地格布雷';
  if (Object.values(state.units).some(u => u.side === side && u.status === 'alive' && distanceToUnit(u, [pos]) === 0)) return '此格有友军，无法布雷';
  const own = state.battleSpellFlags.empMines?.filter(m => m.side === side) ?? [];
  if (own.length >= 6) return '本方场上已有六枚绊雷';
  if (own.some(m => hexKey(m.center) === hexKey(pos))) return '此格已有友方绊雷';
}

export function battlefieldViewer(state: BattleState): SideId {
  if (state.controllers.left !== state.controllers.right) return state.controllers.left === 'human' ? 'left' : 'right';
  return (state.activeUnitId && state.units[state.activeUnitId]?.side) || 'left';
}

export function mineVisibleTo(mine: EmpMineTrap, viewer: SideId) {
  return mine.side === viewer || mine.revealedToEnemy;
}

/** 路线只保留实际位移。地面击退、投掷须补齐途经格，瞬移只保留起点和落点。 */
export function mineMovementPath(route: HexCoord[], flying: boolean, teleport: boolean) {
  if (route.length < 2) return route;
  if (teleport) {
    const end = route[route.length - 1];
    return hexEquals(route[0], end) ? [route[0]] : [route[0], end];
  }
  if (flying) return route.filter((pos, i) => i === 0 || !hexEquals(pos, route[i - 1]));
  if (!route.some((pos, i) => i > 0 && hexDistance(route[i - 1], pos) !== 1)) return route;
  return route.flatMap((pos, i) => i ? hexLine(route[i - 1], pos).slice(1) : [pos]);
}

export function crossesKnownMine(state: BattleState, unit: BattleUnit, route: HexCoord[]) {
  const mines = state.battleSpellFlags.empMines;
  if (route.length < 2 || !mines?.length) return false;
  const teleport = Boolean(unit.abilities.teleport || unit.abilities.globalTeleport);
  const flying = Boolean(unit.abilities.flying);
  const path = mineMovementPath(route, flying, teleport);
  if (path.length < 2) return false;
  const steps = flying || teleport ? path.slice(-1) : path.slice(1);
  return mines.some(m => {
    if (m.side === unit.side || !mineVisibleTo(m, unit.side)) return false;
    return steps.some(p => minHexSetDistance(getFootprintHexes(p, unit.footprint), [m.center]) <= 1);
  });
}

export type ShotRay = { fromHex: HexCoord; toHex: HexCoord };

export function physicalShotProtection(state: BattleState, attacker: BattleUnit, origin: HexCoord, target: BattleUnit, ray?: ShotRay) {
  const cells = getFootprintHexes(target.pos, target.footprint);
  const pointDefense = Object.values(state.units).some(u => u.status === 'alive' && u.side === target.side && u.id !== target.id && u.abilities.pointDefense && distanceToUnit(u, cells) <= 2);
  const walls = state.battleSpellFlags.deflectorWalls?.filter(w => w.side !== attacker.side && w.expiresRound > state.round);
  if (!walls?.length) return { pointDefense, deflected: false };
  const { fromHex, toHex } = ray ?? findClosestHexPair(getFootprintHexes(origin, attacker.footprint), cells);
  const deflected = Boolean(walls?.length && hexLine(fromHex, toHex).some(h => walls.some(w => w.keys.includes(hexKey(h)))));
  return { pointDefense, deflected };
}
