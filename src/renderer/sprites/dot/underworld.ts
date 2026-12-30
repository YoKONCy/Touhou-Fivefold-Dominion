import { spiritComet } from './nightFlight';
import { cloak, person } from './figure';
import { pins, tendril } from './heads';
import { folio, shaft } from './equipment';
import { eddy } from './spirits';
import { soulFire } from '../aura/magic';
import {
  bark, copper, dusk, flower, frost, gem, gold, hoop, ice, iris, light, lilac, mint, navy,
  palette, pearl, rad, raven, red, scatter, shard, sky, soot, steel, stud, trail, tube,
  violet, wheat, wisp, type Art
} from './ink';

const porcelain = palette('493966 8672a6 bcb0d6 e3ddf9 f6efff fbffff');
const mulberry = palette('381834 5a2346 80415f a55b7a dd8bac ffdbdb');
const indigo = palette('2e215d 444192 475ed0 729def b9dfff ffffff');

export const zombie = person({
  hair: raven, portrait: 'zombie', cut: 'bob', tone: porcelain, tie: iris, fringe: 'round', build: 'short', hop: true,
  coat: iris, skirt: raven, sleeves: raven, accent: dusk, sleeve: 'long', robe: 'coat',
  hands: [[6, -7], [19, -9]], stance: 'thrust', handsFree: true,
  movement(m, [[x], [u]]) {
    const stretch = m.attack(0, -2, 4, 6, 3, 0, 1, 0);
    return [[m.axial ? -16 : x + stretch, -6 - 4 * m.gait], [m.axial ? 18 : u + stretch, -9 + m.gait * 3]];
  },
  back(u) { cloak(u, raven, dusk, 22, true); },
  coatDetail({ body, m }) {
    const q = body.part('ribbon', 7);
    if (m.rear) return;
    for (let j = 0; j < 3; j++) {
      q.line(gold[2], -4, 4 + j * 4, 1, 6 + j * 4, 4, 4 + j * 4);
      q.dot(gold[4], 2, 5 + j * 4);
    }
  },
  crown({ head, m }) {
    const cap = head.part('headdress', 10);
    cap.shape(raven[0], raven[1], -15, -8, -15, -13, -10, -19, -1, -21, 9, -19, 14, -14, 15, -8, 5, -6, -7, -6);
    cap.fill(iris[2], -13, -14, -8, -18, -1, -19, 4, -18, 0, -15, -4, -12, -13, -11);
    cap.line(dusk[3], -14, -10, -4, -9, 7, -10, 14, -11);
    cap.line(gold[3], -13, -8, -3, -7, 7, -8, 13, -9);
    stud(cap, -1, -21, red, 3);
    if (m.rear) return;
    // 符纸贴在鬓边，向帽外飘，避开额前两眼。
    const x = m.view === 2 ? -3 : -11;
    const strip = cap.attach('ribbon', x, -10, 1).turn(x, -10, 15 + 7 * m.wind + 8 * m.gait).offset(x + 2, 0);
    strip.shape(wheat[0], wheat[4], -5, -10, 1, -10, 1, 0, -1, 3, -5, 4);
    strip.line(red[2], -4, -7, 0, -7, -3, -5, -1, -3, -4, -1, -2, 0);
    strip.line(red[1], -2, -7, -2, 1);
    stud(cap, x, -11, gold);
  },
  above({ left, right }) {
    for (const q of [left, right]) {
      q.stamp(-4, -3, [raven[0], steel[2], pearl[3], pearl[4], porcelain[2], porcelain[3]], [
        '.0000...000.', '03121000455.', '013124554000', '032134455550', '02132444000.', '01201445550.', '.000000000..',
      ]);
    }
  },
});

export const yama = person({
  hair: mulberry, portrait: 'yama', cut: 'long', fringe: 'split', tie: dusk, build: 'tall',
  coat: raven, skirt: soot, accent: dusk, sleeves: soot, sleeve: 'kimono', robe: 'train',
  stance: 'high', hands: [[-16, 1], [19, -4]],
  back(u) {
    cloak(u, soot, dusk, 34);
    if (u.m.rear) {
      const crest = u.body.part('ribbon', 7.4);
      hoop(crest, 0, -5, 7, 6, gold, 2);
      flower(crest, 0, -5, red);
    }
  },
  coatDetail({ body, m }) {
    if (m.rear) return;
    const p = body.part('ribbon', 7.4);
    p.shape(dusk[0], pearl[3], 0, 3, 5, 6, 7, 24, 12, 30, 2, 33, -5, 29);
    p.fill(pearl[2], 1, 6, 2, 24, 7, 31, 1, 31, -4, 27);
    p.line(gold[3], -6, 3, -9, 13, -16, 24, -14, 28);
    p.line(red[3], -5, 4, -8, 15, -13, 22);
    p.line(red[2], 7, 4, 13, 17, 15, 22);
    p.line(gold[3], -8, -13, 1, -6, 7, -12);
    gem(p, 1, -6, red);
    stud(p, 0, 2, gold, 3);
    for (let j = 0; j < 3; j++) p.dot(gold[4], -9, 16 + j * 4, -7, 17 + j * 4);
  },
  crown({ head, m }) {
    tendril(head, mulberry, -1, 'wave');
    tendril(head, mulberry, 1, 'flip');
    const crown = head.part('headdress', 11);
    crown.shape(dusk[0], dusk[1], -13, -10, -10, -20, 9, -20, 12, -9, 0, -12);
    crown.line(gold[3], -13, -10, -8, -12, 1, -13, 8, -12, 12, -9);
    crown.shape(soot[0], soot[1], -19, -21, 3, -25, 18, -22, 18, -20, -5, -18, -19, -19);
    crown.line(gold[3], -19, -21, 3, -24, 17, -22);
    crown.line(gold[4], -17, -20, -6, -20, 6, -21);
    for (const d of [-1, 1]) {
      const x = d * 17;
      const ribbon = crown.attach('ribbon', x, -19).turn(x, -19, m.wind * 7 - d * 4);
      ribbon.line(gold[2], x, -19, x, -9);
      ribbon.shape(dusk[0], red[2], x, -11, x + 2, -7, x + 3, 1, x, -1, x - 3, 1, x - 1, -9);
      ribbon.line(red[4], x, -8, x - 1, -2);
      stud(ribbon, x, -10, gold);
      for (const i of [7, 11, 14]) {
        crown.line(gold[1], i * d, -20, i * d, -14);
        crown.dot(gold[4], i * d, -15, i * d, -18);
      }
    }
    if (!m.rear) gem(crown, m.axial ? 0 : 2, -14, red);
  },
  props({ left, right, leftZ, rightZ, m }) {
    folio(left, leftZ, dusk);
    left.part('ribbon', leftZ + 2).bar(red[1], 2, -8, 4, 3);
    const stylus = shaft(right, rightZ, 16 + m.gait * 5 + m.attack(-8, -41, 10, 70, 97, 43, 15, 0), 20, 8, soot);
    stylus.shape(dusk[0], red[2], -4, -23, 3, -23, 3, -7, -4, -7);
    stylus.line(gold[3], -3, -22, 2, -22, 2, -9, -3, -9, -3, -21);
    stylus.line(gold[4], 0, -20, 0, -12, -2, -14, 1, -17);
    if (m.striking && m.frame > 1 && m.frame < 6) {
      const seal = right.part('flame', 13).offset(14, -5).turn(0, 0, -11);
      seal.shape(red[1], red[2], -8, -8, 8, -8, 8, 8, -8, 8);
      seal.line(gold[4], -6, -6, 6, -6, 6, 6, -6, 6, -6, -6);
      seal.line(light(pearl[4]), -4, -2, -1, -4, -2, 4, 1, 2, 3, -4, 3, 5);
    }
  },
});

const whiteRobe = person({
  hair: indigo, portrait: 'wraith', cut: 'drift', fringe: 'split', tone: porcelain,
  coat: pearl, skirt: lilac, accent: iris, trim: violet, sleeves: pearl, sleeve: 'kimono', robe: 'mist',
  stance: 'spell', hands: [[-18, -6], [19, -7]], build: 'floating',
  under({ body, m }) {
    eddy(body, lilac, ice, 32);
    const q = body.part('mane', -7).offset(-21, 23).turn(0, 0, m.wind * 13);
    hoop(q, 0, 0, 10, 9, lilac, 4, 12, 324);
    q.line(ice[4], -6, 5, -8, -1, -5, -5, 1, -6);
    shard(q, lilac, -1, 10, 12, -3, 4);
  },
  coatDetail({ body }) {
    const k = body.part('skirt', 6);
    k.shape(lilac[1], pearl[3], -10, 2, 8, 2, 14, 12, 11, 20, 5, 16, -3, 22, -6, 17, -16, 20);
    k.fill(pearl[4], -5, 3, 1, 5, -3, 18, -6, 14, -13, 17);
    k.line(iris[2], 0, 4, 4, 12, 10, 18);
  },
  crown({ head, m }) {
    const a = head.part('headdress', 11);
    a.line(pearl[0], -15, -6, 1, -10, 14, -7);
    a.line(pearl[4], -15, -7, 1, -11, 14, -8);
    if (!m.rear) {
      a.shape(iris[0], pearl[4], -7, -9, 1, -24, 10, -9);
      a.line(lilac[2], -5, -10, 1, -21, 7, -10);
      a.line(pearl[3], -2, -11, 0, -15);
    }
  },
  above({ right, left, m }) {
    for (const d of [-1, 1]) {
      const q = (d < 0 ? left : right).part('flame', 10);
      const x = d * (9 + m.wind * 3), y = m.gait * 4;
      wisp(q, d > 0 ? ice : lilac, x, y, d * 4, 1.17);
      q.aura(x, y - 6, soulFire, d);
      q.dot(light(frost), x - 5, y - 12, x + 6, y - 8);
      if (m.striking) scatter(q, x, y - 8, lilac, 10, 4, m.phase);
    }
  },
});

export const wraith: Art = p => p.motion.moving ? spiritComet(p) : whiteRobe(p);

export const ferryman = person({
  hair: red, portrait: 'ferryman', cut: 'pony', fringe: 'side', tie: mint,
  coat: sky, skirt: navy, accent: red, sleeves: steel, sleeve: 'kimono', robe: 'hakama', step: 'tabi',
  hands: [[-10, 4], [13, -5]], stance: 'low',
  movement(m) {
    const angle = (57 + 4 * m.gait + m.attack(-17, -37, 12, 49, 70, 24, 8, 1) + m.cast(-8, -25, -35, -36, -25, -21, -9, 0)) * rad;
    const x = Math.sin(angle) * 13, y = Math.cos(angle) * 13;
    const k = m.striking ? m.swing * 4 : 0;
    return [[k - x, 1 + y], [x + k, 1 - y]];
  },
  back({ body, m }) {
    const hat = body.part('backHair', m.rear ? 7 : -7, 0.18).offset(m.axial ? 0 : m.rear ? -8 : -13, m.rear ? -4 : -14).turn(0, 0, -26 + m.gait * 7);
    hat.oval(bark[0], 0, 0, 19, 15); hat.oval(wheat[1], 0, 0, 18, 14);
    for (let i = 0; i < 20; i++) {
      const x = 18 * Math.cos(i * 0.314), y = 14 * Math.sin(i * 0.314);
      hat.line(wheat[i % 2 ? 3 : 2], 0, -3, x, y);
    }
    hoop(hat, 0, 0, 17, 13, bark, 2);
    stud(hat, 0, -3, copper, 4);
    const lamp = hat.attach('wood', -14, 8, 1).pin(-14, 8).turn(-14, 8, m.wind * 9).offset(-14, 8);
    lamp.line(gold[1], 0, 0, 0, 11);
    lamp.shape(soot[0], copper[1], -4, 9, 4, 9, 6, 13, 5, 20, 3, 22, -3, 22, -6, 17, -5, 12);
    lamp.fill(mint[2], -4, 12, 4, 12, 4, 19, -4, 19);
    lamp.bar(light(mint[4]), -2, 12, 3, 7);
    lamp.line(gold[3], -4, 10, 3, 10);
    lamp.line(red[2], 0, 22, 0, 27);
  },
  crown({ head }) {
    tendril(head, red, -1, 'flip');
    pins(head, gold, -1);
  },
  props({ body, m, lx, ly, rx, ry }) {
    const angle = Math.atan2(rx - lx, ly - ry) / rad;
    const q = shaft(body.offset((lx + rx) / 2, (ly + ry) / 2), 8, angle, 25, 31, bark, copper);
    const blade = q.attach('wood', 0, -21, 0, 0, -0.06);
    blade.shape(bark[0], bark[2], -2, -20, -6, -28, -5, -45, 3, -46, 6, -29, 2, -20);
    blade.fill(bark[3], -1, -24, -5, -29, -4, -44, 0, -45);
    blade.line(wheat[3], -4, -42, -3, -30, -1, -27);
    blade.line(bark[1], 0, -43, 1, -26, 3, -32);
    for (const y of [-42, -28]) tube(blade, copper, -5, y, 5, y, 1.35);
    gem(blade, 0, -32, mint);
    if (m.striking && m.frame >= 2 && m.frame <= 4)
      trail(body, [28, -32], [59, 3], [27, 24], 3, mint);
    if (m.casting) {
      blade.release(1, -40);
      wisp(blade, mint, 1, -40, -3, 1.1);
      scatter(body, -15, 7, lilac, 22, 4, m.phase);
    }
  },
});
