import {
  bark, blue, copper, frost, gem, gold, hoop, ice, jade, light, mint, navy, nib, pearl, pine,
  red, scatter, shard, sky, spark, steel, stud, trail, tube
} from './ink';
import { person } from './figure';
import { dial, goggles, wheel } from './mechanisms';
import { pins, tendril } from './heads';
import { shaft } from './equipment';

export const artificer = person({
  hair: bark, portrait: 'artificer', cut: 'pony', fringe: 'split', tie: copper,
  coat: pine, skirt: jade, accent: bark, sleeves: pearl, sleeve: 'puff', robe: 'coat', step: 'boots', gloves: bark,
  hands: [[-17, 1], [19, -2]], stance: 'high',
  back({ body, m }) {
    const back = body.part('mail', m.rear ? 7 : -5).offset(m.axial ? 0 : m.rear ? -5 : -12, -3).turn(0, 0, m.gait * 8);
    back.shape(bark[0], bark[2], -11, -10, -4, -14, 8, -12, 9, 8, -5, 12, -12, 8);
    back.fill(bark[1], -5, -7, 6, -12, 7, 7, -5, 10);
    back.line(copper[4], -11, -9, -5, -7, 7, -11);
    wheel(back, -7, 0, 7, copper, 0.5);
    tube(back, steel, -8, -9, -9, -20, 2);
    stud(back, -9, -21, blue, 3);
  },
  crown({ head }) {
    const c = head.part('headdress', 9);
    c.shape(pine[0], jade[2], -16, -8, -13, -15, -7, -19, 6, -19, 13, -15, 16, -11, 19, -8, 9, -8, 2, -10, -6, -7);
    c.fill(jade[3], -12, -13, -7, -18, 5, -17, 7, -14, -4, -13);
    c.line(mint[3], -11, -14, -7, -17, 1, -18);
    c.line(gold[3], 0, -8, 11, -9, 16, -8);
    tendril(head, bark, -1, 'flip');
    goggles(head.offset(0, -2), gold, sky);
  },
  coatDetail({ body, m }) {
    const q = body.part('skirt', 7);
    for (const d of [-1, 1]) {
      tube(q, bark, d * 7, -13, d * 5, -3, 1.7);
      stud(q, d * 5, -5, copper);
    }
    q.shape(pine[0], jade[2], -7, 3, 6, 3, 11, 18, 1, 21, -11, 18);
    q.fill(jade[3], -4, 5, 2, 4, 3, 17, -7, 16);
    q.line(mint[3], -7, 17, 0, 19, 9, 17);
    const pocket = nib(q, -10, 4);
    pocket.b(bark[0], bark[2], -6, -2, 4, -4, 7, 4, 3, 9, -6, 8);
    pocket.l(copper[4], -6, -1, 3, -2, 5, 2, -5, 4);
    stud(q, -10, 6, gold);
    q.line(steel[0], 4, 7, 8, 13, 6, 16);
    q.line(steel[3], 5, 7, 9, 12, 7, 16);
    if (m.rear) wheel(q, -1, -5, 7, copper, 0.5);
  },
  props({ right, rightZ, m, left }) {
    const tool = shaft(right, rightZ, 22 + 8 * m.gait + m.attack(-18, -41, 28, 67, 102, 87, 39, 0), 21, 10, steel, copper);
    const t = tool.attach('mail', 0, -22, 0.7);
    t.shape(steel[0], steel[2], -3, -17, -9, -21, -11, -29, -6, -35, -4, -27, 1, -24, 6, -27, 6, -34, 11, -29, 10, -22, 4, -18);
    t.fill(steel[3], -8, -22, -10, -28, -7, -33, -6, -26, 0, -22, 8, -26, 7, -23, 2, -20, -3, -21);
    t.line(steel[4], -9, -26, -8, -31, -6, -25, 0, -23);
    t.line(steel[4], 7, -31, 9, -29, 8, -25);
    t.line(steel[1], -3, -23, 3, -21, 8, -24);
    stud(t, 0, -19, copper, 3);
    if (m.casting) {
      left.release(0, -9);
      wheel(left, 0, -9, 8, gold);
      scatter(left, 0, -9, mint, 14, 6, m.phase);
    }
    if (m.striking && m.swing > 0.5) spark(t, -3, -32, gold[3], 5);
  },
});

export const machinist = person({
  hair: pearl, portrait: 'machinist', cut: 'long', fringe: 'side', tie: blue, build: 'tall',
  coat: pearl, skirt: navy, accent: blue, trim: gold, sleeves: pearl, sleeve: 'kimono', robe: 'train',
  stance: 'spell', hands: [[-16, -6], [21, -4]],
  under({ body, m }) {
    const q = body.part('trail', -8).offset(-4, -10).turn(0, 0, -19 + 3 * m.gait);
    hoop(q, 0, 0, 34, 33, copper, 4);
    hoop(q, 0, 0, 29, 29, gold, 2, 129, 381);
    const orbit = q.turn(0, 0, m.phase * 28.65);
    for (let i = 0; i < 12; i++) {
      const t = orbit.turn(0, 0, i * 30);
      t.line(gold[3], 0, -31, 0, -27);
      if (i % 3 === 0) {
        shard(t, gold, 0, -28, 0, -13, 4);
        stud(t, 0, -33, sky, 3);
      }
    }
    dial(orbit, -29, 0, 6, gold, ice);
    dial(orbit, 26, 17, 6, copper, red);
  },
  crown({ head, m }) {
    tendril(head, pearl, -1, 'wave');
    const q = head.part('headdress', 11).turn(0, -10, 5 * m.wind);
    hoop(q, -10, -13, 8, 8, gold, 3, 82, 276);
    gem(q, -11, -14, sky);
    pins(head, gold);
    q.line(blue[2], -10, -11, 2, -14, 11, -10);
    q.line(gold[4], -8, -11, 1, -13, 10, -10);
  },
  coatDetail({ body, m }) {
    const q = body.part('skirt', 6).turn(0, -5, 4 * m.wind);
    for (const d of [-1, 1]) {
      const n = nib(q, 1, -1, d < 0);
      n.b(steel[0], pearl[3], 5, -12, 9, -10, 11, -1, 19, 25, 11, 34, 7, 31, 5, 5);
      n.f(pearl[4], 7, -5, 9, -4, 16, 25, 11, 31, 8, 14);
      n.l(gold[2], 7, 5, 10, 26, 16, 25);
      n.l(blue[2], 11, 25, 16, 23, 18, 26);
    }
    q.line(gold[3], -6, -6, -3, -3, 1, -4, 6, -10);
    gem(q, 1, -5, sky);
  },
  props({ m, right, rightZ, left }) {
    const staff = shaft(right, rightZ, 9 + m.gait * 6 + m.melee(-7, -34, 41, 86, 113, 51, 17, 4), 21, 29, navy, gold);
    staff.release(0, -27);
    wheel(staff, 0, -27, 8, copper);
    hoop(staff, 0, -27, 12, 11, gold, 3, 145, 387);
    dial(staff, 0, -27, 6, gold, ice);
    shard(staff, sky, 0, 24, 0, 10, 3);
    const eye = left.part('sphere', 10).offset(-2, -10 + m.wind);
    dial(eye, 0, 0, 8, gold, ice);
    if (m.casting) {
      eye.release(0, 0);
      hoop(eye, 0, 0, 13, 13, copper, 2);
      scatter(eye, 0, 0, sky, 15, 6, m.phase);
    }
    if (m.striking) {
      const lens = staff.attach('flame', 0, -27, 1);
      spark(lens, 0, -27, ice[3], m.attack(1, 4, 8, 11, 9, 4, 2, 0));
      lens.dot(light(frost), -2, -27);
      if (m.swing >= 0.55) trail(lens, [0, -26], [11, -30], [24, -25], 3, ice);
    }
  },
});
