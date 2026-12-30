import { backCoat, turnHead } from './angles';
import { type Loom, type Ramp, ink, silk as w, red as r, gold as g, skin as s, navy as n, blue, ice, frost, palette } from '../../../dot/loom';
import { face, complexion, bangs, nib, shoes, knot, fist, gem } from '../../../dot/brush';
import { samuraiEyes } from './eyes';
import { walk } from '../../../dot/steps';
import { spark, trail } from '../../../dot/glints';

const midnight = palette('23183f 2b2159 40327d 5855ab 8a92e3 beceff');

function pony(p: Loom, x: number, y: number, h: Ramp) {
  p = p.part(p.motion.rear ? 'mane' : 'backHair', p.motion.rear ? 11 : -6, 0.08, 0.06);
  const a = nib(p, x, y);
  a.b(h[0], h[2],
    2, -2, -3, -9, -8, -12, -15, -11, -21, -7, -25, 0, -30, 4, -35, 4, -32, 9, -26, 9,
    -30, 14, -34, 14, -30, 18, -23, 16, -17, 11, -19, 17, -23, 20, -30, 21, -26, 23, -21, 23,
    -14, 19, -9, 12, -10, 19, -14, 21, -11, 22, -7, 18, -4, 9, 0, 6,
  );
  a.f(h[1],
    -6, -8, -12, -8, -18, -5, -23, 3, -28, 7, -21, 6, -17, 2, -13, 1, -15, 6, -22, 13,
    -28, 16, -22, 14, -17, 10, -15, 9, -14, 13, -18, 19, -23, 21, -19, 21, -11, 14, -8, 4,
    -7, 12, -3, 6, -3, -2,
  );
  a.f(h[3], -32, 6, -27, 6, -23, 1, -20, -5, -13, -9, -8, -8, -14, -7, -18, -4, -21, 1, -25, 6, -28, 7);
  a.f(h[3], -17, 0, -13, -5, -7, -5, -4, -3, -11, -3, -15, -1);
  a.l(h[3], -30, 14, -26, 12, -22, 7, -17, 3);
  a.l(h[3], -17, 16, -13, 10, -12, 4, -10, 1);
  a.l(h[4], -22, -1, -20, -5, -17, -7);
  a.l(h[4], -16, -2, -14, -4);
  a.d(h[5], -20, -4, -15, -4, -23, 8);
  a.l(h[2], -8, -11, -16, -13, -20, -11, -23, -7);
  a.l(h[1], -23, -10, -27, -5, -28, 0, -30, 2);
  a.l(h[1], -23, 19, -28, 19, -34, 17);
}

function scabbard(p: Loom, drawn: boolean) {
  p = p.part('wood', 7.4, 0.06, 0, [39, 59]);
  p.shape(ink, r[1], 11, 61, 33, 59, 51, 56, 53, 61, 32, 64, 12, 66, 11, 65);
  p.line(r[3], 12, 62, 32, 60, 51, 57);
  p.line(r[0], 13, 65, 31, 63, 51, 60);
  p.line(r[4], 18, 62, 29, 61);
  p.line(r[4], 40, 59, 47, 58);
  p.line(g[2], 11, 62, 12, 65);
  p.line(g[4], 12, 62, 13, 65);
  if (drawn) {
    p.shape(g[0], g[2], 48, 56, 52, 55, 53, 61, 49, 61);
    p.line(g[4], 49, 56, 51, 60);
    p.line(ink, 52, 56, 53, 60);
    return;
  }
  p.shape(g[0], r[0], 55, 56, 79, 53, 81, 57, 55, 61);
  for (let i = 0; i < 6; i++) {
    const x = 56 + i * 4,
      y = 58 - Math.floor(i / 2);
    p.line(r[3], x - 1, y - 2, x + 1, y + 1);
    p.line(r[3], x - 1, y + 1, x + 1, y - 2);
    p.dot(g[3], x + 2, y);
  }
  p.line(g[2], 79, 53, 80, 57);
  p.line(g[4], 78, 54, 79, 57);
  p.shape(g[0], g[2], 48, 54, 50, 51, 53, 51, 55, 55, 55, 61, 54, 64, 51, 64, 49, 61);
  p.line(g[4], 49, 55, 51, 52, 53, 53, 54, 59, 53, 62);
  p.line(g[0], 51, 54, 52, 58, 52, 61);
  p.dot(g[5], 50, 53, 54, 56);
}

// 转腕拔刀的几帧另画刀镡、茎和刃，不让握柄还留在空鞘上。
function drawKatana(p: Loom) {
  const m = p.motion;
  const x = m.attack(0, 0, 66, 67, 68, 67, 61, 0) + m.cast(0, 0, 66, 69, 71, 66, 61, 0);
  const y = m.attack(0, 0, 46, 51, 56, 60, 58, 0) + m.cast(0, 0, 53, 58, 42, 49, 57, 0);
  const angle = m.attack(0, 0, -46, -6, 22, 31, 10, 0) + m.cast(0, 0, -9, 30, -39, -2, 19, 0);
  const sword = p.offset(x, y).turn(0, 0, angle)
    .part('blade', 9 + 2 * m.swing, m.rear ? -0.17 : 0.17, 0, [0, 0]);
  p = p.part('sleeve', 7 + m.swing * 2);
  p.shape(n[0], n[2], 57, 43, 63, 42, x + 2, y - 4, x - 1, y + 5, 59, 55, 55, 48);
  p.fill(n[3], 58, 44, 61, 43, x, y - 3, x - 2, y, 61, 46);
  p.line(w[3], x - 5, y - 4, x - 4, y + 3);
  p.line(r[3], x - 4, y - 4, x - 3, y + 2);
  sword.shape(n[0], w[2], 5, -2, 24, -2, 35, -4, 38, -5, 34, -1, 26, 1, 6, 2);
  sword.line(frost, 6, -1, 24, -1, 34, -3, 37, -4);
  sword.line(ice[3], 9, 1, 23, 0, 31, -1);
  sword.shape(ink, r[1], -12, -2, 4, -2, 5, 2, -12, 2);
  for (let u = -10; u < 4; u += 3) {
    sword.line(r[3], u, -1, u + 2, 1);
    sword.dot(g[3], u + 2, -1);
  }
  sword.shape(g[0], g[2], 3, -6, 6, -5, 7, 4, 5, 6, 3, 4);
  sword.line(g[4], 4, -5, 5, 3);
  fist(p.part('hand', 10 + 2 * m.swing), x, y, true);
  p = p.part('flame', 13);
  if (m.casting) {
    // 百裂斩从平拔转为反撩，三轮刀光交错，最后收回护身。
    if (m.frame === 2 || m.frame === 3) {
      trail(p, [64, 14], [108, 23], [102, 75], 4, g);
      trail(p, [74, 14], [109, 20], [106, 54], 2, r);
    }
    if (m.frame === 3 || m.frame === 4) {
      trail(p, [60, 74], [93, 59], [102, 14], 5, ice);
      trail(p, [74, 69], [105, 38], [103, 18], 2, g);
    }
    if (m.frame === 4 || m.frame === 5) {
      trail(p, [43, 55], [85, 43], [108, 45], 4, g);
      trail(p, [52, 60], [89, 50], [107, 49], 2, ice);
    }
    if (m.frame === 5 || m.frame === 6) {
      trail(p, [83, 74], [109, 45], [98, 22], m.frame === 5 ? 3 : 1, ice);
    }
    p.release(93, 44);
    spark(p, 93, 44, g[4], m.cast(0, 0, 2, 4, 5, 3, 1, 0));
    return;
  }
  if (m.frame === 2) {
    trail(p, [57, 49], [56, 19], [89, 15], 3, g);
    spark(sword, 32, -3, frost, 3);
  }
  if (m.frame === 3) {
    trail(p, [74, 10], [104, 10], [105, 44], 6, g);
    p.line(g[3], 91, 20, 101, 29, 103, 36);
    spark(p, 103, 39, g[4], 3);
  }
  if (m.frame === 4) {
    trail(p, [98, 21], [110, 47], [104, 68], 4, g);
    p.line(g[2], 103, 40, 105, 53, 102, 61);
    spark(p, 105, 67, g[4], 3);
  }
  if (m.frame === 5) {
    p.line(g[3], 102, 60, 99, 69, 90, 77);
    p.dot(g[4], 97, 58, 96, 68, 94, 81, 105, 64);
  }
}

export function samurai(p: Loom) {
  const h = midnight, m = p.motion;
  const drawing = (m.striking || m.casting) && m.frame >= 2 && m.frame <= 6;
  const body = p.part('torso').offset(Math.round(m.x * 0.65) + m.cast(-1, -2, 2, 3, 0, 1, 0, 0), m.y);
  const head = p.part('head').offset(m.x + (m.axial ? -6 : 0), m.y + m.attack(0, 1, -1, 0, 1, 1, 0, 0));
  const hair = head.turn(46, 20, (m.axial ? -56 : 0) + 5 * m.wind + 11 * m.travel + m.attack(-2, -4, 6, 11, 6, 0, -3, 0));
  if (!m.rear) pony(hair, 46, 20, h);
  const ribbon = hair.part('trail', -7).turn(46, 22, m.wind * 6 + 5 * m.gait);
  ribbon.shape(r[0], r[2], 46, 19, 32, 24, 26, 24, 19, 20, 13, 19, 10, 22, 17, 21, 26, 28, 34, 28, 46, 24);
  ribbon.fill(r[1], 22, 24, 26, 26, 35, 24, 44, 20, 34, 27, 27, 27);
  ribbon.shape(r[0], r[2], 43, 24, 29, 31, 23, 31, 16, 28, 10, 30, 8, 36, 12, 33, 17, 32, 24, 35, 30, 35, 38, 30);
  ribbon.line(r[4], 11, 30, 17, 29, 24, 32);
  ribbon.line(r[3], 31, 32, 39, 27);
  ribbon.line(g[3], 42, 16, 39, 22);
  if (m.moving) {
    walk(p, 47, 55, n, 'hakama');
  } else {
    // 弓步蓄势，前膝低于后膝，露出绑腿与鞋面。
    const farLeg = p.part('leg', -2.5), nearLeg = p.part('leg', 1.8);
    farLeg.shape(n[0], w[2], 23, 72, 34, 74, 29, 83, 22, 82);
    farLeg.fill(w[4], 24, 75, 31, 76, 28, 81, 24, 80);
    farLeg.line(n[1], 24, 78, 29, 80);
    nearLeg.shape(n[0], w[3], 60, 72, 69, 73, 71, 83, 65, 83);
    nearLeg.fill(w[4], 64, 76, 68, 78, 69, 81, 65, 81);
    nearLeg.line(r[1], 64, 80, 70, 78);
    shoes(farLeg, 25, 85, n, true);
    shoes(nearLeg, 68, 87, n);
    const hakama = p.part('skirt').offset(Math.round(m.x * 0.35), Math.max(0, m.y));
    hakama.shape(n[0], n[1],
      38, 51, 51, 51, 64, 58, 72, 69, 71, 75, 67, 78, 59, 77, 55, 74, 51, 69, 48, 74,
      45, 75, 39, 76, 33, 75, 27, 77, 20, 74, 22, 70, 17, 71, 24, 64, 28, 58,
    );
    hakama.fill(n[2], 50, 60, 61, 60, 66, 63, 68, 71, 70, 74, 66, 75, 62, 70, 61, 66, 58, 65, 59, 72, 52, 66);
    hakama.fill(n[0], 44, 63, 51, 61, 58, 64, 54, 64, 58, 73, 50, 68, 46, 73, 40, 75, 36, 75, 43, 69);
    hakama.fill(n[2], 23, 69, 31, 58, 42, 58, 36, 64, 32, 72, 26, 74, 27, 70);
    hakama.fill(n[3], 36, 66, 42, 62, 38, 68, 35, 71, 34, 74);
    hakama.line(n[4], 27, 69, 31, 65, 35, 65);
    hakama.line(n[3], 56, 65, 62, 66, 65, 72);
    hakama.line(g[2], 21, 73, 27, 75, 33, 73, 39, 74, 44, 71);
    hakama.line(g[2], 58, 74, 62, 76, 66, 76, 71, 73);
    hakama.dot(g[4], 61, 75, 62, 75, 26, 74, 27, 74);
  }
  body.shape(n[0], n[1],
    37, 38, 42, 34, 55, 37, 62, 41, 67, 41, 74, 44, 77, 53, 71, 63, 66, 61, 61, 58,
    52, 53, 48, 61, 40, 58, 32, 64, 28, 60, 25, 63, 20, 60, 26, 55, 30, 42,
  );
  if (!drawing) {
    body.fill(n[2], 56, 43, 63, 44, 70, 43, 74, 49, 70, 47, 63, 51, 59, 49, 55, 54);
    body.fill(n[3], 66, 43, 71, 45, 74, 49, 70, 46, 61, 48);
    body.line(n[4], 67, 43, 70, 44, 72, 46);
    body.shape(w[0], w[4], 59, 53, 66, 47, 70, 46, 74, 49, 77, 54, 76, 59, 73, 60, 74, 55, 71, 51, 68, 50, 63, 55);
    body.line(r[2], 63, 51, 69, 48, 73, 50, 75, 55);
    body.dot(r[3], 75, 57, 70, 48);
  }
  body.shape(w[0], w[3], 38, 36, 42, 36, 49, 44, 58, 39, 56, 49, 49, 56, 42, 50);
  body.fill(frost, 40, 38, 42, 37, 49, 46, 52, 44, 49, 49, 45, 48);
  body.line(r[2], 43, 40, 49, 48);
  body.line(r[2], 55, 43, 48, 53);
  knot(body, 42, 44);
  knot(body, 56, 47);
  backCoat(body, 48, 53, n, r, false);
  if (m.rear) {
    const crest = body.offset(m.view === 3 ? -3 : 0, 0);
    crest.oval(w[3], 48, 46, 4);
    crest.oval(n[1], 48, 46, 3);
    crest.line(g[4], 48, 44, 46, 47, 50, 47, 48, 44);
  }
  const sleeve = body.part('sleeve', 6.3);
  sleeve.shape(n[0], n[2], 42, 40, 38, 37, 33, 38, 30, 41, 26, 48, 23, 56, 28, 54, 34, 52, 38, 56, 41, 49, 37, 47);
  sleeve.fill(n[3], 28, 47, 33, 39, 37, 39, 34, 41, 35, 42, 31, 44, 30, 48);
  sleeve.line(n[4], 31, 42, 33, 40, 36, 39);
  sleeve.line(n[0], 33, 45, 37, 47, 38, 50);
  sleeve.shape(w[0], w[3], 24, 54, 28, 48, 32, 46, 37, 47, 39, 51, 38, 53, 35, 50, 31, 50, 28, 54, 25, 58);
  sleeve.line(r[2], 26, 54, 30, 49, 32, 48);
  sleeve.line(r[2], 34, 48, 37, 49);
  const left = body.part('hand', 9).offset(m.attack(0, 0, -2, -4, -4, -2, 0, 0), 0);
  const sword = left.part('hand', 10).turn(41, 59, m.run(-3, -5, 1, 3, 4, 5, 1, -2)
    + m.guard(-3, -12, -23, -22, -10, -3) + m.attack(-2, -5, 4, 10, 9, 6, 2, 0) + m.hit(-9, -13, -8, -3));
  scabbard(sword, drawing);
  left.shape(s[0], s[3], 30, 52, 33, 50, 37, 51, 42, 58, 38, 60, 34, 57);
  left.fill(s[4], 31, 52, 35, 51, 38, 56, 36, 56);
  left.shape(r[0], r[2], 35, 55, 38, 53, 41, 55, 38, 59, 35, 58);
  fist(left, 39, 59);
  left.line(s[1], 40, 60, 40, 62);
  if (!drawing) {
    sword.shape(s[0], s[3], 67, 51, 63, 54, 59, 56, 59, 53, 63, 51);
    fist(sword, 61, 55, true);
    sword.line(s[1], 58, 55, 58, 58);
  }
  if (!turnHead(head, 54, 30, h, 'samurai')) {
    // 额带从刘海下穿过，眼神向拔刀一侧集中。
    head.shape(h[0], h[1], 42, 20, 56, 14, 65, 21, 68, 34, 73, 36, 68, 39, 70, 41, 64, 42, 62, 44, 53, 39, 45, 43, 39, 40, 40, 43, 38, 38, 40, 34, 36, 35, 39, 29);
    head.fill(h[2], 40, 24, 44, 29, 41, 35, 45, 38, 42, 40, 39, 37, 40, 32, 38, 34);
    head.line(h[3], 41, 28, 40, 32, 41, 36, 43, 38);
    const facePen = head.part('face');
    complexion(facePen, 54, 30);
    const fringe = head.part('fringe', 10.3);
    bangs(head, 54, 30, h, 'split');
    fringe.line(r[0], 41, 22, 50, 24, 57, 24, 65, 21);
    fringe.line(r[2], 41, 21, 49, 23, 57, 23, 65, 20);
    fringe.line(r[3], 44, 21, 49, 22);
    fringe.shape(h[0], h[2], 52, 19, 56, 21, 57, 24, 55, 28, 54, 26, 51, 22);
    fringe.line(h[3], 52, 20, 55, 22, 55, 26);
    fringe.dot(h[4], 54, 21);
    samuraiEyes(facePen, 54, 30);
    fringe.line(h[0], 46, 30, 45, 36, 48, 41, 45, 39);
    fringe.line(h[3], 45, 29, 44, 35, 46, 38);
    fringe.line(h[2], 64, 31, 67, 35, 67, 38, 66, 40);
    fringe.line(h[3], 65, 30, 67, 34, 69, 35);
  } else if (m.rear) {
    const tie = head.turn(51, 23, (m.axial ? -62 : 0) + 6 * m.wind + 9 * m.gait);
    pony(tie, 51, 23, h);
    knot(head.part('ribbon', 13), 51, 23, r);
  } else {
    const band = head.part('headdress', 10.6);
    band.line(r[0], 42, 22, 52, 24, 66, 21);
    band.line(r[3], 42, 21, 52, 23, 66, 20);
  }
  if (drawing) drawKatana(body);
  if (m.guarding) {
    // 刀不出鞘，压身抬起刀镡，右袖跟着前臂挡在胸前。
    const [u, v] = sword.point(61, 55), [x, y] = body.point(64, 44);
    p = p.part('sleeve', 8.7);
    p.shape(n[0], n[2], x - 4, y, x + 3, y - 2, u + 6, v + 1, u + 4, v + 5, u, v + 4);
    p.line(w[3], x, y, u + 3, v + 2);
    fist(sword, 61, 55, true);
    spark(sword, 53, 51, g[4], m.guard(0, 1, 3, 1, 0, 0));
  }
  if ((m.striking || m.casting) && (m.frame === 1 || m.frame === 7)) spark(sword, 54, 55, g[4], m.frame === 1 ? 3 : 1);
}

export function blade(p: Loom) {
  const h = blue, m = p.motion;
  const body = p.part('torso').offset(Math.round(m.x * 0.58), m.y);
  const head = p.part('face').offset(m.x + (m.axial ? -2 : 0), m.y + m.attack(0, 1, -1, 0, 1, 0, 0, 0));
  const hair = head.turn(44, 16, (m.axial ? -48 : 0) + 5 * m.wind + 10 * m.travel + m.attack(-3, 0, 7, 8, 6, 2, -1, 0));
  if (!m.rear) pony(hair, 44, 16, h);
  const ribbon = hair.part('trail').turn(40, 14, 5 * m.wind + m.gait * 5);
  // 逆风的两条长发带。
  ribbon.shape(ice[0], ice[2], 40, 14, 28, 22, 21, 24, 15, 23, 11, 26, 19, 26, 27, 29, 36, 25, 41, 19);
  ribbon.line(ice[4], 18, 24, 25, 25, 33, 21);
  ribbon.line(ice[1], 31, 25, 39, 18);
  const nape = head.part('backHair', -3);
  nape.shape(h[0], h[1], 39, 16, 40, 26, 36, 35, 30, 38, 32, 39, 25, 40, 29, 43, 36, 41, 40, 37, 40, 42, 50, 36, 58, 40, 61, 36, 66, 36, 62, 33, 59, 24, 57, 19);
  nape.fill(h[2], 35, 28, 39, 24, 39, 31, 36, 35, 32, 37);
  nape.line(h[4], 35, 34, 38, 31);
  nape.line(h[3], 57, 26, 60, 33, 63, 35);
  if (m.moving) {
    walk(p, 46, 60, h, 'boots');
  } else {
    // 左腿向斜后方蹬地，右膝稍曲，两脚错开高度。
    p = p.part('leg', -2.4);
    p.shape(w[0], w[2], 35, 57, 46, 61, 40, 70, 32, 80, 31, 83, 25, 82, 27, 76, 32, 67);
    p.fill(w[3], 34, 64, 40, 65, 38, 70, 31, 79, 27, 80, 32, 70);
    p.fill(frost, 37, 67, 39, 67, 36, 71, 29, 78, 32, 72);
    p.line(n[1], 30, 72, 35, 75);
    p.line(r[2], 31, 71, 36, 74);
    shoes(p, 28, 85, h, true, true);
    p = p.part('leg', 1.6);
    p.shape(w[0], w[3], 49, 59, 59, 59, 59, 70, 64, 83, 57, 84, 52, 73);
    p.fill(w[2], 51, 66, 57, 64, 57, 68, 54, 69, 53, 72);
    p.fill(frost, 56, 69, 58, 68, 58, 71, 61, 79, 58, 80, 55, 73);
    p.line(h[1], 54, 76, 60, 74);
    p.line(g[2], 54, 75, 60, 73);
    shoes(p, 61, 87, h, false, true);
  }
  const skirt = p.part('skirt').offset(Math.round(m.x * 0.35), m.idle ? 0 : m.y).turn(45, 50, 3 * m.wind + 6 * m.gait);
  skirt.shape(n[0], w[3], 33, 49, 52, 49, 58, 57, 63, 61, 58, 65, 53, 66, 49, 69, 42, 68, 36, 66, 33, 63, 27, 63, 24, 59);
  skirt.fill(w[4], 27, 59, 36, 61, 45, 66, 54, 64, 49, 68, 42, 67, 35, 63, 29, 62);
  skirt.shape(n[0], h[2], 41, 45, 51, 45, 54, 50, 58, 54, 65, 59, 59, 62, 53, 62, 48, 66, 41, 65, 36, 62, 33, 60, 27, 61, 21, 57, 24, 53, 32, 53);
  skirt.fill(h[1], 38, 51, 33, 58, 30, 56, 24, 57, 30, 59, 35, 58, 39, 61, 44, 50, 40, 61, 42, 64, 47, 64, 47, 60, 45, 56, 45, 50);
  skirt.fill(h[1], 50, 50, 54, 59, 59, 60, 56, 58);
  skirt.fill(h[3], 45, 50, 48, 48, 53, 57, 50, 61, 48, 61, 48, 58);
  skirt.fill(h[3], 41, 49, 38, 55, 36, 57, 35, 56);
  skirt.fill(h[3], 29, 54, 35, 53, 33, 55, 27, 55);
  skirt.line(g[2], 24, 57, 28, 59, 34, 58, 39, 62, 47, 64, 53, 60, 59, 60, 62, 59);
  skirt.line(g[4], 42, 62, 46, 63, 51, 61);
  skirt.line(g[4], 56, 59, 59, 59);
  skirt.line(h[0], 39, 61, 43, 52);
  skirt.line(h[0], 51, 52, 55, 60);
  // 交叉领口、斜披短袍。
  body.shape(n[0], frost, 37, 36, 43, 32, 53, 32, 58, 38, 53, 45, 52, 50, 39, 49);
  body.fill(w[2], 37, 38, 41, 39, 44, 46, 48, 47, 39, 48);
  body.fill(s[2], 45, 31, 53, 32, 50, 38, 49, 38, 46, 35);
  body.fill(s[3], 47, 35, 51, 35, 50, 38, 49, 38);
  body.line(r[1], 40, 34, 48, 45);
  body.line(r[2], 44, 34, 50, 43);
  body.line(r[2], 43, 34, 49, 43);
  body.line(r[1], 54, 34, 44, 48);
  body.line(r[2], 55, 34, 44, 48);
  body.line(w[1], 56, 36, 48, 46);
  const rear = body.part('sleeve', 2.5 - m.swing).turn(36, 36, m.swing * 13 + m.guard(-7, -25, -46, -43, -18, -3)
    + m.follow(3, -15, -22, 7, 23, 26, 15, 4) + m.attack(8, 12, -3, 8, 16, 8, 0, 0));
  rear.shape(h[0], h[2], 39, 34, 34, 34, 30, 38, 27, 44, 24, 46, 25, 53, 32, 53, 34, 49, 39, 48, 41, 43);
  rear.fill(h[3], 34, 37, 36, 37, 39, 39, 34, 39, 30, 42);
  rear.line(w[4], 38, 36, 40, 44, 34, 47);
  rear.line(g[2], 30, 40, 33, 35, 38, 34);
  rear.line(g[4], 32, 38, 34, 36, 37, 35);
  rear.shape(w[0], w[3], 27, 42, 34, 46, 34, 49, 31, 52, 26, 49, 25, 45);
  rear.line(frost, 28, 44, 32, 46);
  rear.line(h[2], 29, 46, 33, 48);
  const arm = body.part('sleeve', 6.7 + m.swing).turn(56, 36, m.run(19, 21, 8, -5, -17, -19, -6, 7)
    + m.guard(-3, -9, -17, -17, -8, -2) + m.follow(16, 31, 40, 31, 13, 4, -4, 0)
    + m.attack(-3, -11, 8, 30, 32, 21, 12, 4) + m.hit(22, 36, 21, 7));
  arm.shape(h[0], h[2], 53, 34, 58, 34, 62, 39, 63, 42, 68, 45, 71, 53, 68, 56, 60, 54, 54, 50, 52, 47);
  arm.fill(h[3], 55, 37, 60, 42, 59, 44, 56, 42, 53, 47);
  arm.fill(h[1], 55, 46, 59, 45, 62, 51, 66, 53, 60, 52);
  arm.line(w[3], 56, 35, 52, 44, 53, 47, 58, 51, 65, 53);
  arm.line(frost, 57, 35, 53, 44, 53, 47);
  arm.line(g[2], 53, 36, 58, 33, 63, 36, 63, 40, 58, 39, 55, 40);
  arm.fill(g[3], 55, 36, 58, 34, 61, 36, 63, 39, 59, 37, 56, 38);
  arm.dot(g[5], 58, 35, 59, 35);
  body.line(n[0], 38, 48, 49, 46, 53, 45);
  body.line(r[2], 38, 49, 52, 46);
  body.line(g[4], 39, 50, 50, 47);
  const belt = body.part('ribbon', 6).turn(40, 49, m.wind * 11);
  belt.shape(r[0], r[2], 39, 48, 42, 50, 36, 55, 30, 55, 27, 58, 26, 55, 21, 54, 25, 52, 34, 52);
  belt.line(r[4], 29, 53, 34, 53, 39, 50);
  knot(body.part('ribbon', 7), 40, 49);
  backCoat(body, 46, 48, h, r);
  if (!turnHead(head, 49, 24, h, 'blade')) {
    face(head, 49, 24, [h[0], h[1], h[3], ice[2], ice[3]], 'calm');
    bangs(head, 49, 24, h, 'side');
    const fringe = head.part('fringe', 10.1);
    fringe.line(h[0], 37, 24, 36, 31, 39, 35, 37, 39, 42, 36, 41, 30);
    fringe.fill(h[2], 38, 26, 40, 31, 40, 35, 38, 33, 37, 31);
    fringe.line(h[4], 38, 26, 38, 30, 40, 33);
    fringe.line(h[2], 60, 27, 62, 32, 61, 34);
    fringe.line(h[4], 62, 29, 63, 31);
    const crest = head.part('headdress', 11.2);
    crest.line(h[0], 36, 17, 44, 14, 53, 14, 60, 16);
    crest.line(w[3], 36, 16, 44, 13, 53, 13, 60, 15);
    crest.line(w[4], 43, 13, 53, 13);
    crest.shape(g[0], g[3], 46, 9, 52, 12, 58, 8, 56, 13, 52, 16, 49, 14);
    crest.line(g[5], 47, 10, 52, 14, 57, 9);
    crest.oval(r[0], 52, 14, 2);
    crest.oval(r[3], 52, 14, 1);
    crest.dot(frost, 51, 13);
  } else if (m.rear) {
    const tie = head.turn(47, 17, (m.axial ? -52 : -8) + 7 * m.wind + 6 * m.gait);
    pony(tie, 47, 17, h);
    knot(head.part('ribbon', 13), 47, 17, w);
  } else {
    const side = m.view === 2 ? 6 : 0;
    const brow = head.part('headdress', 11);
    brow.line(w[4], 37, 15, 48, 13, 59, 15);
    gem(brow, 49 + side, 13, r);
  }
  const dagger = rear.part('blade', 5.5 + 1.6 * m.swing, -0.12, 0, [31, 48]).turn(31, 48, -m.swing * 15 + m.guard(-6, -18, -30, -32, -15, -3)
    + m.follow(0, -12, -6, 15, 26, 15, 5, 2) + m.attack(-12, -24, 4, 10, 14, 12, 9, 3));
  // 反握冰刃与正握太刀，两条对角线延续手臂的方向。
  dagger.shape(ice[0], ice[2], 30, 51, 19, 64, 7, 68, 14, 57, 27, 48);
  dagger.fill(ice[1], 25, 50, 13, 60, 9, 66, 19, 60);
  dagger.line(ice[4], 9, 66, 18, 58, 27, 51);
  dagger.line(ice[3], 14, 63, 20, 60, 26, 53);
  dagger.line(ice[4], 14, 58, 23, 52);
  dagger.dot(frost, 15, 59, 16, 59, 16, 60);
  dagger.line(g[0], 22, 48, 29, 57);
  dagger.line(g[3], 23, 47, 30, 56);
  dagger.line(g[4], 23, 48, 26, 51);
  dagger.shape(g[0], n[1], 26, 50, 34, 42, 37, 45, 29, 53);
  fist(dagger.attach('hand', 31, 48, 1.5), 31, 48);
  const katana = arm.pin(62, 46).turn(62, 46, m.breath * 3 + m.run(9, 12, 4, -3, -9, -10, -5, 2)
    + m.guard(-1, -9, -18, -19, -10, -2) + m.follow(38, 96, 113, 72, 38, 10, -11, -5)
    + m.attack(-12, -24, 22, 64, 100, 110, 57, 15) + m.hit(-33, -43, -22, -5))
    .part('blade', 8.6 + 1.6 * m.swing, 0.09, -0.11, [62, 46]);
  katana.shape(w[0], w[3], 64, 39, 82, 12, 88, 5, 86, 14, 76, 31, 69, 42);
  katana.fill(ice[1], 65, 39, 81, 16, 73, 31, 67, 41);
  katana.fill(ice[3], 67, 39, 81, 17, 86, 9, 80, 21, 68, 40);
  katana.line(frost, 68, 40, 81, 20, 86, 11, 87, 7);
  katana.line(frost, 69, 33, 81, 15);
  katana.shape(g[0], r[1], 64, 38, 68, 41, 57, 58, 54, 56);
  katana.line(r[3], 65, 42, 56, 56);
  katana.line(g[2], 55, 55, 57, 57);
  katana.dot(g[4], 56, 55);
  katana.shape(g[0], g[2], 60, 37, 62, 35, 66, 38, 72, 40, 74, 43, 70, 43, 64, 41, 59, 40);
  katana.line(g[4], 61, 37, 65, 39, 71, 41);
  gem(katana, 66, 40, h);
  const hand = arm.part('hand', 10 + 1.6 * m.swing);
  hand.shape(s[0], s[3], 54, 47, 58, 43, 63, 44, 64, 48, 60, 49, 58, 49);
  fist(hand, 62, 46, true);
  p = p.part('flame', 13);
  if (m.following) {
    // 首击从肩向下劈，追击反向挑起，刀光沿脚边起弧。
    if (m.frame === 2) trail(p, [69, 87], [86, 92], [96, 83], 2, ice);
    if (m.frame === 3) {
      trail(p, [77, 91], [111, 80], [108, 55], 5, ice);
      trail(p, [85, 80], [103, 73], [101, 57], 2, g);
    }
    if (m.frame === 4) {
      trail(p, [103, 76], [116, 41], [104, 20], 6, ice);
      spark(p, 106, 42, ice[4], 4);
    }
    if (m.frame === 5) trail(p, [106, 46], [106, 11], [84, 4], 4, ice);
    if (m.frame === 6) trail(p, [98, 13], [85, 0], [68, 0], 2, g);
  }
  if (m.striking) {
    if (m.frame === 1) spark(katana, 85, 11, ice[3], 3);
    if (m.frame === 2) trail(p, [61, -1], [89, 0], [101, 14], 4, ice);
    if (m.frame === 3) {
      trail(p, [77, 3], [106, 9], [109, 52], 6, ice);
      p.line(ice[3], 82, 16, 94, 22, 100, 31);
      spark(p, 105, 43, ice[3], 3);
    }
    if (m.frame === 4) {
      trail(p, [104, 31], [117, 64], [93, 82], 5, ice);
      spark(p, 100, 72, ice[3], 3);
      p.line(ice[3], 104, 52, 101, 65, 96, 72);
    }
    if (m.frame === 5) trail(p, [104, 68], [98, 87], [75, 91], 2, ice);
    if (m.frame === 6) p.dot(ice[3], 92, 81, 97, 80, 82, 88);
  }
}
