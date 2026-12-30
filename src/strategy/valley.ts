import { hexDistance, hexKey, hexToPixel, pixelToHex, type HexCoord } from '../core/hex';
import { bridge, WIDTH, HEIGHT, type Valley } from './relief';
import { approaches, forestAt, island, passages, regionAt, riverAt, siteAt, sites, southUnit, WORLD, type Point, type Region, type Site } from './regions';
import { bendEnd, pits, trackPoint, wagonPosition } from './mineTrack';
import { replenish, type Army, type Tile, type UnitId, type World } from './expedition';

// 村落的占地与绘制使用同一份选址表。
type Kind = 'farm' | 'shop' | 'kiln' | 'inn' | 'mill' | 'store';
export const cottages: [number, number, number, Kind, number?, boolean?][] = [
  [1027, 434, 26, 'shop'], [1086, 396, 24, 'farm', 3, true],
  [935, 527, 28, 'inn'], [1047, 539, 26, 'shop', 1],
  [873, 582, 23, 'kiln'], [944, 584, 23, 'shop', 2],
  [1050, 603, 31, 'store'], [1115, 620, 21, 'farm', 3],
  [202, 627, 27, 'farm', 3, true], [708, 574, 25, 'farm', 3],
  [652, 594, 32, 'mill', 2, true],
];

const span = bridge.right - bridge.left;
const middle = (bridge.left + bridge.right) / 2;
export const spacing = span / 6;
const squash = 0.49;
const rotation = Math.atan2(bridge.axis(bridge.right) - bridge.axis(bridge.left), span * squash);
export const projection = {
  originX: middle, originY: bridge.axis(middle), rotationRad: rotation,
  radius: spacing / (Math.sqrt(3) * Math.cos(rotation)), ySquash: squash, elevationHeight: 1,
};

export interface ValleyPlace {
  name: string;
  kind: Site['kind'] | Kind;
  x: number;
  v: number;
}

export interface ValleyTile extends Tile {
  x: number;
  v: number;
  y: number;
  region: Region;
  landmark?: string;
  // 这些静态资料跟随地格被发现。进入战场时只从侦察图读取本格的路段和地貌。
  place?: ValleyPlace;
  field?: boolean;
  shore?: number;
  path?: readonly Point[];
  rail?: readonly (readonly [distance: number, x: number, v: number])[];
  wagon?: Point;
}
export type ValleyWorld = World<ValleyTile>;
export const onDeck = (tile: HexCoord) => tile.r === 0 && Math.abs(tile.q) <= 3;

const houseNames: Record<Kind, string> = {
  farm: '农舍', shop: '市街', kiln: '陶窑', inn: '客栈', mill: '水车坊', store: '粮仓',
};

function building(x: number, v: number): ValleyPlace | undefined {
  if (x > 784 && x < 1044 && v > 245 && v < 401) return { name: '东岸城门', kind: 'keep', x: 914, v: 364 };
  if (x > 225 && x < 372 && v > 314 && v < 383) return { name: '西岸旧矿', kind: 'mine', x: pits[0].x, v: pits[0].v };
  const house = cottages.find(([u, w, radius]) => Math.abs(x - u) <= radius && Math.abs(v - w + 10) <= 15);
  if (house) return { name: houseNames[house[3]], kind: house[3], x: house[0], v: house[1] };
}

export function valleyTiles(land: Valley) {
  const tiles = new Map<string, ValleyTile>();
  // 道路方向直接取自地形样条，弯道处不再按控制点连直线切过山脊。
  const roads = new Map<string, Point[]>();
  function trace(point: Point) {
    const key = hexKey(pixelToHex(...point, projection));
    const section = roads.get(key);
    if (section) section.push(point);
    else roads.set(key, [point]);
  }
  for (const point of land.roadPoints) trace(point);
  // 院落的引道参与战场地貌，但不改变战略道路判定和行军费用。
  const highways = new Set(roads.keys());
  for (const site of sites) {
    let x: number = site.x, v: number = site.v;
    for (const [u, w] of approaches[site.name]) {
      const n = Math.ceil(Math.hypot(u - x, (w - v) * southUnit) / 2);
      for (let i = 0; i < n; i++) trace([x + (u - x) * i / n, v + (w - v) * i / n]);
      x = u;
      v = w;
    }
  }
  const rails = new Map<string, [number, number, number][]>();
  const wagons = new Map<string, Point>();
  for (const pit of pits) {
    const wagon = trackPoint(pit, wagonPosition(pit));
    const spot: Point = [pit.x + wagon.x, pit.v + wagon.z / southUnit];
    wagons.set(hexKey(pixelToHex(...spot, projection)), spot);
    for (let s = 0; s <= bendEnd(pit) + pit.siding; s += 2) {
      const offset = trackPoint(pit, s);
      const x = pit.x + offset.x, v = pit.v + offset.z / southUnit;
      const key = hexKey(pixelToHex(x, v, projection));
      const segment = rails.get(key);
      if (segment) segment.push([s, x, v]);
      else rails.set(key, [[s, x, v]]);
    }
  }
  const corners = [WORLD.west, WORLD.east].flatMap(x => [WORLD.north, WORLD.south + 350]
    .map(v => pixelToHex(x, v, projection)));
  const q0 = Math.min(...corners.map(c => c.q)) - 1, q1 = Math.max(...corners.map(c => c.q)) + 1;
  const r0 = Math.min(...corners.map(c => c.r)) - 1, r1 = Math.max(...corners.map(c => c.r)) + 1;
  for (let r = r0; r <= r1; r++) {
    for (let q = q0; q <= q1; q++) {
      const cell = { q, r }, key = hexKey(cell);
      const { x, y: v } = hexToPixel(cell, projection);
      if (x < WORLD.west + 52 || x > WORLD.east - 52 || v < -108 || v > 1160) continue;
      const sample = land.sample(x, v), site = siteAt(x, v);
      const place = site ?? building(x, v);
      const passage = passages.find(p => r === p.r && Math.abs(q - p.q) <= p.half);
      const islet = island(x, v) < 1.25 && sample.bank >= 5;
      const regional = passage && !islet && Math.abs(q - passage.q) < passage.half;
      const road = highways.has(key) || sample.road <= 10;
      const region = regionAt(x, v);
      const elevation = Math.round(onDeck(cell) ? bridge.deck(x)
        : regional && passage.kind === 'rope' ? 199 - (1 - Math.abs(q - passage.q) / passage.half) * 9
        : regional && passage.kind === 'ford' ? Math.max(0, sample.height) : sample.height);
      const y = v - elevation;
      if (y < WORLD.north + 50 || y > WORLD.south - 32) continue;
      const bank = x < riverAt(v).center ? -1 : 1;
      const core = x >= 0 && x < WIDTH && y > 0 && y < HEIGHT && v >= 0;
      let terrain: Tile['terrain'];
      if (onDeck(cell)) terrain = Math.abs(q) === 3 ? 'road' : 'bridge';
      else if (islet) terrain = forestAt(x, v) && !passage ? 'forest' : 'plain';
      else if (passage) terrain = regional ? passage.kind : 'road';
      else if (sample.bank < 5) terrain = 'water';
      else if (place) terrain = 'building';
      else if (road) terrain = 'road';
      else if (elevation > 320 || (region === 'heart' && v >= 342 && v <= 751 && elevation > 94)
          || Math.abs(land.sample(x, v - 8).height - sample.height) > 18) terrain = 'cliff';
      else if (core ? land.occupied[land.index(x, v)] : forestAt(x, v)) terrain = 'forest';
      else if ((elevation >= 79 && elevation < 160 || elevation > 263) && !sample.field) terrain = 'slope';
      else terrain = 'plain';
      tiles.set(key, {
        q, r, key, x, v, y, elevation, terrain, region,
        place: terrain === 'building' ? place : undefined,
        field: sample.field && terrain === 'plain', shore: sample.bank,
        path: roads.get(key), rail: rails.get(key), wagon: wagons.get(key),
        landmark: islet ? '苇洲' : site?.name ?? passage?.name ?? (onDeck(cell) ? '红枫大桥' : undefined),
        bank: islet ? 2 : terrain === 'bridge' || regional ? 0 : bank,
      });
    }
  }
  return tiles;
}

type Camp = [Army['faction'], number, number, UnitId, number, ...[UnitId, number][]];
const camps: Camp[] = [
  ['生命', 439, 507, 'creature_exorcist_blade', 12, ['creature_ofuda_archer', 26]],
  ['生命', 345, 499, 'creature_onbashira_steed', 4],
  ['生命', 315, 557, 'creature_omamori_samurai', 18, ['creature_hakurei_seraph', 2]],
  ['生命', 247, 607, 'creature_exorcism_cannon', 2, ['creature_omamori_samurai', 9]],
  ['生命', 360, 401, 'creature_hakurei_seraph', 3],
  ['自然', 395, 626, 'creature_nature_white_wolf', 23],
  ['自然', 197, 462, 'creature_nature_wind_ranger', 14],
  ['力量', 450, 388, 'creature_might_oni_vanguard', 28],
  ['力量', 290, 693, 'creature_red_chain_warrior', 9],
  ['秩序', 900, 433, 'creature_combat_mk2', 7],
  ['秩序', 1090, 456, 'creature_lunar_slinger', 32],
  ['死亡', 838, 574, 'creature_ferryman', 16],
  ['死亡', 1095, 641, 'creature_headless_knight', 3],
  ['混沌', 815, 674, 'creature_puppet_master', 2],
  ['混沌', 985, 497, 'creature_mobile_doll', 17],
];

export function createExpedition(land: Valley): ValleyWorld {
  const tiles = valleyTiles(land);
  const armies: Army[] = [];
  for (const [faction, x, v, unit, count, ...followers] of camps) {
    const score = (tile: ValleyTile) => Math.hypot(x - tile.x, (v - tile.v) * 1.7)
      + (tile.terrain === 'forest' ? 60 : 0) + (tile.terrain === 'road' && faction !== '生命' ? 22 : 0);
    const home = [...tiles.values()].filter(t => !onDeck(t) && t.v >= 342 && t.v <= 751 && ['road', 'plain', 'forest', 'slope'].includes(t.terrain)
      && armies.every(a => hexDistance(t, tiles.get(a.tile)!) >= 2)).sort((a, b) => score(a) - score(b))[0];
    const roster: [UnitId, number][] = [[unit, count], ...followers];
    armies.push({
      id: armies.length, faction, tile: home.key, route: [], left: x > middle,
      // 西岸与对岸各留几处有夜灯的中立营地。其余队伍默认熄灯。
      torch: unit === 'creature_nature_wind_ranger' || unit === 'creature_red_chain_warrior'
        || unit === 'creature_lunar_slinger' || unit === 'creature_puppet_master',
      troops: roster.map(([id, size]) => ({ unit: id, count: size, ap: replenish(id, 0, 'day') })),
    });
  }
  return { tiles, armies, day: 1, phase: 'day', stock: { 金币: 3200, 粮食: 80, 木材: 24, 矿石: 16, 魔晶: 6 } };
}
