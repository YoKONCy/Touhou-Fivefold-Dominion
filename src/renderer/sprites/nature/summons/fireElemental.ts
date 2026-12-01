import { SPRITE_PART, type HdPixelPainter } from '../../../hdPixelEngine';
import type { SpriteRigSpec } from '../../../voxelSprites';
import { HD_NATURE_BASE } from '../helpers';

type Point = [number, number];

const ember = ['#750b27', '#bf1d24', '#f4501c', '#ffa633'] as const;
const flame = ['#a6161f', '#f55215', '#ffb027', '#fff394'] as const;

// 火舌先向一侧鼓起，再越过中心线回钩；白热色只占朝内的一小面。
function tongue(p: HdPixelPainter, root: Point, tip: Point, width: number, curl: number, hot = false) {
  const [x, y] = root, dx = tip[0] - x, dy = tip[1] - y, len = Math.hypot(dx, dy);
  const at = (t: number, n: number): Point => [x + dx * t - dy * n / len, y + dy * t + dx * n / len];
  const [shadow, red, amber, gold] = hot ? flame : ember;
  p.poly([at(0, -width * .25), at(.12, -width * .76), at(.35, -width + curl * .4),
  at(.53, -width * .65 + curl), at(.74, curl * .8 - width * .20), at(.91, -curl * .15), tip,
  at(.68, curl * .65 + width * .42), at(.47, curl + width * .75), at(.28, width * .77),
  at(.08, width * .48)], shadow);
  p.poly([at(.02, 0), at(.22, -width * .67), at(.49, curl - width * .55), at(.74, curl * .8 - width * .10),
    tip, at(.64, curl * .7 + width * .24), at(.42, curl + width * .46), at(.16, width * .52)], red);
  p.poly([at(.04, 0), at(.22, -width * .40), at(.40, curl * .85 - width * .52), at(.65, curl * .9 - width * .13),
  at(.52, curl + width * .17), at(.33, width * .29), at(.15, width * .32)], amber);
  p.poly([at(.09, 0), at(.25, -width * .22), at(.42, curl * .75 - width * .36),
  at(.32, curl * .4), at(.18, width * .09)], gold, hot);
}

function firePearl(p: HdPixelPainter, x: number, y: number, r: number, sweep: number) {
  p.setPart(SPRITE_PART.WEAPON);
  tongue(p, [x, y + 2], [x - 1 + sweep, y - r - 4], r * .85, -2, true);
  p.ellipse(x, y, r, r - .3, '#d92c16');
  p.ellipse(x + .4, y - .4, r * .72, r * .67, '#ffb629', true);
  p.bezierRibbon([x - r * .45, y + .6], [x - r * .1, y - r * .78], [x + r * .58, y - .4], 1.5, .6, '#fffbcc', true);
}

export const HD_NATURE_FIRE_ELEM_SPEC: SpriteRigSpec = {
  ...HD_NATURE_BASE,
  backdropTop: '#291c30', backdropBottom: '#593330', backdropGlow: '#f3b56f',
  avatarCrop: { x: 16, y: 5, size: 35 }, portraitCrop: { x: 2, y: 2, w: 60, h: 66 },
  hdDraw(p, pose) {
    const wave = pose.flutter, strike = pose.state === 'attack' ? pose.armAction : 0;
    const stream = pose.state === 'move' ? [6, 10, 8, 3][pose.frame] : 0;
    const x = 31 + Math.round(pose.leanX * .65);
    const y = 25 + Math.round(pose.breathY - pose.stepLift * .6);
    p.setPart(SPRITE_PART.BACK_ACC);
    tongue(p, [x - 4, y + 5], [x - 15 + wave - stream, y - 12 + stream * .3], 4.6, -3);
    tongue(p, [x - 3, y + 2], [x - 7 + wave * 2 - stream, y - 18 + stream * .3], 5.3, 2, true);
    tongue(p, [x + 2, y + 2], [x + 4 + wave * 2 - stream, y - 20 + stream * .3], 4.7, -2.5);
    tongue(p, [x + 5, y + 4], [x + 14 + wave, y - 10], 4, -1.5, true);

    // 三股火流交错成一条悬空尾涡；两圈之间露出底色。
    p.setPart(SPRITE_PART.LEGS);
    const tx = x - 4 + wave * 2 - pose.leanX - stream, ty = y + 37 - stream * .6;
    p.bezierRibbon([x - 3, y + 14], [x + 8, y + 22], [x - 4, y + 26], 9, 5.6, ember[0]);
    p.bezierRibbon([x - 4, y + 14], [x + 6, y + 22], [x - 5, y + 26], 6.5, 3.5, flame[1]);
    p.bezierRibbon([x - 4, y + 26], [x - 14, y + 30], [tx + 2, ty - 3], 5.6, 3.3, ember[1]);
    p.bezierRibbon([x - 4, y + 25], [x - 12, y + 30], [tx + 2, ty - 3], 3.0, 1.4, flame[2]);
    p.bezierRibbon([tx + 2, ty - 3], [tx + 7, ty], [tx - 3, ty + 3], 3.4, .5, flame[1]);
    p.bezierRibbon([x + 4, y + 19], [x + 14, y + 25], [x - 2, y + 29], 3.7, 1.3, flame[2]);
    p.bezierRibbon([x + 8, y + 20], [x + 12, y + 25], [x + 4, y + 27], 1.4, .5, flame[3], true);
    tongue(p, [x - 5, y + 26], [x - 13 + wave, y + 15], 3.9, -2.4);
    tongue(p, [x + 4, y + 22], [x + 13 + wave, y + 14], 2.9, 1.2, true);
    p.bezierRibbon([tx - 6, ty - 8], [tx - 13, ty - 4], [tx - 2, ty - 3], 1.6, .7, flame[2]);

    p.setPart(SPRITE_PART.BACK_ARM);
    p.bezierRibbon([x - 5, y + 10], [x - 12, y + 18], [x - 16, y + 8], 5.5, 2.2, ember[1]);
    tongue(p, [x - 10, y + 14], [x - 18, y + 2 + wave], 3.2, -1.8);
    firePearl(p, x - 17, y + 3 + wave, 2.5, wave);
    p.setPart(SPRITE_PART.TORSO);
    tongue(p, [x - 3, y + 12], [x - 15 + wave, y - 2], 4.8, -1.6);
    tongue(p, [x - 2, y + 22], [x - 10 + wave, y + 1], 7.4, 3.0);
    tongue(p, [x - 2, y + 20], [x + 3, y + 1], 6.7, -2, true);
    tongue(p, [x + 2, y + 18], [x + 11 + wave, y + 6], 3.3, -2, true);
    p.setPart(SPRITE_PART.GLOW_FX);
    p.bezierRibbon([x - 1, y + 17], [x - 3, y + 13], [x + 1, y + 10], 3.1, .7, '#fffbcb', true);

    p.setPart(SPRITE_PART.NECK_HEAD);
    // 瓷面向右微倾，远侧颊纹与眼窝压暗，面具在焰冠下有清晰的实边。
    const mx = Math.round(x + 1 + strike), my = y - 2;
    p.stamp(mx - 8, my - 7, [
      '......rrrvv.......', '...rrrwwwwcrv.....', '..rwwwwhwwcccv....',
      '.vwwhhhrhhwwccr...', '.vwwhhrrhhwwwcr...', '.rwwwhhrhwwcccr...',
      '.rddcwwwwccddcr...', '..rkkdjwwdkjkr....', '..rrkagccgakcr....',
      '...rwwwccwwcr.....', '...vrwrcwwwcr.....', '....vwrccwcr......',
      '.....vwwccr.......', '......vccr........', '.......vv.........',
    ], {
      v: '#6f1529', r: '#c9322b', c: '#f4b8a7', w: '#fff2e9', h: '#fffffa',
      d: '#ab1923', k: '#5d0c26', j: '#ff9b28', a: pose.blink ? '#741029' : '#fff395', g: '#e8a19b'
    });

    // 投火时先把掌心举到面具旁，再平推伸肘，两团掌火有各自的重心。
    const wrist: Point = [x + 13 + strike * 6 - stream * .35, y + 11 - Math.max(0, -strike) * 9 - strike * 2 + wave];
    p.setPart(SPRITE_PART.FRONT_ARM);
    p.bezierRibbon([x + 3, y + 11], [x + 10, y + 17], wrist, 6, 2.7, ember[1]);
    p.bezierRibbon([x + 5, y + 11], [x + 10, y + 16], [wrist[0] + .5, wrist[1] - .5], 3.5, 1.5, flame[2]);
    tongue(p, [wrist[0] - 3, wrist[1] + 2], [wrist[0] + 4, wrist[1] - 3], 2.5, -1, true);
    const orbX = wrist[0] + 3 + Math.max(0, strike) * 4, orbY = wrist[1] - 5;
    firePearl(p, orbX, orbY, 3 + Math.abs(strike), wave - strike * 2);
    p.setPart(SPRITE_PART.GLOW_FX);
    p.bezierRibbon([orbX - 3, orbY - 3], [orbX + 1, orbY - 8 + wave], [orbX + 4, orbY - 3], 1.3, .5, '#ffca43', true);
    p.px(x - 12 + wave * 2, y - 14, '#ffb735', true);
    p.px(x + 14 - wave, y - 6, '#ffe16a', true);
    p.px(tx - 5, ty - 8 + wave, '#ff8a20', true);
  },
};
