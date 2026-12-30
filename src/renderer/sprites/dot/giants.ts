import {
  bark, clay, copper, dusk, frost, gold, nib, pearl, red, shard, soot, spark, steel,
  stud, trail, tube, wheat, type Art, type Loom, type Ramp
} from './ink';
import { sampleKeys } from '../motionCurves';

function oniHead(p: Loom) {
  const m = p.motion, c = clay;
  const x = m.axial ? 0 : 3;
  const h = p.part('head', 6).offset(x, -23 + m.wind).turn(0, 0, m.throwing ? sampleKeys([1, 10, 6, -4, -12, -4, 13, 2], m.key) : m.attack(-4, -9, -2, 7, 10, 4, 1, 0));
  const hair = steel;
  const mane = h.part('mane', m.rear ? 8 : 3);
  const layer = () => {
    const n = nib(mane, 0, 0);
    n.b(hair[0], hair[2], -8, -13, -20, -18, -16, -9, -24, -11, -19, -3, -26, -2, -17, 5, -21, 9, -8, 11, 3, 6, 13, 8, 14, 0, 17, -8, 10, -9, 8, -15, 3, -13, -4, -18);
    n.f(hair[3], -9, -12, -17, -16, -13, -7, -21, -10, -14, -4, -21, -2, -13, 3, -14, 6, -6, 4, 1, -4, 10, -6, 8, -12, 3, -10, -3, -15);
    n.l(hair[4], -15, -13, -11, -10, -9, -12, -2, -10, 5, -12);
    n.l(hair[1], -18, 2, -10, -2, -14, 4);

  };
  if (!m.rear) layer();
  h.shape(c[0], c[2], -12, -5, -7, -12, 2, -13, 11, -9, 14, -2, 11, 2, 11, 9, 7, 14, -4, 13, -10, 9, -12, 3, -16, 2, -18, -5);
  h.fill(c[3], -7, -7, 1, -11, 10, -8, 12, -2, 6, 0, 9, 5, 9, 10, 4, 12, -2, 11, -4, 7, -9, 5, -8, 1);
  h.line(c[4], -5, -7, 0, -9, 7, -8, 9, -6);
  const he = h.part('mane', 9);
  if (!m.rear) {
    he.shape(hair[0], hair[3], -16, -7, -15, -13, -7, -17, 0, -15, 8, -17, 13, -11, 10, -7, 5, -10, -1, -9, -6, -11, -9, -7, -10, 0, -14, -3);
    he.fill(hair[4], -12, -11, -6, -15, -1, -12, 7, -15, 10, -11, 2, -13, -2, -11);
    he.line(hair[1], -10, -3, -11, -9, -7, -13);
  } else layer();
  for (const d of [-1, 1]) {
    const a = nib(h.part('headdress', d < 0 ? 10 : 8), d * 9, -9, d < 0);
    a.b(wheat[0], wheat[2], -3, 2, 0, -4, 7, -6, 10, -11, 10, -16, 14, -10, 13, -3, 7, 1, 2, 3);
    a.f(wheat[4], 0, 0, 2, -3, 9, -6, 11, -13, 12, -8, 10, -4, 5, -1);
    a.l(pearl[4], 3, -3, 9, -5, 11, -10);
    a.l(copper[1], 0, -4, 4, 1);
    a.l(gold[3], 1, -4, 5, 1);
  }
  if (m.rear) {
    const tuft = mane.turn(0, 0, m.wind * 5);
    tuft.shape(hair[0], hair[2], -14, -1, -9, -6, 6, -5, 13, -1, 12, 8, 15, 10, 7, 10, 5, 15, 1, 13, -3, 17, -5, 12, -12, 13, -9, 8, -16, 8);
    tuft.fill(hair[3], -11, -2, -6, -5, 5, -4, 10, -1, 9, 6, 4, 4, 3, 10, -1, 8, -3, 12, -5, 6, -10, 7);
    tuft.line(hair[1], -9, 3, -4, 1, 0, 5, 3, 2, 8, 4);
    tuft.line(hair[4], -8, -2, -4, -3, -2, -1, 2, -3, 7, -1);
    return;
  }
  const face = h.part('face', 11).offset(m.axial ? 0 : m.view === 2 ? 6 : 2, 0);
  for (const d of [-1, 1]) {
    if (d > 0 && m.view === 2) continue;
    const a = nib(face, 0, 0, d < 0);
    a.f(c[1], 1, -1, 9, -5, 9, 0, 6, 4, 3, 3);
    a.f(soot[0], 1, 0, 4, -3, 11, -5, 8, -2, 4, 0);
    a.l(hair[4], 2, -1, 5, -4, 10, -5);
    a.l(soot[0], 3, 0, 8, -2);
    if (!m.hurt) { a.l(gold[4], 3, 1, 7, 0); a.d(frost, 6, 0); }
    a.l(c[4], 4, 3, 8, 2);
    a.f(c[1], 5, 4, 8, 3, 9, 6, 5, 7);
    a.l(c[1], 3, 5, 7, 8);
  }
  face.fill(c[4], 0, 0, 3, 4, -1, 4);
  face.line(c[0], -2, 4, 0, 5, 3, 5);
  const open = m.throwing ? [0, 1, 1, 2, 2, 4, 3, 0][m.frame] : m.attack(0, 1, 2, 3, 2, 2, 1, 0);
  face.fill(dusk[0], -7, 8, -1, 7, 6, 7, 5, 9 + open, -3, 10 + open);
  face.line(pearl[3], -3, 8, 3, 8);
  for (const d of [-1, 1]) shard(face, pearl, d * 5, 10, d * 2, -5, 1.8);
  face.line(c[1], -3, 12, 1, 13, 5, 12);
}

function legs(root: Loom, p: Loom) {
  const m = root.motion, c = clay;
  for (const d of [-1, 1]) {
    const q = root.part('leg', d > 0 ? 4 : 0);
    const [x, y] = p.point(d * 8, 3);
    const stride = m.gait * d;
    const foot = 47 + d * 19 + stride * 12;
    const end = 88 - (d < 0 ? 1 : 0) - (stride > 0 ? m.pose.stepLift : 0);
    const knee = foot + d * 3 + m.x * 0.5;
    const h = (end + y) * 0.5 - Math.max(0, stride) * 4;
    tube(q, c, x, y, knee, h, 9, 7);
    tube(q, c, knee, h, foot, end - 5, 7, 4);
    tube(q, bark, knee, h + 2, foot, end - 6, 6, 5);
    q.line(gold[2], knee - 6, h, knee - 2, h + 2, knee + 5, h);
    q.line(wheat[4], foot - 4, end - 8, foot + 4, end - 8);
    const a = nib(q, foot, end, m.axial && d < 0);
    a.b(c[0], c[3], -6, -4, 1, -7, 8, -4, 11, -1, 10, 1, -5, 1);
    a.l(c[4], -2, -4, 5, -4, 9, -2);
    a.l(c[1], 2, -1, 9, -1); a.d(c[0], 3, -2, 6, -2, 8, 0);
  }
}

function trunk(p: Loom, c: Ramp) {
  const chest = p.part('torso', 5);
  chest.shape(c[0], c[2], -25, -14, -16, -20, -9, -23, 9, -22, 19, -18, 25, -12, 13, 3, 10, 12, -12, 11, -15, 3);
  for (const d of [-1, 1]) {
    const a = nib(chest, 0, 0, d < 0);
    if (p.motion.rear) {
      // 肩胛向脊柱收拢，和正面的胸腹、念珠区分开。
      a.f(c[1], 1, -13, 12, -18, 22, -11, 12, -2, 7, 7, 2, 4);
      a.f(c[3], 2, -17, 12, -19, 20, -13, 13, -8, 5, -6);
      a.f(c[4], 6, -15, 12, -17, 18, -13, 13, -14, 9, -12);
      a.f(c[3], 3, -4, 11, -6, 17, -9, 11, -2, 5, 3);
      a.l(c[1], 15, -14, 12, -11, 9, -10);
      a.l(c[3], 1, -10, 2, -3, 1, 5);
      continue;
    }
    a.f(c[1], 1, -12, 12, -17, 19, -11, 15, -4, 5, -3, 1, -5);
    a.f(c[3], 1, -14, 10, -19, 17, -17, 20, -12, 14, -7, 7, -6, 2, -8);
    a.f(c[4], 4, -13, 9, -16, 17, -16, 15, -14, 8, -13);
    a.l(c[1], 19, -11, 14, -6, 9, -5, 5, -5);
    a.f(c[3], 2, -4, 9, -3, 8, 2, 1, 2);
    a.f(c[3], 1, 3, 9, 3, 7, 8, 0, 7);
    a.l(c[1], 8, 7, 11, 1, 14, -2);
    a.l(c[4], 2, -2, 6, -2);
  }
  chest.line(c[1], 0, -12, 0, -6, 1, -3, 0, 1);
  if (!p.motion.rear) {
    chest.line(c[1], -5, 2, 4, 2);
    chest.line(c[1], -5, 7, 4, 7);
  }
  const wrap = p.part('skirt', 7).turn(0, 8, p.motion.gait * 7);
  wrap.shape(wheat[0], wheat[2], -11, 6, 9, 6, 13, 8, 18, 18, 10, 17, 7, 21, 0, 15, -6, 18, -20, 17, -17, 12);
  for (let j = -2; j <= 2; j++) {
    const x = j * 6;
    wrap.fill(soot[1], x - 2, 9, x + 2, 10, x, 16);
  }
  wrap.shape(red[0], dusk[2], -13, 4, 6, 8, 12, 4, 13, 8, 3, 12, -14, 8);
  wrap.line(red[4], -12, 5, 4, 9, 12, 6);
  if (p.motion.rear) {
    const knot = wrap.turn(0, 8, p.motion.wind * 9);
    knot.shape(dusk[0], red[2], -4, 8, 1, 6, 7, 8, 11, 15, 6, 13, 7, 18, 0, 11, -5, 15, -10, 14);
    knot.line(red[4], 1, 8, 5, 9, 8, 13);
    stud(knot, 0, 9, copper, 3);
  } else stud(wrap, -7, 7, gold, 4);
}

// 每一行按托举、落地的节奏规定手腕和肘尖。下臂先把目标抄离地面，再交给上臂过顶。
const toss = {
  high: [
    [38, -15, 33, -5], [36, -7, 34, -13], [34, -20, 37, -9], [28, -32, 36, -20],
    [19, -43, 31, -30], [28, -38, 36, -24], [39, 1, 35, -14], [38, -12, 33, -4],
  ],
  low: [
    [30, 12, 32, 3], [29, 20, 32, 8], [28, 6, 33, 5], [30, -4, 39, -1],
    [35, -13, 38, 1], [32, -4, 37, 5], [25, 16, 28, 6], [26, 11, 30, 6],
  ],
  shift: [3, 13, 11, 9, 2, 10, 15, 4],
} as const;

function arm(p: Loom, d: number, c: Ramp, upper: boolean) {
  const m = p.motion;
  const impact = m.attack(-4, -8, 3, 11, 15, 9, 3, 0) + m.melee(-8, -12, 3, 14, 17, 11, 4, 0);
  const raise = upper ? m.attack(-6, -18, -14, 9, 28, 20, 4, 0) : m.attack(0, -10, -18, -11, 7, 8, 2, 0);
  const swing = upper ? m.gait * 6 : -m.gait * 7;
  const lift = m.throwing ? [0, 1, 2, 3].map(axis =>
    sampleKeys((upper ? toss.high : toss.low).map(key => key[axis]), m.key)) : undefined;
  const reach = lift ? sampleKeys(toss.shift, m.key) * (m.axial ? 0 : m.view === 2 ? 1.3 : 1) : 0;
  const handX = lift ? d * lift[0] + reach :
    d * (upper ? 37 : 26) + swing + impact * (d > 0 ? 0.6 : 1.7) - d * m.guard(2, 8, 15, 16, 8, 0);
  const handY = lift ? lift[1] :
    (upper ? -19 : 9) + raise + m.wind * d * 2 - m.guard(1, 5, 12, 14, 7, 0) + m.melee(0, -5, -12, -22, -19, -10, -3, 0);
  const a = p.part('sleeve', upper ? -2 : 7.1, d * 0.05);
  const ex = lift ? d * lift[2] + reach * 0.35 : 0.48 * handX + 18 * d;
  const ey = lift ? lift[3] : (upper ? -6 : 5) + 0.4 * raise;
  const ax = d * (upper ? 16 : 19), ay = upper ? -18 : -11;
  tube(a, c, ax, ay, ex, ey, 9, 7);
  const deltoid = nib(a, ax, ay, d < 0);
  deltoid.b(c[1], c[2], -3, -4, 4, -8, 11, -6, 13, 0, 11, 6, 6, 8, -1, 4);
  deltoid.f(c[3], -1, -4, 5, -7, 10, -5, 11, 0, 5, 0, 2, 4);
  deltoid.l(c[4], 2, -4, 6, -6, 9, -4);
  tube(a, c, ex, ey, handX, handY, 7, 5);
  const band = a.attach('mail', handX, handY, 0.8).offset(handX, handY)
    .turn(0, 0, Math.atan2(ey - handY, ex - handX) * 180 / Math.PI);
  tube(band, soot, 3, 0, 10, 0, 6, 7);
  tube(band, gold, 3, -6, 3, 6, 1.7);
  tube(band, copper, 10, -7, 10, 7, 1.6);
  stud(band, 7, -2, steel);
  const hand = a.part('hand', upper ? 2 : 10).offset(handX, handY).turn(0, 0, swing + d * m.swing * 18);
  if (lift && m.frame !== 7 && (upper || m.frame < 4)) {
    // 五指向内扣住目标，放手时张开。手腕围绕前臂末端转动。
    const tilt = sampleKeys(upper ? [29, 54, 17, 5, -8, 13, 86] : [56, 65, 34, 18], m.key);
    const palm = nib(hand.turn(0, 0, tilt * d), 0, 0, d > 0);
    const spread = m.frame === 5 || m.frame === 0;
    palm.b(c[0], c[2], -6, 2, -6, -3, -3, -6, 5, -5, 7, 2, 3, 6, -3, 5);
    palm.f(c[3], -4, -3, 1, -5, 5, -3, 5, 1, 2, 3, -3, 1);
    for (let j = 0; j < 4; j++) {
      const x = j * 3 - 4, tip = x + (spread ? j - 1 : 2), y = -8 - (j === 1 ? 3 : j === 2 ? 2 : 0);
      palm.b(c[0], c[3], x - 2, -3, x - 1, y + 2, tip, y, tip + 2, y + 1, x + 1, -4);
      palm.d(c[4], tip + 1, y + 1);
    }
    palm.b(c[1], c[3], 4, 3, 3, -2, 8, -4, 10, -2, 6, 2);
    palm.l(c[4], 5, -2, 8, -3);
    return;
  }
  const n = nib(hand, 0, 0, d < 0);
  n.b(c[0], c[2], -5, -6, 3, -8, 8, -5, 8, 3, 5, 6, -4, 6, -7, 2);
  n.f(c[3], -4, -5, 2, -7, 7, -4, 6, 1, 1, 1, -4, 4);
  n.l(c[4], -2, -5, 4, -6, 7, -3);
  for (let j = 0; j < 3; j++) n.l(c[1], j * 3 - 1, -2, j * 3, 2, j * 3 - 2, 5);
  n.l(c[0], -4, -1, -2, -3, 2, -1, 2, 1);
}

export const oniKing: Art = root => {
  const m = root.motion;
  const p = root.offset(47 + m.x * 0.6, 49 + m.y + m.attack(2, 2, -2, -1, 4, 3, 1, 0));
  arm(p, 1, clay, true);
  arm(p, -1, clay, true);
  legs(root, p);
  trunk(p, clay);
  if (m.rear) {
    const belt = p.part('ribbon', 7);
    belt.line(dusk[1], -11, -7, -7, -4, -5, 1, 0, 4, 5, 1, 7, -4, 11, -7);
    belt.line(dusk[2], -6, -6, 0, 0, 6, -6);
  } else {
    const necklace = p.part('ribbon', 8);
    necklace.line(soot[0], -13, -18, 0, -9, 13, -18);
    for (let j = -1; j <= 1; j++) stud(necklace, 8 * j, -9 - Math.abs(j) * 3, dusk, 4);
  }
  arm(p, 1, clay, false);
  arm(p, -1, clay, false);
  oniHead(p);
  if (m.throwing && m.frame === 6) {
    for (const d of [-1, 1]) {
      const stroke = p.part('trail', -3).offset(d * 30, -15);
      trail(stroke, [-d * 9, -27], [d * 20, -11], [d * 23, 21], 3, copper);
    }
  }
  if (m.striking && [4, 5].includes(m.frame)) {
    const t = p.part('flame', 10);
    for (let j = 0; j < 2; j++) {
      trail(t, [-9, 17 + j * 5], [10, 33], [38, 23 + j * 5], 2, wheat);
      spark(t, 21 + j * 10, 20, gold[3], 4 - j);
    }
  }
};
