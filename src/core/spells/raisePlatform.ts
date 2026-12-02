import { getHexRange, hexKey, type HexCoord, type HexTile } from '../hex';
import type { BattleState } from '../types';

/** 固定顺序的地块标识供战场背景和联机状态校验共用。 */
export function getRaisedPlatformKeys(state: BattleState): string[] {
  return Object.keys(state.tiles).filter(key => state.tiles[key].raisedPlatform).sort();
}

/** 只抬升尚未达到高台高度的地面，水域可以升出水面，实体障碍保留。 */
export function getPlatformLiftTiles(state: BattleState, center: HexCoord, radius: number): HexTile[] {
  if (!state.tiles[hexKey(center)]) return [];
  return getHexRange(center, radius)
    .map(h => state.tiles[hexKey(h)])
    .filter(tile => tile && tile.elevation < 2 && (!tile.blocksGround || tile.terrain === 'water'));
}

export function raisePlatform(state: BattleState, tiles: HexTile[]): void {
  const terrain = { ...state.tiles };
  for (const tile of tiles) {
    const raised: HexTile = { ...tile, elevation: 2, raisedPlatform: true };
    if (tile.terrain === 'plain' || tile.terrain === 'water') {
      raised.terrain = 'highland';
      raised.blocksGround = false;
      raised.moveCost = 1;
    }
    terrain[hexKey(tile)] = raised;
  }
  state.tiles = terrain;
}
