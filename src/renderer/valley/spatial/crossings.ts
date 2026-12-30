import { bark, gold, ink, red, vermilion, wood } from '../architecture';
import type { Vec } from './camera';
import { lantern } from './joinery';
import { boards, stones } from './materials';
import { slice, surface } from './mesh';
import { axis, crossings, SOUTH_UNIT as S, type Crossing } from './terrain';
import type { Landscape } from './world';

function span(world: Landscape, p: Crossing) {
  const m = world.block(p.x, p.v), cord = p.kind === 'rope';
  const count = cord ? 32 : 48, beam = cord ? 0x5a3640 : 0x832333;
  const width = p.width * S, stone = stones(world.paints), plank = boards(world.paints);
  const at = (index: number, h: number, dz: number): Vec => {
    const x = p.x + (2 * index / count - 1) * p.span;
    return [x, world.heights.deck(p, x) + h, axis(p, x) * S + dz];
  };
  for (let j = 0; j < count; j++) {
    const strip = slice(plank, 0, (j % 8) / 8, 1, (j % 8 + 1) / 8);
    m.quad(at(j + 1, 0, -width), at(j + 1, 0, width), at(j, 0, width), at(j, 0, -width),
      strip, undefined, surface.path);
    for (const sign of [-1, 1]) {
      const z = sign * (width - 0.85), c = cord ? 0xd5a561 : vermilion;
      const droop = (i: number) => cord ? 15 - Math.sin(i * Math.PI / count) * 6 : 10;
      m.beam(at(j, -1.7, z), at(j + 1, -1.7, z), cord ? 1.7 : 3.2, cord ? 2.6 : 4.2, beam, 0xe78337);
      m.beam(at(j, droop(j), z), at(j + 1, droop(j + 1), z), cord ? 1.3 : 1.9, 1.5, c, cord ? 0xeccd80 : gold);
      if (!cord) {
        m.beam(at(j, 3.4, z), at(j + 1, 3.4, z), 1.2, 1.3, red, 0xe84b27);
        m.beam(at(j, 7.1, z), at(j + 1, 7.1, z), 1.1, 1.1, red, 0xff8731);
        m.beam(at(j, -1.5, z * 0.36), at(j + 1, -1.5, z * 0.36), 2.5, 3, bark);
      }
    }
    m.quad(at(j, -1.3, -width), at(j + 1, -1.3, -width), at(j + 1, -1.3, width), at(j, -1.3, width),
      bark, [0, -1, 0]);
  }
  for (const sign of [-1, 1]) {
    const z = sign * (width - 0.85);
    for (let j = 0; j <= count; j++) {
      const [x, y, u] = at(j, 0, z), end = j === 0 || j === count;
      if (cord) {
        const r = end ? 4 : 0.84;
        m.box(x, y - (end ? 7 : 2.5), u, r, end ? 27 : 17.5 - Math.sin(j * Math.PI / count) * 6, r, end ? wood : 0xd3a158, bark, gold);
        if (end) lantern(world, m, x, y + 21, u);
        continue;
      }
      if (j % 4 !== 0) {
        m.box(x, y, u, 0.87, 9.9, 1.1, red, bark, gold);
        continue;
      }
      m.box(x, y - 3.2, u, 2.6, 16, 2.8, vermilion, beam, gold);
      m.box(x, y + 11, u, 3, 1.3, 3, ink, bark, gold);
      m.box(x, y + 12.5, u, 1.9, 1.8, 1.9, gold);
      if (j % 12 === 0) lantern(world, m, x, y, u, 20, 32);
    }
  }

  if (cord) return;
  // 朱桥下分三跨。桥墩在河床扎根，拱梁随桥面起伏，并在每跨两端落回承台。
  for (const j of [0, 16, 32, 48]) {
    const [x, y, z] = at(j, 0, 0);
    const cap = j === 0 || j === 48 ? y - 3 : 56;
    m.box(x, 30, z, 13.6, cap - 30, 2 * width + 3, stone);
    m.box(x, cap - 2, z, 16, 2.6, 2 * width + 6, 0x494252, ink, 0xb39278);
    for (const d of [-0.86, -0.3, 0.3, 0.86]) {
      if (y - cap <= 4) continue;
      m.box(x, cap, z + width * d, 4, y - cap - 1, 4, red, bark, gold);
      for (const s of [-1, 1]) {
        m.beam([x, cap + 4, z + width * d], at(j + 2.5 * s, -3, width * d), 2.4, 3.4, wood, red);
      }
    }
    if (y - cap > 4) m.box(x, y - 6, z, 9, 3.7, 2 * width + 5, beam, bark, vermilion);
  }
  for (let j = 0; j < count; j++) {
    const arch = (n: number, sign: number) => at(n, -5 - Math.cos(n * Math.PI / 16) ** 2 * 19, sign * (width - 3));
    for (const s of [-1, 1]) {
      const a = arch(j, s), b = arch(j + 1, s);
      m.beam(a, b, 3.3, 3.6, 0x972937, vermilion);
      if (j % 2 === 0) m.beam(a, at(j, -2, s * (width - 3)), 1.9, 2, red);
    }
  }
}

export function bridges(world: Landscape) {
  for (const p of crossings) {
    if (p.kind !== 'ford') {
      span(world, p);
      continue;
    }
    const m = world.block(p.x, p.v), stone = stones(world.paints, true);
    for (let i = -36; i <= 36; i++) {
      const x = p.x + i * p.span / 36, v = axis(p, x);
      if (world.heights.bank(x, v) > 7) continue;
      const h = world.heights.deck(p, x);
      for (const j of [-1, 0, 1]) {
        const high = h - 0.36 * Math.abs(j);
        const z = v * S + j * 8.4 + Math.sin(i * 73 + j) * 1.3;
        m.box(x + Math.sin(j * 1.5), -6, z, 5.35, high + 6, 8.2, 0x43505c, 0x30374d,
          slice(stone, j * 0.2 + 0.25, 0, j * 0.2 + 0.46, 0.48), surface.path);
      }
    }
  }
}
