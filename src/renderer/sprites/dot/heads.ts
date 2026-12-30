import { bangs } from './brush';
import { paintExpression, portraitBase, type Portrait } from './expressions';
import { gold, knot, nib, red, skin, stud, type Loom, type Ramp } from './ink';

type Haircut = 'bob' | 'twin' | 'waves' | 'plait' | 'long' | 'mane' | 'pony' | 'pixie' | 'bun' | 'drift';
export interface Face {
  portrait: Portrait;
  hair: Ramp;
  cut: Haircut;
  fringe?: Parameters<typeof bangs>[4];
  tone?: Ramp;
  tie?: Ramp;
}

// 发髻、长辫和马尾均有独立支点，近侧那一股会落到肩前。
function plait(p: Loom, x: number, y: number, c: Ramp, tie: Ramp, mirror: boolean, length: number) {
  const a = nib(p, x, y, mirror);
  const m = p.motion;
  const swing = m.gait * 3 + m.wind * 2 + Math.min(6, m.x);
  let u = 0;
  for (let i = 0; i < length; i++) {
    const j = i * 4, v = Math.round(Math.sin(i * 0.46) * 3 + swing * i / length);
    a.b(c[0], c[2], u - 3, j, u - 2, j - 2, u + 2, j - 2, u + 4, j, v + 2, j + 4, v - 1, j + 5, v - 3, j + 3);
    a.f(c[3], u - 2, j, u + 1, j - 1, v + 2, j + 2, v, j + 3);
    a.l(c[4], u - 1, j - 1, u + 1, j);
    a.l(c[1], u + 3, j, v, j + 3);
    u = v;
  }
  const end = y + 4 * length, start = x + (mirror ? -u : u);
  p.shape(c[0], c[3], start - 1, end, start - 4, end + 6, start + 2, end + 8, start + 4, end + 6, start + 1, end);
  knot(p, start, end, tie);
}

export function locks(root: Loom, face: Face) {
  const { cut, hair: c, tie = red } = face;
  const m = root.motion, swing = m.wind * 7 + m.gait * 6 + 10 * m.travel;
  const rear = m.rear, side = m.view === 2;
  const deep = rear ? 7.6 : -4.8;
  const hair = root.part('backHair', deep, -0.045, rear ? 0.03 : -0.06).turn(-2, 0, swing * 0.52);
  const a = nib(hair, side ? -3 : -1, 0);
  if (cut === 'long' || cut === 'waves' || cut === 'drift' || cut === 'mane') {
    const plume = cut === 'drift', n = plume ? 51 : cut === 'waves' ? 38 : cut === 'mane' ? 31 : 55;
    const tail = (rear && m.axial ? -13 : plume ? -28 : -21) - 5 * m.travel;
    a.b(c[0], c[1], -12, -5, -6, -13, 9, -10, 13, -2, 13, 9, 16, 15, 15, 23, 19, n - 7, 15, n - 9, 12, n - 15,
      12, n - 2, 8, n - 5, 4, n - 17, 3, n - 6, -2, n - 2, -5, n - 6, tail + 8, n - 1, tail + 9, n - 6, tail - 3, n - 2,
      tail - 7, n - 10, tail, n - 7, tail - 2, n - 14, -14, 11);
    a.f(c[2], -12, -2, -7, -6, -9, 8, tail + 4, n - 11, tail - 2, n - 9, tail + 2, n - 14, -13, 9);
    a.f(c[2], 10, 0, 12, 12, 14, 17, 12, 24, 16, n - 11, 12, n - 16, 8, 15);
    a.l(c[3], -11, 2, -13, 13, tail + 3, n - 16, tail + 2, n - 11);
    a.l(c[3], 11, 7, 13, 16, 12, 19);
    a.l(c[0], -6, 8, -9, n - 17, -15, n - 8, -19, n - 7);
    if (plume || cut === 'waves' || cut === 'mane') {
      const curl = nib(root.part('mane', deep + 1.8, 0.05).turn(-10, 2, swing), -11, 5);
      curl.b(c[0], c[2], 5, -3, 0, 7, -4, 10, -13, 11, -18, 8, -16, 13, -9, 14, -15, 16, -24, 15, -18, 21,
        -10, 21, -6, 18, -7, 23, -13, 27, -20, 24, -16, 29, -11, 31, -4, 29, 0, 21, 1, 13, 6, 9);
      curl.l(c[3], 0, 9, -6, 12, -13, 12);
      curl.l(c[4], -7, 12, -11, 12);
      curl.f(c[3], -18, 17, -7, 16, -10, 19, -14, 19);
      curl.l(c[1], -2, 16, -2, 23, -8, 28, -13, 28);
      curl.l(c[3], -15, 27, -11, 28, -6, 25);
    }
  } else {
    const h = cut === 'pixie' ? 10 : 16;
    a.b(c[0], c[1], -11, -7, -5, -14, 7, -13, 13, -6, 13, 5, 17, h - 1, 11, h - 4, 10, h, 4, h - 3, 1, h - 1, -4, h - 4, -9, h,
      -9, h - 3, -15, h, -13, h - 4, -19, h - 5, -15, 6);
    a.f(c[2], -12, -7, -8, -10, -10, 3, -12, h - 4, -15, h - 3, -13, 5);
    a.l(c[3], -12, 2, -14, 7, -16, h - 5);
    a.l(c[3], 11, 3, 13, 8, 14, h - 5);
  }
  if (cut === 'twin' || cut === 'pony') {
    for (const sign of (cut === 'twin' ? [1, -1] : [-1])) {
      const high = cut === 'pony';
      const x = high ? (m.axial ? 0 : -10) : sign * (side ? 7 : 11), y = high ? -9 : -3;
      const t = nib(root.part('mane', deep + (sign < 0 ? 1 : -1), sign * 0.1)
        .turn(x, y, swing * (high ? 1.5 : 0.85) - (high ? (m.axial ? 7 : -22) : 0)), x, y, sign > 0);
      t.b(c[0], c[2], 1, 2, -2, -3, -7, -6, -12, -4, -16, 0, -18, 9, -23, 16, -27, 17, -22, 20, -16, 18,
        -19, 23, -26, 26, -19, 27, -10, 22, -7, 14, -5, 18, -6, 9, -4, 5);
      t.f(c[1], -2, 0, -8, -1, -13, 3, -15, 13, -20, 17, -14, 16, -11, 12, -8, 4);
      t.f(c[3], -3, -2, -8, -5, -13, -1, -15, 5, -11, 1, -9, 2, -6, -2);
      t.l(c[4], -7, -4, -11, -2, -12, 0);
      t.l(c[3], -16, 9, -19, 14, -23, 17);
      t.l(c[3], -10, 16, -13, 22, -19, 25);
      knot(root.part('ribbon', rear ? 11 : 3), x, y, tie);
    }
  }
  if (cut === 'bun') {
    for (const sign of [-1, 1]) {
      const x = sign * 12, y = -10;
      const bun = root.part('head', sign > 0 ? 0 : 5);
      bun.oval(c[0], x, y, 7, 8); bun.oval(c[2], x, y - 1, 6, 6);
      bun.line(c[4], x - 4, y - 2, x - 2, y - 5, x + 2, y - 5);
      bun.line(c[1], x - 3, y + 3, x + 2, y + 4, x + 5, y + 1);
      bun.line(tie[3], x - 4, y + 6, x + 3, y + 6);
    }
  }
  if (cut === 'plait' && !rear) plait(root.part('mane', -2), -10, 6, c, tie, true, 9);
}

export function visage(p: Loom, f: Face) {
  const { hair: h, tone: s = skin, cut, tie = red } = f, m = p.motion, side = m.view === 2;
  const cap = p.part('head', m.rear ? 8 : 3);
  cap.oval(h[0], -1, -3, 14, 14);
  cap.oval(h[2], -1, -3, 13, 13);
  if (m.rear) {
    if (!m.axial) {
      const cheek = p.part('face', 5);
      cheek.shape(s[0], s[3], 7, -6, 13, -3, 14, 4, 10, 8, 5, 6);
    }
    cap.shape(h[0], h[2], -15, -5, -10, -13, -4, -16, 3, -16, 11, -11, 14, -5, 11, 2, 12, 10, 6, 8, 5, 11, -1, 9, -5, 11, -8, 7, -14, 9, -13, 3, -16, 4);
    cap.fill(h[1], -13, -1, -9, 4, -8, 1, -4, 4, 1, 2, 0, 6, 7, 2, 11, -3, 9, 6, 6, 7, 6, 5, 3, 9, -2, 8, -5, 6, -7, 7, -11, 4);
    cap.fill(h[3], -12, -7, -8, -12, -4, -13, -6, -11, -1, -12, 5, -10, 2, -10, 0, -8, -7, -7, -9, -4, -10, -6);
    cap.line(h[4], -10, -8, -7, -10, -5, -10);
    cap.line(h[3], 6, -11, 9, -9, 11, -6);
    cap.line(h[1], -1, -15, 1, -13, -1, -8);
    if (cut === 'plait') plait(p.part('mane', 10.5), m.axial ? 0 : -4, 6, h, tie, true, 10);
    if (cut === 'pony') knot(p.part('ribbon', 11), m.axial ? -1 : -9, -8, tie);
    return;
  }
  const face = p.part('face', 8, side ? -0.09 : 0);
  portraitBase(face, f.portrait, s);
  const edge = p.part('fringe', 9.7), b = nib(edge, 0, 0);
  if (side) {
    b.b(h[0], h[2], -15, 0, -13, -9, -8, -14, 0, -17, 9, -14, 13, -9, 14, -3, 10, -5, 8, -8, 8, -4, 5, -6, 1, -3, 0, 4, 2, 9, -3, 7, -6, 11, -9, 9, -13, 12, -12, 7);
    b.f(h[1], -12, -6, -9, -1, -7, -4, -7, 4, -4, -2, -4, 4, -1, 9, -5, 6, -8, 8, -12, 6);
    b.f(h[3], -12, -7, -9, -12, -3, -15, 5, -14, 9, -11, 3, -12, -3, -9, -7, -9, -10, -5);
    b.l(h[4], -8, -10, -5, -12, -1, -12);
    b.t(-6, 0, s, ['.001.', '03442', '03132', '.1231', '..11.']);
    b.l(h[3], -2, -5, -2, 3, 0, 6);
  } else {
    bangs(p, m.axial ? 0 : -1, -1, h, f.fringe ?? (cut === 'bob' ? 'round' : 'side'));
    for (const sign of [-1, 1]) {
      const sideLock = nib(edge, sign, 0, sign > 0);
      const l = cut === 'pixie' ? 6 : cut === 'long' || cut === 'plait' ? 15 : 10;
      sideLock.b(h[0], h[2], -12, -6, -9, -4, -9, 2, -7, l - 3, -10, l, -12, l - 4, -11, 3, -14, 5);
      sideLock.l(h[3], -11, -4, -11, 1, -10, l - 3);
      sideLock.l(h[4], -11, -3, -11, -1);
    }
  }
  paintExpression(face, f.portrait, s);
}

// 鬓发绕开眼角，从颧骨处向外翻。长发尾端搭在肩前，短发只卷到下颌。
export function tendril(head: Loom, c: Ramp, side: -1 | 1, shape: 'wave' | 'flip' | 'ringlet') {
  const m = head.motion;
  if (m.rear || (m.view === 2 && side === 1)) return;
  const x = m.view === 2 ? -2 : side * 11;
  const strand = head.part('fringe', 10, -side * 0.05, 0.055, [x, 3])
    .turn(x, 1, m.wind * 4 + m.gait * 5);
  const a = nib(strand, x, 0, side === 1);
  if (shape === 'flip') {
    a.b(c[0], c[2], -2, -5, 1, -4, 1, 2, -1, 6, 0, 10, 3, 12, -2, 11, -5, 8, -6, 5, -9, 4, -5, 3, -3, 6, -2, 4);
    a.f(c[3], -2, -1, 0, -3, 0, 2, -2, 7, 0, 10, -4, 8);
    a.l(c[4], -1, 3, -2, 5, -2, 7);
    a.l(c[1], -5, 6, -4, 9, -1, 11);
    return;
  }
  if (shape === 'ringlet') {
    a.b(c[0], c[2], -3, -4, 1, -5, 1, 3, 3, 7, 3, 10, -1, 14, -1, 17, 3, 19, 0, 20,
      -4, 18, -5, 14, -2, 10, -3, 7, -6, 8, -4, 5);
    a.f(c[3], -2, -3, 0, -3, 0, 3, 2, 7, 1, 10, -1, 7, -3, 5);
    a.l(c[4], -2, 1, -2, 4, 0, 6);
    a.l(c[1], -2, 8, 0, 10, 2, 10);
    a.f(c[3], 0, 12, -2, 15, -1, 18, -3, 17, -4, 14);
    a.l(c[4], -1, 12, -3, 14, -3, 15);
    a.d(c[5] ?? c[4], -1, 5, -2, 13);
    return;
  }
  a.b(c[0], c[2], -2, -6, 1, -5, 1, 2, -2, 6, -1, 9, 3, 13, 3, 17, -1, 22, 0, 18,
    -2, 15, -6, 12, -7, 7, -4, 2);
  a.f(c[3], -2, -3, 0, -4, 0, 1, -4, 6, -5, 9, -6, 7);
  a.f(c[3], -5, 10, -2, 12, 1, 13, 2, 16, 1, 18, 0, 15, -4, 13);
  a.l(c[1], -2, 3, -4, 8, -2, 11, 2, 14);
  a.l(c[4], -2, 1, -4, 4);
  a.l(c[4], -4, 11, -1, 13);
  a.d(c[5] ?? c[4], -3, 2, -3, 12);
}

export function pins(head: Loom, c: Ramp, side = -1) {
  const p = head.part('headdress', 11.2);
  const x = side * 12;
  p.line(gold[1], x - side * 4, -5, x + side * 8, -14);
  p.line(gold[4], x - side * 2, -7, x + side * 7, -14);
  stud(p, x, -8, c, 3);
  for (const i of [0, 3]) {
    const a = p.attach('ribbon', x, -7, 0, 0, 0.08).turn(x, -7, p.motion.wind * 9);
    a.line(gold[3], x + side * i, -7, x + side * i, 2 + i);
    a.oval(c[1], x + side * i, 3 + i, 1, 2);
    a.dot(c[4], x + side * i, 2 + i);
  }
}
