import { bridge } from '../relief';
import { smooth } from '../../../strategy/regions';
import type { Camera, Vec } from './camera';
import { paperLantern } from './joinery';
import { wheel } from './miningGear';
import { type Mesh } from './mesh';
import { SOUTH_UNIT } from './terrain';

const ink = 0x382233, harness = 0x583138, brass = 0xe49a4a, linen = 0xffe2a1;
const bay = 0xa3472a, mane = 0x44212b, brown = 0x73302b, flank = 0xcd6031, ginger = 0xeb8c44;
const fur = [brown, bay, flank, ginger];
type Point = (forward: number, height: number, side: number) => Vec;
type Section = [forward: number, height: number, side: number, depth: number, width: number];

// 沿脊线收放截面。肩、腰、后臀和颈部各自有厚度，马鬃与鞍毯覆在外面。
function loft(m: Mesh, at: Point, rings: Section[], colors: number[], sides = 8) {
  let previous: Vec[] | undefined;
  for (let i = 0; i < rings.length; i++) {
    const a = rings[Math.max(0, i - 1)], b = rings[Math.min(rings.length - 1, i + 1)];
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const [x, y, z, depth, width] = rings[i];
    const ring: Vec[] = [];
    for (let j = 0; j < sides; j++) {
      const phi = (j + 0.5) * Math.PI * 2 / sides;
      const r = depth * Math.cos(phi);
      ring.push(at(x - Math.sin(angle) * r, y + Math.cos(angle) * r, z + width * Math.sin(phi)));
    }
    if (previous) {
      for (let j = 0; j < sides; j++) {
        const k = (j + 1) % sides;
        const light = 0.5 + 0.49 * Math.cos((j + 1) * Math.PI * 2 / sides);
        m.quad(previous[j], ring[j], ring[k], previous[k], colors[Math.floor(light * colors.length)]);
      }
    }
    previous = ring;
  }
}

// 四拍常步。落地期间蹄子相对桥板静止，离地后从后方摆回下一步落点。
function horse(m: Mesh, at: Point, floor: (x: number) => number, walked: number) {
  const phase = walked / 22, wave = Math.sin(phase * Math.PI * 2);
  const bob = Math.cos(phase * Math.PI * 4) * 0.46;
  const hip = floor(11) + 17.6 + bob, shoulder = floor(25) + 18.1 + bob;
  const head = shoulder + 11.6 + wave * 0.87;
  const middle = (hip + shoulder) / 2;
  for (const side of [-1, 1]) {
    for (const front of [false, true]) {
      const offset = phase + (front ? 0.25 : 0) + (side > 0 ? 0.5 : 0), t = offset - Math.floor(offset);
      const air = Math.max(0, t * 2 - 1), lift = Math.sin(Math.PI * air);
      const x = front ? 25 : 11, y = front ? shoulder : hip, z = side * 2.75;
      const hoof = x + (front ? 1 : -1) + 5.5 - t * 22 + 22 * smooth(0, 1, air);
      const bottom = floor(hoof) + lift * 3.1;
      const knee = (x + hoof) / 2 + (front ? 1 : -1) * (1.1 + lift * 2.6);
      const bend = (bottom + y) * 0.5 + 1.35;
      loft(m, at, [[x, y + 2.1, z, 0, 0], [x, y - 0.7, z, 3.33, 2.02],
        [knee, bend + 0.3, z, 1.32, 1.23], [knee, bend - 1.2, z, 1, 0.89],
        [hoof - 0.5, bottom + 2.8, z, 0.77, 0.83]], fur, 6);
      m.beam(at(hoof - 0.5, bottom + 3.8, z), at(hoof, bottom + 1.1, z), 1.5, 1.7, linen);
      m.beam(at(hoof - 1.3, bottom + 0.88, z), at(hoof + 2, bottom + 0.68, z), 2.35, 1.46, ink, harness);
    }
  }
  loft(m, at, [[5.3, hip, 0, 0, 0], [6.8, hip, 0, 4.1, 3.7], [10.5, hip, 0, 6.74, 5],
    [15, middle, 0, 6.08, 4.96], [20, middle - 0.34, 0, 6.34, 5.37],
    [25, shoulder, 0, 6.86, 5], [29, shoulder, 0, 4.5, 2.84], [30.5, shoulder + 1, 0, 0, 0]], fur);
  loft(m, at, [[22.5, shoulder, 0, 5.1, 4.48], [25, shoulder + 5.1, 0, 5.2, 3.94],
    [28.5, head - 2, 0, 3.93, 2.94], [30, head + 1.2, 0, 3.41, 2.26]], fur);
  loft(m, at, [[27, head, 0, 0, 0], [30, head + 0.5, 0, 3.87, 3.24],
    [33.4, head - 0.6, 0, 3.95, 3.0], [37, head - 3.4, 0, 2.6, 2.29],
    [39.9, head - 5.79, 0, 2, 2.12], [41, head - 6.4, 0, 0, 0]], fur);
  loft(m, at, [[8.1, hip + 4.2, 0, 0, 0], [5.4, hip + 2, 0, 1.86, 1.15],
    [3.46, hip - 3, wave, 2, 1.44], [0.2, hip - 8.7, wave * 2.4, 1.3, 0.93],
    [-2.47, hip - 11 + wave, wave * 3, 0, 0]], [ink, mane, 0x672c29], 6);
  loft(m, at, [[17, middle + 5, 0, 0, 0], [21.5, shoulder + 7, 0, 1.41, 1.48],
    [26.1, head + 0.72, 0, 1.73, 1.88], [30, head + 3.8, 0, 0, 0]], [ink, mane, 0x78312c], 6);
  for (let j = 0; j < 4; j++) {
    const x = 22.6 + j * 1.6, y = shoulder + 7.2 + j * 1.98;
    m.beam(at(x, y, 0), at(x - 3.8, y - 1.9 + wave * 0.38, 0.5), 1.8, 1.35, mane, brown);
  }
  loft(m, at, [[13.4, middle, 0, 7.12, 5.54], [22, middle, 0, 7.47, 5.82]],
    [0x21243b, 0x27606a, 0x2b7c79, 0x54a994]);
  for (const side of [-1, 1]) {
    const z = side * 5.49;
    const tuft = side * 1.9;
    loft(m, at, [[30.2, head + 2.1, tuft, 1.3, 0.93], [30.4, head + 4.1, tuft, 1.02, 0.94],
      [29.6, head + 6.9, tuft * 1.35, 0, 0]], [mane, bay, ginger], 5);
    m.beam(at(33, head + 0.7, side * 2.99), at(34.6, head, side * 2.99), 0.86, 1.43, ink, ink);
    m.box(...at(34, head + 0.52, side * 3.42), 0.54, 0.54, 0.54, linen);
    m.beam(at(31.3, head + 4.3, side * 2.4), at(32, head - 3.8, side * 3.16), 0.71, 0.8, ink);
    m.beam(at(32, head - 2.6, side * 3), at(39, head - 5.3, side * 2.33), 0.64, 0.8, harness);
    m.beam(at(37, head - 1.2, side * 2.4), at(39, head - 6.5, side * 2.21), 0.78, 0.73, brass);
    m.beam(at(22.2, shoulder + 6, side * 3.5), at(27, shoulder, z), 1.5, 1.5, 0xb72427, 0xff5431);
    m.box(...at(26.5, shoulder, z), 1.7, 1.7, 1.5, brass, brass, linen);
    m.beam(at(14, middle - 1.2, z), at(22, middle - 1.2, z), 0.77, 0.64, brass);
    m.beam(at(17, middle + 3.3, z), at(19, middle + 3.3, z), 1.12, 4, 0xba2b26, brass);
    m.box(...at(18, middle + 2.9, z * 1.09), 1, 1, 0.7, linen);
    m.beam(at(32, head - 2.6, side * 3.2), at(17, middle + 3, side * 6.3), 0.48, 0.63, ink);
  }
  m.beam(at(33.6, head + 3.6, 0), at(39.8, head - 3.1, 0), 1.24, 0.9, linen);
  return middle;
}

// 车篷的横弓、布面和内衬围成半圆筒。两端收口深浅不同，车尾露出绑好的行李。
function carriage(m: Mesh, at: Point, axis: Vec, walked: number, shake: number, back: number, chest: number) {
  const board: Point = (x, y, z) => at(x, back + y + (x + 21) * shake, z);
  const bow = (x: number, i: number, r = 9.55) => {
    const a = i * Math.PI / 12;
    return board(x, 26.6 + Math.sin(a) * r, Math.cos(a) * r);
  };
  const wood = 0x9b4629, amber = 0xda7535;
  m.beam(board(-36, 11, 0), board(-4.8, 11, 0), 17.8, 2.44, harness, amber);
  m.beam(board(-21, 8.24, -12), board(-21, 8.24, 12), 2.48, 2.15, ink, brown);
  for (const s of [-1, 1]) {
    wheel(m, board(-21, 8.24, s * 10.8), [axis[0] * s, 0, axis[2] * s], 8.32, 1.9, true, -s * walked / 8.32);
    for (let j = 0; j < 3; j++) {
      const y = 13.1 + j * 2.82;
      m.beam(board(-36.4, y, s * 8.5), board(-4.8, y, s * 8.5), 1.2, 2.62,
        j === 2 ? wood : 0x783627, j === 2 ? brass : amber);
      const end = s === 1 ? -5 : -36;
      m.beam(board(end, y, -8), board(end, y, 8), 1.2, 2.62, wood, amber);
    }
    for (const x of [-34, -22, -10]) {
      m.beam(board(x, 11, s * 9.1), board(x, 20.85, s * 9.1), 1.4, 1.43, harness, brass);
      m.box(...board(x, 17.4, s * 9.85), 0.98, 0.98, 0.85, brass);
    }
    m.beam(board(-37, 22.98, s * 9), board(-14, 22.98, s * 9), 1.15, 7.9, 0x1c3a53, linen);
    m.beam(board(-37, 21.4, s * 9.56), board(-14, 21.4, s * 9.56), 0.47, 0.8, 0x489696, brass);
    m.beam(board(-8, 12.6, s * 7.64), at(27, chest - 1.5, 6.35 * s), 1.08, 1.26, ink, brass);
    m.beam(board(-4, 24, 2.3 * s), at(17, chest + 3, 6.3 * s), 0.46, 0.53, ink);
  }
  const cloth = [0x9b5339, 0xd08c4f, 0xfbc978, 0xffdf95, 0xffe7a8, 0xffefbd];
  for (let i = 0; i < 12; i++) {
    const color = cloth[Math.min(i, 11 - i)];
    m.quad(bow(-14, i), bow(-37, i), bow(-37, i + 1), bow(-14, i + 1), color);
    for (const x of [-37, -26, -15]) {
      m.quad(bow(x + 1, i, 9.76), bow(x, i, 9.76), bow(x, i + 1, 9.76), bow(x + 1, i + 1, 9.76), wood);
    }
    for (const x of [-37, -14]) {
      m.quad(bow(x, i), bow(x, i, 8.25), bow(x, i + 1, 8.25), bow(x, i + 1), amber);
    }
    m.quad(bow(-35.6, i, 8.68), bow(-35.6, i + 1, 8.68),
      board(-35.6, 19.3, Math.cos((i + 1) * Math.PI / 12) * 8.68),
      board(-35.6, 19.3, Math.cos(i * Math.PI / 12) * 8.68), i % 2 ? 0x372336 : 0x462a3c);
  }
  for (const z of [-4.3, 3.5]) {
    m.beam(board(-37, 21.9, z), board(-29, 21.9, z), 6.4, 5.2, z < 0 ? 0x955036 : 0x335e62, 0xd19254);
    m.beam(board(-37.12, 19, z), board(-37.12, 24.7, z), 0.73, 0.7, brass);
  }
  // 车夫的斗笠、蓑衣和手上的缰绳各自跟随车轴，悬灯固定在外侧的车辕。
  m.beam(board(-10, 20, 0), board(-10.7, 25.3, 0), 6, 5.8, 0x26535d, 0x41827a);
  m.beam(board(-10.7, 27, 0), board(-8, 26.8, 0), 4.3, 4.5, 0xb56839, mane);
  for (const s of [-1, 1]) {
    m.beam(board(-11.6, 28.8, s), board(-12.2, 25.15, s), 2.4, 2.35, ink);
    m.beam(board(-10.2, 24.3, 2.9 * s), board(-4.35, 23.3, 2.2 * s), 1.9, 2, 0x235364, 0x41887d);
    m.box(...board(-4, 23.5, 2.25 * s), 1.4, 1.3, 1.36, 0xe99855);
  }
  const hat = (i: number, r: number, y: number) =>
    board(-10 + Math.cos(i * Math.PI / 6) * r, y, Math.sin(i * Math.PI / 6) * r);
  for (let i = 0; i < 12; i++) {
    m.quad(hat(i, 6.3, 28.24), hat(i + 1, 6.3, 28.24), hat(i + 1, 0, 33.2), hat(i, 0, 33.2),
      i % 2 ? 0xe69642 : 0xf8ba61);
    m.quad(hat(i, 6.3, 27.65), hat(i + 1, 6.3, 27.65), hat(i + 1, 6.3, 28.3), hat(i, 6.3, 28.3), harness);
  }
  m.beam(board(-6, 16, 8.5), board(-6, 23.7, 10.3), 0.81, 0.87, ink);
  m.beam(board(-6, 23.6, 10.3), board(-6, 23.6, 12.2), 0.65, 0.77, wood, brass);
  paperLantern(m, ...board(-6, 19.9, 12.2), 0.84);
}

// 车马沿实际桥轴行进。在两端先收步再折返，车体和马匹共用转弯方向，近远两轮各自参与投影。
export function caravan(m: Mesh, c: Camera, time: number) {
  const period = 36, leg = period / 2;
  const clock = time + 8.8, t = clock % leg, lap = Math.floor(clock / leg);
  const east = lap % 2 === 0;
  const start = bridge.left - 56, end = bridge.right + 56;
  const turn = 1.65, run = leg - turn, coast = 1;
  const u = Math.min(run, t);
  const travel = u < coast ? u * u / (2 * coast) : u > run - coast
    ? run - coast - (run - u) ** 2 / (2 * coast) : u - coast * 0.5;
  const fraction = travel / (run - coast);
  const x = start + (end - start) * (east ? fraction : 1 - fraction);
  const z = bridge.axis(x) * SOUTH_UNIT;
  const here = c.at(x, z / SOUTH_UNIT, 17), radius = 79 * here.scale;
  if (here.depth < c.near || here.u < -radius || here.u > c.width + radius ||
      here.v < -radius || here.v > c.height + radius) return;
  const slope = (bridge.axis(bridge.right) - bridge.axis(bridge.left)) * SOUTH_UNIT / (bridge.right - bridge.left);
  const swing = smooth(run, leg, t);
  const angle = Math.atan(slope) + Math.PI * ((east ? 0 : 1) + swing);
  const a = Math.cos(angle), b = Math.sin(angle);
  const at: Point = (along, h, side) => [x + along * a - side * b, h, z + along * b + side * a];
  const ground = (n: number) => c.land.walk(x + n * a, (z + n * b) / SOUTH_UNIT);
  const walked = Math.hypot(end - start, (end - start) * slope) * (lap + fraction);
  const y = ground(-21);
  const grade = Math.min(0.4, Math.max(-0.4, (ground(-6) - ground(-36)) / 30));
  const chest = horse(m, at, ground, walked + (lap + swing) * 22);
  carriage(m, at, [-b, 0, a], walked, grade, y, chest);
}
