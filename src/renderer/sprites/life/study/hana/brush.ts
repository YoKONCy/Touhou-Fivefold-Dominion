import { SPRITE_PART as Part, type HdPixelPainter, type SpritePartId } from '../../../../pixelEngine/rasterizer';
import type { RigPose } from '../../../voxel/types';
import { pen, type Point } from '../materials';

export { Part };
export type { HdPixelPainter as Canvas, RigPose, Point };
export { paper } from '../materials';

// 亮部留给面部、发丝和白绢。暗部按材质选用葡萄紫、胭脂与蓝墨。
export const pearl = ['#554974', '#8276a4', '#a1a2d4', '#c4cff4', '#e4ebff', '#fffafb'];
export const indigo = ['#25234f', '#33316c', '#3f4b9a', '#536dce', '#6d9aee', '#b4eaff'];
export const cord = ['#792550', '#b12c58', '#e34867', '#ff7a83', '#ffcec1'];
export const honey = ['#8b465d', '#c07b62', '#ebac64', '#ffda85', '#fff4b2', '#fffdf0'];
export const skin = ['#a94d68', '#de8083', '#ffb1a5', '#ffd1bc', '#ffebd8', '#fff6e2'];
export const snow = '#fffefe';

type Curve = Point | [number, number, number, number] | [number, number, number, number, number, number];

// 画衣褶和发束时，二、四、六个坐标分别表示直线、二次曲线和三次曲线。
// 每段先在部件的局部空间取样，仍只向原光栅器提交整数像素图元。
export function brush(p: HdPixelPainter, part: SpritePartId, x: number, y: number, angle = 0, dir = 1) {
  const b = pen(p, part, x, y, angle, dir);
  function contour(u: number, v: number, segments: Curve[]) {
    const pts = [b.to(u, v)];
    for (const seg of segments) {
      const a = seg[seg.length - 2], d = seg[seg.length - 1];
      if (seg.length !== 2) {
        const [cx, cy, kx, ky] = seg;
        const n = Math.max(4, Math.ceil((Math.abs(cx - u) + Math.abs(cy - v) + Math.abs(a - kx) + Math.abs(d - ky) + Math.abs(kx - cx) + Math.abs(ky - cy)) / 5));
        for (let i = 1; i < n; i++) {
          const t = i / n, m = 1 - t;
          if (seg.length === 4) {
            pts.push(b.to(m * m * u + 2 * m * t * cx + t * t * a, m * m * v + 2 * m * t * cy + t * t * d));
          } else {
            pts.push(b.to(m * m * m * u + 3 * m * m * t * cx + 3 * m * t * t * kx + t * t * t * a,
              m * m * m * v + 3 * m * m * t * cy + 3 * m * t * t * ky + t * t * t * d));
          }
        }
      }
      pts.push(b.to(a, d));
      u = a;
      v = d;
    }
    return pts;
  }
  return {
    ...b,
    wash(color: string, u: number, v: number, ...segments: Curve[]) {
      p.setPart(part);
      p.poly(contour(u, v, segments), color);
    },
    trace(color: string, u: number, v: number, ...segments: Curve[]) {
      p.setPart(part);
      const pts = contour(u, v, segments);
      for (let i = 1; i < pts.length; i++) p.line(...pts[i - 1], ...pts[i], color);
    },
  };
}
export type Brush = ReturnType<typeof brush>;

export function blossom(b: Brush, x: number, y: number, r: number, pink = false) {
  for (let i = 0; i < 5; i++) {
    const t = i * Math.PI * 0.4;
    const u = x + Math.sin(t) * r * 0.64, v = y - Math.cos(t) * r * 0.64;
    b.oval(pink ? cord[2] : pearl[2], u, v, r * 0.52, r * 0.52);
    b.oval(pink ? cord[4] : snow, u, v - 0.4, r * 0.43, r * 0.44);
  }
  b.oval(honey[2], x, y, 1.5, 1.5);
  b.dot(honey[5], x, y - 1);
}

export function spark(b: Brush, x: number, y: number, r = 3, color = honey[4]) {
  b.fill(color, x, y - r, x + 1, y - 1, x + r - 1, y, x + 1, y + 1, x, y + r, x - 1, y + 1, x - r + 1, y, x - 1, y - 1);
  b.dot(snow, x, y, true);
}

// 额前发束之后再盖住眉梢。三人分别保留上挑、圆弧和微垂的眼尾。
export function face(p: HdPixelPainter, pose: RigPose, x: number, y: number, role: 'blade' | 'rider' | 'seraph') {
  const gentle = role === 'seraph', rider = role === 'rider';
  const a = brush(p, Part.NECK_HEAD, x, y);
  if (rider) {
    a.wash(skin[0], -13, -7, [10, -11, 14, -5], [14, 4], [14, 10, 4, 14], [-6, 13, -12, 6]);
    a.wash(skin[2], -12, -6, [10, -10, 13, -5], [13, 5], [12, 10, 4, 13], [-7, 10, -11, 5]);
    a.wash(skin[4], -10, -4, [12, -6], [13, 5], [12, 9, 4, 13], [-3, 11, -9, 6]);
    a.wash(skin[3], -11, -5, [11, -7], [13, -1], [8, -3], [6, 0], [4, -3], [-4, -1], [-10, 2]);
  } else {
    a.wash(skin[0], -16, -7, [10, -14, 17, -7], [16, 5], [16, 12, 6, 16], [3, 17], [-6, 15, -14, 8]);
    a.wash(skin[2], -15, -7, [8, -14, 16, -7], [15.5, 6], [15, 12, 5, 16], [1, 16, -12, 10]);
    a.wash(skin[4], -12, -3, [-5, -5, 15, -5], [15.5, 7], [15, 11, 5, 16], [-6, 13, -11, 8]);
    a.wash(skin[3], -13, -7, [16, -10], [16, 0], [11, -3], [10, 0], [6, -2], [3, 2], [1, -2], [-6, -3], [-10, 1], [-10, 7], [-13, 5]);
  }
  a.oval(skin[1], rider ? -11 : -13, 5, 3, 4);
  a.oval(skin[3], rider ? -11 : -13, 5, 2, 3);
  a.line(skin[1], 1, -14, 4, -12, 5, -13, 6);
  const b = brush(p, Part.FACE_FEATURES, x, y);
  const squint = pose.expr === 'focus', shut = pose.blink || pose.expr === 'hurt';
  const brow = gentle ? '#996288' : '#664471';
  b.trace(brow, -9, squint ? -5 : -3, [-6, -6, 1, squint ? -1 : -3]);
  b.trace(brow, 8, squint ? -2 : -4, [12, -6, 14, -5]);
  for (const [u, v] of (rider ? [[-6, 7], [10, 7]] : [[-7, 9], [13, 8]])) {
    b.oval('#ffc2b3', u, v, u < 0 ? 3 : 2, 1.5);
    b.line('#f99899', 1, u - 1, v, u, v - 1);
    b.dot('#ff9194', u + 1, v);
  }
  if (shut) {
    b.trace('#522c53', -10, 3, [-6, 7, 0, 4]);
    b.trace('#522c53', 8, 4, [12, 6, 15, 2]);
    b.line(brow, 1, -8, 5, -10, 5);
  } else {
    const colors = {
      k: '#34203e', l: '#66355a', t: '#a16278', w: '#ffffff', s: '#fff9f5', h: '#ede1ea',
      n: gentle ? '#512f6a' : rider ? '#1b466a' : '#343377',
      b: gentle ? '#8343bd' : rider ? '#187da2' : '#425dd4',
      c: gentle ? '#e07fe8' : rider ? '#46cbd2' : '#46baff',
      f: gentle ? '#a1f6ff' : rider ? '#bcffeb' : '#baf5ff',
    };
    const eye = [
      '..llllltt..', 'lkkkkkkkkl.', '.kkknnnnkk.', '.hsbnwnnnbt', '.ssnwwnknbs',
      '.ssnbkkkbb.', '..sbcnnbwc.', '..sbfcffct.', '....tbbct..',
    ];
    const second = [
      '..tlllll.', '.lkkkkkkk', 'tkkknnnk.', 'ssbnwwnn.', 'ssnwwkkn.',
      '.sbnbknb.', '.sbcbbwc.', '..tcfcc..', '...tllt..',
    ];
    if (rider) {
      p.stamp(x - 9, y - 2, [
        '..lllltt.', 'lkkkkkkkl', '.sknwnnbk', '.swkwwkbs', '.ssnknnbs', '..sbcbcw.', '..tfcfct.', '...tbbt..',
      ], colors);
      p.stamp(x + 5, y - 2, [
        '..tllll', '.lkkkkk', 'shnwwnk', '.snwwkn', '.snkknb', '.sbccwc', '..tcfct', '...tlt.',
      ], colors);
      b.dot(colors.l, -9, 0);
      if (squint) {
        b.trace(colors.k, -8, -2, [-1, 0]);
        b.trace(colors.k, 5, 0, [11, -2]);
      }
    } else {
      const top = gentle ? 0 : -1;
      p.stamp(x - 10, y + top, eye, colors);
      p.stamp(x + 6, y + top - 1, second, colors);
      b.dot(snow, -4, top + 4);
      b.dot(snow, 10, top + 3);
      if (!gentle) {
        b.line(colors.k, 1, -9, top + 2, -11, top);
        b.dot(colors.l, 15, top - 1);
      } else {
        b.line(colors.l, 1, -8, 2, -11, 3);
        b.line(colors.k, 1, -9, 3, -8, 2, -4, 1);
        b.line(colors.l, 1, 11, 0, 15, 1);
        b.dot(colors.t, -10, 5);
        b.dot(colors.w, -6, 5);
      }
      if (squint) {
        b.line(skin[3], 2, -5, -1, 0, 0);
        b.line(colors.k, 1, -7, -1, 0, 1);
        b.line(colors.k, 1, 8, 0, 14, -2);
      }
    }
  }
  b.dot(skin[2], rider ? 5 : 6, rider ? 7 : 8);
  if (pose.expr === 'hurt') b.line('#a94e6f', 1, 3, 12, 5, 11, 7, 12);
  else if (rider && !squint) {
    b.line('#b44764', 1, 2, 9, 3, 10, 5, 10, 6, 9);
    b.line('#fe988e', 1, 3, 9, 5, 9);
  } else {
    if (squint) b.line('#a64d68', 1, 3, 11, 6, 11);
    else if (gentle) b.line('#b54b65', 1, 2, 11, 5, 11, 6, 10);
    else b.line('#b54b65', 1, 2, 10, 3, 11, 5, 11, 6, 10);
    b.dot(snow, 5, 12);
  }
}

export function grip(p: HdPixelPainter, x: number, y: number, angle = 0, dir = 1) {
  const b = brush(p, Part.WEAPON, x, y, angle, dir);
  b.wash(skin[0], -5, 0, [-4, -4, 1, -4], [4, -3, 4, 0], [3, 5, -2, 4], [-4, 3]);
  b.wash(skin[2], -4, 0, [-3, -3, 1, -3], [4, -3, 3, 2], [1, 4, -3, 2]);
  b.wash(skin[4], -4, -1, [-1, -4, 2, -3], [3, -2, 2, 1], [-1, 2, -4, 1]);
  b.line(skin[1], 1, -1, -1, 2, 0);
  b.line(skin[3], 1, -2, 1, 1, 2);
  b.dot(snow, 0, -3);
}
