import {
  blue, copper, flame, frost, gold, ice, light, nib, pearl, red, shard, sky, steel,
  stud, trail, tube, type Art, type Loom, type Ramp
} from './ink';
import { featherWings } from './wings';
import { featherCharge, phoenixFeather, phoenixMantle, phoenixTail } from '../aura/fire';

type Bird = 'roc' | 'eagle' | 'phoenix';
interface Plumes { kind: Bird; mantle: Ramp; throat: Ramp; flight: Ramp; eye: Ramp }

function tail(p: Loom, b: Plumes) {
  const { kind, mantle: c, flight: t, eye } = b, m = p.motion;
  const fan = kind === 'phoenix';
  for (let j = -2; j <= 2; j++) {
    const long = fan ? 42 - Math.abs(j) * 6 : 24 - Math.abs(j) * 3;
    const sweep = m.flight ? (fan ? 19 : kind === 'eagle' ? 24 : 15) + 5 * Math.sin(m.phase - j * 0.5) : 0;
    const angle = (m.axial ? 0 : (fan ? 28 : 46) + sweep * m.travel) + j * (m.axial ? 19 : 14) + m.wind * 5 + m.gait * 8;
    const a = p.part('plume', (m.rear ? 4 : -5) + j * 0.51, 0.08, 0.18, [0, 4])
      .turn(0, 4, angle).offset(0, 4);
    const wave = m.wind * 3 - Math.sin(m.phase + j * 0.8) * 4;
    a.shape(c[0], c[2], -4, 0, 4, 0, 6, 12, 3, long * 0.55, wave + 4, long - 7, wave, long, wave - 6, long - 6, -5, long * 0.52);
    a.fill(c[3], -2, 1, 3, 2, 3, 9, 0, long * 0.6, wave + 3, long - 6, wave, long - 2, wave - 3, long - 6);
    a.line(t[3], -1, 0, -2, long * 0.56, wave, long - 4);
    if (fan) {
      a.shape(t[0], t[3], wave, long - 3, wave - 4, long - 7, wave - 1, long - 15, wave + 3, long - 8);
      a.line(t[4], wave - 1, long - 6, wave - 1, long - 11);
      stud(a, wave, long - 8, c);
      a.line(light(gold[4]), wave - 1, long - 2, wave, long);
      if (j % 2 === 0) a.aura(wave, long, phoenixTail, j);
    } else {
      a.line(eye[2], -4, long - 8, wave + 1, long - 4, wave + 3, long - 8);
      a.line(t[4], -3, long - 10, wave, long - 6, wave + 3, long - 10);
    }
  }
}

function talons(p: Loom, b: Plumes, near: boolean) {
  const m = p.motion;
  const d = near ? -1 : 1;
  const reach = m.attack(0, -3, 4, 16, 19, 13, 2, 0);
  const tuck = m.flight ? (b.kind === 'eagle' ? 9 : b.kind === 'roc' ? 6 : 4) * m.travel : 0;
  const x = d * 6 + (m.axial ? 0 : 5 + reach - tuck * 1.5);
  const y = 27 - tuck + (near ? 0 : -5) + m.run(-2, -1, 1, 2, 1, 0, -1, -2) - Math.max(0, reach) * 0.8;
  const a = p.part('leg', near ? 4 : -3);
  tube(a, b.mantle, d * 7, 2, x, 15, 6, 4);
  tube(a, gold, x, 13, x, y - 2, 3, 2);
  for (let i = -1; i <= 1; i++) {
    const claw = a.offset(x + i * 2, y - 3).turn(0, 0, i * 22 - reach);
    claw.shape(copper[0], gold[2], -1, -2, 3, -1, 7, 2, 6, 7, 5, 3, -2, 2);
    claw.line(gold[4], 0, 0, 3, 0, 5, 2);
    claw.line(steel[0], 6, 3, 6, 6);
  }
}

function head(p: Loom, b: Plumes) {
  const { kind, mantle: c, throat: h, eye } = b, m = p.motion;
  const roc = kind === 'roc', fan = kind === 'phoenix';
  const x = m.axial ? 0 : (fan ? 14 : 10) + (m.flight ? (roc ? 5 : 3) * m.travel : 0);
  const y = (fan ? -24 : -19) + m.attack(-4, -5, 1, 9, 11, 6, 3, 0) + (m.flight ? (roc ? 3 : 1) * m.travel - m.y : 0);
  const neck = p.part('mane', m.rear ? -4 : 6, 0, -0.14, [x, y]);
  if (fan) {
    neck.shape(c[0], c[2], -8, 1, -9, -12, x - 8, y - 6, x + 3, y - 5, x + 4, y + 4, 7, -10, 9, 2);
    neck.fill(gold[2], -2, -5, 1, -15, x - 3, y - 1, x + 3, y + 1, 4, -12, 5, -5);
    neck.line(gold[4], 2, -6, 3, -12, x - 1, y + 1);
  }
  const face = neck.offset(x, y).turn(0, 0, m.gait * 4 + m.hit(-4, -10, 1, 0));
  for (let i = 0; i < (m.axial ? 2 : 1); i++) {
    const a = nib(face, 0, 0, i === 1);
    const l = fan ? 31 : roc ? 25 : 16;
    a.b(c[0], c[2], 3, -7, -6, -10, -l, -15, -l + 6, -6, -l - 3, -6, -l + 3, 2, -l, 3, -9, 9, 0, 8);
    a.f(c[3], 2, -8, -l + 2, -13, -l + 10, -4, -l + 2, -5, -l + 9, 1, -8, -1);
    a.l(b.flight[4], 0, -5, -l + 6, -11, -l + 12, -6);
    a.l(c[1], -6, 0, -l + 7, 3, -l + 14, 4);
  }
  face.shape(h[0], h[3], -14, 0, -10, -8, -3, -12, 6, -10, 11, -4, 10, 7, 7, 8, 9, 15, 2, 13, -1, 18, -8, 10, -10, 14, -11, 6, -17, 7);
  face.fill(h[2], -12, 3, -6, 4, 1, 1, 8, 6, 4, 7, 6, 12, 0, 9, -2, 14, -5, 9, -8, 11, -9, 5);
  face.line(h[4], -10, -4, -6, -9, 0, -10, 7, -7);
  if (roc || fan) {
    const crest = face.part('headdress', 9).turn(0, -6, m.wind * 6);
    for (const d of [-1, 0, 1]) shard(crest, d === 0 ? gold : c, d * 4, -7, d * 6 - (m.axial ? 0 : 6), d === 0 ? -17 : -13, 3);
    stud(crest, 0, -8, b.eye, 3);
  }
  if (m.rear) return;
  const a = face.part('face', 10);
  const mid = m.axial ? 0 : m.view === 2 ? 11 : 7;
  for (const d of [-1, 1]) {
    if (!m.axial && d > 0) continue;
    const n = nib(a, mid + d * 5, 0, d > 0);
    n.f(c[0], -8, -5, 2, -1, 1, 3, -5, 2);
    n.l(h[1], -10, -6, 0, -3, 3, -1);
    n.l(h[4], -7, -7, -1, -4, 2, -3);
    if (!m.hurt) n.t(-4, -2, [c[0], eye[2], eye[4], frost], ['000..', '03110', '.1210', '..00.']);
  }
  const beak = nib(a, mid, 1);
  const w = m.axial ? 5 : fan ? 13 : 10;
  const open = m.attack(1, 3, 5, 8, 6, 4, 2, 0);
  beak.b(copper[0], copper[2], -3, 3, 3, 3, w - 1, 5 + open, 1, 8 + open, -3, 7);
  beak.b(copper[0], gold[3], -4, 3, -1, -2, w - 3, 0, w + 1, 4, w - 1, 10, w - 3, 6, 1, 5);
  beak.l(gold[4], -2, 2, 0, -1, w - 3, 1, w, 4);
  beak.d(copper[1], 2, 2, 3, 2);
  if (roc && open > 4) beak.l(light(ice[3]), 4, 7, 16, 11, 11, 14, 23, 16);
}

function raptor(b: Plumes): Art {
  const atTip = b.kind === 'eagle' ? undefined : (pen: Loom, x: number, y: number, d: number, j: number) => {
    if (b.kind === 'roc') {
      if (j === 0 || j === 3) pen.aura(x, y, featherCharge, d * (j === 0 ? 1 : 2));
    } else if (j <= 5) pen.aura(x, y, phoenixFeather, d * (j + 1));
  };
  return root => {
    const m = root.motion, fan = b.kind === 'phoenix';
    const lift = fan ? m.run(0, 1, 2, 3, 0, -2, -3, -2) : b.kind === 'roc' ? m.run(2, 4, 4, -2, -5, -3, -2, 0)
      : m.run(0, 1, 2, 0, -2, -1, 0, 0);
    const y = (fan ? 46 : 54) + m.y + 2 * m.wind + lift + m.attack(1, -3, -6, 0, 4, 1, 0, 0);
    const p = root.offset((m.axial ? 47 : 43) + m.x, y);
    const wings = () => featherWings(p, b.flight, b.mantle, b.eye, fan ? 44 : 48, fan ? -9 : -4, atTip);
    if (!m.rear) { tail(p, b); wings(); }
    else head(p, b);
    talons(p, b, false);
    const a = p.part('mount', 2);
    a.shape(b.mantle[0], b.mantle[2], -18, -6, -9, -14, 9, -17, 18, -6, 16, 4, 10, 14, 0, 19, -9, 16, -15, 10);
    for (let i = -1; i <= 1; i++) {
      const q = nib(a, 4 * i, 0, i < 0);
      const k = i ? b.mantle : b.throat;
      q.b(k[0], k[2], -5, -8, 6, -11, 11, -3, 9, 9, 6, 7, 4, 14, 0, 10, -2, 15, -6, 5);
      q.f(k[3], -4, -5, 3, -7, 8, -4, 7, 3, 4, 2, 2, 9, -2, 4, -4, 8);
      q.l(k[4], -2, -3, 0, 0, 4, -4);
    }
    talons(p, b, true);
    if (m.rear) { wings(); tail(p, b); }
    else head(p, b);
    if (fan) a.aura(0, 12, phoenixMantle);
    if (m.striking && m.frame >= 3 && m.frame <= 4) trail(p, [35, -8], [40, 9], [21, 29], 3, b.eye);
  };
}

export const skyEagle = raptor({ kind: 'eagle', mantle: blue, throat: pearl, flight: steel, eye: sky });
export const thunderbird = raptor({ kind: 'roc', mantle: red, throat: gold, flight: copper, eye: ice });
export const phoenix = raptor({ kind: 'phoenix', mantle: flame, throat: gold, flight: red, eye: gold });
