import { Ink, mix, randomStream } from '../../spring/pixels';
import { wagonPosition } from '../../../strategy/mineTrack';
import { bark, gold, ink, wood } from '../architecture';
import { type Vec } from './camera';
import { boards } from './materials';
import { type Mesh, slice, surface } from './mesh';
import { brass, iron, oreHeap, steel, wheel } from './miningGear';
import { bendEnd, railGrade, railHead as head, trackPoint, type Pit } from './quarry';
import { SOUTH_UNIT } from './terrain';
import type { Landscape } from './world';

const gauge = 4.25;
type Point = (distance: number, across: number, height: number) => Vec;

// 在卸矿直段停放漏斗车。底架按轨道切线定向，轮缘贴轨，车厢上宽下窄。
function wagon(world: Landscape, m: Mesh, at: Point, p: Pit, distance: number) {
  const radius = 2.18, axle = head + radius, floor = axle + 1.58, rim = floor + 6.7;
  const ironwork = world.block(p.x, p.v, 'detail');
  const planks = slice(boards(world.paints), 0, 0.14, 1, 0.63);
  const { dx, dz } = trackPoint(p, distance);
  const corner = (i: number, j: number, y: number) => {
    const t = (y - floor) / (rim - floor);
    return at(distance + (6.6 + t * 2.25) * i, (4.4 + t * 2.05) * j, y);
  };
  for (const s of [-1, 1]) {
    const d = distance + s * 5.2;
    m.beam(at(d, -5.6, axle), at(d, 5.6, axle), 1.08, 1.08, ink, steel);
    for (const sign of [-1, 1]) {
      wheel(m, at(d, gauge * sign, axle), [dz * sign, 0, -dx * sign], radius, 1.34);
      m.beam(corner(s, sign, floor), corner(s, sign, rim), 1.08, 1.02, iron, steel);
      m.beam(at(d, sign * 2.8, axle), at(d, sign * 2.8, floor), 1.6, 1.7, bark, brass);
      for (const y of [floor + 0.8, rim - 1.1]) {
        const [x, h, z] = corner(1.02 * s, 1.1 * sign, y);
        ironwork.box(x, h, z, 0.54, 0.45, 0.52, brass, brass, gold);
      }
    }
    m.beam(at(distance - 9.8, s * 2.9, floor - 0.2), at(distance + 9.8, s * 2.9, floor - 0.2), 1.6, 1.56, iron, 0x736078);
    m.beam(at(distance + s * 9.4, -5.3, floor), at(distance + s * 9.4, 5.3, floor), 1.2, 1, bark, wood);
    m.quad(corner(s, s, rim), corner(-s, s, rim), corner(-s, s, floor), corner(s, s, floor), planks);
    m.quad(corner(s, -s, rim), corner(s, s, rim), corner(s, s, floor), corner(s, -s, floor), planks);
    for (const y of [floor + 0.28, rim]) {
      m.beam(corner(-s, s, y), corner(s, s, y), 0.85, 0.92, iron, steel);
      m.beam(corner(s, -s, y), corner(s, s, y), 0.85, 0.92, iron, steel);
    }
    m.beam(corner(0, s, floor), corner(0, s, rim), 0.95, 0.85, iron, steel);
  }
  m.beam(at(distance - 7, 0, floor + 3), at(distance + 7, 0, floor + 3), 9.3, 5.6, ink);
  const pile = at(distance, 0, rim - 1.16);
  oreHeap(m, pile, 6.65, 4.37, p.snow, 1842);
  world.root(pile[0], pile[2] / SOUTH_UNIT, 14, 6.2, 0.67);
}

// 银矿外缘是支在岩坡上的木栈台。墩脚分别落地，靠山端的斜撑收短。
function trestle(world: Landscape, m: Mesh, at: Point, start: number, end: number) {
  const spans = Math.ceil((end - start) / 10.4), span = (end - start) / spans;
  const deck = boards(world.paints);
  for (let k = 0; k <= spans; k++) {
    const d = start + k * span;
    for (const s of [-1, 1]) {
      const [x, h, z] = at(d, 7.2 * s, -0.4);
      const ground = world.heights.ground(x, z / SOUTH_UNIT);
      m.box(x, ground - 2.5, z, 2.7, Math.max(2, h + 2.7 - ground), 2.7, bark, 0x512839, wood);
      if (h - ground > 3) {
        m.box(x, ground - 2.8, z, 4.2, 4.2, 4.2, iron, ink, 0x81716d);
        m.beam([x, Math.max(ground, h - 12), z], at(d, -7 * s, -1.5), 1.45, 1.4, bark, wood);
      }
      if (k === spans) continue;
      m.beam(at(d, s * 7.2, -1.2), at(d + span, s * 7.2, -1.2), 2.55, 2.5, bark, wood);
      if (h - ground > 6) m.beam([x, Math.max(ground, h - 13), z], at(d + span, s * 7, -1.8), 1.6, 1.62, wood, 0xc57946);
    }
    m.beam(at(d, -9.6, -0.72), at(d, 9.6, -0.72), 1.7, 1.83, wood);
    if (k === spans) break;
    const back = at(d, -9.2, 0.44), front = at(d, 9.2, 0.44);
    m.quad(back, front, at(d + span, 9.2, 0.44), at(d + span, -9.2, 0.44), deck);
    for (const s of [-1, 1]) m.beam(at(d, s * 9.2, -0.08), at(d + span, s * 9.2, -0.08), 0.9, 1.35, bark, wood);
    if (k >= 1) {
      const rail = (t: number, h: number) => at(t, 8.92, h);
      m.beam(rail(d, -0.5), rail(d, 5.6), 1.1, 1.25, bark, wood);
      m.beam(rail(d, 4.6), rail(d + span, 4.6), 1.16, 0.9, wood, 0xcb7947);
      if (k === spans - 1) m.beam(rail(d + span, -0.5), rail(d + span, 5.6), 1.1, 1.25, bark, wood);
    }
  }
}

export function railway(world: Landscape, p: Pit) {
  const m = world.block(p.x, p.v), detail = world.block(p.x, p.v, 'detail');
  const h = world.heights.ground(p.x, p.v), random = randomStream(2176 + p.x);
  const at: Point = (distance, across, height) => {
    const { x, z, dx } = trackPoint(p, distance, across);
    return [p.x + x, h + railGrade(p, z + across * dx) + height, p.v * SOUTH_UNIT + z];
  };
  const ballast = world.paints.get('碎石道床', () => {
    const art = new Ink(48, 64);
    const rng = randomStream(72503);
    art.rect(0, 0, 48, 64, 0x473947);
    for (let i = 0; i < 480; i++) {
      const x = rng() * 48, y = rng() * 64;
      const c = mix(0x423749, 0xac8471, rng() * 0.9);
      art.oval(x, y, rng() * 1.9 + 0.3, rng() * 0.81 + 0.4, c);
      art.dot(x, y - 1, mix(c, 0xe8c28e, rng() * 0.51));
    }
    return art;
  });
  const start = -27, end = bendEnd(p) + p.siding, n = Math.ceil((end - start) / 3.87);
  const step = (end - start) / n;
  if (p.snow) trestle(world, m, at, 1.2, end + 3.8);
  const edges = Array.from({ length: n + 1 }, () => 8.1 + random() * 1.1);
  for (let j = 0; j <= n; j++) {
    const a = start + step * j, b = a + step;
    const tie = mix(0x452438, 0xa66542, 0.25 + random() * 0.52);
    const shade = a < 0 ? Math.max(0.27, 1 + a / 35) : 1;
    const lit = (c: number) => mix(0x131325, c, shade);
    m.beam(at(a, -6.85 - random(), 0.93), at(a, 6.85 + random(), 0.93), 1.95, 1.02, lit(bark), lit(tie));
    if (j === n) break;
    if (!p.snow || a < 2) {
      const patch = slice(ballast, 0, (j % 6) / 6, 1, (j % 6 + 1) / 6);
      const y = 0.56;
      m.quad(at(a, -edges[j], y), at(a, edges[j], y), at(b, edges[j + 1], y), at(b, -edges[j + 1], y),
        patch, [0, 1, 0], surface.path, lit(0xffffff));
      for (const s of [-1, 1]) {
        const u = s * edges[j], t = s * edges[j + 1];
        m.quad(at(a, u, y), at(b, t, y), at(b, t * 1.17, -0.53), at(a, u * 1.17, -0.53), patch, [0, 1, 0]);
        if (a > 1) {
          const [x, , z] = at(a + random(), u + s * random(), 0);
          detail.box(x, world.heights.ground(x, z / SOUTH_UNIT) - 0.2, z, 0.4 + random(), 0.55, 0.7, iron, ink, steel);
        }
      }
    }
    for (const s of [-1, 1]) {
      const u = s * gauge;
      // 每段在同一个横截面处相接，不用互相穿插的直梁拼弧形轨顶。
      const rail = (d: number, r: number, y: number) => at(d, u + r, y);
      m.quad(rail(a, -0.53, head), rail(a, 0.53, head), rail(b, 0.53, head), rail(b, -0.53, head), lit(0xb8a79c));
      for (const edge of [-1, 1]) {
        const k = 0.53 * edge;
        m.quad(rail(a, k, head), rail(b, k, head), rail(b, k, 1.34), rail(a, k, 1.34), lit(iron),
          [edge * trackPoint(p, a).dz, 0, -edge * trackPoint(p, a).dx]);
      }
      const [x, y, z] = at(a, u + s * 0.94, 1.38);
      detail.box(x, y, z, 0.56, 0.33, 0.56, ink, iron, lit(steel));
    }
  }
  if (!p.snow) {
    const edge = edges[n];
    m.quad(at(end, -edge, 0.56), at(end, edge, 0.56), at(end + 2.2, edge, -0.44), at(end + 2.2, -edge, -0.44),
      slice(ballast, 0, 0.33, 1, 0.43));
  }
  wagon(world, m, at, p, wagonPosition(p));
  for (const s of [-1, 1]) {
    const x = s * gauge;
    m.beam(at(end, x, 0.5), at(end, x, 6), 1.75, 1.6, bark, brass);
    m.beam(at(end - 4.6, x, head), at(end, x, 5.2), 1.2, 1.2, wood);
  }
  m.beam(at(end, -7, 4.8), at(end, 7, 4.8), 2.1, 2.4, wood, 0xd79656);
}
