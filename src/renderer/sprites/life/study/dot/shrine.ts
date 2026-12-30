import { backCoat, turnHead } from './angles';
import { type Loom, red as r, silk as w, gold as g, skin as s, bronze as h, frost, palette } from '../../../dot/loom';
import { face, complexion, bangs, nib, knot, shoes, fist } from '../../../dot/brush';
import { archerEyes } from './eyes';
import { shide } from './festival';
import { walk } from '../../../dot/steps';
import { prayerLight, spark, scatter, trail } from '../../../dot/glints';

export function bowRibbon(p: Loom, x: number, y: number, big = false) {
  const a = nib(p, x, y);
  if (big) {
    for (const side of [false, true]) {
      const b = nib(p, x, y, side);
      b.b(r[0], r[2], -1, -1, -9, -7, -15, -8, -18, -6, -19, 0, -17, 4, -20, 7, -18, 10, -14, 9, -8, 4, -2, 4);
      b.f(r[1], -2, 0, -12, -5, -8, 0, -15, 1, -10, 2, -16, 8, -12, 6, -7, 4);
      b.l(r[3], -6, -4, -12, -7, -15, -7, -16, -6);
      b.l(r[4], -13, -6, -12, -6);
      b.l(w[3], -15, -7, -16, -2, -15, 2, -17, 5, -18, 8);
      b.l(w[4], -14, -7, -15, -2, -14, 2, -16, 5, -17, 8);
      b.d(r[3], -11, -3, -10, -2, -16, 3, -7, 1);
    }
  } else {
    a.b(r[0], r[2], 0, -2, -3, -7, -8, -8, -11, -5, -10, 1, -6, 3, -2, 2, -8, 7, -16, 9, -10, 10, -11, 14, -4, 11, 2, 5, 3, 0, 8, -4, 9, -8, 6, -9, 2, -7);
    a.f(r[1], -9, -6, -2, -2, -4, 1, -8, 0, -5, -2);
    a.l(r[4], -8, -7, -5, -6, -3, -4);
    a.l(r[3], -8, 8, -4, 6, -1, 3);
    a.l(w[4], -10, 9, -8, 9, -8, 12);
    a.l(r[4], 3, -6, 6, -8);
    a.f(r[1], 4, -3, 7, -7, 6, -4);
  }
  a.b(r[0], r[3], -3, -1, -1, -3, 2, -2, 3, 1, 1, 3, -2, 2);
  a.d(w[4], -1, -2, 0, -2, -2, 0);
}
function redSkirt(p: Loom) {
  p.shape(r[0], w[2], 29, 58, 58, 58, 61, 62, 57, 66, 51, 68, 43, 69, 37, 68, 33, 66, 29, 66, 27, 62);
  p.fill(w[4], 28, 61, 35, 65, 32, 65, 30, 64);
  p.fill(w[4], 35, 64, 40, 67, 46, 65, 51, 64, 53, 66, 48, 67, 42, 68, 38, 67);
  p.shape(r[0], r[2], 39, 46, 51, 46, 55, 51, 59, 57, 63, 59, 60, 63, 55, 65, 49, 65, 44, 67, 38, 66, 34, 64, 30, 64, 26, 61, 31, 59, 35, 54);
  p.fill(r[1], 40, 48, 39, 54, 32, 60, 36, 59, 32, 62, 28, 61, 31, 59, 37, 52);
  p.fill(r[1], 43, 50, 41, 60, 42, 64, 37, 63, 39, 60);
  p.fill(r[1], 48, 52, 51, 59, 54, 62, 49, 63);
  p.fill(r[1], 52, 51, 59, 59, 60, 60, 58, 61, 55, 57);
  p.fill(r[3], 42, 50, 41, 55, 37, 60, 38, 57);
  p.fill(r[3], 44, 51, 47, 51, 48, 59, 47, 63, 43, 63);
  p.fill(r[3], 51, 50, 55, 57, 54, 58);
  p.line(g[2], 28, 61, 33, 63, 37, 63, 41, 65, 45, 65, 50, 63, 55, 63, 60, 61);
  p.line(g[4], 43, 65, 45, 65, 47, 64);
  p.line(g[3], 52, 63, 55, 63);
  p.line(r[0], 35, 61, 38, 58, 39, 55);
  p.line(r[0], 41, 65, 42, 61);
}
export function archer(p: Loom) {
  const m = p.motion;
  const body = p.part('torso').offset(Math.round(m.x * 0.38), m.y);
  const head = body.part('face').offset(Math.round(m.x * 0.4), m.attack(-1, 0, 0, 1, 0, 0, 0, 0));
  if (m.moving) {
    walk(p, 44, 60, r);
  } else {
    // 右脚稍靠前，左脚后撤。宽袖和裙边之间留出收腰，膝部露在裙下。
    const far = p.part('leg', -2.4), near = p.part('leg', 1.4);
    far.shape(w[0], w[2], 34, 60, 43, 62, 41, 70, 36, 78, 34, 83, 28, 82, 31, 75);
    far.fill(w[3], 34, 66, 40, 68, 37, 72, 33, 80, 30, 80);
    far.fill(w[4], 35, 68, 38, 69, 34, 76, 31, 79);
    far.line(r[1], 31, 75, 36, 77);
    far.line(r[3], 31, 74, 35, 75);
    near.shape(w[0], w[3], 49, 62, 56, 61, 57, 73, 60, 83, 54, 85, 50, 74);
    near.fill(w[2], 50, 67, 56, 65, 56, 69, 53, 71, 51, 71);
    near.fill(w[4], 54, 71, 56, 69, 56, 74, 58, 80, 55, 80, 53, 74);
    near.line(r[1], 52, 77, 58, 76);
    near.line(r[3], 52, 76, 57, 75);
    shoes(far, 31, 85, r, true);
    shoes(near, 57, 87);
  }
  redSkirt(body.part('skirt').turn(44, 47, 3 * m.wind + m.gait * 6));
  const locks = head.part('backHair', -5, -0.06).turn(41, 21, 5 * m.wind + 9 * m.travel);
  // 有发束向拉弦方向带起，头后留出弓弦的空间。
  locks.shape(h[0], h[1],
    33, 14, 47, 11, 55, 16, 56, 25, 59, 31, 56, 34, 53, 33, 51, 38, 43, 36, 37, 35,
    34, 38, 27, 37, 28, 34, 22, 35, 18, 33, 24, 32, 28, 28, 25, 29, 22, 27, 27, 26,
    30, 22,
  );
  locks.fill(h[2], 33, 18, 31, 27, 25, 31, 32, 30, 28, 34, 35, 31, 35, 25);
  locks.fill(h[3], 31, 24, 29, 27, 26, 28, 28, 28, 31, 27);
  locks.line(h[3], 54, 24, 55, 29, 57, 31);
  locks.line(h[2], 35, 29, 33, 33, 29, 35);
  locks.line(h[4], 31, 26, 29, 28);
  locks.line(h[3], 31, 31, 34, 28);
  const arm = body.part('sleeve', m.rear ? -1 : 2.5).turn(51, 36, m.breath * 2 + m.gait * 8 + m.guard(3, 12, 23, 21, 8, 1)
    + m.melee(6, 19, 28, 16, -5, -13, -9, -3) + m.attack(-4, -6, -4, -7, -3, 4, 7, 3) + m.hit(-12, 19, 13, 6));
  // 执弓臂，白袖从肘部垂下。袖口刻意留下间断的朱砂织纹。
  arm.shape(w[0], w[2], 49, 34, 56, 33, 61, 35, 63, 33, 66, 32, 68, 41, 64, 47, 61, 54, 58, 53, 53, 50, 50, 44);
  arm.fill(w[4], 52, 37, 58, 36, 62, 34, 61, 40, 58, 46, 58, 51, 54, 48, 55, 44);
  arm.fill(w[3], 53, 37, 56, 36, 54, 45, 53, 45);
  arm.fill(w[3], 63, 36, 64, 35, 65, 42, 61, 50, 59, 51);
  arm.line(r[2], 65, 34, 66, 39, 64, 43, 61, 49, 59, 51);
  arm.line(r[3], 63, 36, 63, 38);
  arm.line(r[3], 62, 41, 61, 43);
  arm.dot(r[2], 59, 46, 58, 47);
  arm.shape(s[0], s[3], 66, 34, 71, 35, 74, 39, 68, 40);
  arm.line(s[4], 67, 35, 71, 36);
  // 交领、腹带和两条御札。
  body.shape(r[0], r[2], 37, 35, 43, 31, 48, 32, 54, 36, 52, 47, 39, 48);
  body.fill(w[4], 40, 34, 43, 33, 48, 40, 46, 43);
  body.fill(w[4], 50, 34, 52, 36, 46, 45, 43, 45);
  body.line(r[0], 50, 34, 43, 45);
  body.line(r[3], 41, 41, 43, 44);
  body.bar(r[0], 38, 45, 15, 5);
  body.bar(r[2], 39, 46, 13, 2);
  body.bar(g[3], 40, 48, 13);
  const tags = body.part('ribbon').turn(41, 48, 8 * m.wind + 16 * m.travel);
  tags.shape(w[0], w[4], 39, 48, 42, 49, 38, 55, 37, 54, 34, 58, 32, 56, 35, 51, 37, 52);
  tags.shape(w[0], w[4], 42, 48, 43, 49, 43, 54, 44, 55, 42, 60, 39, 58, 41, 55, 39, 53);
  tags.line(r[3], 37, 52, 35, 55);
  tags.dot(r[3], 41, 52, 42, 56, 41, 57);
  knot(body.part('ribbon', 8), 41, 47);
  const elbow = body.part('sleeve', 6.5, 0, 0.08).turn(38, 36, m.gait * 13 + m.guard(-2, -12, -26, -24, -9, 0)
    + m.melee(-8, -23, -37, -24, -12, 1, -5, 0) + m.attack(12, 23, 21, 18, 11, 0, -5, 0) + m.hit(10, 24, 18, 10));
  // 近臂与张开的宽袖。
  elbow.shape(w[0], w[2], 41, 33, 36, 33, 28, 36, 23, 41, 21, 49, 19, 53, 23, 52, 27, 55, 31, 50, 37, 46, 41, 39);
  elbow.fill(w[4], 37, 34, 33, 40, 30, 46, 26, 49, 21, 51, 23, 44, 30, 38);
  elbow.fill(w[3], 28, 40, 28, 45, 25, 48, 32, 43, 34, 37);
  elbow.line(r[2], 21, 51, 28, 47, 36, 37);
  elbow.line(r[3], 25, 45, 26, 44);
  elbow.line(r[3], 28, 42, 29, 41);
  elbow.fill(r[1], 27, 39, 30, 35, 38, 33, 35, 40, 28, 42);
  const bowDepth = m.rear ? -1.5 : 6 + 1.6 * m.swing;
  const bow = arm.pin(72, 38).turn(72, 38, m.run(7, 9, 8, 3, -2, -3, 3, 6)
    + m.guard(-6, -17, -33, -33, -15, -4) + m.melee(14, 31, 5, -42, -68, -91, -50, -12)
    + m.attack(-1, -2, 0, 3, 1, -3, -4, -2) + m.hit(-8, -2, 6, 2)).part('wood', bowDepth);
  // 满弓时手指、羽尾和弓弦共用弦扣。放箭后弦越过弓身回弹两次，收势再搭上新箭。
  const pull = m.attack(-4, -8, 22, 17, 19, 14, 8, 3);
  // 贴身时卸弦，用弓梢从下方挑击，搭箭的手收回腰间。
  const parry = (m.close || m.guarding) && m.frame > 0 && m.frame < (m.close ? 7 : 5);
  const nock = parry ? 63 : 46 + pull;
  bow.part('ribbon', bowDepth - 0.6).line('#ffe4a5', 63, 9, nock, 36, 63, 66);
  bow.release(73,36);
  const released = m.striking && m.frame >= 2 && m.frame <= 5;
  const hand = (parry ? elbow.pin(30, 39) : released ? body.offset(m.attack(0, 0, -9, -12, -10, -3, 0, 0), m.attack(0, 0, -1, 0, 3, 4, 0, 0))
    : bow.offset(pull, 0)).part('hand', m.rear ? 2 : 7.6);
  hand.fill(s[3], 28, 39, 31, 36, 39, 35, 40, 38, 32, 40);
  hand.line(s[4], 29, 38, 38, 36);
  hand.line(r[2], 33, 36, 34, 39);
  hand.line(r[2], 34, 35, 36, 38);
  if (!m.rear && !turnHead(head, 44, 24, h, 'archer')) {
    complexion(head, 44, 24);
    bangs(head, 44, 24, h, 'wisps');
    archerEyes(head, 44, 24);
  }
  if (!m.rear) {
    const band = head.part('headdress', 10.5);
    band.line(h[0], 31, 15, 37, 12, 48, 12, 53, 13);
    band.line(w[3], 31, 14, 38, 11, 48, 11, 53, 13);
    band.line(w[4], 33, 14, 38, 12, 47, 12);
    bowRibbon(head.part('ribbon', 10).turn(31, 14, 7 * m.wind), 31, 14);
    band.shape(w[0], frost, 29, 11, 33, 12, 31, 16, 27, 15);
    band.dot(r[3], 30, 13, 31, 13, 30, 14);
    band.fill(w[4], 29, 16, 31, 16, 27, 22, 25, 19);
    band.dot(r[3], 28, 18, 29, 17);
  }
  // 手指扣住箭尾，弓弦从脸颊背后穿过。
  bow.shape(g[0], g[2], 61, 6, 64, 6, 72, 17, 76, 27, 77, 39, 75, 49, 72, 57, 65, 68, 62, 68, 63, 64, 69, 54, 72, 44, 73, 36, 72, 27, 68, 17, 61, 9);
  bow.line(g[4], 63, 7, 70, 17, 74, 28, 75, 35);
  bow.line(g[3], 73, 44, 71, 53, 64, 66);
  bow.bar(r[0], 72, 32, 6, 12);
  bow.bar(r[2], 73, 33, 4, 10);
  bow.bar(w[4], 73, 33, 4, 2);
  bow.bar(g[4], 73, 42, 4, 2);
  if (!parry && (!released || m.frame === 2)) {
    const arrow = bow.attach('blade', nock, 36, 0.55, 0.035).offset(pull, 0);
    arrow.bar(g[0], 39, 36, 43, 2);
    arrow.bar(g[4], 40, 36, 41);
    arrow.shape(w[0], w[4], 42, 36, 46, 34, 50, 34, 47, 36, 51, 39, 45, 39);
    arrow.shape(r[0], r[2], 79, 33, 87, 36, 79, 40, 81, 37, 78, 36, 81, 35);
    arrow.line(frost, 80, 36, 85, 36);
    arrow.dot(r[4], 82, 35, 83, 35);
  }
  if (released) {
    hand.line(s[0], 42, 37, 47, 34);
    hand.line(s[4], 42, 38, 47, 35);
    hand.line(s[1], 42, 39, 47, 39);
    if (m.frame === 2 || m.frame === 3) {
      bow.line(g[4], 78, 34, 93, 34);
      bow.line(g[3], 81, 39, 99, 39);
      spark(bow, m.frame === 2 ? 80 : 90, 36, g[4], m.frame === 2 ? 3 : 2);
    }
  }
  p = p.part('flame', 12);
  if (m.close) {
    if (m.frame === 3) trail(p, [64, 83], [87, 82], [96, 67], 3, g);
    if (m.frame === 4) trail(p, [84, 73], [108, 65], [103, 54], 4, g);
    if (m.frame === 5) trail(p, [99, 62], [108, 56], [104, 43], 2, g);
    spark(bow, 62, 68, g[4], m.melee(0, 0, 1, 3, 4, 2, 0, 0));
  }
  fist(hand, 42, 37);
  fist(bow.attach('hand', 72, 38, 1.7), 72, 38, true);
  bow.line(g[0], 62, 8, 60, 5, 60, 3);
  bow.dot(g[4], 61, 5, 61, 6, 61, 4);
  bow.line(g[0], 64, 68, 62, 70, 61, 70);
  bow.dot(g[4], 62, 69, 63, 68);
  bow.dot(g[5], 64, 8, 72, 21, 74, 27, 67, 62);
  if (m.rear) {
    // 反面弓弦从背后透出，箭筒压在肩带上，羽尾跟随张弓的手臂。
    backCoat(body, 44, 47, w, r);
    const quiver = body.part('wood', 7.6, -0.06, -0.09).turn(40, 45, 5 * m.wind + 3 * m.gait + (m.axial ? 0 : 7));
    quiver.line(g[0], 50, 33, 33, 48);
    quiver.line(g[2], 51, 33, 34, 48);
    for (const x of [26, 29, 32]) {
      quiver.line(g[0], x, 23, x + 4, 37);
      quiver.line(w[2], x - 1, 25, x + 1, 30);
      quiver.line(w[4], x, 24, x + 1, 28);
      quiver.dot(r[2], x, 26);
    }
    quiver.shape(g[0], h[1], 26, 32, 36, 30, 42, 52, 33, 54);
    quiver.line(g[3], 27, 33, 36, 31);
    quiver.line(h[3], 29, 35, 34, 51);
    quiver.line(g[2], 32, 50, 41, 48);
    turnHead(head, 44, 24, h, 'archer');
    head.part('headdress', 10).line(w[3], 31, 17, 42, 20, 55, 18);
    bowRibbon(head.part('ribbon', 11).turn(35, 17, 7 * m.wind), 35, 17);
  }
}

const lacquer = palette('2c163d 461e53 60326d 854e91 b478a7 e6aad3');

export function shrineKeeper(p: Loom) {
  const hair = lacquer;
  const m = p.motion;
  const lift = m.run(-2, -3, -5, -6, -6, -5, -3, -2) + m.attack(-1, -2, -4, -3, -1, 1, 1, 0)
    + m.cast(0, -1, -2, -3, -4, -4, -2, -1);
  const body = p.part('torso').offset(Math.round(m.x * 0.67), m.moving ? lift : lift + m.y);
  const head = body.part('face').offset(Math.round(m.x * 0.44), m.run(0, 0, 1, 1, 1, 0, 0, 0));
  const locks = head.part('backHair', -6, -0.07, -0.04).turn(41, 19, m.wind * 5 + 14 * m.travel);
  // 风把长发与蝴蝶结的底带向后托起。
  locks.shape(hair[0], hair[1],
    31, 18, 46, 11, 54, 16, 58, 26, 58, 35, 61, 40, 64, 42, 63, 45, 59, 44, 57, 42,
    59, 49, 55, 51, 48, 44, 38, 42, 31, 47, 25, 46, 27, 43, 20, 45, 15, 42, 11, 36,
    15, 38, 20, 37, 16, 35, 22, 35, 27, 31, 30, 25,
  );
  locks.fill(hair[2], 36, 26, 32, 34, 27, 38, 22, 41, 16, 40, 22, 38, 26, 35, 29, 31, 29, 33);
  locks.fill(hair[2], 53, 24, 57, 29, 56, 34, 61, 41, 59, 40, 55, 37);
  locks.line(hair[3], 33, 29, 30, 35, 25, 38, 20, 39);
  locks.line(hair[3], 26, 41, 22, 42, 16, 41);
  locks.line(hair[4], 27, 35, 25, 36);
  locks.line(hair[2], 31, 38, 31, 41, 28, 44);
  locks.line(hair[3], 58, 37, 61, 41, 64, 42);
  locks.shape(r[0], r[2], 34, 10, 27, 11, 25, 21, 18, 26, 21, 26, 19, 31, 26, 27, 30, 22, 32, 15);
  locks.line(w[3], 23, 24, 22, 29);
  locks.line(r[3], 20, 26, 26, 22, 30, 15);
  if (!m.rear) bowRibbon(head.part('ribbon', 1.5, 0.02).turn(43, 11, m.wind * 3), 43, 11, true);
  const far = body.part('leg', -2.5, 0.1).turn(40, 63, m.breath * 6 + m.run(9, 15, 20, 23, 17, 9, 5, 4)
    + m.guard(-2, 2, 18, 15, 4, 0) + m.melee(2, -9, 13, 26, 31, 19, 11, 4)
    + m.attack(-6, -8, 9, 18, 15, 10, 4, 0) + m.hit(-20, -16, -8, 2));
  // 腾身时后腿收起，足尖外转，前脚正要落地。
  far.shape(s[0], s[3], 39, 62, 45, 64, 40, 73, 36, 77, 32, 76, 24, 70, 26, 66, 34, 70);
  far.fill(s[4], 35, 71, 41, 68, 36, 75, 33, 74);
  far.shape(w[0], w[3], 24, 65, 34, 70, 31, 76, 22, 70);
  far.fill(frost, 24, 67, 31, 70, 30, 73, 25, 71);
  shoes(far, 23, 71, h, true, true);
  const near = body.part('leg', 1.5, 0, 0.09).turn(50, 65, m.breath * -3 + m.run(22, 26, 31, 38, 43, 37, 29, 23)
    + m.guard(-4, -12, -23, -21, -11, -3) + m.melee(7, 16, 9, -13, -19, -9, -1, 4)
    + m.attack(8, 11, 0, -13, -17, -9, 0, 3) + m.hit(-21, -17, -12, -5));
  near.shape(s[0], s[4], 48, 61, 56, 62, 54, 74, 52, 83, 47, 82, 47, 73);
  near.fill(s[2], 48, 68, 54, 66, 54, 69, 48, 71);
  near.line(s[3], 48, 72, 49, 74);
  near.shape(w[0], w[3], 46, 76, 54, 74, 52, 84, 47, 84);
  near.fill(frost, 49, 76, 53, 75, 51, 82, 49, 82);
  shoes(near, 50, 87, h, false, true);
  const skirt = body.part('skirt').turn(45, 50, 4 * m.wind + 9 * m.travel);
  redSkirt(skirt);
  skirt.line(w[4], 28, 60, 32, 62, 36, 62, 42, 64, 46, 64, 52, 62, 58, 62, 61, 60);
  skirt.line(w[4], 31, 61, 33, 59, 35, 61);
  skirt.line(w[4], 40, 63, 42, 61, 44, 63);
  skirt.line(w[4], 50, 62, 51, 60, 54, 62);
  skirt.line(w[4], 55, 61, 57, 59, 59, 61);
  // 无袖上衣和分离的小袖。
  body.shape(r[0], r[2], 35, 37, 41, 30, 52, 31, 57, 37, 52, 46, 55, 51, 49, 54, 39, 53, 35, 49, 38, 46);
  body.fill(r[1], 38, 38, 42, 45, 46, 45, 43, 48, 38, 48, 39, 51, 36, 49, 38, 46);
  body.fill(r[3], 48, 36, 52, 37, 53, 41, 50, 42);
  body.line(w[4], 37, 34, 43, 38, 47, 38, 52, 34);
  body.line(w[3], 36, 35, 43, 39, 47, 39, 53, 35);
  body.bar(r[0], 38, 47, 15, 4);
  body.bar(w[4], 38, 48, 15);
  body.bar(g[3], 39, 49, 13);
  body.shape(g[0], g[3], 45, 37, 47, 36, 50, 46, 46, 45, 43, 46);
  body.line(g[5], 46, 38, 45, 44);
  knot(body.part('ribbon', 7.5), 46, 37);
  const arm = body.part('sleeve', 5.4 + m.swing * 2).turn(55, 36, m.breath * 5 + m.run(7, 12, 15, 12, 7, 2, -1, 1)
    + m.guard(7, 18, 32, 29, 14, 2) + m.melee(-8, -24, -10, 13, 34, 42, 31, 8)
    + m.cast(12, 14, 0, -14, -20, -15, -6, 0) + m.attack(-20, -30, -4, 18, 33, 23, 9, 1) + m.hit(-13, 23, 13, 4));
  arm.shape(s[0], s[3], 53, 34, 57, 35, 60, 39, 58, 43, 53, 40);
  arm.fill(s[4], 54, 35, 57, 36, 59, 39);
  arm.shape(w[0], w[3], 57, 39, 61, 38, 64, 35, 66, 33, 70, 38, 67, 46, 69, 54, 65, 60, 61, 57, 58, 52, 56, 47, 55, 42);
  arm.fill(frost, 57, 42, 63, 38, 65, 37, 64, 45, 65, 51, 65, 57, 60, 51);
  arm.fill(w[2], 57, 43, 60, 46, 58, 47, 59, 51, 56, 46);
  arm.line(r[1], 56, 43, 57, 40, 60, 39);
  arm.line(r[2], 65, 35, 68, 39, 65, 46, 67, 53, 65, 57);
  arm.line(r[3], 65, 39, 65, 41);
  arm.line(r[3], 64, 44, 64, 46);
  arm.line(r[3], 65, 49, 65, 51);
  const rear = body.part('sleeve', 1.2, 0.09).turn(36, 37, 4 * m.wind + 18 * m.travel
    + m.guard(-10, -36, -51, -49, -23, -4) + m.melee(0, 5, 10, 36, 44, 27, 8, 0)
    + m.cast(-11, -18, 13, 28, 34, 27, 13, 2) + m.attack(-23, -37, 10, 28, 26, 14, 6, 0) + m.hit(22, 13, 2, 0));
  rear.shape(s[0], s[3], 36, 35, 38, 38, 35, 44, 30, 45, 31, 40);
  rear.line(s[4], 32, 41, 35, 38);
  rear.shape(w[0], w[3], 34, 42, 37, 46, 33, 51, 30, 58, 25, 62, 18, 61, 15, 64, 16, 57, 20, 53, 16, 47, 24, 44, 26, 39);
  rear.fill(w[4], 34, 44, 29, 44, 24, 48, 24, 51, 19, 58, 17, 61, 21, 59, 26, 59, 27, 53, 33, 48);
  rear.fill(w[2], 22, 49, 22, 54, 21, 58, 26, 52, 27, 50, 32, 50, 30, 56, 27, 58, 28, 55, 24, 59, 18, 62, 21, 53);
  rear.line(r[2], 34, 42, 35, 46, 33, 49);
  rear.line(r[2], 25, 43, 19, 48, 21, 53, 19, 60, 16, 62);
  rear.dot(r[2], 26, 45, 25, 46, 24, 48, 23, 49, 24, 54, 23, 55, 21, 57, 21, 58);
  backCoat(body, 45, 47, r, w);
  if (!turnHead(head, 45, 24, hair, 'keeper')) {
    face(head, 45, 24, r, 'bright');
    bangs(head, 45, 24, hair, 'split');
    const fringe = head.part('fringe', 9.7);
    fringe.line(hair[0], 33, 18, 31, 22, 32, 26, 35, 29);
    fringe.line(hair[3], 34, 17, 33, 22, 35, 26);
    fringe.line(hair[3], 39, 16, 38, 20);
    fringe.line(hair[2], 54, 17, 57, 22, 58, 27);
    for (const [x, y, sign] of [
      [35, 28, -1],
      [56, 27, 1],
    ]) {
      const a = nib(fringe, x, y, sign < 0);
      a.b(hair[0], hair[2], -2, -4, 2, -2, 4, 4, 4, 8, 2, 12, 1, 8, -2, 5);
      a.b(r[0], w[3], -3, 0, 2, -2, 5, 5, 0, 7);
      a.l(frost, -1, 0, 1, 5);
      a.l(r[2], -3, 1, 2, -1);
      a.l(r[2], 0, 6, 4, 4);
      a.d(r[2], 0, 3, 1, 3);
    }
  } else if (m.rear) {
    bowRibbon(head.part('ribbon', 12).turn(44, 14, m.wind * 4), m.axial ? 45 : 41, 14, true);
    const tie = head.part('ribbon', 11, 0, -0.07).turn(44, 14, (m.axial ? 0 : 13) + 8 * m.wind);
    tie.shape(r[0], r[2], 40, 17, 46, 17, 39, 37, 37, 32, 33, 33);
    tie.shape(r[0], r[3], 43, 17, 48, 17, 54, 35, 49, 33, 47, 38);
    tie.line(w[4], 36, 30, 41, 31);
    tie.line(w[4], 47, 31, 52, 30);
  }
  const cards = rear.part('ribbon', 4.5, -0.13).turn(22, 42, -m.swing * 17);
  // 左手两张御札，右手御币。
  for (const [x, y, slant] of [
    [15, 28, -5],
    [20, 27, 0],
  ]) {
    cards.shape(r[0], w[4], x + slant, y, x + slant + 5, y - 1, x + 5, y + 15, x, y + 15);
    cards.line(r[2], x + slant + 1, y + 2, x + slant + 4, y + 1);
    cards.line(r[2], x + slant + 2, y + 4, x + 3, y + 11);
    cards.dot(r[3], x + slant + 3, y + 6, x + 2, y + 9, x + 4, y + 9);
  }
  fist(rear.part('hand', 6), 22, 42);
  const wand = arm.pin(67, 35).turn(67, 35, 4 * m.breath + m.gait * 9
    + m.guard(2, 11, 23, 25, 8, 1) + m.melee(-11, -23, 18, 68, 107, 122, 69, 17)
    + m.cast(7, 19, 13, 6, -3, 5, 13, 3) + m.attack(-10, -16, 24, 59, 78, 52, 23, 6) + m.hit(-15, 7, 12, 4))
    .part('wood', 8 + m.swing * 2, 0.07, -0.04, [67, 35]);
  wand.shape(g[0], g[2], 60, 53, 73, 4, 76, 4, 63, 54);
  wand.line(g[4], 62, 51, 74, 6);
  wand.line(g[1], 73, 8, 82, 10);
  const flutter = m.wind * 9 + 25 * m.travel + m.attack(14, 20, -7, -38, -56, -5, 22, 11)
    + m.guard(-3, -8, -19, -14, -9, -2) + m.melee(-3, 12, -21, -46, -80, -68, -17, 13);
  shide(wand.attach('ribbon', 81, 10, 0, 0.04, 0.1).turn(81, 10, flutter), 81, 10, true);
  shide(wand.attach('ribbon', 71, 7, -0.4, 0, -0.12).turn(71, 7, flutter * 0.76), 71, 7);
  fist(arm.part('hand', 10 + m.swing * 2), 67, 35, true);
  p = p.part('flame', 13);
  if (m.casting) {
    prayerLight(wand, 75, 20, r);
    const orbit = m.cast(0, 14, 25, 36, 43, 47, 50, 0);
    if (orbit) {
      for (let i = 0; i < 4; i++) {
        const angle = Math.PI * (i * 0.5 + m.frame * 0.16);
        const x = 45 + Math.round(orbit * Math.cos(angle));
        const y = 54 + Math.round(orbit * Math.sin(angle) * 0.43) - m.frame * 2;
        if (Math.abs(x - 45) < 12 && y < 44) continue;
        const tag = p.part('ribbon', 3 + Math.sin(angle) * 15).offset(x, y).turn(0, 0, angle * 180 / Math.PI + 18);
        tag.shape(r[0], w[4], -2, -5, 2, -5, 2, 5, -2, 5);
        tag.line(r[2], -1, -3, 1, -3);
        tag.line(r[2], 0, -1, 0, 3);
        tag.dot(r[3], -1, 1, 1, 0, 1, 3);
      }
    }
  }
  if (m.close) {
    if (m.frame === 2) trail(p, [63, -1], [79, 1], [89, 8], 2, r);
    if (m.frame === 3) trail(p, [83, 5], [106, 11], [103, 37], 5, g);
    if (m.frame === 4) trail(p, [104, 35], [109, 62], [92, 68], 4, r);
    if (m.frame === 5) trail(p, [93, 67], [85, 76], [77, 74], 2, g);
    spark(wand, 74, 4, g[4], m.melee(0, 0, 1, 3, 4, 2, 0, 0));
  }
  if (m.striking && m.frame < 6) {
    if (m.frame === 2) trail(p, [63, 0], [84, 0], [91, 15], 2, r);
    if (m.frame === 3) trail(p, [84, 7], [101, 15], [103, 28], 4, r);
    if (m.frame === 4) trail(p, [102, 24], [107, 40], [96, 51], 2, g);
    wand.release(75,5);
    spark(wand, 75, 5, g[4], m.attack(1, 3, 4, 3, 2, 1, 0, 0));
    scatter(p, 92, 36, r, m.attack(0, 0, 4, 9, 13, 17, 0, 0));
  }
}
