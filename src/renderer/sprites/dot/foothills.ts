import { cloak, person, scarf, trimMail } from './figure';
import { crescentHorns, horns, shaft, shield } from './equipment';
import { tendril } from './heads';
import { peach, porcelain } from './expressions';
import {
  bark, blue, chain, copper, dusk, flame, frost, gem, gold, hoop, ice, jade, knot, mint, navy,
  nib, palette, pearl, pine, prayerLight, raven, red, scatter, shard, soot, spark, steel, stud, trail, tube,
  wheat, wisp, type Loom
} from './ink';

const blonde = palette('843f46 ba6130 e69537 ffc95b ffe697 fff7d1');
const snow = palette('4a396a 6b63a1 a49fd6 ccd1f6 f4f1ff ffffff');

export const yuugi = person({
  hair: blonde, portrait: 'yuugi', tone: peach, cut: 'waves', fringe: 'split', build: 'tall',
  coat: pearl, skirt: navy, sleeve: 'puff', accent: red, trim: pearl, robe: 'train', stance: 'bash', hands: [[-19, -2], [18, -2]],
  movement(m, [l, r]) { return [[-19, l[1] * 0.65], [r[0] + m.attack(-2, -8, 5, 12, 11, 3, 0, 0), r[1] + m.attack(4, 2, -7, -11, -7, -6, -4, 0)]]; },
  coatDetail(u) {
    scarf(u, red);
    const p = u.body.part('skirt', 6.5);
    for (let j = 0; j < 3; j++) {
      const y = 10 + j * 9, x = 10 + j * 3;
      p.fill(navy[2], -x, y - 4, -x / 2, y - 6, 0, y - 4, x / 2, y - 7, x, y - 4, x + 1, y, -2, y + 3, -x - 2, y);
      p.line(blue[4], -x, y, -x / 2, y - 1, 0, y + 2, x / 2, y - 2, x, y);
      p.line(pearl[3], -x, y + 1, -x / 2, y, 0, y + 3, x / 2, y - 1, x, y + 1);
    }
  },
  crown({ head, m }) {
    tendril(head, blonde, -1, 'wave');
    tendril(head, blonde, 1, 'flip');
    // 红角从发缝向前挑，星饰收回角根，给眼眉和斜刘海留出空隙。
    const x = m.axial ? 0 : m.view === 2 ? 8 : 3;
    const tilt = m.axial ? 0 : m.view === 2 ? 26 : 12;
    const top = head.part('headdress', m.rear ? 7 : 11, 0, -0.08, [x, -12]).offset(x, -12).turn(0, 0, tilt);
    top.line(blonde[4], -9, 5, -6, 3, -4, 2);
    top.shape(red[0], red[1], -4, 2, -4, -3, -2, -11, 1, -19, 2, -9, 4, -3, 4, 2, 0, 3);
    top.fill(red[2], -3, -1, -3, -5, 1, -16, 1, -5, 2, 0);
    top.line(red[4], -2, -2, -2, -6, 0, -12);
    top.line(frost, 1, -18, 1, -15);
    top.line(gold[2], -5, 1, 0, 3, 5, 1);
    top.line(gold[4], -4, 0, 0, 2, 4, 0);
    if (!m.rear) {
      top.stamp(-3, -2, [red[0], red[2], gold[3], gold[4]],
        ['...3...', '..313..', '2311122', '.21112.', '..212..', '.2...2.']);
    }
  },
  props({ left, right, m }) {
    for (const d of [-1, 1]) {
      const q = (d < 0 ? left : right).part('ribbon', 8).offset(-2 * d, 0);
      chain(q, 0, 2, -d * 5 - m.wind * 5, 20 - m.swing * 3, 3);
      stud(q, -d * 5 - m.wind * 5, 20 - m.swing * 3, soot, 4);
      hoop(q, 0, 0, 6, 5, steel, 3);
    }
    right.release(4, -1);
    const bowl = left.part('bore', 10).offset(-1, -8);
    bowl.shape(dusk[0], red[2], -13, -4, -10, 1, -5, 4, -1, 5, -4, 8, 5, 8, 2, 5, 8, 3, 12, -4);
    bowl.line(gold[3], -10, -1, -5, 2, 0, 3, 6, 2, 10, -1);
    bowl.oval(red[0], 0, -4, 13, 4); bowl.oval(gold[3], 0, -5, 12, 3);
    bowl.oval(red[1], 0, -5, 10, 2); bowl.bar(pearl[4], -6, -6, 8);
    if (m.striking || m.close || m.casting) {
      scatter(right, 0, 0, flame, 14, 6, m.phase);
      if (m.swing > 0.44) {
        wisp(right.turn(0, 0, 78), flame, -1, -2, 1);
        spark(right, 5, -1, gold[4], 7);
      }
    }
  },
});

export const chainFighter = person({
  hair: raven, portrait: 'chainFighter', cut: 'pony', fringe: 'side', tie: red,
  coat: dusk, skirt: soot, accent: red, sleeve: 'vambrace', robe: 'armor', gloves: soot,
  stance: 'thrust', hands: [[-16, 3], [16, -3]],
  back(u) { cloak(u, soot, dusk, 19, true); },
  coatDetail(u) {
    trimMail(u, red, gold);
    const n = u.body.part('ribbon', 7);
    chain(n, -9, 2, 4, 3, 8, copper);
    hoop(n, -9, 2, 4, 4, steel, 2);
  },
  crown({ head, m }) {
    tendril(head, raven, -1, 'wave');
    const cap = head.part('headdress', 10);
    cap.shape(soot[0], dusk[2], -16, -8, -15, -14, -8, -19, 4, -20, 12, -16, 16, -10, 18, -8, 2, -9, -17, -6);
    cap.fill(red[2], -12, -12, -9, -17, 4, -18, 9, -16, 7, -13, -5, -14);
    cap.line(gold[3], -14, -9, -3, -11, 10, -11, 15, -9);
    cap.line(soot[0], -10, -18, -6, -14, -4, -11);
    const n = nib(cap, m.axial ? 0 : 2, 0, m.rear);
    n.b(copper[0], gold[2], -14, -26, -10, -20, -6, -18, 0, -17, 6, -18, 10, -20, 14, -26, 13, -20, 8, -15, 2, -12, -2, -12, -8, -15, -13, -20);
    n.l(gold[4], -13, -24, -10, -19, -6, -17, 0, -16, 6, -17, 10, -19, 13, -24);
    n.l(gold[3], -7, -16, -1, -14, 4, -15);
    n.d(frost, -9, -18, -7, -17, 4, -17);
    for (const d of [-1, 1]) {
      const a = nib(cap, 12 * d, -7, d < 0);
      for (let j = 0; j < 3; j++) {
        const y = j * 4;
        a.b(dusk[0], red[1], 0, y, 6, y - 1, 8, y + 3, 1, y + 4);
        a.l(red[3], 1, y + 1, 5, y);
        a.d(gold[4], 2, y + 2, 6, y + 2);
      }
    }
  },
  props({ body, right, rightZ, lx, ly, rx, ry, m }) {
    const t = body.part('ribbon', 8.2);
    const slack = 16 - m.attack(1, -2, 7, 14, 14, 8, 3, 1);
    chain(t, lx, ly, rx, ry, slack);
    const reach = m.attack(-3, -7, 5, 14, 14, 6, 2, 0);
    // 远射出手后由战场弹道接管钩尖和前端链环。近身招式仍将整把钩留在手里。
    right.release(1, 0);
    if (m.striking && m.frame >= 2 && m.frame <= 5) return;
    chain(t, rx, ry, rx + reach + 1, ry - 6, 3);
    const q = right.part('blade', rightZ + 3).offset(reach, -6).turn(0, 0, 24 + m.gait * 11 +
      m.attack(-30, -62, 17, 54, 58, 23, 10, 0) + m.melee(-10, -38, 10, 52, 107, 49, 17, 0));
    q.shape(steel[0], steel[2], -4, 1, -5, -11, 0, -20, 7, -22, 15, -18, 17, -10, 12, -4, 12, -12, 7, -15, 3, -11, 3, 1);
    q.fill(steel[3], -4, 0, -4, -10, 1, -18, 8, -20, 14, -16, 8, -17, 2, -14, -2, -9);
    q.line(frost, -2, -9, 3, -15, 8, -16, 13, -13, 13, -7);
    tube(q, copper, -4, -4, 3, -4, 2);
    hoop(q, 0, 0, 4, 4, gold, 2);
    if (m.close && m.swing > 0.7) trail(right, [0, -28], [31, -6], [13, 16], 3, steel);
  },
});

function axe(grip: Loom, z: number, angle: number) {
  const q = shaft(grip, z, angle, 19, 12, bark, steel);
  const blade = q.attach('blade', 0, -16, 0.6, 0.09);
  blade.shape(steel[0], steel[2], -9, -20, -3, -22, 6, -20, 14, -27, 17, -22, 18, -13, 14, -5, 9, -10, 3, -12, -3, -12, -6, -15, -11, -14);
  blade.fill(steel[1], -2, -20, 8, -19, 13, -23, 13, -16, 10, -12, 3, -15, -4, -14);
  blade.fill(steel[3], 14, -23, 16, -20, 17, -13, 14, -7, 11, -11, 14, -15);
  blade.line(frost, 15, -23, 17, -18, 16, -12, 14, -8);
  blade.line(gold[2], 4, -18, 10, -19, 9, -14, 5, -15);
  stud(blade, 0, -17, copper, 4);
  stud(blade, 0, -17, gold);
}

export const berserker = person({
  hair: flame, portrait: 'berserker', cut: 'mane', fringe: 'wisps', build: 'runner',
  coat: soot, skirt: soot, accent: copper, sleeves: raven, sleeve: 'short', robe: 'armor', gloves: bark,
  stance: 'high', hands: [[-18, 2], [18, 2]],
  coatDetail(u) {
    trimMail(u, copper, steel);
    const collar = u.body.part('mane', 7);
    for (const d of [-1, 1]) {
      const a = nib(collar, 0, 0, d < 0);
      a.b(pearl[0], pearl[2], 0, -8, 5, -14, 13, -16, 18, -11, 13, -11, 16, -5, 10, -7, 8, -4, 4, -7, 0, -5);
      a.f(pearl[3], 1, -9, 7, -14, 12, -15, 15, -12, 10, -12, 12, -9, 6, -10, 6, -7);
      a.l(pearl[4], 5, -12, 10, -14, 12, -14);
    }
    stud(collar, 0, -7, gold, 3);
  },
  crown({ head, m }) {
    tendril(head, flame, -1, 'ringlet');
    crescentHorns(head, red, 'oni');
    const p = head.part('headdress', 11.1);
    p.line(gold[1], -14, -7, 1, -10, 13, -8);
    p.line(gold[4], -14, -8, 1, -11, 13, -9);
    if (!m.rear) stud(p, m.axial ? 0 : 2, -9, gold, 3);
  },
  props({ right, rightZ, left, leftZ, m }) {
    axe(right, rightZ, 14 + 6 * m.gait + m.attack(-34, -55, 0, 66, 107, 83, 30, 5) + m.follow(20, 47, 36, 19, 2, -18, -8, 0));
    axe(left, leftZ, -152 - 8 * m.gait + m.attack(0, 15, 16, 0, -23, -37, -24, 0) + m.follow(-22, -47, -73, -110, -133, -96, -47, 0));
    if (m.striking && m.swing > 0.4) trail(right, [-7, -30], [35, -16], [22, 12], 4, steel);
    if (m.following && m.frame >= 1 && m.frame <= 4) trail(left, [-13, 17], [29, 2], [21, -23], 4, flame);
  },
});

export const javelineer = person({
  hair: blonde, portrait: 'javelineer', cut: 'bob', fringe: 'side', tie: jade,
  coat: pearl, skirt: jade, accent: gold, trim: copper, sleeve: 'short', robe: 'armor',
  hands: [[-14, 3], [16, -9]], stance: 'toss', gloves: bark,
  back(u) {
    cloak(u, pine, mint, 18);
    const back = u.body.part('wood', u.m.rear ? 7.6 : -4).turn(0, 0, -28 + u.m.gait * 5);
    tube(back, red, -9, -19, -8, 11, 5);
    tube(back, gold, -14, -20, -3, -20, 1.5);
    for (const d of [-1, 1]) {
      const x = -9 + d * 3;
      tube(back, bark, x, -20, x, -33, 1);
      shard(back, steel, x, -31, 0, -11, 3);
    }
  },
  crown({ head }) {
    tendril(head, blonde, -1, 'flip');
    tendril(head, blonde, 1, 'flip');
    const p = head.part('headdress', 10).turn(0, -9, -8);
    p.shape(pine[0], jade[2], -17, -10, -10, -17, 2, -20, 12, -17, 14, -11, 18, -9, 8, -8, -1, -10, -8, -7);
    p.fill(mint[2], -12, -12, -6, -16, 3, -19, 11, -16, 6, -14, 6, -12);
    p.line(gold[3], -12, -9, -4, -12, 10, -11, 16, -9);
    shard(p, pearl, -8, -10, -15, -8, 3);
    shard(p, pearl, -8, -10, -7, -14, 3);
    shard(p, red, 6, -11, 8, -11, 3);
    stud(p, -8, -10, gold, 3);
  },
  props({ right, m, rightZ }) {
    right.release(4, -1);
    if (m.striking && m.frame >= 2 && m.frame <= 5) {
      trail(right, [-8, 0], [7, -2], [27, -5], 2, ice); return;
    }
    const handle = shaft(right, rightZ, 33 + m.gait * 6 + m.attack(-25, -57, 26, 50, 55, 30, 20, 6) + m.melee(-12, -18, 12, 49, 64, 33, 10, 1), 22, 30, bark);
    shard(handle, steel, 0, -18, 0, -16, 4);
    handle.shape(red[0], red[2], -2, -18, -7, -15, -12, -8, -7, -10, -7, -6, -2, -12);
    stud(handle, 0, -18, gold);
  },
  above(u) { shield(u, navy, gold, false, true); },
});

export const vanguard = person({
  hair: snow, portrait: 'vanguard', tone: porcelain, cut: 'waves', tie: red, fringe: 'side', build: 'runner',
  coat: raven, skirt: dusk, accent: red, sleeve: 'vambrace', sleeves: soot, robe: 'armor', gloves: soot,
  hands: [[-14, 0], [18, 3]], stance: 'low',
  back(u) { cloak(u, dusk, red, 24, true); },
  crown({ head, m }) {
    tendril(head, snow, -1, 'wave');
    tendril(head, snow, 1, 'flip');
    const p = head.part('headdress', 10.2);
    p.shape(gold[0], gold[2], -13, -9, -6, -12, 3, -13, 9, -12, 13, -9, 11, -7, 5, -9, -5, -9, -12, -6);
    p.line(gold[4], -12, -9, -5, -11, 3, -12, 8, -11, 12, -9);
    p.line(gold[3], -10, -8, -3, -10, 5, -10);
    p.dot(frost, -3, -11, 4, -12);
    crescentHorns(head, red, 'oni');
    if (!m.rear) {
      stud(p, -12, 3, gold);
      p.line(red[2], -12, 5, -13, 9, -16, 11);
      p.dot(red[4], -13, 8, -15, 10);
    }
  },
  coatDetail(u) {
    trimMail(u, red, gold);
    if (!u.m.rear) {
      u.body.part('mail', 7.4).stamp(-4, -13, gold,
        ['....3....', '...343...', '333343333', '.2233322.', '..33333..', '..32.23..', '.2.....2.']);
    }
    for (const d of [-1, 1]) {
      const a = nib(u.body.part('mail', 8), 14 * d, -10, d < 0);
      a.b(dusk[0], red[2], -3, -1, 1, -6, 8, -6, 10, 1, 7, 7, 0, 4);
      a.l(gold[3], -2, -2, 2, -4, 7, -4, 9, -1);
      a.f(soot[0], 0, -1, 6, 0, 3, 2);
      a.l(pearl[4], 3, 3, 5, 5, 7, 2);
    }
  },
  props({ right, rightZ, m }) {
    const q = shaft(right, rightZ, 28 + 9 * m.gait + m.attack(-26, -46, 19, 69, 90, 55, 18, 4), 24, 33, bark);
    const blade = q.attach('blade', 0, -21, 0, 0, -0.08);
    blade.shape(steel[0], steel[2], -2, -21, -4, -33, -1, -41, 8, -48, 5, -40, 5, -30, 2, -22);
    blade.fill(steel[3], -1, -24, -1, -37, 6, -46, 3, -39, 3, -30);
    blade.line(frost, -2, -26, -3, -33, 0, -40, 6, -46);
    blade.line(gold[3], 0, -23, 1, -32, 4, -40);
    blade.shape(red[0], red[2], -1, -20, -6, -17, -9, -11, -17, -7, -10, -8, -9, -5, -5, -8);
    blade.line(red[4], -2, -18, -9, -10, -14, -8);
    stud(blade, 0, -21, gold, 3);
    if (m.striking && m.swing > 0.5) trail(right, [-7, -40], [39, -20], [32, 19], 3, gold);
  },
});

export const redPriest = person({
  hair: soot, portrait: 'redPriest', cut: 'long', fringe: 'round', tie: dusk, build: 'tall',
  coat: pearl, skirt: dusk, accent: red, sleeve: 'kimono', robe: 'hakama', stance: 'spell', hands: [[-19, -2], [19, -1]],
  under({ body, m }) {
    for (const d of [-1, 1]) {
      const p = body.part('trail', -6).turn(0, -8, m.wind * 6 * d);
      const a = nib(p, 0, 0, d < 0);
      a.b(red[0], red[2], 3, -9, 22, -17, 30, -14, 35, -8, 34, 0, 27, 6, 27, 15, 37, 22, 29, 22, 21, 15, 21, 6, 30, -6, 24, -13, 14, -10, 5, 0);
      a.l(gold[3], 14, -12, 23, -15, 29, -12, 33, -6, 24, 7, 24, 15, 33, 21);
    }
  },
  crown({ head, m }) {
    tendril(head, soot, -1, 'wave');
    tendril(head, soot, 1, 'ringlet');
    crescentHorns(head, pearl, 'oni');
    const p = head.part('headdress', 11.1);
    p.line(gold[3], -11, -9, 1, -12, 11, -9);
    if (!m.rear) gem(p, 1, -11, red);
  },
  coatDetail({ body, m }) {
    const q = body.part('ribbon', 8).turn(0, 3, m.wind * 6);
    q.shape(gold[1], pearl[3], -5, 2, 4, 2, 3, 23, -2, 30, -5, 25);
    q.line(frost, -3, 4, -3, 22, 0, 25);
    q.line(gold[2], 3, 4, 2, 21, -3, 27);
    stud(q, 0, 11, red);
    knot(q, 0, 2, red);
    hoop(q, 0, -9, 4, 4, gold, 2, 95, 346);
    gem(q, 0, -9, red);
  },
  props({ left, right, rightZ, m }) {
    const staff = shaft(right, rightZ, 12 + m.gait * 6 + m.attack(-16, -32, 26, 68, 82, 47, 25, 1), 22, 32, dusk);
    hoop(staff, 0, -29, 10, 11, gold, 3, 5, 329);
    hoop(staff, 0, -30, 6, 7, copper, 2, 45, 265);
    shard(staff, red, 0, -21, 0, -16, 4);
    for (const d of [-1, 1]) hoop(staff, d * 8, -24, 3, 5, gold, 2);
    for (let i = 0; i < 3; i++) {
      const t = m.phase + i * 2.094;
      stud(left, Math.cos(t) * 8, Math.sin(t) * 6 - 9, red, 4);
    }
    prayerLight(left, 1, -8, red);
    if (m.casting) {
      staff.release(0, -28);
      scatter(staff, 0, -28, red, 15, 5, m.phase);
    }
  },
});

function drum(p: Loom) {
  const q = p.part('wood', 9).offset(3, 8).turn(0, 0, -9 + p.motion.wind * 3);
  q.oval(dusk[0], -9, -3, 14, 14);
  q.oval(red[2], -8, -3, 12, 13);
  q.shape(dusk[0], red[2], -12, -16, 6, -14, 4, 14, -12, 10, -19, 4, -19, -8);
  for (let j = -2; j < 2; j++) {
    const y = j * 6;
    q.line(wheat[2], -18, y - 1, -10, y + 3, -17, y + 5);
    q.line(wheat[4], -17, y, -10, y + 4);
  }
  q.oval(bark[0], 3, 0, 15);
  q.oval(gold[2], 3, 0, 14);
  q.oval(bark[1], 3, 0, 13);
  q.oval(wheat[4], 3, 0, 12);
  for (let i = 0; i < 12; i++) q.turn(3, 0, i * 30).dot(frost, 3, -13);
  for (let j = 0; j < 3; j++) {
    const tomoe = q.turn(3, 0, j * 120).offset(3, 0);
    tomoe.oval(dusk[0], -1, -6, 3);
    tomoe.fill(dusk[0], 0, -3, 2, -7, 6, -6, 8, -2, 7, 0, 5, -3);
    tomoe.dot(red[1], -2, -6);
  }
}

export const drummer = person({
  hair: copper, portrait: 'drummer', cut: 'bob', fringe: 'split', tie: dusk, build: 'short',
  coat: dusk, skirt: navy, accent: gold, trim: pearl, sleeves: red, sleeve: 'short', robe: 'boot', step: 'tabi',
  stance: 'high', hands: [[-19, 1], [22, -3]],
  crown({ head, m }) {
    tendril(head, copper, -1, 'flip');
    horns(head, wheat, 1);
    const band = head.part('headdress', 11);
    band.line(dusk[0], -13, -10, -3, -12, 11, -9);
    band.line(pearl[4], -13, -9, -3, -11, 11, -8);
    band.line(pearl[3], -12, -8, -3, -10, 11, -7);
    for (const x of [-9, -3, 3, 9]) {
      const y = -11 + Math.round(Math.abs(x) * 0.2);
      band.line(red[1], x - 2, y - 1, x, y + 1);
      band.line(red[3], x - 1, y - 1, x + 1, y + 1);
    }
    const knotP = band.turn(-13, -8, m.wind * 9);
    shard(knotP, pearl, -13, -8, -12, -2, 3);
    shard(knotP, pearl, -12, -8, -10, 6, 2);
    stud(band, -12, -8, red, 3);
  },
  props({ body, left, right, m }) {
    if (!m.rear) drum(body);
    for (const d of [-1, 1]) {
      const a = d === 1 ? right : left;
      const angle = d * (27 + m.gait * 30) - (d < 0 ? -1 : 1) * (d === 1 ?
        m.attack(0, 27, 73, 123, 110, 82, 46, 7) : m.attack(23, 4, -7, 16, 80, 126, 71, 0));
      const q = shaft(a, 10, angle, 17, 5, wheat, bark);
      stud(q, 0, -16, pearl, 3);
    }
    if (m.striking && (m.frame === 3 || m.frame === 5)) {
      const ring = body.part('flame', 12);
      hoop(ring, 5, 8, 20, 20, gold, 2, 8, 116);
      hoop(ring, 5, 8, 20, 20, gold, 2, 198, 337);
      spark(ring, 10, 1, gold[4], 5);
    }
  },
});
