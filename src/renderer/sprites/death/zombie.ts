import {
  drawCleanAnimeHair64, drawKawaiiHead64, SPRITE_PART as PART, type HdPixelPainter,
} from '../../hdPixelEngine';
import type { SpriteRigSpec } from '../../voxelSprites';
import { HD_BASE } from './helpers';

/** 腕上的褪色裹布露出三枚青指尖，和宽大的直袖分开。 */
function drawClaw(p: HdPixelPainter, x: number, y: number, extended: boolean) {
  const reach = extended ? 2 : 0;
  p.rect(x, y, 5, 3, '#759cc5');
  p.hline(x + 1, y, 4, '#efffff');
  p.line(x + 4, y, x + 6 + reach, y - 1, '#e5fff8');
  p.hline(x + 4, y + 1, 4 + reach, '#c1eff2');
  p.hline(x + 4, y + 3, 2 + reach, '#8dc7dc');
}

export const zombieSpec: SpriteRigSpec = {
  ...HD_BASE,
  avatarCrop: { x: 12, y: 5, size: 36 },
  backdropTop: '#17182f', backdropBottom: '#352348', backdropGlow: '#ab94e0',
  hdDraw(p, pose) {
    const hopping = pose.state === 'move';
    const attacking = pose.state === 'attack';
    const hop = hopping ? [1, -5, -3, 1][pose.frame] : 0;
    const x = 28 + Math.round(pose.leanX * 0.8);
    const y = hop + Math.round(pose.breathY * 0.8);
    const head = 25 + y;
    const flutter = Math.round(pose.flutter * 2);
    const thrust = attacking ? [-5, 6, 5, 0][pose.frame] : 0;

    // 两腿并拢起跳。短靴的鞋面与缠腿保留一明一暗的错位。
    p.setPart(PART.LEGS);
    const knee = hopping && pose.frame === 1 ? -3 : 0;
    for (const [dx, offset] of [[-5, -2], [3, 0]]) {
      const legX = x + dx;
      const foot = 64 + y + offset + knee;
      p.line(legX, 48 + y, legX, foot - 3, '#7779a5', 4);
      for (const band of [0, 3]) p.line(legX - 1, foot - 8 + band, legX + 1, foot - 7 + band, '#f7f0ff');
      p.stamp(legX - 2, foot - 3, ['.rrr...', '.rhhrr.', 'rrrrrrr', 'ddddd..'], {
        d: '#291333', r: '#a51a4c', h: '#ff597c',
      });
    }

    // 不对称的后襟在跳起时掀开，先画进深处的石榴红衬布。
    p.setPart(PART.SKIRT);
    p.poly([[x - 7, 39 + y], [x + 6, 39 + y], [x + 9, 53 + y], [x + 4, 57 + y], [x - 2, 54 + y],
    [x - 10, 57 + y], [x - 15 - flutter, 52 + y]], '#541333');
    p.poly([[x - 6, 43 + y], [x + 5, 44 + y], [x + 7, 52 + y], [x + 3, 55 + y], [x - 4, 52 + y], [x - 10, 54 + y]], '#bd1645');
    p.line(x - 9, 53 + y, x - 3, 51 + y, '#ff4869');

    p.setPart(PART.BACK_ARM);
    const rearX = x + 11 + thrust;
    p.poly([[x - 6, 33 + y], [x - 2, 32 + y], [rearX, 30 + y], [rearX + 1, 35 + y], [x - 4, 39 + y], [x - 9, 38 + y]], '#303167');
    p.vline(rearX, 30 + y, 5, '#ffc653');
    drawClaw(p, rearX + 1, 30 + y, attacking);

    p.setPart(PART.TORSO);
    p.poly([[x - 7, 31 + y], [x - 2, 30 + y], [x + 6, 32 + y], [x + 7, 42 + y], [x + 11, 52 + y], [x + 5, 52 + y],
    [x + 2, 48 + y], [x, 54 + y], [x - 11, 54 + y], [x - 8, 42 + y]], '#26224f');
    p.poly([[x - 6, 32 + y], [x + 3, 32 + y], [x + 4, 42 + y], [x, 52 + y], [x - 9, 52 + y], [x - 6, 42 + y]], '#4c53ab');
    p.poly([[x - 5, 33 + y], [x - 1, 34 + y], [x - 2, 42 + y], [x - 6, 49 + y]], '#797fe0');
    p.bezierRibbon([x - 5, 42 + y], [x - 6, 49 + y], [x - 8, 51 + y], 2.5, 1, '#929af0');
    p.line(x + 3, 33 + y, x - 1, 38 + y, '#ffd96b');
    p.line(x - 1, 38 + y, x - 2, 50 + y, '#c4b8e6');
    for (const row of [38, 42, 46]) {
      p.hline(x - 3, row + y, 5, '#b77536');
      p.px(x + 1, row + y, '#ffe696');
    }
    p.hline(x - 8, 52 + y, 7, '#b5bbfa');

    p.setPart(PART.BACK_HAIR);
    p.poly([[x - 10, head - 8], [x + 6, head - 6], [x + 6, head + 5], [x + 2, head + 12], [x, head + 7],
    [x - 6, head + 13], [x - 5, head + 8], [x - 12, head + 9]], '#30204e');
    drawKawaiiHead64(p, x, head, pose, {
      skinLight: '#f5fffc', skinMain: '#d1edf0', skinShade: '#9bb9d4', blushColor: '#c5afce',
      lashColor: '#2a1738', irisDark: '#871639', irisMid: '#d62c5d', irisGlow: '#ff93a4',
    });
    drawCleanAnimeHair64(p, x, head, {
      deep: '#261b42', dark: '#4c3472', mid: '#7754a1', light: '#a885d4', spec: '#e5c8fd',
      leftLockLen: 7, rightLockLen: 5, fluff: 1, sway: flutter * 0.5,
    });
    // 青瓷肤色上的两针补缀，以及在动作中掀起的压额符。
    p.line(x - 7, head + 4, x - 4, head + 5, '#897693');
    p.px(x - 6, head + 3, '#66516d');
    p.setPart(PART.HEADWEAR);
    p.ellipse(x - 1, head - 10, 12, 5, '#201632');
    p.ellipse(x - 1, head - 13, 10, 6, '#403164');
    p.ellipse(x - 3, head - 15, 6, 3, '#6c528e');
    p.line(x - 2, head - 18, x - 6, head - 11, '#ae94ce');
    p.bezierRibbon([x - 12, head - 10], [x, head - 7], [x + 11, head - 11], 3, 2, '#b21748');
    p.hline(x - 9, head - 9, 8, '#f94367');
    p.ellipse(x - 1, head - 19, 2, 2, '#ea2950');
    p.px(x - 1, head - 20, '#ffe195');
    const paperX = x - 5 - flutter - (hopping ? 2 : 0);
    p.poly([[x - 3, head - 10], [x + 2, head - 10], [paperX + 5, head + 3], [paperX, head + 4]], '#ffe77c');
    p.line(x - 2, head - 9, paperX + 1, head + 2, '#e5a849');
    p.line(x, head - 8, paperX + 3, head, '#af203e');
    p.hline(paperX + 2, head - 3, 3, '#c1263a');

    p.setPart(PART.FRONT_ARM);
    const wrist = x + 14 + thrust;
    const wristY = y + (attacking && pose.frame === 0 ? 32 : 39);
    p.poly([[x + 3, 34 + y], [x + 8, 35 + y], [wrist - 1, wristY - 3], [wrist + 1, wristY - 3],
    [wrist, wristY + 4], [x + 8, 42 + y], [x + 3, 40 + y]], '#3b448f');
    p.line(x + 5, 35 + y, wrist - 2, wristY - 2, '#929cf0', 2);
    p.rect(wrist - 2, wristY - 3, 3, 7, '#fff0c1');
    p.vline(wrist - 2, wristY - 2, 4, '#c99069');
    drawClaw(p, wrist + 1, wristY - 1, attacking);
  },
};
