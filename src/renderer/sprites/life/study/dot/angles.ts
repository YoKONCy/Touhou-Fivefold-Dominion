import { type Loom, type Ramp, gold, silk, red, skin, frost } from '../../../dot/loom';
import { bangs, nib, knot } from '../../../dot/brush';
import { eyeTones } from './eyes';

type Style = keyof typeof eyeTones;

// 只在正向补画对称的远眼。反光固定在左上角，左右眼不共用翻转后的高光。
function front(p: Loom, x: number, y: number, hair: Ramp, style: Style) {
  p = p.part('face');
  const a = nib(p, x, y), eye = eyeTones[style], m = p.motion;
  const formal = style === 'samurai' || style === 'maiden';
  const bright = style === 'child' || style === 'keeper';
  a.b(skin[0], skin[2], -10,-8, 10,-8, 10,2, 7,7, 2,10, -2,10, -7,7, -10,2);
  a.f(skin[3], -9,-4, 9,-4, 8,4, 4,8, 0,9, -5,7, -8,4);
  a.f(skin[4], -7,0, -2,-1, 0,0, 4,-2, 7,0, 7,5, 2,8, -2,8, -6,5);
  bangs(p, x + 1, y, hair, style === 'child' ? 'round' : style === 'samurai' || style === 'keeper' ? 'split'
    : style === 'archer' || style === 'maiden' ? 'wisps' : 'side');
  const locks = p.part('fringe', 9.1);
  for (const sign of [-1, 1]) {
    const lock = nib(locks, x, y, sign < 0);
    const b = nib(p, x, y, sign < 0);
    lock.b(hair[0], hair[2], 9,-6, 12,-7, 13,2, 11,7, 12,10, 9,7, 9,1);
    lock.l(hair[3], 11,-3, 11,3, 10,5);
    b.l(skin[1], 2,-3, 5,-4, 7,-4);
    b.d(skin[2], 5,4, 6,4);
    if (m.pose.blink) {
      if (m.hurt) b.l(eye[0], 6,-1, 2,1, 6,2);
      else b.l(eye[0], 2,1, 4,2, 6,2, 8,0);
    } else {
      b.t(2, -1, eye, formal ? ['.10001.', '0223001', '72237..', '14547..', '.11....']
        : ['.10001.', '0322001', '732237.', '743457.', '.111...']);
      b.d(eye[6], sign < 0 ? 5 : 3, 0);
    }
  }
  if (bright && !m.hurt) a.t(-1, 5, [skin[0], skin[1], red[4]], ['101', '121', '.1.']);
  else a.l(skin[1], -1,6, 1,6);
  a.d(skin[3], 0,4);
}

// 侧面单独勾出鼻尖、下颌、耳垂和近侧鬓发，保留原眼神和发色。
function profile(p: Loom, x: number, y: number, h: Ramp, style: Style) {
  p = p.part('face');
  const a = nib(p, x, y), eye = eyeTones[style], m = p.motion;
  const hl = h[5] ?? h[4], stern = style === 'samurai' || style === 'maiden';
  a.b(skin[0], skin[2], -7,-5, 9,-8, 11,-4, 11,1, 13,3, 11,4, 10,8, 7,10, 3,10, -5,6);
  a.f(skin[3], -4,-3, 9,-5, 10,1, 12,3, 10,4, 9,8, 7,9, 2,8, -3,4);
  a.f(skin[4], 2,-3, 8,-4, 10,2, 11,3, 9,4, 9,7, 7,8, 2,7, 0,3);
  const side = nib(p.part('fringe', 9, -0.1), x, y);
  side.b(h[0], h[2], -14,1, -14,-7, -10,-13, -4,-16, 1,-17, 8,-15, 12,-10, 14,-5,
    14,-2, 10,-5, 9,-8, 6,-4, 3,-3, 4,-7, 0,-2, 0,4, 2,9, -2,6, -4,4, -6,8, -5,11, -10,9, -14,6, -16,8);
  side.f(h[1], -13,-4, -11,0, -8,2, -9,-4, -6,0, -5,-6, -3,-6, -4,2, -7,7, -7,9, -12,6);
  side.f(h[3], -11,-9, -6,-14, 2,-15, 6,-13, 2,-13, -2,-11, -5,-7, -5,-11, -10,-6);
  side.l(h[3], 6,-13, 9,-11, 12,-6);
  side.l(h[4], -11,-6, -9,-8, -7,-8);
  side.d(hl, -9,-8, -6,-9, -4,-9, 2,-10, 8,-9);
  side.t(-6,0,skin, ['.001.', '03442', '03232', '.1231', '..11.']);
  side.l(h[0], -2,-2, -1,5, 2,9, 0,13);
  side.l(h[3], -2,-5, -3,-2, -2,3);
  a.l(skin[1], 5,-3, 8,stern ? -2 : -4);
  if (m.pose.blink) a.l(eye[0], 3,0, 5,2, 8,1);
  else a.t(3,-1,eye, stern ? ['10001.', '.07320', '.77362', '..7441', '...1..'] : ['.10001.', '0073620', '.773223', '..74541', '...11..']);
  a.l(skin[2], 4,4, 6,4);
  a.l(skin[1], 8,6, 10,6);
  if (style === 'child' || style === 'dancer') a.d(red[4], 9,7);
}

// 后脑的分缝和垂发随转向偏向远侧。斜后方只露一小段下颌。
function reverse(p: Loom, x: number, y: number, h: Ramp, style: Style) {
  const m = p.motion, oblique = m.view === 3;
  p = p.part('head', 8);
  const a = nib(p, x, y), glint = h[5] ?? h[4];
  const mane = style === 'maiden' || style === 'keeper' || style === 'seraph' || style === 'dancer';
  if (oblique) nib(p.part('face', 4), x, y).b(skin[0], skin[3], 5,-2, 12,-1, 11,5, 9,8, 4,6);
  if (mane) {
    const length = style === 'maiden' ? 32 : style === 'dancer' ? 20 : 27;
    const hair = p.part('mane', 6, 0, 0.05).turn(x, y, (oblique ? 14 : 3) + m.wind * 6 + m.gait * 5 + 9 * m.travel);
    const b = nib(hair, x, y);
    b.b(h[0], h[1], -11,-3, 10,-2, 12,10, 17,length-4, 13,length-6, 10,length-9,
      11,length, 4,length-4, 0,length+1, -1,length-6, -9,length-1, -7,length-9, -16,length-3, -12,11);
    b.f(h[2], -10,2, 9,3, 10,13, 14,length-8, 8,length-12, 7,length-5,
      3,length-11, -1,length-4, -2,length-12, -7,length-7, -5,length-14, -12,length-9);
    b.l(h[3], -8,7, -8,13, -11,length-9);
    b.l(h[3], 1,8, 3,14, 3,length-7);
    b.l(h[1], -4,6, -2,13, -4,length-9);
    b.d(h[4], -9,14, 2,12, 3,14);
  }
  a.b(h[0], h[2], -14,3, -14,-6, -10,-13, -5,-16, 0,-17, 6,-16, 11,-12, 14,-6,
    13,0, 11,-2, 10,4, 7,9, 4,10, 5,7, 1,10, -5,12, -4,9, -9,11, -13,9, -16,10);
  a.f(h[1], -13,0, -9,5, -8,0, -4,6, -4,-1, -1,5, 4,3, 8,0, 8,5, 12,-3, 10,3,
    7,8, 6,5, 3,8, -2,10, -2,7, -9,9, -9,7, -14,8);
  const crown = nib(p, x + (oblique ? 2 : 0), y);
  crown.f(h[3], -12,-7, -9,-12, -5,-14, 1,-16, 7,-12, 9,-8, 5,-10, 6,-7, 1,-11,
    3,-6, -2,-9, -3,-6, -4,-11, -7,-7, -6,-10);
  crown.l(h[4], -10,-6, -7,-7, -6,-7);
  crown.l(h[4], -4,-7, -2,-6, 2,-7);
  crown.d(glint, -9,-6, -5,-8, -3,-7, 0,-6, 3,-7, 7,-8);
  a.l(h[3], -12,-2, -11,2, -9,4);
  a.l(h[1], 9,-5, 10,-1, 8,3);
  if (style === 'child' || style === 'archer') {
    a.l(h[0], -14,2, -16,7, -13,12, -8,11, -5,13, 0,11, 4,13, 10,9);
    a.l(h[3], -12,4, -11,7, -9,8);
  }
  if (style === 'samurai' || style === 'blade') {
    const band = style === 'samurai' ? red : silk;
    a.b(band[0], band[2], -13,-6, 0,-3, 12,-5, 11,-2, 0,0, -13,-3);
    a.l(band[4], -11,-5, -5,-4, 1,-3, 9,-4);
  }
}

// 默认斜前方仍由各自原稿处理。其余方向共享头骨比例，头饰与武器在兵种绘谱中分层。
export function turnHead(p: Loom, x: number, y: number, h: Ramp, style: Style) {
  const view = p.motion.view;
  if (view === 1) return false;
  if (view === 0) front(p, x, y, h, style);
  else if (view === 2) profile(p, x, y, h, style);
  else reverse(p, x, y, h, style);
  return true;
}

// 背领和腰封挡住正面交领，在腰后另系结带。
export function backCoat(p: Loom, x: number, y: number, cloth: Ramp, belt: Ramp, ornament = true) {
  const m = p.motion;
  if (m.view < 3) return;
  p = p.part('torso', 5.5);
  const a = nib(p, x, y), u = m.view === 3 ? -4 : 0;
  a.b(cloth[0], cloth[2], -10,-12, -7,-15, 4,-15, 10,-12, 8,-6, 8,1, -8,1, -8,-5);
  a.f(cloth[3], -8,-11, 0,-10, 7,-12, 5,-5, 6,-2, -1,-5, -5,-2, -5,-6);
  a.l(cloth[1], -8,-12, u,-8, 8,-12);
  a.l(cloth[4], -8,-11, u,-7, 6,-10);
  a.l(cloth[1], u,-6, u,-2);
  a.b(belt[0], belt[2], -9,-3, u,-2, 8,-3, 8,2, u,4, -9,2);
  a.l(gold[3], -8,0, u,1, 7,0);
  if (!ornament) return;
  const ribbons = nib(p.part('ribbon', 7.6).turn(x + u, y, 8 * m.wind + 18 * m.travel), x + u, y);
  ribbons.b(belt[0], belt[2], -2,1, 1,3, -4,14, -6,11, -10,12);
  ribbons.l(belt[4], -3,4, -7,10);
  ribbons.b(belt[0], belt[3], 0,3, 3,1, 9,12, 5,11, 5,15);
  ribbons.l(belt[4], 3,5, 6,10);
  knot(p.part('ribbon', 9), x + u, y + 1, belt);
  a.d(frost, u,0);
}
