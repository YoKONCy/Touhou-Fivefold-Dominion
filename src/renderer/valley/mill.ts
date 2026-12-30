import { mix } from '../spring/pixels';
import { FineInk } from './fineInk';
import type { Point } from '../spring/pixels';
import { lantern } from './bridge';
import { project, seed, waterLevel, WIDTH } from './relief';
import { SURFACE, type Scene } from './paint';

const dark = 0x392631, timber = 0x834329, sun = 0xffba61;
export const wheelOrigin: Point = [32, 32];
const immersion = 20;
const pitch = Math.PI / 6;

// 水轮外侧在主流中，轴穿过木栈道插入磨坊。倒影留给河水材质随水流错动。
export function millRace(scene: Scene) {
  const v = 595, x = 592, water = project(v, waterLevel(v)), y = water - immersion;
  scene.wheels.push([x, y]);
  const rand = seed(841);
  for (let j = -10; j < 44; j++) {
    for (let u = -25; u < 44; u++) {
      const i = (water + j) * WIDTH + x + u;
      if (scene.material[i] !== SURFACE.water) continue;
      const d = ((u - 10 - Math.sin(j * 1.6) * 4 - rand() * 2) / 28) ** 2 + ((j - 8) / 35) ** 2;
      const tint = j > 4 && rand() < 0.16 ? 0xa89a65 : 0x152d43;
      scene.picture.data[i] = mix(scene.picture.data[i] & 0xffffff, tint, (1 - d) * 0.78) | 0xff000000;
    }
  }
  const p = new FineInk(64, 49);
  for (const a of [17, 37]) {
    p.oval(a, 43, 7, 2, 0x75b9b0);
    p.oval(a, 43, 5, 1, 0x24374c);
    p.rect(a - 3, 12, 6, 31, dark);
    p.rect(a - 2, 13, 3, 24, timber);
    p.rect(a - 2, 13, 1, 20, 0xc0783d);
    for (const b of [18, 35, 40]) p.rect(a - 3, b, 6, 2, 0x37323c);
  }
  for (let k = 0; k <= 3; k++) {
    p.line(17, 40 - k, 36, 18 - k, k === 3 ? 0xbb7442 : dark);
    p.line(16, 18 - k, 38, 36 - k, k === 3 ? 0xa65b30 : dark);
  }
  p.rect(11, 12, 46, 5, dark);
  p.rect(11, 13, 45, 2, timber);
  for (let i = 0; i < 10; i++) {
    p.rect(11 + i * 5, 5, 5, 7, i % 3 === 0 ? 0xb16533 : 0x98502e);
    p.rect(11 + i * 5, 5, 1, 7, 0x653232);
    p.rect(11 + i * 5, 11, 4, 1, sun);
  }
  // 横梁、栏柱与磨坊一侧的传动轴。
  for (const u of [13, 27, 41]) {
    p.rect(u, 0, 3, 13, dark);
    p.rect(u, 1, 1, 10, 0xc9793b);
    p.rect(u, 0, 3, 1, sun);
  }
  p.rect(13, 2, 30, 2, 0x642f29);
  p.rect(13, 2, 30, 1, 0xe49748);
  for (let k = -3; k <= 4; k++) p.line(0, 23 + k, 37, 13 + k, k === -3 ? sun : k < 0 ? timber : dark);
  scene.place(p, x, v + 4, 0, 43, false, water);
  const lamp = new FineInk(15, 27);
  lantern(lamp, 7, 24, 10);
  scene.place(lamp, x + 26, v + 5, 7, 24, false, water - 32);
  scene.lamps.push({ x: x + 26, y: water - 45, size: 18 });
}

// 圆周映射为斜椭圆。轮叶在两片轮圈之间跨接，前轮圈压在榫头上。
export function waterWheel(angle: number) {
  const [x, y] = wheelOrigin, p = new FineInk(72, 66);
  const point = (a: number, r: number, z: number): Point => [
    x + Math.cos(a) * r * 0.7 + z, y + (Math.sin(a) + Math.cos(a) * 0.22) * r - z * 0.31,
  ];
  function face(z: number) {
    const cx = x + z, cy = y - z * 0.31;
    for (let i = 0; i < 12; i++) {
      const a = i * pitch + angle;
      for (let k = -2; k <= 2; k += 0.5) {
        const offset = k * 0.071;
        const [u, v] = point(a + offset, 20, z);
        const [h, j] = point(a + 3 * offset, 5, z);
        p.line(h, j, u, v, Math.abs(k) >= 1.5 || z ? dark : k === -1 ? 0xe09349 : timber);
      }
    }
    // 轮缘的高光固定在朝阳面，木钉随轮圈走。
    for (let i = 0; i < 400; i++) {
      const a = i * Math.PI / 200;
      const light = z ? 0.12 : 0.5 - Math.sin(a + 0.8) * 0.5;
      for (let r = 18; r <= 22; r += 0.35) {
        const c = r < 19 || r > 21.4 ? dark : mix(0x65312b, r > 20.3 ? sun : 0xc0672f, light);
        p.rect(...point(a, r, z), 0.5, 0.5, c);
      }
    }
    for (let i = 0; i < 12; i++) {
      const [u, v] = point(i * pitch + angle, 20, z);
      p.rect(u, v, 2, 2, dark);
      p.dot(u, v, z ? 0x895437 : 0xf6c37a);
    }
    p.oval(cx, cy, 5, 7, dark);
    p.oval(cx, cy - 1, 4, 5, 0xbb6532);
    p.oval(cx - 1, cy, 3, 4, 0x503038);
    p.oval(cx - 2, cy - 1, 2, 3, 0x91634b);
    p.rect(cx - 3, cy - 3, 2, 2, sun);
  }
  face(11);
  for (let i = 0; i < 12; i++) {
    const a = i * pitch + angle;
    const edge = point(a, 25, 0), back = point(a, 25, 12);
    const light = 0.5 - Math.sin(a + 0.5) * 0.5;
    p.poly([point(a, 19, 0), point(a, 19, 12), back, edge], mix(0x402331, 0xb86d38, light));
    p.line(...edge, ...back, mix(0x694536, 0xffce79, light));
    p.line(...edge, ...point(a, 20, 0), 0x432837);
    if (edge[0] < x - 6 && edge[1] > y + 7) {
      const [u, v] = edge;
      p.line(u - 1, v, u + 6, v - 2, 0x75c9bf);
      p.rect(u, v + 1, 1, 4, 0xc8f4d8);
    }
  }
  face(0);
  // 水线将叶片切开。水珠从下游侧抛出，紧贴轮叶处的水沫最亮。
  const { data, width } = p.paper;
  for (let j = 10; j < immersion; j += 0.5) {
    for (let u = x - 21; u <= x + 24; u += 0.5) {
      const k = ((y + j) * width + u) * 2;
      if (!data[k]) continue;
      data[k] = mix(data[k] & 0xffffff, 0x133846, (j - 10) * 0.069) | 0xff000000;
    }
  }
  data.fill(0, (y + immersion) * 2 * width);
  for (let i = 0; i < 44; i++) {
    const t = (angle / pitch + i * 0.618) % 1;
    const u = x + Math.cos(i * 4.87) * 13 - t * 10;
    const v = y + immersion - 2 + t * 9 + Math.sin(i * 3.56) * 2;
    p.rect(u, v, 1 + (i % 4), 1, i % 3 ? 0xa4e3cd : 0xfff3c5);
    if (i % 3 === 0) p.dot(x - 10 - 11 * t, v - 5 - 8 * Math.sin(t * Math.PI), 0xd0f4da);
  }
  return p;
}
