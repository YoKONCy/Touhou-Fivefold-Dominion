import { canStepOnTile, findClosestHexPair, getFootprintHexes, getHexRange, HEX_DIRECTIONS, hexDistance, hexEquals, hexKey, hexLine, minHexSetDistance, type FootprintSize, type HexCoord } from '../hex';
import { getUnitMovementDomain, type BattleState, type BattleUnit } from '../types';

/** 校验多格体积是否可合法放置于目标锚格（无障碍、不越界、无存活单位占位） */
export function canPlaceFootprintAt(
  state: BattleState,
  anchor: HexCoord,
  footprint: FootprintSize,
  ignoreUnitId?: string,
  flying = false,
  otherIgnoredUnitId?: string,
): boolean {
  const cells = getFootprintHexes(anchor, footprint);
  const occupied = new Set<string>();
  for (const u of Object.values(state.units)) {
    if (u.status !== 'alive' || u.id === ignoreUnitId || u.id === otherIgnoredUnitId) continue;
    for (const h of getFootprintHexes(u.pos, u.footprint)) {
      occupied.add(hexKey(h));
    }
  }
  for (const c of cells) {
    const k = hexKey(c);
    const tile = state.tiles[k];
    if (!tile) return false;
    if (tile.terrain === 'wall') return false;
    if (!flying && tile.blocksGround) return false;
    if (occupied.has(k)) return false;
  }
  return true;
}

/** 大型目标也须整队落在合法地块上，且至少有一个占地格贴着搬运者。 */
export function getThrowLandings(state: BattleState, carrier: BattleUnit, target: BattleUnit): HexCoord[] {
  const body = getFootprintHexes(carrier.pos, carrier.footprint);
  const domain = getUnitMovementDomain(target);
  return getHexRange(carrier.pos, 4).filter(pos => {
    const landing = getFootprintHexes(pos, target.footprint);
    if (minHexSetDistance(body, landing) !== 1 || !canPlaceFootprintAt(state, pos, target.footprint, target.id, target.abilities.flying)) return false;
    return landing.every(hex => canStepOnTile(state.tiles[hexKey(hex)], domain, false));
  });
}

/** 分别校验两个落点的地形、占地以及第三方阻挡。 */
export function canSwapPuppetPositions(state: BattleState, master: BattleUnit, doll: BattleUnit): boolean {
  if (master.id === doll.id || doll.side !== master.side || !doll.abilities.puppet || doll.status !== 'alive') return false;
  const fits = (unit: BattleUnit, other: BattleUnit) =>
    canPlaceFootprintAt(state, other.pos, unit.footprint, unit.id, unit.abilities.flying, other.id) &&
    getFootprintHexes(other.pos, unit.footprint).every(h => canStepOnTile(state.tiles[hexKey(h)], getUnitMovementDomain(unit), false));
  return fits(master, doll) && fits(doll, master) &&
    minHexSetDistance(getFootprintHexes(doll.pos, master.footprint), getFootprintHexes(master.pos, doll.footprint)) > 0;
}

export function recallLanding(state: BattleState, master: BattleUnit, doll: BattleUnit): HexCoord | undefined {
  const rear = master.facing === 'right' ? 3 : 0;
  for (const index of [rear, (rear + 1) % 6, (rear + 5) % 6]) {
    const dir = HEX_DIRECTIONS[index];
    const pos = { q: master.pos.q + dir.q, r: master.pos.r + dir.r };
    if (hexEquals(pos, doll.pos)) return;
    if (canPlaceFootprintAt(state, pos, doll.footprint, doll.id, doll.abilities.flying)) return pos;
  }
}

export function hookLanding(state: BattleState, carrier: BattleUnit, target: BattleUnit): HexCoord | undefined {
  const { fromHex, toHex } = findClosestHexPair(getFootprintHexes(target.pos, target.footprint), getFootprintHexes(carrier.pos, carrier.footprint));
  const line = hexLine(fromHex, toHex);
  if (line.length < 2) return;
  const prev = line[line.length - 2];
  const rear = { q: 2 * toHex.q - prev.q, r: 2 * toHex.r - prev.r };
  const rearKey = hexKey(rear);
  return getThrowLandings(state, carrier, target)
    .filter(pos => getFootprintHexes(pos, target.footprint).some(h => hexKey(h) === rearKey))
    .sort((a, b) => hexDistance(a, rear) - hexDistance(b, rear))[0];
}

export function canControlPuppet(state: BattleState, doll: BattleUnit): boolean {
  const se = doll.statusEffects;
  return Boolean(doll.abilities.puppet && doll.status === 'alive' && doll.lastPuppetControlRound !== state.round &&
    !se.stunnedRounds && !se.terrifiedRounds && !se.frozenRounds && !se.blindRounds && !se.confusionRounds && !se.berserkRounds);
}
