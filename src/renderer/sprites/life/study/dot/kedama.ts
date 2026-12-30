import { turnHead } from './angles';
import { type Loom, mist as m, silk as w, violet as v, skin as s, ink, frost } from '../../../dot/loom';
import { face, bangs, knot, fist, shoes, nib } from '../../../dot/brush';
import { walk } from '../../../dot/steps';
import { spark } from '../../../dot/glints';

function pom(p: Loom, x: number, y: number, mirror: boolean) {
  const a = nib(p, x, y, mirror);
  a.b(m[0], m[3],
    -9, -3, -7, -6, -5, -6, -4, -8, -1, -7, 1, -9, 4, -7, 6, -7, 6, -5, 9, -3,
    8, -1, 9, 3, 7, 4, 6, 6, 3, 7, 2, 9, -1, 8, -3, 9, -5, 7, -8, 6,
    -7, 4, -10, 2, -8, 1,
  );
  a.f(m[4], -8, -3, -6, -4, -4, -6, 0, -6, 1, -7, 5, -5, 7, -3, 7, 1, 6, 4, 3, 6, 0, 5, -2, 7, -4, 4, -6, 5, -6, 1, -8, 0);
  a.f(frost, -6, -2, -4, -5, -1, -4, 2, -6, 2, -4, 5, -4, 4, -1, 6, 1, 3, 1, 1, 4, -1, 3, -3, 5, -4, 1, -6, 1);
  if (p.motion.rear) {
    a.l(m[2], -5,3, -2,4, 0,2, 2,4, 5,2);
    a.d(m[4], -3,1, 2,1);
    return;
  }
  a.l(m[0], -4, -1, -2, -3);
  a.l(m[0], 4, -1, 2, -3);
  if (p.motion.pose.blink || (p.motion.idle && p.motion.frame === (mirror ? 7 : 5))) {
    a.l(ink, -4, 1, -3, 2, -2, 1);
    a.l(ink, 2, 1, 3, 2, 4, 1);
    a.l(m[1], -1, 4, 1, 4);
    return;
  }
  a.t(-4, 0, [ink, m[1], m[5], s[1], s[2]], ['.0.....0.', '020...020', '.0..0..0.', '...040...', '..03440..', '..00000..']);
  a.d(frost, -4, -4, -3, -5, 2, -6, 6, -1, -3, 1, 3, 1);
}

function tuft(p: Loom, x: number, y: number) {
  nib(p, x, y).t(
    -5,
    -3,
    [m[0], m[1], m[2], m[3], m[4], frost],
    ['...00.00...', '.00450440..', '0455555540.', '04554545440', '.3445344430', '.0244343220', '..00222100.', '....0000...'],
  );
}

export function kedama(p: Loom) {
  const move = p.motion;
  // 起跳时腿先蹬直，绒裙滞后一拍，落地才向两边弹开。
  const lift = move.run(0, 1, -2, -5, -2, -1, -4, -6) + move.attack(1, 2, -3, -6, -4, 1, 1, 0);
  const body = p.part('torso').offset(Math.round(move.x * 0.77), move.moving ? lift : move.y + lift);
  const head = body.part('face').offset(Math.round(move.x * 0.24), move.attack(1, 2, 0, -1, 1, 2, 0, 0));
  if (move.moving) {
    walk(p, 47, 62, v, 'skip');
  } else {
    const back = body.part('leg', -2.3).turn(42, 64, move.wind * 9 + move.guard(0, -7, -15, -16, -8, -2) + move.attack(-9, -18, 4, 28, 16, 3, -6, -2));
    // 两条腿错开，保持绒球裙的蓬松度，脚踝留在下摆之外。
    back.shape(w[0], m[2], 40, 61, 47, 63, 43, 74, 39, 80, 35, 80, 24, 75, 27, 69, 35, 72);
    back.fill(m[4], 39, 69, 42, 69, 38, 78, 35, 78, 28, 73, 36, 75);
    back.line(frost, 30, 73, 35, 75, 38, 74);
    shoes(back, 26, 76, v, true, true);
    const front = (move.striking ? body.turn(51, 65, move.attack(0, 0, 21, 37, 24, 1, 0, 0)) : p).part('leg', 1.8);
    front.shape(w[0], w[3], 48, 63, 55, 65, 53, 75, 54, 83, 51, 85, 48, 82, 47, 75);
    front.fill(w[2], 49, 68, 53, 68, 49, 74);
    front.fill(frost, 51, 72, 53, 71, 52, 76, 53, 82, 50, 82);
    front.line(m[1], 48, 78, 53, 77);
    shoes(front, 52, 87, v, false, true);
  }
  const hem = body.part('skirt', 3.3, -0.06).turn(47, 49, 5 * move.wind - 6 * move.gait);
  hem.shape(m[0], m[2],
    39, 46, 52, 46, 57, 52, 65, 54, 64, 58, 68, 61, 64, 64, 63, 66, 57, 67, 55, 70,
    50, 69, 46, 71, 42, 70, 40, 68, 37, 69, 33, 66, 30, 66, 27, 62, 28, 59, 26, 58,
    32, 53,
  );
  hem.fill(m[3], 40, 52, 51, 52, 61, 59, 63, 63, 54, 64, 49, 67, 46, 68, 41, 64, 32, 64, 29, 61);
  hem.fill(m[1],
    34, 63, 40, 58, 37, 64, 40, 64, 43, 60, 43, 65, 47, 68, 52, 60, 51, 67, 59, 63,
    57, 59, 61, 62, 63, 62, 61, 65, 56, 66, 52, 68, 48, 68, 46, 70, 41, 67, 36, 67,
  );
  for (const [x, y] of [
    [31, 60],
    [39, 64],
    [47, 66],
    [55, 64],
    [63, 60],
  ])
    tuft(hem, x, y + Math.round(move.wind * (x - 47) / 13));
  body.shape(m[0], m[2],
    40, 42, 54, 44, 56, 50, 60, 53, 63, 54, 62, 57, 65, 59, 61, 59, 57, 62, 54, 61,
    48, 64, 43, 62, 40, 60, 37, 62, 34, 59, 28, 58, 31, 54, 35, 52,
  );
  body.fill(m[4], 43, 50, 48, 52, 48, 57, 49, 62, 44, 60, 45, 57, 41, 58, 39, 60, 37, 59, 40, 55);
  body.fill(m[4], 51, 53, 53, 59, 56, 60, 57, 58, 60, 59, 57, 56);
  body.line(frost, 35, 56, 32, 57, 37, 57, 40, 55);
  body.line(frost, 43, 56, 44, 59, 47, 61);
  body.line(m[1], 51, 53, 50, 60);
  const locks = head.part('head', 3.7).turn(46, 30, move.wind * 6);
  // 背发和左右的翻卷发梢。
  locks.shape(m[0], m[3],
    32, 25, 40, 16, 55, 19, 61, 25, 62, 32, 65, 35, 68, 33, 66, 38, 62, 40, 58, 39,
    61, 43, 63, 43, 61, 46, 52, 45, 43, 49, 38, 44, 32, 45, 28, 42, 29, 40, 32, 41,
    34, 38, 29, 39, 26, 35, 30, 35, 32, 31,
  );
  locks.fill(m[1], 38, 28, 42, 39, 50, 37, 58, 32, 61, 37, 59, 37, 56, 39, 59, 42, 50, 43, 38, 42, 36, 40, 37, 36, 32, 38);
  locks.fill(m[4], 32, 29, 37, 24, 34, 34, 29, 36, 32, 36);
  locks.line(m[4], 56, 28, 60, 34, 62, 37, 65, 36);
  locks.line(frost, 26, 34, 29, 36, 32, 36, 34, 34);
  locks.line(frost, 35, 39, 32, 42, 31, 42);
  body.shape(v[0], v[2], 38, 43, 45, 38, 53, 39, 57, 48, 54, 54, 50, 55, 45, 54, 39, 55, 35, 49);
  body.fill(v[3], 42, 44, 50, 44, 48, 53, 43, 51);
  for (const [x, y] of [
    [37, 44],
    [43, 44],
    [56, 43],
    [59, 48],
    [36, 51],
    [41, 54],
    [58, 53],
  ])
    tuft(body, x, y);
  if (!turnHead(head, 47, 29, m, 'kedama')) {
    face(head, 47, 29, v, 'shy');
    bangs(head, 47, 29, m, 'round');
  }
  const curl = head.part('mane', 9.6, 0, 0.05).turn(46, 15, 18 * move.wind);
  curl.line(m[0], 46, 15, 44, 12, 43, 8, 45, 4, 49, 3, 52, 5, 52, 8);
  curl.line(m[3], 45, 13, 44, 8, 46, 5, 50, 4, 52, 7);
  curl.line(frost, 46, 11, 45, 9, 47, 6, 50, 5);
  curl.dot(m[3], 51, 8, 50, 9);
  const hop = Math.round(move.wind * 2) - move.guard(0, 2, 4, 3, 1, 0);
  if (move.view === 2) pom(head, 40 - hop, 14 - hop, false);
  else {
    pom(head.part('head', 8.7, -0.12), 34 - hop, 16 - hop, false);
    pom(head.part('head', 6.5, 0.1), 60 + hop, 15 + hop, true);
  }
  const fringe = head.part('fringe', 10);
  fringe.shape(m[0], m[4], 37, 27, 39, 32, 37, 37, 40, 40, 44, 40, 40, 43, 35, 41, 34, 37, 36, 33);
  fringe.line(frost, 36, 37, 38, 40, 40, 41);
  fringe.line(m[2], 39, 27, 38, 31, 39, 34, 42, 36);
  fringe.line(m[4], 57, 28, 57, 34, 61, 36, 63, 36);
  if (move.rear) {
    for (const [x, y] of [[39, 44], [49, 43], [56, 45], [45, 50], [53, 52]]) tuft(body, x, y);
    knot(body.part('ribbon'), move.axial ? 47 : 42, 54, v);
  } else {
    const neck = body.part('ribbon', 7.4);
    knot(neck, 45, 44, v);
    neck.line(w[4], 42, 46, 42, 50);
    neck.oval(m[1], 42, 51, 2);
    neck.oval(frost, 42, 50, 1);
  }
  if (move.striking && move.frame >= 2 && move.frame <= 5) {
    // 双掌从胸前送出，肘部屈伸时露出两截蓬袖。
    const reach = move.attack(0, 0, 13, 23, 21, 8, 0, 0);
    for (const offset of [1, -1]) {
      const x = 50 + reach + offset * 3, y = 45 - offset * 4;
      const arm = body.part('sleeve', 8 - offset * 1.7, 0.09);
      arm.shape(m[0], m[3], 45, 46, x - 4, y - 4, x, y + 2, 49, 55, 42, 52);
      arm.line(frost, 46, 47, x - 5, y - 3);
      tuft(arm, x - 4, y + 2);
      fist(arm.part('hand', 10 - offset * 1.8 + move.swing * 2), x, y);
    }
    if (move.frame === 3 || move.frame === 4) {
      spark(body, 81, 44, v[4], move.frame === 3 ? 4 : 2);
      body.line(v[4], 77, 36, 81, 32);
      body.line(v[4], 77, 51, 82, 54);
    }
  } else {
    // 缩进绒领，双手抬到颊边。
    const hands = body.part('hand', 9.4).offset(Math.round(move.gait * 2) + move.guard(0, 1, 2, 2, 1, 0),
      -Math.round(move.wind * 2) + move.guard(-1, -4, -9, -9, -4, -1));
    // 掌心相合，袖口为白绒花边。
    hands.shape(s[0], s[3], 43, 50, 46, 47, 47, 43, 49, 42, 51, 43, 53, 43, 55, 45, 54, 49, 57, 52, 53, 55, 50, 50, 47, 54, 44, 53);
    hands.line(s[1], 50, 43, 51, 46, 49, 51);
    hands.line(s[5], 47, 47, 48, 44, 49, 43);
    hands.line(s[4], 52, 44, 53, 46, 52, 50);
    tuft(hands, 56, 54);
    tuft(hands, 45, 55);
  }
}
