import { mix, randomStream } from '../../spring/pixels';
import { bark, gold, ink, red, wood } from '../architecture';
import { type Vec } from './camera';
import { type Mesh, surface } from './mesh';
import { brass, iron, steel } from './miningGear';
import { outcrop, type Opening } from './outcrop';
import { SOUTH_UNIT } from './terrain';
import type { Landscape } from './world';

const curve = 11;
const span = 12.4;

// 拱圈从左侧起拱线走到右侧。每枚楔石都带内壁和磨亮的前棱，拱顶由单独的锁石咬合。
function arch(m: Mesh, x: number, h: number, z: number, nest: boolean) {
  const rand = randomStream(720);
  const rim = (i: number, r: number, front: number): Vec => {
    const a = Math.PI * i / curve;
    return [x - Math.cos(a) * r, h + 12 + Math.sin(a) * r * 0.85, z + front];
  };
  const tone = nest ? 0x777962 : 0x847989;
  for (let k = 0; k < curve; k++) {
    const key = k === (curve - 1) / 2;
    const r = key ? span - 0.8 : span, top = key ? 18.6 : 17.2;
    const f = key ? 3 : 1.8 + rand() * 0.38, b = k + 1;
    const color = mix(tone, 0xc8ab8f, key ? 0.75 : rand() * 0.35);
    const lip = mix(color, 0xffdb9a, 0.26);
    m.quad(rim(k, top, f), rim(b, top, f), rim(b, r, f), rim(k, r, f), ink);
    const i = k + 0.025, j = b - 0.025;
    m.quad(rim(i, top - 0.18, f + 0.27), rim(j, top - 0.18, f + 0.27),
      rim(j, r + 0.35, f + 0.27), rim(i, r + 0.35, f + 0.27), color, undefined, surface.crag);
    m.quad(rim(i, r + 0.35, f + 0.27), rim(j, r + 0.35, f + 0.27), rim(j, r, f), rim(i, r, f), lip);
    m.quad(rim(k, r, f), rim(b, r, f), rim(b, r, -3), rim(k, r, -3), 0x49394a);
    m.quad(rim(k, top, -9), rim(b, top, -9), rim(b, top, f), rim(k, top, f), tone, undefined, surface.crag);
    m.quad(rim(k, top, f), rim(k, r, f), rim(k, r, -3), rim(k, top, -3), iron);
    m.quad(rim(b, r, f), rim(b, top, f), rim(b, top, -3), rim(b, r, -3), iron);
  }
  for (const s of [-1, 1]) {
    for (let i = -1; i < 3; i++) {
      const w = 5.1 + rand() * 0.53;
      m.box(x + s * (span + w / 2), h + i * 4, z - 1.8, w, 4.02, 7.6, iron);
      m.box(x + s * (span - 0.23 + w / 2), h + i * 4 + 0.11, z - 1.94, w, 3.8, 8.4,
        mix(tone, 0x534153, rand() * 0.48), 0x4c4057, tone, surface.crag);
    }
  }
}

function shaft(world: Landscape, m: Mesh, x: number, h: number, z: number, active: boolean) {
  // 内侧断面比洞脸窄一点，衬砌、地面与背墙闭合。最深处只留下光线够不到的暗色。
  const end = active ? 31 : 17;
  const ring = (i: number, d: number): Vec => {
    const a = Math.PI * Math.min(1, Math.max(0, i / curve)), k = 1 - d * 0.005;
    return [x - Math.cos(a) * (span + 0.3) * k,
      h + (i < 0 || i > curve ? -4 : 12 + 10.9 * Math.sin(a)) * k, z - d];
  };
  for (let i = -1; i <= curve; i++) {
    const c = i === -1 || i === curve ? 0x564053 : 0x41334a;
    m.quad(ring(i, 0), ring(i + 1, 0), ring(i + 1, end), ring(i, end), c, undefined, surface.crag);
  }
  m.box(x, h - 5, z - end - 1, 32, 33, 3, 0x0e0e20);
  m.box(x, h + 23, z - end / 2, 34, 4.2, end - 1, 0x4f414f, iron, 0x645268, surface.crag, true);
  for (const s of [-1, 1]) m.box(x + s * 15, h - 5, z - end / 2 - 0.2, 5, 32, end - 0.44, 0x473749, iron, iron, surface.crag);
  world.root(x, z / SOUTH_UNIT - 10, 16, 15, 0.96, 0, true);
  if (!active) return;
  for (const d of [5, 14, 23]) {
    const u = x, f = z - d;
    const color = mix(0x984d35, 0x272039, d / 28);
    for (const sign of [-1, 1]) {
      const a = u + sign * (11.5 - d * 0.045);
      m.box(a, h - 2, f, 1.84, 19, 2.2, color, bark, brass);
      m.beam([a, h + 13, f], [u + sign * 6, h + 19.6, f], 2.18, 1.75, color);
      m.box(a, h + 11.3, f, 2.15, 1.2, 2.5, iron, ink, steel);
    }
    m.box(u, h + 18.5, f, 14.4, 2, 2.26, color, ink, bark, surface.solid, true);
    const lamp = u + (d === 14 ? -8.65 : 8.65);
    m.box(lamp, h + 8.2, f, 0.48, 7.9, 0.5, iron);
    m.box(lamp, h + 8.8, f, 1.52, 2.32, 1.6, d === 5 ? 0xffab43 : 0xd7702c, 0xe36528, brass, surface.glow);
    for (const y of [8.45, 11.1]) m.box(lamp, h + y, f, 2, 0.39, 2.1, iron, ink, steel);
    if (d < 20) world.lights.push({ at: [lamp, h + 10, f], radius: d === 5 ? 16 : 11 });
  }
}

function web(m: Mesh, x: number, h: number, z: number) {
  const rand = randomStream(1094);
  const spans = Array.from({ length: 13 }, () => 0.94 + rand() * 0.39);
  const at = (k: number, ring: number): Vec => {
    const t = k * Math.PI * 2 / spans.length, r = ring / 5 * spans[k % spans.length];
    return [x + 2 + 16 * Math.cos(t) * r, h + 11 + 13.5 * Math.sin(t) * r, z + 1 + 2.8 * r * r];
  };
  for (let i = 0; i < spans.length; i++) {
    for (let j = 1; j <= 5; j++) {
      m.beam(at(i, j - 1), at(i, j), 0.23, 0.23, 0xc2c6da);
      if (j === 5 && i % 2 === 0) continue;
      const a = at(i, j), b = at(i + 1, j);
      const middle: Vec = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.43, (a[2] + b[2]) / 2];
      m.beam(a, middle, 0.18, 0.21, 0x9ea6bd);
      m.beam(middle, b, 0.18, 0.21, 0x8a98b4);
    }
  }
  for (const s of [-1, 1]) {
    m.box(x + s * 3, h + 9, z - 5, 1.6, 1.3, 1.1, 0xff4531, red, red, surface.glow);
    m.box(x + s * 5, h + 8.6, z - 5, 0.84, 0.71, 1, 0xc63943, red, red, surface.glow);
  }
}

// 封山古道、蛛巢和矿口共用洞体，各自保留封门、蛛网和木支架。
export function tunnel(world: Landscape, x: number, v: number, kind: Opening) {
  const h = world.heights.ground(x, v), z = v * SOUTH_UNIT;
  const m = world.block(x, v);
  outcrop(world, x, h, z, kind);
  shaft(world, m, x, h, z, kind === 'mine' || kind === 'silver');
  arch(m, x, h, z, kind === 'nest');
  if (kind === 'nest') web(m, x, h, z);
  if (kind === 'pass') {
    for (let i = -3; i <= 3; i++) {
      const top = 22 - i * i * 0.46;
      m.box(x + i * 3.2, h - 2, z + 0.5, 1.35, top + 3, 1.83, 0x574c60, ink, steel);
    }
    for (const offset of [3, 13]) m.box(x, h + offset, z + 1, 25, 1.51, 2.1, wood, bark, brass);
    m.box(x, h + 6.8, z + 2.58, 4.6, 10, 1.4, 0xffd885, bark, gold);
    m.box(x, h + 8, z + 3.4, 1.23, 7.37, 0.4, red);
    for (const d of [10, 13]) m.box(x, h + d, z + 3.53, 3.2, 0.92, 0.4, red);
  }
}
