import { drawCleanAnimeHair64, drawCleanAnimeSkirt64, drawKawaiiHead64, SPRITE_PART as PART, type HdPixelPainter } from '../../hdPixelEngine';
import type { SpriteRigSpec } from '../../voxelSprites';
import { drawHollowRing64, HD_BASE } from './helpers';

function joint(p: HdPixelPainter, x: number, y: number, r: number) {
  p.ellipse(x, y, r, r, '#78503b');
  p.ellipse(x, y - 0.5, r - 0.7, r - 0.7, '#f0b63f');
  p.px(x - 1, y - 1, '#fff0b6');
  p.px(x, y + 1, '#655450');
}

export const mobileDoll: SpriteRigSpec = {
  ...HD_BASE, backdropTop: '#12292f', backdropBottom: '#24515b', backdropGlow: '#8ff4df',
  avatarCrop: { x: 11, y: 4, size: 39 }, portraitCrop: { x: 1, y: 2, w: 62, h: 66 },
  hdDraw(p, pose) {
    const burst = pose.slashAlpha, stride = pose.stride;
    const x = 28 + Math.round(pose.leanX * 0.7), y = Math.round(pose.breathY - pose.stepLift);
    const sway = pose.flutter * 1.5, hy = 23 + y;
    // 背部是黄铜擒纵轮与两片折叠滑翔翼，翼脊从同一个铰点张开。
    p.setPart(PART.BACK_ACC);
    const wing = (tipX: number, tipY: number, endX: number, endY: number) => {
      p.poly([[x - 6, 35 + y], [tipX, tipY], [tipX + 2, tipY + 5], [endX, endY], [x - 7, 39 + y]], '#165076');
      p.poly([[x - 8, 35 + y], [tipX + 1, tipY + 1], [tipX + 4, tipY + 5], [endX + 1, endY - 2]], '#80edec');
      p.line(tipX + 1, tipY, x - 7, 35 + y, '#fff1c1');
      p.line(tipX + 4, tipY + 5, x - 9, 36 + y, '#22859f');
    };
    wing(5, 19 + sway + burst * 4, 13, 32 + y);
    wing(4, 40 + sway, 10, 44 + y);
    drawHollowRing64(p, x - 11, 36 + y, 5, 5, 0.55, '#8d663c', '#cd9a53', '#fff0b8', false);
    p.line(x - 14, 33 + y, x - 8, 39 + y, '#b07c47');
    joint(p, x - 11, 36 + y, 2);
    // 带球铰的瓷质小腿与刀锋状滑靴。冲锋时一条腿蹬地，另一条后收。
    p.setPart(PART.LEGS);
    for (const side of [-1, 1]) {
      const kneeX = x + side * (4 + stride * 3), kneeY = 54 + y - side * stride;
      const bootX = x + side * 5 + side * stride * 6;
      const bootY = (side < 0 ? 62 : 66) - Math.max(0, side * stride * 4) - pose.stepLift;
      p.line(x + side * 3, 45 + y, kneeX, kneeY, '#8994b1', 4);
      p.line(x + side * 3, 46 + y, kneeX - 1, kneeY - 1, '#f9f7ff', 2);
      p.bezierRibbon([kneeX, kneeY + 1], [bootX - 2, bootY - 7], [bootX, bootY - 3], 3.8, 2, '#84b9bd');
      p.line(kneeX, kneeY + 1, bootX, bootY - 4, '#effaff', 1);
      joint(p, kneeX, kneeY, 2.1);
      p.poly([[bootX - 3, bootY - 6], [bootX + 1, bootY - 5], [bootX + 3, bootY - 3], [bootX + 7, bootY - 2], [bootX + 6, bootY], [bootX - 3, bootY]], '#0c526a');
      p.line(bootX - 4, bootY + 1, bootX + 7, bootY - 1, '#ffcb50');
      p.line(bootX - 2, bootY - 4, bootX + 1, bootY - 5, '#59eed5');
      p.px(bootX + 2, bootY - 3, '#eac785');
    }
    drawCleanAnimeSkirt64(p, {
      waistX: x, waistY: 39 + y, waistW: 10, hemY: 48 + y, hemW: 25, tiltRight: 2, swayX: -2 - sway,
      colors: { deep: '#09334d', shadow: '#006075', main: '#009c9e', light: '#22d2bd', highlight: '#92f9df' },
      trimBand: { offsetFromHem: 1.8, thickness: 1, color: '#ffda6b', shadowColor: '#986d46' },
      petticoat: { peekDepth: 2, shade: '#a3add2', main: '#ebf1ff', highlight: '#ffffff' },
    });
    p.setPart(PART.TORSO);
    p.poly([[x - 5, 31 + y], [x + 6, 31 + y], [x + 5, 38 + y], [x + 1, 41 + y], [x - 5, 39 + y]], '#006b83');
    p.poly([[x - 5, 32 + y], [x - 1, 32 + y], [x + 3, 36 + y], [x + 1, 39 + y], [x - 4, 37 + y]], '#fff4e6');
    p.line(x - 4, 40 + y, x + 5, 38 + y, '#ffd45e', 2);
    p.bezierRibbon([x - 4, 32 + y], [x - 13, 34 + y], [x - 18, 28 + y + sway], 3.7, 0.6, '#f2c075');
    joint(p, x + 1, 34 + y, 2);
    p.setPart(PART.APRON_WAIST);
    p.poly([[x, 40 + y], [x + 4, 39 + y], [x + 7, 44 + y], [x + 5, 47 + y], [x + 1, 45 + y]], '#fff4e1');
    p.line(x + 2, 41 + y, x + 4, 45 + y, '#008588');
    p.setPart(PART.BACK_ARM);
    p.line(x - 4, 32 + y, x - 10, 38 + y, '#638aa4', 3);
    p.line(x - 10, 38 + y, x - 14, 33 + y - stride * 2, '#efe1c6', 3);
    joint(p, x - 10, 38 + y, 2);
    drawKawaiiHead64(p, x, hy, pose, {
      skinLight: '#fffcec', skinMain: '#fff1dc', skinShade: '#d6a69d',
      irisDark: '#186c73', irisMid: '#34acaa', irisGlow: '#bcffda', blushColor: '#f9afaa'
    });
    drawCleanAnimeHair64(p, x, hy, {
      deep: '#822c45', dark: '#be4f4a', mid: '#ef805c', light: '#ffc48d', spec: '#ffebce',
      leftLockLen: 9, rightLockLen: 6, fluff: 1.8, bobFlare: true, sway
    });
    // 偏戴的燕翼飞行帽，护目镜收在帽檐上，保留正脸。
    p.setPart(PART.HEADWEAR);
    p.poly([[x - 12, hy - 7], [x - 11, hy - 13], [x - 7, hy - 17], [x + 3, hy - 17], [x + 9, hy - 12], [x + 8, hy - 9], [x - 4, hy - 11]], '#007b84');
    p.poly([[x - 10, hy - 12], [x - 6, hy - 16], [x + 2, hy - 16], [x + 6, hy - 13], [x - 3, hy - 12]], '#39dbc3');
    p.line(x - 9, hy - 9, x + 7, hy - 12, '#7b523c', 2);
    for (const dx of [-4, 3]) {
      p.ellipse(x + dx, hy - 11 - (dx > 0 ? 1 : 0), 3, 2.3, '#d79633');
      p.hline(x + dx - 1, hy - 12 - (dx > 0 ? 1 : 0), 3, '#cefff1');
      p.hline(x + dx - 1, hy - 11 - (dx > 0 ? 1 : 0), 2, '#367baa');
    }
    p.setPart(PART.FRONT_ARM);
    const wristX = x + 9 + Math.round(pose.armAction * 5), wristY = 40 + y - burst * 2;
    joint(p, x + 6, 33 + y, 2.6);
    p.line(x + 6, 34 + y, wristX, wristY, '#9faac7', 3);
    p.line(x + 6, 34 + y, wristX, wristY - 1, '#fff6e8', 2);
    // 锥枪的枪柄、护手和刃脊共用腕点，伸枪时由斜举变为平刺。
    const tipX = Math.min(61, wristX + 15 + burst * 4), tipY = wristY - 18 + burst * 16;
    p.setPart(PART.WEAPON);
    p.line(wristX - 3, wristY + 3, wristX + 3, wristY - 2, '#935f3d', 2);
    p.poly([[wristX + 1, wristY - 2], [wristX + 3, wristY - 6], [tipX, tipY], [wristX + 5, wristY - 1]], '#558fc1');
    p.line(wristX + 3, wristY - 4, tipX, tipY, '#f7ffff', 1, true);
    p.line(wristX, wristY - 5, wristX + 5, wristY, '#ffe078', 2);
    joint(p, wristX, wristY, 1.8);
  },
};
