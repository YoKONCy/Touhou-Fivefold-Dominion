import { getFootprintHexes, getHexNeighbors, hexKey, type HexCoord } from '../hex';
import type { CombatContentCatalog } from '../combat/types';
import { isTargetResistingHostileSpell } from './helpers';
import type { BattleState, BattleUnit } from '../types';

export type WindmillRotation = 'clockwise' | 'counterclockwise';

/** 先算完整圈的落点，再同时移动；被堵的单位也会阻挡后方单位。 */
export function previewWindmill(
  state: BattleState, caster: BattleUnit, center: HexCoord, rotation: WindmillRotation, catalog: CombatContentCatalog,
) {
  const ring = getHexNeighbors(center);
  const occupants = new Map<string, BattleUnit>();
  for (const unit of Object.values(state.units)) {
    if (unit.status !== 'alive') continue;
    for (const pos of getFootprintHexes(unit.pos, unit.footprint)) occupants.set(hexKey(pos), unit);
  }
  const moves = new Map<string, { unit: BattleUnit; to: HexCoord }>();
  for (const [i, pos] of ring.entries()) {
    const unit = occupants.get(hexKey(pos));
    if (!unit || unit.footprint !== '1x1' || unit.abilities.magicImmune || unit.statusEffects.sanctuary ||
        isTargetResistingHostileSpell(state, caster, unit, catalog)) continue;
    const to = ring[(i + (rotation === 'clockwise' ? 5 : 1)) % 6];
    const tile = state.tiles[hexKey(to)];
    if (!tile || tile.terrain === 'wall' || (tile.blocksGround && !unit.abilities.flying)) continue;
    moves.set(unit.id, { unit, to });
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
