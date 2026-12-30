import { axialToOffset, getFootprintHexes, hexKey, hexToPixel, type HexTile } from '@core/hex';
import { createBattleState } from '@core/combat/battleSetup';
import { getDeploymentZoneHexKeys, validateAndApplyDeploymentSlots, type DeploymentSlotPlacement } from '@core/combat/deployment';
import type { ArmyPlacementSlot } from '@core/combat/types';
import type { SideId } from '@core/types';
import type { Faction, UnitId } from '../strategy/expedition';
import type { Encounter } from '../strategy/rehearsal';
import { TOUHOU_CATALOG as catalog, type PlayableFactionId } from './battlePresets';
import { SHRINE_FIELD_PROJECTION as projection } from './maps/shrineField';
import { encounterMap, openGround } from './maps/valleyEncounter';

export const encounterFaction: Record<Faction, PlayableFactionId> = {
  生命: 'life', 自然: 'nature', 力量: 'might', 秩序: 'order', 混沌: 'chaos', 死亡: 'death',
};

function definition(unit: UnitId) {
  const def = Object.values(catalog.creatures).find(c => c.voxelBlueprintId === unit);
  if (!def) throw new Error('遭遇战找不到兵种定义 ' + unit);
  return def;
}

function formation(scene: Encounter, tiles: Record<string, HexTile>, side: SideId) {
  const room = getDeploymentZoneHexKeys(tiles, side, projection);
  const army = scene[side].troops;
  const sign = side === 'left' ? -1 : 1;
  const daylight = scene.field === 'grove' ? 166 + openGround(scene) * 38 : 192;
  const distance = daylight - (scene.phase === 'night' ? 16 : 0);
  return army.map(({ unit, count }, i): ArmyPlacementSlot => {
    const def = definition(unit);
    const x = 440 + sign * (distance + (def.abilities.ranged ? 42 : 0));
    const y = 302 + (i - (army.length - 1) / 2) * Math.min(60, 144 / army.length);
    let best: HexTile | undefined, score = Infinity;
    for (const key of room) {
      const tile = tiles[key], pt = hexToPixel(tile, projection);
      const d = (pt.x - x) ** 2 + ((pt.y - y) * 1.6) ** 2 + (tile.terrain === 'forest' ? 500 : 0);
      if (d >= score || getFootprintHexes(tile, def.footprint).some(c => !room.has(hexKey(c)))) continue;
      best = tile;
      score = d;
    }
    if (!best) throw new Error('没有足够的布阵空间安置' + def.name);
    for (const cell of getFootprintHexes(best, def.footprint)) room.delete(hexKey(cell));
    return { kind: 'creature', defId: def.id, count, ...axialToOffset(best) };
  });
}

// 布阵、正式开打和重演均从同一份战前数据建立战局，不持有军团、行军命令或物资的引用。
export function createEncounterBattle(scene: Encounter, placements?: readonly DeploymentSlotPlacement[]) {
  const cells = [...scene.left.troops, ...scene.right.troops].reduce((n, t) => {
    if (!Number.isSafeInteger(t.count) || t.count < 1) throw new Error('演练队伍的兵力无效');
    return n + getFootprintHexes({ q: 0, r: 0 }, definition(t.unit).footprint).length;
  }, 0);
  const { tiles, width, height } = encounterMap(scene, cells);
  const left = validateAndApplyDeploymentSlots({
    tiles, defaultSlots: formation(scene, tiles, 'left'), side: 'left', catalog, projection, placements,
  });
  if (!left.ok) throw new Error(left.reason);
  const { state } = createBattleState({
    battleId: 'valley_' + scene.field + '_' + scene.seed, seed: scene.seed,
    mapWidth: width, mapHeight: height, tiles,
    leftSlots: left.slots, rightSlots: formation(scene, tiles, 'right'),
    controllers: { left: 'human', right: 'ai' },
  }, catalog);
  state.actionLog[0] = scene.title + (scene.phase === 'night' ? ' · 夜战' : ' · 白昼') + '，两军相遇。';
  return state;
}
