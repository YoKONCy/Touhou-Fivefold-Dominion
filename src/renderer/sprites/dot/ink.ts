import { frost, gold, light, palette, type Loom, type Ramp } from './loom';
import { nib } from './brush';

export { frost, ink, gold, skin, red, ice, blue, jade, rose, navy, silk, plum, bronze, violet, mist, light, palette, type Art, type Loom, type Ramp } from './loom';
export { nib, knot, fist, gem, flower, shoes } from './brush';
export { spark, trail, scatter, prayerLight } from './glints';
export type { Motion } from './motion';

// 各色阶以有色暗线起笔。最亮一级只留给金属、发丝折光和眼神光。
export const soot = palette('211933 302849 4b4065 685886 9c89b3 d5c4da');
export const raven = palette('191939 2e2754 443a76 5f58a2 9595d8 cacffa');
export const pearl = palette('453967 786da3 a6a4d2 d7daf1 fff6ee ffffff');
export const steel = palette('26335a 455889 738cb3 afc9df e3f9ff ffffff');
export const sky = palette('2b3073 3852a8 407fd0 5bb8f2 90eaff ebffff');
export const pine = palette('163a4f 175965 237f79 42af82 92dc90 efffb4');
export const mint = palette('235673 278599 38c6bd 7cf2cd c5ffee f2ffff');
export const leaf = palette('27434a 3c6949 68a247 9bcd45 cfee79 fffdb4');
export const wheat = palette('883845 b65a37 e79142 ffc558 ffe497 fff5cf');
export const copper = palette('59233b 8d3b38 ca613a ee9a4a ffd879 fff1cd');
export const bark = palette('43203b 6b3640 994d3d c2784e e8aa68 ffe4a5');
export const flame = palette('86214a b42b40 e14629 ff812e ffc949 fff4a1');
export const coral = palette('752142 b33550 e45260 ff8281 ffb99f ffe6c1');
export const sakura = palette('70214f a63a68 e3628e ff94a7 ffc3c2 ffe9db');
export const iris = palette('402557 643786 8a55b1 b985de e3b0fc fff0ff');
export const lilac = palette('3c295f 604889 9071bb b198e5 dccaff fff3ff');
export const dusk = palette('421733 6b2546 99344b c6525a ff8879 ffc398');
export const clay = palette('542437 8c3634 c85639 ef8950 ffb773 ffe3ac');

export const rad = Math.PI / 180;
export type XY = [number, number];

// 沿关节轴向下笔，两端分别给出半宽，留下完整暗面、亮面和一条反光。
export function tube(p: Loom, c: Ramp, x: number, y: number, u: number, v: number, start: number, end = start, shade = 0) {
  const dx = u - x, dy = v - y;
  const d = Math.hypot(dx, dy);
  if (d < 0.5) return;
  const a = dy / d, b = -dx / d;
  const s = a + b * 0.6 < 0 ? 1 : -1;
  const l = a * start * s, t = b * start * s, r = a * end * s, h = b * end * s;
  p.shape(c[0], c[2 - shade], x - l, y - t, x + l, y + t, u + r, v + h, u - r, v - h);
  if (start + end < 3) return;
  p.fill(c[3 - shade], x + l * 0.72, y + t * 0.72, u + r * 0.7, v + h * 0.7, u, v, x - l * 0.12, y - t * 0.12);
  p.line(c[1], x - l * 0.72, y - t * 0.72, u - r * 0.7, v - h * 0.7);
  if (d > 8 && !shade) p.line(c[4], x + l * 0.58 + dx * 0.14, y + t * 0.58 + dy * 0.14,
    x + l * 0.42 + dx * 0.43, y + t * 0.42 + dy * 0.43);
}

export function stud(p: Loom, x: number, y: number, c: Ramp = gold, r = 2) {
  p.oval(c[0], x, y, r);
  p.oval(c[2], x, y, r - 1);
  p.dot(c[4], x, y - 1, x - 1, y);
  if (r > 2) p.dot(c[3], x, y, x + 1, y);
}

// 空心金属环保留内缘，转角不擦除环内的头发和地形。
export function hoop(p: Loom, x: number, y: number, rx: number, ry: number, c: Ramp, width = 2, from = 0, to = 360) {
  const count = Math.max(5, Math.ceil((to - from) / 9));
  for (let row = 0; row <= width; row++) {
    const points: number[] = [];
    for (let i = 0; i <= count; i++) {
      const a = (from + (to - from) * i / count) * rad;
      points.push(x + (rx - row) * Math.cos(a), y + (ry - Math.min(row, ry * 0.5)) * Math.sin(a));
    }
    p.line(c[row === 0 || row === width ? 0 : row === 1 ? 3 : 2], ...points);
  }
  if (width > 1 && from <= 200 && to >= 256) {
    const a = (rx - 1), b = ry - 1;
    p.line(c[4], x - a * 0.94, y - b * 0.34, x - a * 0.72, y - b * 0.7, x - a * 0.25, y - b * 0.96);
  }
}

export function shard(p: Loom, c: Ramp, x: number, y: number, dx: number, dy: number, half: number) {
  const d = Math.hypot(dx, dy) || 1, u = dy * half / d, v = -dx * half / d;
  const a = nib(p, x, y);
  a.b(c[0], c[2], 0, 0, dx * 0.28 + u, dy * 0.28 + v, dx, dy, dx * 0.35 - u, dy * 0.35 - v);
  a.f(c[3], 0, 0, dx * 0.28 + u * 0.7, dy * 0.28 + v * 0.7, dx * 0.87, dy * 0.87);
  a.l(c[4], dx * 0.13, dy * 0.13, dx * 0.65, dy * 0.65);
}

export function wisp(p: Loom, c: Ramp, x: number, y: number, lean: number, size = 1) {
  const u = lean + Math.round(Math.sin(p.motion.phase + x) * 2);
  const a = nib(p, x, y);
  a.b(c[0], c[2], -4 * size, -2 * size, -5 * size, -6 * size, -3 * size, -5 * size, u, -14 * size, u + 1, -8 * size,
    3 * size, -10 * size, 5 * size, -5 * size, 4 * size, -2 * size, 1 * size, 0, -2 * size, 0);
  a.f(c[3], -3 * size, -2 * size, -3 * size, -5 * size, -1 * size, -4 * size, u * 0.7, -9 * size, 3 * size, -4 * size, 2 * size, -1 * size);
  a.l(light(c[4]), -size, -size, 0, -4 * size, size, -2 * size);
  a.d(light(frost), 0, -2 * size);
}

export function chain(p: Loom, x: number, y: number, u: number, v: number, dip: number, metal: Ramp = steel) {
  const n = Math.max(3, Math.ceil((Math.hypot(u - x, v - y) + Math.abs(dip) * 1.35) / 4));
  let a = x, b = y;
  for (let i = 1; i <= n; i++) {
    const t = i / n, xx = x + (u - x) * t, yy = y + (v - y) * t + 4 * t * (1 - t) * dip;
    p.line(metal[0], a, b - 1, xx, yy - 1);
    p.line(metal[0], a, b + 1, xx, yy + 1);
    p.line(metal[2], a, b, xx, yy);
    if (i % 2) p.oval(metal[0], xx, yy, 2, 1);
    p.dot(metal[4], xx - 1, yy - 1, xx, yy - 1);
    a = xx; b = yy;
  }
}
