import { drawCleanAnimeHair64, drawKawaiiHead64, drawStaggeredLegs64, SPRITE_PART as PART, type HdPixelPainter } from '../../hdPixelEngine';
import type { SpriteRigSpec } from '../../voxelSprites';
import { drawOniHorn64, HD_MIGHT_BASE } from './helpers';

function taiko(p: HdPixelPainter, x: number, y: number) {
  p.setPart(PART.WEAPON);
  // 胴从左后延伸到右前，鼓皮在最前一层；绷绳在胴面交叉。
  p.ellipse(x - 8, y - 1, 8.3, 8.3, '#761122');
  p.rect(x - 8, y - 9, 10, 17, '#dd2e2e');
  p.ellipse(x, y, 10, 9.6, '#5f192b');
  p.ellipse(x, y - 0.5, 9.2, 8.4, '#cd913f');
  p.ellipse(x + 0.4, y - 0.7, 8.2, 7.2, '#ffdf9c');
  p.bezierRibbon([x - 6, y - 3], [x - 1, y - 10], [x + 6, y - 4], 1.5, 0.6, '#fff1c6');
  for (const dy of [-6, 0, 6]) {
    p.line(x - 14, y + dy - 1, x - 9, y + dy + 2, '#e9c38a');
    p.line(x - 9, y + dy + 2, x - 13, y + dy + 4, '#b08a68');
  }
  for (let n = 0; n < 10; n++) {
    const a = n * Math.PI / 5;
    p.px(x + Math.cos(a) * 8.4, y + Math.sin(a) * 7.8, '#785448');
  }
  // 三枚巴纹围绕同一圆心旋转，各自带一段收尖的弯尾。
  for (let n = 0; n < 3; n++) {
    const a = n * Math.PI * 2 / 3 - 0.8;
    const point = (angle: number, r: number): [number, number] => [x + Math.cos(angle) * r, y + Math.sin(angle) * r * 0.86];
    const bulb = point(a, 2.9);
    p.ellipse(bulb[0], bulb[1], 1.8, 1.7, '#b51d33');
    p.bezierRibbon(bulb, point(a + 0.65, 5.3), point(a + 1.45, 4.6), 1.8, 0.5, '#b51d33');
  }
}

function drumstick(p: HdPixelPainter, x: number, y: number, tipX: number, tipY: number) {
  p.setPart(PART.WEAPON);
  p.line(x, y + 1, tipX, tipY + 1, '#795141', 2);
  p.line(x, y, tipX, tipY, '#e7b675', 2);
  p.line(x, y, (x + tipX) / 2, (y + tipY) / 2, '#ffdf98');
  p.ellipse(tipX, tipY, 1.9, 2.2, '#f4ca88');
  p.px(tipX - 1, tipY - 1, '#fff0c0');
  p.hline(x - 1, y, 3, '#fbcca5');
}

export const taikoDrummer: SpriteRigSpec = {
  ...HD_MIGHT_BASE, backdropTop: '#192634', backdropBottom: '#513234', backdropGlow: '#f5aa70',
  avatarCrop: { x: 12, y: 4, size: 39 }, portraitCrop: { x: 1, y: 2, w: 62, h: 67 },
  hdDraw(p, pose) {
    const x = 29 + Math.round(pose.leanX * 0.55), y = Math.round(pose.breathY - pose.stepLift * 0.6);
    const hy = 24 + y, sway = pose.flutter * 2;
    const beat = pose.state === 'attack' ? [-1, 1, -0.45, 0.15][pose.frame] : pose.armAction;
    const backBeat = pose.state === 'attack' ? [-0.3, -0.7, 1, 0.1][pose.frame] : -pose.armAction;
    const drumX = x + 5, drumY = 49 + y + pose.slashAlpha;
    p.setPart(PART.BACK_ACC);
    p.bezierRibbon([x - 8, hy - 8], [x - 12, hy - 12], [x - 21, hy - 8 + sway], 3.8, 1.2, '#f3f3ff');
    p.bezierRibbon([x - 8, hy - 8], [x - 15, hy - 4], [x - 18, hy + 2 + sway], 2.5, 0.9, '#e82d3f');
    drawStaggeredLegs64(p, x, 48 + y, 65, pose, {
      sockShadow: '#92939e', sockLight: '#f5e5ce',
      shoeDark: '#3b3544', shoeMain: '#865b49', shoeHighlight: '#e6b776'
    });
    p.setPart(PART.SKIRT);
    p.poly([[x - 7, 40 + y], [x + 6, 41 + y], [x + 9, 53 + y], [x + 3, 57 + y], [x, 52 + y], [x - 3, 56 + y], [x - 11, 53 + y]], '#1a2852');
    p.poly([[x - 7, 42 + y], [x - 2, 43 + y], [x - 4, 53 + y], [x - 9, 51 + y]], '#365297');
    p.setPart(PART.TORSO);
    p.poly([[x - 8, 32 + y], [x - 4, 30 + y], [x + 5, 30 + y], [x + 9, 33 + y], [x + 6, 42 + y], [x + 10, 49 + y], [x + 6, 53 + y], [x - 1, 48 + y], [x - 11, 52 + y], [x - 10, 46 + y]], '#d51b38');
    p.poly([[x - 7, 32 + y], [x - 4, 31 + y], [x, 37 + y], [x - 3, 47 + y], [x - 9, 49 + y]], '#2956a7');
    p.bezierRibbon([x - 10, 47 + y], [x - 6, 42 + y], [x - 3, 47 + y], 1.2, 1, '#fff1c9');
    p.bezierRibbon([x - 9, 48 + y], [x - 6, 45 + y], [x - 4, 48 + y], 1, 0.8, '#fff1c9');
    p.poly([[x - 3, 31 + y], [x + 5, 31 + y], [x + 4, 37 + y], [x, 39 + y]], '#f3ccac');
    p.line(x - 4, 32 + y, x, 39 + y, '#152345', 3);
    p.line(x + 5, 32 + y, x, 43 + y, '#233664', 3);
    p.line(x - 6, 33 + y, x + 7, 43 + y, '#ffd354', 2);
    p.setPart(PART.BACK_ARM);
    const backX = x - 13 + backBeat * 3, backY = 35 + y + backBeat * 3;
    p.bezierRibbon([x - 6, 33 + y], [x - 10, 43 + y], [backX, backY], 5.6, 3, '#f43844');
    p.bezierRibbon([x - 9, 38 + y], [x - 12, 40 + y], [backX, backY], 3.6, 2.6, '#efbd9a');
    drawKawaiiHead64(p, x, hy, pose, {
      skinMain: '#ffdbbd', skinLight: '#fff2dd', skinShade: '#cc9182',
      irisDark: '#60213a', irisMid: '#c9522c', irisGlow: '#ffdf68', vampireFang: true
    });
    drawCleanAnimeHair64(p, x, hy, {
      deep: '#732635', dark: '#b13e28', mid: '#ec6b31', light: '#ffae58', spec: '#ffdf9c',
      leftLockLen: 8, rightLockLen: 5, bobFlare: true, fluff: 2.4, sway: sway * 0.5
    });
    drawOniHorn64(p, x - 4, hy - 11, x - 7, hy - 16, x - 4, hy - 19,
      { baseWidth: 2.6, shadowColor: '#946025', mainColor: '#efbc52', hiColor: '#fff5b5' });
    p.setPart(PART.HEADWEAR);
    p.bezierRibbon([x - 11, hy - 6], [x - 2, hy - 13], [x + 10, hy - 8], 3.4, 2.3, '#fffcf4');
    for (const [dx, dy] of [[-8, -8], [-4, -9], [0, -10], [4, -10], [8, -9]]) p.line(x + dx, hy + dy - 1, x + dx + 1, hy + dy, '#e02b3f', 1);
    taiko(p, drumX, drumY);
    drumstick(p, backX, backY, x - 13 + backBeat * 15, backY - 11 + backBeat * 20);
    p.setPart(PART.FRONT_ARM);
    const wristX = x + 13, wristY = 34 + y + beat * 2;
    p.bezierRibbon([x + 6, 33 + y], [x + 12, 39 + y], [wristX, wristY], 4.7, 2.7, '#eb2236');
    p.line(x + 10, 37 + y, wristX, wristY, '#ffdbb6', 3);
    drumstick(p, wristX, wristY, wristX + 4 - beat * 10, wristY - 12 + beat * 20);
  },
};
