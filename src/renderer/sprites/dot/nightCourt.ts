import { bloodBat } from './nightFlight';
import { batWings, featherWings } from './wings';
import { person, scarf } from './figure';
import { folio, shaft } from './equipment';
import { tendril } from './heads';
import { porcelain } from './expressions';
import {
  coral, copper, dusk, flame, frost, gem, gold, iris, knot, light, lilac, nib, palette, pearl,
  plum, raven, red, rose, scatter, shard, soot, spark, steel, stud, trail,
  type Art, type Loom, type Ramp
} from './ink';

const blush = palette('8d436c c46a94 eaa4bc ffd1db fff0ed fffafa');
const periwinkle = palette('433065 5855a1 747ecf 98acf4 c7d5ff f4f7ff');
const silver = palette('574376 8068a5 a89dd6 dcd6f7 f7f3ff ffffff');
const wine = palette('4e173a 761442 a51c49 d53c68 fe7790 ffdcdd');

function bonnet(head: Loom, c: Ramp, band: Ramp) {
  const m = head.motion;
  const hat = head.part('headdress', 9, 0, 0.06).turn(0, -12, -4 + m.gait * 3);
  hat.shape(c[0], c[2], -19, -8, -18, -14, -14, -18, -10, -18, -6, -23, 2, -24, 6, -22, 12, -22, 17, -17, 18, -9, 6, -7);
  hat.fill(c[3], -17, -11, -14, -17, -9, -16, -5, -21, 2, -23, 6, -19, 11, -21, 15, -16, 17, -11);
  hat.fill(c[4], -14, -14, -10, -16, -12, -12, -9, -11, -6, -19, 0, -22, 5, -19, 3, -14, 6, -17, 10, -19, 13, -15, 12, -12);
  hat.line(c[5], -7, -18, -3, -21, 2, -22);
  hat.shape(band[0], band[2], -17, -12, 0, -16, 16, -13, 16, -8, 0, -11, -16, -8);
  hat.line(band[4], -13, -12, 0, -15, 11, -13);
  const lace = hat.part('ribbon', 10.7, 0.08);
  for (let i = -3; i <= 3; i++) {
    const x = 5 * i, y = -11 + Math.abs(i);
    const a = nib(lace, x, y);
    a.b(c[1], c[3], -5, 1, -3, -2, 1, -3, 4, 2, 2, 4, 0, 3, -3, 4);
    a.f(c[4], -3, 1, -1, -2, 1, 0, 2, 2, -2, 3);
    a.d(frost, 0, 2, -2, 1);
  }
  const side = m.rear ? 1 : -1;
  const bow = nib(lace, side * 13, -14, m.rear);
  bow.b(band[0], band[2], -1, -1, -9, -6, -8, 3, -4, 2, -9, 11, -4, 8, -2, 13, 0, 3, 5, 6, 8, 0, 6, -6);
  bow.l(band[4], -7, -4, -3, -1, 0, -2, 5, -4);
  bow.l(band[1], -6, 1, -1, 0, -4, 7);
  stud(lace, side * 13, -14, gold, 3);
}

export const remilia = person({
  hair: periwinkle, portrait: 'remilia', tone: porcelain, cut: 'bob', fringe: 'round', tie: rose, build: 'floating',
  coat: blush, skirt: blush, accent: red, sleeve: 'puff', robe: 'frock', trim: pearl,
  stance: 'toss', hands: [[-14, 0], [18, -1]],
  wings({ body }) { batWings(body, soot, red, 44, -10); },
  crown({ head }) {
    tendril(head, periwinkle, -1, 'flip');
    tendril(head, periwinkle, 1, 'ringlet');
    bonnet(head, blush, red);
  },
  coatDetail({ body, m }) {
    const q = body.part('ribbon', 7.2);
    const t = q.turn(0, 1, m.gait * 7 + m.wind * 4);
    t.line(red[1], -17, 12, -6, 16, 5, 16, 16, 12);
    t.line(red[3], -17, 11, -6, 15, 5, 15, 16, 11);
    t.line(frost, -15, 7, -8, 10, -4, 9, 0, 11, 5, 9, 9, 10, 14, 6);
    if (m.rear) knot(q, 0, -12, red);
    else {
      q.line(blush[4], -9, -13, -7, -9, -5, -10, -3, -6, 1, -9, 4, -7, 8, -11);
      q.shape(red[0], red[2], 0, -9, 4, -8, 7, -3, 4, -4, 3, -1, 1, -7, -1, -3, -4, -4);
      knot(q, 1, -10, red);
      stud(q, 1, -10, gold);
    }
  },
  props({ m, right, rightZ, left }) {
    const angle = 18 + 7 * m.gait + m.attack(-18, -35, 35, 65, 68, 58, 34, 6) + m.melee(-24, -55, -21, 42, 94, 73, 43, 3);
    right.release(2, -5);
    if (!m.striking || m.frame < 2 || m.frame > 5) {
      const handle = shaft(right, rightZ, angle, 22, 23, dusk, gold);
      const blade = handle.attach('blade', 0, -19, 0, 0, -0.14);
      blade.shape(red[0], red[2], 0, -15, -9, -29, -4, -27, 0, -44, 4, -28, 10, -34, 6, -23, 2, -17);
      blade.fill(red[3], 0, -19, -6, -27, -2, -25, 0, -42, 1, -30, 3, -22, 7, -29);
      blade.line(light(coral[4]), 0, -22, 0, -39);
      blade.line(gold[4], -4, -24, 0, -19, 4, -25);
      shard(blade, red, 0, 21, 0, 8, 2);
      stud(blade, 0, -21, gold);
      if (m.striking && m.frame < 3) scatter(blade, 0, -29, red, 11, 4);
    } else trail(right, [-9, 4], [12, 0], [31, -4], 4, red);
    if (m.casting) {
      left.release(0, -7);
      scatter(left, 0, -6, rose, 14, 6, m.phase);
      spark(left, 0, -7, red[4], 6);
    }
  },
});

function templeBat(p: Loom, c: Ramp) {
  for (const d of [-1, 1]) {
    const n = nib(p.part('headdress', 9), d * 11, -7, d < 0);
    n.b(soot[0], c[2], -2, 2, 3, -6, 13, -7, 10, -3, 13, 2, 7, 0, 4, 5, 3, 2);
    n.l(c[4], 0, 0, 4, -5, 10, -6);
    n.l(soot[0], 3, -4, 7, -1, 5, 4);
    n.o(gold[3], 0, 1, 1);
  }
}

export const koakuma = person({
  hair: red, portrait: 'koakuma', cut: 'long', fringe: 'side', tie: plum, build: 'short', drifting: true,
  coat: soot, skirt: soot, sleeves: pearl, accent: red, trim: pearl, sleeve: 'puff', robe: 'coat', stance: 'spell',
  hands: [[-12, 1], [18, -2]], wings({ body }) { batWings(body, raven, iris, 32, 5); },
  coatDetail({ body, m }) {
    const p = body.part('ribbon', 7);
    p.line(pearl[4], -7, -13, -4, -8, 0, -11, 5, -7, 8, -12);
    if (!m.rear) knot(p, 1, -9, red);
    p.line(pearl[3], -16, 15, -4, 19, 3, 18, 15, 15);
  },
  crown({ head }) { templeBat(head, iris); },
  props({ right, m, rightZ, left }) {
    folio(right.offset(2, -5 + m.wind * 2).turn(0, 0, m.gait * 11), rightZ, plum);
    if (m.casting || m.striking) {
      right.release(0, -14);
      const q = right.part('flame', 12);
      q.line(light(lilac[4]), -5, -12, -2, -19, 5, -16, 6, -10);
      scatter(q, 0, -14, lilac, 9, 5, m.phase);
      gem(left, -1, -3, red);
    }
  },
});

const bloodLady = person({
  hair: silver, portrait: 'vampire', tone: porcelain, cut: 'twin', tie: wine, fringe: 'split', build: 'floating',
  coat: wine, skirt: wine, sleeves: pearl, sleeve: 'puff', accent: red, robe: 'bloom',
  hands: [[-14, 2], [15, -6]], stance: 'run',
  movement(m, [left, right]) {
    if (!m.idle) return [left, right];
    return [left, [m.axial ? 10 : m.view === 2 ? 16 : 12, -12 - m.breath * 0.55]];
  },
  wings({ body }) { batWings(body, dusk, red, 40, -6); },
  crown({ head, m }) {
    tendril(head, silver, -1, 'ringlet');
    tendril(head, silver, 1, 'wave');
    for (const d of [-1, 1]) {
      if (m.view === 2 && d > 0) continue;
      const x = m.view === 2 ? -4 : d * 12;
      const t = head.part('ribbon', 11).turn(x, -9, m.wind * 9 + d * 9);
      const b = nib(t, x, -9, d < 0);
      b.b(wine[0], red[2], -1, 1, 3, 1, 7, 3, 13, 2, 10, 6, 13, 8, 8, 8, 3, 4, 4, 10, 1, 7);
      b.l(wine[4], 3, 2, 8, 4, 11, 3);
      b.b(wine[0], red[2], -6, -4, -3, -5, 0, -2, 4, -6, 7, -4, 6, 2, 2, 3, 0, 1, -6, 3);
      b.f(wine[1], -5, -1, 0, 0, 5, -2, 3, 1, 0, 1, -4, 2);
      b.l(red[4], -5, -3, -3, -3, -1, -1);
      b.l(red[3], 2, -2, 4, -4, 5, -4);
      stud(t, x, -9, red);
    }
  },
  coatDetail({ body }) {
    const q = body.part('ribbon', 7);
    q.line(pearl[3], -7, -14, -6, -10, -3, -11, 0, -7, 4, -11, 6, -10, 8, -14);
    q.line(pearl[4], -7, -13, -5, -9, -3, -10, 0, -6, 4, -10, 6, -9, 8, -13);
    q.dot(gold[3], 0, -5, 0, -3);
    q.line(gold[2], -8, 1, 0, 3, 8, 1);
    q.line(pearl[3], -15, 13, -10, 16, -6, 15, 0, 18, 6, 15, 10, 16, 15, 13);
  },
  above({ right, left, m }) {
    if (!m.striking && !m.following) {
      if (m.idle && !m.rear) {
        // 收爪后把食指搁在嘴角，只有出手时才展开血爪。
        right.stamp(-6, -6, porcelain, ['.00....', '0440...', '.0340..', '..0340.', '...0340', '...0443']);
        right.line(pearl[4], -4, 2, -2, 4, 0, 3, 2, 5, 4, 2);
        right.line(red[2], -3, 4, 0, 5, 4, 4);
      }
      return;
    }
    for (const d of [-1, 1]) {
      const q = (d < 0 ? left : right).turn(0, 0, d * 15 + m.swing * 24);
      for (let i = 0; i < 3; i++) {
        const a = nib(q, 0, i * 2 - 2, d < 0 && !m.striking);
        a.b(red[0], red[2], 1, 0, 6, -3, 12 - i, -4, 7, -1, 3, 1);
        a.l(red[4], 5, -2, 10 - i, -4);
      }
    }
    if (m.swing > 0.42) for (let i = 0; i < 3; i++) {
      const x = i * 4;
      trail(right, [x, -16], [x + 17, -3], [x + 4, 13], 2, red);
    }
  },
});

export const vampire: Art = p => p.motion.moving ? bloodBat(p) : bloodLady(p);

function ravenCompanion(root: Loom, flip: boolean) {
  const m = root.motion;
  const x = flip ? -36 : 38, y = (flip ? -27 : -18) + m.wind * 6;
  const back = root.part('plume', flip ? 4 : 2).offset(x, y).turn(0, 0, m.wind * 13);
  const a = nib(back, 0, 0, flip);
  a.b(soot[0], raven[1], -10, -3, -4, -4, 0, -9, 6, -10, 8, -7, 14, -6, 8, -4, 4, 3, -2, 6, -8, 6, -14, 10, -11, 4);
  a.f(raven[3], -4, -2, 0, -7, 5, -9, 6, -7, 1, -5, 0, -1);
  a.f(soot[0], -2, -2, -12, -12, -10, -6, -16, -9, -11, -1, -14, -1, -6, 2);
  a.l(steel[2], -4, -1, -10, -9);
  a.d(light(flame[4]), 5, -7, 6, -7);
  a.l(copper[3], 8, -7, 12, -6);
}

export const hellRaven = person({
  hair: raven, portrait: 'hellRaven', cut: 'waves', fringe: 'side', tie: red, build: 'floating',
  coat: wine, skirt: soot, sleeves: pearl, accent: red, trim: gold, sleeve: 'puff', robe: 'coat',
  hands: [[-21, -5], [18, 1]], gloves: raven, stance: 'leap',
  wings({ body }) { featherWings(body, soot, raven, flame, 43, -6); },
  coatDetail(u) {
    scarf(u, flame);
    const p = u.body.part('ribbon', 7);
    p.line(gold[2], -10, 5, -4, 10, 4, 8, 12, 6);
    gem(p, -4, 10, flame);
  },
  crown({ head }) {
    tendril(head, raven, -1, 'ringlet');
    const q = head.part('headdress', 10);
    shard(q, steel, -11, -7, -13, -10, 3);
    shard(q, raven, -10, -7, -7, -14, 4);
    q.shape(red[0], red[2], -15, -10, -10, -10, -16, -1, -17, -4, -23, -1);
    knot(q, -12, -10, red);
  },
  above({ body, right, m }) {
    ravenCompanion(body, true);
    ravenCompanion(body, false);
    const q = right.part('blade', 9).turn(0, 0, 29 + m.swing * 72);
    for (let j = 0; j < 3; j++) shard(q, steel, j * 3, 1, 4 - j * 2, -13 - j * 2, 2);
    if (m.striking && m.swing > 0.36) {
      for (const i of [-1, 0, 1]) trail(body, [10, -35 + i * 6], [45, -10 + i * 15], [28, 10 + i * 9], 3, i ? flame : red);
    }
  },
});
