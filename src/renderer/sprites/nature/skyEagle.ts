import { SPRITE_PART, type HdPixelPainter } from '../../hdPixelEngine';
import type { SpriteRigSpec } from '../../voxelSprites';
import { eagleFoot, feather, flightWing, wingBeat, wingFold, type FeatherColors, type WingShape } from '../plumage';
import { HD_NATURE_BASE } from './helpers';

const indigo: FeatherColors = ['#153c82', '#1765c0', '#469fee'];
const azure: FeatherColors = ['#255fa6', '#379edb', '#83e1ff'];
const silver: FeatherColors = ['#6788c9', '#bbcff5', '#f8fbff'];
const gold: FeatherColors = ['#a96711', '#f4bd3e', '#fff0a1'];
const wing: WingShape = { wrist: [14, -12], tips: [[28, -20], [29, -12], [28, -4], [26, 4], [21, 10], [15, 14]] };

function eagleHead(p: HdPixelPainter, x: number, y: number, blink: boolean) {
  p.setPart(SPRITE_PART.NECK_HEAD);
  // 白额压住眼窝，金喙在鼻蜡膜处分出上下两瓣，向下收成鹰钩。
  p.stamp(x - 10, y - 7, [
    '.........sssss.........', '.....ssscwwwccs........', '..ssccwwwwwwwccs.......',
    '...ccwwwwwwhwwccs......', 'ssccccwwwhhwwwddggg....', '.sscwwwccssdkkgjjtgg...',
    '...sccwwccskakgjjjjtg..', '.ssccwwwwccsdggjjtggtg.', '...sccwwhhwccsgggg..tg.',
    '....sccwwwwwccs..g..tg.', '..sscccwwwwwccs.....g..', '....sccwwwwcs..........',
    '...sccwwwccs...........', '.....scwcs.............',
  ], {
    s: '#5477b9', c: '#c4d9fa', w: '#f0f5ff', h: '#ffffff', d: '#364883', k: '#22223e',
    a: blink ? '#403450' : '#ffd331', g: '#a65b0d', j: '#f4b222', t: '#ffeb83'
  });
}

export const HD_NATURE_SKY_EAGLE_SPEC: SpriteRigSpec = {
  ...HD_NATURE_BASE,
  backdropTop: '#101c32', backdropBottom: '#29425c', backdropGlow: '#9ec7da',
  avatarCrop: { x: 21, y: 12, size: 34 }, portraitCrop: { x: 1, y: 1, w: 62, h: 69 },
  hdDraw(p, pose) {
    const beat = wingBeat(pose);
    const fold = wingFold(pose);
    const x = 31 + Math.round(pose.leanX * .6), y = 34 + Math.round(pose.breathY);
    const strike = pose.state === 'attack' ? pose.armAction : 0;
    const tail = pose.flutter * 1.7;
    p.setPart(SPRITE_PART.BACK_ACC);
    feather(p, [x - 2, y + 6], [x - 19, y + 21 + tail], 3.8, 2, indigo);
    feather(p, [x, y + 6], [x - 14, y + 27 + tail], 4, 1, azure);
    feather(p, [x + 1, y + 7], [x - 7, y + 26 + tail], 3.6, 0, silver);
    flightWing(p, [x + 5, y + 2], .82, .65, beat * .75, fold, wing, indigo, azure, silver);

    eagleFoot(p, x + 1, y + 12, 1 + strike * 4, true);
    p.setPart(SPRITE_PART.TORSO);
    p.ellipse(x + 1, y + 3, 9, 12, '#4b70bb');
    feather(p, [x + 4, y - 6], [x - 3, y + 18], 7, -3, silver);
    feather(p, [x + 8, y - 6], [x + 6, y + 13], 4, -2, silver);
    feather(p, [x + 1, y - 5], [x - 7, y + 13], 3.8, -1, azure);
    eagleFoot(p, x + 6, y + 13, 2 + strike * 5, false);
    flightWing(p, [x - 1, y], -.94, 1, beat, fold, wing, indigo, azure, gold);
    feather(p, [x - 2, y - 2], [x - 9, y + 6], 3.0, 1.3, silver);
    feather(p, [x - 4, y], [x - 13, y + 10], 2.6, 1.0, azure);

    const hx = x + 5 + Math.round(strike * 3), hy = y - 9 + Math.round(strike * 2);
    p.setPart(SPRITE_PART.NECK_HEAD);
    feather(p, [hx + 2, hy + 1], [x + 7, y + 7], 4, -1, silver);
    feather(p, [hx - 1, hy + 1], [x - 1, y + 8], 4, 1, silver);
    feather(p, [hx - 2, hy - 2], [x - 7, y + 2], 2.5, 1, silver);
    feather(p, [hx, hy - 4], [hx - 13, hy - 7], 2.1, -2, azure);
    feather(p, [hx - 1, hy - 4], [hx - 11, hy - 10], 1.5, -1.3, gold);
    eagleHead(p, hx, hy, pose.blink);

    if (pose.slashAlpha > .5) {
      p.setPart(SPRITE_PART.GLOW_FX);
      p.bezierRibbon([x + 12, y + 12], [x + 21, y + 14], [x + 23, y + 7], 1.8, .5, '#ddffff', true);
      p.bezierRibbon([x + 14, y + 15], [x + 22, y + 16], [x + 25, y + 11], 1.3, .5, '#72ccff', true);
    }
  },
};
