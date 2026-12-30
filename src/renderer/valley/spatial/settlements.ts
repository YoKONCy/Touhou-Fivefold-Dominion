import { sites, type Site } from '../../../strategy/regions';
import { cottages } from '../../../strategy/valley';
import { bark, gold, ink, red, vermilion, wood } from '../architecture';
import { type Vec } from './camera';
import { foundation, lantern, roof, stair, storey } from './joinery';
import { banner, boards, stones } from './materials';
import { type Mesh, surface, WHITE } from './mesh';
import { SOUTH_UNIT as S } from './terrain';
import type { Landscape } from './world';

function flag(world: Landscape, m: Mesh, x: number, y: number, z: number, color: number) {
  m.box(x, y - 3, z, 1.2, 35, 1.2, ink, bark, gold);
  m.box(x + 4.5, y + 29, z, 13.5, 1.3, 1.5, wood, ink, gold);
  m.quad([x + 1, y + 29, z], [x + 10, y + 29, z], [x + 10, y + 7, z], [x + 1, y + 7, z],
    banner(world.paints, color, true), [0, 0, 1], surface.fabric, WHITE, 0.31);
}

function torii(world: Landscape, x: number, v: number, radius: number) {
  const z = v * S, h = world.heights.ground(x, v), m = world.block(x, v);
  const height = h + radius * 1.93;
  for (const sign of [-1, 1]) {
    const u = x + radius * sign;
    const y = world.heights.ground(u, v);
    m.box(u, y - 4, z, 7.2, 7.5, 7.2, 0x473b4e, ink, 0x9a8076);
    m.beam([u, y + 2, z], [x + (radius - 1.5) * sign, height, z], 4, 4, red, vermilion);
    m.box(u, y + 3, z, 4.7, 3, 4.7, ink, bark, gold);
    m.box(x + (radius - 1.5) * sign, height - 2.4, z, 6.8, 2.4, 6.8, red, bark, gold);
    m.beam([x, height + 2, z], [x + (radius + 10) * sign, height + 3, z], 7.5, 2, ink, 0x495472);
    m.beam([x + (radius + 9) * sign, height + 3, z], [x + (radius + 13) * sign, height + 5, z], 7.5, 2, ink, 0x706988);
  }
  m.box(x, height, z, radius * 2 + 18, 2.6, 6, vermilion, red, 0xe4a456);
  m.box(x, height - 8, z, radius * 2 + 12, 2.5, 3, red, bark, vermilion);
  m.box(x, height - 8.5, z + 1, 6.4, 9, 2.8, banner(world.paints, 0x392544), gold, gold);
  const point = (t: number): Vec => [x + (radius - 1) * t, height - 13 + 4 * t * t, z];
  for (let i = -4; i < 4; i++) {
    m.beam(point(i / 4), point((i + 1) / 4), 0.7, 0.8, 0xcf8a3e, gold);
    const [u, a] = point((i + 0.5) / 4);
    m.beam([u, a, z], [u + 0.7, a - 3, z], 0.4, 1.2, 0xffedc8);
  }
}

function hall(world: Landscape, x: number, v: number, width: number, depth: number, levels: number,
              style: number, snow = false) {
  const m = world.block(x, v), z = v * S, center = z - depth / 2;
  const large = width > 80, tower = levels >= 3 && !large;
  const path = world.heights.approaches.find(p => p.x === x && Math.abs(p.start - v - 4 / S) < 0.01)!;
  const base = path.high - 0.1;
  const trim = width > 70 ? 10 : 6;
  foundation(world, m, x, base, center, width + trim, depth + 8, large ? 34 : 23);
  let h = base;
  for (let j = 0; j < levels; j++) {
    const w = width * (1 - j * (tower ? 0.095 : 0.16));
    const d = depth * (1 - j * (tower ? 0.09 : 0.14));
    const wall = j === 0 ? (large ? 26 : 23) : tower ? 18 : 21;
    if (j) m.box(x, h - 15, center, w - 1.2, 15.2, d - 1.2, boards(world.paints, true), bark, ink);
    storey(world, m, x, h, center, w, d, wall, style, true, j === 0, snow);
    if (j > 0) {
      // 楼层间的回廊落在下层屋面之上，栏柱与瓦坡分开。
      m.box(x, h + 2, center, w + 8, 2.4, d + 8, red, bark, wood, surface.solid, true);
      for (const s of [-1, 1]) {
        const f = center + s * (d / 2 + 3.5);
        for (let i = 0, n = Math.ceil(w / 6); i <= n; i++) {
          m.box(x - w / 2 + i * w / n, h + 4.2, f, 0.95, 4, 1, red, bark, gold);
        }
        m.box(x, h + 7.6, f, w + 7, 1, 1.4, red, bark, gold);
        const u = x + s * (w / 2 + 3.5);
        m.box(u, h + 7.6, center, 1.36, 1, d + 8, red, vermilion, gold);
        m.box(u, h + 5.4, center, 0.85, 0.7, d + 6, red, bark, wood);
        for (let i = 0, n = Math.ceil((d + 7) / 6); i <= n; i++) {
          const z = center + (d + 7) * (i / n - 0.5);
          const corner = i === 0 || i === n;
          m.box(u, h + 4.2, z, corner ? 1.52 : 1.04, corner ? 5.4 : 4.0, corner ? 1.52 : 1.04, red, vermilion, gold);
          if (corner) m.box(u, h + 9.4, z, 2, 0.8, 2, ink, wood, gold);
        }
      }
    }
    h += wall + Math.min(24, d * 0.51 + 3) * (j + 1 === levels ? 1 : 0.57);
  }
  if (tower) {
    m.box(x, h, center, 1.5, 16, 1.5, bark, ink, gold);
    for (let n = 0; n < 5; n++) m.box(x, h + 2 + n * 2.5, center, 7 - n, 1, 7 - n, 0xb36028, bark, gold);
    m.box(x, h + 15, center, 3.4, 3, 3.4, gold);
  }
  stair(world, m, x, path.high, path.start * S, path.width, path.low,
    (path.end - path.start) * S, large || path.end - v > 28);
  if (large) {
    for (const s of [-1, 1]) {
      const u = x + s * (width / 2 + 14);
      foundation(world, m, u, base - 1.5, center + 1, 35, 36, 40);
      storey(world, m, u, base - 1.5, center + 1, 33, 30, 19, style, true, false, snow);
      flag(world, m, u - 4, base - 2.5, z + 2, red);
      lantern(world, m, x + 24 * s, base - 3, z + 5, 15);
    }
  }
}

function residence(world: Landscape, x: number, v: number, radius: number, kind: string, style: number, smoke: boolean) {
  const m = world.block(x, v), h = world.heights.ground(x, v);
  const width = radius * 1.7, depth = Math.min(37, width * 0.7);
  const y = h + 3.3, z = v * S, center = z - depth / 2, inn = kind === 'inn';
  const high = kind === 'store' || kind === 'lodge', barn = kind === 'farm' || kind === 'mill';
  const wall = inn ? 23 : high ? 24 : barn ? 17 : 19;
  foundation(world, m, x, y, center, width + 3, depth + 4, 14);
  storey(world, m, x, y, center, width, depth, wall, style, false, true, h > 255);
  if (inn) {
    m.box(x, y + wall, center, width * 0.82, 10.1, depth * 0.84, boards(world.paints, true), bark, ink);
    storey(world, m, x, y + wall + 10, center, width * 0.83, depth * 0.85, 17, 2, false, false);
  }
  const yard = boards(world.paints);
  m.box(x, h + 1, z + 4, width + 4, 2.1, 8, wood, bark, yard);
  stair(world, m, x, y, z + 7, 14, world.heights.ground(x, v + 10) + 0.1, 8);
  if (smoke || kind === 'kiln') {
    const u = x + radius * 0.55, a = y + wall + depth * 0.44;
    m.box(u, a - 7, center, 5, 15, 5, stones(world.paints));
    m.box(u, a + 7, center, 6.4, 1.8, 6.4, bark, ink, 0x33223a);
    world.chimneys.push([u, a + 9, center]);
  }
  if (kind === 'kiln') {
    m.box(x + radius * 0.58, h, z + 3, 13, 13, 12, stones(world.paints), 0x693844, 0xb76437);
    m.box(x + radius * 0.58, h + 2, z + 9.2, 8, 6, 0.6, 0xff832c, wood, gold, surface.glow);
    world.lights.push({ at: [x + radius * 0.58, h + 4, z + 10], radius: 32, kind: 'hearth' });
  } else if (kind === 'shop' || inn) {
    const tint = style === 1 ? 0x3a4867 : 0xa32a2c;
    for (let j = -2; j <= 2; j++) {
      const u = x + j * width / 6;
      const a = z + 4, b = z + 11;
      m.quad([u - width / 12, y + 15, a], [u + width / 12, y + 15, a],
        [u + width / 12, y + 12, b], [u - width / 12, y + 12, b], j % 2 ? 0xf5c67b : tint);
      m.box(u, y + 8, b, width / 6 - 0.25, 4, 0.45, banner(world.paints, tint), bark, wood);
    }
    for (const s of [-1, 1]) m.box(x + s * width * 0.42, h - 3, z + 11, 1.3, 19, 1.3, wood, bark, gold);
  } else if (barn || high) {
    for (let n = 0; n < 3; n++) {
      const u = x + radius * 0.54 + (n === 1 ? 5 : 0);
      m.box(u, y + (n === 2 ? 4 : 0), z + 4, 4.9, 4, 5.7, yard, wood, 0xe3a04a);
    }
  }
}

export function settlement(world: Landscape, site: Site) {
  const { x, v, w, kind } = site;
  switch (kind) {
    case 'lodge': case 'farm':
      residence(world, x, v, w, kind, kind === 'farm' ? 3 : site.name === '山口驿' ? 0 : 2, true);
      break;
    case 'keep': hall(world, x, v, 138, 56, 3, 0); break;
    case 'tower': hall(world, x, v, 36, 31, 3, 0); break;
    case 'shrine':
      hall(world, x, v, 64, 36, 2, 1);
      torii(world, x - 3, world.heights.approaches.find(p => p.x === x)!.end + 5, 13);
      break;
    case 'academy':
      hall(world, x, v, 78, 43, 2, 2);
      for (const s of [-1, 1]) residence(world, x + s * 52, v + 2, 15, 'shop', 2, false);
      break;
  }
}

function pagoda(world: Landscape) {
  const x = 994, v = 288, z = v * S, m = world.block(x, v);
  let h = world.heights.ground(x, v) + 9;
  foundation(world, m, x, h, z, 42, 42, 20);
  for (let level = 0; level < 5; level++) {
    const width = 31 - 2.65 * level;
    if (level) m.box(x, h - 12, z, width - 0.4, 12.1, width - 0.4, boards(world.paints, true), bark, ink);
    storey(world, m, x, h, z, width, width, 17, 1, true, !level);
    h += 28 - level * 0.42;
  }
  const top = h + 5;
  m.box(x, h - 3, z, 2, 36, 2, ink, 0x975c36, gold);
  for (let i = 0; i < 9; i++) {
    const span = 10 - i * 0.81;
    m.box(x, top + i * 2.6, z, span, 1.1, span, 0xb66c30, 0x462940, gold);
  }
  m.box(x, top + 26, z, 4.5, 5, 4.5, gold, 0xea7e36, 0xfff2a6);
}

export function village(world: Landscape) {
  for (const site of sites) settlement(world, site);
  for (const [x, v, w, kind, tile, smoke] of cottages) residence(world, x, v, w, kind, tile ?? 0, !!smoke);
  hall(world, 914, 366, 153, 65, 3, 0);
  pagoda(world);
  const wall = world.block(914, 350);
  for (const sign of [-1, 1]) {
    const x = 914 + 108 * sign;
    foundation(world, wall, x, 116, 319 * S, 23, 107, 56);
    wall.box(x, 116, 319 * S, 10, 15, 99, 0xeee0ba, 0xb88676, ink);
    for (const v of [292, 343]) roof(world, wall, x, 131, v * S, 10, 38, 9, 0);
    storey(world, wall, x, 115, 365 * S, 25, 25, 20, 0, true, false);
    flag(world, wall, x - 5, 112, 377 * S, 0x982235);
  }
  torii(world, 909, 444, 16);
  torii(world, 341, 596, 13);
  for (const [x, v] of [[412, 456], [330, 513], [297, 679], [832, 456], [861, 604], [1001, 593],
    [305, 589], [373, 584], [786, 569], [1146, 625], [271, 543], [959, 651], [487, 490]]) {
    lantern(world, world.block(x, v), x, world.heights.ground(x, v), v * S, 15, 35);
  }
}
