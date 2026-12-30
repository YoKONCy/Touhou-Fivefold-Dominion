import {
  bark, chain, coral, copper, flame, frost, gold, ice, jade, light, navy, nib, pearl,
  plum, red, shard, soot, steel, stud, trail, tube, wheat, wisp, type Art, type Loom, type Ramp
} from './ink';
import { fireSeed } from '../aura/fire';

// 肩、髋各有一对关节。横向奔跑时前臂着地、后肢蹬伸；迎面时步幅投影到纵深。
type Shape = 'fox' | 'hound' | 'tiger' | 'weasel' | 'rabbit' | 'mouse';
interface Beast {
  p: Loom;
  animal: Shape;
  c: Ramp;
  belly: Ramp;
  eye: Ramp;
  half: number;
  heavy: number;
  shoulder: number;
  rump: number;
  neck: number;
  bottom: number;
  side: number;
  lunge: number;
}

function leg(b: Beast, front: boolean, near: boolean) {
  const { p, c, belly, side, shoulder, rump, lunge, heavy: k, bottom, animal } = b;
  const m = p.motion, small = animal === 'mouse' || animal === 'rabbit', hare = animal === 'rabbit';
  const d = near ? 1 : -1, dir = front ? 1 : -1;
  const visible = m.axial ? front !== m.rear : near;
  const x = (front ? shoulder : rump) + d * (m.axial ? visible ? k + 5 : k - 0.5 : 3);
  const y = front ? 4 : 3;
  const phase = m.phase + (near ? 0 : Math.PI) + (front ? 0 : Math.PI * 0.74);
  const stride = m.moving ? Math.cos(phase) : 0;
  const jump = m.moving ? Math.max(0, Math.sin(phase)) * 10 : 0;
  const reach = front ? Math.max(0, lunge) * 14 : -Math.max(0, lunge) * 5;
  const push = front ? dir * (d * 4 + 1) : d * 3 - 4;
  const pawX = x + (push + stride * (small ? 8 : 13) + reach) * side;
  const pawY = bottom - jump - (front ? 18 : 8) * Math.max(0, lunge)
    + (m.axial ? stride * 4 + (visible ? 0 : -7) : near ? 0 : -4);
  const a = p.part('leg', (visible ? 4 : -4) + (front !== m.rear ? 2 : -1), 0, m.axial ? stride * 0.26 : 0, [x, y]);
  const kneeX = front ? x - 3 * side + stride * 3 : x + (hare ? 11 : 7) * side + stride * 2;
  const kneeY = y + (pawY - y) * (front ? 0.5 : 0.29) - jump * 0.32;
  const ankleX = front ? pawX - 1 : pawX - 5 * side;
  const ankleY = pawY - (front ? 5 : 7) - jump * 0.3;
  const z = visible ? 0 : 1;
  tube(a, c, x, y - 4, kneeX, kneeY, front ? k + 2 : k + 4, k + 0.6, z);
  tube(a, c, kneeX, kneeY - 2, ankleX, ankleY, k + 0.7, k - 0.6, z);
  tube(a, belly, ankleX, ankleY - 1, pawX, pawY - 2, k - 0.3, k - 0.4, z);
  const foot = nib(a, pawX, pawY, m.axial && d < 0);
  const w = k + (hare && !front && !m.axial ? 8 : 3);
  foot.b(c[0], belly[3 - z], -k, -4, -k + 1, -6, 2, -6, w, -3, w + 1, 0, -k + 1, 0);
  foot.l(belly[4 - z], -k + 1, -4, 0, -5, w - 1, -3);
  foot.d(c[1], w - 3, -2, w - 4, -1, w - 1, -2);
  if (animal === 'tiger') {
    a.line(navy[1], kneeX - k, kneeY - 2, kneeX + 1, kneeY + 1, kneeX - 2, kneeY + 1);
    a.line(navy[2], ankleX - 2, ankleY - 4, ankleX + 2, ankleY - 2);
  }
  if (animal === 'weasel' && front) {
    const blade = a.offset(pawX, pawY - 4).part('blade', visible ? 10 : -4).turn(0, 0,
      (near ? 7 : -22) + m.gait * 21 + m.attack(-33, -74, -102, -35, 45, 61, 32, 3) + m.follow(9, 36, 75, 15, -31, -52, -7, 0));
    const q = nib(blade, 0, 0, !near && m.axial);
    q.b(steel[0], steel[2], -1, 2, 1, -7, 10, -12, 17, -13, 24, -9, 27, -2, 24, 5, 22, -2, 17, -6, 10, -5, 4, 0);
    q.f(steel[4], 3, -6, 11, -11, 17, -12, 22, -9, 12, -8, 7, -5);
    q.l(ice[3], 8, -6, 16, -7, 21, -5);
    stud(blade, 0, 0, gold, 3);
    if (near && m.striking && m.swing > 0.5) trail(blade, [7, -20], [30, -10], [20, 9], 3, ice);
  }
}

function train(b: Beast) {
  const { p, c, animal, rump, side } = b;
  const m = p.motion;
  const root = p.offset(rump, -1).part('mane', m.rear ? 7 : -4, -0.08, 0, [0, 0])
    .turn(0, 0, m.wind * 9 + m.gait * 16 + (m.axial ? 19 : 0) - (m.rear && m.axial ? 29 : 0));
  const a = nib(root, 0, 0);
  if (animal === 'rabbit') {
    if (m.axial) {
      const tuft = root.part('mane', m.rear ? 9 : -7);
      tuft.oval(pearl[0], 0, 2, 9, 8);
      tuft.oval(pearl[3], 0, 1, 8, 7);
      tuft.fill(pearl[5], -6, 1, -4, -4, 0, -3, 4, -5, 6, 0, 2, -1, 0, 2, -2, 1, -5, 4);
      return;
    }
    a.o(pearl[0], -11, -6, 10, 9); a.o(pearl[3], -11, -7, 9, 7);
    a.f(pearl[5], -18, -8, -15, -12, -11, -13, -6, -10, -10, -10, -9, -7, -14, -8, -15, -4);
    return;
  }
  if (animal === 'mouse' || animal === 'tiger') {
    const tiger = animal === 'tiger', tip = -18 - side * 7;
    root.shape(c[0], c[2], 0, 0, -11, 3, -19, -2, tip, -13, tip + 1, -26, tip + 7, -35, tip + 14, -36, tip + 18, -32, tip + 13, -30, tip + 9, -31, tip + 5, -24, tip + 6, -13, -14, -5, -2, -6);
    root.line(c[4], -3, -4, -13, -3, tip + 3, -13, tip + 3, -24, tip + 9, -33);
    if (tiger) {
      for (let i = 0; i < 3; i++) tube(root, navy, tip + 1, -23 + i * 6, tip + 4, -23 + i * 6, 1.6);
      tube(root, navy, tip + 11, -33, tip + 16, -31, 3, 2);
    } else {
      root.line(flame[3], -15, -3, tip + 2, -14, tip + 3, -21);
      wisp(root, flame, tip + 15, -31, 3);
      root.aura(tip + 15, -38, fireSeed, -1);
    }
    return;
  }
  const weasel = animal === 'weasel', dog = animal === 'hound', t = dog ? flame : weasel ? soot : pearl;
  const bend = weasel ? -16 : 0;
  a.b(c[0], c[2], 1, 4, -8, 7, -18, 4, -25, -3, -29, -13, -26, -9, -30, -20, -26, -31 + bend, -21, -36 + bend, -20, -29 + bend, -15, -31 + bend, -12, -19, -14, -13, -9, -16, -10, -6, -4, -3);
  a.f(t[2], -17, -11, -24, -9, -27, -18, -25, -16, -27, -23, -24, -31 + bend, -21, -35 + bend, -21, -26 + bend, -16, -29 + bend, -14, -19);
  a.f(t[3], -19, -13, -21, -17, -24, -15, -23, -21, -25, -25 + bend, -22, -31 + bend, -22, -23 + bend, -18, -25 + bend, -15, -20);
  a.l(t[4], -17, -19, -19, -23 + bend, -21, -21 + bend, -22, -26 + bend);
  a.l(c[3], -3, 0, -10, -1, -17, -7, -14, -6, -14, -11);
  if (dog) {
    wisp(root, flame, -22, -20, 3);
    root.aura(-22, -27, fireSeed, -1);
  }
}

function flank(b: Beast) {
  const { p, animal, c, belly, heavy: k, shoulder: r, rump: l } = b;
  const a = p.part('mount', 2, 0.07, 0, [0, 0]);
  const t = animal === 'tiger', h = k * 2 + 4, low = h + 4;
  if (p.motion.axial) {
    const wide = k * 2 + 5;
    a.oval(c[0], 0, 0, wide, h + 2);
    a.oval(c[2], 0, -1, wide - 1, h);
    for (const d of [-1, 1]) {
      const s = nib(a, 0, 0, d < 0);
      s.f(c[3], 2, -h + 2, 7, -h + 3, wide - 2, -4, wide - 4, 2, 5, 4, 3, 0, 1, -2);
      s.l(c[4], 5, -h + 4, wide - 4, -6, wide - 3, -3);
      if (t) {
        s.f(navy[1], wide - 3, -7, wide, -2, wide - 4, -4, 4, -7);
        s.f(navy[2], wide, 0, wide - 1, 4, 5, 1);
      }
    }
    if (!p.motion.rear) a.fill(belly[3], -7, -5, 0, -9, 7, -5, 4, 4, 0, h, -5, 4);
    return;
  }
  a.shape(c[0], c[2], l - 10, 3, l - 9, -h + 5, l - 3, -h, 1, -h + 2, r - 3, -h - 2, r + 8, -h + 2, r + 11, -2, r + 7, low, r - 3, low + 1, 1, low - 5, l + 1, low, l - 8, low - 3);
  a.fill(c[3], l - 8, 1, l - 6, 1 - h, l - 1, 1 - h, 0, -h + 4, r, -h, r + 7, -h + 4, r + 4, 0, 5, -3, -3, 2, l + 3, -1, l - 4, 4);
  a.line(c[4], l - 7, -h + 6, l - 4, -h + 3, l + 2, -h + 2, l + 6, -h + 4);
  a.fill(belly[2], l + 1, low - 2, 1, 3, 7, 6, r + 9, -4, r + 7, low - 1, r - 2, low, 0, low - 5);
  a.fill(belly[3], 4, 9, r + 6, 0, r + 5, low - 3, r - 2, low - 2);
  if (t) {
    for (let i = 0; i < 5; i++) {
      const x = l + (r - l) * i / 5;
      a.fill(navy[1], x, 2 - h, x + 4, 4 - h, x + 2, -5, x + 3, 2 + i % 2 * 4, x - 1, -4);
      a.line(navy[3], x, 4 - h, x + 2, -7);
    }
    a.line(navy[1], l - 7, 0, l, 4, l - 7, 3);
  } else if (animal === 'mouse') {
    for (const x of [-8, 1]) {
      a.fill(flame[1], x - 3, 1 - h, x, -h, x + 3, -3, x + 3, 4, x - 2, -1);
      a.line(light(gold[3]), x, -h + 3, x + 2, 1);
    }
    for (let i = 0; i < 3; i++) wisp(a, flame, l + 3 + i * 6, 3 - h, -4, 0.62 + (i % 2) * 0.3);
  } else if (animal === 'hound' || animal === 'fox') {
    a.line(c[1], l, -5, l + 7, 0, -3, -2, 3, 1);
    a.line(c[4], 1, -9, r - 3, -h, r + 4, -h + 2);
  }
}

function muzzle(b: Beast) {
  const { p, animal, c, belly, eye, shoulder, neck, side, lunge } = b;
  const m = p.motion, tiger = animal === 'tiger', small = animal === 'mouse' || animal === 'rabbit',
    hare = animal === 'rabbit', rodent = animal === 'mouse', dog = animal === 'hound', short = animal === 'weasel';
  const x = shoulder + side * ((tiger ? 7 : 10) + lunge * 5);
  const y = -neck + (m.guarding ? m.swing * 6 : 0) + m.attack(-1, -4, -3, 2, 5, 3, 1, 0) + m.follow(4, 2, 1, -3, -5, -3, 1, 0);
  const z = m.rear ? -2 : 7;
  const chest = p.part('mane', z - 1, 0, -0.14, [x, y]);
  tube(chest, c, shoulder, 4, x, y, tiger ? 14 : 10, tiger ? 13 : 9);
  const r = chest.offset(x, y).turn(0, 0, m.wind * 3 + m.hit(-5, -18, -4, 0));
  r.shape(c[0], belly[2], -13, 3, -6, 1, 8, 7, 10, 18, 5, 16, 1, 24, -3, 19, -10, 23, -10, 16, -18, 15, -14, 11, -20, 8);
  r.fill(belly[3], -12, 5, 4, 7, 9, 14, 4, 11, 1, 20, -2, 15, -7, 17, -6, 13, -15, 13, -10, 9);
  if (!small) {
    const scarf = short ? jade : tiger ? jade : dog ? soot : red;
    tube(r, scarf, -13, 5, 4, 14, 3.7, 3);
    r.line(gold[3], -14, 6, -8, 12, 2, 16, 6, 13);
    if (dog) {
      for (let i = 0; i < 3; i++) shard(r, steel, -11 + i * 6, 7 + i * 3, -4, 6, 2);
      chain(r, 4, 14, 10, 25, 5, copper);
    } else {
      stud(r, 3, 16, gold, tiger ? 4 : 3);
      if (!short) r.line(pearl[4], -9, 11, -11, 16, -8, 16, -9, 20);
    }
  }
  const he = r.part('head', z);
  const w = tiger ? 17 : small ? 14 : 13;
  const round = tiger || short || rodent;
  for (const d of [1, -1]) {
    const a = nib(he.part('plume', z + (d === 1 ? -3 : 1)).turn(d * 9, -7, d * (m.gait * 9 + m.breath * 3)), d * (m.axial ? 10 : 9), -7, d < 0);
    if (round) {
      const r = rodent ? 9 : tiger ? 7 : 5;
      a.o(c[0], 2, -4, r, r);
      a.o(c[3], 2, -4, r - 1);
      a.o(rodent ? flame[2] : coral[3], 2, -4, r - 3);
      a.l(rodent ? gold[3] : coral[4], 0, -4, 1, -6, 3, -6);
    } else {
      const high = hare ? -36 : dog ? -16 : -14;
      const q = hare && d < 0 ? -5 : 6;
      a.b(c[0], c[3], -6, 4, -5, -8, q - 3, high + 2, q, high, q + 3, high + 3, 6, -5, 5, 3);
      a.f(dog ? flame[2] : coral[3], -3, -3, q, high + 4, 4, -8, 3, 0);
      a.l(c[4], -5, -3, -3, -9, q - 2, high + 3);
      if (hare && d < 0) {
        a.b(c[0], pearl[3], q - 3, high + 4, q, high, 6, high + 4, 11, high + 12, 6, high + 15, -1, high + 9);
        a.l(frost, q + 1, high + 2, 5, high + 6, 8, high + 11);
      }
    }
  }
  he.shape(c[0], c[2], -w + 2, -4, -9, -10, -5, -12, 6, -12, w - 3, -9, w, -3, w - 1, 4, w + 1, 7, 6, 13, -7, 12, -w, 7, -w - 3, 3, -w, 3, -w - 2, -2);
  he.fill(c[3], -w + 1, -3, -8, -9, -4, -11, 7, -11, w - 5, -8, w - 2, -2, w - 3, 5, 4, 6, -8, 2, -12, 5);
  he.line(c[4], -9, -7, -6, -10, 1, -10, 5, -9);
  if (m.rear) {
    he.line(c[1], -9, 4, 0, 8, 1, 6, 9, 7);
    he.line(c[4], -6, -5, -2, -7, 5, -6);
    return;
  }
  const face = he.part('face', z + 3);
  const mid = m.axial ? 0 : m.view === 2 ? w - 2 : 4;
  if (tiger) {
    for (let i = 0; i < 3; i++) face.line(navy[1], mid - 6 + i, -9 + i * 3, mid, -8 + i * 3, mid + 4 - i, -9 + i * 3);
    face.line(navy[0], mid, -10, mid, -2);
    for (const d of [-1, 1]) {
      const a = nib(face, 0, 0, d < 0);
      a.f(navy[1], 16, -4, 11, 0, 16, -1);
      a.f(navy[1], 17, 2, 10, 4, 15, 5);
    }
  } else if (!small) {
    face.fill(belly[3], mid - 2, -8, mid + 1, -4, mid + 3, 4, mid - 3, 5, mid - 2, 1);
    face.line(c[4], mid - 4, -9, mid, -7, mid + 1, -9);
  }
  const jaw = (m.striking || m.following) ? Math.max(0, lunge) * 6 : 0;
  const snout = mid + side * (small ? 0 : tiger ? 1 : 5);
  face.shape(c[0], belly[2], mid - 6, 4, snout + 5, 4, snout + 3, 10 + jaw, snout - 5, 12 + jaw, mid - 8, 9 + jaw);
  if (jaw > 1) {
    face.fill(plum[0], mid - 6, 6, snout + 4, 6, snout + 2, 8 + jaw, snout - 5, 8 + jaw);
    face.fill(red[3], snout - 4, 8 + jaw, snout + 1, 7 + jaw, snout + 2, 8 + jaw);
    face.fill(frost, snout - 4, 6, snout - 2, 7, snout - 2, 11);
  }
  face.fill(belly[3], -w + 1, 3, -9, 5, mid - 3, 2, snout + 4, 3, snout + 6, 6, mid + 2, 8, mid - 3, 7, -7, 10);
  face.fill(belly[4], mid - 5, 6, mid - 1, 3, snout + 3, 4, snout + 2, 6, mid, 7);
  const nose = hare ? coral : soot;
  face.fill(nose[0], snout - 2, 4, snout + 3, 4, snout + 1, 7, snout - 1, 6);
  face.dot(nose[3], snout, 4, snout + 1, 4);
  for (const d of [-1, 1]) {
    if (m.view === 2 && d === 1) continue;
    const a = nib(face, mid + d * (m.view === 2 ? 10 : 6), 0, d > 0);
    if (m.hurt || m.idle && m.frame === 10) { a.l(soot[0], -2, 1, 0, 0, 3, 1); continue; }
    const colors = [soot[0], eye[1], eye[2], eye[3], belly[4], frost];
    a.t(-4, -3, colors, small || short ? ['..0000.', '.001100', '.051210', '.041320', '.043320', '..4330.', '...00..'] : ['00.....', '.00000.', '.051110', '..43220', '...430.', '...00..']);
    if (small) a.d(coral[3], -4, 4, -2, 4, -5, 5);
    else a.l(c[1], -5, -5, -2, -4, 2, -2);
  }
  if (rodent) {
    face.line(wheat[3], mid - 5, 7, -16, 6, -20, 4);
    face.line(wheat[4], mid - 6, 7, -17, 9);
    wisp(he, flame, 0, -8, -3, 0.8);
  }
}

function runner(animal: Shape, c: Ramp, belly: Ramp, eye: Ramp, half: number, heavy: number, shoulderHeight: number, neck: number): Art {
  return root => {
    const m = root.motion;
    const side = m.axial ? 0 : m.view === 2 ? 1 : 0.85;
    const lunge = m.attack(-0.2, -0.5, 0.65, 1, 0.7, 0.2, 0, 0) + m.follow(0.3, 0.75, 1, 0.6, 0.1, -0.3, -0.1, 0);
    const y = 88 - shoulderHeight + m.y + m.attack(3, 4, -2, -6, -2, 0, 1, 0) + m.run(0, 0, -4, -3, 0, 1, -2, -3);
    const p = root.offset((m.axial ? 47 : 43) + m.x * side, y);
    const b = { p, animal, c, belly, eye, heavy, half, side, neck, lunge, rump: -half * side, shoulder: half * side, bottom: 88 - y };
    const pair = (close: boolean) => {
      if (m.axial) {
        leg(b, close !== m.rear, false);
        leg(b, close !== m.rear, true);
      } else {
        leg(b, false, close);
        leg(b, true, close);
      }
    };
    if (!m.rear) train(b);
    pair(false);
    if (m.rear) muzzle(b);
    flank(b);
    pair(true);
    if (!m.rear) muzzle(b);
    if (m.rear) train(b);
    if ((animal === 'tiger' || animal === 'hound' || animal === 'fox') && lunge > 0.6) {
      for (let i = 0; i < 3; i++) {
        const x = 22 + i * 5;
        trail(p, [x, -14], [x + 21, 1], [x + 3, 22], 2, animal === 'hound' ? flame : ice);
      }
    }
  };
}
export const cinderMouse = runner('mouse', soot, wheat, flame, 11, 3, 22, 9);
export const rabbitForm = runner('rabbit', pearl, pearl, red, 9, 4, 25, 14);
export const kamaitachi = runner('weasel', bark, wheat, jade, 14, 3, 26, 12);
export const whiteWolf = runner('fox', steel, pearl, jade, 16, 4, 31, 14);
export const roamingHound = runner('hound', soot, copper, flame, 17, 4, 31, 11);
export const tigerSpirit = runner('tiger', pearl, pearl, gold, 19, 6, 33, 13);
