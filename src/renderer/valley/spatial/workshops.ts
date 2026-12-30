import { sites } from '../../../strategy/regions';
import { bark, gold, wood } from '../architecture';
import { fieldFences } from '../provinceCraft';
import { villageFences } from '../hamlet';
import { boulder } from './outcrop';
import { lantern, stair } from './joinery';
import { mine } from './mine';
import { pits } from './quarry';
import { tunnel } from './tunnel';
import { boards, stones } from './materials';
import { surface } from './mesh';
import { type Vec } from './camera';
import { SOUTH_UNIT as S } from './terrain';
import type { Landscape } from './world';

function fences(world: Landscape) {
  for (const [x, v, end, south] of [...fieldFences, ...villageFences]) {
    const m = world.block(x, v), n = Math.ceil(Math.hypot(end - x, (south - v) * S) / 10);
    const at = (j: number, height: number): Vec => {
      const u = x + (end - x) * j / n, a = v + (south - v) * j / n;
      return [u, world.heights.ground(u, a) + height, a * S];
    };
    for (let j = 0; j <= n; j++) {
      const [u, h, z] = at(j, 0);
      if (world.heights.road(u, z / S) < 12) continue;
      m.box(u, h - 2, z, 1.8, 11, 1.8, 0x784231, 0x4e2b38, 0xeaba75);
      if (j === n || Math.abs(at(j + 1, 0)[1] - h) > 6) continue;
      for (const dy of [3.2, 6.8]) m.beam(at(j, dy), at(j + 1, dy), 1.05, 1.24, 0x693544, 0xc4834d);
    }
  }
}

function waterworks(world: Landscape) {
  const z = 595 * S, m = world.block(592, 595), deck = boards(world.paints);
  world.wheels.push([591, 62, z]);
  m.box(614, 60.6, z, 49, 3, 3, wood, bark, gold);
  m.box(625, 58, z, 35, 2.3, 29, bark, wood, deck);
  for (const x of [609, 623]) {
    for (const a of [-1, 1]) {
      m.box(x, 36, z + 12 * a, 3.4, 25, 3.3, wood, bark, gold);
      m.beam([x, 44, z + a * 12], [x + 9, 59, z], 2.2, 2.4, wood);
    }
  }
  const pier = world.block(1167, 145), floor = 198, wharf = 145 * S;
  for (let i = 0; i < 4; i++) {
    const x = 1127 + i * 23;
    pier.box(x, floor - 3, wharf, 23, 3, 24, wood, bark, deck);
    for (const sign of [-1, 1]) {
      pier.box(x + 9, 181, wharf + sign * 11, 2.5, 24, 2.5, wood, bark, gold);
      if (i > 0 && sign < 0) pier.box(x - 2, floor + 4, wharf - 11, 23, 1.2, 1.4, wood, bark, gold);
    }
  }
  lantern(world, pier, 1196, floor, wharf - 8, 18, 40);
  const end = world.heights.ground(1091, 145);
  pier.beam([1091, end + 0.4, wharf], [1118, floor - 1, wharf], 19, 2.5, wood, deck);
}

function ruins(world: Landscape) {
  const x = 1514, v = 1018, z = v * S, y = world.heights.ground(x, v) + 3;
  const m = world.block(x, v), blocks = stones(world.paints);
  m.box(x, y - 11, z - 14, 87, 12, 34, blocks, blocks, stones(world.paints, true));
  for (const i of [-2, -1, 1, 2]) {
    const u = x + i * 16, h = [23, 12, 33, 16][i + 2 - +(i > 0)];
    m.box(u, y, z - 9, 11, 4, 11, blocks);
    m.box(u, y + 4, z - 9, 7, h, 7, blocks);
    m.box(u, y + h + 3, z - 9, 9, 2, 9, 0x46655a, 0x424751, 0x91a457);
    boulder(m, u + 4, y + 1, z, 5.5, 4.6, 4.2, i, true);
  }
  stair(world, m, x, y + 1, z + 3, 21, world.heights.ground(x, v + 17), 22);
  boulder(m, x, y, z - 14, 11, 13, 10, 78);
  m.box(x, y + 11, z - 14, 4, 4, 4, 0x83e7da, 0x6c9ddd, 0xe5feff, surface.glow);
  world.lights.push({ at: [x, y + 13, z - 14], radius: 37, kind: 'spirit' });
}

export function workshops(world: Landscape) {
  fences(world);
  waterworks(world);
  for (const p of pits) mine(world, p);
  for (const { kind, x, v } of sites) {
    if (kind === 'nest' || kind === 'cave') tunnel(world, x, v, kind === 'nest' ? 'nest' : 'pass');
  }
  ruins(world);
}
