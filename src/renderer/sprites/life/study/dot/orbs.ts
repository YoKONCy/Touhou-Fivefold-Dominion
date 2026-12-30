import { type Loom, gold as g, red as r, rose as a, silk as w, violet as v, frost } from '../../../dot/loom';
import { nib } from '../../../dot/brush';
import { shide } from './festival';
import { spark, scatter } from '../../../dot/glints';

// 大小两种阴阳玉分别用于浮游炮和巨炮。弧线沿整像素边界走，反光分三阶。
export function orb(p: Loom, x: number, y: number, size: number) {
  const q = size - 1,
    rad = q / 2;
  // 反向采样阴阳两面，绕球心旋转纹样，反光仍固定在左上方。
  const m = p.motion;
  const t = m.idle || m.moving ? m.phase : m.attack(-0.2, -0.4, 1.7, 3.5, 4.8, 5.6, 6, 6.2) + m.hit(-0.4, -0.65, -0.35, -0.1)
    + m.guard(0.24, 1.12, 2.52, 4.17, 5.58, 6.18);
  const spin = (m.view - 1) * Math.PI / 4;
  const cos = Math.cos(t), sin = Math.sin(t);
  const along = Math.cos(spin), across = Math.sin(spin);
  p.oval(a[0], x, y, size);
  for (let j = -q; j <= q; j++)
    for (let i = -q; i <= q; i++) {
      const d = j * j + i * i;
      if (d > (q + 0.25) ** 2) continue;
      // 阴阳纹贴在球面上，转过侧面时能看见纹样绕过球缘。
      const face = spin ? i * along + Math.sqrt(Math.max(0, q * q - d)) * across : i;
      const u = face * cos + j * sin, v = -face * sin + j * cos;
      const sun = u >= 0 ? u * u + (v - rad) ** 2 > rad ** 2 : u * u + (v + rad) ** 2 <= rad ** 2;
      const sheen = i + j;
      const c = sun ? a : w;
      let step = sun ? 2 : 4;
      if (sheen > q * 0.8 || d > (q - 1) ** 2) step = sun ? 1 : 2;
      else if (sheen > q * 0.4 || d > (q - 2) ** 2) step = sun ? 1 : 3;
      else if (sheen < -q * 0.51) step = sun ? 3 : 4;
      if (d > (q - 1) ** 2 && sheen > 0) step = sun ? 0 : 1;
      if ((u + 1) ** 2 + (v + rad) ** 2 < (q * 0.19) ** 2) p.dot(g[5], x + i, y + j);
      else if ((u - 1) ** 2 + (v - rad) ** 2 < (q * 0.19) ** 2) p.dot(a[2], x + i, y + j);
      else p.dot(c[step], x + i, y + j);
    }
  if (size > 12) {
    const b = nib(p, x, y);
    b.f(a[4], -10, -10, -6, -13, 2, -15, -1, -13, -6, -12);
    b.l(frost, -12, -7, -9, -10, -6, -11);
    b.d(frost, -9, -9, 1, -13, 3, -13);
    b.l(w[3], -13, 4, -11, 8, -6, 11, -9, 7);
    b.d(frost, -12, 6, -10, 8, -9, 9);
    b.l(a[3], 12, 5, 14, 1, 14, -1);
    b.d(a[4], 12, 4, 12, 3);
    const points = nib(p.turn(x, y, t * 180 / Math.PI), x, y);
    points.d(g[4], -1, -6, 0, -6);
    points.d(a[4], 0, 7, 1, 7);
    b.l(w[3], 3, 14, 6, 12, 8, 11);
  } else p.line(frost, x - 5, y - 3, x - 3, y - 5, x - 1, y - 5);
}

export function tassel(p: Loom, x: number, y: number, flip = false) {
  const s = nib(p, x, y, flip);
  const m = p.motion;
  const wind = -12 * m.travel - m.wind * (flip ? 4 : 5) + m.hit(9, 8, 0, -3);
  const colors = [r[0], r[1], r[2], r[3], g[0], g[2], g[3], g[5]];
  const threads = [
    '....4....',
    '...4754..',
    '...4554..',
    '...000...',
    '..03210..',
    '..02110..',
    '..46754..',
    '..03210..',
    '..03210..',
    '..46754..',
    '..03210..',
    '..03210..',
    '..032110.',
    '.0322210.',
    '.0321210.',
    '.0321210.',
    '.0321210.',
    '.0321210.',
    '03221210.',
    '031212210',
    '00.010100',
    '....0.0..',
  ];
  for (const [i, row] of threads.entries()) {
    const bend = Math.round(wind * (i / 21) ** 1.32);
    s.t(-4 + (flip ? -bend : bend), i - Math.round(Math.abs(bend) * 0.22), colors, [row]);
  }
}

function satellite(p: Loom, x: number, y: number) {
  const b = nib(p, x, y);
  b.b(g[0], g[3], 0, -9, 5, 0, 0, 9, -5, 0);
  b.b(a[0], a[2], 0, -6, 3, 0, 0, 6, -3, 0);
  b.f(a[3], 0, -5, 2, 0, -2, 0);
  b.l(a[4], -2, 0, 0, -4, 0, 0);
  b.l(a[1], 2, 0, 0, 4);
  b.l(g[5], -4, 0, -1, -6);
  b.d(frost, 0, -1, -1, 0, 0, 0);
}

export function turret(root: Loom) {
  const m = root.motion;
  const p = root.part('mail', -2.2).offset(m.attack(-1, -4, -7, -5, -2, 1, 1, 0) + m.hit(-7, -9, -4, -2),
    Math.round(-2.5 * m.breath) + m.run(0, -2, -3, -2, 0, 2, 3, 2) + m.hit(1, 4, 2, 0) + m.attack(-1, -2, 1, 2, 1, 0, 0, 0) + m.guard(1, 3, 5, 5, 3, 1));
  const a = nib(p.part('headdress', -5, -0.08, 0.1), 48, 35);
  // 水平金轨与上下错位的四枚悬玉。
  a.l(g[1], -36, 7, -38, 5, -37, 0, -30, -8, -22, -12, 8, -20, 23, -20, 33, -18, 37, -15, 37, -9, 32, -4, 21, 1);
  a.l(g[3], -37, 4, -36, 0, -30, -7, -23, -10, -18, -11);
  a.l(g[3], 24, -19, 33, -17, 36, -14);
  a.l(g[4], 28, -18, 32, -17);
  const tilt = m.breath * 0.15 + (m.moving ? m.phase / 4 : 0)
    + m.attack(-0.08, -0.25, 0.16, 0.41, 0.77, 1.04, 1.34, 1.51) + m.hit(-0.36, -0.49, -0.28, -0.09)
    + m.guard(0.1, 0.3, 0.62, 0.99, 1.34, 1.51);
  const radius = 1 + m.attack(-0.07, -0.19, 0.15, 0.21, 0.13, 0.07, 0.03, 0)
    + m.guard(-0.03, -0.1, -0.16, -0.17, -0.08, -0.02);
  const gems = Array.from({ length: 4 }, (_, i) => {
    const angle = tilt + (m.view - 1) * Math.PI / 4 + i * Math.PI / 2;
    const x = Math.round((-34 * Math.cos(angle) + 19 * Math.sin(angle)) * radius);
    const y = Math.round((-2 * Math.cos(angle) - 20 * Math.sin(angle)) * radius);
    return { x: 48 + x, y: 35 + y, back: y < -10, depth: 3.5 + Math.sin(angle) * -12 };
  });
  for (const gem of gems) if (gem.back) satellite(p.part('headdress', gem.depth), gem.x, gem.y);
  for (const flip of [false, true]) {
    const b = nib(p, 48, 35, flip);
    b.l(g[0], -21, 13, -25, 15, -25, 22);
    b.l(g[3], -21, 14, -24, 15, -24, 22);
    b.o(g[0], -24, 19, 2);
    b.o(g[3], -24, 19, 1);
    b.d(frost, -25, 18);
    const x = flip ? 72 : 24;
    shide(p.part('ribbon', flip ? -2 : 1.8, 0, 0.08).turn(x, 56, 9 * m.wind + 22 * m.travel + m.hit(-20, -16, 0, 6)), x, 56, flip);
  }
  const bezel = nib(p.part('mail', 0.4), 48, 35);
  for (const [i, c] of [g[0], g[1], g[4], g[2], g[0], g[2], g[3], g[0], v[0]].entries()) bezel.o(c, 0, 0, 28 - i);
  for (let k = 0; k < 24; k++) {
    const theta = k * Math.PI / 12 - tilt;
    const x = Math.round(Math.cos(theta) * 24),
      y = Math.round(Math.sin(theta) * 24);
    bezel.o(g[0], x, y, 2);
    bezel.o(g[2], x, y, 1);
    bezel.d(g[4], x - 1, y - 1, x, y);
  }
  bezel.l(g[5], -25, -7, -23, -12, -17, -19, -12, -23, -6, -25);
  bezel.l(g[3], -25, 10, -23, 14, -17, 21, -10, 25, -5, 26);
  bezel.l(g[1], 7, 26, 14, 23, 19, 19, 23, 14);
  bezel.l(g[4], 5, -26, 11, -24, 18, -20);
  const ring = nib(p.part('headdress', 3).turn(48, 35, -tilt * 180 / Math.PI - (m.view - 1) * 45), 48, 35);
  for (const [x, y] of [
    [0, -25],
    [-25, 0],
    [25, 0],
    [0, 25],
  ]) {
    ring.b(g[0], g[3], x - 4, y - 2, x, y - 5, x + 4, y - 2, x + 4, y + 2, x, y + 5, x - 4, y + 2);
    ring.o(g[1], x, y, 3);
    ring.o(g[4], x, y, 2);
    ring.o(frost, x - 1, y - 1, 1);
  }
  bezel.l(g[1], -8, 27, -8, 30, 8, 30, 8, 27);
  bezel.l(g[4], -8, 28, -6, 29, 6, 29, 8, 28);
  tassel(p.part('ribbon', 1.8, 0, -0.04), 41, 65);
  tassel(p.part('ribbon', -1.7, 0, 0.04), 55, 65, true);
  orb(p.part('sphere', 6.2), 48, 35, 18);
  const front = nib(p.part('headdress', 7.4, -0.02, -0.08), 48, 35);
  front.l(g[0], -36, 9, -30, 13, -24, 14, -12, 15);
  front.l(g[4], -34, 10, -28, 13, -22, 14, -19, 14);
  front.l(g[3], 27, 7, 33, 3, 37, -2);
  front.l(g[4], 31, 4, 36, 0);
  for (const gem of gems) if (!gem.back) satellite(p.part('headdress', gem.depth), gem.x, gem.y);
  front.d(g[4], -35, 16, -31, -12, 31, -19, 28, 13, 35, -4, -8, -32);
  if (m.striking) {
    const bolt = p.part('flame', 13);
    bolt.release(80,35);
    const flare = m.attack(2, 4, 8, 6, 4, 2, 0, 0);
    spark(bolt, 78 + m.frame * 3, 35, r[3], flare);
    scatter(bolt, 80, 35, r, m.attack(0, 5, 7, 12, 16, 21, 0, 0), 6, m.frame * 0.3);
    if (m.frame >= 2 && m.frame <= 4) {
      const reach = m.frame === 2 ? 93 : 108;
      bolt.fill(r[3], 78, 31, reach, 35, 78, 39, 62, 35);
      bolt.line(g[5], 63, 35, reach, 35);
      bolt.line(g[4], 79, 32, reach - 5, 35, 79, 38);
    }
  }
}
