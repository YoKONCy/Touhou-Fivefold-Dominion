import {
  chain, gold, hoop, iris, light, mint, nib, raven, scatter, shard,
  soot, steel, stud, trail, tube, wisp, type Art, type Loom
} from './ink';
import { shaft } from './equipment';
import { steed } from './steeds';
import { token } from './loom';
import { basePoses, casterPoses } from './motion';
import { soulFire } from '../aura/magic';

type Seat = 'standing' | 'stirrup' | 'vault' | 'seated' | 'unseated' | 'braced';

function greatSword(hand: Loom, angle: number) {
  const base = shaft(hand, hand.motion.rear ? 4 : 10, angle, 12, 12, raven, steel);
  const edge = base.attach('blade', 0, -8, 0, -0.06, hand.motion.rear ? 0.07 : -0.07);
  edge.shape(soot[0], soot[2], -5, -8, -7, -15, -4, -20, -4, -37, 1, -46, 6, -34, 6, -18, 9, -16, 5, -9);
  edge.fill(raven[1], 0, -10, 1, -41, 5, -29, 5, -17, 7, -15, 4, -12);
  edge.line(steel[3], -5, -11, -6, -15, -3, -20, -3, -37, 1, -44);
  edge.line(steel[2], 2, -42, 5, -34, 5, -18, 8, -16);
  edge.line(mint[2], -2, -16, 1, -20, 1, -32, 2, -34);
  edge.dot(light(mint[4]), 2, -24, 0, -28, 0, -19);
  edge.shape(steel[0], steel[2], -12, -15, -6, -11, -1, -12, 0, -15, 4, -11, 12, -15, 9, -8, 0, -6, -10, -8);
  edge.line(steel[4], -10, -12, -5, -9, -1, -10);
  shard(edge, mint, 0, -6, 0, -10, 3);
  stud(base, 0, 11, iris, 3);
  if (hand.motion.striking && hand.motion.frame === 3)
    trail(hand, [-3, -43], [49, -31], [42, 18], 4, mint);
}

function sabaton(p: Loom, d: number, seat: Seat) {
  const m = p.motion, near = d < 0;
  const a = p.part('leg', near ? 9 : -4);
  const saddle = seat === 'seated' || seat === 'vault';
  const mount = saddle || seat === 'stirrup' && near || seat === 'unseated';
  const x = d * (m.axial ? 8 : 5);
  const forward = m.axial ? 0 : 1;
  const striding = seat === 'standing' ? d * m.gait : 0;
  const kx = mount ? x + forward * 8 : d * 10 + striding * 6;
  const ky = mount ? 9 : 16 + (seat === 'braced' ? -6 : 0) - 5 * Math.abs(striding);
  const fx = mount ? kx - 9 * forward : 13 * d + striding * 14 - m.x;
  const y = mount ? (seat === 'vault' && !near ? 6 : 22) :
    88 - a.point(0, 0)[1] - (near ? 0 : 2) - (striding > 0 ? m.pose.stepLift : 0);
  if (saddle && !near && !m.axial) return;
  tube(a, soot, x, 0, kx, ky, 5, 4);
  tube(a, raven, kx, ky, fx, y - 4, 4, 3);
  a.line(steel[2], kx - 2, ky + 1, fx - 2, y - 6);
  const q = nib(a, fx, y, !near && m.axial);
  q.b(soot[0], steel[1], -4, -6, 2, -7, 6, -4, 9, -1, 7, 1, -4, 1);
  q.l(steel[3], 0, -5, 3, -5, 6, -3, 8, -2);
  q.l(steel[2], -4, -1, 4, -1);
  tube(a, steel, kx - 4, ky, kx + 4, ky - 2, 3.4);
  stud(a, kx, ky - 1, mint);
}

// 正背面都把披风钉在肩甲上。背向时用两襟分开的下摆，给马尾和靴跟留出空间。
function backMantle(a: Loom, mounted: boolean) {
  const m = a.motion;
  const cloak = a.part('backHair', 10, -0.05, 0.08, [0, -22]).offset(0, -3);
  const y = mounted ? 12 : 29;
  const drift = Math.round((m.axial ? 0 : -8) + m.wind * 3 - 4 * m.travel);
  const fold = drift * 0.54;
  cloak.shape(soot[0], raven[1], -14, -22, -7, -20, 0, -19, 9, -21, 14, -22, 16, -10,
    drift + 22, y - 6, drift + 17, y - 7, drift + 14, y, drift + 5, y - 5, drift + 2, y - 11,
    drift - 2, y - 2, drift - 10, y + 2, drift - 15, y - 4, drift - 21, y - 2, fold - 16, -5);
  cloak.fill(iris[1], -13, -20, -5, -16, fold - 7, -7, drift - 12, y - 5, drift - 18, y - 5, fold - 15, -6);
  cloak.fill(raven[2], 1, -16, 10, -19, fold + 13, -7, drift + 18, y - 9, drift + 12, y - 5, fold + 6, -4);
  cloak.line(iris[3], -13, -18, fold - 14, -9, drift - 17, y - 7);
  cloak.line(raven[3], 5, -16, fold + 10, -7, drift + 10, y - 8);
  cloak.line(steel[2], drift - 20, y - 5, drift - 15, y - 7, drift - 10, y - 1, drift - 4, y - 4, drift + 2, y - 14,
    drift + 6, y - 7, drift + 13, y - 3, drift + 16, y - 10, drift + 20, y - 8);
  const seal = cloak.attach('ribbon', 0, -15, 0.8).turn(0, -18, -drift * 1.5);
  seal.line(steel[3], -13, -21, -7, -15, 0, -13, 7, -15, 13, -21);
  for (const d of [-1, 1]) {
    stud(seal, d * 12, -21, steel, 2);
    const wing = nib(seal, 0, -11, d < 0);
    wing.l(mint[1], 1, 4, 6, 0, 9, -2, 8, 2, 3, 6);
    wing.l(mint[3], 2, 3, 7, 0);
  }
  shard(seal, mint, 0, -13, 0, 12, 3);
  seal.dot(light(mint[4]), 0, -10, 0, -8);
}

function gauntlets(a: Loom, mounted: boolean, half: boolean) {
  const m = a.motion, drop = half ? 5 : 0;
  const grip = a.part('sleeve', m.rear ? 3 : 8);
  const x = mounted && !m.rear ? 6 : 17;
  const raise = m.cast(0, 3, 13, 20, 17, 12, 6, 0);
  const f = grip.offset(x, -10 - raise);
  tube(grip, steel, 12, -20, x, -10 - raise, 4, 3.5);
  stud(f, 0, 0, steel, 4);
  if (mounted) chain(grip, x, -10 - raise, 22, -6, 6, steel);
  if (m.casting) {
    f.release(3, -2);
    wisp(f, mint, 3, -2, 3, 1.25);
    scatter(f, 2, -6, mint, 13, 5, m.phase);
  }
  const swing = m.attack(-6, -20, 32, 48, 52, 38, 24, 0);
  const gx = (m.rear ? -16 : mounted ? -7 : -10) + m.attack(-5, -7, 6, 17, 18, 15, 4, 0);
  const gy = (mounted ? -6 : -2) + drop + m.attack(-7, -11, -6, 1, 6, 5, 3, 0);
  const arm = a.part('sleeve', m.rear ? 4 : 10);
  tube(arm, raven, -15, -19, -20, -7, 4.5);
  tube(arm, steel, -20, -7, gx, gy, 4.5, 3.5);
  greatSword(arm.offset(gx, gy), (mounted ? 59 : 56) + swing + m.gait * 6 + m.guard(0, -19, -31, -31, -17, 0));
  const fist = arm.part('hand', m.rear ? 5 : 12);
  stud(fist, gx, gy, steel, 5);
  fist.line(soot[0], gx - 3, gy - 1, gx + 3, gy - 2);
  fist.line(steel[3], gx - 2, gy + 1, gx + 3, gy);
}

function rider(body: Loom, seat: Seat) {
  const m = body.motion;
  const mounted = seat === 'seated';
  const half = seat === 'vault' || seat === 'stirrup' || seat === 'braced';
  const a = body.turn(0, -4, seat === 'unseated' ? -18 : seat === 'vault' ? 19 : seat === 'braced' ? 12 : 0);
  if (!m.rear) {
    const cape = a.part('backHair', -4, -0.08).turn(-8, -23, m.wind * 6 + 17 * m.travel);
    const tail = mounted ? 10 : 28;
    cape.shape(soot[0], iris[0], -8, -26, -15, -23, -24, -11, -35, -9, -32, -6, -42, 2, -34, 4, -30, 13,
      -23, 8, -22, tail, -13, tail - 5, -11, tail + 3, -3, 16, 9, 14, 8, -18);
    cape.fill(raven[2], -12, -23, -21, -11, -29, -8, -25, -4, -38, 1, -27, 3, -23, 7, -16, 1, -12, 5, -4, -8);
    cape.line(iris[3], -15, -19, -25, -10, -32, -9, -28, -7);
    cape.line(mint[1], -38, 1, -32, 2, -28, 7, -23, 4, -20, tail - 2);
  }
  sabaton(body, 1, seat);
  sabaton(body, -1, seat);
  if (m.rear) gauntlets(a, mounted, half);
  const chest = a.part('mail', 7);
  chest.shape(soot[0], raven[1], -13, -25, -8, -29, 9, -28, 15, -22, 9, -4, 14, 5, 10, 10, 1, 5, -10, 8, -15, 4, -9, -5);
  if (!m.rear) {
    for (let j = 0; j < 4; j++) {
      const y = -7 - j * 5, w = 8 + j;
      chest.shape(soot[0], steel[1], -w, y - 3, 0, y, w, y - 4, w - 1, y, 0, y + 5, -w + 1, y);
      chest.line(steel[2], -w + 1, y - 2, 0, y + 1, w - 1, y - 3);
      chest.line(steel[3], -w + 3, y - 2, -3, y);
    }
    chest.line(gold[2], -9, -3, 0, 0, 9, -4);
    stud(chest, 0, -1, steel, 4);
    shard(chest, mint, 0, -10, 1, -12, 3);
  }
  for (const d of [-1, 1]) {
    const shoulder = chest.part('mail', d < 0 ? 9.4 : 5).offset(d * 13, -23);
    const n = nib(shoulder, 0, 0, d < 0);
    n.b(soot[0], raven[2], -6, -1, 0, -7, 7, -5, 11, 1, 7, 1, 9, 6, 1, 4, -5, 1);
    n.f(steel[2], -4, -2, 0, -6, 6, -4, 9, 0, 4, -2, 0, 0);
    n.l(steel[4], -3, -2, 0, -5, 5, -4);
    n.l(steel[3], 0, 2, 6, 3);
    n.b(soot[0], steel[2], 4, -4, 9, -11, 8, -3);
    stud(shoulder, d * 3, -2, mint);
  }
  if (m.rear) backMantle(a, mounted);
  // 领圈内始终留空，烟火从环内窜出而非长在头顶。
  const collar = a.part('bore', 8).offset(0, -27);
  collar.oval(soot[0], 0, 0, 9, 5);
  hoop(collar, 0, 0, 9, 5, steel, 3);
  const spirit = collar.attach('flame', 1, 0, 1);
  wisp(spirit, mint, 0, 0, -3 - m.wind * 4, mounted ? 0.86 : 1.1);
  wisp(spirit, iris, -4, -1, -6, 0.55);
  spirit.aura(-1, -6, soulFire, -2);
  if (!m.rear) gauntlets(a, mounted, half);
}

function riderOnly(seat: Seat): Art {
  return p => {
    const m = p.motion;
    const y = { standing: 51, stirrup: 47, vault: 40, seated: 46, unseated: 44, braced: 60 }[seat];
    rider(p.offset(44 + m.x * (m.axial ? 0.16 : 1), y + m.y), seat);
  };
}

export const mountedKnight: Art = p => {
  const mount = steed(p, 'charger');
  rider(mount.offset(-1, -15), 'seated');
};

export const knightSpec = token(mountedKnight, 17, -2, 65, casterPoses, 'reach');
function riderLayer(seat: Seat) { return token(riderOnly(seat), 19, 3, 54, casterPoses, 'reach'); }
export const riderLayers = {
  standing: riderLayer('standing'), stirrup: riderLayer('stirrup'), vault: riderLayer('vault'),
  seated: riderLayer('seated'), unseated: riderLayer('unseated'), braced: riderLayer('braced'),
};
export function horseLayer(buckle: number) {
  return token(p => { steed(p, 'charger', buckle); }, 27, 21, 57, basePoses, 'reach');
}
