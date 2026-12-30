import { mix } from '../../spring/pixels';
import { FineInk } from '../fineInk';
import { bark, gable, gold, ink, red, tileSets, vermilion, wood } from '../architecture';
import { banner, boards, facade, rearWall, shingles, stones } from './materials';
import { type Mesh, slice, surface, WHITE } from './mesh';
import { SOUTH_UNIT, stairCount } from './terrain';
import { type Vec } from './camera';
import type { Landscape } from './world';

export function lantern(world: Landscape, m: Mesh, x: number, y: number, z: number, pole = 0, radius = 32) {
  if (pole > 0) {
    world.root(x, z / SOUTH_UNIT, 9, 6, 0.53);
    m.box(x, y - 2, z, 5, 4, 5, 0x484056, 0x362b43, 0xb0967f);
    m.box(x, y, z, 1.8, pole, 1.8, wood, bark);
    y += pole;
  }
  paperLantern(m, x, y, z, 1, pole > 0);
  world.lights.push({ at: [x, y, z], radius });
}

// 同一盏纸灯用于屋檐、街灯和随军提灯。动态灯不登记到常驻光源中。
export function paperLantern(m: Mesh, x: number, y: number, z: number, size: number, fixed = false) {
  // 纸灯两端收口，细竹篾压住暖亮的纸胎。暗色箍环也会切开水里的倒影。
  const ring = (i: number, h: number, r: number): Vec => {
    const angle = (i - 0.5) * Math.PI / 4;
    return [x + Math.sin(angle) * r * size, y + h * size, z + Math.cos(angle) * r * size];
  };
  for (let i = 0; i < 8; i++) {
    const paper = i % 4 === 0 ? 0xffe993 : i % 2 ? 0xffad47 : 0xf8752a;
    const band = (a: number, r: number, b: number, s: number, color: number, lit = false) =>
      m.quad(ring(i, a, r), ring(i + 1, a, r), ring(i + 1, b, s), ring(i, b, s),
        color, undefined, lit ? surface.glow : surface.solid);
    band(3.2, 1.61, 1.86, 2.52, 0xed612b, true);
    band(1.86, 2.52, 0.20, 2.85, paper, true);
    band(0.20, 2.85, -0.17, 2.85, 0xb94629);
    band(-0.17, 2.85, -1.86, 2.52, paper, true);
    band(-1.86, 2.52, -3.2, 1.61, 0xe44724, true);
  }
  const brim = (fixed ? 6.4 : 4.1) * size;
  m.box(x, y - 4.1 * size, z, 3.7 * size, size, 3.7 * size, ink, bark, gold, surface.solid, true);
  m.box(x, y + 3.1 * size, z, brim, size, brim, bark, ink, 0xc37a3c);
  m.box(x, y + 4.1 * size, z, 3.3 * size, 1.1 * size, 3.3 * size, ink, ink, 0xd99446);
  if (!fixed) {
    m.box(x, y - 5.2 * size, z, 0.9 * size, 1.3 * size, 0.9 * size, gold);
    const tassel = (u: number, v: number): Vec => [x + u * size, y + v * size, z];
    m.quad(tassel(-0.45, -5.1), tassel(0.45, -5.1), tassel(1.25, -8.2), tassel(-0.65, -8.2),
      vermilion, [0, 0, 1], surface.fabric, WHITE, 0.34);
  }
}

// 屋面从短正脊向四边展开。下缘反翘，翼角比中段挑得更高；每一坡都有独立的檐底、垂脊和瓦当。
export function roof(world: Landscape, m: Mesh, x: number, y: number, z: number, rx: number, rz: number,
                     rise: number, style: number, formal = false, snow = false) {
  world.heights.registerRoof(x, z, rx, rz, y, rise);
  const ridge = Math.max(0.6, rx - rz * (formal ? 0.82 : 0.66));
  const palette = tileSets[style], trim = formal ? 0xe39d4e : palette[3];
  const endLift = Math.min(formal ? 7 : 4, rise * 0.33);
  for (let side = 0; side < 4; side++) {
    const along = side % 2 === 0, sign = side > 1 ? -1 : 1;
    const paint = shingles(world.paints, style, along && rx > 34, snow);
    const at = (u: number, t: number, dy = 0): Vec => {
      const extent = (u - 0.5) * 2;
      const w = ridge + (rx - ridge) * t;
      const dx = along ? extent * w : w;
      const dz = along ? rz * t : -extent * rz * t;
      const lift = endLift * Math.pow(Math.abs(extent), 3.5) * t * t;
      const h = y + rise * Math.pow(1 - t, style === 3 ? 1.12 : 1.64) + lift;
      return [x + sign * dx, h + dy, z + sign * dz];
    };
    const segments = along ? 10 : 6, rows = 5;
    for (let col = 0; col < segments; col++) {
      const u = col / segments, r = (col + 1) / segments;
      for (let j = 0; j < rows; j++) {
        const t = j / rows, b = (j + 1) / rows;
        m.quad(at(u, t), at(r, t), at(r, b), at(u, b), slice(paint, u, t, r, b));
      }
      m.quad(at(u, 1), at(r, 1), at(r, 1, -1.6), at(u, 1, -1.6), palette[0]);
      m.quad(at(u, 1, -1.5), at(r, 1, -1.5), at(r, 1, -2.2), at(u, 1, -2.2), trim);
      m.quad(at(u, 1, -2.2), at(r, 1, -2.2), at(r, 0.61, -rise * 0.28 - 3), at(u, 0.61, -rise * 0.28 - 3), bark, [0, -1, 0]);
      const eave = at((u + r) / 2, 1, -2.4);
      if (formal || col % 2 === 0) m.box(...eave, 1, 0.8, 1, gold);
    }
    for (let row = 0; row < rows; row++) {
      const a = at(1, row / rows, 0.6), b = at(1, (row + 1) / rows, 0.6);
      m.beam(a, b, formal ? 2 : 1.5, 1.3, palette[1], formal ? trim : palette[3]);
    }
    if (formal) {
      const [u, h, w] = at(1, 1);
      m.box(u, h, w, 2.2, 3.1, 2.2, 0xa95025, 0xc7712c, gold);
      m.box(u, h + 3.1, w, 1.1, 1.2, 1.1, gold);
      m.box(u, h - 6.4, w, 0.8, 4.6, 0.8, 0xf4a833);
      m.box(u, h - 7.2, w, 1.8, 1.5, 1.8, 0xdb4c25, 0xb42924, gold);
    }
  }
  m.box(x, y + rise - 0.6, z, ridge * 2 + 6, 2.6, 3, palette[0], palette[1], snow ? 0xffefd7 : trim);
  if (formal) for (const s of [-1, 1]) {
    const u = x + s * (ridge + 1);
    m.beam([u, y + rise, z], [u + 3.8 * s, y + rise + 5, z], 2.2, 2, 0xc4752b, gold);
    m.box(u + s * 3.8, y + rise + 4.3, z, 2.2, 2.2, 2.2, gold);
  }
}

// 入母屋的破风贴在独立的三角墙上，两片短瓦坡从正面一直收进主屋面。
function pediment(world: Landscape, m: Mesh, x: number, y: number, z: number, r: number, round: boolean) {
  const h = Math.round(r * (round ? 0.52 : 0.82));
  const art = world.paints.get('破风.' + [r, round], () => {
    const p = new FineInk(2 * r + 2, h + 11);
    gable(p, r, h + 8, r, round);
    return p.paper;
  });
  const patch = shingles(world.paints, 0, false, false);
  m.quad([x - r, y + h + 8, z], [x + r + 2, y + h + 8, z], [x + r + 2, y - 3, z], [x - r, y - 3, z], art);
  const edge = (t: number, d: number): Vec => {
    const height = round ? Math.cos(t * Math.PI / 2) ** 2 : (1 - Math.abs(t)) ** 1.36;
    return [x + r * t, y + h * height + 4.35, z - d];
  };
  for (let i = -5; i < 5; i++) {
    const a = i / 5, b = (i + 1) / 5;
    m.quad(edge(a, r), edge(b, r), edge(b, 0.1), edge(a, 0.1), slice(patch, (a + 1) / 2, 0, (b + 1) / 2, 0.57));
  }
  m.beam(edge(0, r), edge(0, 0), 1.6, 2, ink, gold);
}

function lintel(world: Landscape, m: Mesh, x: number, y: number, z: number, w: number, h: number, formal: boolean) {
  const span = Math.min(w * 0.46, formal ? 23 : 15);
  m.box(x, y, z, span + 3, h * 0.86, 2, ink);
  m.box(x, y + 0.9, z + 1, span, h * 0.69, 1.2, boards(world.paints, true));
  for (const s of [-1, 1]) {
    m.box(x + s * (span / 2 + 0.7), y, z + 1.8, 1.8, h * 0.84, 1.9, formal ? red : wood, bark, gold);
    m.box(x + s, y + h * 0.31, z + 1.9, 0.8, 1.8, 0.8, gold);
  }
  m.box(x, y + h * 0.71, z + 2, span + 8, 2, 4.8, bark, ink, gold);
  const t = y + h * 0.73, front = z + 3.8, length = Math.min(span * 0.61, h * 0.37);
  const a = span * 0.41;
  m.quad([x - a, t, front], [x + a, t, front], [x + a, t - length, front], [x - a, t - length, front],
    banner(world.paints, formal ? red : 0x29395f), [0, 0, 1], surface.fabric, WHITE, 0.25);
}

export function storey(world: Landscape, m: Mesh, x: number, base: number, z: number, w: number, d: number,
                       h: number, style: number, grand: boolean, door: boolean, snow = false) {
  const wall = facade(world.paints, w, h, grand ? (style === 1 ? 'vermilion' : 'white') : 'timber');
  const side = facade(world.paints, d, h, grand ? 'white' : 'timber');
  const rear = rearWall(world.paints, w, h, grand, style === 1);
  m.box(x, base, z, w, h, d, wall, side, bark, surface.glass, false, rear);
  const f = z + d / 2, beam = grand ? red : wood;
  const back = z - d / 2;
  const bays = Math.max(2, Math.round(w / (grand ? 14 : 10)));
  const sill = base + h * 0.29;
  m.box(x, sill, back - 0.65, w + 0.7, 1.1, 1.7, bark, beam, wood);
  m.box(x, base + h - 4, back - 0.95, w + 3, 1.2, 2, beam, bark, gold);
  for (let i = 1; i < bays; i++) {
    const u = x + w * (0.5 - i / bays);
    m.box(u, base, back - 0.55, grand ? 1.5 : 1, h - 2, 1.35, bark, beam, gold);
    m.box(u, base + h - 4.6, back - 1.43, 1.95, 1.58, 3.6, beam, wood, gold);
    if (!grand || i % 2 === 0) continue;
    m.beam([u, base + h - 7.5, back - 1], [u, base + h - 2.35, back - 6],
      1.3, 1.15, bark, red);
  }
  if (grand && w >= 53) {
    for (const s of [-1, 1]) {
      const u = x + s * w * (0.5 - 1 / bays);
      m.box(u, base + h - 7, back - 3, 0.5, 4.6, 0.5, bark);
      lantern(world, m, u, base + h - 8.7, back - 3.1, 0, 27);
    }
  }
  for (const s of [-1, 1]) {
    const u = x + s * (w / 2 - 0.5);
    const g = x + s * (w / 2 + 0.55);
    m.box(g, sill, z, 1.3, 1, d, ink, beam, wood);
    for (let j = 1, n = Math.ceil(d / 15); j < n; j++) {
      const at = z + d * (j / n - 0.5);
      m.box(g, base, at, 1.35, h - 2, 1.4, bark, beam, gold);
      m.box(g + s * 0.8, base + h - 4.2, at, 3.8, 1.8, 2, beam, wood, gold);
    }
    for (const v of [f, back]) {
      m.box(u, base, v, 2.4, h, 2.5, beam, bark, wood);
      m.box(u, base, v, 3.1, 2.3, 3.1, ink, bark, gold);
      m.box(u, base + h - 4, v, 3.6, 1.1, 4.2, bark, wood, gold);
      m.box(u, base + h - 3, v, 5, 1.6, 5.3, beam, bark, gold);
    }
  }
  m.box(x, base + h - 2.5, z, w + 7, 2.4, d + 7, bark, ink, 0xb86434, surface.solid, true);
  if (door) {
    lintel(world, m, x, base, f + 0.3, w, h, grand);
    for (const s of [-1, 1]) {
      if (w < 43 && s === 1) continue;
      const u = x + s * w * 0.33;
      m.box(u, base + h * 0.68, f + 3, 0.6, h * 0.27, 0.6, ink);
      lantern(world, m, u, base + h * 0.58, f + 3, 0, grand ? 40 : 29);
    }
  }
  const flare = grand ? 10 : 6;
  roof(world, m, x, base + h + 0.7, z, w / 2 + flare, d / 2 + flare,
    Math.min(d * 0.51 + 3, grand ? 24 : 19), style, grand, snow);
  if (grand && w >= 59) {
    const r = Math.round(Math.min(19, 0.21 * w));
    if (w >= 120) {
      for (const s of [-1, 1]) pediment(world, m, x + s * w * 0.24, base + h + 1, f + flare + 0.75, r, false);
    } else pediment(world, m, x, base + h + 1, f + flare + 0.75, r, true);
  }
}

export function stair(world: Landscape, m: Mesh, x: number, height: number, front: number, width: number,
                      bottom: number, length: number, formal = false) {
  const drop = height - bottom;
  if (drop <= 0.1 || length <= 0) return;
  const count = stairCount(drop, length);
  const run = length / count, rise = drop / count;
  const light = stones(world.paints, true);
  for (let j = 0; j < count; j++) {
    const y = height - j * rise, z = front + run * (j + 0.5);
    const w = width + (formal ? 3 : 1) * j / count;
    m.box(x, y - rise - 12, z, w, rise + 12, run, 0x574154, 0x533745, slice(light, 0, 0.125 * (j % 8), 1, 0.125 * (j % 8 + 1)), surface.path);
    m.box(x, y - 0.5, z + run / 2, w, 0.52, 0.65, 0xb69b88, 0xa47667, 0xf3ca93);
  }
  for (const s of [-1, 1]) {
    const a: Vec = [x + s * width / 2, height + 1, front];
    const b: Vec = [x + s * (width / 2 + 1.5), bottom + 1, front + length];
    m.beam(a, b, formal ? 2.8 : 1.8, 2.3, 0x58495a, 0xceaa82);
    if (!formal) continue;
    const uprights = Math.ceil(length / 14);
    for (let j = 0; j <= uprights; j++) {
      const t = j / uprights;
      m.box(a[0] + (b[0] - a[0]) * t, height - drop * t - 1, front + length * t, 1.7, 9.4, 1.7, red, bark, gold);
    }
    m.beam([a[0], a[1] + 6.7, a[2]], [b[0], b[1] + 6.7, b[2]], 1.9, 1.5, vermilion, gold);
  }
}

export function foundation(world: Landscape, m: Mesh, x: number, top: number, z: number, w: number, d: number, h: number) {
  world.root(x, z / SOUTH_UNIT, w / 2 + 12, (d / 2 + 12) / SOUTH_UNIT, 0.62, 0, true);
  const walls = stones(world.paints);
  const strips = Math.max(1, Math.round(w / 64));
  for (let k = 0; k < strips; k++) {
    const u = x + (k + 0.5 - strips / 2) * w / strips;
    m.box(u, top - h, z, w / strips, h - 1.4, d, walls, walls, 0x423346);
  }
  m.box(x, top - 1.4, z, w + 1.8, 1.4, d + 1.8, 0x675064, 0x45384c, mix(0x928080, gold, 0.13));
}
