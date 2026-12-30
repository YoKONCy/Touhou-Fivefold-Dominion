import { frost, gold, nib, shard, stud, tube, type Loom, type Ramp } from './ink';
import { frostFall } from '../aura/magic';
import type { Motion } from './motion';

// 负值为扬翼，正值为下压。巨鹏短促重拍，天鹰长时间平展，火鸟让外羽多留一拍。
function flap(m: Motion) {
  switch (m.flight) {
    case 'soar': return m.run(-0.3, -0.75, -0.22, 0.66, 0.28, 0.1, 0.06, -0.04);
    case 'thunder': return m.run(-0.8, -1.07, 0.06, 1.22, 1.07, 0.5, 0.07, -0.3);
    case 'plume': return m.run(-0.55, -0.89, -0.79, -0.1, 0.56, 0.91, 0.52, -0.03);
    case 'tengu': return m.run(-0.34, -0.74, 0.47, 0.95, 0.72, 0.51, 0.39, 0.13);
    case 'raven': return m.run(-1, -0.46, 0.85, 1.09, 0.59, -0.02, -0.66, -0.95);
    case 'scarlet': return m.run(-0.52, -0.87, -0.54, 0.52, 0.91, 0.63, 0.12, -0.12);
    case 'imp': return m.run(-0.5, -0.8, -0.41, 0.43, 0.89, 0.53, 0.17, -0.16);
    case 'sprite': return m.run(-0.72, -0.28, 0.27, 0.62, 0.18, -0.17, -0.63, -0.78);
    case 'faerie': return m.run(-0.64, -0.57, -0.3, 0.16, 0.49, 0.64, 0.41, -0.05);
    default: return m.run(-0.84, -0.43, 0.52, 1, 0.73, 0.24, -0.52, -1);
  }
}

function shoulder(p: Loom, d: number, reach: number, roll: number) {
  const m = p.motion;
  const near = d < 0 || m.axial;
  const visible = m.axial ? 1 : m.view === 2 ? (near ? 0.97 : 0.46) : near ? 1 : 0.82;
  const beat = m.moving ? flap(m) :
    m.striking ? m.attack(-0.45, -0.86, -0.37, 0.95, 1, 0.65, 0.23, -0.17) : m.wind * 0.26;
  const flip = d < 0;
  const angle = d * (roll + beat * 22 + m.guard(2, 6, 15, 16, 9, 0) + m.hit(7, 19, 14, 5));
  const t = p.part('plume', (m.rear ? 6 : -5) + (near ? 2 : -2), d * (near ? 0.09 : -0.15), 0.04, [0, 0])
    .turn(0, 0, angle);
  const fold = m.flight ? m.run(0.09, 0.04, 0, 0, 0.04, 0.15, 0.23, 0.18) : 0;
  const wrist = m.flight ? Math.sin(m.phase - 0.24) * 0.27 * m.travel : 0;
  return { t, a: nib(t, 0, 0, flip), span: visible * reach * (1 - fold), beat, wrist };
}

// 上臂收拢时腕指仍撑住翼膜，各指骨末端之间留一道弧口。
export function batWings(p: Loom, bone: Ramp, film: Ramp, span = 40, roll = 0) {
  for (const d of [-1, 1]) {
    const { t, a, span: w, beat, wrist } = shoulder(p.offset(d * 7, -9), d, span, roll);
    const h = span * 0.58;
    const x = w * (0.54 + wrist * 0.23), y = -h * (0.78 - 0.14 * beat + wrist);
    a.b(bone[0], film[1], 0, 1, w * 0.25, -h * 0.25, x, y, w * 0.82, -h * 0.95, w, -h * 0.86,
      w * 0.94, -h * 0.62, w, -h * 0.18, w * 1.03, h * 0.29, w * 0.87, 0, w * 0.73, -1, w * 0.72, h * 0.62,
      w * 0.55, h * 0.29, w * 0.41, h * 0.27, w * 0.31, h * 0.81, w * 0.19, h * 0.35, 0, h * 0.28);
    a.f(film[2], x + 2, y + 2, w * 0.84, -h * 0.82, w * 0.96, -h * 0.82, w * 0.89, -h * 0.65, w * 0.98, 0, w * 0.87, -4, w * 0.7, -5);
    a.f(film[2], x - 1, y + 5, w * 0.66, h * 0.35, w * 0.51, h * 0.16, w * 0.41, h * 0.18);
    a.f(film[3], x + 3, y + 5, w * 0.89, -h * 0.67, w * 0.87, -h * 0.41, w * 0.82, -h * 0.48);
    a.l(film[3], x - 2, y + 7, w * 0.46, 1, w * 0.43, h * 0.17);
    a.l(bone[0], w * 0.32, h * 0.72, x, y + 1, w * 0.69, 1, w * 0.72, h * 0.58);
    a.l(bone[2], w * 0.33, h * 0.63, x - 1, y + 1, w * 0.68, 1, w * 0.7, h * 0.5);
    a.l(bone[0], x, y, w * 0.84, -h * 0.45, w * 1.02, h * 0.2);
    tube(t, bone, 0, 1, d * x * 0.58, y * 0.3, 3, 2);
    tube(t, bone, d * x * 0.58, y * 0.3, d * x, y, 2.6, 2.2);
    tube(t, bone, d * x, y, d * w * 0.85, -h, 2.3, 1.2);
    a.l(bone[4], x + 1, y - 1, w * 0.81, -h);
    a.b(bone[0], bone[3], x - 2, y, x - 1, y - 6, x + 3, y - 9, x + 2, y - 2);
    stud(t, d * x, y, bone);
  }
}

// 飞羽由长到短向腕部铺叠。羽根参照同一个翼腕，收翼时翎尖错开。
export function featherWings(p: Loom, base: Ramp, cap: Ramp, tip: Ramp, span = 40, roll = -10,
  atTip?: (pen: Loom, x: number, y: number, side: number, index: number) => void) {
  for (const d of [-1, 1]) {
    const { t, span: w, beat, wrist } = shoulder(p.offset(d * 6, -8), d, span, roll);
    const h = span * 0.57;
    const elbow = w * 0.52, y = -h * (0.46 - beat * 0.21);
    const wing = nib(t, 0, 0, d < 0);
    wing.b(base[0], base[1], 0, 0, elbow, y, w * 0.84, y - 1, w * 0.92, 0, w * 0.75, 9, w * 0.41, 16, w * 0.24, 11, 0, 6);
    for (let j = 6; j >= 0; j--) {
      const dx = (1 - j * j * 0.016) * w;
      const dy = h * (-1.45 + j * 0.51 - j * j * 0.015 + beat * 0.38 - wrist * (1 - j / 7));
      const u = elbow * (1 - 0.12 * j), v = y + j * 2.3;
      const pen = t.attach('plume', d * u, v, (6 - j) * 0.28, d * 0.04);
      const a = nib(pen, 0, 0, d < 0);
      a.b(base[0], base[2], u - 3, v - 2, dx * 0.82, dy * 0.6 + v * 0.4 - 4, dx, dy,
        dx - 2, dy + 6, dx * 0.62 + u * 0.38, v * 0.35 + dy * 0.65 + 4, u, v + 6);
      a.f(base[3], u, v - 1, dx * 0.8, dy * 0.5 + v * 0.5 - 2, dx - 2, dy + 3, dx * 0.63 + u * 0.37, v * 0.42 + dy * 0.58);
      a.l(base[1], u, v + 2, dx * 0.73 + u * 0.27, dy * 0.73 + v * 0.27 + 1);
      a.l(tip[2], dx * 0.77 + u * 0.23, dy * 0.77 + v * 0.23, dx - 1, dy + 2);
      if (j % 2 === 0) a.l(tip[4], dx * 0.75 + u * 0.25, dy * 0.75 + v * 0.25 - 1, dx - 2, dy + 2);
      atTip?.(pen, d * dx, dy, d, j);
    }
    const a = nib(t.attach('plume', d * elbow, y, 1.6), 0, 0, d < 0);
    a.b(cap[0], cap[2], 0, 1, w * 0.27, y + 1, elbow, y - 6, w * 0.72, y - 7, w * 0.68, y - 2, w * 0.55, y, w * 0.62, y + 6, w * 0.46, y + 5,
      w * 0.43, y + 10, w * 0.28, y + 8, w * 0.29, y + 13, 0, 6);
    a.f(cap[3], 1, 0, w * 0.4, y - 1, elbow, y - 5, w * 0.67, y - 5, w * 0.5, y - 2, w * 0.51, y + 1, w * 0.37, y + 1, w * 0.27, y + 5);
    a.l(cap[4], 4, 0, w * 0.45, y - 3, elbow, y - 4);
  }
}

export function glassWings(p: Loom, frame: Ramp, glass: Ramp, ice = false) {
  for (const d of [-1, 1]) {
    const { t, span: w, beat } = shoulder(p.offset(d * 7, -9), d, 35, -5);
    if (ice) {
      for (let j = 0; j < 5; j++) {
        const u = d * (w - j * j * 1.16), v = -28 + j * 13 + beat * 7;
        const a = t.attach('blade', 0, 0, j * 0.27, -0.03 * d);
        shard(a, glass, 0, 0, u, v, 6);
        shard(a, frame, 0, 0, u * 0.65, v * 0.6, 3);
        a.dot(frost, u * 0.81, v * 0.8);
        if (j === 1) a.aura(u, v, frostFall, d);
      }
      continue;
    }
    for (const i of [-1, 1]) {
      const a = nib(t.turn(0, 0, i > 0 ? d * 12 : 0), 0, 0, d < 0);
      const x = i > 0 ? w * 0.74 : w;
      const y = i > 0 ? 14 : -25;
      a.b(frame[0], frame[2], 0, 0, x * 0.62, y, x, y - 2, x - 5, y * 0.3, x * 0.66, 0, x * 0.25, 3);
      a.f(glass[2], 4, 0, x * 0.67, y * 0.86, x * 0.89, y * 0.92, x - 7, y * 0.32, x * 0.62, -i, 5, 1);
      a.f(glass[3], 6, 0, x * 0.69, y * 0.78, x * 0.72, y * 0.43, x * 0.43, y * 0.3);
      a.l(glass[4], 6, 0, x * 0.69, y * 0.78);
      a.l(frame[1], 5, 0, x * 0.65, y * 0.33, x - 4, y);
      a.d(frost, x - 6, y * 0.7, x - 7, y * 0.6, x * 0.52, y * 0.38);
      a.d(gold[4], x * 0.6, y * 0.22, x * 0.64, y * 0.15);
    }
  }
}
