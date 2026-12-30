import { cloak, person } from './figure';
import { bow, shaft } from './equipment';
import { pins, tendril } from './heads';
import { peach, porcelain } from './expressions';
import { featherWings, glassWings } from './wings';
import {
  bark, chain, dusk, flower, frost, gem, gold, hoop, ice, iris, jade, knot, leaf, light,
  lilac, mint, nib, palette, pearl, pine, prayerLight, raven, red, sakura, scatter, shard, sky, soot,
  spark, steel, stud, trail, tube, violet, wheat, type Loom, type Ramp
} from './ink';

function leaflet(root: Loom, x: number, y: number, angle: number, c: Ramp = leaf) {
  const p = root.turn(x, y, angle).offset(x, y);
  p.shape(c[0], c[2], 0, 0, -4, -4, -5, -9, 1, -16, 5, -11, 4, -5);
  p.fill(c[3], 0, -1, -4, -7, 0, -14, 2, -12);
  p.line(c[4], 0, 0, 0, -12);
  p.line(c[1], 1, -4, 3, -8);
}

export const kasen = person({
  hair: sakura, portrait: 'kasen', cut: 'bun', fringe: 'split', tie: pearl, build: 'tall',
  coat: dusk, skirt: pine, sleeves: pearl, accent: red, sleeve: 'puff', robe: 'train', hands: [[-17, 3], [19, -1]], stance: 'thrust',
  crown({ head, m }) {
    tendril(head, sakura, -1, 'wave');
    tendril(head, sakura, 1, 'ringlet');
    for (const d of [-1, 1]) {
      const q = head.part('headdress', 10).offset(d * 13, -11).turn(0, 0, d * m.wind * 8);
      const cap = nib(q, 0, 0, d < 0);
      cap.b(pearl[0], pearl[3], -6, 1, -6, -5, -2, -9, 4, -9, 8, -5, 9, 0, 6, 5, 3, 5, -2, 6);
      cap.f(pearl[4], -5, 0, -4, -5, -1, -8, 5, -7, 7, -3, 3, -5, 5, 0, 1, 3, -1, -2, -2, 1);
      cap.l(sakura[2], -4, 3, -1, 0, 2, 2, 5, 0, 8, 3);
      cap.l(pearl[4], -4, 4, -1, 2, 2, 4, 5, 1, 7, 4);
      const ribbon = nib(q.attach('ribbon', 0, 3, -1).turn(0, 3, m.wind * 14 + d * m.gait * 7), 0, 3, d < 0);
      ribbon.b(sakura[0], sakura[3], 2, 1, 5, 1, 8, 10, 6, 15, 10, 21, 5, 19, 4, 12);
      ribbon.l(pearl[4], 4, 2, 6, 10, 5, 16);
    }
  },
  coatDetail({ body, m }) {
    const q = body.part('skirt', 6).turn(0, 1, m.wind * 5);
    q.shape(dusk[0], dusk[2], -8, -5, 9, -6, 11, 13, 13, 26, 4, 30, -12, 26, -9, 10);
    q.fill(dusk[3], -6, 3, 1, -3, 3, 18, 0, 27, -9, 24);
    q.line(gold[3], -9, -2, 0, 1, 9, -2);
    q.line(gold[3], -10, 24, 3, 28, 11, 24);
    q.line(red[0], -7, 6, -2, 10, -5, 15, -2, 21, -7, 18, -9, 20);
    q.line(sakura[3], 2, 17, 6, 10, 4, 8, 7, 5);
    flower(q, -4, -9, red);
    stud(q, -4, -9, gold);
  },
  props({ m, left, body, rx, ry, right, rightZ }) {
    const arm = body.part('sleeve', rightZ + 0.3);
    tube(arm, pearl, 11, -9, rx, ry, 4, 3);
    const length = Math.hypot(rx - 11, ry + 9);
    const angle = Math.atan2(ry + 9, rx - 11);
    const band = arm.offset(11, -9).turn(0, 0, angle * 180 / Math.PI);
    for (let j = 1; j < length; j += 3) {
      band.line(pearl[1], j - 1, 3, j + 1, -3);
      band.line(pearl[4], j, 2, j + 2, -3);
    }
    right.release(6, -2);
    hoop(left, 1, 0, 6, 5, soot, 3);
    chain(left, -1, 3, -6 - 5 * m.wind, 21, 3, steel);
    if (m.casting || m.striking || m.close) {
      const fx = right.part('flame', 12);
      scatter(fx, 0, 0, iris, 13, 6, m.phase);
      if (m.swing > 0.3) {
        hoop(fx, 3, -2, 9, 10, jade, 3, 40, 343);
        shard(fx, leaf, 1, -4, 17, 4, 5);
        fx.line(light(gold[4]), 2, -6, 12, -2, 18, -1);
      }
    }
  },
  above({ right }) {
    const q = right.part('hand', 12);
    q.stamp(-3, -3, pearl, ['..000..', '.043300', '0344340', '0231230', '.032220', '..0000.']);
  },
});

export const sprite = person({
  hair: wheat, portrait: 'sprite', cut: 'waves', fringe: 'round', tie: leaf,
  coat: pearl, skirt: leaf, accent: jade, sleeve: 'puff', robe: 'petals', build: 'short', drifting: true, step: 'skip',
  hands: [[-17, -2], [16, -2]], stance: 'leap',
  wings({ body }) { glassWings(body, jade, mint); },
  crown({ head, m }) {
    tendril(head, wheat, -1, 'ringlet');
    tendril(head, wheat, 1, 'ringlet');
    const band = head.part('headdress', 11);
    band.line(pine[2], -14, -7, -8, -13, 2, -15, 10, -11, 14, -5);
    leaflet(band, -9, -11, -51 + m.wind * 8);
    leaflet(band, 6, -13, 47);
    flower(band, -8, -11, red); flower(band, 5, -13, pearl);
    stud(band, -8, -11, gold); stud(band, 5, -13, gold);
  },
  props({ right, rightZ, m }) {
    const q = shaft(right, rightZ, 23 + m.gait * 7 + m.attack(-34, -58, -8, 54, 76, 35, 9, 1), 17, 10, pine);
    leaflet(q, 0, -11, 67);
    const bloom = q.attach('headdress', 0, -16, 1);
    for (let j = 0; j < 5; j++) shard(bloom, sakura, 0, -17, Math.cos(j * 1.256) * 9, Math.sin(j * 1.256) * 9, 3);
    stud(bloom, 0, -17, gold, 4);
    if (m.striking || m.idle) scatter(bloom, 0, -17, gold, m.striking ? 19 : 10, m.striking ? 7 : 3, m.phase);
  },
});

const honey = palette('763737 b36738 d9903f f9c353 ffe39e fff5d5');

export const ranger = person({
  hair: honey, portrait: 'ranger', tone: peach, cut: 'pony', fringe: 'side', tie: pine, step: 'boots',
  coat: pearl, skirt: pine, sleeves: pearl, sleeve: 'short', robe: 'frock', accent: bark, gloves: bark,
  hands: [[-4, -4], [21, -4]], stance: 'archer',
  back(u) {
    cloak(u, pine, leaf, 19);
    const q = u.body.part('wood', u.m.rear ? 7.4 : -3).turn(0, 0, -34 + u.m.gait * 6);
    tube(q, red, -11, 5, -11, -22, 5);
    tube(q, gold, -16, -21, -5, -21, 2);
    for (let i = 0; i < 3; i++) {
      const x = -14 + 3 * i, y = -33 - (i % 2) * 4;
      q.line(wheat[3], x, -21, x, y);
      shard(q, pearl, x, y + 6, i - 2, -8, 2);
    }
  },
  crown({ head, m }) {
    tendril(head, honey, -1, 'ringlet');
    tendril(head, honey, 1, 'flip');
    const hat = head.part('headdress', 10).turn(0, -10, m.wind * 3);
    hat.shape(pine[0], pine[2], -18, -9, -20, -17, -12, -17, -4, -22, 8, -20, 14, -14, 16, -8, 3, -10, -9, -6);
    hat.fill(pine[3], -16, -15, -10, -16, -4, -20, 5, -18, -2, -15, -7, -11);
    hat.line(leaf[3], -17, -10, -8, -8, 0, -11, 9, -11, 15, -9);
    hat.line(gold[3], -15, -8, -10, -7, -2, -9);
    const pin = m.rear ? -7 : m.axial ? 5 : 8;
    const f = nib(hat.attach('plume', pin, -11, 0.4).turn(pin, -10, m.wind * 7 + m.gait * 9), pin, -11, m.rear);
    f.b(pearl[0], pearl[3], 0, 0, 2, -7, 5, -12, 11, -16, 19, -17, 14, -12,
      12, -12, 14, -11, 9, -7, 6, -7, 8, -6, 4, -3);
    f.f(pearl[4], 1, -3, 5, -11, 10, -14, 16, -16, 8, -10);
    f.l(pearl[2], 0, 0, 7, -9, 13, -14);
    f.l(frost, 3, -8, 6, -12, 11, -15);
    f.d(pearl[1], 5, -8, 8, -12);
    stud(hat, pin, -11, gold, 3);
  },
  coatDetail({ body }) {
    const q = body.part('ribbon', 8);
    tube(q, bark, -7, -13, 9, 1, 2);
    stud(q, 3, -4, gold);
  },
  props(u) {
    bow(u, bark, gold, mint);
    if (u.m.striking && u.m.frame === 2) u.right.part('flame', 9).line(light(leaf[3]), 2, 3, 27, 2);
  },
});

const turquoise = palette('253972 3076ac 4eb8d8 82deed c7ffff ffffff');

export const faerie = person({
  hair: turquoise, portrait: 'faerie', tone: porcelain, cut: 'drift', fringe: 'side', tie: violet, build: 'floating',
  coat: pearl, skirt: raven, sleeves: pearl, sleeve: 'kimono', robe: 'train', accent: jade,
  hands: [[-20, -1], [21, -3]], stance: 'spell',
  under({ body, m }) {
    const circle = body.part('trail', -8).offset(0, -12);
    hoop(circle, 0, 0, 29, 29, gold, 2, 145, 414);
    for (const d of [-1, 1]) {
      const t = circle.part('ribbon', -7, d * 0.09).turn(0, 4, d * 5 * m.wind);
      const a = nib(t, 0, 0, d < 0);
      a.b(iris[0], violet[2], 16, -8, 30, -5, 38, 4, 38, 12, 27, 20, 26, 27, 32, 33, 40, 31, 33, 37, 24, 34, 20, 24, 24, 16, 32, 8, 25, -1);
      a.f(lilac[3], 32, 0, 37, 5, 36, 12, 29, 16, 34, 8);
      a.l(mint[4], 29, 0, 35, 5, 35, 11, 24, 21, 23, 27, 27, 33);
      for (let j = 0; j < 3; j++) spark(t, d * (23 + j * 3), 2 - j * 11, gold[4], j === 0 ? 3 : 2);
    }
  },
  crown({ head, m }) {
    tendril(head, turquoise, -1, 'wave');
    const q = head.part('headdress', 11);
    q.line(gold[1], -14, -7, -6, -11, 0, -9, 8, -12, 14, -7);
    q.line(gold[4], -14, -8, -6, -12, 0, -10, 8, -13, 14, -8);
    hoop(q, 0, -16, 7, 7, gold, 3, 0, 180);
    gem(q, 0, -14, jade);
    pins(head, iris);
    const t = q.turn(12, -8, m.wind * 5);
    for (const j of [2, 4, 6]) stud(t, 13, -6 + j * 2, ice);
  },
  coatDetail({ body }) {
    const q = body.part('ribbon', 8);
    q.shape(gold[0], pearl[3], -6, 2, 5, 2, 8, 26, 1, 32, -7, 26);
    q.line(frost, -4, 4, -5, 24, 2, 29);
    q.oval(raven[0], 0, 16, 6);
    q.oval(pearl[4], 0, 16, 5);
    q.fill(raven[1], 0, 11, 4, 13, 5, 17, 2, 21, 0, 21, -2, 19, 1, 15, -1, 13);
    q.dot(raven[1], -2, 15);
    q.dot(frost, 2, 18);
    gem(q, 0, 3, jade);
  },
  props({ left, right, rightZ, m }) {
    const prism = left.part('sphere', 10).offset(-2, -10 + m.wind * 2);
    shard(prism, iris, 0, 9, 0, -18, 6);
    prism.fill(ice[3], 0, -6, 5, 2, 1, 7);
    prism.line(frost, -3, 2, 0, -6, 1, 3);
    const staff = shaft(right, rightZ, 10 + m.gait * 7 + m.attack(-22, -36, 32, 68, 86, 41, 17, 0), 21, 31, sky);
    const mirror = staff.attach('bore', 0, -26, 1).offset(0, -26);
    mirror.shape(gold[0], gold[2], -11, -5, -5, -11, 5, -11, 11, -5, 11, 5, 5, 11, -5, 11, -11, 5);
    mirror.oval(jade[1], 0, 0, 9);
    mirror.oval(mint[2], 0, 0, 7);
    mirror.oval(ice[3], -1, -1, 5);
    mirror.line(pearl[4], -6, 0, -1, -6);
    mirror.line(frost, -3, 3, 4, -4);
    for (let j = 0; j < 8; j++) mirror.turn(0, 0, j * 45).line(gold[4], -2, -10, 2, -10);
    if (m.casting) {
      mirror.release(0, 0);
      scatter(mirror, 0, 0, gold, 16, 7, m.phase);
      scatter(prism, 0, 0, lilac, 13, 5, m.phase);
    }
  },
});

const indigo = palette('272047 343068 494991 7379bf aaaeea e2dfff');

export const caller = person({
  hair: indigo, portrait: 'caller', tone: porcelain, cut: 'long', fringe: 'wisps', tie: jade, build: 'tall',
  coat: pearl, skirt: pine, sleeves: pearl, sleeve: 'kimono', robe: 'train', accent: jade, trim: gold,
  hands: [[-9, -9], [23, -4]], stance: 'spell',
  movement(m, [[x, y], [u, v]]) {
    // 手指轻搭衣襟，念咒时把左手向肩外翻开，让灵光从掌心升起。
    return [[x - m.cast(0, 2, 5, 10, 11, 10, 4, 1), y + m.guard(0, 5, 9, 9, 5, 0)], [u, v]];
  },
  under({ body, m }) {
    const cloth = body.part('trail', -6).turn(-7, -10, m.wind * 9);
    cloth.shape(pine[0], mint[2], -4, -12, -13, -15, -28, -5, -32, 9, -28, 14, -34, 23, -26, 20, -22, 12, -25, 6, -20, 0, -6, -1);
    cloth.line(pearl[4], -7, -11, -15, -12, -26, -2, -28, 9, -25, 13, -28, 20);
  },
  crown({ head, m }) {
    tendril(head, indigo, -1, 'wave');
    tendril(head, indigo, 1, 'ringlet');
    const bun = head.part('head', m.rear ? 9 : 5);
    bun.oval(indigo[0], -4, -15, 9, 6);
    bun.oval(indigo[2], -4, -15, 8, 5);
    bun.line(indigo[3], -10, -14, -8, -18, -4, -19, 0, -18);
    bun.line(indigo[1], -8, -13, -2, -16, 2, -16);
    const p = head.part('headdress', 11).turn(-10, -10, m.wind * 3);
    p.line(gold[1], -12, -9, -6, -13, 1, -15, 8, -14, 11, -11);
    p.line(gold[4], -11, -11, -4, -15, 3, -16, 9, -14);
    p.line(gold[3], -10, -9, -7, -9, -4, -12, 1, -12);
    p.dot(gold[5], -3, -15, 3, -16, 9, -14);
    for (let i = 0; i < 3; i++) leaflet(p, -12, -10, -82 + 36 * i, i === 1 ? pine : jade);
    pins(head, violet);
    const tassel = p.attach('ribbon', -15, -8, 0.7).turn(-15, -8, m.wind * 9);
    tassel.line(gold[2], -15, -9, -18, 5, -17, 9);
    for (let j = 0; j < 3; j++) flower(tassel, -17 - j, -5 + 5 * j, j % 2 ? iris : lilac);
    stud(tassel, -17, 10, gold);
    flower(p, -12, -10, lilac);
    stud(p, -9, -13, gold);
  },
  coatDetail({ body, m }) {
    const q = body.part('skirt', 7).turn(0, 3, m.wind * 5);
    q.shape(steel[0], pearl[3], -8, 1, 1, 4, 4, 16, 1, 30, -10, 32, -15, 28, -8, 19);
    q.fill(pearl[4], -6, 5, -1, 6, 0, 22, -6, 26, -10, 26, -6, 17);
    q.line(pine[2], -2, 9, -4, 20, -10, 29);
    for (let j = 0; j < 3; j++) shard(q, j % 2 ? leaf : jade, -4 - j * 2, 17 + j * 4, j % 2 ? 5 : -4, -5, 2);
    q.line(gold[3], 7, 4, 12, 17, 15, 26);
    knot(q, 0, 1, red);
    stud(q, 1, 1, jade, 3);
    q.line(red[3], 0, 4, 6, 11, 5, 17);
    gem(q, 5, 17, red);
  },
  props({ m, right, left, rx }) {
    const w = m.view === 2 ? 8 : 11;
    const x = Math.max(w + 18 - rx, 6 + m.attack(-2, -3, 5, 10, 12, 4, 0, 0));
    const y = -16 + m.wind;
    const rod = right.part('wood', 7);
    tube(rod, gold, -3, 5, x, y + 12, 2);
    const silk = rod.attach('ribbon', -3, 5).turn(-3, 5, 4 + m.wind * 13);
    silk.shape(red[0], red[2], -4, 5, -1, 5, 2, 11, 8, 16, 3, 16, 1, 19, -3, 12);
    silk.line(gold[3], 0, 15, 3, 14, 5, 14);
    stud(rod, -3, 5, gold);
    const wheel = right.part('mail', 9, 0.13, 0.04).offset(x, y);
    wheel.release(0, 0);
    hoop(wheel, 0, 0, w, 13, gold, 3);
    hoop(wheel, 0, 0, w - 3, 10, jade, 2);
    const spin = m.phase * (m.casting ? 1 : 0.25);
    for (const [j, c] of [mint, red, sky, wheat].entries()) {
      const a = j * 1.5708 + spin;
      const jewel = wheel.attach('sphere', w * Math.cos(a), 12 * Math.sin(a), 1)
        .offset(w * Math.cos(a), 12 * Math.sin(a)).turn(0, 0, a * 57.3);
      jewel.shape(c[0], c[2], -2, -4, 2, -4, 4, -2, 4, 3, 1, 6, -2, 6, 0, 3, -3, 1);
      jewel.line(c[4], -2, -2, 0, -3, 2, -2);
      jewel.dot(gold[2], 0, 0);
    }
    if (m.striking || m.casting) scatter(wheel, 0, 0, mint, 18, 6, m.phase);
    prayerLight(left, 0, -1, leaf);
  },
  above({ left, m }) {
    if (m.rear || m.hurt || m.striking || m.close) return;
    left.stamp(-3, -4, porcelain, ['....00..', '..004400', '.0445430', '0354410.', '045310..', '.1330...']);
  },
});

export const zashiki = person({
  hair: raven, portrait: 'zashiki', cut: 'long', fringe: 'round', tie: red, build: 'short',
  coat: red, skirt: dusk, accent: jade, sleeve: 'kimono', robe: 'coat', step: 'tabi',
  hands: [[-14, -2], [17, 0]], stance: 'high',
  crown({ head, m }) {
    tendril(head, raven, -1, 'ringlet');
    const n = head.part('headdress', 10);
    const bow = n.offset(-6, -14).turn(0, 0, m.wind * 7);
    bow.shape(red[0], red[2], 0, -3, -8, -7, -12, -6, -11, 3, -2, 1, 7, 4, 10, -1, 8, -8);
    bow.line(gold[3], -10, -4, -2, -2, 6, -6);
    bow.line(red[4], -8, -1, -3, 0, 6, -3);
    stud(bow, 0, -1, gold, 3);
    for (const d of [-1, 1]) flower(n, d * 12, -6, red);
  },
  coatDetail({ body, m }) {
    const n = body.part('ribbon', 7);
    n.line(pearl[4], -8, -14, 1, -9, 7, -14);
    knot(n, 0, 1, jade);
    stud(n, 0, 1, gold);
    for (const d of [-1, 1]) flower(n, d * 9, 11, sakura);
    if (m.casting) scatter(n, 0, -5, gold, 27, 7, m.phase);
  },
  props({ right, m, rightZ }) {
    const q = shaft(right, rightZ, 14 + 8 * m.gait + m.attack(-22, -44, 22, 79, 110, 82, 42, 8), 14, 9, red);
    const roll = q.attach('bore', 0, -15, 1);
    tube(roll, red, -11, -15, 10, -15, 7);
    for (const d of [-1, 1]) {
      roll.oval(gold[1], d * 10, -15, 4, 9);
      roll.oval(gold[3], d * 10, -16, 3, 7);
      roll.oval(red[1], d * 10, -15, 1, 5);
    }
    flower(roll, 0, -15, pearl);
    const tie = roll.attach('ribbon', 10, -10, 1).pin(10, -10);
    tie.line(gold[3], 10, -9, 12, 0);
    stud(tie, 12, 1, gold);
    if (m.casting || m.striking) {
      for (let i = 0; i < 3; i++) stud(roll, 12 + 3 * i, -16 + i * 8, gold, 3);
      roll.release(1, -18);
      spark(roll, 1, -18, gold[4], 4);
    }
  },
});

export const kappa = person({
  hair: sky, portrait: 'kappa', cut: 'twin', fringe: 'wisps', tie: jade, build: 'short',
  coat: pearl, skirt: sky, sleeve: 'short', robe: 'frock', accent: red, trim: pearl, step: 'boots',
  hands: [[-17, 0], [17, -1]], stance: 'high',
  back({ body, m }) {
    const q = body.part('sphere', m.rear ? 8 : -7).offset(m.axial ? 0 : m.rear ? -7 : -16, -3);
    q.oval(pine[0], 0, 0, 12, 17); q.oval(pine[2], 0, 0, 10, 16);
    hoop(q, 0, 0, 10, 16, gold, 2);
    q.shape(pine[0], jade[2], -5, -7, 3, -9, 6, 0, 4, 7, -2, 9, -6, 4);
    q.line(jade[4], -4, 0, -3, -6, 2, -7);
    q.line(gold[1], -5, -7, -9, -9);
    q.line(gold[1], -6, 4, -9, 8);
    if (m.rear) {
      q.line(gold[2], 3, -9, 7, -12);
      q.line(gold[2], 6, 0, 10, 1);
      q.line(gold[2], 4, 7, 7, 11);
      q.line(leaf[3], -4, 7, -1, 10, 4, 8);
      stud(q, 0, 0, gold);
    }
  },
  crown({ head }) {
    const cap = head.part('headdress', 10).offset(0, -13);
    cap.oval(pine[0], 0, 0, 15, 6);
    cap.oval(leaf[2], 0, -1, 15, 5);
    for (let i = -2; i <= 2; i++) cap.line(leaf[4], 0, -3, i * 5, 3 - Math.abs(i));
    cap.oval(jade[0], 0, -3, 12, 4); cap.oval(ice[2], 0, -4, 11, 3);
    cap.line(ice[4], -9, -5, -4, -6, 3, -6);
    cap.dot(frost, -5, -4, 4, -3);
  },
  props({ right, left, rightZ, m }) {
    const reed = shaft(right, rightZ, 18 + m.gait * 9 + m.attack(-12, -42, 25, 70, 97, 67, 21, 1), 24, 23, pine, leaf);
    for (const y of [-13, 13]) tube(reed, leaf, -2, y, 2, y, 1.3);
    leaflet(reed, 1, -20, 41);
    leaflet(reed, 1, -20, -35, jade);
    stud(reed, 2, -19, ice, 3);
    const jug = left.part('bore', 9).turn(0, 0, m.wind * 10);
    jug.line(red[0], 0, -4, -6, 3, 0, 6, 5, 2, 0, -3);
    for (const [y, r] of [[13, 8], [5, 5]]) {
      jug.oval(pine[0], 0, y, r);
      jug.oval(jade[2], 0, y - 1, r - 1);
      jug.oval(mint[3], -2, y - 3, 2);
    }
    tube(jug, red, -5, 8, 5, 8, 1.5);
    gem(jug, 0, 8, gold);
    prayerLight(reed, 0, -23, ice);
  },
});

export const tengu = person({
  hair: pearl, portrait: 'tengu', tone: porcelain, cut: 'long', fringe: 'side', tie: red, build: 'floating',
  coat: pearl, skirt: dusk, sleeve: 'kimono', accent: red, robe: 'hakama', step: 'hakama',
  hands: [[-19, -3], [18, -1]], stance: 'high',
  wings({ body }) { featherWings(body, soot, raven, steel, 46, -8); },
  coatDetail({ body }) {
    const p = body.part('ribbon', 7);
    tube(p, red, -7, -14, 8, 2, 2.3);
    for (let j = 0; j < 4; j++) stud(p, -6 + j * 5, -13 + j * 5, j % 2 ? gold : red, 3);
    p.line(gold[3], -8, 3, -17, 22, -12, 25);
  },
  crown({ head }) {
    const q = head.part('headdress', 11);
    q.shape(red[0], red[2], -7, -15, -4, -21, 4, -22, 7, -17, 1, -13);
    q.line(gold[3], -4, -19, 0, -17, 5, -19);
    tendril(head, pearl, 1, 'ringlet');
    const mask = q.offset(-17, -7).turn(0, 0, -18);
    mask.shape(dusk[0], red[2], -8, -5, -3, -8, 4, -6, 5, 4, 1, 10, -6, 6, -7, 2);
    mask.line(red[4], -6, -5, -3, -7, 2, -5);
    mask.line(soot[0], -4, -1, 0, -2, 2, -4);
    mask.line(gold[3], 0, 0, 2, -2);
    shard(mask, red, -4, 0, -10, -2, 3);
    mask.line(soot[0], -4, 4, 1, 5);
  },
  props({ m, right, rightZ }) {
    const axis = shaft(right, rightZ, 28 + 8 * m.gait + m.attack(-18, -49, 11, 63, 106, 64, 29, 5), 12, 7, red);
    for (let j = -3; j <= 3; j++) {
      const q = axis.attach('blade', 0, -7, j * 0.22).turn(0, -7, j * 15);
      shard(q, red, 0, -7, 0, -23 + Math.abs(j) * 3, 4);
      q.line(gold[3], 0, -9, 0, -23 + Math.abs(j) * 3);
    }
    stud(axis, 0, -8, gold, 3);
    if (m.striking && m.swing > 0.54) trail(right, [-6, -28], [39, -18], [18, 26], 4, steel);
  },
});
