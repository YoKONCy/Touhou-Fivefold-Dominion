import {
  bark, frost, gold, hoop, iris, leaf, light, mint, nib, palette, pearl, raven, scatter, shard,
  soot, steel, stud, trail, tube, violet, wheat, type Art, type Loom, type Ramp
} from './ink';
import { crystalPulse, seal, stoneChips } from '../aura/magic';

const shale = palette('3c374e 565364 807778 a9a08c d6c599 f8e8ba');
const lichen = palette('294649 486641 73963e a9bc4c d1da76 f7f0b0');

function block(p: Loom, c: Ramp, w: number, h: number, weathered = false) {
  const a = nib(p, 0, 0);
  if (w < 7) {
    a.b(c[0], c[2], -w, 1 - h, w - 1, -h, w, h - 2, w - 2, h, 1 - w, h);
    a.l(c[4], 1 - w, 2 - h, w - 2, 1 - h);
    return;
  }
  const bevel = weathered ? 5 : 2;
  a.b(c[0], c[2], -w, -h + bevel, -w + 5, -h, w - 4, -h, w, -h + 6, w - 1, h - 4, w - 6, h, -w + 5, h, -w, h - 5);
  a.f(c[1], -w, h - 6, -w + 1, 1 - h + bevel, -w + 6, 4 - h, -w + 7, h - 6, w - 3, h - 6, w - 5, h - 1, -w + 5, h - 1);
  a.f(c[3], -w + 2, bevel - h, 5 - w, 1 - h, w - 5, 1 - h, w - 1, 6 - h, w - 8, 4 - h, -w + 7, 5 - h);
  a.l(c[4], 5 - w, 2 - h, w - 6, 2 - h, w - 3, 4 - h);
  a.l(c[3], w - 3, 6 - h, w - 4, h - 5);
  if (weathered) {
    a.l(c[1], w - 3, h - 4, w - 5, 0, w - 9, -1, w - 9, -4);
    a.l(c[3], -w + 3, -h + 7, -w + 9, -h + 6, w - 7, -h + 8);
    a.l(c[1], -w + 3, 2, -w + 7, 4, -w + 3, 7);
    a.d(c[4], 1, -3, -3, -4, -1, -3);
  }
}

function moss(p: Loom, x: number, y: number, width: number) {
  for (let i = 0; i < width; i += 3) {
    const a = nib(p, x + i, y);
    const bump = Math.round(1.7 * Math.cos(i * 3.4));
    a.o(lichen[1], 0, bump, 4, 3);
    a.o(lichen[2], 0, bump - 1, 3, 2);
    a.l(lichen[4], -2, bump - 2, 1, bump - 3);
    if (i % 4 === 0) {
      a.b(leaf[0], leaf[3], 1, -2, -5, -7, 0, -5, 2, -9, 3, -5, 6, -6);
      a.f(lichen[4], 2, -6, 2, -2, 0, -3);
    }
  }
}

function legs(root: Loom, body: Loom, earth: boolean) {
  const m = root.motion;
  const rock = earth ? shale : soot;
  for (const d of [-1, 1]) {
    const [x, y] = body.point(11 * d, 9);
    const step = d * m.gait;
    const end = 46 + 17 * d + 13 * step;
    const floor = 88 - (d > 0 ? 1 : 0) - (step > 0 ? m.pose.stepLift : 0);
    const leg = root.part('leg', d < 0 ? 2 : -3);
    tube(leg, rock, x, y, end, floor - 4, 9, 8);
    const boot = leg.offset(end, floor - 11).turn(0, 0, -step * 5);
    block(boot, rock, 12, 11, earth);
    if (earth) {
      const foot = nib(boot, 0, 0, d < 0);
      foot.f(shale[1], 2, -6, 8, -3, 9, 0, 3, 5, 6, 0);
      foot.l(shale[3], -7, 6, 5, 5, 8, 6);
      moss(boot, -7, -9, 10);
    } else {
      boot.line(gold[2], -9, -8, -1, -5, 9, -9);
      boot.line(gold[3], -10, 5, 0, 8, 9, 5);
      shard(boot, violet, 0, 4, 0, -10, 4);
      stud(boot, -8, -3, gold);
    }
  }
}

function magicalFist(body: Loom, d: number) {
  const m = body.motion;
  const power = m.attack(-4, -8, 5, 14, 8, 0, -3, 0);
  const x = 32 * d + power + (d < 0 ? m.attack(3, 4, 13, 21, 27, 22, 8, 1) : 0) + m.gait * 5 * d;
  const y = 7 + m.wind * 4 * d + m.attack(-4, -10, -9, -2, 4, 8, 4, 1) + m.guard(-4, -10, -14, -14, -9, 0);
  const root = body.part('mail', d < 0 ? 9 : 4).offset(x, y).turn(0, 0, -16 * d - m.swing * 32);
  block(root, raven, 13, 13);
  root.shape(gold[0], gold[2], -13, -9, -10, -12, 10, -12, 13, -9, 12, -6, 0, -3, -13, -6);
  root.line(gold[4], -11, -9, 0, -6, 11, -9);
  shard(root, iris, 0, 6, 0, -19, 6);
  root.aura(0, -6, crystalPulse, d);
  for (let i = -1; i <= 1; i++) {
    const knuckle = root.attach('hand', i * 7, 6, 2).offset(i * 7, 7);
    block(knuckle, steel, 4, 6);
    knuckle.line(raven[1], -2, 1, 2, 1);
  }
  if (m.striking && m.swing > 0.5) {
    trail(root, [-21, -13], [5, -22], [18, 4], 3, violet);
    scatter(root, 5, -8, violet, 16, 4, m.phase);
  }
}

export const arcaneColossus: Art = root => {
  const m = root.motion;
  const p = root.offset(46 + m.x, 50 + m.y);
  const orbits = p.part('trail', -9).offset(0, -13).turn(0, 0, 6 * m.wind);
  for (let i = 0; i < 4; i++) {
    const disk = orbits.turn(0, 0, i * 90);
    hoop(disk, 0, 0, 33, 32, gold, 3, 9, 76);
    stud(disk, 25, 21, iris, 4);
    disk.aura(0, 0, seal, i);
  }
  legs(root, p, false);
  const turn = p.turn(0, 0, m.attack(-8, -15, 0, 9, 16, 12, 6, 1));
  const trunk = turn.part('torso', 3);
  block(trunk, soot, 18, 17);
  for (const d of [-1, 1]) {
    const q = turn.part('mail', d < 0 ? 5 : -3).offset(22 * d, -13).turn(0, 0, 18 * d + m.gait * d * 7);
    const a = nib(q, 0, 0, d < 0);
    a.b(soot[0], soot[2], -10, -8, -3, -17, 12, -14, 20, -3, 17, 11, -4, 13);
    a.f(soot[3], -8, -6, -1, -15, 10, -13, 15, -5, 4, -8, -3, 0);
    a.f(raven[1], 1, -3, 14, -2, 16, 7, 3, 10);
    a.l(gold[2], -5, -12, -1, -16, 11, -14, 17, -6);
    a.l(gold[4], -4, -12, 0, -15, 9, -13);
    a.l(gold[2], 1, 1, 15, -1, 15, 3);
    shard(q, violet, d * 9, -4, d * 5, -18, 5);
    if (d === 1 && !m.axial) magicalFist(p, d);
  }
  const core = turn.part('sphere', 7);
  core.aura(0, 0, crystalPulse);
  core.shape(gold[0], gold[2], -20, -12, -14, -11, -10, -15, 0, -10, 11, -16, 19, -12, 10, 8, 0, 16, -12, 8);
  core.shape(soot[0], raven[1], -15, -10, 0, -6, 14, -11, 8, 6, 0, 13, -9, 6);
  if (m.rear) {
    for (let j = 0; j < 3; j++) core.line(steel[2], -9 + j, j * 5 - 7, 0, j * 5 - 2, 9 - j, j * 5 - 7);
  } else {
    shard(core, violet, 0, 11, 0, -23, 8);
    shard(core, iris, 0, 6, 0, -13, 4);
    core.line(light(frost), 1, -3, 0, 3);
  }
  const head = p.part('head', 6).offset(m.axial ? 0 : 3, -24 + m.wind);
  block(head, soot, 12, 10);
  for (const d of [-1, 1]) {
    const a = nib(head, 0, 0, d < 0);
    a.b(gold[0], gold[2], 6, -5, 11, -5, 15, -15, 20, -19, 18, -14, 15, -3, 9, 2);
    a.l(gold[4], 10, -3, 14, -8, 16, -15);
  }
  if (!m.rear) {
    head.shape(soot[0], raven[0], -11, -4, 1, -1, 11, -4, 9, 4, 1, 9, -7, 5);
    head.line(violet[3], -8, -2, 1, 2, 9, -2);
    head.line(light(violet[5]), -5, 0, 1, 2, 7, -1);
    shard(head, gold, 1, 0, 0, -13, 4);
  }
  if (m.axial) magicalFist(p, 1);
  magicalFist(p, -1);
};

export const earthSpirit: Art = root => {
  const m = root.motion;
  const p = root.offset(46 + m.x, 50 + m.y);
  legs(root, p, true);
  const q = p.part('mount', 2);
  q.shape(shale[0], shale[2], -24, -14, -12, -23, 13, -21, 23, -9, 19, 8, 22, 17, 10, 23, -15, 21, -22, 14);
  q.fill(shale[1], -23, -12, -10, -10, 4, -6, 19, -11, 15, 14, 9, 19, -12, 19, -22, 12);
  q.fill(shale[3], -15, -6, -1, -12, 14, -9, 16, 1, 5, 6, -11, 4);
  block(q.offset(0, 10), shale, 16, 8, true);
  for (const d of [1, -1]) {
    const reach = d < 0 ? m.attack(0, -2, 11, 25, 29, 11, 4, 0) : m.gait * 3;
    const handY = 11 + (d > 0 ? m.gait * 6 : m.attack(-10, -24, -21, -4, 8, 4, 1, 0)) + m.guard(-4, -11, -17, -17, -12, 0);
    const handX = d * (32 + m.wind * 3) + reach;
    const arm = p.part('mail', d < 0 ? 7 : -3);
    tube(arm, shale, d * 22, -10, d * 33, -1, 11, 8);
    tube(arm, shale, d * 33, -1, handX, handY, 9, 11);
    const wrist = arm.offset(handX, handY).turn(0, 0, d * 13 + m.swing * 18);
    block(wrist, shale, 13, 13, true);
    wrist.aura(0, 0, stoneChips, d);
    for (let i = -1; i <= 1; i++) {
      const x = i * 6;
      wrist.line(shale[0], x - 2, 3, x, 6, x, 11);
      wrist.line(shale[3], x + 1, 6, x + 2, 9);
    }
    const geo = p.part('torso', 4).offset(d * 22, d < 0 ? -14 : -10).turn(0, 0, d * 19);
    block(geo, shale, 15, d < 0 ? 13 : 10, true);
    moss(geo, -11, d < 0 ? -11 : -8, 18);
    if (d < 0) {
      geo.line(lichen[1], -11, -7, -12, 3, -8, 12, -10, 16);
      geo.line(lichen[3], -11, -6, -10, 3, -7, 7);
    }
  }
  const rope = p.part('ribbon', 8);
  for (let j = 0; j <= 12; j++) {
    const x = -24 + j * 4, y = -10 + Math.round(Math.sin(j * Math.PI / 12) * 10);
    tube(rope, bark, x + 1, y - 3, x - 1, y + 2, 3);
    rope.line(wheat[3], x - 2, y + 2, x + 1, y - 3);
    rope.line(wheat[4], x - 1, y + 1, x + 2, y - 3);
    if (j % 3 === 0) {
      const n = nib(rope.turn(x, y, m.wind * (j % 2 ? 9 : 6)), x, y + 2);
      n.b(pearl[1], pearl[4], -2, 0, 3, 0, 1, 4, 4, 6, 0, 11, 1, 7, -3, 5);
    }
  }
  const he = p.part('head', 5).offset(m.axial ? 0 : 3, -25 + m.wind);
  block(he, shale, 16, 13, true);
  moss(he, -12, -12, 17);
  if (!m.rear) {
    const a = he.part('face', 8);
    for (const d of [-1, 1]) {
      const e = nib(a, d * 7, 0, d > 0);
      e.f(shale[0], -6, -4, 4, -1, 3, 2, -4, 1);
      e.l(light(mint[3]), -3, -1, 1, 0);
      e.l(shale[4], -5, -5, 3, -3);
    }
    a.shape(shale[0], shale[3], -2, -4, 2, -3, 4, 4, 0, 5, -3, 4);
    a.line(shale[0], -5, 7, 0, 8, 6, 7);
    a.line(shale[3], -4, 9, 3, 9);
  }
  if (m.striking && m.frame === 4) {
    for (let i = 0; i < 4; i++) shard(p.part('trail', 4), shale, 16 + i * 9, 33, 5 - i * 3, -11 + i, 3);
  }
};
