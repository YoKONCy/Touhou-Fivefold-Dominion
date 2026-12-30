import { type Loom, red as r, gold as g, jade as j, navy as n, skin, frost, palette } from '../../../dot/loom';
import { nib, gem } from '../../../dot/brush';
import { spark, trail } from '../../../dot/glints';

const pearl = palette('523359 856385 be95aa eed2c8 fff0d6 fffef0');
function curl(p: Loom, x: number, y: number, flip = false) {
  nib(p, x, y, flip).t(-6, -5, g, [
    '.....00000...',
    '...01233210..',
    '..0245443210.',
    '.02443212420.',
    '.03431111230.',
    '034310.04130.',
    '034320..0330.',
    '023332103210.',
    '01234433210..',
    '.011222100...',
    '...0000......',
  ]);
}
function paw(p: Loom, x: number, y: number, shade = false) {
  const a = nib(p, x, y);
  a.t(-4, -6, pearl, ['..033330....', '..04444300..', '.0344555540.', '034555545440', '034453453440', '023342342330', '.0000000000.']);
  if (shade) a.l(pearl[2], -3, -3, 3, -4, 5, -3);
}
function anklet(p: Loom, x: number, y: number) {
  const a = nib(p, x, y);
  a.b(g[0], r[2], -5, 0, 3, -2, 5, -1, 4, 3, -3, 5, -5, 4);
  a.l(g[3], -4, 1, 3, -1, 4, 0);
  a.l(g[3], -4, 4, 3, 2);
  a.d(g[5], 1, 0, 2, 0);
}
// 后腿有向后折的跗关节，前臂则从肘部向前探。落爪时金环停在腕上。
function stride(p: Loom, body: Loom, fore: boolean, near: boolean) {
  const m = p.motion, h = pearl;
  p = p.part('leg', near ? 4.8 : -5, 0, (fore ? 1 : -1) * m.gait * 0.08);
  const [hip, top] = body.point(fore ? (near ? 60 : 52) : (near ? 29 : 36), fore ? 51 : 53);
  const shift = near === fore ? 0 : 4;
  let x: number, sole: number;
  if (m.moving) {
    x = hip + (fore ? 5 : -1) + m.cycle([14, 7, -1, -10, -15, -9, 4, 15], shift);
    sole = (near ? 87 : 83) - m.cycle([0, 0, 0, 2, 6, 11, 14, 9], shift);
  } else if (fore) {
    x = near ? m.attack(75, 70, 87, 97, 94, 83, 76, 77) : m.attack(54, 56, 68, 82, 78, 66, 58, 57);
    sole = near ? m.attack(60, 49, 41, 46, 57, 77, 72, 69) : m.attack(85, 72, 60, 67, 72, 80, 86, 87);
  } else {
    x = near ? m.attack(26, 28, 20, 14, 17, 25, 27, 27) : m.attack(38, 37, 30, 27, 31, 36, 38, 39);
    sole = (near ? 87 : 83) - m.attack(0, 0, 1, 10, 9, 2, 0, 0);
  }
  const elbow = Math.round(hip + (x - hip) * 0.37) + (fore ? -3 : 5);
  const knee = Math.round(top + (sole - top) * 0.42) + (fore ? 3 : -2);
  const wrist = Math.round(hip + (x - hip) * 0.78) - (fore ? 1 : 6);
  const height = Math.min(sole - 5, Math.round(sole * 0.66 + top * 0.34));
  const base = near ? h[4] : h[2], shine = near ? h[5] : h[3];
  if (fore && sole <= top + 12) {
    p.shape(h[0], base, hip - 4, top - 4, hip + 4, top - 5, x, sole - 8, x + 1, sole - 2,
      elbow + 5, top + 8, hip, top + 7);
    p.line(shine, hip, top - 2, elbow + 3, top, x - 3, sole - 6);
    anklet(p.turn(x - 6, sole - 3, 76), x - 6, sole - 3);
  } else {
    p.shape(h[0], base, hip - 6, top, hip + 6, top - 3, elbow + 5, knee,
      wrist + 3, height, x + 3, sole - 4, x - 2, sole - 3, wrist - 4, height + 2, elbow - 5, knee);
    p.fill(shine, hip - 1, top, hip + 4, top, elbow + 3, knee, wrist + 2, height, elbow, knee);
    p.line(shine, wrist, height, x, sole - 5);
    anklet(p, wrist, height);
  }
  paw(p, x, sole, !near);
}

function tailFlame(body: Loom) {
  const m = body.motion, h = pearl;
  const tail = body.part('mane', m.rear ? 9 : -5, 0.06, 0.09).turn(30, 49, 10 * m.wind + m.gait * 12 - 21 * m.travel);
  // 尾巴蜷回身侧，尾端是一团青火。
  tail.shape(h[0], h[3],
    30, 53, 21, 51, 15, 48, 11, 41, 12, 33, 9, 35, 11, 28, 16, 23, 21, 23, 27, 27,
    28, 32, 24, 31, 26, 36, 21, 34, 19, 38, 23, 42, 31, 42, 38, 47,
  );
  tail.fill(h[4], 17, 24, 14, 29, 13, 39, 18, 46, 24, 48, 20, 44, 17, 38, 19, 32, 22, 30, 18, 30, 23, 26);
  tail.line(h[5], 12, 31, 16, 26, 21, 25);
  tail.line(h[5], 14, 34, 14, 40, 18, 45);
  anklet(tail, 20, 24);
  const fire = tail.part('flame', m.rear ? 10 : -3).turn(20, 23, -15 * m.wind + m.gait * 6);
  fire.shape(j[0], j[2], 15, 24, 12, 20, 12, 15, 15, 13, 14, 17, 16, 17, 21, 12, 20, 7, 23, 10, 24, 14, 22, 18, 26, 16, 27, 12, 29, 18, 25, 23, 21, 24);
  fire.fill(j[4], 14, 19, 17, 20, 21, 15, 20, 20, 24, 20, 22, 22, 17, 23);
  fire.line(j[5], 17, 22, 20, 20, 19, 22);
  const tip = fire.offset(0, -m.frame % 3);
  tip.line(j[3], 21, 8, 18, 6, 18, 3);
  tip.dot(j[4], 27, 7, 26, 8, 13, 11);
}

// 从前后观察狛犬时分开前、后腿的落脚高度。后视的青火尾先绕过臀胯再扬起。
function sentinel(p: Loom, body: Loom, head: Loom) {
  const m = p.motion, side = m.view === 3 ? 1 : 0, h = pearl;
  const skull = head.part('head', m.rear ? -0.5 : 6).offset(side * 12, m.rear ? -3 : 0);
  const rump = body.part('mount', 5).offset(-side * 11, 0);
  function legs(near: boolean) {
    const front = near !== m.rear;
    for (const s of [-1, 1]) {
      const hip = 48 + (front ? 11 : -11) * side + s * (near ? 12 : 9);
      const shift = (s < 0 ? 4 : 0) + (front ? 0 : 2);
      const up = m.moving ? m.cycle([0,0,2,7,12,9,3,0], shift) : front ? m.attack(0,0,9,12,7,3,0,0) : 0;
      const y = (near ? 86 : 76) - up - (s > 0 ? 1 : 0);
      const x = hip + (near ? 2 : -1) * s + (m.moving ? Math.round(side * m.gait * 9 * s) : 0);
      const knee = x - s * 3 + (front ? 2 : -4) * side, mid = y - 13;
      const leg = p.part('leg', near ? 5.3 : -6, 0, m.gait * s * 0.15);
      leg.shape(h[0], near ? h[3] : h[2], hip-6,50, hip+6,49, knee+5,mid-4, x+3,y-2, x-4,y-2, knee-5,mid);
      if (near) leg.fill(h[5], hip-4,57, hip+4,58, knee+3,mid, x+1,y-5, x-2,y-5, knee-3,mid);
      if (front) anklet(leg, x, y-10);
      paw(leg, x, y, !near);
    }
  }
  legs(false);
  if (!m.rear) tailFlame(body.offset(5,3));
  body.oval(h[0], 48, 52, 22 + 4*side, 18);
  body.oval(h[3], 48, 51, 21 + 4*side, 17);
  body.oval(h[4], 48, 48, 19 + 4*side, 16);
  legs(true);
  skull.oval(g[0], 48, 33, 25, 24);
  skull.oval(g[2], 48, 32, 24, 23);
  for (const s of [-1,1]) {
    const ear = nib(skull.part('mane', m.rear ? 0 : 3).turn(48 + s*13, 20, m.gait * s * 5 + m.hit(-9, -12, -4, 0)), 48, 30, s < 0);
    ear.b(h[0], h[4], 5,-10, 13,-21, 19,-24, 20,-12, 17,-6);
    ear.f(m.rear ? h[3] : skin[2], 9,-10, 17,-21, 18,-13, 15,-8);
    ear.l(h[5], 7,-12, 12,-19, 17,-22);
    curl(skull, 48 + 18*s, 26, s < 0);
    curl(skull, 48 + 21*s, 37, s > 0);
    curl(skull, 48 + 14*s, 47, s < 0);
  }
  if (m.rear) {
    for (const [u,v] of [[-10,19],[2,17],[11,20],[-5,27],[8,29],[-12,37],[1,38],[11,40]]) {
      curl(skull, 48 + u, v, u > 0);
    }
    skull.line(g[0], 31,45, 47,49, 62,45);
    skull.line(r[3], 31,46, 47,50, 62,46);
    rump.oval(h[0], 48, 56, 19, 14);
    rump.oval(h[3], 48, 56, 18, 13);
    rump.oval(h[5], 48, 54, 16, 10);
    rump.shape(r[0], r[2], 33,46, 48,50, 62,46, 63,52, 47,55, 33,52);
    rump.line(g[4], 33,49, 48,52, 62,49);
    gem(rump, 48, 52, j);
    rump.shape(h[0], h[4], 44,58, 31,60, 25,55, 31,51, 46,54);
    tailFlame(rump.offset(1,5));
    return;
  }
  const muzzle = skull.part('face', 9);
  const face = nib(muzzle, 48, 30);
  face.o(h[0], 0,0, 16,15);
  face.o(h[4], 0,-1, 15,14);
  face.o(h[5], 0,2, 13,10);
  for (const flip of [false, true]) {
    const a = nib(muzzle, 48, 30, flip);
    a.b(g[1], g[3], 1,-10, 9,-13, 16,-10, 8,-10, 4,-8);
    a.l(g[5], 3,-11, 10,-12);
    a.l(h[2], 5,2, 10,4, 14,2);
    if (m.pose.blink) a.l(n[0], 3,-3, 8,-3, 11,-5);
    else a.t(3,-7,[n[0],j[1],j[2],j[4],frost],['......00','0000000.', '0132440.', '.12344..', '.0330...', '..00....']);
    a.f(h[5], 9,4, 17,3, 13,7, 15,7, 9,9, 7,7);
    a.l(r[0], 0,24, 16,18);
    a.l(r[2], 0,23, 15,18);
    a.l(g[3], 0,21, 14,16);
  }
  face.o(h[3], 0,3, 6,4);
  face.o(h[5], 0,2, 6,3);
  face.b(h[0], h[1], -4,-1, 3,-1, 4,1, 0,4, -4,1);
  face.d(h[3], -2,0, -1,0);
  if (m.striking && m.frame >= 2 && m.frame <= 5) {
    face.b(r[0],r[1], -6,6, 0,5, 6,6, 3,12, -4,12);
    face.l(r[4], -3,10, 0,9, 3,10);
    face.d(frost,-4,7,4,7);
    spark(skull, 48, 45, g[5], m.frame === 3 ? 5 : 1);
  } else face.l(h[1], -5,5, -2,6, 0,4, 2,6, 5,5);
  curl(skull.part('mane', 10.7), 48, 13);
  gem(skull, 48, 18, j);
  const bell = skull.part('headdress', 12, 0.04, 0.08).turn(48,51, 12*m.wind - 23*m.gait);
  bell.oval(g[0],48,58,7);
  bell.oval(g[2],48,58,6);
  bell.oval(g[4],46,56,3);
  bell.line(g[0],43,59, 49,60, 53,59);
  bell.bar(g[0],47,60,2,4);
  bell.dot(frost,45,55);
}

export function komainu(p: Loom) {
  const h = pearl;
  const m = p.motion, stridePose = m.moving || m.striking;
  const body = p.part('mount').offset(m.run(0, -1, 0, 1, 0, 0, 0, 1) + m.attack(-3, -5, 2, 9, 7, 4, 1, 0) + m.hit(-4, -4, -2, -1),
    m.run(0, 2, -1, -4, 0, 1, -1, -3) + m.attack(2, 2, -4, -6, -2, 3, 1, 0) + m.guard(0, 1, 2, 2, 1, 0));
  const head = body.part('face', 7.4).offset(m.attack(-2, -5, 2, 4, 4, 2, 1, 0) + m.hit(-3, -3, -1, 0) + m.guard(-1, -3, -4, -3, -2, 0),
    m.idle ? m.y : m.run(2, 1, 0, -1, 1, 2, 0, 0) + m.attack(-4, -7, -4, -2, 2, 3, 1, 0) + m.hit(-3, 1, 3, 1) + m.guard(1, 4, 6, 6, 3, 1));
  if (m.rear || m.axial) return sentinel(p, body, head);
  tailFlame(body);
  if (stridePose) {
    stride(p, body, false, false);
    stride(p, body, true, false);
    body.shape(h[0], h[3], 20, 57, 22, 47, 27, 42, 31, 41, 39, 43, 52, 36, 61, 43, 65, 53,
      62, 61, 55, 66, 48, 64, 43, 66, 35, 61, 28, 64, 23, 62, 19, 66);
    body.fill(h[4], 23, 49, 28, 43, 36, 45, 45, 49, 55, 52, 51, 60, 45, 58, 44, 63, 36, 59, 24, 60);
    body.line(h[5], 24, 49, 31, 44, 37, 46);
    stride(p, body, false, true);
    stride(p, body, true, true);
  } else {
    // 后腿屈膝，腕部向前落下，给腹线和脚环之间留足空间。
    const farBack = p.part('leg', -5.5), farFront = p.part('leg', -4.5);
    farBack.shape(h[0], h[2], 34, 52, 43, 56, 44, 67, 39, 75, 40, 81, 35, 83, 32, 71);
    farBack.fill(h[3], 35, 66, 40, 67, 38, 72, 38, 78, 36, 77);
    anklet(farBack, 36, 71);
    paw(farBack, 39, 83, true);
    farFront.shape(h[0], h[2], 50, 51, 59, 55, 57, 68, 59, 82, 53, 81, 49, 69, 46, 61);
    farFront.fill(h[3], 50, 64, 55, 65, 56, 79, 54, 78);
    farFront.line(h[4], 55, 62, 56, 67);
    anklet(farFront, 54, 72);
    paw(farFront, 57, 87);
    const trunk = p.part('mount', 2.5);
    trunk.shape(h[0], h[3],
      21, 58, 22, 47, 27, 42, 31, 41, 39, 43, 52, 36, 59, 43, 64, 48, 64, 55, 63, 60,
      56, 66, 51, 64, 44, 68, 37, 62, 32, 61, 31, 66, 27, 76, 29, 81, 24, 82, 19, 71,
      23, 63, 19, 66,
    );
    trunk.fill(h[4], 24, 50, 28, 44, 35, 44, 41, 48, 46, 55, 42, 57, 38, 55, 40, 60, 35, 57, 32, 53, 32, 60, 28, 67, 24, 75, 24, 68, 26, 60, 22, 62);
    trunk.fill(h[5], 24, 52, 26, 47, 32, 45, 36, 47, 31, 48, 26, 53, 24, 58);
    trunk.fill(h[2], 35, 60, 38, 60, 47, 63, 53, 59, 49, 64, 44, 67);
    trunk.line(h[3], 25, 61, 27, 56, 30, 54);
    trunk.line(h[5], 29, 51, 33, 49, 36, 50);
    trunk.line(h[1], 29, 69, 29, 66, 33, 60, 34, 55);
    anklet(trunk, 24, 72);
    paw(trunk, 27, 87);
    const raised = p.part('leg', 6, 0.05).turn(58, 51, 5 * m.breath + m.guard(3, 16, 24, 24, 12, 1) + m.hit(-29, -15, 4, 3));
    raised.shape(h[0], h[4], 60, 46, 66, 49, 69, 58, 74, 54, 79, 59, 78, 68, 74, 69, 71, 65, 66, 67, 61, 64, 56, 67, 58, 61, 54, 54);
    raised.fill(h[2], 58, 64, 62, 58, 66, 62, 71, 61, 68, 65, 65, 66, 62, 63);
    raised.fill(h[5], 62, 51, 66, 53, 67, 59, 63, 58, 62, 62, 59, 62);
    anklet(raised, 72, 58);
    paw(raised, 78, 68);
  }
  // 赭金色卷鬃有明暗两层，留一侧白色颊毛。
  const mane = head.part('mane', 4.5, -0.06);
  mane.shape(g[0], g[2],
    37, 48, 39, 40, 36, 41, 38, 34, 40, 30, 38, 30, 42, 22, 46, 19, 45, 15, 51, 11,
    57, 9, 65, 9, 71, 13, 76, 18, 74, 28, 76, 33, 71, 39, 73, 45, 66, 48, 62, 46,
    57, 52, 48, 51, 44, 55, 44, 50,
  );
  mane.fill(g[1], 38, 41, 44, 35, 50, 27, 69, 26, 71, 39, 65, 44, 55, 50, 47, 47, 43, 52, 44, 46, 40, 47);
  for (const [x, y] of [
    [44, 42],
    [44, 32],
    [48, 22],
    [55, 14],
    [64, 14],
  ])
    curl(mane, x, y);
  curl(mane, 70, 36, true);
  const ear = head.part('head', 2.4).turn(71, 19, 6 * m.breath + m.gait * 6 + m.hit(-28, -36, -18, -4));
  // 竖耳、眉骨、口鼻。
  ear.shape(h[0], h[4], 65, 15, 71, 6, 73, 4, 75, 11, 75, 20, 73, 24);
  ear.fill(skin[1], 70, 14, 73, 8, 73, 17);
  ear.line(skin[3], 71, 13, 73, 11);
  head.shape(h[0], h[4],
    51, 21, 63, 16, 71, 18, 76, 23, 75, 27, 80, 28, 81, 32, 78, 36, 75, 39, 65, 40,
    59, 47, 58, 44, 52, 45, 48, 41, 51, 40, 49, 37, 47, 33, 51, 34, 50, 28,
  );
  head.fill(h[3], 51, 28, 58, 27, 63, 28, 60, 33, 57, 35, 68, 37, 73, 38, 64, 40, 59, 45, 57, 42, 53, 43, 50, 41, 55, 40, 50, 36, 54, 36, 51, 33);
  head.fill(h[5], 58, 29, 60, 31, 56, 37, 63, 35, 64, 31, 69, 29, 74, 28, 76, 30, 78, 33, 74, 36, 67, 36, 64, 34, 60, 37, 57, 39, 57, 37, 53, 37);
  head.line(h[1], 68, 33, 70, 34, 73, 34, 76, 32, 78, 33);
  head.shape(h[0], h[1], 76, 27, 80, 26, 82, 28, 79, 31, 77, 31);
  head.dot(h[3], 78, 27, 79, 27);
  head.line(h[1], 75, 35, 78, 35);
  head.line(h[2], 65, 28, 67, 28);
  const eye = [n[0], j[1], j[2], j[4], frost];
  if (m.view === 2) {
    head.fill(h[4], 69,21, 75,22, 76,25, 72,28, 69,27);
    head.line(h[2], 70,27, 75,26);
  }
  if (m.pose.blink) {
    head.line(n[0], 61, 24, 64, 26, 68, 26);
    if (m.view !== 2) head.line(n[0], 71, 25, 75, 24);
  } else {
    head.stamp(60, 22, eye, ['00........', '.00000000.', '..0441100.', '...441320.', '....0233..', '.....00...']);
    if (m.view !== 2) head.stamp(71, 22, eye, ['..00', '.010', '.430', '.03.']);
  }
  if (m.striking && m.frame >= 2 && m.frame < 6) {
    head.shape(h[0], r[1], 67, 33, 73, 34, 78, 32, 76, 38, 71, 39);
    head.fill(r[3], 71, 37, 75, 36, 74, 38, 72, 38);
    head.fill(frost, 74, 34, 76, 34, 75, 36);
    const cut = m.frame === 3 ? 0 : m.frame === 4 ? 8 : 16;
    if (m.frame >= 3) {
      for (let i = 0; i < 3; i++) {
        const x = 88 + i * 6;
        trail(p, [x - 7, 20 + cut], [x + 13, 37 + cut], [x, 53 + cut], m.frame === 5 ? 1 : 3, j);
      }
      spark(p, 102, 46 + cut, j[4], m.frame === 3 ? 3 : 1);
    }
  }
  head.line(r[2], 57, 26, 60, 28, 62, 28);
  head.line(r[3], 59, 30, 61, 30);
  const nearEar = head.part('head', 10, 0, -0.11).turn(56, 19, -4 * m.breath + m.gait * 7 + m.guard(-5, -21, -37, -34, -16, -2)
    + m.attack(-8, -7, -20, -36, -33, -13, -2, 0) + m.hit(-25, -32, -15, -5));
  nearEar.shape(h[0], h[5], 51, 21, 50, 12, 52, 3, 58, 9, 62, 18, 58, 21);
  nearEar.fill(skin[1], 53, 7, 58, 14, 59, 17, 53, 18);
  nearEar.fill(skin[3], 54, 10, 57, 14, 54, 13, 55, 17);
  const curls = head.part('mane', 10.5);
  curl(curls, 53, 23, true);
  gem(curls, 50, 25, j);
  curls.shape(g[0], g[3], 57, 19, 57, 15, 62, 12, 66, 12, 71, 16, 71, 20, 70, 23, 65, 22, 63, 20, 59, 22, 56, 21);
  curls.fill(g[1], 58, 20, 63, 17, 69, 21, 66, 21, 63, 19);
  curls.line(g[5], 58, 17, 62, 14, 65, 14, 68, 16);
  curls.line(g[4], 64, 16, 69, 19, 70, 18);
  curls.line(h[1], 61, 27, 57, 30, 55, 33);
  curl(curls, 48, 34);
  curl(curls, 52, 42);
  // 结绳逐股掐进暗部，铃铛正面留一道狭长的开口。
  const collar = head.part('ribbon', 10.3, -0.025);
  for (const [x, y] of [
    [42, 44],
    [46, 47],
    [51, 50],
    [56, 51],
    [61, 50],
    [65, 48],
    [69, 45],
  ]) {
    const a = nib(collar, x, y);
    a.b(r[0], r[2], -3, -1, -1, -4, 2, -3, 4, 0, 2, 3, -1, 4, -3, 2);
    a.f(r[1], -2, 2, 1, 1, 3, -1, 2, 2, -1, 3);
    a.l(r[3], -2, -1, -1, -3, 1, -2);
    a.d(r[4], -1, -2);
  }
  collar.oval(g[0], 61, 52, 3);
  collar.oval(g[3], 61, 52, 2);
  const bell = head.part('headdress', 11.8, 0, 0.09).turn(61, 52, m.wind * 11 - m.gait * 25 + m.attack(-15, -29, 10, 24, 18, -19, -16, 0));
  bell.oval(g[0], 61, 58, 7);
  bell.oval(g[2], 61, 58, 6);
  bell.oval(g[3], 62, 57, 5);
  bell.fill(g[1], 55, 59, 61, 61, 67, 59, 65, 62, 61, 64, 57, 63);
  bell.line(g[0], 54, 59, 60, 58, 68, 58);
  bell.line(g[4], 55, 58, 60, 57, 67, 57);
  bell.line(g[0], 61, 60, 61, 64);
  bell.oval(g[0], 61, 61, 1);
  bell.line(g[5], 58, 56, 60, 54, 62, 54);
  bell.dot(g[5], 64, 55, 57, 59);
}
