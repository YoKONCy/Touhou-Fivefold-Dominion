import { person } from './figure';
import { tendril } from './heads';
import { peach } from './expressions';
import {
  bark, copper, dusk, frost, gold, light, nib, palette, pearl, raven, red, soot, spark,
  stud, tube, wheat, type Loom
} from './ink';

function abdomen(p: Loom) {
  const m = p.motion;
  const back = p.part('sphere', m.rear ? 8 : -5).offset(m.axial ? 0 : -12, 10 + m.gait * 2);
  back.shape(soot[0], bark[1], -22, -2, -20, -13, -12, -20, -1, -21, 9, -17, 21, -6, 24, 6, 14, 16, 0, 19, -14, 15, -20, 8);
  back.fill(soot[1], -20, -5, -14, -14, -6, -16, 9, -12, 17, -4, 18, 6, 9, 12, -2, 13, -10, 10);
  back.fill(copper[2], -20, -9, -14, -17, -4, -20, 5, -18, 12, -12, 1, -14, -7, -12, -18, -4);
  back.fill(wheat[3], -17, -12, -11, -17, -5, -18, 4, -17, -7, -15);
  back.fill(wheat[2], -21, 1, -16, -6, -5, -9, 7, -5, 16, 3, 7, 0, -4, -3, -15, 2, -18, 8);
  back.line(wheat[4], -19, 0, -15, -4, -6, -7, -2, -6);
  back.line(copper[2], -14, 11, -9, 7, -2, 8, 9, 12);
  if (m.rear) {
    back.fill(soot[0], -2, -13, 8, -8, 5, 3, -1, 10, -7, 3, -9, -9);
    for (const d of [-1, 1]) shimmer(back, d * 4, -4);
  }
}
function shimmer(p: Loom, x: number, y: number) {
  stud(p, x, y, red, 3);
  p.dot(light(gold[4]), x, y - 1);
}

function legs(p: Loom, near: boolean) {
  const m = p.motion;
  const [x, y] = p.point(0, 0);
  for (const d of [-1, 1]) for (let j = 0; j < 2; j++) {
    const order = (near ? 1 : -1) * (j ? 1 : -1) * d;
    const stride = m.gait * order;
    const rise = (stride > 0 ? m.pose.stepLift : 0) * 0.82;
    const reach = d > 0 && j === 0 ? m.attack(-7, -10, 1, 6, 5, 2, 0, 0) : 0;
    const kneeX = d * ((j === 0 ? 31 : 20) + (near ? 1 : 6)) + stride * 5 + reach * 0.4;
    const kneeY = (near ? 7 : -3) + j * 4 - rise - m.cast(0, 1, 4, 7, 6, 4, 3, 0);
    const toeX = 46 - x + d * ((j === 0 ? 43 : 22) + (near ? 2 : -8)) + stride * 9 + reach;
    const toeY = 87 - y - (near ? 0 : 8) - rise - Math.max(0, reach * 0.6);
    const a = p.part('leg', near ? 5 : -6, d * 0.12);
    const hip = d * (j ? 8 : 12);
    tube(a, soot, hip, 12, kneeX, kneeY, 4, 3);
    tube(a, raven, kneeX, kneeY, toeX, toeY, 3, 0.8);
    a.line(copper[3], hip, 10, kneeX, kneeY - 2);
    a.line(soot[3], kneeX + d, kneeY + 1, toeX, toeY - 3);
    a.line(dusk[0], toeX, toeY, toeX - d * 4, toeY + 1);
    stud(a, kneeX, kneeY, copper, j === 0 ? 4 : 3);
    a.line(gold[3], kneeX - 2, kneeY + 4, kneeX + 3, kneeY + 3);
  }
}

const amber = palette('78334a ac502d dd8829 fbc03d ffe693 fffadd');

export const spider = person({
  hair: amber, portrait: 'spider', tone: peach, cut: 'mane', fringe: 'side', build: 'short', tie: pearl,
  coat: soot, skirt: soot, sleeve: 'puff', sleeves: copper, accent: wheat, robe: 'mist',
  stance: 'run', hands: [[-19, -2], [17, -9]],
  movement(_, [[x, y], right]) {
    return [[Math.min(x, -18), y], right];
  },
  under({ body, m }) {
    legs(body, false);
    if (!m.rear) abdomen(body);
    const p = body.part('torso', 3);
    p.oval(soot[0], 0, 10, 17, 12);
    p.oval(raven[1], 0, 9, 16, 10);
    legs(body, true);
  },
  crown({ head, m }) {
    tendril(head, amber, -1, 'ringlet');
    tendril(head, amber, 1, 'ringlet');
    const t = head.part('headdress', 11);
    t.line(amber[1], -7, -14, -5, -18, 0, -20, 6, -19, 8, -16);
    t.line(amber[4], -5, -17, 0, -19, 5, -18);
    const x = m.rear ? 11 : -11;
    const a = nib(t.turn(x, -10, m.wind * 7), x, -10, m.rear);
    a.b(amber[0], amber[3], -4, -5, -2, -10, 1, -8, 3, -8, 5, -3, 3, 1, 2, 7, -1, 4, -9, 5, -11, 9, -11, 3, -6, 0);
    a.l(amber[4], -3, -6, -2, -8, 1, -6, 3, -3);
    a.b(pearl[0], pearl[3], 1, 0, -3, -8, -8, -12, -9, -7, -7, -4, -10, -5,
      -7, -1, -12, 1, -8, 2, -12, 7, -6, 6, -4, 10, -2, 4);
    a.f(pearl[4], -7, -9, -3, -5, -1, -1, -5, -3, -8, -5);
    a.f(pearl[4], -8, 1, -1, 0, -5, 4, -10, 6, -6, 2);
    a.l(pearl[2], -1, 1, -5, 4, -5, 6);
    a.t(-3, -3, gold, ['.0000', '04430', '04220', '03210', '.000.']);
    a.l(pearl[3], -6, 5, -9, 12, -7, 18);
    a.d(frost, -7, 18, -9, 12);
  },
  coatDetail({ body, m }) {
    const q = body.part('skirt', 7);
    if (!m.rear) {
      for (const y of [-12, -6]) {
        q.shape(bark[0], amber[2], -8, y - 1, 1, y + 1, 8, y - 1, 8, y + 2, 1, y + 4, -8, y + 2);
        q.line(amber[4], -7, y, 1, y + 2, 6, y);
      }
      stud(q, 1, -11, gold);
    }
    for (const d of [-1, 1]) {
      const a = nib(q, 0, 0, d < 0);
      a.b(soot[0], soot[2], 0, 1, 9, -1, 16, 10, 10, 8, 9, 16, 0, 9);
      a.l(gold[3], 2, 4, 10, 9, 11, 7);
      a.l(amber[2], 5, 1, 9, 2, 13, 7);
    }
    if (m.rear) abdomen(body);
  },
  props({ m, left, right, lx, ly, rx, ry, body }) {
    const rod = left.part('wood', 9).turn(0, 0, -12 + 5 * m.gait);
    tube(rod, bark, 0, -12, 0, 9, 3);
    tube(rod, pearl, 0, -8, 0, 4, 5);
    for (let i = 0; i < 4; i++) rod.line(frost, -4, -6 + i * 3, 4, -8 + i * 3);
    const web = body.part('ribbon', 9);
    web.line(pearl[4], lx, ly - 5, 0, 3 + m.wind * 2, rx, ry);
    if (m.casting || m.striking) {
      for (let i = -1; i <= 1; i++)
        web.line(light(pearl[3]), lx, ly - 4, rx, ry, rx + 7, ry + i * 3, rx + 21, ry + i * 11);
      web.line(frost, rx + 16, ry - 8, rx + 13, ry, rx + 16, ry + 8);
      right.release(3, 0);
      spark(right, 3, 0, pearl[4], 4);
    }
  },
});
