import {
  blue, copper, flame, frost, gold, hoop, ice, jade, light, mint, navy, nib, pearl, raven, red,
  scatter, shard, sky, spark, steel, stud, trail, tube, wisp, type Art, type Loom, type Ramp
} from './ink';
import { dial } from './mechanisms';
import { shaft } from './equipment';
import { steamVent } from '../aura/fire';

type Frame = 'six' | 'sentinel' | 'steam';

function greaves(root: Loom, p: Loom, frame: Frame) {
  const m = root.motion, large = frame === 'steam', quick = frame === 'six';
  const c = large ? navy : steel;
  const boot = large ? red : quick ? steel : navy;
  for (const d of [-1, 1]) {
    const front = d > 0;
    const stride = d * m.gait;
    const [x, y] = p.point(d * (large ? 9 : quick ? 6 : 7), 2);
    const stance = large ? 17 : quick ? 14 : 16;
    const dx = 46 + (d > 0 ? 1 : 0) + d * (m.axial ? (quick ? 10 : 11) : stance) + stride * 11;
    const dy = 87 - (front ? 0 : 2) - (stride > 0 ? m.pose.stepLift : 0);
    const kx = x + (dx - x) * 0.53 + (m.axial ? 0 : 3) + stride * 3;
    const ky = (y + dy) * 0.5 - (quick ? 1 : 2) - Math.abs(stride) * 4;
    const q = root.part('leg', front ? 4 : 0);
    tube(q, steel, x, y, kx, ky, large ? 8 : quick ? 5 : 6, large ? 6 : 4);
    tube(q, navy, kx, ky, dx, dy - 6, large ? 7 : 5, large ? 7 : 4);
    const leg = q.offset(dx, dy - 6);
    const n = nib(leg, 0, 0, !front);
    const w = large ? 10 : quick ? 6 : 7, h = ky - dy + 6;
    n.b(c[0], c[2], -w, 0, -w + 1, h + 1, -w + 5, h - 4, w, h - 2, w - 1, -3, w + 3, 1, 1, 4);
    n.f(c[3], -1, 1, -3, h + 1, w - 1, h, w - 3, -5, w - 4, -2, w, 0);
    n.l(c[4], -1, h + 3, 0, -1, 3, 0);
    n.l(c[1], 3, -4, 4, h + 2);
    const shoe = nib(leg, 0, 0, m.axial && !front);
    shoe.b(boot[0], boot[2], -w, 4, -w, -1, 1, -2, w + 4, 1, w + 7, 5, w, 7, -w, 7);
    shoe.f(boot[3], -w + 2, 2, 0, -1, w + 3, 2, w + 4, 4, w - 3, 5, 1, 2);
    shoe.l(boot[4], -w + 1, 1, 1, -1, w, 2);
    shoe.l(steel[1], -w + 1, 5, w + 4, 5);
    if (!large) shard(q, quick ? mint : gold, kx + d * 4, ky + 5, d * 7, -14, 3);
    const knee = quick ? jade : gold;
    shard(q, knee, kx, ky + 7, 1, -14, large ? 8 : 5);
    stud(q, kx, ky - 1, quick ? ice : steel, large ? 4 : 3);
    if (large) {
      n.l(gold[2], -9, -4, 1, -2, 8, -5);
      n.l(steel[3], -8, -7, -2, -6);
    } else if (quick) {
      n.l(jade[1], -4, h + 2, -3, -4, 1, -2);
      n.l(mint[3], -3, h + 3, -2, -5);
    }
  }
}

// 面甲宽度控制在肩甲内缘之间，额冠和下巴以同一颈轴对准。正侧面只压缩远侧的眼隙。
function helmet(root: Loom, frame: Frame) {
  const m = root.motion;
  const steam = frame === 'steam', lord = frame === 'sentinel';
  const trim = steam ? red : lord ? gold : jade;
  const c = steam ? navy : steel;
  const shift = m.axial ? 0 : m.view === 2 ? 3 : 1;
  const h = root.part('head', 6).offset(shift, -26 + m.wind);
  const w = steam ? 12 : 10;
  h.shape(c[0], c[2], -w, 1, -w + 1, -7, -5, -11, 3, -11, w - 1, -7, w, 2, 6, 8, 2, 10, -7, 8);
  h.fill(c[3], 1 - w, -3, -6, -9, 2, -10, 8, -7, 5, -3, 0, -5, -6, -2);
  h.line(c[4], -7, -6, -4, -9, 2, -9);
  for (const d of [-1, 1]) {
    const side = h.part('headdress', d < 0 ? 8 : 4);
    const n = nib(side, d * (w - 2), 0, d < 0);
    n.b(c[0], c[2], -2, -4, 2, -7, 4, -6, 5, 7, 2, 9, -1, 6);
    n.l(c[4], 1, -4, 2, 4, 4, 6);
    n.l(trim[2], -1, 2, 3, -1, 3, 4);
    if (steam) {
      n.b(gold[0], gold[2], -6, -2, -5, -6, 4, -10, 9, -17, 9, -8, 3, -4);
      n.l(gold[4], -4, -5, 5, -10, 8, -14);
    } else {
      shard(side, trim, d * (w - 1), -2, d * (lord ? 5 : 8), lord ? -18 : -11, 2.7);
      shard(side, steel, d * (w - 1), 0, d * 7, -6, 2.3);
    }
  }
  if (m.rear) {
    h.line(c[1], -7, -4, 0, -6, 7, -4, 6, 4, 1, 7, -5, 5);
    h.line(trim[3], -4, -3, 4, -3);
    h.line(steel[1], -3, 0, 3, 0);
    return;
  }
  const eye = h.part('face', 9).offset(shift, 0);
  eye.shape(steel[0], raven[0], -9, -5, -2, -3, 2, -3, 8, -6, 7, 2, 2, 6, -6, 3);
  for (const d of [-1, 1]) {
    if (m.view === 2 && d > 0) continue;
    const lens = nib(eye, 0, 0, d < 0);
    const x = d === 1 && !m.axial ? 5 : 7;
    lens.f(trim[3], 1, 0, x, -3, x - 1, 0, 2, 1);
    lens.l(light(steam ? gold[4] : lord ? ice[4] : mint[4]), 2, 0, x - 1, -2);
    lens.l(c[4], 1, -2, x + 1, -5);
    lens.f(c[3], 3, 3, x, 1, x - 1, 5, 3, 8);
  }
  eye.shape(steel[0], steel[2], -5, 2, 0, 1, 5, 3, 3, 8, 0, 10, -4, 7);
  eye.fill(steel[4], -3, 4, 0, 2, 1, 7, -1, 8);
  eye.line(c[1], 1, 3, 3, 4, 1, 8);
  if (lord) {
    shard(eye, gold, 0, 0, 0, -20, 3);
    gemPlate(eye, -6, blue);
  } else {
    shard(eye, trim, 0, -2, 0, -12, 4);
    eye.dot(steel[4], 0, -6, -1, -7);
  }
}

function gemPlate(p: Loom, y: number, c: Ramp) {
  const q = p.part('mail', 10);
  q.shape(gold[0], gold[2], -5, y, -1, y - 5, 4, y, 0, y + 5);
  q.fill(c[2], -3, y, 0, y - 3, 2, y, 0, y + 3);
  q.dot(c[4], 0, y - 2, 0, y - 1);
}

function cuirass(p: Loom, frame: Frame) {
  const m = p.motion, lord = frame === 'sentinel';
  const trim = lord ? gold : jade;
  const core = p.part('torso', 4);
  if (lord) core.shape(raven[0], navy[1], -15, -17, -5, -22, 8, -21, 16, -17, 10, 2, 13, 6, 0, 9, -10, 6);
  else {
    core.shape(raven[0], navy[1], -14, -19, -5, -24, 7, -23, 14, -19, 8, -5, 8, 1, 11, 5, 0, 9, -10, 6, -8, -4);
    core.line(steel[2], -8, -2, 0, 0, 8, -2);
    core.line(jade[2], -7, 0, 0, 2, 7, 0);
  }
  for (const d of [-1, 1]) {
    const plate = core.part('mail', 6);
    const a = nib(plate, 0, lord ? 0 : -2, d < 0);
    a.b(steel[0], steel[2], 0, -12, 9, -19, 16, -17, 16, -12, 10, -6, 5, -5, 0, -7);
    a.f(steel[3], 2, -12, 11, -18, 15, -16, 12, -12, 8, -10, 9, -13);
    a.l(pearl[4], 1, -10, 10, -16, 14, -16);
    a.l(trim[3], 2, -7, 10, -7, 15, -12);
    a.l(steel[3], 2, -3, 8, -4, 10, -6);
    a.l(steel[2], 2, 0, 8, -2, 9, -4);
    const hip = nib(p.part('mail', 6).turn(d * 8, 3, d * 5 + m.gait * 6), lord ? 0 : -2 * d, 0, d < 0);
    const len = lord ? 22 : 11;
    hip.b(navy[0], steel[2], 4, 4, 13, 0, 21, len - 3, 16, len + 1, 10, len - 3);
    hip.f(pearl[3], 6, 5, 11, 2, 16, len - 3, 12, len - 5);
    hip.l(trim[3], 9, 5, 14, len - 4, 19, len - 6);
  }
  if (!m.rear) gemPlate(core, lord ? -12 : -14, lord ? sky : mint);
  if (lord) {
    const t = p.part('ribbon', 9).turn(0, 4, m.wind * 9);
    t.shape(gold[0], navy[2], -6, 4, 6, 4, 4, 24, -1, 29, -7, 22);
    t.line(gold[3], 4, 6, 3, 22, 0, 26, -5, 21);
    shard(t, gold, 0, 7, -1, 14, 3);
  }
  stud(p.part('mail', 9), 0, 3, trim, 4);
}

function pauldron(p: Loom, d: number, c: Ramp, trim: Ramp) {
  const shoulder = p.part('mail', 8).offset(d * 17, -14).turn(0, 0, d * (p.motion.wind * 3));
  const a = nib(shoulder, 0, 0, d < 0);
  a.b(c[0], c[2], -6, -4, -1, -10, 8, -8, 14, 1, 10, 1, 13, 6, 2, 5, -4, 1);
  a.f(c[3], -4, -3, 1, -8, 7, -7, 10, -1, 5, -3, 1, 0);
  a.l(c[4], -3, -4, 0, -8, 6, -7);
  a.l(trim[3], -1, 2, 7, 3, 11, 4);
  a.l(c[1], 3, 0, 7, -1, 11, 0);
  stud(shoulder, 0, -2, trim);
}

function knifeArm(p: Loom, d: number, row: number) {
  const m = p.motion;
  const q = p.part('sleeve', row === 2 ? 8.2 : row === 1 ? -1 : -4, d * 0.11);
  const upper = row === 0;
  const start = upper ? -19 : row === 1 ? -13 : -9;
  const bend = m.attack(-4, -7, 2, 6, 5, 3, 0, 0) + 2 * d * m.gait;
  const elbow = upper ? -27 : row === 1 ? -7 : 1;
  const joint = d * (upper ? 17 : row === 1 ? 22 : 17) + bend;
  const x = d * (upper ? 24 : row === 1 ? 28 : 19) + m.attack(-5, -6, 1, 9, 10, 6, 2, 0);
  const y = (upper ? -23 : row === 1 ? -8 : 10) + m.gait * 4 * d +
    m.attack(-3, -8, -3, 5, 9, 6, 2, 0) * (row === 1 ? -1 : 1);
  tube(q, raven, 12 * d, start, joint, elbow, 4, 3.5);
  tube(q, steel, joint, elbow, x, y, 4, 5);
  stud(q, joint, elbow, gold, 4);
  const blade = shapedBlade(q, x, y, upper ? 19 : row === 1 ? 22 : 28, d, (upper ? -12 : row === 1 ? 32 : 70) + m.gait * 7 +
    (d < 0 ? m.attack(-7, -24, 8, 66, 112, 84, 21, 0) : m.attack(-12, -38, 4, 53, 78, 52, 11, 0)));
  if (m.striking && m.frame === 3 && d > 0)
    trail(blade, [-7, -20], [9, -28], [16, 3], 2, mint);
}

function shapedBlade(a: Loom, x: number, y: number, len: number, d: number, angle: number) {
  const q = a.attach('blade', x, y, 1.4, d * 0.13).offset(x, y).turn(0, 0, d * angle);
  const t = nib(q, 0, 0, d < 0);
  t.b(jade[0], jade[2], -4, -5, -3, 2 - len, 2, -len - 3, 5, 8 - len, 3, -4);
  t.f(mint[3], 0, -5, 1, -len, 3, 7 - len, 2, -7);
  t.l(light(mint[4]), -2, -6, -1, 5 - len, 1, 1 - len);
  t.b(steel[0], steel[3], -6, -7, -1, -4, 6, -8, 7, -3, 1, 1, -6, -2);
  t.l(gold[3], -4, -4, 1, -2, 6, -5);
  stud(q, 0, 0, steel, 4);
  return q;
}

export const combatMk2: Art = root => {
  const m = root.motion;
  const p = root.offset(46 + m.x, 44 + m.y);
  greaves(root, p, 'six');
  for (const d of [1, -1]) {
    knifeArm(p, d, 0);
    knifeArm(p, d, 1);
  }
  cuirass(p, 'six');
  helmet(p.offset(0, -2), 'six');
  for (const d of [1, -1]) {
    knifeArm(p, d, 2);
    pauldron(p.offset(-2 * d, -2), d, steel, jade);
  }
  if (m.striking && m.frame >= 2 && m.frame <= 4) {
    for (const d of [1, -1]) trail(p, [d * 7, -17], [32, 0], [41, d * 19], 2, mint);
  }
};

export const purityTitan: Art = root => {
  const m = root.motion, p = root.offset(46 + m.x, 47 + m.y);
  const halo = p.part('trail', -8).offset(m.axial ? 0 : -9, -16).turn(0, 0, m.phase * 9.55);
  hoop(halo, 0, 0, 29, 29, steel, 3);
  for (let i = 0; i < 6; i++) {
    const a = halo.turn(0, 0, i * 60);
    hoop(a, 0, 0, 30, 30, gold, 3, 8, 47);
    shard(a, sky, 0, -25, 0, -11, 4);
  }
  const hair = p.part('mane', m.rear ? 8 : -5).turn(-8, -23, 5 * m.wind + 16 * m.travel);
  const fall = () => {
    hair.shape(navy[0], navy[1], -7, -21, -25, -9, -31, 7, -45, 21, -37, 21, -40, 28, -19, 22, -5, 28, 8, 11);
    hair.fill(navy[3], -11, -16, -24, -6, -23, 1, -38, 18, -30, 15, -33, 22, -11, 10);
    hair.line(gold[3], -9, -8, -21, 5, -22, 10, -37, 23);
    hair.shape(steel[0], steel[2], 5, -27, -8, -31, -18, -21, -20, -7, -31, 1, -25, 1, -30, 9, -17, 5, -8, -12, 0, -15);
    hair.fill(pearl[3], -4, -27, -10, -26, -15, -21, -18, -6, -27, 0, -19, -1, -22, 4, -14, 0, -10, -15);
    hair.line(pearl[4], -9, -26, -15, -20, -16, -10, -22, -2);
  };
  if (!m.rear) fall();
  greaves(root, p, 'sentinel');
  cuirass(p, 'sentinel');
  const hand = p.part('sleeve', 6);
  const lift = m.attack(-5, -7, -9, -4, 1, 2, 1, 0);
  const x = 22 + m.swing * 5, y = -4 + lift;
  for (const d of [1, -1]) {
    const u = d === 1 ? x : -22 - m.wind * 2;
    tube(hand, steel, 12 * d, -15, 20 * d, 0, 6, 5);
    tube(hand, pearl, d * 20, 0, u, y, 5, 4);
    pauldron(p, d, pearl, gold);
    stud(hand, u, y, navy, 5);
  }
  helmet(p, 'sentinel');
  if (m.rear) fall();
  const core = hand.part('sphere', 10).offset(-23 - m.wind * 2, y - 11);
  dial(core, 0, 0, 8, navy, ice);
  scatter(core, 0, 0, ice, 12, 4, m.phase);
  const pole = shaft(hand.offset(x, y), 9, 11 + m.gait * 5 + m.attack(-16, -24, 31, 62, 71, 47, 21, 0) + m.melee(-15, -33, 17, 62, 97, 61, 16, 2), 29, 36, navy, gold);
  const blade = pole.attach('blade', 0, -24, 1, 0, -0.11);
  for (const d of [-1, 1]) {
    const a = nib(blade, 0, 0, d < 0);
    a.b(gold[0], gold[2], 0, -19, 10, -27, 11, -39, 7, -33, 5, -35, 6, -29, 0, -26);
    a.l(gold[4], 1, -22, 8, -28, 10, -35);
  }
  blade.release(0, -40);
  shard(blade, steel, 0, -23, 0, -22, 5);
  shard(blade, ice, 0, -23, 0, -18, 3);
  stud(blade, 0, -24, gold, 4);
  stud(hand.part('hand', 11), x, y, steel, 4);
  if (m.striking) {
    spark(blade, 0, -28, ice[3], m.attack(2, 4, 6, 11, 7, 4, 2, 0));
    if (m.frame === 3 || m.frame === 4) blade.line(light(frost), 0, -26, 0, -48);
  }
};

function piston(p: Loom, d: number) {
  const m = p.motion;
  const push = d > 0 ? m.attack(-5, -9, 8, 18, 16, 10, 3, 0) : m.attack(1, 6, 3, -2, -5, -3, -1, 0);
  const x = (d > 0 ? 21 : 24) * d + push - m.gait * d * 4;
  const y = 8 + d * m.gait * 5 + m.guard(-6, -13, -17, -17, -10, -3) +
    (d > 0 ? m.attack(-5, -8, -11, -15, -13, -8, -3, 0) : 0);
  const frame = p.part('mail', d < 0 ? 9 : 5);
  const elbow = x * 0.53 + 9 * d;
  tube(frame, steel, 16 * d, -16, elbow, 1, 8, 6);
  tube(frame, copper, elbow, 0, x, y, 6, 6);
  stud(frame, elbow, 0, steel, 7);
  const fist = frame.attach('mail', x, y, 2).offset(x, y).turn(0, 0, -10 * d - push * 2);
  const a = nib(fist, 0, 0, d < 0);
  a.b(navy[0], navy[2], -11, -4, -8, -11, 3, -13, 11, -8, 12, 4, 8, 12, -6, 10, -11, 6);
  a.f(navy[3], -9, -4, -7, -10, 3, -12, 8, -8, -1, -8, -7, -3, -6, 1);
  a.l(steel[4], -7, -8, -5, -10, 1, -11);
  for (let j = 0; j < 3; j++) {
    const v = j * 5 - 7;
    a.b(steel[0], steel[1], 1, v, 10, v, 12, v + 2, 10, v + 5, 2, v + 4);
    a.l(steel[3], 2, v + 1, 9, v + 1, 11, v + 3);
    a.d(steel[4], 9, v + 1);
  }
  a.l(gold[2], -8, -3, -5, 3, -9, 6);
  a.l(gold[4], -9, -3, -6, 3);
  if (push >= 8) {
    const nozzle = fist.attach('flame', -10, 0, -1).offset(-9, 0).turn(0, 0, -85);
    wisp(nozzle, flame, 0, 0, -2, 1.48);
    hoop(fist, 6, 0, 6, 16, gold, 2, 70, 279);
    scatter(fist, 9, 0, flame, 15, 5, m.phase);
  }
}

export const hisoutensoku: Art = root => {
  const m = root.motion;
  const p = root.offset(45 + m.x * 0.68, 46 + m.y);
  greaves(root, p, 'steam');
  for (const d of [1, -1]) {
    const vent = p.part('bore', -3).offset(d * 20, -26).turn(0, 0, d * 8);
    tube(vent, steel, 0, 11, 0, -13, 5);
    tube(vent, copper, -6, -11, 6, -11, 3);
    vent.oval(steel[0], 0, -14, 7, 3); vent.oval(copper[2], 0, -15, 6, 2);
    vent.oval(raven[0], 0, -15, 4, 1);
    vent.aura(0, -15, steamVent, d);
  }
  const pylon = p.part('torso', 4);
  tube(pylon, navy, 0, -20, 0, 9, 13, 10);
  for (let j = 0; j < 3; j++) tube(pylon, j === 2 ? gold : steel, -11, j * 4 - 3, 11, j * 4 - 3, 2);
  for (const d of [-1, 1]) {
    const a = nib(pylon, 0, -12, d < 0);
    a.b(red[0], red[2], -1, -11, 11, -15, 20, -10, 18, 1, 9, 9, 0, 11);
    a.f(red[3], 1, -10, 11, -14, 19, -10, 10, -8, 2, 1);
    a.l(red[4], 5, -11, 11, -13, 17, -10);
    a.l(gold[3], 3, 6, 9, 7, 15, 2);
    a.l(red[1], 12, 4, 17, -4, 17, 0);
    a.d(gold[4], 14, -6, 15, -5);
  }
  helmet(p.offset(0, -2), 'steam');
  if (!m.rear) {
    const core = p.part('bore', 9).offset(0, -10);
    dial(core, 0, 0, 10, gold, flame);
    core.line(steel[0], -6, -1, 6, -1);
    core.line(steel[0], -5, 3, 5, 3);
    core.dot(light(frost), -3, -4, -4, -3);
  }
  piston(p, 1);
  piston(p, -1);
  for (const d of [-1, 1]) {
    const shoulder = p.part('mail', 8).offset(d * 21, -17).turn(0, 0, 8 * d - m.gait * 5);
    const a = nib(shoulder, 0, 0, d < 0);
    a.b(navy[0], navy[1], -10, -3, -5, -11, 8, -10, 13, -3, 13, 9, 8, 6, 6, 12, -7, 8, -10, 4);
    a.f(navy[3], -9, -2, -4, -9, 6, -9, 12, -3, 1, -2, -4, 2);
    a.f(navy[2], -4, 4, 0, 0, 12, -2, 12, 5, 6, 3, 3, 7);
    a.l(steel[4], -8, -3, -4, -9, 4, -8);
    a.l(gold[2], -7, 3, 1, 8, 5, 4, 12, 7);
    a.l(gold[4], -6, 2, 0, 6, 4, 3);
    a.b(red[0], red[2], -6, -10, 0, -14, 9, -13, 13, -6, 8, -8, 1, -9);
    a.l(red[4], -3, -11, 3, -13, 8, -12);
    stud(shoulder, 2 * d, 0, gold, 3);
  }
};
