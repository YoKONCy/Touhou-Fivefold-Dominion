import { SPRITE_PART, type HdPixelPainter } from '../../hdPixelEngine';
import type { SpriteRigSpec } from '../../voxelSprites';
import { feather, flightWing, wingBeat, wingFold, type FeatherColors, type Point, type WingShape } from '../plumage';
import { HD_NATURE_BASE } from './helpers';

const plum: FeatherColors = ['#690824', '#b61232', '#ee382a'];
const scarlet: FeatherColors = ['#a61329', '#f44221', '#ff922a'];
const apricot: FeatherColors = ['#db4b17', '#ffa632', '#ffe777'];
const silk: FeatherColors = ['#e08219', '#ffda59', '#fffac4'];
const wing: WingShape = { wrist: [13, -17], tips: [[15, -29], [21, -26], [25, -21], [26, -14], [24, -6], [19, 2]] };

// 尾翎从腰后下垂，再向外翻卷，翎眼沿末段的切线生长。
function train(p: HdPixelPainter, root: Point, knee: Point, end: Point, sway: number, color: FeatherColors) {
  const [x, y] = root, [kx, ky] = knee;
  const ex = end[0] + sway, ey = end[1];
  const turn: Point = [kx, ky];
  p.bezierRibbon(root, [x - 1, ky - 6], turn, 4.4, 3.4, color[0]);
  p.bezierRibbon(turn, [kx - 6, ky + 6], [ex, ey], 3.5, .8, color[0]);
  p.bezierRibbon([x, y], [x - 1, ky - 6], [kx, ky - .5], 3.1, 1.9, color[1]);
  p.bezierRibbon([kx, ky - .5], [kx - 6, ky + 5], [ex, ey], 1.9, .7, color[2]);
  feather(p, [ex + 2, ey + 4], [ex - 3, ey - 6], 2.9, -1.1, silk);
  p.ellipse(ex, ey - 1, 1.7, 2.1, '#098dba');
  p.px(ex - 1, ey - 2, '#91faff');
}

export const HD_NATURE_PHOENIX_SPEC: SpriteRigSpec = {
  ...HD_NATURE_BASE,
  backdropTop: '#32172d', backdropBottom: '#66332f', backdropGlow: '#efba76',
  avatarCrop: { x: 21, y: 6, size: 35 }, portraitCrop: { x: 1, y: 1, w: 62, h: 69 },
  hdDraw(p, pose) {
    const beat = wingBeat(pose) * .75;
    const fold = wingFold(pose);
    const x = 31 + Math.round(pose.leanX * .4), y = 37 + Math.round(pose.breathY);
    const strike = pose.state === 'attack' ? pose.armAction : 0;
    const swish = pose.state === 'move' ? [-2, -4, 0, 3][pose.frame] : pose.flutter * 1.7 - strike;
    p.setPart(SPRITE_PART.BACK_ACC);
    train(p, [x - 2, y + 2], [x - 9, y + 13], [x - 21, y + 14], swish, plum);
    train(p, [x - 1, y + 4], [x - 4, y + 20], [x - 17, y + 25], swish, scarlet);
    train(p, [x + 1, y + 4], [x + 5, y + 23], [x - 4, y + 29], swish, apricot);
    flightWing(p, [x + 3, y - 1], .97, .86, beat, fold, wing, scarlet, apricot, silk, apricot);

    p.setPart(SPRITE_PART.TORSO);
    feather(p, [x + 6, y - 9], [x - 4, y + 13], 6.4, -2, scarlet);
    feather(p, [x + 6, y - 8], [x + 2, y + 9], 4.5, -3, apricot);
    feather(p, [x + 4, y - 5], [x - 1, y + 6], 3.2, -1, silk);
    flightWing(p, [x - 1, y - 1], -1.08, 1, beat, fold, wing, scarlet, apricot, silk, silk);

    const hx = x + 8 + strike * 4, hy = y - 19 + strike * 4;
    p.setPart(SPRITE_PART.NECK_HEAD);
    // 向后弯的肩颈与向前探的头部形成连续的曲线。
    p.bezierRibbon([x + 4, y + 1], [x + 11, y - 5], [x + 6, y - 11], 8.2, 5.5, scarlet[0]);
    p.bezierRibbon([x + 6, y - 10], [x + 3, y - 16], [hx, hy], 6.2, 5, scarlet[0]);
    p.bezierRibbon([x + 6, y], [x + 11, y - 6], [x + 7, y - 11], 4.9, 3.8, apricot[1]);
    p.bezierRibbon([x + 7, y - 11], [x + 5, y - 16], [hx + 1, hy], 3.8, 3, silk[1]);
    feather(p, [x + 6, y - 7], [x + 5, y + 7], 3.5, -2.2, silk);
    feather(p, [x + 6, y - 5], [x + 1, y + 9], 2.9, -1.8, apricot);
    feather(p, [x + 4, y - 2], [x - 2, y + 12], 2.3, -1.6, apricot);
    feather(p, [hx - 2, hy + 1], [hx - 10, hy + 10], 2.3, 1.4, scarlet);
    feather(p, [hx - 1, hy + 3], [hx - 7, hy + 12], 2, 1.3, apricot);
    p.setPart(SPRITE_PART.HEADWEAR);
    p.bezierRibbon([hx, hy - 3], [hx - 8, hy - 13], [hx - 16, hy - 8 + swish], 2.6, .6, apricot[1]);
    p.bezierRibbon([hx, hy - 3], [hx - 3, hy - 12], [hx - 9, hy - 14 + swish], 2.1, .5, silk[1]);
    feather(p, [hx - 1, hy - 2], [hx - 15, hy - 4 + swish], 2, 2, scarlet);
    p.setPart(SPRITE_PART.NECK_HEAD);
    p.stamp(Math.round(hx) - 7, Math.round(hy) - 5, [
      '....ssrrrs.......', '..ssrrrggrss.....', 'ssrrgggllggrs....', '.rrggllgggllgs...',
      '...rrgssskgggggs.', '..srrgdbkkgllgggs', 'ssrrgggssgggg..s.',
      '.srglllggrs......', '..rggllgrs.......', '..rgllgrs........', '...sgrs..........',
    ], { s: '#92142e', r: '#e82b2d', g: '#ffad30', l: '#fff5b0', k: '#35163c', d: '#13a9db', b: pose.blink ? '#6d162b' : '#affaff' });
    if (pose.slashAlpha > .5) {
      p.setPart(SPRITE_PART.GLOW_FX);
      const beak: Point = [hx + 7, hy + 1];
      p.bezierRibbon(beak, [54, hy + 3], [60, hy - 4], 3.2, .7, '#f34816', true);
      p.bezierRibbon(beak, [55, hy + 2], [59, hy - 2], 1.5, .6, '#fff8ae', true);
      p.bezierRibbon(beak, [56, hy + 5], [60, hy + 3], 2.1, .6, '#ffb527', true);
    }
  },
};
