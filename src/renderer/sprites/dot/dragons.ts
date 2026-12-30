import {
  copper, dusk, flame, frost, gold, light, mint, nib, pearl, raven, red, shard,
  steel, stud, tube, wisp, type Art, type Loom, type Ramp
} from './ink';
import { dragonBreath, dragonTail, dragonWing } from '../aura/fire';
import { soulFire } from '../aura/magic';

interface Wyrm { c: Ramp; horn: Ramp; plate: Ramp; fire: Ramp; membrane: Ramp; bone: boolean }

function flight(p: Loom, b: Wyrm, near: boolean) {
  const { c, horn, bone, membrane: k } = b;
  const m = p.motion;
  const d = near ? -1 : 1;
  const start = p.offset(d * (m.axial ? 5 : 3), -7);
  const beat = (bone ? m.run(-6, -11, -8, 11, 24, 17, 6, -2) : m.run(-7, -8, 9, 22, 21, 11, 0, -5))
    + m.attack(-8, -9, -3, 4, 12, 7, 5, 2) + m.wind * 3;
  const fold = bone ? m.run(0.18, 0.11, 0.06, 0, 0, 0.04, 0.17, 0.23) : m.run(0.12, 0.06, 0, 0, 0.06, 0.16, 0.22, 0.18);
  const w = (m.axial ? 49 : near ? 51 : m.view === 2 ? 19 : 32) * (1 - fold);
  const x = w * (near || m.axial ? 0.57 : 0.31), y = (near || m.axial ? -37 : -44) + beat;
  const q = start.part('plume', (near ? 1 : -5) + (m.rear ? 5 : 0), d * (near ? 0.1 : -0.17), 0, [0, 0])
    .turn(0, 0, d * (beat * 0.24 - 4));
  const a = nib(q, 0, 0, d < 0);
  const sweep = near || m.axial ? 1 : 0.68;
  const digits = [
    [w, -29 + beat * 1.33], [w * 0.94, -5 + beat * 1.2], [w * 0.75, 8 + beat * 1.03],
    [w * 0.4, 17 + beat * 0.8], [5, 8],
  ];
  for (let i = 0; i < 4; i++) {
    const [u, v] = digits[i], [l, h] = digits[i + 1];
    const midX = (u + l) * 0.36 + x * 0.28, midY = (v + h) * 0.38 + y * 0.24;
    if (!bone || i !== 2) {
      a.b(k[0], k[1], x, y, u, v, midX, midY, l, h);
      if (bone) {
        a.f(k[2], x, y + 3, u * 0.59 + x * 0.41, v * 0.59 + y * 0.41, midX - 3, midY - 5, midX, midY - 12);
        a.d(k[3], u * 0.54 + x * 0.46, v * 0.54 + y * 0.46, midX, midY - 2);
      } else {
        a.f(k[2], x, y + 4, u * 0.93 + x * 0.07, v - 1, midX, midY - 2, l * 0.85 + x * 0.15, h * 0.78 + y * 0.22);
        a.f(k[3], x, y + 10, u * 0.67 + x * 0.33, v * 0.61 + y * 0.39, midX, midY - 6);
        a.l(c[1], x, y + 3, midX, midY - 1);
      }
    }
  }
  for (let j = 0; j <= 4; j++) {
    const [u, v] = digits[j];
    const mid = (u + x) * 0.5 + 3 * sweep;
    const pen = q.attach('blade', x * d, y, 0.6, d * 0.05);
    tube(pen, c, d * x, y, d * mid, (v + y) * 0.5 - 2, j === 0 ? 3 : 2.2, 1.7);
    tube(pen, c, d * mid, (v + y) * 0.5 - 2, d * u, v, 1.75, 0.45);
    if (j === 0 || bone) shard(pen, horn, d * u, v, d * 1.5, 5, 1.5);
  }
  tube(q, c, 0, 0, d * x * 0.35, y * 0.6, 4, 3);
  tube(q, c, d * x * 0.35, y * 0.6, d * x, y, 3, 4);
  shard(q, horn, d * x, y, d * 4, -9, 3);
  shard(q, horn, d * (x - 3), y + 2, -d * 2, -7, 2);
  stud(q, x * d, y, c, 3);
  if (!bone) q.aura(x * d, y - 1, dragonWing, d);
  else q.aura(x * d, y - 1, soulFire, d * 2);
}

function dragonFoot(p: Loom, b: Wyrm, front: boolean, near: boolean, w: number, height: number) {
  const m = p.motion, d = near ? 1 : -1;
  const { bone, c, horn } = b;
  const a = p.part('leg', (near ? 6 : -4) + (front ? 1 : 0));
  const x = (front ? w : -w) + d * (m.axial ? 10 : 3);
  const stride = m.flight ? Math.sin(m.phase - (front ? 0.8 : 1.6)) * 0.28 * m.travel : d * (front ? 1 : -1) * m.gait;
  const rise = front ? (near ? 12 : 5) : 0;
  const launch = (m.moving ? (bone ? 8 : 12) * m.travel : 0) + m.attack(0, 6, 14, 11, 6, 3, 0, 0);
  const reach = (m.flight ? (m.axial ? 0 : front ? -5 * m.travel : -launch) : front ? launch : 0) + stride * 8;
  const px = x + (front ? 8 : -2) + reach;
  const py = height - (near ? 0 : 3) - rise - launch * (front ? 0.92 : 0.45) + stride * 4;
  const elbowX = x + (front ? -3 : 6) + reach * 0.25;
  const elbowY = front ? 9 : 10 - launch * 0.35;
  tube(a, c, x, 1, elbowX, elbowY, bone ? 4 : front ? 6 : 9, bone ? 3 : 5, near ? 0 : 1);
  if (bone) {
    tube(a, c, elbowX, elbowY, px, py - 4, 2.2, 2, near ? 0 : 1);
    tube(a, c, elbowX - 4, elbowY + 1, px - 3, py - 4, 1.6, 1.5, near ? 0 : 1);
    stud(a, elbowX, elbowY, c, 4);
  } else {
    const ankle = front ? px - 4 : px - 6;
    tube(a, c, elbowX, elbowY, ankle, py - 7, 6, 4, near ? 0 : 1);
    tube(a, c, ankle, py - 8, px, py - 3, 4, 4, near ? 0 : 1);
    shard(a, horn, elbowX - 3, elbowY, -6, -4, 3);
  }
  const paw = a.offset(px, py - 4).turn(0, 0, front ? -21 - launch : 0);
  tube(paw, c, -4, 0, 4, 1, 4, 3);
  for (let j = -1; j <= 1; j++) shard(paw, horn, 2 + j * 4, -1, 4, 6, 2);
}

function spine(p: Loom, b: Wyrm, w: number) {
  const { c, horn, bone, plate, fire } = b;
  const m = p.motion;
  const t = p.offset(-w - 3, -1).part('mane', m.rear ? 7 : -3).turn(0, 0, 13 * m.wind + 11 * m.gait);
  const tail = [[0, 0], [-13, 6], [-24, 5], [-32, -3], [-33, -14], [-28, -21]];
  if (m.flight) for (let j = 1; j < tail.length; j++) {
    tail[j][0] -= j * (bone ? 1 : 1.5) * m.travel;
    tail[j][1] += j * (2.4 + Math.sin(m.phase - j * 0.63) * (bone ? 0.9 : 1.4)) * m.travel;
  }
  for (let j = 0; j < tail.length - 1; j++) {
    const [x, y] = tail[j], [u, v] = tail[j + 1];
    tube(t, c, x, y, u, v, 6 - j, 5 - j);
    if (bone) stud(t, u, v, plate, 5 - j);
    else shard(t, horn, x - 1, y - 3, -5, -7, 2);
  }
  const [tipX, tipY] = tail[tail.length - 1];
  shard(t, fire, tipX - 1, tipY + 1, 9, -9, 4);
  if (!bone) t.aura(tipX + 6, tipY - 6, dragonTail);
  const a = p.part('mount', 3, 0.09);
  if (bone) {
    tube(a, plate, -w - 6, 1, w + 4, -5, 6, 8);
    for (let j = 0; j < 7; j++) {
      const x = (j / 6 * 2 - 1) * w;
      tube(a, c, x - 1, -6, x + 2, -11, 3, 3);
      if (m.axial && j % 2) continue;
      const z = a.part('mail', 5 + j * 0.1);
      z.shape(c[0], c[2], x - 2, -7, x + 1, -7, x + 4, 1, x + 3, 7, x, 12, x - 2, 12, x, 6, x + 1, 2);
      z.line(c[4], x, -5, x + 2, 2, x + 1, 7);
    }
    wisp(a, fire, w - 3, 5, 1);
    a.aura(w - 3, 1, soulFire, 2);
  } else {
    a.shape(c[0], c[2], -w - 8, 0, -w - 5, -9, -w, -13, 2, -11, w + 6, -15, w + 9, 0, w + 4, 11, w - 4, 15, 2, 10, -8, 12, -w, 15, -w - 9, 7);
    a.fill(c[3], -w - 5, 0, -w, -11, 3, -8, w, -10, w, 7, 6, 4, 1, 7, -w, 2);
    a.line(c[4], -w - 3, -2, -w + 1, -8, -2, -6);
    a.fill(plate[2], -10, 5, 0, 7, w + 5, 0, w + 3, 10, w - 4, 14, 3, 9, -7, 11);
    for (let j = 0; j < 5; j++) {
      const x = -w + 2 + j * w * 0.36;
      shard(a, horn, x, -8, -4, -10 + (j % 2) * 4, 3);
      a.line(c[1], x, -4, x + 3, -1, x + 6, -4);
      a.dot(c[4], x + 3, 0);
    }
  }
}

function serpent(p: Loom, b: Wyrm, w: number) {
  const { c, horn, fire, plate, bone } = b, m = p.motion;
  const stretch = m.attack(-2, -5, 2, 7, 6, 4, 1, 0);
  const x = m.axial ? 0 : w + 8 + stretch, y = -26 + m.wind * 2 + m.attack(-4, -6, 1, 8, 7, 5, 2, 0) + m.guard(0, 2, 6, 6, 3, 0);
  const root = p.part('mane', m.rear ? -4 : 6, 0, -0.12, [w, -4]);
  if (bone) {
    for (let j = 0; j < 6; j++) {
      const dx = w + (x - w) * j / 6 - Math.sin(Math.PI * j / 6) * 4, dy = -1 + y * j / 6;
      tube(root, c, dx - 2, dy, dx + 1, dy - 6, 5, 4);
      shard(root, horn, dx, dy - 2, -8, -6, 3);
    }
  } else {
    root.shape(c[0], c[2], w - 11, -5, x - 11, y + 4, x - 4, y - 4, x + 7, y - 2, x + 5, y + 13, w + 7, 7, w - 1, 11);
    root.fill(c[3], w - 9, -6, x - 10, y + 3, x - 4, y + 3, x - 3, y + 10, w + 1, 3);
    root.fill(plate[2], w - 1, 8, x - 1, y + 12, x + 6, y + 4, x + 5, y + 13, w + 6, 6);
    for (let j = 0; j < 4; j++) {
      const u = x - 2 - j * 2, v = y + 9 + j * 5;
      root.line(plate[0], u, v, u + 5, v + 1);
      root.line(plate[4], u, v + 1, u + 4, v + 2);
      shard(root, horn, u - 7, v, -7, -6, 3);
    }
  }
  const t = root.offset(x, y).turn(0, 0, -8 - m.gait * 5 + m.attack(-9, -14, 0, 10, 12, 9, 2, 0));
  for (const d of [-1, 1]) {
    const pen = t.part('blade', d < 0 ? 9 : 5);
    const a = nib(pen, d * 7, -3, m.axial ? d > 0 : false);
    a.b(horn[0], horn[2], 4, 2, 0, -7, -9, -10, -18, -18, -16, -9, -10, -3, -3, 2);
    a.f(horn[3], 2, -3, -7, -8, -16, -15, -12, -8, -6, -4);
    a.l(horn[4], -3, -7, -7, -9, -16, -15);
  }
  const face = t.part('head', 8);
  const snout = m.axial ? 0 : m.view === 2 ? 17 : 12;
  const open = m.attack(3, 6, 8, 11, 10, 7, 4, 0) + m.guard(0, 0, 1, 1, 0, 0);
  const jaw = face.attach('mail', 0, 6, -1);
  jaw.shape(c[0], plate[2], -8, 3, 1, 5, snout + 8, 5 + open, snout + 5, 11 + open, snout - 6, 10 + open, -7, 8);
  jaw.fill(bone ? raven[1] : dusk[1], -3, 5, snout + 6, 6, snout + 5, 8 + open, snout - 4, 8 + open);
  if (open) {
    jaw.line(fire[3], snout - 7, 6, snout, 7 + open / 2, snout + 4, 7 + open / 2);
    for (let i = 0; i < 3; i++) shard(jaw, pearl, snout - 4 + i * 4, 9 + open, 2, -4, 1.7);
  }
  face.shape(c[0], c[2], -15, -2, -10, -10, 0, -12, 9, -8, 11, -3, snout + 7, 0, snout + 9, 5, snout + 5, 8, snout - 2, 7, -5, 6, -12, 10, -12, 5, -18, 7, -15, 2, -21, -3);
  face.fill(c[3], -13, -2, -8, -9, 2, -10, 8, -7, snout + 2, 0, snout + 6, 2, snout + 4, 5, 1, 1, -10, 3, -8, -1);
  face.line(c[4], -9, -7, -2, -10, 3, -9, 9, -4);
  if (m.rear) {
    for (let j = -1; j <= 1; j++) shard(face, horn, j * 6, 3, j * 3, -11, 3);
    return;
  }
  const eyed = face.part('face', 10);
  for (const d of [-1, 1]) {
    if (!m.axial && d === 1) continue;
    const a = nib(eyed, m.axial ? d * 7 : 2, -1, d > 0);
    a.b(c[0], bone ? raven[0] : dusk[0], -9, -5, -1, -2, 4, -2, 2, 3, -4, 4, -7, 1);
    a.f(fire[2], -6, -2, 2, 0, 1, 2, -3, 2);
    a.l(light(fire[4]), -4, -1, -2, 1, 1, 1);
    a.d(frost, -3, 0);
    a.l(horn[4], -11, -8, -7, -6, 0, -4);
    a.l(horn[1], -8, 0, -11, 3, -15, 4);
  }
  eyed.line(c[1], snout - 4, 4, snout + 1, 1, snout + 6, 3);
  eyed.dot(c[0], snout + 2, 3, snout + 3, 3, snout + 6, 4);
  if (!bone) {
    eyed.aura(snout + 6, 4, dragonBreath, 1);
    if (m.axial) eyed.aura(-4, 4, dragonBreath, -1);
  }
  for (let j = 0; j < 3; j++) shard(eyed, pearl, snout - 6 + j * 5, 6, 1, j === 0 ? 6 : 3, 1.7);
  if (m.striking && m.frame >= 2 && m.frame <= 5) {
    const flame = eyed.part('flame', 13).offset(snout + 3, 7 + open / 2).turn(0, 0, m.axial ? 168 : 115);
    wisp(flame, fire, 1, 0, 1, 1.28);
    flame.line(light(fire[4]), 1, -3, 0, -18);
    flame.dot(light(frost), -8, -13, 5, -16, 3, -21);
  }
}

function dragon(b: Wyrm): Art {
  return root => {
    const m = root.motion;
    const w = m.axial ? 4 : m.view === 2 ? 19 : 16;
    const pump = b.bone ? m.run(0, 1, 2, 3, 0, -3, -4, -2) : m.run(1, 2, 2, 0, -2, -4, -3, -1);
    const y = 57 + m.y + pump + m.attack(-1, -3, -4, -3, -1, 0, 2, 0);
    const p = root.offset((m.axial ? 47 : 44) + m.x * 0.7, y);
    if (!m.axial) flight(p, b, false);
    dragonFoot(p, b, false, false, w, 88 - y);
    dragonFoot(p, b, true, false, w, 88 - y);
    if (m.rear) serpent(p, b, w);
    spine(p, b, w);
    dragonFoot(p, b, false, true, w, 88 - y);
    dragonFoot(p, b, true, true, w, 88 - y);
    if (m.axial) flight(p, b, false);
    flight(p, b, true);
    if (!m.rear) serpent(p, b, w);
  };
}

export const crimsonDragon = dragon({ c: red, horn: gold, plate: copper, fire: flame, membrane: dusk, bone: false });
export const boneDragon = dragon({ c: pearl, horn: steel, plate: raven, fire: mint, membrane: raven, bone: true });
