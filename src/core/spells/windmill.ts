import { isAnchored } from './forestSpirits';
import { getFootprintHexes, getHexRing, hexKey, type HexCoord } from '../hex';
import type { BattleState, BattleUnit } from '../types';

export type WindmillRotation = 'clockwise' | 'counterclockwise';

/** 先算完整圈的落点，再同时移动；被堵的单位也会阻挡后方单位。 */
export function previewWindmill(
  state: BattleState, center: HexCoord, rotation: WindmillRotation, radius: number,
) {
  const occupants = new Map<string, BattleUnit>();
  for (const unit of Object.values(state.units)) {
    if (unit.status !== 'alive') continue;
    for (const pos of getFootprintHexes(unit.pos, unit.footprint)) occupants.set(hexKey(pos), unit);
  }
  const moves = new Map<string, { unit: BattleUnit; to: HexCoord }>();
  const step = rotation === 'clockwise' ? -1 : 1;
  for (let distance = 1; distance <= radius; distance++) {
    const ring = getHexRing(center, distance);
    for (const [i, pos] of ring.entries()) {
      const unit = occupants.get(hexKey(pos));
      if (!unit || isAnchored(unit) || unit.footprint !== '1x1' || unit.statusEffects.sanctuary) continue;
      for (let offset = 1; offset < ring.length; offset++) {
        const to = ring[(ring.length + i + step * offset) % ring.length];
        const key = hexKey(to);
        const tile = state.tiles[key];
        if (!tile) break;
        if (tile.terrain !== 'wall' && (!tile.blocksGround || unit.abilities.flying)) {
          moves.set(unit.id, { unit, to });
          break;
        }
        // 越过空的地形障碍，但不穿过另一支部队。
        if (occupants.has(key)) break;
      }
    }
  }
  let previousSize: number;
  do {
    previousSize = moves.size;
    for (const [id, { to }] of moves) {
      const occupant = occupants.get(hexKey(to));
      if (occupant && !moves.has(occupant.id)) moves.delete(id);
    }
  } while (moves.size !== previousSize);
  return [...moves.values()];
}
