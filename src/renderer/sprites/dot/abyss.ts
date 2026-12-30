import { cloak, person } from './figure';
import { crescentHorns, shaft, sword } from './equipment';
import { tendril } from './heads';
import { porcelain } from './expressions';
import { glassWings } from './wings';
import { rift } from '../aura/magic';
import {
  blue, copper, dusk, frost, gem, gold, hoop, ice, iris, jade, knot, leaf, light, lilac, mint,
  nib, palette, pearl, pine, plum, raven, red, scatter, shard, sky, soot, spark, steel, stud, trail, tube,
  violet, wheat, wisp, type Art, type Loom
} from './ink';

export const corpseHusk: Art = root => {
  const m = root.motion;
  const p = root.offset(44 + m.x, 55 + m.y);
  const cape = p.part('trail', m.rear ? 6 : -4).turn(0, -13, m.wind * 7 + 14 * m.travel);
  cape.shape(raven[0], raven[1], -6, -19, -19, -23, -15, -15, -30, 3, -28, 10, -35, 22, -20, 15, -23, 20, -12, 12, -7, 15, 8, 10, 19, 14, 12, -12, 15, -20);
  cape.fill(iris[1], -11, -13, -21, 2, -17, 0, -28, 16, -9, 7, -6, -6);
  cape.line(iris[3], -17, -21, -12, -14, -24, 2, -19, 0, -30, 16);
  for (const d of [-1, 1]) {
    const a = root.part('leg', d < 0 ? 4 : -2);
    const fx = 43 + d * (11 + m.gait * 13);
    const y = 87 - (d === 1 ? 2 : 0) - (d * m.gait > 0 ? m.pose.stepLift : 0);
    const [x, v] = p.point(d * 6, 1);
    const kx = fx + 4, ky = (v + y) * 0.5 - 1;
    tube(a, pearl, x, v, kx, ky, 3, 2);
    tube(a, pearl, kx, ky, fx, y - 3, 2);
    tube(a, steel, kx, ky + 4, fx, y - 3, 4);
    stud(a, kx, ky, pearl);
    a.shape(soot[0], steel[1], fx - 4, y - 4, fx + 3, y - 5, fx + 8, y - 1, fx + 6, y + 1, fx - 5, y);
    a.line(steel[4], fx - 1, y - 4, fx + 2, y - 3, fx + 4, y - 2);
  }
  const q = p.part('torso', 3);
  tube(q, pearl, 0, 5, 0, -20, 3);
  tube(q, steel, -9, 1, 9, 1, 3);
  stud(q, 0, 1, gold);
  wisp(q, mint, 0, -5, -1);
  for (const d of [-1, 1]) {
    const a = nib(q, 0, 0, d < 0);
    for (let j = 0; j < 4; j++) {
      const y = j * 3 - 16, w = 12 - j;
      a.b(pearl[0], pearl[3], 1, y, 6, y - 2, w, y - 2, w - 1, y + 1, 6, y, 1, y + 3);
      a.l(pearl[4], 2, y, 6, y - 1, w - 2, y - 1);
    }
    const x = d < 0 ? -16 + m.swing * 6 : 19 + m.swing * 5;
    const y = d < 0 ? 0 : -4 + m.swing * 8;
    const hand = p.part('sleeve', d < 0 ? 7 : 3);
    tube(hand, pearl, d * 10, -15, d * 16, -7, 3);
    tube(hand, pearl, d * 16, -7, x, y, 2.5);
    stud(hand, d * 11, -14, steel, 5);
    const grip = hand.offset(x, y);
    if (d > 0) {
      sword(grip, 6, 29 + 7 * m.gait + m.attack(-12, -55, 5, 59, 94, 72, 25, 0), 31, steel, copper, 2);
      if (m.striking && m.swing > 0.3) trail(grip, [4, -26], [32, -14], [25, 11], 3, mint);
    } else {
      const buckler = grip.part('mail', 10);
      buckler.oval(soot[0], 0, 0, 12, 14); buckler.oval(raven[2], 0, 0, 11, 13);
      hoop(buckler, 0, 0, 11, 13, steel, 3);
      shard(buckler, steel, 0, 11, 0, -21, 4);
      stud(buckler, 0, 0, mint, 4);
      buckler.line(soot[0], 7, -10, 6, -6, 8, -4, 6, -1);
    }
    stud(grip, 0, 0, pearl, 3);
  }
  const h = p.part('head', 6).offset(m.axial ? 0 : 3, -27);
  h.shape(pearl[0], pearl[2], -14, -2, -12, -10, -7, -14, 5, -15, 12, -10, 14, -3, 11, 4, 12, 7, 7, 9, 5, 13, -4, 12, -8, 9, -12, 6);
  h.fill(pearl[3], -12, -4, -10, -10, -6, -13, 4, -14, 10, -10, 12, -3, 7, 1, 1, 0, -3, 2, -10, 0);
  h.line(pearl[4], -9, -9, -6, -12, 1, -13, 7, -11);
  h.line(steel[2], -3, -14, 0, -11, -3, -9, 0, -7);
  if (m.rear) return;
  const face = h.part('face', 8);
  const x = m.axial ? 0 : m.view === 2 ? 9 : 3;
  for (const d of [-1, 1]) {
    if (m.view === 2 && d > 0) continue;
    const a = nib(face, x, 0, d < 0);
    a.b(pearl[1], soot[0], 1, -2, 10, -5, 10, 1, 7, 4, 3, 3);
    a.l(mint[2], 3, 1, 6, -1, 7, 1);
    a.d(light(mint[4]), 5, 1, 5, 0);
  }
  face.fill(soot[0], x, 2, x + 2, 6, x - 2, 6);
  face.line(soot[0], x - 6, 8, x, 10, x + 5, 8);
  for (let j = 0; j < 4; j++) face.line(steel[1], x - 5 + j * 3, 8, x - 4 + j * 3, 11);
};

function gap(q: Loom, x: number, y: number, r: number) {
  const eye = q.offset(x, y).turn(0, 0, -24 + q.motion.wind * 3);
  eye.shape(dusk[0], soot[0], -r, 0, -4, -5, 4, -4, r, 0, 0, 6);
  eye.line(red[3], -r, 0, -4, -5, 3, -4, r, 0);
  eye.line(violet[3], -r, 1, 2, 6, r, 0);
  eye.oval(red[2], 0, 0, 4);
  eye.oval(soot[0], 1, 0, 1, 4);
  eye.dot(light(gold[4]), -1, -2, 0, -2, 2, 2);
  if (x) eye.aura(0, 0, rift, Math.sign(x));
}

const wisteria = palette('532d64 7f5299 b485cd ddc1f8 f6e6ff ffffff');
const icicle = palette('202565 273491 3a61c6 589cf5 97ebff f7ffff');
const garnet = palette('341531 601336 a5123e da2551 fc6581 ffd4cf');

export const gapDevil = person({
  hair: wisteria, portrait: 'gapDevil', tone: porcelain, cut: 'drift', fringe: 'split', tie: gold, build: 'tall',
  coat: raven, skirt: soot, accent: garnet, sleeves: soot, sleeve: 'bare', robe: 'train', gloves: raven,
  stance: 'high', hands: [[-19, -4], [20, -1]],
  back(u) { cloak(u, raven, dusk, 36, true); },
  under(u) {
    const { body, m } = u;
    gap(body.part('trail', -8), -28, -17 + m.wind * 3, 19);
    gap(body.part('trail', -5), 26, 11 - m.wind * 2, 13);
  },
  crown({ head, m }) {
    tendril(head, wisteria, -1, 'wave');
    tendril(head, wisteria, 1, 'wave');
    crescentHorns(head, garnet, 'abyss');
    const band = head.part('headdress', 11).offset(m.axial ? 0 : m.view === 2 ? 6 : 2, -15);
    band.shape(gold[0], gold[2], -8, -3, -4, -1, 0, -7, 4, -1, 8, -3, 6, 4, 1, 2, -6, 4);
    band.line(gold[4], -6, 1, -3, 1, 0, -5, 3, 1, 6, 0);
    band.line(gold[3], -6, 3, -1, 1, 5, 3);
    if (!m.rear) stud(band, 0, 0, garnet, 3);
  },
  coatDetail({ body }) {
    const n = body.part('ribbon', 8);
    n.line(gold[3], -8, -11, -3, -5, 1, -2, 7, -10);
    n.line(gold[2], -8, 3, -13, 15, -15, 26, -19, 29);
    n.line(gold[3], 7, 3, 11, 14, 16, 22);
    for (let j = 0; j < 4; j++) n.dot(gold[4], -9 - j, 6 + j * 4);
    gem(n, 0, -5, red);
  },
  props({ right, left, m, rightZ }) {
    const sickle = shaft(right, rightZ, 10 + m.gait * 8 + m.attack(-14, -37, 11, 60, 100, 69, 28, 2), 36, 30, raven);
    const blade = sickle.attach('blade', 0, -35, 1);
    blade.shape(gold[0], garnet[1], -10, -32, -4, -39, 12, -40, 22, -35, 28, -22, 27, -8, 22, -16, 16, -25, 5, -29, -2, -27);
    blade.fill(garnet[2], -8, -33, -3, -37, 10, -38, 19, -34, 24, -27, 27, -14, 18, -28, 10, -32);
    blade.line(garnet[4], -6, -34, 4, -35, 14, -32, 20, -27, 26, -15);
    blade.line(gold[4], -3, -38, 11, -39, 20, -35, 25, -26);
    blade.line(red[3], 3, -29, 15, -26, 22, -18, 27, -9);
    gem(blade, 0, -33, red);
    if (m.casting) {
      left.release(0, -7);
      gap(left.part('flame', 11), 0, -7, 15);
      scatter(left, 0, -7, red, 17, 4, m.phase);
    }
    if (m.striking && m.frame === 3) trail(right, [-13, -39], [39, -47], [35, 11], 4, red);
  },
});

export const iceDemon = person({
  hair: icicle, portrait: 'iceDemon', tone: porcelain, cut: 'long', fringe: 'wisps', tie: ice,
  coat: ice, skirt: blue, sleeves: pearl, sleeve: 'puff', robe: 'petals', accent: sky, trim: pearl,
  hands: [[-14, -3], [17, 1]], stance: 'thrust', gloves: ice,
  wings({ body }) { glassWings(body, sky, ice, true); },
  crown({ head, m }) {
    tendril(head, icicle, -1, 'ringlet');
    tendril(head, icicle, 1, 'wave');
    crescentHorns(head, ice, 'crystal');
    const t = head.part('fringe', 10.7);
    t.line(icicle[3], -9, -11, -2, -16, 5, -17, 8, -15);
    t.line(icicle[4], -7, -12, -3, -15, 3, -16);
    if (!m.rear) {
      t.dot(icicle[4], -10, 5, -12, 3, -11, -3, 12, -1);
      t.dot(frost, -11, 4, -4, -9, -2, -15);
    }
  },
  coatDetail({ body }) {
    const p = body.part('ribbon', 7);
    for (const d of [-1, 0, 1]) shard(p, ice, d * 6, 3, d * 4, 11 + 3 * (1 - Math.abs(d)), 3);
    p.line(pearl[2], -9, -13, -7, -9, -5, -11, 0, -8, 4, -11, 6, -9, 8, -13);
    p.line(frost, -8, -13, -7, -10, -5, -12, 0, -9, 4, -12, 6, -10, 8, -14);
    p.stamp(-2, -12, ice, ['..000..', '.04330.', '0433320', '0423320', '.04220.', '..031..', '...0...']);
  },
  props({ right, m, rightZ }) {
    const lance = shaft(right, rightZ, 22 + 6 * m.gait + m.attack(-9, -36, 12, 49, 62, 55, 28, 1), 22, 27, sky, ice);
    shard(lance, ice, 0, -17, 0, -25, 5);
    for (const d of [-1, 1]) shard(lance, sky, 0, -17, d * 8, -11, 3);
    shard(lance, ice, 0, 25, 0, 8, 3);
    stud(lance, 0, -18, pearl, 3);
    if (m.striking) scatter(lance, 0, -34, ice, 10, 5, m.phase);
  },
});

export const venom = person({
  hair: wheat, portrait: 'venom', cut: 'waves', fringe: 'round', tie: plum, build: 'short',
  coat: pine, skirt: jade, accent: iris, trim: leaf, sleeves: lilac, sleeve: 'puff', robe: 'apron',
  hands: [[-18, 1], [17, -3]], stance: 'toss',
  crown({ head, m }) {
    const h = head.part('headdress', 10).turn(0, -12, -7);
    h.shape(iris[0], iris[2], -19, -6, -14, -14, -11, -21, 0, -23, 12, -20, 13, -14, 19, -9, 9, -7, 1, -10, -11, -7);
    h.fill(iris[3], -13, -15, -8, -21, 0, -22, 8, -20, 5, -15, -4, -13);
    h.line(lilac[4], -8, -19, -2, -21, 3, -21);
    h.line(leaf[3], -13, -11, 0, -14, 13, -12);
    const spray = h.turn(-12, -10, 7 * m.wind);
    shard(spray, leaf, -12, -10, -10, -6, 3);
    shard(spray, pine, -11, -10, -3, -10, 3);
    spray.line(leaf[2], -9, -12, -18, -7, -19, 4);
    for (let i = 0; i < 3; i++) {
      const a = nib(spray, -15 - i * 2, -8 + i * 5);
      a.b(pearl[0], pearl[3], -2, 0, 1, -1, 3, 1, 3, 5, 1, 4, 0, 5, -3, 4);
      a.l(frost, 0, 0, -1, 3);
    }
    knot(h, -11, -10, plum);
  },
  props({ left, right, m }) {
    const b = left.part('sphere', 8).turn(0, 0, -9 * m.gait);
    b.shape(jade[0], jade[2], -3, 1, 3, 1, 3, 4, 7, 8, 5, 14, 0, 16, -6, 14, -7, 8, -3, 5);
    b.oval(leaf[3], 0, 11, 5, 3);
    b.line(frost, -2, 3, -3, 7, -5, 8, -5, 11);
    b.line(gold[3], -4, 2, 3, 2);
    right.release(2, -8 + 2 * m.wind);
    if (!m.striking || m.frame < 2 || m.frame > 5) {
      const orb = right.part('sphere', 8).offset(2, -8 + 2 * m.wind);
      orb.oval(iris[0], 0, 0, 8);
      orb.oval(leaf[1], 0, 0, 7);
      orb.oval(leaf[3], 0, -1, 6);
      orb.oval(jade[2], 2, 2, 3);
      orb.line(leaf[4], -4, 0, -4, -3, -1, -5);
      spark(orb, -4, -3, frost, 2);
      scatter(orb, 0, 0, leaf, 12, 4, m.phase);
    } else {
      scatter(right, 8, -4, leaf, 13, 7, m.phase);
    }
  },
});
