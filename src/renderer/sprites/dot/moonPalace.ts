import { bow, ears, fan, shaft, shield } from './equipment';
import { cloak, person, trimMail } from './figure';
import { pins, tendril } from './heads';
import { porcelain } from './expressions';
import { goggles } from './mechanisms';
import {
  bark, blue, copper, coral, frost, gem, gold, hoop, ice, iris, jade, knot, leaf, light,
  lilac, mint, navy, nib, palette, pearl, pine, prayerLight, raven, red, sakura, scatter, shard, sky,
  spark, steel, stud, trail, tube, violet, wheat, wisp, type Loom
} from './ink';

const hydrangea = palette('403369 6759a6 8589da aaaef7 e2e4ff ffffff');
const blueberry = palette('28184e 3f276c 6345a0 9764d4 cca6ff f4ddff');

function puff(p: Loom) {
  const t = p.part('mane', p.motion.rear ? 8 : -4).offset(p.motion.axial ? 0 : -15, 7);
  t.oval(pearl[0], 0, 0, 8);
  t.oval(pearl[3], 0, -1, 7);
  t.fill(pearl[4], -6, -3, -3, -6, 2, -6, 6, -3, 3, -1, 2, 3, 0, 0, -3, 3, -3, -1);
  t.line(pearl[2], -6, 1, -3, 4, 2, 5);
}

export const rabbit = person({
  hair: hydrangea, portrait: 'rabbit', tone: porcelain, cut: 'bob', fringe: 'round', tie: sakura,
  coat: blue, skirt: navy, accent: sakura, sleeves: pearl, sleeve: 'kimono', robe: 'frock',
  hands: [[-14, -3], [15, 3]], stance: 'high', step: 'skip', build: 'short',
  back({ body }) { puff(body); },
  crown({ head, m }) {
    tendril(head, hydrangea, -1, 'flip');
    tendril(head, hydrangea, 1, 'flip');
    ears(head, pearl, 'rabbit', sakura);
    const tip = head.part('mane', 10).turn(-10, -10, 10 * m.gait);
    tip.shape(pearl[0], pearl[3], -12, -29, -9, -30, -10, -24, -17, -18, -22, -17, -21, -23, -15, -29);
    tip.line(pearl[4], -20, -22, -16, -27, -11, -29);
    tip.line(sakura[3], -18, -20, -13, -24);
    knot(tip, -12, -12, red);
    stud(tip, -12, -10, gold);
  },
  coatDetail({ body, m }) {
    if (m.rear) return;
    const trim = body.part('ribbon', 8);
    knot(trim, 0, -8, sakura);
    stud(trim, 0, -8, gold);
    trim.line(pearl[3], -11, 5, -4, 9, 1, 7, 6, 9, 11, 5);
  },
  props({ right, rightZ, m, left }) {
    const handle = shaft(right, rightZ, 24 + 7 * m.gait + m.attack(-29, -58, -16, 43, 94, 86, 46, 5), 19, 10, bark);
    const hammer = handle.attach('wood', 0, -18, 1).offset(0, -18);
    tube(hammer, bark, -10, 0, 10, 0, 6);
    for (const d of [-1, 1]) tube(hammer, gold, 7 * d, -5, 7 * d, 5, 1.6);
    hammer.oval(wheat[2], 10, 0, 3, 6);
    hammer.oval(wheat[4], 11, -1, 2, 4);
    hoop(hammer, 0, -1, 4, 4, gold, 2, 9, 245);
    if (m.casting) {
      prayerLight(left, 0, -3, sakura);
      scatter(left, 0, -8, ice, 16, 4, m.phase);
    }
  },
});

export const slinger = person({
  hair: wheat, portrait: 'slinger', cut: 'bob', fringe: 'side', tie: jade, build: 'short', step: 'skip',
  coat: pearl, skirt: pine, accent: jade, sleeves: pine, sleeve: 'short', robe: 'boot',
  hands: [[-6, -3], [19, -5]], stance: 'archer',
  back(u) { cloak(u, pine, gold, 16); puff(u.body); },
  crown({ head }) {
    tendril(head, wheat, -1, 'ringlet');
    ears(head, pearl, 'rabbit', sakura);
    goggles(head.offset(0, -2), gold, ice);
  },
  coatDetail({ body }) {
    const strap = body.part('ribbon', 7);
    tube(strap, bark, 8, -13, -11, 7, 2);
    const pouch = nib(strap, -10, 6);
    pouch.b(bark[0], bark[2], -8, -2, -5, -6, 6, -5, 8, 4, 5, 8, -7, 7);
    pouch.f(bark[3], -7, -2, -5, -5, 5, -4, 4, 1, -3, 2);
    pouch.l(wheat[3], -6, 0, -1, 2, 5, 0);
    stud(strap, -10, 7, gold);
  },
  props({ body, m, lx, ly, rx, ry, right, rightZ }) {
    const a = right.part('wood', rightZ);
    tube(a, bark, 0, 6, 0, -5, 2.4);
    tube(a, bark, 0, -4, -5, -10, 2.5, 2);
    tube(a, bark, 0, -4, 8, -12, 2.3, 2.5);
    for (const [x, y] of [[-5, -10], [8, -12]]) stud(a, x, y, gold, 3);
    a.release(3, -11);
    const released = m.striking && m.frame >= 2 && m.frame <= 5;
    const x = released ? rx + 2 : lx, y = released ? ry - 10 : ly;
    const string = body.part('ribbon', rightZ + 0.6);
    string.line(wheat[1], rx - 5, ry - 10, x, y, rx + 8, ry - 12);
    string.line(wheat[4], rx - 5, ry - 11, x, y - 1, rx + 8, ry - 13);
    if (!released) {
      stud(string, x, y - 3, gold, 4);
      string.dot(light(frost), x - 1, y - 4);
    } else spark(a, 7, -11, gold[3], m.attack(0, 0, 6, 4, 1, 0, 0, 0));
  },
});

export const lunarGuard = person({
  hair: blueberry, portrait: 'lunarGuard', tone: porcelain, cut: 'waves', fringe: 'split', tie: blue,
  coat: steel, skirt: navy, accent: red, sleeves: steel, sleeve: 'vambrace', robe: 'armor', gloves: steel,
  stance: 'thrust', hands: [[-13, 5], [19, -1]],
  back(u) { cloak(u, red, navy, 28); },
  crown({ head }) {
    tendril(head, blueberry, -1, 'wave');
    ears(head, pearl, 'rabbit', sakura);
    for (const d of [-1, 1]) {
      const a = nib(head.part('headdress', 10), 10 * d, -10, d < 0);
      a.b(blue[0], blue[2], -4, -5, -3, -9, 5, -12, 4, -3, 1, 1);
      a.l(gold[3], -3, -5, 2, -7, 4, -10);
      a.d(ice[4], 1, -5, 2, -6);
    }
  },
  coatDetail(u) {
    trimMail(u);
    const t = u.body.part('ribbon', 6);
    t.shape(pearl[0], pearl[3], -4, 2, 5, 3, 6, 17, 2, 21, -3, 17);
    t.line(red[2], -2, 3, -1, 16, 3, 19, 5, 16);
    hoop(t, 2, 9, 3, 4, gold, 2, 21, 242);
  },
  props({ m, right, rightZ }) {
    const pole = shaft(right, rightZ, 24 + 6 * m.gait + m.attack(-20, -37, 32, 49, 57, 41, 17, 1), 28, 31, raven, gold);
    const edge = pole.attach('blade', 0, -25, 0);
    shard(edge, steel, 0, -21, 0, -19, 4);
    edge.shape(steel[0], steel[3], 2, -27, 8, -32, 10, -38, 14, -32, 13, -24, 6, -18, 1, -18, 5, -23);
    edge.line(frost, 11, -35, 13, -30, 11, -24, 6, -20);
    edge.shape(red[0], red[2], -1, -20, -5, -19, -8, -12, -13, -8, -6, -9, -1, -15);
    stud(edge, 0, -22, gold, 3);
    if (m.striking && m.swing > 0.5) spark(edge, 1, -38, ice[3], 4);
  },
  above(u) { shield(u, navy, red, true); },
});

export const eirin = person({
  hair: pearl, portrait: 'eirin', cut: 'plait', fringe: 'split', tie: red, build: 'tall',
  coat: navy, skirt: navy, accent: red, sleeves: pearl, sleeve: 'short', robe: 'train', trim: pearl,
  hands: [[-4, -4], [22, -3]], stance: 'archer',
  crown({ head, m }) {
    tendril(head, pearl, 1, 'flip');
    const cap = head.part('headdress', 10).turn(0, -11, -5 + m.wind * 2);
    cap.shape(blue[0], navy[2], -15, -9, -18, -15, -15, -23, -4, -25, 7, -24, 14, -21, 16, -17, 13, -8, 2, -10);
    cap.fill(blue[2], -15, -18, -12, -22, -3, -24, 8, -22, 13, -19, 12, -15, -1, -17);
    cap.line(sky[3], -14, -21, -5, -23, 3, -23);
    cap.line(navy[1], -13, -19, -1, -21, 9, -18);
    cap.shape(red[0], red[2], -16, -13, -1, -16, 13, -13, 14, -9, 1, -12, -16, -9);
    cap.line(red[4], -14, -12, -1, -15, 12, -12);
    cap.line(pearl[3], -15, -8, -3, -10, 8, -9, 13, -8);
    if (!m.rear) {
      const badge = cap.offset(2, -15);
      stud(badge, 0, 0, red, 5);
      badge.bar(gold[4], -3, -1, 7, 3);
      badge.bar(gold[4], -1, -3, 3, 7);
      badge.dot(frost, -1, -2, -2, -1);
    }
  },
  coatDetail({ body, m }) {
    const trim = body.part('skirt', 6.2).turn(0, 2, m.wind * 4 + m.gait * 6);
    const n = nib(trim, 0, 0, m.rear);
    n.b(red[0], red[2], 1, -14, 8, -12, 11, -10, 9, -3, 9, 3, 19, 27, 15, 33, 1, 36, -2, 33, 1, 23);
    n.f(red[3], 5, 3, 8, 6, 15, 25, 12, 29, 10, 21);
    n.l(red[1], 4, 12, 6, 28, 8, 30);
    n.l(pearl[4], 0, 33, 9, 32, 17, 29);
    n.l(gold[2], -9, 2, 1, 3, 9, 1);
    n.l(blue[4], -15, 17, -8, 21, -11, 26, -2, 23);
    n.l(coral[4], 6, 12, 11, 21, 5, 26);
    for (const [x, y] of [[-13, 18], [-8, 21], [-11, 26], [-2, 23], [6, 12], [11, 21], [5, 26], [6, -5]]) {
      n.d(light(frost), x, y);
      n.d(gold[4], x - 1, y, x + 1, y, x, y - 1, x, y + 1);
    }
    knot(trim, 1, -10, pearl);
    stud(trim, 1, -8, gold, 3);
  },
  props(u) {
    bow(u, red, gold, sky);
    if (u.m.casting) {
      u.right.release(0, -3);
      const halo = u.right.part('flame', 9);
      hoop(halo, 0, -3, 14, 15, gold, 2, 125, 374);
      scatter(halo, 0, -3, ice, 15, 5, u.m.phase);
    }
  },
});

export const tanuki = person({
  hair: bark, portrait: 'tanuki', cut: 'waves', fringe: 'side', tie: jade, build: 'short',
  coat: navy, skirt: blue, sleeves: blue, sleeve: 'kimono', robe: 'frock', accent: jade, step: 'tabi',
  stance: 'spell', hands: [[-16, 1], [17, -2]],
  back({ body, m }) {
    const q = body.part('mane', m.rear ? 7 : -5).offset(m.axial ? -2 : -12, 5).turn(0, 0, m.gait * 15 + m.wind * 11);
    q.shape(bark[0], bark[1], 6, -1, 0, 12, -11, 20, -25, 19, -34, 12, -37, 0, -32, -12, -26, -18, -17, -20, -10, -12, -9, -5);
    q.fill(bark[3], 0, 0, -3, 10, -10, 17, -21, 16, -28, 11, -33, 0, -29, -10, -24, -16, -16, -18, -12, -10, -8, 0);
    q.fill(bark[1], -13, 16, -17, 6, -14, -1, -7, -3, 0, 2, -8, 9, -8, 14);
    q.fill(bark[1], -31, 11, -25, 2, -17, 2, -14, 5, -21, 7, -23, 16);
    q.fill(wheat[4], -29, -9, -26, -15, -18, -18, -12, -11, -13, -3, -20, -6, -22, -3);
    q.line(bark[4], -33, 1, -31, -6, -27, -9);
  },
  crown({ head, m }) {
    ears(head, bark, 'round', copper);
    const leafCap = head.part('headdress', 11).turn(0, -12, m.gait * 8 + 11);
    leafCap.shape(leaf[0], leaf[2], -11, -12, -6, -19, 2, -21, 11, -19, 8, -13, 3, -10, -2, -12, -5, -10);
    leafCap.fill(leaf[3], -9, -13, -4, -18, 6, -19, 0, -15);
    leafCap.line(leaf[4], -9, -12, 4, -18, 10, -19);
    leafCap.line(leaf[0], -6, -12, -3, -8);
  },
  props({ right, left, m, rightZ }) {
    fan(right, rightZ, navy);
    right.release(3, -14);
    wisp(left, mint, -2, 0, -4, 1.1);
    if (m.casting || m.striking) scatter(right, 5, -11, jade, 14, 6, m.phase);
  },
});

export const lunarGenie = person({
  hair: hydrangea, portrait: 'lunarGenie', tone: porcelain, cut: 'drift', tie: gold, fringe: 'split', build: 'floating',
  coat: pearl, skirt: navy, sleeves: pearl, sleeve: 'long', robe: 'train', accent: lilac,
  stance: 'low', hands: [[-19, -4], [17, 0]],
  under({ body, m }) {
    const s = body.part('trail', -7).turn(0, 0, m.wind * 5);
    const wave = m.gait * 9;
    s.shape(iris[0], lilac[3], -9, -14, -29, -13, -37, -3, -34, 6, -25, 10, -25, 20, -33, 29 + wave, -22, 25, -18, 14, -21, 8, -30, 3, -31, -2, -26, -8, -5, -7);
    s.line(frost, -17, -11, -28, -10, -34, -3, -31, 5, -23, 9, -21, 17, -27, 25 + wave * 0.6);
    s.shape(blue[0], lilac[2], 4, -10, 20, -18, 31, -17, 38, -8, 35, 1, 32, 8, 40, 14, 30, 13, 26, 6, 32, -7, 28, -12, 19, -13, 12, -6);
    s.line(lilac[4], 11, -10, 23, -16, 31, -14, 35, -7, 29, 6, 34, 12);
  },
  crown({ head }) {
    tendril(head, hydrangea, -1, 'wave');
    const p = head.part('headdress', 10);
    hoop(p, 1, -16, 9, 8, gold, 3, 5, 197);
    gem(p, 1, -16, ice);
    pins(head, sky);
  },
  coatDetail({ body }) {
    const q = body.part('ribbon', 7);
    q.shape(lilac[0], pearl[3], -4, 3, 6, 3, 5, 17, 11, 25, 1, 30, -8, 25, 0, 15);
    q.line(frost, 2, 4, 2, 16, 6, 24);
    q.line(gold[3], -8, 6, -10, 14, -17, 22);
    for (let i = 0; i < 4; i++) spark(q, i % 2 ? -12 : 10, i * 5 + 5, pearl[4], i % 2 ? 1 : 2);
  },
  props({ m, right, rightZ, left }) {
    const s = shaft(right, rightZ, 10 + m.gait * 9 + m.attack(-9, -18, 16, 51, 92, 50, 14, 2), 22, 25, steel);
    hoop(s, 0, -30, 11, 11, gold, 4, -16, 254);
    hoop(s, 2, -30, 8, 9, pearl, 2, 22, 190);
    shard(s, ice, 0, -23, 3, -13, 4);
    spark(s, 4, -32, ice[3], 3);
    if (m.casting) {
      prayerLight(left, -2, -4, ice);
      scatter(s, 0, -30, violet, 15, 5, m.phase);
    }
    if (m.striking && m.swing > 0.6) trail(right, [-10, -31], [37, -21], [32, 12], 3, lilac);
  },
});
