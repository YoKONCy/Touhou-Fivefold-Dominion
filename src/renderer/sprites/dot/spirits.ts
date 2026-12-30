import {
  blue, flame, flower, frost, gem, gold, hoop, ice, iris, jade, light, mint, nib, pearl,
  prayerLight, rad, raven, red, scatter, shard, sky, spark, stud, trail, tube, wisp,
  type Art, type Loom, type Ramp
} from './ink';
import { person } from './figure';
import { fireSeed } from '../aura/fire';
import { airCurrent, solarOrbit, splash } from '../aura/magic';
import { type Face, locks, tendril, visage } from './heads';

// 两道带子在交界处前后换层。尾涡和水花各自有中心，旋转时仍能透过间隙看到地面。
export function eddy(p: Loom, c: Ramp, edge: Ramp, height: number, flames = false) {
  const m = p.motion;
  const wind = m.flight === 'vortex';
  const bend = m.flight === 'jet' ? -22 : m.flight === 'ember' ? -15 : wind ? -9 : -12;
  const lean = m.moving ? (bend + Math.sin(m.phase - 1.6) * (wind ? 9 : 4)) * m.travel : m.casting ? -4 : m.gait * 5 - m.x;
  const body = p.part('skirt', 2);
  const x = 6 * m.wind;
  body.shape(c[0], c[2], -8, -5, 7, -5, 12, 6, 9, 12, x, 20, lean - 5, height - 8, lean + 1, height - 1,
    lean - 8, height - 4, lean - 11, height - 9, x - 10, 15, -9, 11);
  body.fill(c[3], -5, -3, 6, -2, 9, 6, x - 4, 19, lean - 8, height - 8, lean - 4, height - 5, lean - 9, height - 9, -1, 10);
  body.line(edge[3], 5, 2, 4, 8, x - 3, 17, lean - 5, height - 8);
  for (let j = 0; j < 3; j++) {
    const h = 6 + j * (height - 12) * 0.5;
    const w = 17 - j * 3;
    const u = j === 0 ? 0 : j === 1 ? x - 4 : lean - 3;
    const turn = m.phase * (wind ? 2 : 1) + j * 2;
    const wave = 5 * Math.sin(turn);
    const ring = p.part('ribbon', 6 + j * 0.31, 0.08, 0.33, [u, h]).offset(u, h)
      .turn(0, 0, -10 + (m.flight === 'jet' ? -22 : wind ? -7 : 0) * m.travel + wave);
    const a = nib(ring, 0, 0, j === 1);
    a.b(c[1], c[3], -w, -7, -w + 3, -3, -4, 1, w - 3, -3, w, -6, w - 1, 1, w - 6, 4, 0, 6, -10 + j * 2, 4, -w, 1);
    a.l(edge[4], -w + 2, -3, -w + 5, 0, -1, 2, w - 4, -1, w - 1, -3);
    a.f(edge[2], -6, 4, 2, 2, w - 3, 0, w - 6, 3, 2, 5);
    a.d(light(frost), -4, 0, 0, 2, 5, 0);
    if (flames) {
      wisp(ring, edge, -w, 0, -3, 0.77);
      wisp(ring, c, w - 3, 1, 1, 0.6);
    } else {
      const dx = Math.round((w + 3) * Math.cos(turn));
      ring.oval(c[3], dx, wave - 4, 2);
      ring.dot(frost, dx, wave - 5);
      a.l(edge[4], w - 5, 2, w + 2, 0, w + 5, -5);
    }
  }
}

function lick(root: Loom, x: number, y: number, tall: number, spread: number, c: Ramp, turn: number) {
  const p = root.offset(x, y).turn(0, 0, turn);
  const sway = p.motion.wind * 3 + Math.sin(p.motion.phase + x * 0.23) * 2;
  const tip = -tall, w = spread;
  p.shape(c[0], c[2], 0, 0, -w, -4, -w - 2, tip * 0.49, -w + 2, tip * 0.3, -w + 1, tip * 0.7, sway - 2, tip,
    sway + 2, tip * 0.62, w - 2, tip * 0.42, w + 2, tip * 0.63, w + 2, -7, w - 2, -1);
  p.fill(c[3], 0, -1, -w + 2, -5, -w + 1, tip * 0.41, -2, tip * 0.29, sway - 2, tip * 0.78,
    sway + 1, tip * 0.51, w - 2, tip * 0.3, w + 1, tip * 0.46, w - 1, -6, 3, -2);
  p.fill(c[4], -2, -2, -4, tip * 0.32, 0, tip * 0.24, sway, tip * 0.58, 4, -6, 1, -2);
  p.line(light(gold[5]), -1, -3, sway, tip * 0.38, 1, -6);
  p.dot(light(c[3]), sway + 3, tip - 1, sway, tip - 4);
}

function furnace(royal: boolean): Art {
  return root => {
    const m = root.motion;
    const c = royal ? iris : red;
    const p = root.offset(46 + m.x, 48 + m.y + m.wind * 2);
    const aureole = p.part('trail', -7).offset(0, -9);
    if (royal) {
      hoop(aureole, 0, 0, 28, 27, gold, 3);
      hoop(aureole, 0, 0, 23, 22, iris, 2, 210, 470);
      for (let j = 0; j < 8; j++) {
        const a = aureole.turn(0, 0, j * 45 + m.phase * 0.125 / rad);
        shard(a, gold, 0, -23, 0, -13, 4);
        stud(a, 0, -26, red);
      }
      for (const d of [-1, 1]) {
        const wing = p.part('plume', -4, d * 0.07).offset(10 * d, -10).turn(0, 0, d * (m.gait * 16 + m.wind * 8));
        for (let j = 0; j < 3; j++)
          lick(wing, j * 5 * d, 9 - j * 5, 26 + j * 7, 6, j === 1 ? iris : flame, d * (83 - j * 23));
      }
    } else {
      for (let i = 0; i < 4; i++)
        lick(aureole, -14 + i * 9, 11, 25 + 5 * (i % 2), 5, red, (i - 1) * 34);
    }
    eddy(p, royal ? iris : flame, royal ? flame : gold, 32, true);
    const body = p.part('torso', 3);
    body.shape(c[0], c[2], -11, -16, -4, -19, 9, -18, 17, -12, 12, -6, 8, 2, 0, 9, -8, 3, -12, -7, -17, -11);
    for (const d of [-1, 1]) {
      const a = nib(body, 0, 0, d < 0);
      a.f(flame[2], 1, -13, 10, -16, 15, -12, 8, -11, 5, -6, 9, -8, 6, 0, 0, 4);
      a.l(flame[4], 2, -11, 9, -13, 11, -12, 7, -10);
      a.l(gold[4], 2, 0, 4, -4, 8, -6);
    }
    if (!m.rear) shard(body, royal ? gold : pearl, 0, 0, 1, -13, 4);
    for (const d of [-1, 1]) {
      const near = d < 0;
      const reach = near ? m.attack(-5, -7, -1, 8, 13, 8, 4, 0) : m.attack(-4, -12, -5, 11, 16, 13, 5, 0);
      const lift = near ? 0 : m.attack(5, 17, 14, 8, 3, 2, 0, 0);
      const x = d * 21 + reach - m.gait * d * 3, y = -4 - lift + (near ? 4 : 0) + m.wind * 4 * d;
      const arm = p.part('sleeve', near ? 7 : 1);
      tube(arm, c, d * 12, -13, d * 19, -5, 6, 4);
      tube(arm, flame, d * 19, -5, x, y, 4, 5);
      const palm = arm.attach('hand', x, y, 2).offset(x, y);
      if (!near) palm.release(0, -6);
      hoop(palm, 0, 2, 7, 3, gold, 2);
      stud(palm, 0, -2, flame, 6);
      palm.aura(0, -10, fireSeed, d);
      lick(palm, 0, -3, 14 + (near ? 0 : lift * 0.35), 4, royal ? red : flame, d * 8 + (near ? 22 : 0) + Math.max(0, reach) * 4);
      if (near && royal) shard(palm, gold, -3, 2, -10, -5, 3);
      if (reach > 7) scatter(palm, 4, -6, flame, 11, 3, m.phase);
    }
    const he = p.offset(m.axial ? 0 : 2, -24).turn(0, 0, m.swing * 4).part('head', 6);
    for (let j = -1; j <= 1; j++) {
      lick(he, j * 8, 2, j ? 19 : 29, 6, j ? red : flame, j * 27 - m.gait * 10);
      if (royal) shard(he, gold, j * 6, 1, j * 7, j ? -18 : -22, 3);
    }
    if (!m.rear) {
      const a = he.part('face', 10);
      const mat = royal ? raven : pearl;
      a.shape(mat[0], mat[2], -11, -6, -4, -9, 1, -7, 10, -9, 12, -2, 8, 6, 2, 12, -6, 8, -10, 1);
      a.fill(mat[3], -9, -4, -3, -8, 3, -5, 2, 9, -4, 6);
      a.line(mat[4], -7, -5, -3, -7, 2, -4, 3, 4);
      for (const d of [-1, 1]) {
        if (d === 1 && m.view === 2) continue;
        const patch = nib(a, m.axial ? 0 : 2, 0, d < 0);
        patch.f(raven[0], 1, 1, 9, -4, 7, 2, 3, 3);
        patch.l(light(royal ? gold[4] : red[2]), 3, 1, 7, -1);
        patch.l(royal ? gold[3] : red[2], 4, 4, 8, 3, 5, 6);
      }
      gem(a, m.axial ? 0 : 2, -6, royal ? red : gold);
    }
    if (royal) p.aura(0, 0, solarOrbit);
  };
}
export const efreet = furnace(true);
export const fireSpirit = furnace(false);

const tide: Face = { hair: sky, portrait: 'tide', cut: 'drift', tone: ice, fringe: 'wisps', tie: mint };

export const waterSpirit: Art = root => {
  const m = root.motion;
  const p = root.offset(46 + m.x, 48 + m.y + 2 * m.wind);
  const head = p.offset(m.axial ? 0 : 3, -24);
  const pool = root.part('trail', -4);
  for (const d of [-1, 1]) pool.aura(46 + 20 * d, 83, splash, d);
  hoop(pool, 46, 84, 23, 4, sky, 2);
  hoop(pool, 46, 83, 17, 5, ice, 2, 30, 189);
  if (!m.rear) locks(head, tide);
  eddy(p, sky, ice, 34);
  const q = p.part('torso', 4);
  q.shape(blue[0], sky[2], -12, -12, -4, -15, -3, -19, 4, -18, 6, -15, 13, -11, 10, -3, 8, 6, 2, 10, -10, 6, -7, -2);
  q.fill(sky[3], -10, -11, -1, -16, 7, -13, 10, -9, 3, -4, 6, 3, -5, 7, -4, 0);
  q.fill(ice[3], -8, -11, -2, -15, 4, -12, 8, -12, -2, -8, -4, -4);
  q.line(frost, -9, -10, -3, -11, 0, -8, 6, -11);
  q.line(ice[4], -6, 5, 0, 2, 7, -3);
  q.dot(frost, -5, -3, 1, -4, 4, 1);
  for (const d of [-1, 1]) {
    const x = 20 * d + m.attack(-6, -9, 0, 13, 11, 8, 2, 0) * (d > 0 ? 1 : -0.5);
    const y = m.wind * d * 3 - m.cast(4, 9, 14, 19, 18, 11, 6, 1) + m.guard(1, 8, 10, 10, 7, 0) * -1;
    const a = p.part('sleeve', d > 0 ? 3 : 7);
    tube(a, sky, 10 * d, -12, 16 * d, 0, 4, 3);
    tube(a, ice, 16 * d, 0, x, y, 3, 2);
    const palm = a.part('hand', 7).offset(x, y);
    const fin = nib(palm, 0, 0, d < 0);
    fin.b(blue[1], sky[3], -2, -2, 0, -7, 3, -4, 9, -8, 6, -2, 3, 1, -1, 2);
    fin.l(ice[4], 2, -2, 4, -3, 7, -6);
    if (m.casting) {
      prayerLight(palm, 2, -4, ice);
      scatter(palm, 1, -6, mint, 11, 4, m.phase);
    }
  }
  if (m.rear) locks(head, tide);
  visage(head, tide);
  tendril(head, sky, -1, 'ringlet');
  const hair = head.part('headdress', 9);
  for (const d of [-1, 1]) {
    const a = nib(hair.turn(d * 10, -4, m.wind * 6 * d), 0, 0, d < 0);
    a.b(blue[0], sky[2], 10, -5, 17, -7, 24, -14, 23, -4, 19, 1, 14, 4);
    a.f(ice[3], 12, -4, 18, -5, 22, -10, 19, -3, 15, 1);
    a.l(frost, 14, -4, 18, -6, 21, -9);
    a.o(ice[3], 23, -16, 2);
    a.d(frost, 23, -17);
    shard(hair, ice, d * 8, -11, d * 4, -11, 3);
  }
  shard(hair, ice, 0, -12, 0, -16, 5);
  hair.line(ice[4], -9, -11, 1, -8, 9, -11);
  stud(hair, 1, -9, sky, 3);
  if (m.striking && m.swing > 0.5) trail(p, [16, -25], [48, -9], [24, 13], 4, ice);
};

export const airSpirit = person({
  hair: mint, portrait: 'airSpirit', cut: 'drift', fringe: 'side', tie: gold, build: 'floating',
  coat: pearl, skirt: jade, accent: jade, trim: gold, sleeve: 'kimono', robe: 'mist', stance: 'leap', hands: [[-19, -2], [19, -6]],
  under({ body, m }) {
    eddy(body, jade, mint, 35);
    body.aura(0, 7, airCurrent);
    const q = body.part('trail', -5).turn(0, 0, m.wind * 4);
    for (const d of [-1, 1]) {
      const a = nib(q, 0, 0, d < 0);
      a.b(jade[0], mint[2], 6, -12, 19, -19, 29, -18, 37, -7, 37, 5, 30, 10, 24, 18, 29, 21, 35, 19, 30, 26, 21, 23, 19, 17, 30, 4, 31, -3, 26, -11, 19, -13, 7, -8);
      a.l(ice[4], 9, -12, 21, -16, 28, -14, 34, -6, 34, 2, 26, 12, 23, 17);
      a.l(mint[3], 23, 21, 29, 23, 32, 21);
    }
  },
  coatDetail({ body }) {
    const p = body.part('skirt', 7);
    for (let i = -2; i <= 2; i++) {
      const a = nib(p.turn(0, 0, i * -18), 0, 0);
      a.b(jade[0], i % 2 ? jade[2] : pearl[3], -4, 2, 3, 2, 6, 12, 1, 17, -5, 14);
      a.l(ice[4], -2, 4, 1, 13, 4, 11);
    }
    gem(p, 0, 2, gold);
  },
  crown({ head, m }) {
    tendril(head, mint, -1, 'wave');
    const p = head.part('headdress', 10).turn(-11, -6, m.wind * 5);
    p.line(gold[3], -12, -8, -2, -12, 11, -10, 14, -8);
    p.line(gold[4], -12, -9, -2, -13, 11, -11);
    shard(p, mint, -11, -7, -10, -4, 3);
    flower(p, -13, -6, pearl);
    flower(p, -9, -11, pearl);
    stud(p, -6, -12, gold);
  },
  props({ right, m }) {
    const q = right.part('blade', 9).turn(0, 0, -18 + m.swing * 38);
    q.shape(jade[0], mint[2], 0, -17, 7, -15, 15, -8, 18, 1, 15, 11, 5, 18, 10, 11, 12, 1, 8, -8);
    q.line(ice[4], 4, -15, 12, -9, 16, 0, 13, 11);
    spark(q, 13, 2, ice[3], 3);
    if (m.striking && m.swing > 0.5) trail(q, [0, -22], [28, -2], [10, 20], 3, mint);
  },
});
