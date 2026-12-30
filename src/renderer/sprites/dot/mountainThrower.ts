import {
  bark, chain, copper, dusk, flame, gold, hoop, light, nib, palette, pearl, raven,
  red, scatter, soot, steel, stud, trail, tube, wheat, type Art, type Loom,
} from './ink';

const skin = palette('65203d a62e40 d9443b f76a48 ffa56c ffd798');

// 大力鬼的双角短而内弯。白发梳成一束，耳边留两绺卷发，背面也能和鬼王的放射状鬃毛分开。
function hair(h: Loom) {
  const m = h.motion;
  const q = h.part('mane', m.rear ? 10 : 2);
  const knot = q.offset(m.axial ? 0 : -7, -15).turn(0, 0, -8 + m.wind * 9);
  knot.shape(pearl[0], pearl[2], -8, 2, -10, -2, -8, -6, -5, -7, -2, -9, 4, -8, 8, -5, 9, -1, 5, 3, 0, 5);
  knot.fill(pearl[3], -8, -2, -7, -5, -3, -6, -1, -8, 4, -7, 7, -4, 4, -1, -2, -3, -5, -1);
  knot.line(pearl[4], -6, -4, -3, -6, 2, -6, 5, -4);
  knot.line(pearl[1], 1, -7, -2, -5, -3, -2);
  knot.line(copper[0], -5, 0, 4, -1, 6, 2, -5, 3);
  knot.line(wheat[3], -4, 1, 4, 0);
  q.shape(pearl[0], pearl[2], -16, -5, -14, -11, -9, -15, 0, -16, 10, -14, 15, -9, 16, -4, 15, 2,
    18, 6, 14, 6, 15, 10, 10, 13, 6, 12, 2, 16, -3, 14, -8, 15, -13, 12, -17, 10, -16, 6, -20, 5, -17, 1);
  for (const d of [-1, 1]) {
    const a = nib(q, 0, 0, d < 0);
    a.f(pearl[3], 0, -15, 8, -14, 13, -10, 15, -6, 14, -1, 11, 3, 12, -3, 10, -7, 8, -4, 3, -6, 0, -4);
    a.l(pearl[4], 2, -14, 7, -12, 10, -8);
    a.f(pearl[1], 4, 10, 9, 9, 13, 5, 12, 9, 14, 9, 10, 12, 7, 11);
    a.l(pearl[3], 12, 3, 14, 5, 16, 5);
    if (m.rear) {
      a.l(pearl[2], 3, -13, 6, -9, 7, -5, 6, 0);
      a.l(pearl[3], 3, -1, 5, 1, 9, 0, 11, -3);
      a.l(pearl[1], 1, 4, 5, 6, 9, 4);
    }
  }
}

function horn(h: Loom, d: number, far: boolean) {
  const a = nib(h.part('headdress', far ? 1 : 12), d * (far ? 8 : 11), -9, d < 0);
  a.b(bark[0], wheat[2], -3, 1, -1, -3, 3, -5, 5, -10, 7, -6, 7, -2, 4, 1, 0, 3);
  a.f(wheat[4], -1, 0, 1, -3, 4, -5, 5, -8, 6, -4, 4, -1, 2, 0);
  a.l(pearl[4], 1, -2, 4, -5, 5, -8);
  a.l(copper[1], -2, -2, 1, 2);
}

// 粗眉外梢下垂，眼尾藏在鼓起的脸颊里。胡子绕开嘴角，露一对朝上的小牙。
function smile(h: Loom) {
  const m = h.motion, profile = m.view === 2;
  const f = h.part('face', 11).offset(profile ? 8 : m.axial ? 0 : 2, 0);
  const effort = (m.striking || m.close) && m.frame >= 1 && m.frame <= 4;
  const beard = f.part('fringe', 11.6).turn(0, 5, m.wind * 5);
  beard.shape(pearl[0], pearl[2], -13, 3, -9, 5, -4, 7, 1, 6, 7, 5, 11, 3, 11, 10,
    8, 14, 5, 14, 2, 18, -2, 17, -4, 19, -7, 15, -12, 14, -11, 11, -14, 9);
  beard.fill(pearl[3], -12, 5, -5, 8, 6, 6, 10, 5, 9, 10, 6, 13, 5, 11, 2, 16, -2, 14, -4, 16, -7, 12, -10, 11);
  beard.line(pearl[4], -10, 7, -8, 10, -5, 11, -4, 13);
  beard.line(pearl[4], 3, 11, 2, 14);
  beard.line(pearl[1], -12, 9, -8, 12, -6, 12);
  for (const d of [-1, 1]) {
    if (profile && d > 0) continue;
    const a = nib(f, 0, 0, d < 0);
    a.b(skin[0], pearl[3], 2, -4, 3, -6, 6, -6, 9, -4, 10, -2, 7, -3, 5, -4);
    a.l(pearl[4], 3, -5, 6, -5, 9, -3);
    if (m.hurt) a.l(soot[0], 8, -1, 4, 1, 8, 2);
    else if (m.pose.blink) a.l(soot[0], 3, 0, 5, 1, 8, 0);
    else if (effort) {
      a.l(soot[0], 3, 0, 6, -1, 8, 0);
      a.o(soot[0], 5, 0, 1, 1);
      a.d(wheat[4], 5, 0);
    } else {
      a.l(soot[0], 3, 1, 4, -1, 6, -1, 8, 1);
      a.l(soot[0], 4, 0, 6, 0, 7, 1);
    }
    a.l(skin[4], 4, 2, 7, 2);
    a.l(red[2], 6, 3, 9, 2);
    a.d(skin[4], 9, 1, 7, 3);
  }
  const mouth = f.part('face', 12.1).offset(profile ? 1 : 0, 0);
  if (!m.hurt) {
    const open = effort ? 2 : 0;
    mouth.shape(skin[0], dusk[0], -6, 6, -3, 7, 3, 7, 6, 6, 4, 9 + open, 1, 11 + open, -2, 11 + open, -5, 9 + open);
    mouth.line(dusk[4], -2, 10 + open, 0, 9 + open, 3, 10 + open);
    for (const d of [-1, 1]) {
      if (profile && d === 1) continue;
      const tusk = nib(mouth, 0, 0, d < 0);
      tusk.f(wheat[4], 4, 8, 6, 5, 6, 8);
      tusk.d(pearl[4], 6, 6);
    }
  } else mouth.line(skin[0], -4, 8, -1, 7, 3, 8);
  mouth.oval(skin[1], 0, 4, 3, 2);
  mouth.oval(skin[3], 0, 3, 3, 2);
  mouth.line(skin[5], -1, 2, 1, 2);
}

function head(p: Loom) {
  const m = p.motion;
  const x = (m.axial ? 0 : m.view === 2 ? 6 : 3) + m.attack(1, 2, -1, -2, 0, 0, 0, 0);
  const h = p.part('head', 8).offset(x, -24 + m.wind * 0.6)
    .turn(0, 0, 3 + m.attack(-3, -8, -5, 6, 8, 4, 2, 0) + m.hit(-9, -6, 3, 1));
  if (m.view === 2) horn(h, 1, true);
  hair(h);
  if (!m.rear) {
    h.shape(skin[0], skin[2], -13, -4, -9, -11, 1, -12, 11, -9, 14, -4, 14, 4,
      10, 10, 4, 13, -4, 13, -11, 9, -14, 3);
    h.fill(skin[3], -10, -4, -6, -8, 6, -10, 12, -7, 13, 1, 11, 5, 7, 6, 2, 8, -6, 6, -10, 2);
    const fore = h.part('fringe', 10);
    fore.shape(pearl[0], pearl[3], -14, -6, -12, -10, -7, -14, 0, -13, 5, -15, 10, -13,
      14, -9, 13, -5, 9, -9, 4, -8, -1, -10, -6, -8, -9, -9, -11, -4, -12, 1, -14, -2);
    fore.line(pearl[4], -11, -9, -7, -12, -2, -12, 2, -10, 6, -12, 10, -11);
    fore.line(pearl[2], -13, -4, -11, -9, -8, -10);
    smile(h);
  }
  for (const d of [-1, 1]) {
    if (m.view === 2 && d > 0) continue;
    const side = h.part('fringe', 12);
    const a = nib(side, 0, 0, d < 0);
    a.b(skin[0], skin[3], 12, 0, 18, -3, 17, 2, 14, 5, 12, 4);
    a.l(skin[1], 14, 2, 16, 0);
    hoop(side, 15 * d, 5, 2, 3, gold);
    horn(h, d, false);
  }
}

// 步子短、重心低，裤脚扎在绑腿里。脚底和其他步兵共用同一个落点。
function stance(root: Loom, p: Loom) {
  const m = root.motion;
  for (const d of [-1, 1]) {
    const q = root.part('leg', d > 0 ? 3 : 0);
    const [x, y] = p.point(d * 8, 7);
    const stride = m.gait * d;
    const foot = 49 + d * (m.axial ? 15 : 17) + stride * 10;
    const end = 88 - (d < 0 ? 1 : 0) - (stride > 0 ? m.pose.stepLift : 0);
    const knee = foot + d * (2 + m.guard(0, 1, 3, 2, 1, 0)) + m.x * 0.35;
    const mid = (y + end) / 2 - Math.max(0, stride) * 3;
    tube(q, skin, knee, mid, foot, end - 5, 6, 5);
    tube(q, raven, x, y, knee, mid - 1, 10, 9);
    q.oval(raven[0], knee, mid - 2, 9, 6);
    q.oval(raven[2], knee, mid - 3, 8, 5);
    q.line(raven[3], knee - 7, mid - 3, knee - 4, mid - 6, knee - 1, mid - 6);
    q.line(raven[1], knee - 5, mid - 1, knee + 1, mid - 3, knee + 5, mid - 2);
    tube(q, bark, knee, mid + 2, foot, end - 5, 6, 5);
    q.line(wheat[3], knee - 5, mid + 2, knee, mid + 4, knee + 6, mid + 2);
    q.line(wheat[2], foot - 4, end - 8, foot + 4, end - 6);
    const a = nib(q, foot, end, m.axial && d < 0);
    a.b(skin[0], skin[2], -5, -4, 0, -6, 7, -5, 10, -2, 9, 0, -6, 0);
    a.f(skin[3], -3, -4, 0, -5, 6, -4, 8, -2, 1, -2);
    a.l(bark[0], -6, -1, -5, 1, 9, 1, 10, -1);
    a.l(wheat[3], -5, 0, 8, 0);
    a.l(wheat[4], 0, -5, 3, -4, 6, -1);
  }
}

function body(p: Loom) {
  const chest = p.part('torso', 5);
  chest.shape(skin[0], skin[2], -22, -10, -19, -16, -8, -20, 7, -20, 17, -16, 23, -10,
    21, 1, 19, 7, 14, 12, 5, 14, -8, 13, -16, 10, -21, 4);
  chest.fill(skin[1], -20, -8, -14, -9, -12, -3, -10, 5, -3, 9, 9, 11, -4, 12, -16, 8, -19, 3);
  chest.fill(skin[3], -8, -9, 5, -15, 15, -12, 19, -6, 18, 1, 14, 7, 6, 9, -3, 8, -10, 4, -11, -2);
  chest.line(skin[4], 9, -8, 14, -7, 16, -4);
  if (!p.motion.rear) {
    chest.line(skin[1], 4, -5, 9, -3, 16, -5);
    chest.line(skin[4], 0, 1, 4, 0, 9, 1);
    chest.line(skin[1], 3, 6, 5, 6);
  }
  const belt = p.part('skirt', 7);
  belt.shape(soot[0], raven[2], -17, 6, -3, 9, 16, 7, 19, 17, 8, 20, -2, 18, -15, 20, -20, 15);
  const hide = belt.turn(0, 10, p.motion.gait * 7);
  hide.shape(bark[0], wheat[2], -13, 9, 6, 10, 15, 9, 14, 17, 9, 16, 9, 20, 4, 19, 0, 23, -5, 18, -10, 19);
  hide.fill(wheat[3], -10, 11, 11, 11, 8, 16, 4, 15, 0, 20, -5, 16, -8, 17);
  hide.fill(soot[1], -10, 12, -7, 12, -4, 17, -9, 15);
  hide.fill(soot[1], -3, 11, 1, 12, 1, 18);
  hide.fill(soot[1], 6, 12, 11, 12, 4, 16);
  belt.shape(dusk[0], red[1], -18, 5, -7, 8, 5, 9, 17, 5, 16, 10, 6, 13, -8, 12, -16, 10);
  belt.line(red[3], -16, 7, -6, 10, 5, 10, 15, 7);
  belt.line(wheat[3], -16, 9, -5, 11, 4, 11, 15, 8);
  stud(belt, -9, 10, gold, 4);
  const strap = p.part('ribbon', 8);
  if (p.motion.rear) {
    chain(strap, -16, -14, 12, 9, 2);
    stud(strap, 0, 1, copper, 4);
  } else {
    chain(strap, 16, -15, -9, 9, 3);
    stud(strap, 2, 1, copper, 4);
    stud(strap, 2, 1, gold);
  }
}

// 托石手贴着岩面下缘，手指盖在石头前。出手点和裂纹中心取同一个关节。
function boulder(p: Loom) {
  const r = p.part('mount', 6, -0.09);
  r.shape(soot[0], soot[2], -16, -4, -10, -12, -5, -13, 3, -16, 12, -11, 16, -5, 15, 4, 9, 11,
    3, 13, -9, 11, -15, 6);
  r.fill(soot[3], -15, -4, -9, -11, 2, -14, -1, -7, -7, -2, -12, 0);
  r.fill(soot[4], -10, -9, -4, -12, -7, -7, -12, -5);
  r.fill(soot[3], 3, -14, 11, -10, 14, -5, 5, -7, 0, -6);
  r.fill(soot[1], 6, -5, 15, -3, 14, 3, 11, 7, 7, 3, 1, 4);
  r.fill(raven[1], -13, 4, -5, 3, -2, 6, 8, 5, 10, 9, 2, 12, -9, 10);
  r.line(steel[3], -12, -7, -9, -11, -4, -12);
  r.line(steel[2], 3, -14, 8, -11, 10, -8);
  r.line(flame[2], -15, 3, -9, 0, -4, 1, 1, -5, 8, -4, 13, -7);
  r.line(flame[3], -10, 1, -5, 2, 1, -4, 7, -3);
  r.line(flame[3], -4, 1, 0, 4, -1, 8);
  r.line(light(gold[4]), -5, 1, -3, 1, 0, -3, 3, -4);
  r.dot(light(gold[3]), -11, 1, 0, 5, 9, -4);
}

function grip(p: Loom, open: boolean) {
  const n = nib(p, 0, 0);
  n.b(skin[0], skin[2], -7, 2, -8, -2, -5, -5, 2, -6, 7, -2, 6, 3, 2, 5, -4, 5);
  n.f(skin[3], -5, -3, 1, -5, 5, -2, 2, 2, -4, 3);
  for (let j = 0; j < 4; j++) {
    const x = -6 + 3 * j, tip = x + (open ? j - 1 : 1);
    const y = (open ? -8 : -5) - (j === 1 || j === 2 ? 2 : 0);
    n.b(skin[0], skin[3], x - 1, -1, tip - 1, y + 1, tip + 1, y, tip + 2, y + 1, x + 1, -1);
    n.l(skin[4], tip, y + 1, tip + 1, y + 1);
  }
  n.b(skin[1], skin[3], 2, 2, 5, -2, 8, -3, 8, 0, 5, 3);
  n.l(skin[4], 5, -1, 7, -2);
}

function arm(p: Loom, carrying: boolean) {
  const m = p.motion, d = carrying ? -1 : 1;
  const lift = m.guard(0, 3, 6, 6, 3, 0);
  const sx = 17 * d, sy = -11;
  const x = carrying
    ? -30 + m.attack(-3, 4, 42, 57, 59, 43, 16, 0) + m.melee(-2, 0, 6, 12, 10, 6, 2, 0) + m.gait * 2 + lift
    : 19 + m.melee(2, 6, 15, 23, 25, 18, 6, 0) + m.attack(2, 10, 14, 11, 5, 2, 0, 0) - m.gait * 4 - lift;
  const y = carrying
    ? -14 + m.attack(3, -11, -26, -11, 5, 14, 9, 0) + m.melee(6, 15, 20, 18, 17, 15, 9, 1) - lift + m.wind
    : 7 + m.melee(-2, -6, -15, -17, -15, -6, 0, 0) + m.attack(-1, -6, -7, -3, 0, 1, 0, 0) - lift * 2.4;
  const ex = carrying ? -30 + m.attack(-1, -3, 19, 34, 37, 23, 7, 0) : (x + 13) * 0.5 + 11;
  const ey = carrying ? 3 + m.attack(0, -12, -32, -26, -14, -6, 2, 0) - lift : 1 + Math.min(0, y) * 0.75;
  const z = carrying && m.striking ? 1 : m.rear ? 2 : 7;
  const q = p.part('sleeve', z);
  tube(q, skin, sx, sy, ex, ey, 9, 7);
  q.oval(skin[0], ex, ey, 7, 7);
  q.oval(skin[2], ex, ey, 6, 6);
  tube(q, skin, ex, ey, x, y, 8, 5);
  const a = nib(q, sx, sy, d < 0);
  a.b(skin[0], skin[2], -2, -4, 3, -6, 8, -5, 11, 0, 10, 6, 4, 9, 0, 7);
  a.f(skin[3], 0, -3, 4, -5, 8, -3, 9, 1, 7, 5, 2, 4, 0, 2);
  a.l(skin[4], 2, -3, 6, -3, 8, 0);
  if (!carrying) {
    const plate = nib(q.part('mail', z + 1), sx, sy);
    plate.b(soot[0], soot[2], -5, -5, -1, -10, 5, -10, 11, -6, 14, 2, 8, 0, 2, 0, -3, 3);
    plate.l(gold[3], -3, -4, 0, -8, 4, -8, 9, -5, 12, 0);
    plate.l(copper[2], -2, 1, 4, -2, 10, -1);
    plate.b(bark[0], wheat[4], 2, -6, 7, -13, 8, -8, 6, -5);
    plate.d(gold[4], 0, -4, 9, -3);
  }
  const band = q.attach('mail', x, y, 0.6).offset(x, y)
    .turn(0, 0, Math.atan2(ey - y, ex - x) * 180 / Math.PI);
  tube(band, soot, 3, 0, 10, 0, 5, 6);
  band.line(wheat[3], 4, -5, 5, -1, 5, 2, 4, 5);
  band.line(copper[3], 9, -6, 10, -1, 9, 6);
  stud(band, 7, -1, gold, 2);

  const released = m.striking && m.frame >= 2 && m.frame < 7;
  const held = carrying && !m.close && !released;
  const palm = q.part('hand', z + 2).offset(x, y);
  if (carrying) {
    const rock = palm.offset(0, -12);
    rock.release(0, 0);
    if (held) boulder(rock.turn(0, 0, -7 + m.wind * 5));
  }
  const spread = carrying && m.striking && m.frame >= 2 && m.frame <= 4;
  const angle = held ? -5 : spread ? [0, 0, 27, 65, 97][m.frame] : carrying ? -30 : 35 + m.melee(0, 6, 22, 46, 49, 25, 8, 0);
  grip(palm.turn(0, 0, angle), spread);
}

export const thrower: Art = root => {
  const m = root.motion;
  const p = root.offset(51 + m.x * 0.7, 51 + m.y + m.attack(3, 3, -4, -1, 3, 3, 1, 0))
    .turn(0, 4, -2 + m.attack(-3, -8, 4, 10, 12, 6, 2, 0) + m.melee(-1, -3, 4, 9, 10, 7, 2, 0));
  stance(root, p);
  // 抛石臂从耳后掠过，脸和胡须始终在近侧。另一手平时搭在腰间，近战时直拳出击。
  if (m.rear || m.striking) arm(p, true);
  if (m.rear) arm(p, false);
  body(p);
  if (!m.rear && !m.striking) arm(p, true);
  if (!m.rear) arm(p, false);
  head(p);
  if (m.striking && m.frame === 2) {
    trail(p, [-30, -35], [-15, -56], [13, -52], 3, copper);
    scatter(p, 9, -48, flame, 9, 3);
  }
};
