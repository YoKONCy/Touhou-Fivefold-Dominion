import {
  copper, flame, frost, gold, light, nib, pearl, raven, red, scatter, shard, soot,
  trail, tube, wheat, wisp, type Art, type Loom
} from './ink';
import { lavaCrack, lavaVent } from '../aura/fire';

// 玄武岩的顶面受光，底面留出红色透光裂缝。碎甲爪的指节与刀锋分开转动。
function ridge(p: Loom, x: number, y: number, w: number, h: number) {
  const a = nib(p, x, y);
  a.b(soot[0], soot[1], -w, h * 0.47, -w, -h * 0.56, -w * 0.5, -h, w * 0.45, -h + 3, w, -h * 0.2,
    w * 0.87, h * 0.6, w * 0.53, h, 0, h * 0.78, -w * 0.7, h);
  a.f(soot[2], -w + 1, 1 - h * 0.56, -w * 0.5, 1 - h, w * 0.4, 4 - h, w * 0.85, 0, w * 0.42, h * 0.14, 0, 0, -w * 0.44, 1);
  a.f(soot[3], 1 - w, -h * 0.45, -w * 0.5, 2 - h, w * 0.39, 4 - h, 0, -h * 0.5, -w * 0.5, -h * 0.15);
  a.l(soot[4], -w + 3, -h * 0.6, -w * 0.49, 2 - h, 0, -h + 3);
  a.l(red[1], -w + 2, h * 0.34, -w * 0.41, h * 0.16, -w * 0.27, h * 0.52, 0, h * 0.41, w * 0.36, h * 0.78);
  a.l(flame[3], -w + 3, h * 0.39, -w * 0.45, h * 0.26, -w * 0.36, h * 0.56, -1, h * 0.5);
  a.d(light(gold[3]), -w * 0.5, h * 0.37, 0, h * 0.5);
}

function arm(p: Loom, d: number) {
  const m = p.motion, near = d < 0;
  const lunge = near ? m.attack(-5, -7, 8, 25, 36, 29, 12, 2) : m.attack(-4, -10, -3, 5, 6, 5, 3, 0);
  const x = 26 * d + lunge + 4 * d * m.gait;
  const y = 12 + m.gait * 3 * d + m.guard(0, -5, -12, -12, -6, 0) +
    (near ? m.attack(-8, -22, -38, -26, 4, 3, 2, 0) : m.attack(1, 3, -1, -5, -14, -11, -4, 0));
  const shoulder = p.part('mount', near ? 8 : 2, 0.09 * d);
  const e = 31 * d + lunge * 0.45;
  tube(shoulder, raven, 16 * d, -15, e, Math.min(-2, y), 12, 9);
  tube(shoulder, soot, e, Math.min(-2, y), x, y, 9, 12);
  ridge(shoulder, 20 * d, -13, 14, 14);
  shoulder.aura(29 * d, -27, lavaVent, d);
  for (let i = 0; i < 3; i++) {
    const a = shoulder.attach('blade', d * (16 + i * 6), -20 + i * 2, 1);
    shard(a, i === 1 ? flame : copper, d * (14 + i * 6), i * 3 - 20, d * (5 + i * 3), i * 3 - 17, 5);
    shard(a, soot, d * (14 + i * 6), i * 3 - 19, d * (4 + i * 3), i * 3 - 14, 4);
  }
  const wrist = shoulder.part('mail', near ? 11 : 4).offset(x, y).turn(0, 0,
    (near ? -12 : 9) + m.gait * d * 8 + (near ? m.attack(-6, 21, 62, -7, -61, -48, -18, 0) : m.swing * 7));
  ridge(wrist, 0, 0, 12, 12);
  wrist.aura(-4, 5, lavaCrack, d);
  for (let i = -1; i <= 1; i++) {
    const claw = wrist.attach('blade', i * 6, 6, 0.7).offset(i * 6, 5).turn(0, 0, -i * 7);
    const a = nib(claw, 0, 0, m.axial && near);
    a.b(copper[0], copper[2], -4, -1, 2, -2, 5, 6, 4, 14, 0, 19, 0, 11, -3, 7);
    a.f(flame[3], -3, 0, 0, 0, 3, 6, 2, 12, 0, 8);
    a.l(gold[4], 1, 0, 4, 6, 3, 12, 1, 16);
    a.l(light(flame[4]), -2, 1, 0, 6, 0, 9);
    if (near && m.striking && m.frame === 3) trail(claw, [-7, -11], [18, 4], [5, 26], 3, flame);
  }
}

export const behemoth: Art = root => {
  const m = root.motion;
  const p = root.offset(44 + 0.68 * m.x, 51 + m.y + m.attack(1, -3, -4, -2, 2, 1, 0, 0));
  const tail = p.part('mane', -4).offset(-16, 4).turn(0, 0, m.wind * 9);
  tube(tail, raven, 0, 0, -17, 7, 11, 8);
  tube(tail, soot, -16, 7, -29, -6, 8, 3);
  shard(tail, flame, -27, -3, -7, -9, 4);
  for (const d of [-1, 1]) {
    const leg = root.part('leg', d < 0 ? 4 : -3);
    const step = m.gait * d;
    const x = 44 + d * 13 + step * 11;
    const bottom = 87 - (step > 0 ? m.pose.stepLift : 0);
    const [u, v] = p.point(d * 9, 3);
    tube(leg, raven, u, v, x + d * 4, bottom - 12, 12, 9);
    ridge(leg, x, bottom - 10, 11, 10);
    for (let i = -1; i <= 1; i++) shard(leg, wheat, x + i * 6, bottom - 6, 4, 7, 3);
  }
  const back = p.part('mount', 2);
  back.shape(soot[0], raven[1], -27, -17, -17, -29, -6, -32, 11, -27, 27, -11, 21, 11, 9, 22, -10, 21, -20, 10);
  for (let i = -2; i <= 2; i++) {
    const x = i * 9;
    const spike = back.part('plume', 0).turn(x, -21, 12 * i);
    shard(spike, flame, x, -17, 0, -23, 8);
    shard(spike, soot, x, -15, 1, -21, 6);
  }
  ridge(back, 0, 1, 18, 16);
  back.line(flame[2], -12, 4, -4, 6, 0, 3, 7, 8, 14, 5);
  back.line(light(flame[4]), -5, 6, 1, 5, 2, 11);
  back.aura(1, 7, lavaCrack);
  arm(p, 1);
  const h = p.part('head', 9).offset(m.axial ? 0 : 7, -13 + 2 * m.wind);
  ridge(h, 0, 0, 16, 13);
  for (const d of [-1, 1]) {
    const a = nib(h, d * 11, -3, d < 0);
    a.b(copper[0], copper[2], -3, -1, 0, -6, 10, -11, 13, -21, 16, -11, 11, -4, 5, 1);
    a.f(wheat[3], 0, -2, 2, -6, 11, -10, 13, -17, 14, -11, 10, -6);
    a.l(wheat[4], 3, -6, 11, -10, 13, -14);
    a.d(gold[4], 2, -4);
  }
  if (!m.rear) {
    const a = h.part('face', 12).offset(m.axial ? 0 : 2, 0);
    a.shape(soot[0], soot[1], -12, 0, -6, -4, 6, -5, 13, 2, 11, 12, 5, 17, -5, 16, -12, 10);
    const open = m.attack(0, 3, 4, 5, 5, 3, 0, 0);
    a.fill(red[0], -9, 7, -3, 5, 9, 6, 8, 11 + open, 0, 13 + open, -7, 11 + open);
    a.fill(flame[3], -7, 8, 7, 7, 5, 10 + open, 1, 11 + open, -5, 10 + open);
    for (const d of [-1, 1]) {
      const n = nib(a, 0, 0, d < 0);
      n.f(soot[0], 1, -2, 12, -6, 8, 1, 3, 2);
      n.l(light(gold[4]), 2, 0, 8, -2);
      n.d(frost, 5, -1);
      n.b(copper[0], pearl[3], 5, 12 + open, 10, 10, 11, 2, 7, 8);
      n.l(frost, 9, 9, 10, 5);
      shard(a, wheat, d * 3, 7, 0, 3, 1.4);
    }
    a.line(soot[0], -4, 3, -1, 4, 3, 3);
    if (open > 2) wisp(a.turn(0, 9, 79), flame, 0, 9, 3, 0.7);
  }
  arm(p, -1);
  if (m.striking && m.frame === 4) scatter(p, 18, 19, gold, 18, 6, m.phase);
};
