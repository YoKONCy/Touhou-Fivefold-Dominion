import { mix, randomStream } from '../../spring/pixels';
import { bark, gold, ink, wood } from '../architecture';
import { add, type Vec } from './camera';
import type { Mesh } from './mesh';
import { boulder } from './outcrop';

export const iron = 0x3a3549, steel = 0x93838a, brass = 0xde9447;

// 车轮和井架滑轮沿各自的轴心生成，两面的轮缘都包住辐条。
export function wheel(m: Mesh, center: Vec, axis: Vec, r: number, thickness: number, pulley = false, angle = 0) {
  const n = pulley ? 16 : 12, half = thickness / 2;
  const at = (i: number, radius: number, side: number): Vec => {
    const a = Math.PI * 2 * i / n + angle, d = Math.cos(a) * radius;
    return add(add(center, axis, side), [axis[2] * d, Math.sin(a) * radius, -axis[0] * d]);
  };
  for (let i = 0; i < n; i++) {
    const next = i + 1, inside = r * (pulley ? 0.79 : 0.68);
    m.quad(at(i, r, half), at(next, r, half), at(next, r, -half), at(i, r, -half), pulley ? bark : iron);
    m.quad(at(next, inside, half), at(i, inside, half), at(i, inside, -half), at(next, inside, -half), ink);
    for (const side of [-1, 1]) {
      const z = side * half, normal: Vec = [side * axis[0], 0, side * axis[2]];
      const ring = pulley ? mix(wood, brass, i % 2 ? 0.4 : 0.26) : mix(iron, steel, 0.35);
      m.quad(at(i, r, z), at(next, r, z), at(next, inside, z), at(i, inside, z), ring, normal);
      if (pulley || side === 1) {
        m.quad(at(i, r, z * 1.05), at(next, r, z * 1.05), at(next, r * 0.93, z * 1.05),
          at(i, r * 0.93, z * 1.05), pulley ? brass : steel, normal);
      }
    }
    if (i < n / 2 && i % 2 === 0) {
      m.beam(at(i, inside + 0.17, 0), at(i + n / 2, inside + 0.17, 0), thickness * 0.68, r * 0.18,
        pulley ? wood : iron, pulley ? brass : steel);
    }
  }
  m.beam(add(center, axis, -half - 0.18), add(center, axis, half + 0.18), r * 0.63, r * 0.63, iron, steel);
  m.beam(add(center, axis, half), add(center, axis, half + 0.39), r * 0.36, r * 0.36, brass, gold);
}

// 蓝铜矿和银矿沿着原石断面露出短晶簇。亮部只占晶棱和尖端。
export function ore(m: Mesh, origin: Vec, silver: boolean, scale: number, seed: number) {
  const rand = randomStream(seed * 4201);
  const colors = silver ? [0x505379, 0x7a99ba, 0xbad6ea, 0xfff9e5] : [0x203c57, 0x246473, 0x39b7ba, 0xa6f4d1];
  for (let j = -1; j <= 1; j++) {
    const r = (j ? 0.45 : 0.65) * scale;
    const root = add(origin, [j * r * 1.45, -0.68 * scale, -rand() * r]);
    const top = add(root, [j * r, r * (2.1 + rand()), r * (0.6 + rand())]);
    const point = add(top, [j * r * 0.34, r * 1.05, 0.43 * r]);
    const edge = (i: number): Vec => [Math.sin(i * 1.257) * r, 0, Math.cos(i * 1.257) * r];
    for (let i = 0; i < 5; i++) {
      const a = edge(i), b = edge(i + 1);
      const c = [2, 1, 0, 2, 1][i];
      m.quad(add(top, a), add(top, b), add(root, b), add(root, a), colors[c]);
      m.quad(point, point, add(top, b), add(top, a), colors[c + 1]);
    }
  }
}

export function oreHeap(m: Mesh, origin: Vec, width: number, depth: number, silver: boolean, seed: number) {
  const rand = randomStream(seed);
  for (let i = 0; i < 10; i++) {
    const angle = i * Math.PI / 4;
    const spread = i < 8 ? 0.67 : 0.21;
    const r = depth * (0.36 + rand() * 0.17);
    const point = add(origin, [Math.sin(angle) * spread * width, (1 - spread) * r * 0.73, Math.cos(angle) * spread * depth]);
    boulder(m, ...point, r * 1.28, r * 1.16, r, seed + i);
    if (i === 1 || i === 7 || i === 8) ore(m, add(point, [0, r * 0.96, r * 0.27]), silver, r * 0.53, seed + i);
  }
}
