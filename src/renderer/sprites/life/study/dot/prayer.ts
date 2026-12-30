import { backCoat, turnHead } from './angles';
import { type Loom, jade as j, silk as w, violet as h, gold as g, frost, skin as s } from '../../../dot/loom';
import { bangs, face, gem, nib, shoes, fist } from '../../../dot/brush';
import { walk } from '../../../dot/steps';
import { prayerLight, scatter, spark, trail } from '../../../dot/glints';

function relic(p: Loom, x: number, y: number) {
  const b = nib(p, x, y);
  b.b(g[0], g[2], -2, 6, 2, 6, 1, 63, -1, 63);
  b.l(g[4], 0, 7, 0, 61);
  b.l(g[3], -1, 14, -1, 28);
  for (const dy of [9, 13, 39, 58]) {
    b.l(g[0], -2, dy, 2, dy);
    b.l(g[3], -2, dy - 1, 2, dy - 1);
    b.d(g[5], -1, dy - 1);
  }
  for (const flip of [false, true]) {
    const a = nib(p, x, y, flip);
    a.b(g[0], g[2], 0, -6, -4, -8, -8, -7, -10, -4, -10, 1, -8, -1, -7, 4, -4, 7, 0, 8);
    a.f(g[4], -1, -5, -5, -7, -8, -5, -9, -2, -6, -4, -3, -3);
    a.l(g[0], -7, 0, -6, 5, -4, 5, -4, 7, -2, 7);
    a.l(g[4], -6, 0, -5, 4, -2, 6);
  }
  b.l(g[3], -2, 10, 2, 10);
  b.d(g[4], 0, 9, -1, 10);
  b.o(j[0], 0, 0, 6);
  b.o(j[2], 0, 0, 5);
  b.o(j[3], 1, -1, 4);
  b.o(j[4], 1, 0, 3);
  b.o(frost, -1, -2, 1);
  b.d(j[5], 3, 1, 2, 2, -2, 4);
  b.b(g[0], g[3], 0, -12, 3, -8, 0, -4, -3, -8);
  b.l(g[5], 0, -11, -1, -8);
  b.l(g[4], -5, 6, -2, 7, 3, 7, 5, 6);
}
export function maiden(p: Loom) {
  const m = p.motion;
  const body = p.part('torso').offset(Math.round(m.x * 0.42), m.y);
  const head = body.part('face').offset(Math.round(m.x * 0.45), m.attack(0, -1, -1, 0, 1, 1, 0, 0));
  const locks = head.part('backHair', -5, -0.05).turn(46, 23, 4 * m.wind + 10 * m.travel);
  // 让长发从肩后分出三束，空隙透出地色。
  locks.shape(h[0], h[1],
    35, 18, 43, 9, 51, 9, 58, 17, 60, 36, 63, 44, 66, 50, 66, 56, 63, 52, 64, 62,
    61, 67, 57, 61, 46, 64, 39, 63, 34, 67, 20, 69, 25, 65, 28, 61, 19, 64, 15, 62,
    22, 58, 29, 46, 34, 31,
  );
  locks.fill(h[2], 37, 19, 47, 20, 38, 41, 37, 59, 31, 64, 25, 66, 30, 62, 33, 51, 26, 59, 19, 62, 25, 57, 30, 47, 35, 42);
  locks.fill(h[3], 36, 28, 35, 43, 31, 50, 25, 56, 31, 46);
  locks.fill(h[2], 54, 22, 58, 24, 58, 36, 62, 45, 59, 44, 59, 52, 62, 59, 57, 55);
  locks.line(h[4], 31, 45, 30, 50, 25, 54);
  locks.line(h[3], 36, 53, 33, 61, 28, 65);
  locks.line(h[4], 57, 29, 58, 38, 61, 43);
  const tuft = locks.part('mane', -2, -0.06).turn(32, 37, 6 * m.wind + m.gait * 4);
  tuft.shape(h[0], h[2], 32, 37, 33, 46, 25, 54, 15, 57, 11, 61, 16, 59, 13, 64, 17, 63, 16, 67, 22, 65, 26, 58, 32, 56, 36, 45);
  tuft.fill(h[3], 25, 50, 19, 57, 16, 58, 21, 57, 18, 61, 25, 56);
  tuft.line(h[4], 16, 57, 21, 55, 23, 53);
  tuft.line(h[2], 32, 32, 26, 43, 24, 49, 19, 53);
  tuft.line(h[3], 35, 39, 30, 44, 27, 50, 23, 55);
  if (m.moving) {
    walk(p, 47, 62, j);
  } else {
    // 脚踝留在袍摆下，施术转身时仍落在原处。
    const near = p.part('leg', 1.6), far = p.part('leg', -2.4);
    far.shape(w[0], w[2], 40, 75, 47, 75, 44, 84, 39, 84);
    near.shape(w[0], w[3], 49, 73, 57, 73, 56, 82, 51, 83);
    shoes(far, 41, 87, j);
    shoes(near, 53, 86, j);
  }
  const skirt = p.part('skirt').offset(Math.round(m.x * 0.25), m.idle ? 0 : m.y)
    .turn(47, 50, 1.8 * m.wind + m.gait * 7);
  // 衣褶从腰向下散开。里裙的阴影比白袖偏冷。
  skirt.shape(w[0], w[2], 42, 47, 52, 48, 54, 56, 59, 67, 58, 70, 63, 76, 56, 78, 54, 81, 48, 83, 41, 81, 36, 82, 34, 78, 28, 77, 31, 72, 36, 65);
  skirt.fill(w[3], 46, 52, 44, 65, 43, 78, 40, 79, 34, 79, 36, 73, 33, 75, 38, 67);
  skirt.fill(frost, 42, 58, 39, 70, 36, 76, 38, 74, 36, 79, 41, 77);
  skirt.fill(frost, 48, 55, 51, 55, 52, 69, 53, 78, 50, 81, 45, 80);
  skirt.fill(w[3], 53, 62, 58, 68, 57, 72, 60, 75, 56, 75);
  skirt.line(w[1], 41, 69, 41, 77);
  skirt.line(w[1], 54, 69, 56, 78);
  skirt.line(g[2], 31, 76, 36, 77, 38, 80, 43, 79, 48, 81, 54, 79, 56, 76, 61, 75);
  skirt.line(g[4], 36, 76, 39, 79, 43, 78);
  skirt.line(g[4], 48, 80, 52, 79);
  const sash = skirt.part('ribbon', 6.7).turn(47, 50, 3 * m.wind - 4 * m.gait);
  sash.shape(j[0], j[2], 44, 48, 50, 48, 51, 66, 53, 72, 49, 78, 45, 74, 41, 74, 43, 66);
  sash.fill(j[1], 45, 51, 47, 54, 45, 72, 43, 73, 44, 66);
  sash.fill(j[3], 48, 54, 49, 56, 50, 70, 48, 67);
  sash.line(g[3], 45, 52, 44, 67, 43, 73, 46, 72, 49, 76, 52, 72, 50, 63, 49, 53);
  gem(sash, 48, 70, j);
  const arm = body.part('sleeve', 3.4 + m.swing).turn(54, 37, 3 * m.breath - 8 * m.gait + m.guard(2, 12, 19, 18, 9, 1)
    + m.melee(-9, -17, -9, 7, 22, 21, 14, 3) + m.cast(-2, -7, -15, -21, -20, -13, -6, -1)
    + m.attack(-14, -25, -19, -6, -3, 0, 5, 2)
    + m.hit(-12, 14, 10, 3));
  // 举杖的手与宽袖。
  arm.shape(j[0], j[1], 53, 34, 59, 36, 63, 42, 68, 42, 68, 53, 65, 64, 59, 68, 54, 60, 54, 52, 49, 47);
  arm.fill(j[2], 55, 37, 58, 38, 61, 44, 65, 43, 61, 53, 63, 62, 59, 63, 55, 56);
  arm.fill(j[3], 56, 39, 59, 44, 59, 51, 58, 48);
  arm.line(g[2], 59, 39, 61, 47, 59, 59, 63, 64);
  arm.shape(w[0], w[3], 65, 40, 71, 39, 71, 53, 67, 61, 61, 65, 64, 56);
  arm.line(w[4], 67, 42, 68, 52, 64, 61);
  arm.line(g[4], 65, 42, 65, 51, 64, 56);
  const staff = arm.pin(73, 43).turn(73, 43, 2 * m.breath + 6 * m.gait
    + m.guard(3, 13, 32, 30, 16, 3) + m.melee(-8, -14, 23, 68, 101, 112, 62, 11)
    + m.cast(0, -4, -4, 0, 5, 4, 2, 0) + m.attack(-6, -8, 22, 44, 48, 34, 12, 4) + m.hit(-21, -16, 5, 3))
    .part('wood', 6 + m.swing * 2, -0.03, -0.05, [73, 43]);
  relic(staff.attach('headdress', 75, 19, 0.6), 75, 19);
  fist(arm.part('hand', 8 + m.swing * 2), 73, 43, true);
  // 腰带与领。
  body.shape(w[0], w[3], 36, 36, 42, 31, 53, 32, 58, 39, 52, 49, 40, 50);
  body.fill(w[4], 40, 35, 46, 34, 54, 36, 54, 40, 46, 48, 43, 46);
  body.fill(s[2], 44, 31, 52, 32, 49, 36, 47, 36);
  body.fill(s[3], 46, 34, 50, 34, 48, 36);
  body.fill(j[2], 40, 34, 43, 33, 52, 42, 49, 46);
  body.line(j[0], 52, 34, 45, 48);
  body.line(j[2], 53, 34, 45, 48);
  body.line(g[3], 54, 35, 46, 47);
  body.bar(g[0], 40, 47, 15, 5);
  body.bar(g[2], 40, 48, 14, 2);
  body.bar(g[4], 43, 48, 9);
  gem(body, 48, 49, j);
  const hand = body.part('sleeve', 6.1, -0.07).turn(38, 38, 4 * m.breath - 9 * m.gait
    + m.guard(-4, -10, -21, -17, -6, 0) + m.melee(5, 20, 16, 5, -7, -15, -10, -3)
    + m.cast(-9, 1, 16, 26, 21, 13, 4, 1) + m.attack(12, 24, 17, 0, -11, -8, 0, 3) + m.hit(20, 12, -6, -4));
  hand.shape(j[0], j[2], 38, 33, 43, 36, 41, 47, 39, 53, 35, 59, 30, 62, 26, 61, 22, 44, 29, 42, 32, 36);
  hand.fill(j[1], 31, 42, 35, 38, 40, 38, 36, 42, 38, 42, 36, 52, 31, 57, 30, 52);
  hand.fill(j[3], 32, 37, 36, 35, 39, 36, 36, 36, 31, 41);
  hand.line(g[3], 36, 35, 40, 38, 36, 42);
  hand.line(j[4], 36, 46, 33, 51, 31, 57);
  hand.shape(w[0], w[3], 21, 40, 27, 38, 30, 41, 28, 49, 31, 59, 29, 64, 26, 61, 23, 56);
  hand.fill(frost, 23, 42, 27, 40, 28, 42, 26, 48, 28, 59, 25, 55);
  hand.line(g[2], 26, 39, 25, 48, 27, 56, 28, 61);
  const palm = hand.part('hand', 9.4);
  palm.shape(s[0], s[3], 24, 44, 20, 40, 17, 38, 14, 34, 18, 36, 21, 36, 24, 34, 22, 38, 27, 40);
  palm.fill(s[4], 17, 37, 22, 37, 21, 39);
  palm.line(s[1], 17, 36, 19, 38);
  backCoat(body, 47, 49, w, j);
  if (!turnHead(head, 47, 23, h, 'maiden')) {
    face(head, 47, 23, j, 'calm');
    bangs(head, 47, 23, h, 'wisps');
    const fringe = head.part('fringe', 9.8);
    fringe.shape(h[0], h[2], 35, 19, 39, 21, 38, 28, 41, 35, 39, 42, 39, 36, 35, 32, 34, 27);
    fringe.line(h[4], 36, 22, 36, 29, 39, 35);
    fringe.line(h[1], 57, 25, 57, 30, 59, 34, 57, 37);
    fringe.line(h[3], 33, 27, 32, 36, 30, 39);
  }
  const crown = head.part('headdress', 10.7);
  if (m.rear) {
    crown.line(g[0], 33, 15, 47, 19, 60, 15);
    crown.line(g[4], 33, 14, 47, 18, 60, 14);
    gem(crown, m.axial ? 47 : 43, 17, j);
  } else {
    crown.shape(g[0], g[2], 33, 17, 34, 11, 38, 14, 43, 11, 48, 8, 54, 13, 58, 11, 60, 17, 49, 14, 40, 16);
    crown.line(g[4], 34, 13, 36, 15, 43, 13, 46, 10, 49, 10, 55, 14, 58, 13);
    crown.shape(g[0], g[3], 44, 13, 48, 5, 53, 12, 51, 16, 47, 17);
    gem(crown, 48, 12, j);
    crown.oval(g[0], 48, 5, 2);
    crown.oval(j[3], 48, 5, 1);
  }
  for (const x of [32, 60]) {
    const chain = head.part('headdress', x < 40 ? 11 : 8.6, 0, 0.1).turn(x, 18, m.wind * 7 + m.gait * 7);
    chain.bar(g[0], x - 1, 19, 3, 12);
    chain.bar(g[3], x, 19, 2, 11);
    chain.bar(g[4], x, 20, 1, 7);
    chain.oval(g[0], x, 18, 2);
    chain.oval(g[4], x, 18, 1);
  }
  const lift = Math.round(1.5 * m.wind) + m.attack(1, 2, 3, 6, 6, 4, 2, 1);
  const flame = hand.part('flame', 11).pin(19, 35).offset(0, -lift).turn(19, 31, -10 * m.wind - 18 * m.travel);
  // 掌上灵焰仅用实色，火舌边缘留空。
  flame.shape(j[1], j[3], 15, 32, 12, 29, 12, 26, 15, 22, 16, 25, 20, 20, 19, 17, 23, 20, 24, 23, 23, 26, 27, 25, 25, 30, 22, 32);
  flame.fill(j[4], 15, 30, 14, 26, 17, 28, 21, 22, 20, 27, 24, 28, 21, 31);
  flame.fill(frost, 17, 30, 19, 27, 19, 29, 21, 29, 19, 31);
  const embers = flame.offset(Math.round(m.gait * 2), -m.frame % 4);
  embers.dot(j[4], 12, 21, 15, 18, 14, 19, 27, 20, 26, 31, 10, 29);
  if (m.frame % 3 === 1) {
    flame.fill(j[3], 21, 23, 18, 18, 15, 17, 17, 13, 18, 17, 23, 20);
    flame.line(j[4], 19, 19, 22, 22);
  }
  if (m.close) {
    // 持杖压向敌人，杖尾横过腰际，灵火留在另一只手上。
    if (m.frame === 3) trail(p, [87, 9], [103, 18], [105, 37], 4, j);
    if (m.frame === 4) trail(p, [105, 21], [110, 50], [101, 63], 5, j);
    if (m.frame === 5) trail(p, [104, 47], [103, 63], [93, 72], 2, j);
    spark(staff, 75, 11, g[4], m.melee(0, 0, 1, 2, 4, 2, 0, 0));
  }
  if (m.casting) {
    prayerLight(hand.pin(19, 35), 19, 26, j);
    spark(staff, 75, 19, j[4], m.cast(0, 1, 3, 6, 5, 3, 1, 0));
    staff.dot(j[4], 67, 18 - m.frame, 79, 11 - m.frame, 83, 24 - m.frame);
  }
  if (m.striking) {
    staff.release(75,19);
    spark(staff, 75, 19, j[4], m.attack(2, 4, 6, 5, 4, 2, 1, 0));
    scatter(staff, 75, 19, j, m.attack(13, 9, 4, 9, 13, 17, 0, 0), 6, m.frame * 0.21);
  }
}
