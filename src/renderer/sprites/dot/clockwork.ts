import { person, trimMail } from './figure';
import { shaft, shield, sword } from './equipment';
import { goggles, wheel } from './mechanisms';
import { tendril } from './heads';
import { peach } from './expressions';
import { scripture } from '../aura/magic';
import {
  blue, copper, frost, gem, gold, hoop, ice, iris, knot, light, lilac, nib, palette, pearl, plum,
  raven, red, scatter, shard, sky, spark, steel, stud, tube, violet, wheat, type Art
} from './ink';

export const houraiDoll = person({
  hair: wheat, portrait: 'houraiDoll', cut: 'twin', fringe: 'round', build: 'short',
  coat: blue, skirt: blue, sleeves: pearl, accent: red, trim: pearl, sleeve: 'puff', robe: 'frock',
  stance: 'thrust', hands: [[-13, 2], [18, 0]], gloves: pearl,
  back({ body, m }) {
    const key = body.part('mail', m.rear ? 7.3 : -6).turn(0, -8, -56 + m.gait * 5 + m.wind * 2).offset(0, -8);
    tube(key, gold, 0, -5, 0, -27, 2.2);
    tube(key, copper, -3, -23, 3, -23, 1.5);
    const wing = Math.round(3 + 2 * Math.abs(Math.sin(m.phase + 0.7)));
    for (const d of [-1, 1]) hoop(key, d * wing, -30, wing, 6, gold, 3);
    stud(key, 0, -28, red, 3);
  },
  coatDetail(u) {
    trimMail(u, steel, blue);
    const n = u.body.part('ribbon', 8);
    knot(n, 1, -8, red);
    n.line(pearl[4], -14, 8, -7, 11, 0, 10, 6, 12, 14, 8);
  },
  crown({ head, m }) {
    tendril(head, wheat, -1, 'ringlet');
    tendril(head, wheat, 1, 'ringlet');
    const p = head.part('headdress', 10);
    p.line(red[0], -13, -5, -9, -13, -2, -16, 6, -15, 12, -10, 13, -6);
    p.line(red[3], -12, -5, -8, -12, -2, -14, 6, -13, 11, -10, 12, -6);
    const tie = p.turn(0, -14, m.wind * 5);
    for (const d of [-1, 1]) {
      const a = nib(tie, 0, -14, d < 0);
      a.b(red[0], red[2], 0, 0, 6, -6, 12, -7, 12, -1, 8, 3);
      a.l(red[4], 3, -1, 7, -5, 10, -5);
      a.l(red[1], 3, 0, 9, 1);
    }
    gem(tie, 0, -14, gold);
  },
  props({ right, rightZ, m }) {
    const rapier = sword(right, rightZ, 43 + 5 * m.gait + m.attack(-25, -48, 4, 38, 42, 26, 7, 0), 32, steel, gold, 0);
    hoop(rapier, -1, -1, 6, 7, gold, 2, 58, 248);
    if (m.striking) spark(rapier, 1, -31, ice[3], m.attack(0, 1, 3, 5, 2, 0, 0, 0));
  },
  above(u) { shield(u, blue, red); },
});

const russet = palette('662641 983e3b c85744 f08760 ffbb8a fff0be');
const teal = palette('173857 155c69 118889 28baba 78efdf e0fff8');

export const mobileDoll = person({
  hair: russet, portrait: 'doll', tone: peach, cut: 'bob', fringe: 'split', tie: teal, build: 'runner',
  coat: pearl, skirt: teal, accent: teal, sleeves: steel, trim: gold, sleeve: 'vambrace', robe: 'boot', gloves: copper,
  stance: 'thrust', hands: [[-16, 2], [14, 1]], step: 'boots',
  back({ body, m }) {
    const back = body.offset(m.axial ? 0 : -10, -8);
    for (const d of [-1, 1]) {
      const y = (d < 0 ? 1 : 0) * -7;
      const a = nib(back.part('blade', m.rear ? 6.2 : d === 1 ? -9 : -5, 0.11 * d).turn(0, 0, d * (m.gait * 10 + m.wind * 4 + 22 * m.travel)), 0, y, d < 0);
      a.b(copper[0], copper[2], 0, 0, 11, -12, 32, -23, 29, -17, 11, 1, 4, 5);
      a.f(steel[3], 11, -8, 27, -18, 19, -9, 14, -5, 24, -10, 17, -3, 6, 3);
      a.l(pearl[4], 8, -7, 14, -12, 29, -20);
      a.l(blue[2], 6, 0, 20, -10);
      a.l(ice[3], 12, -4, 19, -9);
    }
    wheel(back.part('mail', m.rear ? 8 : -3), m.axial ? 0 : -6, 2, 10, gold, m.moving ? 1 : 0.25);
  },
  coatDetail(u) {
    trimMail(u, pearl, gold);
    const { body, m } = u;
    const q = body.part('mail', 7);
    if (!m.rear) {
      q.line(teal[2], -8, -11, 0, -5, 7, -12);
      q.line(teal[4], -6, -11, 0, -7, 6, -12);
      gem(q, 1, -8, teal);
    }
    for (const d of [-1, 1]) stud(q, d * 8, 7, gold, 3);
    if (m.moving) {
      q.line(light(ice[3]), -11, 17, -32, 16);
      q.line(ice[2], -10, 19, -24, 20);
    }
  },
  crown({ head }) {
    tendril(head, russet, -1, 'flip');
    tendril(head, russet, 1, 'flip');
    const curl = head.part('fringe', 10).turn(-11, 0, head.motion.gait * 12);
    curl.shape(russet[0], russet[2], -10, -6, -12, 1, -18, 3, -21, 1, -17, 6, -10, 5, -7, 1);
    curl.line(russet[4], -12, 1, -15, 3, -18, 3);
    // 帽冠向后垂，镜框压在帽檐上方。眼白与镜片之间保留一整层碎发。
    const p = head.part('headdress', 10.6);
    p.shape(teal[0], teal[1], -16, -4, -20, -9, -18, -15, -11, -20, -1, -23,
      8, -22, 14, -18, 15, -13, 12, -10, 8, -12, -4, -11, -10, -7);
    p.fill(teal[2], -18, -11, -16, -15, -8, -20, 1, -22, 9, -20, 13, -16, 12, -13, 5, -16, -4, -15, -12, -11);
    p.fill(teal[3], -17, -12, -13, -17, -6, -20, 0, -21, 6, -20, 1, -19, -6, -18, -13, -14);
    p.line(teal[4], -14, -15, -9, -18, -5, -19);
    p.line(copper[1], -15, -6, -10, -10, -3, -13, 10, -14);
    p.line(copper[4], -14, -6, -9, -10, -3, -12, 10, -13);
    stud(p, -13, -7, gold, 2);
    goggles(head.offset(0, -3), gold, ice);
  },
  props({ right, rightZ, m }) {
    const angle = 52 + m.gait * 5 + 23 * m.travel + m.attack(-19, -34, 9, 36, 41, 35, 18, 0);
    const q = shaft(right, rightZ, angle, 14, 14, steel);
    shard(q.attach('blade', 0, -9, 0, 0, -0.08), steel, 0, -6, 0, -29, 6);
    q.line(ice[3], -2, -10, 0, -26);
    q.shape(gold[0], gold[2], -8, -13, -5, -7, 5, -7, 8, -13, 0, -10);
    q.line(gold[4], -6, -11, 0, -9, 6, -11);
    stud(q, 0, -8, sky, 3);
    if (m.striking && m.swing > 0.5) q.line(light(frost), 0, -31, 0, -39);
  },
});

// 折页转动到书脊的另一边。视角改变时逐面收窄，背封不显示书页上的眼睛。
export const grimoire: Art = p => {
  const m = p.motion;
  const body = p.offset(46 + m.x, 48 + m.y + Math.round(m.wind * 3)).turn(0, 0, -6 + m.gait * 10 + m.hit(-12, 16, -4, 0));
  const orbit = body.part('trail', -8, 0, 0.26, [0, 0]).offset(0, -7);
  orbit.aura(0, 0, scripture);
  hoop(orbit, 0, 0, 27, 26, iris, 2);
  hoop(orbit, 0, 0, 31, 30, gold, 2, 187, 347);
  for (let i = 0; i < 8; i++) {
    const n = orbit.turn(0, 0, i * 45 + m.phase * 14.32);
    shard(n, gold, 0, -24, 0, -9, 3);
  }
  hoop(body.part('trail', -6, 0, 0.47, [0, 33]), 0, 33, 20, 6, iris);
  for (const d of [-1, 1]) {
    const w = m.axial ? 30 : m.view === 2 ? d === 1 ? 9 : 16 : d === 1 ? 22 : 33;
    const sweep = m.moving ? m.run(-9, -17, -21, -13, 1, 6, 1, -5)
      : m.guard(-4, -12, -18, -18, -12, 0) + m.attack(1, -9, -17, -4, 8, 5, 2, 0);
    const panel = body.part('mail', 3, (d > 0 ? -0.17 : 0.08) * d, 0, [0, 0]).turn(0, 0, sweep * d);
    const a = nib(panel, 0, 0, d < 0);
    a.b(raven[0], raven[2], 0, -14, w, -22, w + 2, 16, 12, 19, 1, 23);
    a.l(gold[3], 2, 20, w - 1, 14, w - 1, -20, 1, -12);
    a.l(iris[4], 6, 20, w, 15);
    if (m.rear) {
      a.l(gold[2], w * 0.5, -13, w - 4, 0, w * 0.5, 12, 2, 1, w * 0.5, -13);
      stud(panel, d * w * 0.5, 0, violet, 4);
    } else {
      a.b(wheat[0], wheat[3], 2, -12, w - 3, -21, w, 9, w - 5, 13, 3, 17);
      a.f(wheat[4], 2, -14, w - 5, -22, w - 1, 7, 4, 14);
      a.l(wheat[5], 2, -13, w - 6, -20);
      if (m.flight) {
        const turn = Math.sin(m.phase - 0.84) * d;
        a.f(wheat[5], 1, -13, w * (0.35 + turn * 0.32), -18, 3, 12);
        a.l(gold[2], 1, -12, w * (0.32 + turn * 0.3), -17);
      }
      for (let j = 0; j < 6; j++) {
        const h = j * 4 - 9;
        a.l(j === 0 || j === 4 ? plum[1] : wheat[1], 3, h, w - 6, h - 4);
        a.d(wheat[0], w - 4, h - 3, 6, h + 1);
      }
    }
    a.f(red[2], 6, 16, 11, 15, 10, 29, 7, 26, 5, 30);
    a.l(red[4], 8, 17, 7, 24);
    const leaf = body.part('ribbon', -2).offset(d * (w + 7), m.wind * d * 7 - 10).turn(0, 0, m.gait * 13 - 24 * d);
    leaf.shape(wheat[0], wheat[4], -4, -7, 4, -8, 3, 5, -1, 8, -4, 6);
    for (const y of [-4, -1, 2]) leaf.line(red[1], -2, y, 2, y - 1);
  }
  tube(body.part('wood', 5), raven, 0, -14, 0, 22, 3);
  if (!m.rear) {
    const spread = Math.sin(m.phase);
    const x = 25 * spread;
    if (Math.abs(x) > 2) {
      const leaf = body.part('ribbon', 6, 0.14).turn(0, 0, -spread * 13);
      leaf.shape(wheat[1], wheat[5], 0, 10, 0, -12, x * 0.7, -24, x, 4);
      leaf.line(wheat[2], 1, -10, x * 0.6, -20, x * 0.86, 1);
    }
  }
  const eye = body.part('sphere', 8).offset(0, -5);
  eye.shape(plum[0], gold[2], -15, -6, -9, -7, -7, -14, -2, -10, 1, -18, 6, -9, 13, -12, 11, -5, 16, -2, 9, 7, 0, 15, -8, 5);
  eye.line(gold[4], -14, -5, -7, -5, -6, -11, -2, -8, 1, -14, 5, -7, 11, -9);
  eye.shape(raven[0], raven[1], -13, -2, -7, -7, 3, -9, 11, -4, 13, 0, 6, 7, -2, 9, -9, 5);
  if (m.rear) { shard(eye, violet, 0, 10, 0, -21, 5); return; }
  eye.release(3, 0);
  const h = m.hurt || m.guarding ? 1 : m.idle && m.frame === 10 ? 2 : 6;
  eye.shape(iris[1], lilac[4], -10, -1, -3, -h, 5, -h + 1, 11, 0, 5, h, -4, h - 1);
  if (h > 2) {
    eye.oval(iris[2], 2, 0, 5, 6);
    eye.oval(raven[0], 3, 0, 2, 5);
    eye.dot(frost, 1, -3, 2, -3, 0, -2, 4, 3);
  }
  if (m.casting || m.striking) {
    scatter(eye, 0, 0, violet, 17, 6, m.phase);
    if (m.swing > 0.45) spark(eye, 3, 0, violet[4], 8);
  }
};
