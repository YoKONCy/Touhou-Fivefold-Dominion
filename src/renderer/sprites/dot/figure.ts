import {
  fist, gem, gold, knot, nib, pearl, shoes, skin, steel, stud, tube,
  type Art, type Loom, type Motion, type Ramp, type XY
} from './ink';
import { type Face, locks, visage } from './heads';
import { walk } from './steps';

type Robe = 'coat' | 'boot' | 'frock' | 'apron' | 'hakama' | 'armor' | 'petals' | 'train' | 'mist' | 'bloom';
type Sleeve = 'puff' | 'long' | 'vambrace' | 'bare' | 'short' | 'kimono';
type Stance = 'high' | 'low' | 'spell' | 'archer' | 'run' | 'leap' | 'bash' | 'thrust' | 'toss' | 'fold';
type Hands = [XY, XY];

interface Clothing {
  coat: Ramp;
  skirt: Ramp;
  accent: Ramp;
  trim?: Ramp;
  sleeves?: Ramp;
  robe: Robe;
  sleeve: Sleeve;
}

// 以腰带为坐标原点。脸以双眼中心为原点，左右手以各自的握点为原点。
export interface Person {
  body: Loom;
  head: Loom;
  left: Loom;
  right: Loom;
  m: Motion;
  lx: number;
  ly: number;
  rx: number;
  ry: number;
  hip: number;
  leftZ: number;
  rightZ: number;
}
type Details = (u: Person) => void;

interface Design extends Face, Clothing {
  stance: Stance;
  hands: Hands;
  build?: 'short' | 'tall' | 'runner' | 'floating' | 'wide';
  step?: 'tabi' | 'boots' | 'hakama' | 'skip';
  gloves?: Ramp;
  movement?: (m: Motion, hands: Hands) => Hands;
  under?: Details;
  back?: Details;
  wings?: Details;
  coatDetail?: Details;
  crown?: Details;
  above?: Details;
  props?: Details;
  handsFree?: boolean;
  drifting?: boolean;
  hop?: boolean;
}

function positions(f: Design, m: Motion): Hands {
  const [[x, y], [u, v]] = f.hands;
  // 投掷先抬肩蓄势再松手，弓着重后拉弦扣，近斩和反手追击走相反的弧。
  const attack = m.striking || m.following || m.close;
  const a = attack ? m.swing : 0, g = m.guarding ? m.swing : 0, c = m.casting ? m.swing : 0;
  const wave = m.gait * (f.build === 'runner' ? 9 : 5);
  let lx = x + wave + g * 7, ly = y - g * 12 - c * 9 - m.breath;
  let rx = u - wave * 0.76 - g * 6 + c * 3, ry = v - g * 9 - c * 14 + m.breath;
  if (m.flight) {
    // 飞行时手臂稳定武器并平衡身体，不做步行的反向摆臂。
    lx -= wave;
    rx += wave * 0.76;
    const drift = Math.sin(m.phase - 0.78);
    switch (m.flight) {
      case 'broom': rx -= 3; ry += 5 + drift; break;
      case 'scarlet': lx -= 4; ly -= 4 + drift * 3; ry += drift; break;
      case 'tengu': lx -= 6; ly += 4; rx += 5; ry -= 7 + drift * 2; break;
      case 'raven': lx -= 5; rx += 4; ly += drift * 4; ry += drift * 3; break;
      case 'imp': lx += 3; ly -= 3; ry += drift * 2; break;
      case 'sprite': lx -= 3; rx += 3; ly -= 4 + drift * 4; ry -= 3 - drift * 3; break;
      case 'faerie': lx -= 6; ly -= 5 - drift; ry -= 8 + drift; break;
      default: ly -= 2 + drift * 2; ry -= 3 - drift;
    }
    lx = x + (lx - x) * m.travel;
    ly = y + (ly - y) * m.travel;
    rx = u + (rx - u) * m.travel;
    ry = v + (ry - v) * m.travel;
  }
  if (attack) {
    switch (m.close ? 'bash' : f.stance) {
      case 'archer': lx += m.attack(-4, -7, -13, -10, -6, -4, -2, 0); ly -= 5 + a * 3; rx += a * 4; ry -= a * 2; break;
      case 'thrust': lx += 7 * a; ly -= 3 * a; rx += 11 * a; ry -= 4 * a; break;
      case 'spell': lx -= 4 * a; ly -= 10 * a; rx += 7 * a; ry -= 8 * a; break;
      case 'toss': lx -= 4 * a; ly += 5 * a; rx += 12 * a; ry += m.attack(-10, -20, -10, -4, 1, 2, 1, 0); break;
      case 'fold': lx += 12 * a; ly -= 6 * a; rx -= 3 * a; ry -= 12 * a; break;
      case 'bash': lx += a * 10; ly -= 6 * a; rx += 10 * a; ry += 4 * a; break;
      case 'low': lx -= 5 * a; ly -= 6 * a; rx += 5 * a; ry -= 13 * a; break;
      case 'leap': lx -= 3 * a; ly -= 13 * a; rx += 3 * a; ry += 15 * a; break;
      case 'run': lx += 10 * a; ly -= 10 * a; rx += 7 * a; ry -= 5 * a; break;
      case 'high': lx -= 6 * a; ly -= 4 * a; rx += 7 * a; ry += 12 * a; break;
    }
    if (m.following) { lx += 12 * (1 + a); ly += 6 * a; rx -= 7; ry += 5; }
  }
  if (m.hurt) { lx += 3; rx -= 4; ry -= 4; }
  const hands: Hands = [[lx, ly], [rx, ry]];
  return f.movement ? f.movement(m, hands) : hands;
}

function legs(p: Loom, body: Loom, f: Design, hip: number) {
  const { skirt, robe } = f, m = p.motion;
  if (robe === 'mist') return;
  if (f.hop) {
    for (const d of [-1, 1]) {
      const q = body.part('leg', d < 0 ? 1 : 3);
      const x = 5 * d, y = 87 - hip - Math.max(0, m.y);
      tube(q, pearl, x, 7, x, y - 4, 4, 3);
      for (let i = 0; i < 4; i++) q.line(steel[2], x - 3, y - 15 + i * 3, x + 3, y - 17 + i * 3);
      shoes(q, x, y, skirt, false, true);
    }
    return;
  }
  if (m.moving && !m.flight && !f.drifting && f.build !== 'floating') {
    walk(p, 45, hip + 6, skirt, f.step ?? (robe === 'hakama' ? 'hakama' : 'boots'));
    return;
  }
  const crouch = f.build === 'runner', floating = f.build === 'floating' || f.drifting;
  for (const d of [-1, 1]) {
    const near = d > 0;
    const spread = (crouch ? 20 : f.build === 'wide' ? 15 : f.build === 'short' ? 8 : 10) * (m.axial ? 0.76 : 1);
    const glide = m.flight === 'broom' || m.flight === 'tengu' || m.flight === 'raven';
    const tuck = m.flight ? (glide ? 15 : m.flight === 'imp' ? 10 : 7) : 0;
    const swing = m.flight ? Math.sin(m.phase - (near ? 0.6 : 1.2)) : 0;
    const stillX = 45 + spread * d + (floating ? (near ? -6 : -11) : 0);
    const stillY = 87 - (near ? 0 : floating ? 11 : 2) - (floating ? m.gait * d * 3 : 0);
    const reach = m.flight ? m.travel : 0;
    const foot = stillX + (45 + spread * d * 0.78 - (m.axial ? 0 : tuck + (near ? 0 : 4) + swing * 2) - stillX) * reach;
    const y = stillY + (87 - tuck * 0.44 - (near ? 1 : 8) + swing * 2 - stillY) * reach;
    const [x, top] = body.point(d * 5, 7);
    const knee = x + (foot - x) * 0.48 + (m.axial ? 0 : near ? 3 : 1) +
      (m.axial ? 0 : tuck * 0.65) * reach + (floating ? 3 * (1 - reach) : 0);
    const v = (top + y) * 0.5;
    const joint = p.part('leg', near ? 1 : -3, 0, d * 0.04);
    const stocking = robe === 'boot' || robe === 'armor' ? skirt : pearl;
    tube(joint, stocking, x, top, knee, v, 4.7, 3.3, near ? 0 : 1);
    tube(joint, stocking, knee, v - 1, foot, y - 4, 3.4, 2.6);
    joint.line(f.accent[1], knee - 3, v + 2, knee, v + 3, knee + 3, v + 2);
    joint.line(f.accent[3], knee - 3, v + 1, knee, v + 2, knee + 3, v + 1);
    shoes(joint, foot, y, skirt, d < 0 && !m.axial, f.step === 'boots' || robe === 'armor');
  }
}

function hem(body: Loom, f: Design, hip: number) {
  const { robe, skirt: c, accent: k, trim: t = gold } = f, m = body.motion;
  if (robe === 'mist') return;
  const long = robe === 'train' || robe === 'hakama';
  const length = (long ? 80 : robe === 'coat' || robe === 'apron' ? 71 : robe === 'boot' ? 62 : 67) - hip;
  const w = robe === 'boot' ? 12 : robe === 'frock' || robe === 'bloom' ? 22 : 18;
  const tilt = m.wind * 4 + m.gait * 6 + m.swing * 3;
  const p = body.turn(0, 1, tilt).part('skirt', 3.4, -0.042);
  const fan = m.moving ? 6 : m.swing * 2;
  const y = length;
  if (robe === 'boot' || robe === 'hakama') {
    for (const d of [-1, 1]) {
      const a = nib(p.part('skirt', d > 0 ? 4 : 2.3), 0, 0, d < 0);
      const x = w + (d < 0 ? fan : 0);
      a.b(c[0], c[2], -1, 0, 9, 0, x - 3, 9, x + 3, y - 3, x, y - 1, 9, y, 2, y - 2, 0, 9);
      a.f(c[1], 3, 4, 7, 10, 9, y - 3, 4, y - 4, 2, 10);
      a.f(c[3], 8, 2, x - 4, 9, x, y - 5, x - 4, y - 6, 8, 11);
      a.l(k[3], 3, y - 4, 9, y - 2, x, y - 4);
      if (long) a.l(c[4], 11, 8, x - 3, y - 7);
    }
    return;
  }
  const l = -w - fan, r = w - fan * 0.45;
  p.shape(c[0], c[1], -9, 0, 8, -2, 13, 6, r, y - 5, r - 3, y - 1, 6, y + 2, -4, y + 2, l + 3, y - 1, l, y - 5, -13, 6);
  p.fill(c[2], -8, 1, 7, 0, 11, 8, r - 3, y - 5, 7, y - 2, 2, 9, 1, y, -7, y, -10, y - 5, l + 3, y - 5, -12, 9);
  if (robe === 'armor') {
    for (let j = 0; j < 3; j++) {
      const top = j * 5 + 1;
      for (const d of [-1, 0, 1]) {
        const a = nib(p, d * (8 + 2 * j), top);
        a.b(c[0], c[2], -4, 0, 4, 0, 6, 5, 0, 6, -5, 5);
        a.l(c[3], -3, 1, 3, 1);
        a.l(t[2], -4, 4, 1, 5, 4, 4);
        a.d(k[3], -2, 2, 2, 2);
      }
    }
    return;
  }
  if (robe === 'petals' || robe === 'bloom') {
    for (const d of [-2, 2, -1, 1, 0]) {
      const a = nib(p.part('skirt', 5.3 - Math.abs(d) * 0.77), d * 3, 1, d < 0);
      const x = Math.abs(d) * 6 + (d < 0 ? fan : -fan), v = y - Math.abs(d) * 2;
      const col = robe === 'bloom' && Math.abs(d) === 1 ? k : c;
      a.b(col[0], col[2], -3, 1, 3, 0, x + 6, v - 7, x + 3, v - 2, x, v + 2, x - 5, v - 4);
      a.f(col[3], -1, 3, 2, 2, x + 4, v - 6, x, v - 1, x - 2, v - 4);
      a.l(col[4], 0, 4, x, v - 6);
      a.d(t[4], x, v - 2);
    }
    return;
  }
  for (const d of [-2, -1, 0, 1, 2]) {
    const x = d * (w - 4) * 0.45 - fan;
    p.fill(c[3], d * 3, 3, x + 4, y - 6, x, y - 4, x - 2, y - 7);
    p.line(c[1], d * 3 - 2, 6, x - 3, y - 5);
  }
  const edge = robe === 'frock' || robe === 'apron' ? pearl : t;
  p.line(edge[2], l + 1, y - 5, -5, y - 2, 6, y - 2, r - 2, y - 6);
  p.line(edge[4], l + 2, y - 4, -6, y - 1, 5, y - 1, 13, y - 3);
  if (robe === 'frock' || robe === 'apron') {
    for (let i = -3; i <= 3; i++) {
      const x = i * 5 - fan, v = y + 1 - Math.abs(i);
      p.line(edge[3], x - 2, v - 2, x, v, x + 2, v - 1);
    }
  }
  if (m.rear) return;
  if (robe === 'apron') {
    const apron = p.part('skirt', 5.8);
    apron.shape(pearl[0], pearl[3], -6, 0, 7, 0, 11, y - 9, 7, y - 5, -4, y - 4, -10, y - 7);
    apron.fill(pearl[4], -4, 2, 3, 1, -2, y - 7, -7, y - 9);
    apron.line(pearl[1], -6, y - 9, 0, y - 7, 9, y - 10);
    apron.line(k[3], -3, 4, -5, 9, 0, 10, 4, 9, 4, 4);
  } else if (robe === 'coat' || robe === 'train') {
    p.shape(k[0], k[2], -4, 0, 4, 0, 7, y - 6, 2, y, -4, y - 4, -7, y - 8);
    p.line(t[3], 2, 3, 4, y - 7, 2, y - 4, -2, y - 7);
    p.line(k[4], -2, 5, -4, y - 10);
  }
}

function bodice(p: Loom, f: Design) {
  const { coat: c, accent: k, trim: t = gold, robe } = f, m = p.motion;
  const w = m.view === 2 ? 8 : f.build === 'wide' ? 13 : 10;
  const u = m.axial ? 0 : m.view === 2 ? 5 : 2;
  p.shape(c[0], c[2], -w, -10, -6, -15, 5, -15, w, -10, w - 2, -1, w, 3, 3, 6, -7, 5, -w, 3, -w + 2, -2);
  p.fill(c[1], -w, -9, -5, -12, -5, -6, -2, -1, -6, 3, -8, 0);
  p.fill(c[3], -4, -13, 3, -14, w - 1, -9, w - 3, -4, 2, -7, -2, -5);
  p.line(c[4], -4, -12, 1, -11, 3, -10);
  if (m.rear) {
    p.line(c[1], -u, -13, -u, -2);
    p.line(t[3], -w + 1, -9, -u, -6, w - 1, -9);
    p.line(t[2], -w + 1, -8, -u, -4, w - 1, -8);
    gem(p, -u, -7, k);
  } else {
    p.shape(k[0], k[2], -6, -15, 4, -14, 7, -12, u, -4, -5, -10);
    p.line(t[3], -6, -14, u, -5, 6, -13);
    p.line(t[4], -5, -14, u, -7);
    if (robe === 'armor' || f.sleeve === 'vambrace') {
      p.shape(c[0], c[3], -w, -10, -4, -10, u, -6, w - 3, -10, w, -9, w - 1, -5, u, -2, -w + 1, -5);
      p.line(t[2], -w, -8, u, -4, w, -9);
      p.line(c[4], -w + 2, -9, -3, -8);
      stud(p, u, -5, k);
    } else if (f.sleeve === 'kimono' || robe === 'hakama') {
      p.line(k[1], 7, -13, -5, -1); p.line(t[4], 8, -13, -4, -1);
      p.line(k[4], 7, -11, -3, -1);
    } else knot(p, u, -8, k);
  }
  const belt = p.part('ribbon', 6.3);
  belt.shape(k[0], k[2], -9, -2, 8, -2, 9, 2, 1, 4, -9, 2);
  belt.line(k[4], -8, -1, 2, 0, 7, -1);
  belt.line(t[3], -8, 1, 0, 2, 8, 1);
  if (m.rear) knot(belt, -u, 1, k); else stud(belt, u, 1, t);
}

function sleeve(body: Loom, f: Design, sign: number, x: number, y: number, z: number) {
  const m = body.motion;
  const ax = sign * (m.view === 2 ? 4 : f.build === 'wide' ? 11 : 9), ay = -11;
  const x0 = Math.round((ax + x) / 2 + sign * 2), y0 = Math.round((ay + y) / 2 + 3 - m.swing);
  const { sleeve, sleeves: c = f.coat, accent: k, trim: t = gold, tone: s = skin } = f;
  const p = body.part('sleeve', z - 1.8, sign * 0.08, 0.02, [x0, y0]);
  const open = sleeve === 'bare' || sleeve === 'short' || sleeve === 'puff';
  tube(p, sleeve === 'bare' ? s : c, ax, ay, x0, y0, open ? 3.4 : 4.8, 3.6);
  tube(p, open ? s : c, x0, y0, x, y, 3.6, 2.4);
  if (sleeve === 'puff' || sleeve === 'short') {
    const a = nib(p, ax, ay, sign > 0);
    a.b(c[0], c[2], 3, -2, -2, -4, -6, -2, -8, 3, -6, 7, -1, 8, 2, 5);
    a.f(c[3], 1, -2, -4, -1, -6, 3, -3, 4, 0, 2);
    a.l(c[4], -1, -2, -4, 0, -5, 2);
    a.l(k[3], -6, 5, -3, 6, 0, 5);
    if (sleeve === 'puff') a.l(pearl[4], -7, 5, -6, 7, -4, 6, -2, 8, 0, 6);
  } else if (sleeve === 'long' || sleeve === 'kimono') {
    const bottom = y0 + (sleeve === 'kimono' ? 19 : 13) + Math.round(m.wind * 3);
    const tuck = x0 - sign * 4;
    p.shape(c[0], c[2], ax - 3 * sign, ay, ax + 3 * sign, ay - 2, x + 2 * sign, y - 4, x, y + 7, x0 + 5 * sign, bottom, tuck, bottom - 3, ax, ay + 6);
    p.fill(c[3], ax, ay - 2, x, y - 3, x - sign, y + 4, x0 + 3 * sign, bottom - 3, x0, y0 + 2);
    p.line(c[4], ax, ay - 1, x0, y0 - 3, x - sign, y - 3);
    p.line(k[1], x - sign, y - 3, x - 2 * sign, y + 5, x0 + 4 * sign, bottom - 3, tuck, bottom - 5);
    p.line(k[3], x - 2 * sign, y - 3, x - 3 * sign, y + 6, x0 + 3 * sign, bottom - 4);
    p.dot(t[3], x0, bottom - 6, x0 + sign, bottom - 7, x0, bottom - 8);
  } else if (sleeve === 'vambrace') {
    const a = nib(p, ax, ay, sign > 0);
    a.b(c[0], c[2], 3, -4, -4, -5, -9, 0, -10, 5, -3, 4, 2, 6);
    a.l(t[2], 2, -4, -4, -4, -8, 0, -8, 3);
    a.l(t[4], 0, -4, -4, -4, -6, -2);
    a.l(c[4], -3, -2, -5, 1, -2, 1);
    tube(p, c, x0, y0, x, y, 4, 3);
    stud(p, x0, y0, k);
  }
  stud(p, x - sign * 2, y, k);
}

function mitten(p: Loom, glove: Ramp, left: boolean) {
  nib(p, 0, 0, left).t(-3, -3, glove, ['..0000.', '.044430', '0333330', '0321310', '.132210', '..1100.']);
}

export function person(f: Design): Art {
  return p => {
    const m = p.motion, runner = f.build === 'runner', small = f.build === 'short', floating = f.build === 'floating';
    const hip = small ? 54 : runner ? 53 : f.build === 'tall' || floating ? 46 : 49;
    const reach = m.axial ? 0.17 : m.view === 2 ? 1 : 0.83;
    const shift = Math.round(m.x * reach * 0.76 + m.gait * 1.4);
    const hop = f.hop ? m.run(0, -5, -8, -4, -1, -6, -8, -3) : floating ? Math.round(m.wind * 2) : f.stance === 'leap' ? m.attack(2, 4, -5, -7, -1, 2, 1, 0) : 0;
    const body = p.part('torso').offset(45 + shift, hip + m.y + hop);
    const lean = runner ? (m.moving || m.striking ? 6 : 3) : 2;
    const head = body.offset(Math.round((m.axial ? 0 : lean) + m.x * reach * 0.32), -25 + Math.round(m.swing * 1.5));
    const [[a, b], [c, d]] = positions(f, m);
    const lx = Math.round(a * (m.view === 2 ? 0.79 : 1)), ly = Math.round(b);
    const rx = Math.round(c * (m.axial ? 0.86 : 1)), ry = Math.round(d);
    const leftZ = m.rear ? 2.1 : 7.9 + m.swing * 1.1;
    const rightZ = m.rear ? 1.2 - m.swing * 2 : 5.4 + (m.axial ? 5.4 : 2.5) * m.swing;
    const left = body.offset(lx, ly).part('hand', leftZ + 1.4), right = body.offset(rx, ry).part('hand', rightZ + 1.4);
    // 默认为掌心施术，后画的法器可以把起点移到杖尖、镜心或符纸上。
    if (m.casting) right.release(0, -3);
    const u = { body, head, m, left, right, lx, ly, rx, ry, hip, leftZ, rightZ };
    f.under?.(u);
    if (!m.rear) {
      f.back?.(u);
      f.wings?.(u);
    }
    if (!m.rear) locks(head, f);
    const equipment = () => {
      f.props?.(u);
      if (!f.handsFree) {
        const glove = f.gloves ?? f.tone;
        if (glove) { mitten(left, glove, true); mitten(right, glove, false); }
        else { fist(left, 0, 0); fist(right, 0, 0, true); }
      }
      f.above?.(u);
    };
    legs(p, body, f, hip);
    // 从背后看，盾面和双手在躯干前方，背具压住衣服，后发则搭在背具上。
    if (m.rear) {
      sleeve(body, f, 1, rx, ry, rightZ);
      sleeve(body, f, -1, lx, ly, leftZ);
      equipment();
    }
    hem(body, f, hip);
    if (!m.rear) sleeve(body, f, 1, rx, ry, rightZ);
    bodice(body, f);
    f.coatDetail?.(u);
    if (m.rear) {
      f.back?.(u);
      f.wings?.(u);
      locks(head, f);
    } else sleeve(body, f, -1, lx, ly, leftZ);
    visage(head, f);
    f.crown?.(u);
    if (!m.rear) equipment();
  };
}

export function cloak({ body, m }: Person, c: Ramp, lining: Ramp = gold, length = 26, torn = false) {
  const p = body.turn(0, -13, m.wind * 7 + 17 * m.travel + m.swing * 4)
    .part('skirt', m.rear ? 6.2 : -6.4, 0.06, 0, [0, -13]);
  const u = m.axial ? -18 : -29, y = length, w = m.axial ? 18 : 10;
  p.shape(c[0], c[1], -7, -14, 6, -14, 11, -7, w, y - 3, 3, y - 8, -8, y - 2, torn ? -10 : -13, y - 8, u + 4, y, u - 3, y - 2,
    torn ? u + 6 : u + 3, y - 8, u - 7, y - 11, -19, 1, -14, -9);
  p.fill(c[2], -7, -13, 4, -13, 9, -7, w - 3, y - 8, 3, y - 14, -6, y - 6, -10, y - 10, u + 2, y - 4, u + 7, y - 10, -13, -1);
  p.fill(c[3], -7, -11, -3, -11, -10, 2, u + 9, y - 11, -17, 2);
  p.line(c[3], 4, -9, -2, 4, -4, y - 10);
  p.line(lining[2], -13, -9, -19, 3, u - 4, y - 11, u + 7, y - 8, u, y - 2);
  p.line(lining[4], -14, -6, -18, 3, u, y - 11);
  if (m.rear) {
    p.line(lining[2], -9, -4, 0, 4, 6, -4);
    gem(p, 0, 2, lining);
  }
}

export function scarf({ body, m }: Person, c: Ramp) {
  const p = body.part('ribbon', 8);
  p.shape(c[0], c[2], -9, -15, 4, -14, 9, -16, 8, -11, 3, -8, -6, -11);
  p.line(c[4], -6, -14, -2, -12, 4, -12);
  const t = body.turn(-9, -13, 7 * m.wind + 5 * m.gait).part('trail', m.rear ? 6 : -2, 0.08);
  t.shape(c[0], c[2], -7, -15, -22, -20, -34, -17, -43, -22, -38, -15, -42, -13, -31, -10, -21, -14, -7, -11);
  t.line(c[4], -12, -15, -22, -18, -31, -15, -37, -16);
  t.line(c[1], -10, -13, -22, -16, -30, -12, -37, -14);
}

export function trimMail({ body, m }: Person, color = steel, trim = gold) {
  const a = body.part('mail', 6.8);
  for (let i = 0; i < 3; i++) {
    const y = i * 3 - 9;
    a.line(color[0], -8, y, 1, y + 3, 8, y);
    a.line(color[3], -7, y - 1, 1, y + 2, 7, y - 1);
  }
  a.line(trim[2], 1, -11, 1, -3);
  if (!m.rear) stud(a, 1, -8, trim);
}
