import { cloak, person, scarf, type Person } from './figure';
import { folio, shaft, sword } from './equipment';
import { tendril } from './heads';
import { porcelain } from './expressions';
import {
  bark, copper, dusk, flame, flower, frost, gem, gold, hoop, iris, knot, light, lilac,
  nib, palette, pearl, plum, rad, raven, red, scatter, shard, silk, skin, sky, soot, spark, steel, stud,
  trail, tube, violet, wheat, type Loom, type Ramp
} from './ink';

// 大帽的软锥横折，学徒的帽尖向上挑。沿帽檐区分前后两道弧线。
function hat({ head, m }: Person, c: Ramp, apprentice: boolean) {
  const a = head.turn(0, -8, apprentice ? -10 + m.wind * 4 : 5 - m.gait * 6);
  const rim = a.part('headdress', 9, -0.04, 0.24, [0, -9]);
  const w = apprentice ? 21 : 28;
  rim.shape(c[0], c[1], -w, -6, -w + 3, -9, -9, -15, 12, -14, w, -10, w - 3, -7, 10, -6, 2, -7, -10, -5, -w + 2, -4);
  rim.fill(c[3], -w + 1, -7, -w + 4, -9, -11, -13, 12, -13, w - 2, -10, 10, -9, -3, -10, -16, -7);
  rim.line(c[4], -w + 3, -8, -13, -11, -8, -11);
  rim.line(apprentice ? gold[3] : pearl[2], -w + 2, -6, -17, -6, -8, -8, 3, -9, 14, -8, w - 2, -10);
  const cone = a.part('headdress', 6, 0, -0.06);
  if (apprentice) {
    cone.shape(c[0], c[2], -13, -11, -9, -20, 1, -30, 11, -30, 16, -25, 8, -25, 6, -21, 12, -12, 2, -10);
    cone.fill(c[3], -10, -14, -7, -21, 2, -28, 8, -29, 2, -25, -4, -16);
    cone.line(c[4], -7, -21, 1, -28, 6, -29);
    const end = cone.attach('ribbon', 15, -25).turn(15, -25, m.wind * 16);
    end.line(gold[1], 15, -25, 15, -19);
    gem(end, 15, -18, gold);
    gem(cone, -1, -19, gold);
  } else {
    cone.shape(c[0], c[1], -18, -12, -15, -20, -8, -25, -17, -23, -23, -18, -21, -26, -13, -31, 1, -31, 7, -26, 9, -21, 15, -12, 3, -10);
    cone.fill(c[2], -15, -15, -11, -22, -3, -26, -12, -28, -18, -26, -12, -30, 0, -30, 6, -25, 10, -17, -2, -13);
    cone.fill(c[3], -13, -16, -10, -22, -4, -23, -7, -21, -8, -16);
    cone.line(c[4], -18, -26, -12, -29, -6, -29);
    cone.line(c[0], -4, -24, 2, -25, 7, -23);
  }
  const ribbon = cone.part('ribbon', 10, -0.03, 0, [0, -12]);
  const k = apprentice ? gold : pearl;
  ribbon.shape(k[0], k[3], -14, -13, -11, -17, -2, -15, 10, -17, 14, -13, 0, -11, -11, -11);
  ribbon.line(k[4], -11, -15, -2, -14, 8, -15);
  const p = ribbon.offset(m.rear ? 13 : -13, -13);
  p.shape(k[0], k[3], -2, 0, -11, -6, -11, -1, -8, 5, -2, 2, 3, 6, 7, 2, 7, -7, 1, -4);
  p.fill(k[2], -9, -3, -2, 0, -8, 3, -7, 0);
  p.line(k[4], -10, -3, -8, -2, -6, -2);
  p.line(k[4], 2, -2, 6, -5, 5, 0);
  stud(p, 0, 0, apprentice ? red : silk, 3);
}

function broom(p: Loom, z: number, angle: number, twig: number) {
  const stick = shaft(p, z, angle, 27, twig, bark, gold);
  const tail = stick.attach('plume', 0, twig, 0, 0, -0.1).offset(0, twig);
  const sway = p.motion.wind * 3;
  tail.shape(wheat[0], wheat[2], -3, -2, -7, 4, -11, 15 + sway, -6, 13, -7, 18, -1, 15, 3, 19, 5, 15, 10, 17, 7, 6, 3, -2);
  for (let i = -3; i <= 3; i++) {
    tail.line(wheat[i < 1 ? 3 : 1], i, -1, i * 1.7, 7, i * 2.7, 14 + sway / 2);
    if (i <= 0) tail.line(wheat[4], i - 1, 3, i * 2 - 1, 9);
  }
  tube(tail, red, -4, 1, 4, 1, 2);
  stud(tail, 0, 1);
  return stick;
}

export const marisa = person({
  hair: wheat, portrait: 'marisa', cut: 'waves', fringe: 'split', tie: pearl,
  coat: soot, skirt: soot, accent: pearl, trim: gold, sleeves: pearl, sleeve: 'puff', robe: 'apron',
  hands: [[-14, 7], [20, -3]], stance: 'spell', drifting: true,
  movement(m, [l, r]) {
    const angle = 8 * m.travel;
    return [[l[0], l[1] + angle], [r[0], r[1] + m.attack(1, 3, 1, 3, 3, 3, 2, 0)]];
  },
  under({ body, m, lx, ly }) {
    const stick = body.offset(lx, ly);
    broom(stick, -4, 54 + m.gait * 4 + 30 * m.travel + m.melee(-42, -13, 32, 71, 98, 50, 20, 0), 20);
    if (m.moving) scatter(body.part('flame', -7), -36, 18, gold, 11, 4);
  },
  crown(u) {
    hat(u, soot, false);
    if (u.m.rear) return;
    const hair = u.head.part('fringe', 9, 0, 0.09, [-11, 6]).turn(-10, 4, 14 * u.m.wind);
    for (let i = 0; i < 5; i++) {
      const x = -10 - i % 2 + i * 0.6, y = 4 + i * 3;
      tube(hair, wheat, x - 1, y, x + 1, y + 3, 3, 2);
      hair.line(wheat[4], x - 1, y, x + 1, y + 1);
    }
    knot(hair, -8, 18, pearl);
  },
  above({ m, right, rightZ }) {
    const q = right.part('bore', rightZ + 3).turn(0, 0, m.cast(-16, 2, 23, 45, 67, 84, 90, 90));
    q.shape(bark[0], bark[2], -9, -4, -4, -9, 4, -9, 9, -4, 9, 4, 4, 9, -4, 9, -9, 4);
    q.line(copper[4], -8, -4, -4, -8, 4, -8, 8, -4);
    hoop(q, 0, 0, 7, 7, soot, 3);
    for (let i = 0; i < 8; i++) q.turn(0, 0, i * 45).line(gold[3], -2, -6, 1, -6);
    q.release(2, 0);
    stud(q, 0, 0, m.casting ? sky : gold, 4);
    const r = m.attack(1, 3, 9, 13, 10, 7, 3, 0) + m.cast(2, 4, 6, 8, 10, 9, 6, 0);
    if (r) {
      const fx = right.part('flame', 14);
      spark(fx, 1, -1, gold[4], r);
      scatter(fx, 0, 0, sky, r + 5, 7);
      if (r >= 9) {
        fx.fill(light(gold[3]), 3, -3, 16, -6, 27, 0, 15, 4, 4, 2);
        fx.line(light(frost), 3, 0, 28, 0);
      }
    }
  },
});

export const broomCaster = person({
  hair: copper, portrait: 'broomCaster', cut: 'mane', fringe: 'round', tie: gold, build: 'short',
  coat: plum, skirt: iris, accent: flame, sleeve: 'long', robe: 'frock', stance: 'spell', hands: [[-12, 1], [16, -2]],
  crown(u) {
    tendril(u.head, copper, -1, 'flip');
    hat(u, iris, true);
  },
  props({ m, right, rightZ, left }) {
    const angle = 29 + 5 * m.gait + m.attack(-17, -34, 10, 43, 58, 31, 13, 0) + m.melee(-32, 0, 42, 84, 110, 73, 28, 6);
    const stick = broom(right, rightZ, angle, 17);
    const star = stick.attach('flame', 0, -27, 1).pin(0, -27);
    star.release(0, -27);
    spark(star, 0, -27, gold[3], 4);
    if (m.striking || m.casting) {
      scatter(star, 0, -27, gold, 10 + m.wind * 3, 4);
      spark(star, 0, -27, frost, 2 + Math.round(6 * Math.max(0, m.swing)));
    }
    if (m.casting) scatter(left, 0, -5, flame, 9, 5);
  },
  coatDetail({ body, m }) {
    const bib = body.part('ribbon', 7);
    if (!m.rear) gem(bib, 2, -7, gold);
    bib.line(gold[1], -6, 3, -9, 7, -7, 11);
    gem(bib, -7, 11, gold);
  },
});

const moonlit = palette('593578 8563ae b39ada dcc7fa f9edff ffffff');
const nightshade = palette('281139 3c1f5c 553087 8045ac c478de f8cbff');

export const shadowImp = person({
  hair: moonlit, portrait: 'imp', tone: porcelain, cut: 'bob', fringe: 'wisps', sleeve: 'short', build: 'short',
  coat: nightshade, skirt: soot, accent: plum, trim: lilac, robe: 'frock', step: 'skip', gloves: nightshade,
  stance: 'run', hands: [[-15, 4], [15, -3]],
  back(u) {
    const { body, m } = u;
    cloak(u, nightshade, plum, 20, true);
    const t = body.part('trail', m.rear ? 7 : -6, -0.09).turn(-4, 0, m.wind * 14 + m.gait * 20);
    t.shape(soot[0], raven[1], -5, 0, -14, 3, -27, 2, -36, -4, -39, -12, -35, -21, -36, -13, -32, -7, -27, -3, -14, -2, -6, -5);
    t.line(iris[3], -35, -9, -30, -4, -23, -2);
    const point = t.attach('ribbon', -35, -19, 0.2);
    point.shape(nightshade[0], plum[2], -35, -16, -40, -18, -44, -17, -40, -22, -42, -26, -36, -24, -33, -20);
    point.line(plum[4], -40, -25, -37, -23, -35, -21);
    stud(t, -35, -17, gold);
  },
  coatDetail(u) {
    scarf(u, plum);
    const collar = u.body.part('ribbon', 9);
    collar.line(gold[3], -6, -12, 1, -6, 7, -12);
    if (!u.m.rear) stud(collar, 1, -6, gold);
    collar.line(plum[3], -16, 8, -8, 12, 0, 11, 7, 13, 15, 10);
  },
  crown({ head, m }) {
    // 耳尖略向外，金扣随近侧猫耳抖动。兜帽在后脑闭合，额头留出银发的弧线。
    const c = nightshade;
    for (const d of [-1, 1]) {
      if (m.view === 2 && d > 0) continue;
      const x = m.view === 2 ? -4 : d * 11;
      const twitch = m.idle && d < 0 && m.frame > 6 && m.frame < 10 ? -11 : 0;
      const ear = head.part('headdress', 8).turn(x, -13, twitch + m.gait * 6 + m.wind * d * 3);
      const e = nib(ear, x, -13, d < 0);
      e.b(c[0], c[1], -7, -1, -4, -7, 5, -15, 6, -6, 4, 1, 1, 5);
      e.l(c[3], -5, -3, -2, -8, 4, -13, 5, -7);
      if (!m.rear) {
        e.f(iris[2], -3, -4, 3, -11, 3, -4, 1, 1);
        e.f(plum[4], -2, -4, 2, -8, 1, -3, 0, -2);
        e.d(moonlit[4], 0, -4, 1, -5);
      }
      if (d === -1) e.t(3, -7, gold, ['.0000', '04320', '01210', '0000.']);
    }
    const hood = head.part('headdress', 10.4);
    if (m.rear) {
      hood.oval(c[0], 0, -4, 17, 15);
      hood.oval(c[1], 0, -5, 16, 13);
      hood.fill(c[2], -14, -9, -7, -16, 0, -18, 10, -14, 0, -14, -8, -8, -10, -2);
      hood.line(c[3], -8, -14, -3, -17, 2, -17);
      hood.line(c[0], 3, -12, 9, 2, 9, 7);
      hood.line(gold[2], -12, 4, -5, 8, 4, 9, 11, 6);
      return;
    }
    hood.shape(c[0], c[1], -14, 10, -19, 4, -18, -7, -13, -14, -5, -19, 3, -20, 11, -16, 16, -10,
      18, 0, 16, 6, 13, 8, 14, 2, 12, -6, 4, -12, -5, -10, -14, -3, -16, 4);
    hood.fill(c[2], -16, -5, -12, -13, -5, -18, 3, -19, 8, -16, 0, -16, -8, -12);
    hood.line(c[3], -16, -7, -13, -12, -7, -16);
    hood.line(gold[1], -16, -2, -7, -10, 4, -14, 12, -10, 16, -4);
    hood.line(gold[4], -16, -3, -8, -10, 3, -14, 7, -13, 14, -8);
    hood.dot(frost, -7, -10, 5, -14);
    tendril(head, moonlit, -1, 'ringlet');
    tendril(head, moonlit, 1, 'wave');
  },
  props({ left, right, leftZ, rightZ, m }) {
    sword(left, leftZ, -137 + m.gait * 14 + m.attack(-15, -42, -85, -128, -160, -141, -40, 0), 22, lilac, gold, -6);
    sword(right, rightZ, 38 + 10 * m.gait + m.attack(-46, -69, -12, 65, 99, 76, 25, 0), 22, steel, plum, 5);
    if (m.striking && [3, 4].includes(m.frame))
      trail(right.part('flame', 12), [-6, -18], [27, -5], [17, 17], 3, lilac);
  },
});

export const arcaneHexer = person({
  hair: pearl, portrait: 'arcaneHexer', tone: porcelain, cut: 'bob', fringe: 'side',
  coat: raven, skirt: raven, accent: violet, sleeves: iris, trim: gold, sleeve: 'kimono', robe: 'train',
  stance: 'spell', hands: [[-13, 1], [21, 0]], build: 'tall',
  back(u) {
    cloak(u, raven, iris, 32, true);
    const p = u.body.part('backHair', u.m.rear ? 6.4 : -4);
    p.shape(raven[0], raven[1], -14, -9, -22, -18, -20, -25, -25, -23, -15, -36, 1, -37, 16, -25, 12, -13);
    p.line(iris[3], -18, -19, -20, -27, -24, -24);
  },
  coatDetail({ body, m }) {
    const q = body.part('ribbon', 6);
    const x = m.rear ? 5 : 8;
    q.line(lilac[2], x, 4, x + 4, 11, x + 2, 19, x + 6, 24);
    q.line(gold[2], x + 3, 11, x - 1, 13, x + 2, 19);
    q.dot(frost, x + 3, 11, x + 2, 19, x - 1, 13, x + 6, 24);
    gem(q, 0, -6, lilac);
  },
  crown({ head, m }) {
    const p = head.part('headdress', 9);
    p.shape(raven[0], iris[1], -12, 9, -18, 3, -19, -11, -26, -12, -12, -19, 6, -18, 15, -11, 16, 3, 12, 7, 11, -3, 6, -9, -2, -8, -13, -2);
    p.fill(raven[2], -16, 0, -17, -13, -23, -12, -10, -18, 4, -17, 11, -13, 0, -12, -12, -7);
    p.line(gold[2], -15, 6, -15, -3, -2, -10, 6, -11, 13, -5, 14, 1);
    p.line(gold[4], -12, -5, -2, -10, 3, -10);
    p.line(lilac[3], -20, -12, -12, -16, 1, -16);
    if (m.rear) {
      p.fill(raven[2], -13, -4, 1, -13, 12, -5, 10, 5, 1, 11, -12, 6);
      hoop(p, 0, 0, 6, 6, gold, 2, 17, 279);
      gem(p, 4, 2, lilac);
    } else {
      tendril(head, pearl, -1, 'flip');
      for (let i = -2; i <= 2; i++) {
        const a = nib(p, 4 * i, -8 + Math.abs(i));
        a.b(pearl[1], pearl[3], -3, 1, -2, -2, 2, -3, 2, 1, 1, 2);
        a.l(pearl[4], -2, 0, 0, 1, 1, 0);
      }
      gem(p, -14, -5, gold);
      hoop(p, 2, -14, 4, 4, gold, 2, 44, 288);
    }
    gem(p.pin(-25, -10), -25, -9, violet);
  },
  props({ m, right, left, leftZ, rightZ }) {
    folio(left.turn(0, 0, m.gait * 4), leftZ, raven);
    const n = right.part('ribbon', rightZ + 2).offset(3, -10 + m.wind * 2);
    hoop(n, 0, 0, 9, 9, gold, 2);
    const disk = n.turn(0, 0, m.phase / rad);
    hoop(disk, 0, 0, 5, 8, iris, 2);
    const crystal = n.attach('sphere', 0, 0, 1).offset(m.attack(-1, -2, 7, 20, 24, 9, 0, 0), 0);
    crystal.release(0, 0);
    shard(crystal, violet, 0, 6, 0, -13, 4);
    for (let i = 0; i < 4; i++) stud(disk.turn(0, 0, i * 90), 0, -10, gold);
    if (m.striking) {
      spark(crystal, 1, 0, pearl[4], 5);
      scatter(n, 0, 0, lilac, 12, 4);
    }
  },
});

export const puppetMaster = person({
  hair: pearl, portrait: 'puppetMaster', tone: porcelain, cut: 'waves', fringe: 'split', tie: red, build: 'tall',
  coat: soot, skirt: dusk, sleeves: soot, sleeve: 'long', robe: 'train', accent: red, trim: pearl,
  stance: 'fold', hands: [[-19, 2], [21, -9]], handsFree: true,
  movement(m, [l, r]) {
    const x = m.attack(0, -6, 0, 13, 12, 5, 1, 0);
    return [[l[0], l[1] + 3 * m.wind], [r[0] + x, r[1] + m.cast(0, 0, 4, 1, 0, 2, -1, 0)]];
  },
  back(u) { cloak(u, soot, red, 35); },
  coatDetail({ body, m }) {
    const q = body.part('skirt', 6.4).turn(0, 2, m.wind * 4 + m.gait * 7);
    if (m.rear) { knot(q, 0, 1, red); return; }
    q.shape(pearl[0], pearl[3], -2, 5, 2, 4, 13, 28, 4, 33, -3, 30);
    q.fill(pearl[2], 2, 10, 8, 28, 4, 30);
    q.line(frost, 0, 12, -1, 27, 3, 29);
    q.line(red[4], 4, 5, 11, 17, 17, 23);
    q.line(gold[3], -7, 5, -12, 14, -11, 24);
    for (let j = 0; j < 4; j++) q.dot(pearl[4], -11 + j * 5, 29 + (j % 2) * 2);
    stud(q, 2, -7, red);
    q.line(gold[3], -5, -3, -2, -5, 2, -3, 5, -5);
  },
  crown({ head, m }) {
    tendril(head, pearl, -1, 'wave');
    tendril(head, pearl, 1, 'ringlet');
    const hat = head.part('headdress', 10).offset(m.rear ? 9 : -9, -13).turn(0, 0, -18);
    const a = nib(hat, 0, 0);
    a.b(soot[0], soot[2], -7, -2, -9, -10, -6, -12, 6, -12, 8, -10, 6, -3, 9, -2, 10, 0, -1, 2, -12, 1, -11, -2);
    a.l(soot[4], -7, -10, -3, -11, 4, -11);
    a.f(soot[1], -1, -9, 6, -9, 5, -3, 0, -3);
    a.f(red[2], -7, -6, 0, -5, 6, -6, 6, -3, -6, -3);
    a.l(gold[3], -8, -2, -2, -1, 5, -2);
    a.l(red[1], -7, 0, -14, 4, -15, 9, -11, 7);
    a.l(pearl[3], -8, 0, -13, 4, -14, 8);
    flower(hat, -7, -3, red);
    stud(hat, -7, -3, gold);
    if (!m.rear && m.view !== 2) stud(head.part('headdress', 11), 13, 6, red, 2);
  },
  above({ left, right, body, lx, ly, rx, ry, m }) {
    for (const [hand, flip] of [[left, true], [right, false]] as const) {
      const a = nib(hand, 0, 0, flip);
      a.t(-5, -3, pearl, ['.0030..', '032340.', '0434000', '.233340', '043430.', '032340.', '.0030..']);
      a.t(0, -4, skin, ['.....00', '..00340', '004430.', '044400.', '033330.', '.212...']);
    }
    // 两道虚实丝线从指尖垂到裙侧，施术时腕关节外翻拉开丝网。
    const p = body.part('ribbon', 9);
    const active = m.casting || m.striking;
    const delta = m.wind * 2;
    p.line(red[3], rx + 4, ry - 2, rx + 7 + delta, ry + 10, rx + 3, ry + 19);
    p.line(pearl[3], lx - 5, ly - 2, lx - 3, ly + 9, lx + delta, ly + 15);
    stud(p, rx + 3, ry + 20, red);
    if (active) {
      p.line(light(red[4]), lx - 4, ly - 1, 3, 6, rx + 5, ry - 3, rx + 12, ry + 23);
      p.line(light(pearl[3]), rx + 5, ry - 2, 6, 17, lx - 7, ly + 23);
      p.release(rx + 5, ry - 3);
      scatter(p, rx + 3, ry - 3, red, 16, 4);
      spark(p, lx, ly - 2, pearl[4], 4);
    }
  },
});
