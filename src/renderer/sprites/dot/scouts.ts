import {
  blue, frost, gold, hoop, ice, jade, light, mint, nib, pearl, rad, raven,
  shard, sky, spark, steel, stud, tube, type Art, type Loom
} from './ink';
import { dial } from './mechanisms';

function rotor(root: Loom, near: boolean, d: number, x: number, y: number) {
  const m = root.motion;
  const a = root.part('mail', near ? 8 : -5, d * 0.18, 0.1, [x, y]);
  const jointX = x * 0.59;
  const jointY = (near ? 8 : -6) + m.wind * d;
  tube(a, steel, d * 10, near ? 3 : -3, jointX, jointY, 4, 3);
  tube(a, pearl, jointX, jointY, x, y, 4, 2.6);
  a.line(jade[2], d * 11, near ? 2 : -4, jointX, jointY - 1, x, y - 1);
  stud(a, jointX, jointY, steel, 4);
  const ring = a.attach('mail', x, y, 0, 0, 0.38).offset(x, y);
  const r = m.view === 2 && !near ? 10 : 12;
  hoop(ring, 0, 3, r, 6, steel, 3);
  hoop(ring, 0, 0, r, 6, pearl, 2);
  ring.line(mint[1], -8, 6, -4, 8, 5, 8, 9, 6);
  ring.line(light(mint[3]), -5, 7, 3, 7);
  for (let i = 0; i < 3; i++) {
    const angle = d * (m.phase * (m.flight ? 1 : 2) + 11 * rad) + i * Math.PI * 2 / 3;
    const u = (r - 2) * Math.cos(angle), v = 4 * Math.sin(angle);
    tube(ring, sky, 0, 0, u, v, 1.4, 0.8);
    ring.dot(ice[4], u, v);
    if (m.flight) ring.line(light(mint[3]), u, v, (r - 2) * Math.cos(angle - d * 0.48), 4 * Math.sin(angle - d * 0.48));
  }
  stud(ring, 0, -1, gold, 3);
}

export const drone: Art = root => {
  const m = root.motion;
  const yaw = m.axial ? 0 : m.view === 2 ? 1 : 0.72;
  // 不在底稿再抬高一整格。近侧涵道保持在机腹线以上。
  const p = root.offset(48 + m.x, 56 + m.y + (m.flight ? 0 : 2 * m.wind))
    .turn(0, 0, 6 * yaw + (m.flight ? 1 : 5) * m.gait + m.attack(-4, -12, 5, 12, 7, 2, 1, 0));
  const spread = m.view === 2 ? 22 : 28;
  for (const d of [-1, 1]) rotor(p, false, d, spread * d + yaw * 9, -17 + m.gait * d);
  const hull = p.part('bore', 3, 0.12);
  hull.shape(steel[0], steel[2], -23, -4, -16, -12, 1, -15, 17, -12, 23, -5, 22, 5, 13, 11, -10, 13, -20, 5);
  hull.fill(steel[1], -19, -3, -5, -1, 12, -2, 21, 2, 13, 10, -11, 10, -19, 4);
  hull.fill(pearl[3], -21, -5, -13, -11, 0, -14, 15, -11, 21, -5, 7, -2, -11, -3);
  hull.fill(steel[4], -16, -7, -9, -11, 2, -13, 11, -10, 9, -8, 4, -9, 0, -6);
  hull.line(jade[1], -20, -1, -10, 2, 11, 2, 21, -1);
  hull.line(mint[3], -20, -2, -9, 0, 11, 0, 21, -2);
  hull.line(blue[2], -4, -13, -9, -9, -11, -4, -8, -1);
  hull.line(blue[3], 0, -13, -6, -9, -7, -4, -4, -2);
  const pod = p.part('mail', 6).offset(yaw * 5, 12);
  for (const d of [-1, 1]) {
    const a = nib(pod, d * 6, 0, d < 0);
    a.b(steel[0], steel[2], -5, -5, 5, -4, 7, 1, 5, 8, -4, 8, -6, 2);
    a.l(steel[4], -4, -3, 4, -3, 6, 1);
    a.l(steel[1], -4, 7, 4, 7);
    if (!m.rear) dial(pod, 6 * d, 3, 5, steel, ice);
    else a.l(jade[3], -2, 1, 4, 1);
  }
  for (const d of [-1, 1]) rotor(p, true, d, d * (spread + 3) - yaw * 6, 15 - m.gait * d);
  const camera = p.part('bore', 8).offset(yaw * 15, -1);
  if (m.rear) {
    camera.shape(steel[0], steel[1], -6, 0, 6, -2, 5, 4, -4, 6);
    camera.line(mint[3], -4, 2, 4, 1);
  } else {
    dial(camera, 0, 0, 7, steel, mint);
    camera.dot(light(frost), 0, 0);
    pod.release(6, 3);
    if (m.striking) {
      const r = m.attack(1, 2, 5, 8, 4, 6, 2, 0);
      spark(pod, m.frame < 4 ? -6 : 6, 3, ice[3], r);
    }
  }
};

function radar(q: Loom) {
  const m = q.motion;
  const p = q.part('bore', 0).offset(-15, -18).turn(0, 0, 26 + m.wind * 12);
  const r = m.axial ? 8 : m.view === 2 ? 4 : 6;
  tube(p, steel, -2, 11, -2, 0, 3);
  p.oval(steel[0], -3, -7, r + 3, 12);
  p.oval(steel[2], -3, -8, r + 2, 11);
  p.oval(steel[4], 0, -9, r, 12);
  p.oval(steel[2], 0, -9, r - 2, 10);
  p.line(pearl[4], -2, -17, -3, -12, -2, -5);
  p.line(steel[0], 2, -19, 10, -10, 2, 0);
  p.line(steel[4], 0, -7, 10, -10);
  stud(p, 10, -10, sky, 3);
  if (m.idle && m.frame < 3) spark(p, 10, -10, ice[4], 2);
}

export const sentry: Art = root => {
  const m = root.motion;
  const y = 56 + m.y + m.guard(1, 3, 5, 6, 3, 0);
  const p = root.offset(45 + m.x * 0.6, y);
  for (const d of [-1, 1]) for (const f of [-1, 1]) {
    const near = f === 1;
    const a = p.part('leg', near ? 5 : -4);
    const step = d * f * m.gait;
    const x = d * (near ? 24 : 14) + step * 10 - m.x * 0.6;
    const end = 88 - y - (near ? 0 : 8) - (step > 0 ? m.pose.stepLift : 0);
    const kneeX = x - d * 3, kneeY = 13 - Math.max(0, step) * 6;
    tube(a, steel, 9 * d, 3, kneeX, kneeY, 5, 4);
    tube(a, steel, kneeX, kneeY, x, end - 4, 4, 2.4);
    tube(a, pearl, kneeX, kneeY, x - d, end - 10, 5, 4);
    stud(a, kneeX, kneeY, mint, 4);
    a.shape(steel[0], steel[1], x - 5, end - 5, x + 3, end - 5, x + 8, end, x - 6, end);
    a.line(steel[3], x - 3, end - 4, x + 2, end - 4, x + 6, end - 1);
    a.line(blue[2], kneeX - d * 4, kneeY + 5, kneeX + d * 2, kneeY + 6);
  }
  const base = p.part('mail', 6);
  base.oval(steel[0], 0, 2, 18, 9); base.oval(steel[2], 0, 0, 17, 8);
  base.oval(jade[1], 0, -1, 17, 6);
  base.line(mint[3], -14, 1, -8, 3, 8, 3, 15, 1);
  radar(p);
  const q = p.part('bore', 7).offset(0, -12).turn(0, 0, m.wind * 3 + m.gait * 5 + m.attack(-13, -25, -4, 18, 30, 16, 5, 0));
  const length = (m.axial ? 5 : m.view === 2 ? 24 : 19) + m.attack(-2, -4, 4, 9, 6, 2, 0, 0);
  const x = m.axial ? 0 : 15;
  const gun = q.part('bore', m.rear ? 1 : 9).offset(x, 0);
  if (!m.axial) {
    tube(gun, steel, 0, 0, length, 0, 5, 4);
    tube(gun, raven, length - 6, 0, length + 4, 0, 5);
    tube(gun, pearl, length - 4, 0, length + 3, 0, 4);
    gun.line(ice[3], length - 4, -2, length + 1, -2);
    if (!m.rear) stud(gun, length + 3, 0, sky, 3);
  }
  q.shape(steel[0], steel[2], -22, -6, -13, -14, 6, -14, 17, -8, 20, 3, 13, 12, -13, 11, -21, 4);
  q.fill(steel[3], -21, -5, -12, -13, 5, -13, 12, -8, 5, 2, -11, 3, -17, 1);
  q.fill(pearl[4], -19, -6, -11, -12, 5, -12, 0, -8, -9, -8, -11, -5);
  q.fill(steel[1], -21, 1, -9, 5, 15, 3, 12, 10, -12, 10);
  q.fill(blue[2], -6, -13, 0, -13, -6, -8, -8, 1, -14, 0, -12, -8);
  q.line(ice[3], -4, -13, -10, -7, -12, -1);
  for (let i = 0; i < 4; i++) q.line(steel[0], -16 + i * 3, 3, -13 + i * 3, 7);
  if (!m.rear) {
    const lens = q.part('sphere', 10);
    if (m.axial) {
      // 正视时短管与镜头错开，炮口以凹面刻画，近身撞击时向外伸出。
      dial(lens, -8, -4, 7, steel, mint);
      const bore = gun.part('bore', 10).offset(8, 2 + length * 0.2);
      const r = 6 + Math.max(0, Math.round((length - 5) * 0.25));
      bore.oval(steel[0], 0, 0, r + 2);
      bore.oval(pearl[3], 0, -1, r + 1);
      bore.oval(raven[0], 0, 0, r - 1);
      bore.oval(sky[1], 0, 0, r - 3);
      bore.line(ice[3], -2, r - 2, 2, r - 2);
      spark(bore, 0, 0, ice[4], m.attack(0, 1, 2, 5, 4, 2, 0, 0));
    } else {
      gun.release(length + 3, 0);
      dial(lens, x * 0.56, -3, 9, steel, mint);
      if (m.striking && m.frame === 3) shard(gun, ice, length + 2, 0, 12, 3, 4);
    }
  } else {
    q.line(steel[0], -4, -8, 12, -7, 14, -1, -5, 0, -4, -8);
    q.line(mint[3], -2, -5, 10, -4);
  }
};
