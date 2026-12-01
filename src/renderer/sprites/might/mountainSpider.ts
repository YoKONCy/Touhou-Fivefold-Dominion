import { drawCleanAnimeHair64, drawKawaiiHead64, SPRITE_PART as PART, type HdPixelPainter } from '../../hdPixelEngine';
import type { SpriteRigSpec } from '../../voxelSprites';
import { HD_MIGHT_BASE } from './helpers';

type Point = [number, number];

function spiderLeg(p: HdPixelPainter, hip: Point, knee: Point, foot: Point, front: boolean) {
  const [kx, ky] = knee;
  const shin: Point = [(kx + foot[0]) / 2, (ky + foot[1]) / 2 - 1];
  p.setPart(front ? PART.FRONT_ARM : PART.BACK_ACC);
  p.bezierRibbon(hip, [(hip[0] + kx) / 2, ky + 1], knee, front ? 4.2 : 3.3, 2.1, front ? '#34233e' : '#231d35');
  p.line(hip[0], hip[1] - 1, kx, ky - 1, front ? '#e3a022' : '#9d6827', 1);
  p.bezierRibbon(knee, shin, foot, 2.7, 0.8, front ? '#4c3045' : '#34263a');
  p.line(kx, ky + 1, shin[0], shin[1], front ? '#ffc22e' : '#b38330', 1);
  p.ellipse(kx, ky, 1.8, 1.8, front ? '#ec9d24' : '#9a6127');
  p.px(kx - 1, ky - 1, front ? '#ffea7d' : '#e1aa49');
  p.px(foot[0], foot[1], '#241d32');
}

export const mountainSpider: SpriteRigSpec = {
  ...HD_MIGHT_BASE, backdropTop: '#27202d', backdropBottom: '#4b3a30', backdropGlow: '#f0b655',
  avatarCrop: { x: 15, y: 4, size: 38 }, portraitCrop: { x: 1, y: 2, w: 62, h: 65 },
  hdDraw(p, pose) {
    const attack = pose.state === 'attack';
    const x = 32 + Math.round(pose.leanX * (attack ? 1.1 : 0.6));
    const y = attack ? [3, -2, 0, 1][pose.frame] : Math.round(pose.breathY - pose.stepLift * 0.45);
    const hy = 25 + y;
    const axle: Point = [x - 2, 49 + y], sway = pose.flutter * 1.4;
    // 八足分成远近两排；每排的第一、三足与第二、四足交替提起。
    const legs: Array<[Point, Point]> = [
      [[11, 37], [4, 51]], [[16, 34], [8, 48]], [[43, 34], [53, 47]], [[49, 38], [59, 52]],
      [[9, 44], [3, 60]], [[16, 48], [12, 65]], [[45, 46], [54, 64]], [[51, 42], [61, 58]],
    ];
    const drawPair = (start: number, end: number) => {
      for (let i = start; i < end; i++) {
        const [knee, foot] = legs[i];
        const group = (i % 2 === 0) !== (i >= 4);
        const walk = pose.state === 'move';
        const step = walk ? pose.stride * (group ? 3 : -3) : 0;
        const lift = walk && pose.frame === (group ? 3 : 1) ? 5 : 0;
        // 出手时后足撑地，朝敌的一对长足先屈起，再伸到身前落下。
        const leading = attack && (i === 3 || i === 7);
        const reach = leading ? [-7, 2, 1, -2][pose.frame] : 0;
        const rake = leading ? [7, 11, 3, 0][pose.frame] : 0;
        spiderLeg(p, axle, [knee[0] + step * .5 + reach, knee[1] + y - lift - rake * .5],
          [foot[0] + step + reach, foot[1] - lift - rake], i >= 4);
      }
    };
    drawPair(0, 4);
    p.setPart(PART.TORSO);
    // 梨形蛛腹。宽暖色横带沿腹部弧面收窄，近侧留一块整的栗色阴影。
    const ax = x - 13, ay = 46 + y;
    p.poly([[ax - 12, ay - 4], [ax - 7, ay - 9], [ax + 2, ay - 10], [ax + 9, ay - 6], [ax + 13, ay],
    [ax + 10, ay + 5], [ax + 3, ay + 9], [ax - 4, ay + 9], [ax - 11, ay + 5], [ax - 14, ay]], '#241d35');
    p.ellipse(ax - 2, ay - 1, 10.6, 7.7, '#44314f');
    p.bezierRibbon([ax - 9, ay - 5], [ax - 1, ay - 11], [ax + 6, ay - 5], 3.6, 1, '#efa620');
    p.bezierRibbon([ax - 12, ay - 2], [ax - 5, ay - 1], [ax - 5, ay + 6], 3.2, 1.6, '#ffbf20');
    p.bezierRibbon([ax - 4, ay - 7], [ax + 3, ay - 1], [ax + 2, ay + 6], 3.7, 1.3, '#ffcf37');
    p.bezierRibbon([ax + 2, ay - 8], [ax + 7, ay - 4], [ax + 8, ay], 2, 0.7, '#563248');
    p.bezierRibbon([ax - 10, ay + 3], [ax - 5, ay + 8], [ax - 1, ay + 6], 1.8, 0.8, '#93859f');
    p.setPart(PART.SKIRT);
    p.poly([[x - 5, 37 + y], [x + 5, 37 + y], [x + 9, 45 + y], [x + 6, 49 + y], [x, 47 + y], [x - 5, 49 + y], [x - 11, 45 + y]], '#6f3d19');
    p.poly([[x - 4, 38 + y], [x + 4, 38 + y], [x + 7, 44 + y], [x + 3, 46 + y], [x, 44 + y], [x - 4, 47 + y], [x - 8, 44 + y]], '#f7ae1c');
    for (const [dx, dy] of [[-6, 43], [-3, 40], [0, 43], [3, 40]]) p.rect(x + dx, y + dy, 3, 2, '#32253d');
    drawPair(4, 8);
    p.setPart(PART.TORSO);
    p.poly([[x - 6, 32 + y], [x - 4, 30 + y], [x + 5, 30 + y], [x + 7, 34 + y], [x + 4, 40 + y], [x - 4, 40 + y]], '#3b3047');
    p.poly([[x - 4, 32 + y], [x + 3, 32 + y], [x + 5, 34 + y], [x, 37 + y], [x - 4, 35 + y]], '#ffdb78');
    p.line(x - 4, 39 + y, x + 5, 38 + y, '#ffcf42', 2);
    p.poly([[x - 4, 31 + y], [x, 33 + y], [x - 1, 36 + y], [x - 5, 34 + y]], '#f8f6ff');
    p.line(x - 1, 35 + y, x + 3, 32 + y, '#a65949');
    p.setPart(PART.BACK_ARM);
    p.bezierRibbon([x - 5, 32 + y], [x - 9, 41 + y], [x - 12, 35 + y], 4.3, 2.4, '#ab8262');
    p.line(x - 10, 37 + y, x - 12, 35 + y, '#ffe2b3', 2);
    // 满缠白丝的小木梭，抬腕时由另一手抽出。
    p.line(x - 15, 32 + y, x - 9, 39 + y, '#87543c', 2);
    p.ellipse(x - 12, 35 + y, 2.7, 3.4, '#e1e7fa');
    p.line(x - 14, 35 + y, x - 11, 33 + y, '#ffffff');
    drawKawaiiHead64(p, x, hy, pose, {
      skinMain: '#f4c9a5', skinLight: '#ffe2b9', skinShade: '#c08a74',
      irisDark: '#57293e', irisMid: '#c96715', irisGlow: '#ffdf62'
    });
    drawCleanAnimeHair64(p, x, hy, {
      deep: '#855021', dark: '#c67e20', mid: '#f6b92f', light: '#ffdc64', spec: '#fff5bf',
      leftLockLen: 10, rightLockLen: 8, fluff: 2.4, sway, bobFlare: true
    });
    p.setPart(PART.HEADWEAR);
    p.ellipse(x - 9, hy - 12, 5, 5.5, '#b9791d');
    p.bezierRibbon([x - 13, hy - 12], [x - 12, hy - 18], [x - 6, hy - 15], 2.7, 1.2, '#ffd153');
    p.poly([[x - 7, hy - 11], [x - 14, hy - 18], [x - 14, hy - 12], [x - 10, hy - 9], [x - 15 + sway, hy - 4], [x - 8, hy - 7]], '#f7f6ff');
    p.line(x - 11, hy - 14, x - 8, hy - 11, '#a1a9c4');
    p.setPart(PART.FRONT_ARM);
    const handX = x + 9 + pose.armAction * 4, handY = 40 + y - pose.armAction * 5;
    p.bezierRibbon([x + 4, 33 + y], [x + 8, 41 + y], [handX, handY], 4.2, 2.3, '#cc976b');
    p.line(handX - 1, handY, handX + 2, handY - 2, '#ffe0b5', 2);
    p.setPart(PART.WEAPON);
    p.bezierRibbon([x - 11, 35 + y], [x, 47 + y + sway], [handX + 2, handY - 1], 0.9, 0.9, '#e9efff');
    if (pose.slashAlpha > 0) {
      for (const dy of [-4, 0, 5]) p.bezierRibbon([handX + 2, handY - 1], [54, handY + dy * 0.4], [61, handY + dy], 0.8, 0.5, '#ffffff');
    }
  },
};
