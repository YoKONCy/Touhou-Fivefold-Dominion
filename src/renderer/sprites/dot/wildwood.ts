import {
  bark, copper, dusk, frost, gold, jade, leaf, light, mint, nib, palette, pine, plum, red,
  sakura, scatter, shard, spark, stud, tube, wheat, type Art, type Loom, type Ramp
} from './ink';

const barkShade = palette('412537 62333a 874332 ab623a d99b50 f3d282');
const spring = palette('28424a 366547 518837 81b73b bdd852 f0ffc6');

function spray(base: Loom, x: number, y: number, c: Ramp, tilt: number, s = 1) {
  const a = nib(base.offset(x, y).turn(0, 0, tilt), 0, 0);
  a.b(c[0], c[2], 0, 1, -8 * s, -4 * s, -11 * s, -10 * s, -10 * s, -17 * s, 1 * s, -15 * s, 7 * s, -9 * s, 6 * s, -4 * s);
  a.f(c[3], -1, 0, -9 * s, -9 * s, -9 * s, -16 * s, -1, -12 * s, 3 * s, -9 * s);
  a.l(c[4], -6 * s, -13 * s, 0, 0);
  a.l(c[1], -2 * s, -6 * s, 3 * s, -6 * s);
  a.d(c[4], -7 * s, -10 * s, -5 * s, -7 * s);
}

function roots(root: Loom, p: Loom, wood: boolean) {
  const m = root.motion, c = wood ? barkShade : pine;
  const guard = wood && m.guarding ? m.swing : 0;
  for (const d of [-1, 1]) for (let i = 0; i < 2; i++) {
    const [x, y] = p.point(d * (5 + 5 * i), 1);
    const q = root.part('leg', i ? 4 : -3);
    const step = m.gait * d * (i === 1 ? -1 : 1);
    const toe = 46 + step * 13 + d * (16 + i * 12 + guard * 6);
    const raised = step > 0 ? m.pose.stepLift : 0;
    const bottom = 87 - raised - i * 3;
    const midX = x + step * 6 + d * (6 + i * 8 + guard * 9);
    const midY = y + 6 - raised * 0.4;
    tube(q, c, x, y, midX, midY, wood ? 10 : 5, wood ? 7 : 4);
    tube(q, c, midX, midY, toe, bottom - 1, wood ? 7 : 4, 2);
    q.line(c[3], x + d * 2, y - 2, midX + 2, midY - 3, toe + 1, bottom - 2);
    q.line(c[1], midX - 1, midY + 1, toe - 4 * d, bottom - 4, toe - 8 * d, bottom);
    q.line(c[0], toe, bottom, toe + d * 7, bottom - 1);
    if (wood) {
      q.fill(c[2], midX, midY, toe + 3 * d, bottom - 4, toe + d * 8, bottom - 1, toe, bottom - 1);
      q.line(c[4], midX, midY - 1, toe + 3 * d, bottom - 3);
      if (guard > 0.5) spray(q, toe, bottom - 3, leaf, d * 62, 0.56);
    } else spray(q, midX, midY + 5, jade, d * 62 + m.wind * 5, 1.1);
  }
}

function canopy(root: Loom, x: number, y: number, diagonal: number, r: number, bright: boolean) {
  const m = root.motion, c = bright ? spring : pine;
  const p = root.offset(x, y).turn(0, 0, diagonal + m.wind * 4);
  const a = nib(p, 0, 0);
  a.b(c[0], c[1], -r, -1, -r + 3, -6, -6, -9, 0, -13, 10, -9, r, -4, r + 2, 1, r - 3, 5, r - 8, 4, 2, 9, -4, 6, -12, 7, -11, 4);
  for (let j = 0; j < 5; j++) {
    const v = j * 0.25 - 0.5, dx = v * r * 1.45, dy = -5 + j % 2 * 4;
    const n = nib(p, dx, dy, j % 2 === 0);
    n.f(c[2], -8, 0, -4, -5, 0, -6, 4, -4, 7, -6, 8, 0, 3, 3, 0, 1, -4, 5);
    n.f(c[3], -7, 0, -3, -5, 1, -5, 3, -3, 6, -3, 6, 0, 0, -2, -1, 1, -3, -1);
    n.l(c[4], -6, -2, -3, -4, 0, -3);
    n.d(c[3], 0, 3, 4, 2, -6, 1);
  }
  for (let j = 0; j < 3; j++) {
    const u = -9 + j * 7;
    a.l(c[0], u, 4, u + 1, 7, u + 2, 7);
    a.d(c[4], u, 3, u - 1, 2);
  }
}

function branchArm(p: Loom, d: number) {
  const m = p.motion, near = d < 0;
  const action = m.attack(-8, -10, 2, 14, 19, 10, 5, 0) * (near ? 0.5 : 1);
  const end = d * (30 - m.gait * 4) + action;
  const h = (near ? -16 : -3) + m.wind * 4 + m.guard(-5, -8, -15, -15, -8, 0) +
    m.attack(-7, -17, -17, -6, 3, 5, 2, 0);
  const arm = p.part('wood', near ? 7 : -2, 0.08);
  const elbow = d * 27, knee = -4 + m.wind * 3;
  tube(arm, bark, -2 + d * 14, -11, elbow, knee, 8, 7);
  tube(arm, barkShade, elbow, knee, end, h, 7, 5);
  const fingers = arm.offset(end, h).turn(0, 0, near ? -18 : 32 + action * 2);
  for (let j = -1; j <= 1; j++) {
    const q = fingers.turn(0, 0, j * 29);
    tube(q, bark, j * 4, 0, j * 5, -9, 3, 2);
    tube(q, bark, j * 5, -9, j * 3, -14, 2, 0.8);
    if (j === 1) spray(q, 4, -10, leaf, 78, 0.52);
  }
  for (let j = 0; j < 2; j++) {
    const n = nib(arm, end, h + j * 4, d < 0);
    n.l(pine[0], -5, -2, 1, 1, 6, 0, 7, -4);
    n.l(leaf[3], -5, -3, 1, 0, 6, -1);
  }
  spray(arm, elbow, knee, pine, d * 82);
  if (!near && m.striking && m.swing > 0.5) {
    arm.line(pine[0], end, h, end + 9, h + 4, end + 11, h + 11, end + 6, h + 16, end + 3, h + 14);
    arm.line(leaf[3], end, h - 1, end + 10, h + 3, end + 12, h + 11, end + 7, h + 16);
  }
}

export const treant: Art = root => {
  const m = root.motion, p = root.offset(46 + m.x * 0.68, 62 + m.y);
  roots(root, p, true);
  branchArm(p, 1);
  const t = p.part('wood', 4);
  t.shape(bark[0], barkShade[2], -18, -19, -14, -33, -5, -37, 8, -34, 18, -25, 16, -14, 20, -5, 15, 5, 6, 8, -1, 5, -11, 11, -20, 9, -16, -2);
  for (let j = -2; j <= 2; j++) {
    const x = j * 6;
    t.fill(barkShade[3], x, -29, x + 3, -25, x + 4, -15, x + 1, -8, x + 4, 4, x - 3, 6, x, -6, x - 2, -10);
    t.line(barkShade[1], x - 1, -25, x + 2, -17, x - 2, -8, x + 1, 4);
    t.line(barkShade[4], x + 2, -24, x + 4, -17, x + 1, -10);
  }
  for (const d of [-1, 1]) {
    const arbour = t.part('wood', 2).turn(d * 12, -20, m.wind * 3 * d);
    tube(arbour, bark, d * 11, -20, d * 20, -31, 6, 5);
    tube(arbour, bark, d * 20, -31, d * 31, -32, 5, 2);
    tube(arbour, bark, d * 20, -31, d * 18, -46, 4, 2);
    canopy(arbour.part('plume', -4), d * 23, -37, d * 10, 17, false);
    canopy(arbour.part('plume', 1), d * 15, -45, d * 6, 15, true);
  }
  canopy(t.part('plume', 2), -2, -49, 6, 18, true);
  canopy(t.part('plume', 6), 3, -38, 1, 17, true);
  const face = t.part('face', 8).offset(m.axial ? 0 : 4, -21);
  if (!m.rear) {
    for (const d of [-1, 1]) {
      const a = nib(face, 0, 0, d < 0);
      a.f(bark[0], 2, 2, 6, -2, 14, -6, 12, 3, 6, 6);
      a.l(light(mint[3]), 5, 2, 8, 1, 11, -1);
      a.l(light(frost), 7, 2, 8, 2);
      a.b(pine[0], leaf[2], 1, -1, 8, -6, 16, -7, 12, -3, 5, 0);
      a.l(leaf[4], 5, -3, 11, -6);
      spray(face, d * 7, 8, pine, d * 154, 0.8);
    }
    face.shape(bark[0], barkShade[3], -2, -1, 2, -3, 4, 7, -5, 7);
    face.line(wheat[3], 0, 0, -2, 5);
    face.line(bark[0], -6, 10, 0, 9, 5, 11);
    for (const i of [-1, 0, 1]) shard(face, spring, i * 4, 10, i * 4, 10 - Math.abs(i) * 3, 3);
  }
  branchArm(p, -1);
  const vine = p.part('ribbon', 9);
  vine.line(pine[0], -15, -9, -10, -2, -1, 1, 9, -3, 16, -12);
  vine.line(leaf[3], -14, -11, -9, -4, -1, -1, 9, -5, 16, -14);
  for (let i = 0; i < 3; i++) spray(vine, -9 + i * 8, -2, leaf, i % 2 ? 131 : -113, 0.5);
  if (m.guarding) scatter(p, 0, -8, leaf, 30, 5);
};

function petal(p: Loom, c: Ramp, angle: number, depth: number, length: number, fold: number) {
  const leaf = p.part('plume', depth, 0, 0.19, [0, 0]).turn(0, 0, angle);
  const l = -length;
  leaf.shape(c[0], c[1], -2, 0, -11, l * 0.46, -9, l + 6, -2, l, 5, l + 3, 10, l + 1, 9, l + 9, 7 + fold, l * 0.4, 2, 0);
  leaf.fill(c[2], 0, -2, -8, l * 0.45, -7, l + 7, -2, l + 1, 4, l + 5, 9, l + 3, 5 + fold, l * 0.38);
  leaf.fill(c[3], -2, -5, -7, l * 0.51, -6, l + 7, -2, l + 2, 1, l + 5, 0, l + 9, 3, l + 8, -2, l * 0.58);
  leaf.line(c[4], -6, l + 8, -3, l + 4, 0, l + 3, 4, l + 6, 8, l + 4);
  leaf.line(c[1], 0, -3, 2, l * 0.55, 6, l + 7);
  leaf.dot(c[4], 0, l + 11, -4, l + 9);
}

export const waspwort: Art = root => {
  const m = root.motion;
  const p = root.offset(45 + m.x * 0.36, 67 + m.y);
  roots(root, p, false);
  const wind = m.wind * 4;
  const lunge = m.attack(-4, -8, 4, 12, 16, 8, 5, 0) + m.melee(-2, -10, 5, 9, 10, 4, 0, 0);
  const x = (m.axial ? 0 : 6) + wind + lunge;
  const y = -35 + m.attack(-6, -6, 2, 5, 3, 0, -2, 0) + m.guard(1, 4, 8, 8, 3, 1);
  const vine = p.part('wood', 3);
  tube(vine, pine, -2, 5, -9 + wind, -14, 7, 5);
  tube(vine, pine, -9 + wind, -14, x - 6, y + 4, 6, 5);
  tube(vine, jade, x - 6, y + 4, x, y, 5);
  vine.line(leaf[3], 1, 1, -6 + wind, -13, x - 2, y + 6);
  for (let j = 0; j < 3; j++) shard(vine, copper, -11 + wind, -15 + j * 6, -6, -5, 2.5);
  for (const d of [-1, 1]) {
    const a = p.part('mane', d < 0 ? 7 : 2).turn(0, 0, m.gait * 11);
    spray(a, 1, 4, leaf, d * 56 + wind, 1.52);
    spray(a, 1, 5, pine, d * 91 + wind, 1.47);
    spray(a, 1, 6, jade, d * 124 + wind, 1.26);
    const tendril = a.part('wood', 4).turn(d * 8, 0, d * 6 * m.wind);
    tube(tendril, pine, 9 * d, 1, 31 * d, -7, 3.6, 2.5);
    tube(tendril, jade, 31 * d, -7, 34 * d, -22, 2.5, 1);
    shard(tendril, red, 33 * d, -17, 8 * d, -8, 3);
    shard(tendril, dusk, 29 * d, -7, -2 * d, -7, 3);
  }
  const face = p.offset(x, y).turn(0, 0, wind + m.gait * 5);
  const size = m.striking ? lunge * 0.38 : m.guard(0, -2, -5, -5, -3, 0);
  for (let j = 0; j < 7; j++) petal(face, plum, j * 51.43 + 7, -2, 30 + size, 2);
  for (let j = 0; j < 6; j++) petal(face, j % 2 ? red : sakura, j * 60 + 22, 3, 25 + size, 1);
  for (let j = 0; j < 5; j++) petal(face, dusk, j * 72 - 6, 6, 17 + size, 0);
  if (m.rear) {
    for (const d of [-1, 0, 1]) spray(face, 0, 12, leaf, 45 * d, 1.12);
    tube(face, pine, 0, 8, -10, 24, 6, 4);
    return;
  }
  const disk = face.part('bore', 9);
  disk.oval(dusk[0], 0, 0, 11);
  for (let j = 0; j < 8; j++) {
    const q = disk.turn(0, 0, j * 45);
    shard(q, wheat, 0, -10, 1, 6, 2);
    stud(q, 0, -11, gold);
  }
  disk.oval(pine[0], 1, 0, 7);
  disk.oval(leaf[3], 2, 0, 5);
  disk.oval(pine[0], 3, 0, 2, 5);
  disk.dot(frost, 0, -3, 1, -2, 3, 3);
  if (m.striking) {
    const dart = disk.attach('blade', 3, 0, 2).offset(Math.max(0, lunge - 4) * 1.2, 0);
    dart.release(7, 0);
    shard(dart, leaf, -1, 0, 12, 0, 3);
    spark(dart, 7, 0, gold[3], m.attack(0, 1, 5, 8, 5, 2, 0, 0));
  }
};
