import { SPRITE_PART } from '../../hdPixelEngine';
import type { SpriteRigSpec } from '../../voxelSprites';
import { eagleFoot, feather, flightWing, wingBeat, wingFold, type FeatherColors, type WingShape } from '../plumage';
import { drawFineLightning64, HD_MIGHT_BASE } from './helpers';

const wine: FeatherColors = ['#4a0928', '#880f33', '#c0213b'];
const crimson: FeatherColors = ['#730c2d', '#c61939', '#f54048'];
const copper: FeatherColors = ['#961a29', '#e53a25', '#ff8535'];
const brass: FeatherColors = ['#a43d13', '#f4ab31', '#ffe98c'];
const wing: WingShape = { wrist: [11, -17], tips: [[19, -30], [24, -24], [27, -16], [28, -7], [25, 1], [21, 9], [15, 15]] };
const farWing: WingShape = { wrist: [15, -7], tips: [[27, -15], [27, -9], [25, -1], [21, 6], [16, 11]] };

export const crimsonThunderbirdSpec: SpriteRigSpec = {
  ...HD_MIGHT_BASE,
  backdropTop: '#281a32', backdropBottom: '#522c40', backdropGlow: '#d99467',
  avatarCrop: { x: 21, y: 13, size: 36 }, portraitCrop: { x: 1, y: 1, w: 62, h: 69 },
  hdDraw(p, pose) {
    const beat = wingBeat(pose);
    const fold = wingFold(pose);
    const strike = pose.state === 'attack' ? pose.armAction : 0;
    const x = 29 + Math.round(pose.leanX * .55), y = 36 + Math.round(pose.breathY + strike);
    const curl = pose.flutter * 1.6;
    p.setPart(SPRITE_PART.BACK_ACC);
    feather(p, [x, y + 5], [x - 24, y + 11 + curl], 3.5, 2.4, wine);
    feather(p, [x, y + 5], [x - 22, y + 20 + curl], 4.4, 2.5, crimson);
    feather(p, [x, y + 6], [x - 15, y + 26 + curl], 4, 2.5, copper);
    // 尾翎上的雷蓝斑与眼睛同色，羽梢仍露出一截深红。
    const tailEyes: [number, number][] = [[x - 20, y + 9 + curl * .8], [x - 18, y + 16 + curl * .8]];
    for (const [eyeX, eyeY] of tailEyes) {
      p.ellipse(eyeX, eyeY, 1.8, 1.3, '#168ed6');
      p.px(eyeX, eyeY, '#84f2ff', true);
    }
    flightWing(p, [x + 4, y + 2], .98, .71, beat, fold, farWing, wine, crimson, copper);

    const reach = Math.round(strike * 5);
    eagleFoot(p, x, y + 12, reach, true);
    p.setPart(SPRITE_PART.TORSO);
    p.poly([[x - 8, y - 3], [x + 3, y - 8], [x + 13, y - 4], [x + 14, y + 3],
    [x + 10, y + 12], [x + 3, y + 18], [x - 5, y + 13], [x - 9, y + 7]], wine[0]);
    feather(p, [x + 10, y - 6], [x + 5, y + 16], 7, -3, copper);
    feather(p, [x + 12, y - 5], [x + 10, y + 10], 4.3, -2, brass);
    feather(p, [x + 6, y - 2], [x - 2, y + 14], 4.4, -.8, crimson);
    eagleFoot(p, x + 6, y + 12, 3 + reach, false);
    flightWing(p, [x, y - 1], -.91, 1, beat, fold, wing, crimson, copper, brass);

    // 金色颈盾下压，后脑的三层赤翎向翼根倒伏，前额和弯喙留出独立轮廓。
    const hx = x + 13 + Math.round(strike * 3), hy = y - 6 + Math.round(strike * 3);
    p.setPart(SPRITE_PART.NECK_HEAD);
    feather(p, [hx - 1, hy], [x - 7, y + 5], 4.6, 2.0, crimson);
    feather(p, [hx + 2, hy + 3], [x + 1, y + 8], 4.2, 2.3, brass);
    feather(p, [hx + 3, hy + 4], [x + 6, y + 9], 2.9, 1.3, copper);
    feather(p, [hx - 4, hy - 1], [hx - 18, hy + 5], 3.1, 1.7, crimson);
    feather(p, [hx - 3, hy + 1], [hx - 15, hy + 8], 2.5, 1.5, copper);
    feather(p, [hx, hy - 2], [hx - 14, hy - 12 + curl], 3.6, -2, crimson);
    feather(p, [hx - 1, hy - 2], [hx - 18, hy - 7 + curl], 3, -2.3, copper);
    feather(p, [hx - 3, hy], [hx - 17, hy + 1 + curl], 2.6, -1, crimson);
    p.stamp(Math.round(hx) - 8, Math.round(hy) - 6, [
      '...vvvrvv............', '....vrrroorvv........', '..vrrrooohhorrv......',
      'vrrrooorrrgghhgv.....', '.vrrrvsrrroogghhgv...', '...rvsbbkkgqjjjjggv..',
      '..vrrogskgqjhhhjjjgv.', '.vroggggqjjjgggvvjgv.', '..rggghgjggvv....jgv.',
      '.vrghhgjgv......gv...', '..vhhgggv.......v....', '..rgggvr.............',
      '...gvv...............',
    ], {
      v: '#600b2b', r: '#c71839', o: '#f34435', h: '#ffe98c', g: '#f8a632', q: '#9c420e', j: '#ffca4c',
      s: '#4a1739', k: '#281530', b: pose.blink ? '#6d1536' : '#68f1ff'
    });

    p.setPart(SPRITE_PART.GLOW_FX);
    if (pose.slashAlpha > .5) {
      drawFineLightning64(p, [[x + 12, y + 17], [x + 18, y + 11], [x + 17, y + 15], [x + 26, y + 8],
      [x + 23, y + 15], [x + 30, y + 13]], '#29aff1', '#deffff');
      drawFineLightning64(p, [[x + 26, y + 8], [x + 24, y + 4], [x + 28, y]], '#29aff1', '#deffff');
    } else if (pose.frame % 3 === 0) {
      drawFineLightning64(p, [[x - 21, y - 23 + beat], [x - 23, y - 19 + beat],
      [x - 21, y - 20 + beat], [x - 23, y - 13 + beat]], '#269fe5', '#c0faff');
    }
  },
};
