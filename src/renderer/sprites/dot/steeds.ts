import {
  copper, frost, gold, hoop, iris, jade, light, lilac, mint, nib, pearl, raven, red,
  shard, soot, spark, steel, stud, tube, violet, wisp, type Art, type Loom, type Ramp
} from './ink';
import { blessing, dreamDust, dreamOrbit } from '../aura/magic';

interface Mount {
  p: Loom;
  c: Ramp;
  trim: Ramp;
  mane: Ramp;
  lamp: Ramp;
  far: number;
  near: number;
  half: number;
  floor: number;
  rear: boolean;
  side: number;
  buckle: number;
  spirit: boolean;
  ghost: boolean;
}

function fetlock(b: Mount, front: boolean, near: boolean) {
  const { p, c, side, rear, half, floor, trim, lamp, buckle, spirit, ghost } = b;
  const m = p.motion, d = near ? 1 : -1, dir = front ? 1 : -1;
  const phase = m.phase + (near ? 0 : Math.PI) + (front ? 0 : Math.PI * 0.72);
  const reach = m.moving ? Math.cos(phase) : 0;
  const swing = front ? m.attack(0, 6, 19, 25, 16, 7, 3, 0) : 0;
  const lift = spirit && front && near && !m.moving ? 14 + 4 * m.wind : 0;
  const rise = (m.moving ? Math.max(0, Math.sin(phase)) * 12 : 0) + swing + lift;
  const visible = m.axial ? front !== rear : near;
  const x = dir * half + d * (m.axial ? visible ? 9 : 4 : 2);
  const y = 1;
  const a = p.part('leg', visible ? b.near : b.far, 0, m.axial ? reach * 0.21 : 0, [x, y]);
  const toe = x + side * (reach * 16 + (front ? 4 : 2) + d * 4 + swing * 0.61 + lift * 0.37 + (front ? -17 : 8) * buckle);
  const bottom = floor - rise + (m.axial ? (visible ? 0 : -7) + reach * 4 : near ? 0 : -4);
  const stifleX = x + side * ((front ? 1 : 5) + 6 * reach + 0.55 * rise + 10 * buckle) + (m.axial ? d * (visible ? 2 : 1) : 0);
  const stifleY = (bottom - y) * (front ? 0.48 : 0.27) + y - 0.14 * rise;
  const hockX = toe - side * ((front ? 2 : 7) + 0.44 * rise);
  const hockY = bottom - (front ? 8 : 11);
  const z = visible ? 0 : 1;
  tube(a, c, x, y - 4, stifleX, stifleY, front ? 6 : 9, 4, z);
  tube(a, c, stifleX, stifleY - 1, hockX, hockY, 4, 2.6, z);
  tube(a, c, hockX, hockY - 1, toe, bottom - 3, 2.7, 2.2, z);
  const boot = a.offset(toe, bottom - 3).turn(0, 0, rise > 3 ? -18 : 0);
  const s = nib(boot, 0, 0, m.axial && !near);
  s.b(trim[0], trim[1], -3, -3, 2, -3, 6, 1, 6, 3, -3, 3);
  s.f(trim[3], -2, -2, 2, -2, 5, 1, 0, 1);
  s.l(lamp[3], -3, 2, 5, 2);
  s.l(trim[4], -2, -1, 0, -1);
  s.b(c[0], c[3 - z], -3, -6, 3, -6, 4, -2, -3, -3, -6, -1);
  s.l(trim[3], -3, -5, 3, -5);
  if (ghost) stud(a, stifleX, stifleY, steel, 4);
  if (visible && !ghost && !spirit) boot.aura(1, 0, dreamDust, m.axial ? d : dir);
  if (visible && !ghost) s.f(lamp[2], -2, -4, -6, -3, -11, -8, -6, -6, -6, -9);
}

function plume(b: Mount) {
  const { p, half, spirit, ghost, mane: h, lamp } = b, m = p.motion;
  const root = p.offset(m.axial ? 0 : -half - 5, -6).part('mane', m.rear ? 7 : -5, -0.12, 0, [0, 0]).turn(0, 0,
    m.wind * 8 + (m.axial ? -30 : 31 * m.travel) + m.gait * 12 - m.swing * 3);
  const a = nib(root, 0, 0);
  a.b(h[0], h[1], 3, 0, -4, -4, -12, -4, -19, 1, -24, 13, -24, 22, -29, 26, -23, 26, -27, 33, -21, 32, -13, 28, -8, 13, -2, 9);
  a.f(h[2], -3, -2, -11, -3, -19, 3, -22, 11, -22, 18, -19, 14, -18, 20, -20, 26, -14, 23, -8, 6);
  a.f(h[3], -10, 0, -17, 3, -20, 10, -17, 9, -18, 14, -15, 11, -12, 14, -12, 9, -7, 2);
  a.l(h[4], -4, -1, -12, 2, -16, 7);
  a.l(lamp[2], -8, 6, -11, 16, -17, 24, -20, 30);
  a.l(lamp[3], -11, 20, -14, 27, -19, 30);
  if (spirit) {
    hoop(root, -23, 22, 8, 7, mint, 3, 60, 335);
    hoop(root, -12, 18, 7, 6, jade, 3, 245, 509);
    a.l(pearl[4], -15, 6, -17, 13, -21, 15, -23, 19);
  } else if (ghost) {
    a.f(h[1], -23, 13, -27, 22, -32, 21, -28, 26, -24, 25);
    a.l(mint[3], -26, 21, -28, 24, -24, 25);
  } else root.aura(-21, 16, dreamDust, -1);
}

function longFace(b: Mount, head: Loom) {
  const { lamp, trim, c, side, spirit, ghost, rear } = b, m = head.motion;
  const dx = side * 8;
  const h = head.part('head', rear ? -2 : 8, 0, 0.06);
  for (const d of [-1, 1]) {
    const a = nib(h, d * 6, -6, d < 0);
    a.b(c[0], c[3], -3, 0, 5, -11, 6, -3, 3, 3);
    a.f(lamp[1], 0, 0, 4, -7, 3, 1);
  }
  h.shape(c[0], c[2], -11, 0, -9, -7, -5, -10, 5, -10, 11, -5, dx + 7, 11, dx + 5, 17, dx - 3, 17, dx - 6, 13, -7, 9, -11, 6);
  h.fill(c[3], -9, -4, -3, -9, 5, -8, 9, -4, dx + 4, 10, dx, 12, -2, 6, -7, 4);
  h.line(c[4], -7, -5, -3, -8, 3, -8);
  if (spirit) {
    for (const d of [-1, 1]) {
      const t = h.part('blade', d < 0 ? 9 : 1).turn(0, -6, d * 12);
      const a = nib(t, d * 5, -7, d < 0);
      a.b(jade[0], jade[2], -2, 0, -1, -8, 2, -13, 0, -24, 4, -19, 5, -13, 11, -18, 11, -13, 6, -8, 3, -3, 3, 2);
      a.l(mint[3], 0, 0, 1, -7, 4, -12, 2, -21);
      a.l(mint[4], 5, -11, 9, -15);
      stud(t, 5 * d, -9, gold, 3);
      t.aura(8 * d, -22, blessing, d);
    }
  }
  if (rear) return;
  const f = h.part('face', 10, 0, 0.08);
  if (ghost) {
    f.shape(steel[0], steel[2], -10, -5, -4, -11, 6, -10, 10, -6, dx + 3, 9, dx + 1, 12, 0, 3, -9, -1);
    f.fill(pearl[3], -8, -5, -2, -9, 6, -8, 8, -6, dx + 2, 7, 2, -2);
    f.line(pearl[4], -5, -6, 0, -8, 5, -7, dx + 1, 3);
    f.line(soot[1], -7, 6, -4, 11, dx + 4, 13);
    stud(f, -6, 7, steel, 3);
  } else {
    f.line(trim[3], -10, -3, dx - 2, 0, 9, -5);
    f.fill(c[4], -1, -7, 4, -4, dx + 3, 9, dx + 1, 7);
    if (spirit) {
      f.oval(gold[0], dx - 2, -4, 4, 5);
      f.oval(gold[3], dx - 2, -4, 3, 4);
      f.oval(jade[1], dx - 2, -4, 1, 3);
      f.dot(frost, dx - 2, -5);
    } else {
      const moon = f.attach('headdress', 0, -8, 1).offset(dx - 1, -11).turn(0, 0, -24);
      hoop(moon, 0, 0, 9, 10, gold, 4, -14, 210);
      shard(moon, iris, 0, 5, 0, -12, 3);
      stud(moon, 0, 9, gold);
    }
  }
  for (const d of [-1, 1]) {
    if (d === 1 && m.view === 2) continue;
    const a = nib(f, dx * 0.44 + d * 5, 2, d > 0);
    if (!m.hurt) a.t(-4, -3, [soot[0], lamp[2], light(lamp[3]), frost], ['00....', '.00000', '.03110', '..2210', '...00.']);
    else a.l(c[0], -3, 0, 2, 1);
  }
  f.line(c[1], dx - 4, 12, dx + 3, 11, dx + 6, 12);
  f.dot(soot[0], dx - 2, 13, dx - 1, 13, dx + 4, 13);
  f.line(c[0], dx, 15, dx + 4, 15);
  if (spirit) {
    const beard = f.attach('mane', dx, 16, -1).turn(dx, 16, m.wind * 13);
    beard.shape(jade[0], mint[2], dx - 5, 15, dx + 2, 17, dx, 22, dx - 7, 28, dx - 5, 23, dx - 9, 24);
    beard.line(pearl[4], dx - 3, 16, dx - 2, 20, dx - 6, 24);
  }
}

function maneAndHead(b: Mount) {
  const { p, half, c, side, mane: h, lamp, trim, spirit, ghost, rear, buckle } = b, m = p.motion;
  const x = half + side * ((ghost ? 9 : 7) + m.attack(-2, -4, 5, 7, 6, 3, 1, 0));
  const y = (ghost ? -15 : spirit ? -27 : -23) + m.gait * 3 + m.guard(0, 2, 4, 4, 1, 0) +
    m.attack(-3, -5, 0, 8, 12, 8, 3, 0) + buckle * 10;
  const a = p.part('mane', rear ? -3 : 4, 0, -0.12, [half, -4]);
  a.shape(c[0], c[2], half - 11, -9, x - 11, y - 4, x + 4, y, x + 3, y + 15, half + 10, 6, half - 3, 4);
  a.fill(c[3], half - 2, -4, x - 7, y - 3, x + 2, y + 7, half + 4, 1);
  a.line(c[4], x + 1, y + 12, half + 5, 0, half + 1, 5);
  const t = a.part('mane', rear ? 6 : 5, 0.06);
  for (let i = 4; i >= 0; i--) {
    const u = x - 6 - i * side * 2, v = y - 8 + i * 4;
    const n = nib(t.offset(u, v).turn(0, 0, m.wind * 5 + 13 * m.travel), 0, 0);
    const l = 12 + (i % 3) * 3 + (spirit ? 6 : 0);
    n.b(h[0], h[2], 3, 0, -6, -1, -l, 4, -l + 5, 4, -l - 4, 10, -l + 3, 9, -l, 13, -3, 9, 2, 5);
    n.f(h[3], 0, 1, -6, 0, -l + 2, 4, -l + 8, 4, -l, 8, -6, 6);
    n.l(h[4], -3, 0, -8, 2, -11, 4);
    if (!ghost && i % 2 === 0) n.l(lamp[3], -9, 8, -l, 11);
  }
  longFace(b, p.offset(x, y).turn(0, 0, -12 * side + m.wind * 2 + m.attack(-8, -5, 8, 12, 7, 2, 0, 0)));
  if (rear) return;
  const neck = p.part('ribbon', 7);
  if (ghost) {
    neck.line(red[1], x - 3, y + 9, half - 6, 0, 0, -12);
    neck.line(copper[3], x - 3, y + 10, half - 6, 1, 0, -11);
  } else {
    neck.line(trim[0], half - 10, -8, half + 4, 6, half + 11, 0);
    neck.line(trim[3], half - 11, -9, half + 4, 4, half + 11, -1);
    stud(neck, half + 4, 4, trim, 4);
    shard(neck, lamp, half + 4, 4, 0, 11, 3);
    if (spirit) for (let i = 0; i < 3; i++) {
      const u = half + i * 2 - 3, v = -4 - i * 6;
      neck.oval(gold[1], u, v, 4, 2);
      neck.oval(gold[4], u, v, 3, 1);
      neck.dot(jade[0], u + 1, v, u + 1, v + 1);
    }
  }
}

export function steed(p: Loom, kind: 'nightmare' | 'baiZe' | 'charger', buckle = 0) {
  const ghost = kind === 'charger', spirit = kind === 'baiZe', m = p.motion;
  const side = m.axial ? 0 : m.view === 2 ? 1 : 0.84;
  const half = side * (ghost ? 23 : 20);
  const height = ghost ? 27 : 34;
  const y = 88 - height + m.y + m.run(0, 1, 0, -1, 0, 1, 0, -1) + m.attack(0, -3, -5, -6, -3, 0, 1, 0) + buckle * 17;
  const body = p.offset(45 + m.x * side, y);
  const b: Mount = {
    p: body, half, floor: 88 - y, rear: m.rear, side, ghost, spirit, buckle,
    near: 6, far: -4, c: ghost ? soot : spirit ? pearl : raven, trim: ghost ? steel : gold, mane: ghost ? raven : spirit ? jade : iris,
    lamp: ghost || spirit ? mint : lilac,
  };
  const { c, trim, lamp } = b, w = half + 11;
  const pair = (close: boolean) => {
    if (m.axial) {
      fetlock(b, close !== m.rear, false);
      fetlock(b, close !== m.rear, true);
    } else {
      fetlock(b, false, close);
      fetlock(b, true, close);
    }
  };
  if (!m.rear) plume(b);
  pair(false);
  if (m.rear) maneAndHead(b);
  const q = body.part('mount', 3, 0.1, 0, [0, 0]);
  if (m.axial) {
    // 迎面画胸廓，背面画两侧臀肌。四条腿依前后排分层，不让横向收短的马背折成尖角。
    const breadth = m.rear ? 16 : 14;
    q.oval(c[0], 0, 0, breadth, 15);
    q.oval(c[2], 0, -1, breadth - 1, 13);
    for (const d of [-1, 1]) {
      const shoulder = nib(q, 0, 0, d < 0);
      shoulder.f(c[3], 1, -7, 7, -12, breadth - 2, -7, breadth - 3, 2, 9, 7, 8, 2, 5, 4);
      shoulder.l(c[4], 5, -9, 9, -9, breadth - 3, -6);
      shoulder.l(c[1], 1, 11, 5, 7, 7, 5);
    }
    if (!m.rear) {
      q.line(trim[0], -13, -3, 0, 10, 13, -3);
      q.line(trim[3], -13, -5, 0, 8, 13, -5);
      stud(q, 0, 9, lamp, 3);
    }
  } else {
    q.shape(c[0], c[2], -w, -1, -w + 3, -9, -w + 10, -13, -w + 18, -12, 0, -9, half - 5, -13, w - 3, -11, w + 2, 0, w - 2, 10, half - 3, 13, 1, 10, -half + 7, 8, -half, 13, -w + 3, 9);
    q.fill(c[3], -w + 2, -1, -w + 6, -9, -w + 10, -11, 0, -7, half, -9, w - 1, 0, half, 6, half - 8, 3, -half + 9, 0, -half, 4);
    q.line(c[4], -w + 6, -8, -w + 11, -10, -w + 18, -9);
    q.line(c[1], -half, 9, -half + 5, 4, 0, 8, half - 2, 5);
  }
  pair(true);
  if (ghost) {
    const sheet = q.part('skirt', 7);
    sheet.shape(soot[0], raven[1], -half - 6, -7, -half, -13, 12, -12, 9, 10, 2, 18, -10, 13, -half - 5, 15, -half, 8);
    sheet.fill(raven[2], -half - 3, -7, -half, -10, 10, -11, 7, 6, 0, 11, -8, 8, -half + 1, 10);
    sheet.line(steel[3], -half - 3, 13, -12, 10, 2, 15, 8, 9);
    sheet.line(red[2], -half, 11, -11, 7, 1, 11, 8, 6);
    tube(sheet, steel, -11, -13, 8, -13, 3);
    stud(sheet, -half + 4, 2, mint, 4);
  } else if (!m.axial) {
    for (let i = 0; i < 3; i++) {
      const x = -9 - (i % 2) * 7, y = -6 + i * 6;
      if (spirit) {
        q.oval(trim[1], x, y, 4, 2); q.oval(trim[4], x, y, 3, 1); q.dot(jade[0], x, y, x, y + 1);
      } else spark(q, x, y, iris[4], i === 0 ? 2 : 1);
    }
  }
  if (!m.rear) maneAndHead(b);
  if (m.rear) plume(b);
  return body;
}

export const baiZe: Art = p => {
  const body = steed(p, 'baiZe');
  const m = p.motion;
  const r = m.attack(1, 3, 4, 9, 12, 6, 2, 0);
  if (r) spark(body, 22, -30, gold[4], r);
};
export const nightmare: Art = p => {
  const body = steed(p, 'nightmare');
  body.aura(0, 0, dreamOrbit, +p.motion.axial);
  if (p.motion.striking) wisp(body.part('flame', 11), violet, 25, 13, 2, p.motion.attack(0.5, 1, 1.5, 2, 1.6, 1, 0.7, 0.3));
};
