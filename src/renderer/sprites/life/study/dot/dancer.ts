import { backCoat, turnHead } from './angles';
import { type Loom, silk as w, plum as h, rose, gold as g, red as r, jade as j, frost, skin as s } from '../../../dot/loom';
import { bangs, complexion, gem, nib, shoes, flower, fist } from '../../../dot/brush';
import { dancerEyes } from './eyes';
import { walk } from '../../../dot/steps';
import { spark, scatter, trail } from '../../../dot/glints';

function bells(p: Loom) {
  // 每一层神乐铃都保留铃口、一颗反光和一条细梁。
  p.shape(g[0], g[2], 71, 36, 68, 9, 71, 9, 74, 36);
  p.line(g[4], 73, 35, 70, 10);
  for (let i = 0; i < 3; i++) {
    const x = 69 + i,
      y = 8 + i * 6;
    p.line(g[0], x - 4 - i * 2, y + 1, x + 4 + i * 2, y - 1);
    p.line(g[3], x - 4 - i * 2, y, x + 4 + i * 2, y - 2);
    for (let k = 0; k < i + 2; k++) {
      const angle = p.motion.wind * 1.6 + p.motion.attack(-2, 0, 2, 3, -1, -3, 1, 0);
      const a = nib(p, x + 5 * k - 3 - i * 2 + Math.round((i + 1) * angle / 4), y - k + 1);
      a.t(-2, 0, g, ['..0..', '.030.', '02430', '05330', '01210', '.000.']);
    }
  }
  p.oval(g[0], 69, 4, 2);
  p.oval(g[4], 69, 4, 1);
  const m = p.motion;
  const flutter = 9 * m.wind + 21 * m.travel + m.attack(12, 21, 3, -24, -18, 8, 15, 7);
  const jade = p.attach('ribbon', 72, 26, -0.65, 0.1, -0.1).turn(72, 26, flutter);
  const silk = p.attach('ribbon', 73, 28, 0.45, -0.14, 0.1).turn(73, 28, flutter * 1.35);
  jade.shape(j[0], j[2], 72, 26, 82, 28, 88, 33, 86, 41, 90, 45, 86, 45, 82, 41, 84, 35, 80, 31, 72, 29);
  jade.line(j[4], 76, 28, 82, 29, 86, 33);
  silk.shape(r[0], r[2], 73, 28, 79, 31, 82, 36, 78, 45, 83, 49, 79, 49, 76, 44, 79, 36, 77, 33, 72, 31);
  silk.line(r[4], 74, 30, 79, 34, 80, 37);
}
function fan(p: Loom) {
  const b = nib(p, 27, 47);
  // 折扇先收拢再甩开。内层扇骨叠在外沿下，开扇时才露出整片花纹。
  const fold = p.motion.attack(1, 2, 1, 0, 0, 0, 0, 0) + p.motion.cast(1, 2, 1, 0, 0, 0, 0, 0)
    + p.motion.melee(0, 1, 2, 2, 1, 0, 0, 0);
  if (fold > 0) {
    const left = fold === 2 ? -9 : -15, right = fold === 2 ? -3 : 4;
    b.b(g[0], g[3], -1, 1, left, -19, -7, -21, right, -21, 1, 0);
    b.l(g[4], left + 1, -19, -6, -20, right - 1, -20);
    b.l(g[1], left + 1, -18, 1, 2, right - 1, -18);
    b.l(g[1], -6, -19, 1, 0);
    b.l(g[3], -1, -1, 4, 6);
    b.d(rose[2], -6, -14, -5, -13, -5, -15, -4, -14);
    b.d(frost, -5, -14);
    return;
  }
  b.b(g[0], g[3], -1, 1, -21, -8, -19, -13, -14, -18, -8, -21, 0, -22, 5, -20, 9, -16, 10, -13);
  b.f(g[4], -20, -9, -19, -12, -14, -16, -6, -20, 2, -20, 7, -16, 0, -17, -8, -16, -15, -13);
  b.f(g[1], 0, 0, -12, -5, -10, -9, -5, -12, 0, -12, 5, -10);
  for (const [x, y] of [
    [-21, -8],
    [-17, -15],
    [-10, -19],
    [-2, -21],
    [5, -20],
    [10, -13],
  ]) {
    b.l(g[2], -1, -2, x, y);
    b.l(g[0], -1, 0, Math.round(x * 0.58), Math.round(y * 0.58));
  }
  b.l(g[0], -21, -8, 1, 2, 10, -13);
  b.l(g[4], -19, -8, 0, 1, 8, -12);
  b.l(frost, -18, -14, -15, -16, -12, -17);
  b.l(frost, -9, -19, -6, -20, 1, -20);
  for (const [x, y] of [
    [-15, -11],
    [-8, -15],
    [0, -17],
    [5, -14],
  ]) {
    b.d(r[2], x - 1, y, x + 1, y, x, y - 1, x, y + 1);
    b.d(g[5], x, y);
  }
  b.d(frost, -11, -11, -4, -16, -9, -17, -16, -9, -3, -14);
  b.l(g[1], -2, -1, 3, 6);
  b.l(g[3], -1, -1, 4, 6);
}
export function dancer(p: Loom) {
  const m = p.motion;
  const body = p.part('torso').offset(Math.round(m.x * 0.5 + m.breath), m.y + m.run(-1, 0, 0, -2, -1, 0, 0, -2));
  const head = body.part('face').offset(Math.round(m.x * 0.42), m.attack(0, 1, -1, -1, 0, 0, 0, 0));
  const locks = head.part('backHair', -5, 0.07, -0.06).turn(43, 21, 7 * m.wind + 9 * m.travel);
  // 大幅向左甩发，和右上举的神乐铃平衡。
  locks.shape(h[0], h[1],
    39, 12, 54, 9, 61, 16, 59, 26, 62, 29, 66, 26, 65, 31, 60, 34, 55, 31, 53, 40,
    44, 45, 36, 44, 29, 51, 19, 49, 25, 45, 18, 42, 15, 37, 19, 40, 27, 38, 26, 32,
    18, 31, 17, 27, 23, 29, 29, 26, 32, 18,
  );
  locks.fill(h[2], 35, 20, 40, 20, 35, 28, 29, 31, 26, 31, 32, 27);
  locks.fill(h[2], 28, 36, 37, 32, 38, 26, 43, 36, 33, 41, 30, 44, 24, 45, 27, 42, 23, 41);
  locks.line(h[3], 30, 31, 35, 28, 36, 25);
  locks.line(h[3], 30, 38, 35, 35, 36, 33);
  locks.line(h[4], 32, 37, 34, 36);
  locks.line(h[3], 59, 25, 61, 30, 64, 29);
  const tuft = locks.part('mane', -2.8, -0.12).turn(37, 13, 8 * m.wind + 6 * m.gait);
  tuft.shape(h[0], h[2], 41, 12, 36, 13, 29, 18, 20, 18, 17, 16, 19, 20, 24, 22, 19, 23, 29, 25, 36, 22);
  tuft.fill(h[1], 36, 14, 32, 20, 24, 21, 30, 21, 27, 23, 33, 22);
  tuft.line(h[3], 35, 15, 29, 19, 23, 19, 19, 18);
  tuft.line(h[4], 32, 16, 30, 17);
  tuft.line(h[2], 35, 17, 27, 14, 23, 15, 19, 20, 17, 20);
  tuft.line(h[3], 30, 13, 25, 13, 22, 14);
  tuft.line(g[3], 38, 15, 32, 9, 26, 8, 22, 11, 25, 14, 32, 12, 36, 13);
  if (m.moving) {
    walk(p, 48, 57, r, 'skip');
  } else {
    const far = body.part('leg', -2.8, 0.11).turn(44, 60, m.breath * 9 + m.cast(-7, -12, -2, 19, 32, 24, 10, 2)
      + m.attack(-10, -14, 12, 32, 30, 21, 7, -3) + m.hit(-24, -28, -12, -3));
    // 抬腿收膝，支撑脚落在重心下方。让翻起的衬裙和后跟露出空隙。
    far.shape(w[0], w[2], 41, 58, 49, 62, 43, 74, 39, 78, 36, 78, 25, 73, 27, 68, 36, 71);
    far.fill(w[3], 28, 69, 36, 72, 41, 67, 43, 67, 39, 76, 35, 76, 28, 73);
    far.fill(frost, 30, 70, 36, 73, 39, 72, 36, 75, 31, 73);
    far.line(r[2], 32, 70, 30, 75);
    shoes(far, 26, 74, r, true, true);
    const foot = p.part('leg', 1.9);
    foot.shape(w[0], w[3], 48, 61, 55, 61, 52, 73, 53, 83, 48, 84, 46, 75);
    foot.fill(w[2], 48, 62, 54, 64, 48, 71);
    foot.fill(frost, 49, 70, 52, 67, 51, 73, 52, 82, 49, 82);
    foot.line(r[2], 47, 78, 52, 77);
    foot.line(r[3], 47, 77, 52, 76);
    shoes(foot, 51, 87);
  }
  const skirt = body.part('skirt', 3.3, -0.07).turn(49, 45, m.wind * 5 + m.gait * 9 + m.melee(0, 8, 16, 3, -13, -15, -10, -2)
    + m.cast(6, 11, 4, -13, -20, -15, -7, -2)
    + m.attack(-4, -14, -9, 9, 16, 10, 2, -2));
  skirt.shape(w[0], w[2], 28, 53, 57, 47, 66, 46, 73, 42, 72, 49, 69, 51, 70, 54, 65, 58, 62, 62, 56, 63, 56, 66, 46, 68, 37, 66, 35, 63, 29, 64, 23, 59, 21, 55);
  skirt.fill(w[4], 55, 57, 66, 51, 71, 48, 68, 51, 68, 53, 63, 57, 59, 60, 51, 63, 47, 65, 41, 65, 37, 63, 46, 63);
  skirt.fill(w[4], 24, 56, 31, 57, 38, 61, 34, 62, 29, 61);
  skirt.shape(r[0], r[2],
    43, 42, 51, 40, 56, 47, 62, 48, 70, 41, 76, 41, 72, 43, 67, 50, 61, 56, 53, 61,
    45, 63, 38, 62, 31, 58, 24, 59, 19, 54, 23, 51, 32, 51, 39, 47,
  );
  skirt.fill(r[1], 41, 46, 36, 52, 29, 54, 22, 54, 25, 56, 32, 55, 36, 58, 43, 59, 41, 57, 46, 50, 43, 50);
  skirt.fill(r[1], 48, 49, 48, 59, 46, 61, 54, 58, 52, 55, 59, 55, 65, 50, 58, 51, 55, 49);
  skirt.fill(r[3], 29, 52, 34, 51, 40, 49, 37, 52, 33, 53);
  skirt.fill(r[3], 43, 50, 46, 49, 43, 55, 45, 59, 38, 57, 41, 56);
  skirt.fill(r[3], 53, 46, 58, 49, 58, 51, 53, 51);
  skirt.line(g[3], 21, 54, 25, 57, 31, 56, 38, 60, 46, 61, 53, 59, 59, 55, 65, 50, 70, 43);
  skirt.line(g[5], 41, 60, 46, 60, 51, 59);
  skirt.line(g[4], 54, 57, 59, 54, 65, 49);
  const arm = body.part('sleeve', 2.4 + m.swing * 2).turn(54, 36, m.breath * 6 - m.gait * 12 + m.guard(7, 18, 29, 29, 14, 2)
    + m.melee(-8, -20, -18, 0, 12, 26, 16, 4) + m.cast(13, 22, 10, -8, -15, -6, 0, 3)
    + m.attack(-14, -24, -11, 18, 31, 14, -4, -3) + m.hit(-12, 21, 18, 9));
  // 袖口向手臂反方向下垂，留出铃柄的斜线。
  arm.shape(w[0], w[3], 51, 33, 56, 33, 67, 30, 67, 31, 72, 29, 75, 33, 75, 43, 80, 51, 78, 55, 71, 52, 63, 40, 54, 44);
  arm.fill(frost, 55, 35, 67, 32, 69, 37, 70, 43, 75, 49, 77, 53, 71, 48, 66, 37);
  arm.fill(w[2], 56, 37, 67, 33, 65, 35, 65, 40, 57, 39);
  arm.line(r[2], 71, 32, 73, 33, 72, 40, 74, 46, 78, 51);
  arm.dot(r[2], 69, 32, 70, 34, 70, 37, 70, 38, 72, 44, 73, 45);
  arm.shape(s[0], s[4], 66, 32, 70, 27, 73, 31, 71, 32);
  const wand = arm.pin(73, 30).turn(73, 30, 8 * m.wind + m.gait * 8
    + m.guard(4, 20, 32, 32, 11, 0) + m.melee(-4, -18, 5, 44, 92, 129, 74, 15)
    + m.cast(10, 23, 6, -11, 16, -14, 7, 0) + m.attack(-14, -16, 24, 57, 65, 26, -11, -4) + m.hit(-24, -12, 12, 7))
    .part('headdress', 7 + m.swing * 2, 0.08, -0.1, [73, 30]);
  bells(wand);
  fist(arm.part('hand', 8.7 + m.swing * 2), 73, 30, true);
  body.shape(w[0], w[4], 37, 35, 45, 30, 52, 31, 55, 37, 52, 45, 41, 47);
  body.fill(s[2], 46, 30, 53, 30, 50, 35, 48, 35);
  body.fill(s[3], 48, 33, 51, 33, 49, 35);
  body.line(r[2], 42, 33, 49, 42);
  body.line(r[1], 44, 34, 50, 41);
  body.line(r[2], 53, 33, 46, 45);
  const rear = body.part('sleeve', 6.2, -0.08).turn(39, 36, m.breath * 8 + m.gait * 15
    + m.guard(-15, -38, -73, -72, -33, -4) + m.melee(-4, 18, 35, 46, 9, -31, -16, -3)
    + m.cast(-14, -27, 9, 36, 57, 52, 26, 5) + m.attack(-23, -40, 2, 32, 47, 27, 10, 1) + m.hit(20, 5, -15, -7));
  rear.shape(w[0], w[3], 40, 34, 34, 36, 30, 42, 25, 48, 23, 60, 20, 66, 27, 64, 32, 61, 38, 51, 42, 47);
  rear.fill(frost, 38, 36, 35, 41, 36, 46, 31, 50, 28, 60, 22, 65, 25, 58, 29, 51, 28, 47);
  rear.line(r[2], 27, 47, 30, 50, 27, 59, 22, 64);
  rear.line(r[3], 32, 51, 31, 54);
  const sash = body.part('ribbon', 7);
  sash.shape(j[0], j[2], 40, 45, 53, 41, 55, 47, 41, 51);
  sash.line(j[4], 41, 46, 52, 43);
  sash.shape(j[0], j[2], 45, 47, 49, 48, 40, 58, 39, 54, 35, 54);
  sash.line(j[3], 39, 54, 46, 48);
  sash.shape(j[0], j[2], 48, 48, 51, 47, 57, 52, 61, 52, 59, 57, 54, 55);
  gem(sash, 49, 48, r);
  backCoat(body, 48, 46, r, j);
  if (!turnHead(head, 49, 22, h, 'dancer')) {
    complexion(head, 49, 22);
    bangs(head, 49, 22, h, 'side');
    dancerEyes(head, 49, 22);
    head.line(r[0], 38, 33, 34, 37, 34, 41, 36, 42);
    head.line(h[2], 37, 34, 35, 38, 36, 40);
  } else if (m.rear) {
    const knotX = m.axial ? 48 : 43, tail = body.part('ribbon', 8.4, -0.13).turn(knotX, 46, 8 * m.wind - 6 * m.gait);
    // 双层蝶结留出舞袖与扇骨间的空隙。
    for (const flip of [true, false]) {
      const fold = nib(tail, knotX, 46, flip);
      fold.b(j[0], j[2], 0,0, 9,-6, 14,-5, 12,0, 14,5, 9,4, 0,1);
      fold.f(j[3], 2,0, 10,-5, 13,-4, 10,-1);
      fold.l(j[4], 4,0, 9,-3);
      fold.l(g[3], 12,-4, 11,-1, 12,3);
    }
    gem(tail, knotX, 46, r);
  }
  const crown = head.part('headdress', 10.4);
  crown.line(g[1], 35, 16, 39, 11, 47, 8, 53, 9, 58, 12);
  crown.line(g[4], 35, 15, 39, 10, 47, 7, 53, 8, 57, 11);
  if (!m.rear) {
    const strand = head.part('fringe', 9.8);
    strand.line(h[0], 40, 22, 39, 28, 43, 31, 42, 33, 39, 33, 36, 30);
    strand.line(h[3], 39, 24, 38, 28, 41, 31);
  }
  crown.fill(j[2], 34, 17, 29, 13, 34, 14, 37, 18);
  crown.fill(j[3], 34, 18, 31, 22, 28, 21);
  flower(crown, 33, 21, rose);
  flower(crown, 39, 15, r);
  const drop = head.part('headdress', 12, 0, 0.12).turn(34, 22, m.wind * 14);
  drop.line(g[3], 34, 23, 31, 29);
  drop.oval(g[3], 31, 29, 1);
  drop.dot(g[5], 31, 28);
  const folded = rear.pin(28, 47).turn(28, 47, m.breath * 9 - m.gait * 16
    + m.guard(16, 43, 73, 71, 29, 6) + m.melee(7, -18, -28, -23, 21, 32, 19, 0)
    + m.cast(8, 17, 2, -14, -23, -25, -13, -3) + m.attack(-10, -18, -38, -44, -39, -25, -9, 0) + m.hit(-21, -31, -19, 6))
    .part('wood', 8.4 - 2 * m.swing, -0.19, -0.08, [28, 47]);
  fan(folded);
  fist(rear.part('hand', 10 - 2 * m.swing), 28, 47);
  rear.line(r[0], 30, 48, 31, 49);
  if (m.close) {
    // 用铃柄横扫，折扇和腰带反向摆动。
    if (m.frame === 3) trail(p, [76, 2], [87, 3], [95, 13], 3, rose);
    if (m.frame === 4) trail(p, [88, 7], [108, 20], [102, 38], 4, g);
    if (m.frame === 5) trail(p, [101, 27], [103, 48], [94, 57], 2, rose);
    spark(wand, 69, 4, g[4], m.melee(0, 1, 0, 1, 4, 2, 0, 0));
  }
  if (m.casting) {
    // 铃音一重一重落下，金色光点从扇骨沿扇缘走过。
    wand.release(71, 17);
    const glow = m.cast(0, 1, 3, 1, 4, 2, 1, 0);
    spark(wand, 69, 4, g[4], glow);
    spark(wand, 78, 19, g[4], glow - 1);
    spark(folded, 8 + 4 * m.frame, 31, g[4], m.cast(0, 0, 1, 2, 3, 3, 1, 0));
    scatter(wand, 71, 17, g, m.cast(0, 0, 7, 13, 18, 13, 20, 0), 6, m.frame * 0.36);
  }
  if (m.striking) {
    spark(folded, 16, 30, g[4], m.attack(0, 0, 1, 3, 2, 0, 0, 0));
    wand.release(69,4);
    spark(wand, 69, 4, frost, m.attack(1, 3, 4, 3, 2, 0, 0, 0));
    scatter(p, 91, 25, g, m.attack(0, 0, 3, 8, 13, 19, 0, 0), 7, m.frame * 0.3);
  }
}
