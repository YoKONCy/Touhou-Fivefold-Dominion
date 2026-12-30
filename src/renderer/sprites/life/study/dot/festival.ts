import { backCoat, turnHead } from './angles';
import { type Loom, red as r, silk as w, gold as g, skin as s, navy as n, palette, frost } from '../../../dot/loom';
import { complexion, bangs, nib, knot, shoes, fist } from '../../../dot/brush';
import { childEyes } from './eyes';
import { walk } from '../../../dot/steps';
import { prayerLight, scatter, spark } from '../../../dot/glints';

const chestnut = palette('562142 913447 c0504a e68162 ffba86 ffd6a4');

export function shide(p: Loom, x: number, y: number, flip = false) {
  const a = nib(p, x, y, flip);
  a.b(w[0], w[3], -1, 0, 2, 0, 2, 4, -1, 7, 3, 11, 0, 15, 4, 18, 3, 22, -4, 16, -1, 12, -5, 7, -1, 3);
  a.f(w[4], 0, 1, 1, 1, 1, 4, -2, 7, -3, 7, 0, 3);
  a.f(w[4], -1, 10, 1, 11, 2, 12, -1, 15, -2, 15);
  a.l(w[4], -1, 16, 2, 18, 2, 20);
  a.l(w[2], -3, 8, 0, 10);
  a.d(w[1], -2, 14, 0, 9);
}

export function child(p: Loom) {
  const h = chestnut;
  const m = p.motion;
  const body = p.part('torso').offset(Math.round(m.x * 0.56), m.y + m.run(0, 0, 0, -2, 0, 0, 0, -2));
  const head = body.part('face').offset(Math.round(m.x * 0.44), m.attack(-1, -2, 0, 1, 2, 1, 1, 0));
  if (m.moving) {
    walk(p, 43, 59, r, 'skip');
  } else {
    const back = body.part('leg', -2.7, 0.11).turn(39, 64, m.wind * 7 + m.attack(5, 8, 10, 12, 3, -2, -2, 0));
    // 后腿在膝下向里勾起，脚尖略微翘起。
    back.shape(w[0], w[2], 36, 61, 44, 62, 40, 73, 35, 78, 31, 78, 21, 72, 24, 67, 32, 71);
    back.fill(w[4], 24, 68, 31, 72, 35, 71, 39, 67, 35, 75, 31, 76, 26, 72);
    back.line(r[2], 28, 70, 26, 74);
    shoes(back, 23, 72, r, true, true);
    const leg = p.part('leg', 1.7);
    leg.shape(w[0], w[3], 45, 60, 52, 61, 51, 73, 53, 82, 47, 84, 45, 74);
    leg.fill(w[2], 46, 66, 50, 67, 50, 69, 46, 71);
    leg.fill(w[4], 47, 72, 50, 69, 50, 74, 52, 82, 49, 82);
    leg.bar(r[3], 46, 77, 6);
    shoes(leg, 50, 87);
  }
  const hem = body.part('skirt').turn(44, 50, 5 * m.wind - m.gait * 5);
  hem.shape(w[0], w[2], 29, 56, 50, 52, 57, 60, 57, 63, 53, 63, 52, 67, 47, 67, 45, 68, 37, 68, 34, 65, 29, 65, 28, 61);
  hem.fill(w[4], 29, 60, 37, 63, 43, 66, 49, 65, 54, 62, 50, 66, 41, 67, 35, 64, 29, 64);
  hem.shape(r[0], r[2], 38, 46, 49, 46, 53, 53, 60, 59, 56, 62, 52, 63, 48, 65, 37, 64, 33, 62, 29, 62, 25, 57, 29, 56, 33, 53);
  hem.fill(r[1], 38, 49, 34, 56, 30, 58, 36, 58, 35, 61, 42, 63, 40, 59, 41, 51, 45, 53, 45, 62, 48, 62, 47, 55, 48, 49);
  hem.fill(r[3], 40, 50, 37, 56, 33, 58, 38, 57);
  hem.fill(r[3], 45, 50, 49, 50, 54, 58, 54, 60, 49, 60);
  hem.line(r[1], 49, 51, 53, 58, 56, 61);
  hem.line(g[2], 27, 58, 31, 60, 34, 60, 40, 62, 48, 62, 57, 59);
  hem.line(g[4], 39, 62, 44, 62);
  hem.line(g[4], 52, 61, 55, 60);
  const arm = body.part('sleeve', 3.8 + m.swing).turn(52, 41, m.breath * 4 - m.gait * 15 + m.guard(1, -5, -12, -11, -6, 0)
    + m.cast(8, 4, -7, -16, -20, -14, -5, 0)
    + m.attack(-18, -29, -8, 23, 36, 28, 12, 4) + m.hit(-8, 22, 16, 6));
  // 宽松的小袖、十字交领。
  arm.shape(w[0], w[2], 50, 40, 54, 40, 60, 36, 62, 36, 66, 42, 65, 49, 61, 58, 59, 58, 53, 54, 51, 47);
  arm.fill(w[3], 55, 43, 61, 37, 64, 43, 61, 51, 58, 56, 54, 52);
  arm.fill(w[4], 57, 43, 61, 38, 62, 42, 60, 46, 57, 54, 56, 51);
  arm.line(r[2], 63, 39, 64, 43, 61, 55);
  arm.line(r[3], 61, 42, 61, 44);
  arm.line(r[3], 60, 47, 59, 49);
  body.shape(w[0], w[4], 35, 39, 45, 36, 52, 39, 53, 46, 51, 51, 39, 50);
  body.fill(r[2], 40, 38, 42, 37, 46, 44, 50, 38, 51, 39, 46, 49);
  body.line(r[0], 51, 39, 44, 49);
  body.bar(r[0], 36, 48, 17, 5);
  body.bar(r[2], 37, 49, 15, 3);
  body.bar(g[3], 37, 49, 15);
  body.bar(g[4], 41, 49, 7);
  body.shape(r[0], r[2], 42, 51, 46, 52, 40, 58, 37, 56);
  body.line(r[3], 42, 52, 39, 55);
  knot(body.part('ribbon'), 45, 52);
  const rear = body.part('sleeve', 6.4, -0.07).turn(35, 41, m.breath * 6 - m.gait * 22 + m.guard(-4, -12, -25, -25, -7, -2)
    + m.cast(-10, 2, 17, 28, 31, 22, 10, 2)
    + m.attack(-8, -19, 9, 23, 20, 10, -4, -2) + m.hit(18, 28, 12, 5));
  // 迎风扬起的另一只袖子。
  rear.shape(w[0], w[2], 37, 39, 32, 38, 27, 41, 20, 38, 16, 44, 18, 55, 15, 60, 20, 58, 25, 59, 31, 50, 36, 49, 39, 43);
  rear.fill(w[4], 35, 41, 33, 40, 27, 43, 22, 40, 21, 45, 25, 49, 22, 57, 25, 56, 28, 50, 30, 47, 34, 47);
  rear.fill(w[3], 20, 43, 21, 50, 19, 56, 18, 58, 19, 52);
  rear.line(r[2], 21, 40, 19, 44, 21, 50, 19, 57);
  rear.dot(r[3], 23, 45, 23, 46, 24, 49, 24, 50);
  rear.shape(s[0], s[3], 20, 40, 17, 36, 14, 40, 18, 44);
  const hand = rear.part('hand', 8.1);
  fist(hand, 15, 37);
  hand.line(s[0], 14, 36, 10, 33, 11, 32, 14, 34);
  hand.line(s[3], 11, 33, 15, 36);
  knot(rear, 32, 42);
  rear.line(r[1], 30, 43, 28, 47);
  rear.line(r[1], 33, 43, 33, 48);
  rear.oval(g[3], 28, 48, 1);
  rear.oval(g[3], 33, 49, 1);
  const bob = head.part('head');
  bob.shape(h[0], h[1], 28, 23, 36, 16, 48, 18, 56, 24, 58, 32, 56, 35, 59, 37, 55, 39, 51, 37, 48, 38, 38, 38, 34, 40, 29, 38, 26, 36, 24, 36, 25, 33, 25, 30);
  bob.fill(h[2], 28, 23, 34, 22, 32, 28, 31, 33, 35, 37, 31, 36, 28, 33, 27, 30, 25, 34, 26, 28);
  bob.line(h[3], 27, 26, 27, 30, 29, 32);
  bob.line(h[3], 55, 27, 57, 32, 55, 34);
  backCoat(body, 44, 52, w, r);
  if (!turnHead(head, 42, 29, h, 'child')) {
    complexion(head, 42, 29);
    bangs(head, 42, 29, h, 'round');
    childEyes(head, 42, 29);
    const fringe = head.part('fringe', 9.8);
    fringe.line(h[0], 35, 30, 34, 35, 36, 37, 37, 35);
    fringe.line(h[3], 35, 27, 34, 31);
    fringe.line(h[0], 51, 30, 54, 34, 53, 36);
    fringe.dot(h[3], 53, 32, 29, 34);
  } else if (m.rear) {
    const tie = head.part('ribbon', 11);
    tie.line(r[2], 29, 27, 41, 30, 54, 27);
    knot(tie, m.axial ? 42 : 37, 29);
  }
  const hat = head.part('headdress', 9.5).turn(38, 17, m.wind * -4 + m.gait * 3);
  hat.shape(n[0], n[1], 29, 18, 31, 11, 34, 5, 38, 3, 40, 4, 44, 9, 48, 15, 42, 18, 35, 19);
  hat.fill(n[0], 40, 6, 42, 9, 46, 14, 38, 16, 33, 16, 39, 14);
  hat.line(n[3], 32, 14, 34, 9, 37, 6);
  hat.dot(n[4], 34, 10, 35, 8);
  hat.line(g[1], 30, 17, 38, 16, 47, 14);
  hat.line(g[4], 30, 18, 38, 17, 46, 15);
  const rod = arm.pin(65, 39).turn(65, 39, m.breath * 5 + m.gait * 10
    + m.guard(-2, -14, -26, -25, -11, -2)
    + m.cast(-4, -8, 6, -3, 9, -5, 2, 0) + m.attack(-13, -19, 21, 57, 77, 48, 17, 5) + m.hit(-11, 14, 12, 5))
    .part('wood', 7.6 + m.swing * 2, -0.11, -0.065, [65, 39]);
  // 红木横担与三组折纸，各自错开一格。
  rod.shape(g[0], g[2], 60, 58, 70, 11, 73, 11, 63, 58);
  rod.line(g[4], 71, 12, 61, 57);
  rod.shape(r[0], r[2], 58, 12, 83, 7, 84, 10, 58, 15);
  rod.line(r[4], 59, 13, 82, 8);
  // 同一根横担上的三条纸垂以不同速度追上挥杆方向。
  const sway = m.wind * 9 + 16 * m.travel + m.attack(14, 21, -16, -47, -52, -10, 18, 7)
    + m.guard(2, 12, 26, 18, 4, 0) + m.cast(-5, 8, -11, 16, -13, 12, 5, 1);
  shide(rod.attach('ribbon', 61, 14, 0, 0, -0.08).turn(61, 14, sway * 0.64), 61, 14);
  shide(rod.attach('ribbon', 71, 12, 0.3, 0, 0.11).turn(71, 12, sway), 71, 12, true);
  shide(rod.attach('ribbon', 81, 10, 0, 0, -0.1).turn(81, 10, sway * 1.23), 81, 10);
  fist(arm.part('hand', 9.3 + m.swing * 2), 65, 39, true);
  arm.line(r[2], 61, 36, 63, 42);
  if (m.casting) {
    prayerLight(rod, 71, 20, g);
    for (let index = 0; index < 3; index++) {
      spark(rod, 61 + index * 10, 14 - index * 2, frost, m.frame === index + 2 ? 3 : 1);
    }
  }
  if (m.striking) {
    spark(rod, 82, 7, g[4], m.attack(1, 2, 3, 3, 2, 0, 0, 0));
    scatter(p, 91, 40, g, m.attack(0, 0, 4, 9, 14, 18, 0, 0), 6);
  }
}
