import {
  drawCleanAnimeHair64, drawKawaiiHead64, drawStaggeredLegs64,
  SPRITE_PART as PART, type HdPixelPainter,
} from '../../hdPixelEngine';
import type { SpriteRigSpec } from '../../voxelSprites';
import { drawWrappedHand, HD_BASE } from './helpers';

function drawSoulLamp(p: HdPixelPainter, x: number, y: number) {
  p.setPart(PART.BACK_ACC);
  p.line(x - 2, y - 5, x, y - 8, '#c98a37');
  p.line(x, y - 8, x + 2, y - 4, '#ffdb74');
  p.stamp(x - 4, y - 5, [
    '..mmmm..', '.mggggm.', '..tCCt..', '.tcWWct.', '.tcWWct.', '.tCWWCt.',
    '..tCCt..', '.mggggm.', '...mm...', '...r....', '..rr....',
  ], { m: '#30233e', g: '#ffcc63', t: '#126779', c: '#16d5d7', C: '#69fff3', W: '#eeffff', r: '#e32657' }, new Set(['C', 'W']));
}

export const ferrymanSpec: SpriteRigSpec = {
  ...HD_BASE,
  avatarCrop: { x: 10, y: 6, size: 40 },
  backdropTop: '#162038', backdropBottom: '#24374b', backdropGlow: '#5edac1',
  hdDraw(p, pose) {
    const x = 29 + Math.round(pose.leanX * 0.7);
    const y = Math.round(pose.breathY - pose.stepLift * 0.65);
    const head = 25 + y;
    const swing = Math.round(pose.flutter * 2);
    const attack = pose.state === 'attack';
    const walking = pose.state === 'move';
    // 笠沿从背后探出，灯垂在笠的下方。前面的水蓝短褂与红发仍保留完整色面。
    p.setPart(PART.BACK_ACC);
    p.poly([[x - 5, 20 + y], [x - 10, 15 + y], [x - 15, 18 + y], [x - 22, 31 + y],
    [x - 22, 37 + y], [x - 18, 36 + y], [x - 6, 27 + y]], '#61354a');
    p.poly([[x - 10, 17 + y], [x - 14, 19 + y], [x - 21, 33 + y], [x - 20, 35 + y], [x - 8, 25 + y]], '#c28a49');
    p.line(x - 11, 18 + y, x - 20, 32 + y, '#ffdb81');
    p.line(x - 11, 19 + y, x - 18, 33 + y, '#985737');
    const lampX = x - 19 - swing;
    p.bezierRibbon([x - 9, 33 + y], [x - 18, 35 + y], [lampX, 42 + y], 1.4, 1, '#d29c53');
    drawSoulLamp(p, lampX, 50 + y);
    p.setPart(PART.BACK_HAIR);
    p.bezierRibbon([x - 9, head - 5], [x - 20, head - 3], [x - 15 - swing, head + 12], 8, 2, '#771336');
    p.bezierRibbon([x - 10, head - 6], [x - 18, head - 3], [x - 16 - swing, head + 8], 5, 1, '#d62950');
    p.line(x - 12, head - 5, x - 10, head - 2, '#ffe098', 2);

    drawStaggeredLegs64(p, x, 50 + y, 65, pose, {
      sockShadow: '#898ab3', sockLight: '#fff7ff', shoeDark: '#271b39', shoeMain: '#782747',
      shoeHighlight: '#ffc974', getaTooth: '#512440',
    });
    p.setPart(PART.SKIRT);
    const tail = x - 13 - swing;
    p.poly([[x - 6, 39 + y], [x + 5, 40 + y], [x + 11, 51 + y], [x + 5, 53 + y], [x + 1, 49 + y],
    [x - 4, 56 + y], [tail - 4, 58 + y], [tail, 49 + y]], '#1b2147');
    p.poly([[x - 5, 40 + y], [x + 1, 40 + y], [tail + 2, 54 + y], [tail - 2, 55 + y]], '#384881');
    p.poly([[x, 41 + y], [x + 5, 41 + y], [x + 9, 50 + y], [x + 5, 51 + y]], '#475e99');
    p.bezierRibbon([tail - 1, 54 + y], [x - 6, 52 + y], [x - 2, 47 + y], 1.6, 0.7, '#8eaae2');
    p.bezierRibbon([x - 5, 44 + y], [x - 7, 51 + y], [tail + 2, 53 + y], 2.5, 0.8, '#647fc5');

    p.setPart(PART.TORSO);
    p.poly([[x - 8, 32 + y], [x - 3, 30 + y], [x + 7, 32 + y], [x + 9, 39 + y], [x + 5, 44 + y], [x - 6, 44 + y], [x - 10, 38 + y]], '#3567a1');
    p.poly([[x - 6, 32 + y], [x + 4, 32 + y], [x + 4, 37 + y], [x - 2, 42 + y], [x - 7, 38 + y]], '#7cc6f4');
    p.line(x - 5, 32 + y, x + 1, 37 + y, '#fffaff', 3);
    p.line(x + 5, 32 + y, x - 3, 40 + y, '#e6f2ff', 3);
    p.line(x + 6, 33 + y, x - 1, 40 + y, '#284785');
    p.rect(x - 7, 40 + y, 14, 4, '#821541');
    p.hline(x - 5, 40 + y, 11, '#f43561');
    p.ellipse(x - 4, 43 + y, 2, 2, '#ffce5d');
    p.px(x - 4, 43 + y, '#653148');

    drawKawaiiHead64(p, x, head, pose, {
      irisDark: '#841338', irisMid: '#db264e', irisGlow: '#ff8da5', skinLight: '#fff7f1', skinMain: '#ffe2d8', skinShade: '#e6acad',
    });
    drawCleanAnimeHair64(p, x, head, {
      deep: '#64102e', dark: '#9b153a', mid: '#d7284d', light: '#ff5674', spec: '#ffa1ad',
      leftLockLen: 8, rightLockLen: 5, bobFlare: true, sway: swing * 0.65,
    });
    p.setPart(PART.HEADWEAR);
    p.stamp(x - 12, head - 5, ['gw..g', 'rwggr', '.rwr.', '..rr.'], { r: '#84173b', w: '#ffd2c2', g: '#ffbf5b' });

    // 船桨围绕两手之间的支点转动。蓄力时桨叶向后立起，挥击时桨面向前横扫。
    const angle = attack ? [-0.27, 0.96, 1.24, 0.62][pose.frame] : 0.53 + pose.armAction * (walking ? 0.4 : 0.1);
    const pivotX = x + (attack && pose.frame === 2 ? 3 : 5);
    const pivotY = 42 + y;
    const sin = Math.sin(angle), cos = Math.cos(angle);
    const point = (along: number, across = 0): [number, number] =>
      [pivotX + along * sin + across * cos, pivotY - along * cos + across * sin];
    const back = point(-8);
    const front = point(6);
    p.setPart(PART.BACK_ARM);
    p.bezierRibbon([x - 6, 34 + y], [x - 12, 43 + y], back, 7, 4, '#345987');
    p.bezierRibbon([x - 7, 34 + y], [x - 10, 42 + y], back, 4, 2, '#a1dcff');
    p.setPart(PART.FRONT_ARM);
    p.bezierRibbon([x + 6, 33 + y], [x + 12, 39 + y], front, 7, 4, '#477eb8');
    p.bezierRibbon([x + 6, 32 + y], [x + 11, 37 + y], front, 4, 2.5, '#c8eaff');
    p.setPart(PART.WEAPON);
    p.line(...point(-22), ...point(16), '#563044', 3);
    p.line(...point(-22, -0.6), ...point(16, -0.6), '#d69a55');
    p.poly([point(13, -1), point(18, -3), point(25, -3), point(29, -1), point(28, 2),
    point(20, 3), point(15, 2)], '#814653');
    p.poly([point(15, 0), point(20, -2), point(27, -1), point(27, 1), point(19, 2)], '#e0a562');
    p.line(...point(16), ...point(26), '#ffdc90');
    drawWrappedHand(p, ...back);
    drawWrappedHand(p, ...front);
  },
};
