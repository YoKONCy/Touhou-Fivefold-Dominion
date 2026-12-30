import { Ink, mix, randomStream } from '../../spring/pixels';
import { bark, gold, ink, wood } from '../architecture';
import type { Vec } from './camera';
import { lantern, roof } from './joinery';
import { boards } from './materials';
import { type Mesh, type PaintBox, slice, surface } from './mesh';
import { brass, iron, ore, oreHeap, steel, wheel } from './miningGear';
import { boulder } from './outcrop';
import type { Pit } from './quarry';
import { railway } from './railway';
import { SOUTH_UNIT } from './terrain';
import { tunnel } from './tunnel';
import type { Landscape } from './world';

function grain(box: PaintBox) {
  return box.get('矿井老杉木', () => {
    const p = new Ink(12, 64), rand = randomStream(6028);
    for (let i = 0; i < 12; i++) {
      const c = i === 0 ? 0xe19654 : i > 9 ? 0x552035 : mix(0x6c2d36, 0xcf6d32, 0.24 + rand() * 0.52);
      p.rect(i, 0, 1, 64, c);
      for (let j = 0; j < 5; j++) p.rect(i, 3 + rand() * 60, 1, 1 + rand() * 8, mix(c, ink, 0.09 + rand() * 0.29));
    }
    return p;
  });
}

function insignia(box: PaintBox, snow: boolean) {
  return box.get('矿镐纹.' + snow, () => {
    const p = new Ink(36, 26);
    p.rect(0, 0, 36, 26, ink);
    p.rect(1, 1, 34, 24, brass);
    p.rect(2, 2, 32, 22, snow ? 0x253461 : 0x73263b);
    for (const u of [3, 31]) {
      for (const v of [3, 21]) p.rect(u, v, 2, 2, 0xffda78);
    }
    for (const s of [-1, 1]) {
      for (const d of [-1, 0, 1]) {
        p.line(18 - s * 9 + d, 20, 18 + s * 6 + d, 8, d > 0 ? 0xbc7131 : gold);
        p.line(18 + s * 2 + d, 5, 18 + s * 9 + d, 11, d > 0 ? 0xffe696 : 0xffb03d);
      }
      p.line(18 + s * 9, 11, 18 + s * 10, 14, 0xffce65);
      p.line(18 + s * 2, 5, 18, 5, 0xffe7ab);
    }
    return p;
  });
}

function entrance(world: Landscape, p: Pit, x: number, h: number, z: number) {
  const m = world.block(x, p.v), detail = world.block(x, p.v, 'detail'), post = grain(world.paints);
  for (const s of [-1, 1]) {
    const u = x + s * 15.4;
    m.box(u, h - 2, z + 4.3, 6.4, 5.4, 6.3, 0x665568, iron, 0xb28773, surface.crag);
    m.box(u, h + 3.1, z + 4.4, 4.6, 22.8, 4.8, post, bark, wood);
    for (const y of [3.4, 6, 19.7, 23]) {
      m.box(u, h + y, z + 4.4, 5, 1.25, 5.12, iron, ink, steel);
      for (const dx of [-1.5, 1.5]) detail.box(u + dx, h + y + 0.31, z + 7, 0.65, 0.63, 0.44, brass, brass, gold);
    }
    m.beam([u, h + 16.2, z + 5.1], [x + s * 7.7, h + 25.9, z + 5.1], 2.4, 2.08, bark, 0xb4623c);
    m.beam([u, h + 18.6, z + 5.4], [x + s * 21.1, h + 26.1, z + 5.4], 2.8, 2.3, wood, brass);
    m.box(u, h + 24.4, z + 3.3, 6, 2.6, 11.7, wood, bark, brass);
    const light = x + s * 19.2;
    m.box(light, h + 24.5, z + 8.6, 1.6, 1.38, 6.3, bark, wood, brass);
    m.box(light, h + 21, z + 10, 0.55, 4.8, 0.55, ink);
    lantern(world, m, light, h + 16.73, z + 10, 0, 29);
    world.root(u, (z + 5) / SOUTH_UNIT, 7, 4.6, 0.87);
  }
  m.box(x, h + 25.3, z + 5.7, 44, 3.7, 5.8, slice(boards(world.paints), 0, 0, 1, 0.25), bark, brass, surface.solid, true);
  for (let j = -5; j <= 5; j++) {
    m.box(x + j * 3.9, h + 28.55, z + 0.12, 1.37, 1.89, 21.3, brass, bark, wood, surface.solid, true);
  }
  m.box(x, h + 25.55, z + 9.7, 8.42, 1.48, 5.34, bark, wood, brass);
  m.box(x, h + 19.75, z + 12.5, 13.4, 8.96, 1.43, insignia(world.paints, p.snow), bark, gold, surface.solid, true);
  roof(world, m, x, h + 29.7, z + 0.15, 24.4, 12, 8, 3, false, p.snow);
}

function bucket(m: Mesh, x: number, h: number, z: number) {
  const rim = (i: number, y: number, r: number): Vec => {
    const a = i * Math.PI / 5;
    return [x + r * Math.sin(a), h + y, z + r * Math.cos(a)];
  };
  for (let i = 0; i < 10; i++) {
    for (const [bottom, r, top, u, color] of [[0, 2.57, 0.6, 2.6, iron], [0.6, 2.6, 4.4, 3.36, i % 2 ? wood : 0xbd6034], [4.4, 3.36, 5.1, 3.41, iron]]) {
      m.quad(rim(i, top, u), rim(i + 1, top, u), rim(i + 1, bottom, r), rim(i, bottom, r), color);
    }
    m.quad([x, h + 4.87, z], [x, h + 4.87, z], rim(i + 1, 5.1, 3.41), rim(i, 5.1, 3.41), ink);
    m.quad(rim(i, 0, 2.57), rim(i + 1, 0, 2.57), [x, h, z], [x, h, z], bark);
  }
  for (const s of [-1, 1]) m.beam([x + 3.3 * s, h + 4.5, z], [x, h + 8, z], 0.56, 0.56, steel);
}

function hoist(world: Landscape, p: Pit, h: number, z: number) {
  const x = p.x - 39, pivot = z + 5, m = world.block(x, p.v);
  const detail = world.block(x, p.v, 'detail'), post = grain(world.paints);
  const timber = boards(world.paints), dark = boards(world.paints, true);
  world.root(x, pivot / SOUTH_UNIT, 17, 11, 0.67);
  for (const s of [-1, 1]) {
    const u = x + s * 8.4;
    for (const k of [-1, 1]) {
      const f = pivot + k * 5.8;
      m.box(u, h - 4, f, 4.64, 7.42, 4.75, 0x656074, iron, 0xad8a72, surface.crag);
      m.box(u, h + 2.92, f, 2.85, 51, 2.84, post, bark, wood);
      for (const y of [4, 20, 39.5, 50.2]) {
        m.box(u, h + y, f, 3.24, 1.63, 3.27, iron, ink, steel);
        if (k > 0) detail.box(u, h + y + 0.35, f + 1.62, 0.82, 0.75, 0.5, brass, brass, gold);
      }
    }
    m.beam([u, h + 4.1, pivot + 5], [u, h + 20.86, pivot - 5], 1.8, 1.96, wood, brass);
    m.beam([u, h + 21.1, pivot - 5], [u, h + 39.3, pivot + 5], 1.8, 1.91, wood, brass);
    m.beam([u, h + 6, pivot - 5], [x - 8 * s, h + 21, pivot - 5], 1.75, 1.91, bark, wood);
    m.beam([u, h + 20.6, pivot - 5], [x - 8 * s, h + 39.3, pivot - 5], 1.88, 2.2, bark, wood);
    m.box(x, h + 20.2, pivot + s * 5.8, 20.4, 2.24, 2.4, bark, wood, brass);
    m.box(x, h + 51.7, pivot + s * 5.8, 22.5, 2.45, 3.16, wood, bark, brass);
    m.box(u, h + 50.8, pivot, 3.5, 2.31, 16.4, bark, wood, brass);
    m.box(u, h + 39.4, pivot, 3.7, 2.8, 17.8, bark, wood, brass);
  }
  m.box(x, h + 40.62, pivot, 24.5, 2, 17.6, wood, bark, timber, surface.solid, true);
  m.box(x, h + 42.6, pivot - 2.3, 14, 9.5, 6.3, dark, dark, bark);
  for (let j = -3; j <= 3; j++) m.box(x + j * 3.54, h + 42.3, pivot + 8, 1, 4.8, 1, bark, wood, gold);
  m.box(x, h + 46.6, pivot + 8, 23.7, 1.04, 1.43, wood, bark, brass);
  roof(world, m, x, h + 54, pivot, 15.5, 12.4, 9.3, 0, false, p.snow);

  // 主轴穿过横梁，钢索由卷筒引向上轮，再从另一侧垂到吊斗的提耳。
  const front = pivot + 11.22, r = 6.4;
  m.box(x, h + 29.1, pivot + 5.62, 18, 3.25, 2.54, wood, bark, brass);
  m.box(x, h + 29.25, pivot + 8.35, 2.81, 2.8, 6.47, iron, ink, steel);
  wheel(m, [x, h + 30.65, front], [0, 0, 1], r, 1.82, true);
  m.beam([x - r, h + 30.65, front], [x - 4.3, h + 7.8, pivot + 2.2], 0.54, 0.59, ink, steel);
  m.beam([x + r, h + 30.65, front], [x + r, h + 17, front], 0.52, 0.58, ink, steel);
  bucket(m, x + r, h + 9, front);
  ore(m, [x + r, h + 13.88, front], p.snow, 1.36, 7183);
  for (const s of [-1, 1]) {
    m.box(x + s * 5.2, h - 2, pivot + 1, 1.6, 9.9, 4, bark, ink, wood);
    wheel(m, [x + 4.7 * s, h + 7, pivot + 1], [s, 0, 0], 3.4, 0.89, true);
  }
  for (let i = -5; i <= 5; i++) {
    m.box(x + 0.79 * i, h + 4.72, pivot + 1, 0.8, 4.56, 4.56, i % 2 ? 0x945235 : 0xb87a42, bark, brass);
  }
  const u = x - 10.38;
  for (const k of [-1, 1]) detail.box(u, h - 1.65, pivot + k * 2.7, 0.79, 45.2, 0.9, wood, bark, brass);
  for (let i = 0; i < 14; i++) detail.box(u - 0.1, h + 1.93 + i * 3.03, pivot, 0.84, 0.73, 6.17, bark, wood, brass);
}

export function mine(world: Landscape, p: Pit) {
  const { x, v, snow } = p, h = world.heights.ground(x, v), z = v * SOUTH_UNIT;
  tunnel(world, x, v, snow ? 'silver' : 'mine');
  entrance(world, p, x, h, z);
  hoist(world, p, h, z);
  railway(world, p);
  const rand = randomStream(31211), m = world.block(x, v), detail = world.block(x, v, 'detail');
  const base = (u: number, w: number): Vec => [x + u, world.heights.ground(x + u, v + w / SOUTH_UNIT), z + w];
  // 卸料处放置带箍的木箱，碎石从洞脚向外渐疏，轨道前不放高物件。
  const pile = base(snow ? 21 : 27, snow ? 8 : 13);
  oreHeap(m, pile, 7.1, 5.2, snow, 729);
  world.root(pile[0], pile[2] / SOUTH_UNIT, 11.9, 6.17, 0.82);
  for (let j = 0; j < 20; j++) {
    const r = 0.64 + rand() * 1.7, u = (j % 2 ? 1 : -1) * (10.6 + rand() * 9);
    const pt = base(u, 7.2 + rand() * (snow ? 3 : 10));
    boulder(detail, ...pt, r, r * 0.76, r * 0.84, j + 235);
  }
  for (const [u, w] of [[-24.2, 5.8], [-23.3, 12.2]]) {
    const [a, y, b] = base(u, w);
    m.box(a, y - 1, b, 7.5, 6.92, 5.6, boards(world.paints), bark, boards(world.paints, true));
    for (const s of [-1, 1]) m.box(a + s * 2.7, y - 1, b, 0.67, 7.17, 5.97, iron, ink, steel);
  }
}
