import { SPRITE_PART, type HdPixelPainter } from '../../../hdPixelEngine';
import type { SpriteRigSpec } from '../../../voxelSprites';
import { HD_NATURE_BASE } from '../helpers';

type Point = [number, number];

const greens = ['#123a25', '#226631', '#409b38', '#a3df65'] as const;
const berry = ['#58082f', '#ab0745', '#e51e61', '#ff81a1'] as const;
const rose = ['#730d35', '#d91654', '#f63d74', '#ff9aa9'] as const;

// 花瓣的两边分别向外卷，一侧露出暗色瓣背，另一侧翻出月牙形的亮边。
function petal(p: HdPixelPainter, x: number, y: number, length: number, width: number, angle: number,
  curl: number, colors: readonly [string, string, string, string]) {
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const at = (t: number, n: number): Point => {
    const fold = n + curl * Math.sin(t * Math.PI * 1.5);
    return [x + length * t * cos - fold * sin, y + length * t * sin + fold * cos];
  };
  const fill = (color: string, ...points: Point[]) => p.poly(points, color);
  const tip = at(1, curl);
  fill(colors[0], at(0, 0), at(.18, -width * .52), at(.47, -width), at(.67, -width * .76),
    at(.79, -width * .85), at(.89, -width * .46), tip, at(.85, width * .7), at(.65, width * .61),
    at(.53, width), at(.36, width * .81), at(.17, width * .26));
  fill(colors[1], at(.02, 0), at(.35, -width * .69), at(.48, -width * .84), at(.68, -width * .48),
    at(.79, -width * .72), tip, at(.72, width * .37), at(.52, width * .75), at(.27, width * .46));
  fill(colors[2], at(.13, 0), at(.46, -width * .48), at(.64, -width * .32), at(.79, -width * .56),
    at(.71, -width * .14), at(.45, width * .08));
  fill(colors[3], at(.46, -width * .93), at(.66, -width * .69), at(.8, -width * .83), at(.89, -width * .46),
    tip, at(.82, -width * .47), at(.65, -width * .45));
  p.bezierRibbon(at(.08, 0), at(.41, width * .13), at(.63, width * .48), 1.3, .5, colors[0]);
  p.poly([at(.68, width * .60), at(.85, width * .67), tip, at(.84, width * .27)], colors[2]);
  p.px(...at(.8, -width * .66), colors[3]);
}

function leaf(p: HdPixelPainter, base: Point, tip: Point, width: number, dark = false) {
  const dx = tip[0] - base[0], dy = tip[1] - base[1], len = Math.hypot(dx, dy);
  const at = (t: number, n: number): Point => [base[0] + dx * t - dy * n / len, base[1] + dy * t + dx * n / len];
  p.poly([base, at(.27, -width * .72), at(.48, -width), at(.53, -width * .61), at(.73, -width * .68),
    tip, at(.79, width * .47), at(.68, width * .39), at(.52, width * .85), at(.25, width * .56)], greens[0]);
  p.poly([base, at(.31, -width * .68), at(.48, -width * .79), at(.55, -width * .41),
    at(.74, -width * .52), tip, at(.54, .5)], dark ? greens[1] : greens[2]);
  p.bezierRibbon(base, at(.42, -1), at(.92, 0), 1.5, .55, dark ? greens[2] : greens[3]);
}

export const HD_NATURE_WASPWORT_SPEC: SpriteRigSpec = {
  ...HD_NATURE_BASE,
  backdropTop: '#1b1f30', backdropBottom: '#293e36', backdropGlow: '#ad8094',
  avatarCrop: { x: 16, y: 5, size: 36 }, portraitCrop: { x: 2, y: 2, w: 60, h: 66 },
  hdDraw(p, pose) {
    const sway = pose.flutter * 1.25;
    const walking = pose.state === 'move';
    const rootStep = walking ? pose.stride * 5 : 0;
    const lunge = pose.state === 'attack' ? [-6, 7, 3, -1][pose.frame] : pose.leanX * .55;
    const x = 32 + sway + lunge - rootStep * .4, y = 26 + pose.breathY + lunge * .34;
    p.setPart(SPRITE_PART.BACK_ACC);
    leaf(p, [26, 57], [8, 38 + sway], 5, true);
    leaf(p, [28, 59], [45, 41 - sway], 4.7, true);
    p.bezierRibbon([25, 57], [9, 57], [12, 40 + sway], 3.8, 1.8, greens[1]);
    petal(p, 12, 40 + sway, 10, 3.9, -2.19, .5, berry);
    leaf(p, [12, 42 + sway], [8, 35 + sway], 2.2);
    p.setPart(SPRITE_PART.TORSO);
    // 主茎屈成钩形，出刺时从根部挺直，下方的叶丛稳稳贴地。
    const joint: Point = [24 + lunge * .3, 41];
    p.bezierRibbon([28, 61], [32, 51], joint, 7.5, 6.8, greens[0]);
    p.bezierRibbon(joint, [17 + lunge * .5, 28], [x, y], 6.8, 8, greens[0]);
    p.bezierRibbon([29, 59], [32, 50], joint, 3.8, 3.6, greens[2]);
    p.bezierRibbon(joint, [18 + lunge * .5, 28], [x, y], 3.7, 4.4, greens[2]);
    p.bezierRibbon([28, 58], [31, 49], [25 + lunge * .3, 43], 1.7, .7, greens[3]);
    p.poly([[26, 51], [21, 46], [27, 48]], '#5c176b');
    p.poly([[24 + lunge * .3, 42], [29 + lunge * .3, 37], [25 + lunge * .3, 45]], '#bc3994');
    p.poly([[21 + lunge * .4, 34], [16 + lunge * .4, 29], [23 + lunge * .4, 32]], '#8b1c80');
    p.bezierRibbon([25, 55], [35, 48], [25 + lunge * .3, 46], 1.8, .8, '#b83d97');
    p.bezierRibbon([25 + lunge * .3, 46], [18, 43], [24 + lunge * .3, 38], 1.6, .7, '#76258b');
    p.setPart(SPRITE_PART.LEGS);
    // 两束须根轮流扎地牵引，托住花冠的长茎比根脚慢半拍。
    const rearLift = walking && pose.frame === 1 ? 5 : 0;
    const foreLift = walking && pose.frame === 3 ? 5 : 0;
    leaf(p, [29, 62], [5 - rootStep * .6, 51 - rearLift], 5.2);
    leaf(p, [31, 61], [51 + rootStep * .7, 51 - foreLift], 5.0);
    leaf(p, [28, 60], [13 - rootStep, 65 - rearLift], 4.3, true);
    leaf(p, [28, 62], [40 + rootStep, 65 - foreLift], 3.4, true);
    p.bezierRibbon([26, 61], [21 - rootStep * .5, 62 - rearLift], [17 - rootStep, 66 - rearLift], 2.7, .6, '#533947');
    p.bezierRibbon([31, 61], [38 + rootStep * .5, 60 - foreLift], [44 + rootStep, 63 - foreLift], 2.8, .6, '#785442');

    p.setPart(SPRITE_PART.HEADWEAR);
    const open = pose.armAction * (pose.state === 'attack' ? .24 : .11);
    petal(p, x, y, 21, 6.8, -1.89 - open, -3, berry);
    petal(p, x, y, 20, 7.5, -.94 + open, 4, rose);
    petal(p, x, y, 17, 5.8, -.27 + open, -4, berry);
    petal(p, x, y, 23, 7.6, -2.65 - open, 4, rose);
    petal(p, x, y, 22, 7.0, 2.73 - open, -5, berry);
    petal(p, x, y, 18, 6.9, 1.92 + open, 4, rose);
    petal(p, x + 1, y + 1, 14, 5.2, .86 + open, 3, berry);

    p.setPart(SPRITE_PART.NECK_HEAD);
    p.ellipse(x + 2, y, 7.0, 7.7, '#351035');
    p.ellipse(x + 3, y, 5.5, 6.3, '#620d65');
    p.bezierRibbon([x - 3, y - 1], [x - 2, y - 8], [x + 4, y - 6], 1.7, .7, '#e279b4');
    p.poly([[x + 1, y - 6], [x + 5, y - 6], [x + 2, y - 3]], '#fff0bd');
    p.poly([[x, y + 4], [x + 3, y + 6], [x + 1, y + 2]], '#eac0b3');
    p.ellipse(x + 5, y, 3.4, 4.1, '#5ec217');
    p.bezierRibbon([x + 4, y + 2], [x + 3, y - 3], [x + 7, y - 2], 2.0, .8, '#dcff78');
    p.bezierRibbon([x + 5, y], [x + 9, y - 2], [x + 13, y + 1], 1.6, .6, '#a9ec36');
    p.bezierRibbon([x + 5, y + 1], [x + 9, y + 5], [x + 12, y + 4], 1.4, .6, '#71b91b');
    p.px(x + 13, y + 2, '#f0ffac', true);
    if (pose.slashAlpha > .5) {
      p.setPart(SPRITE_PART.WEAPON);
      p.poly([[x + 10, y + 1], [x + 16, y - 1], [60, y], [x + 15, y + 2]], '#72b323');
      p.line(x + 14, y, 59, y, '#e9ff8b', 1, true);
    }
  },
};
