/**
 * 召唤野生 1. 座敷童子（自然 1 阶 · 1×1 · 影遁潜行 + 5 幸运 + 施放因幡鸿运）
 * v5 精雕升级版东方招福萌少女：
 * - 乌黑亮泽姬发式齐刘海黑长直 + 顶侧标志性「大红描金蝴蝶结绸带 + 双侧金芯红梅花饰」；
 * - 华贵绯红樱纹白襟振袖小和服 × 翡翠绿描金大蝴蝶结腰带 × 白足袋朱漆小木屐；
 * - 右手轻舞极其精致的「古风红漆鎏金双鼓招福万宝小槌（带垂金流苏穗！）」，周身飞舞金小判福星与四叶幸运光！
 */

import {
  drawCleanAnimeHair64,
  drawCleanAnimeSkirt64,
  drawCuteRibbonBow64,
  drawKawaiiHead64,
  drawSoftChibiArm64,
  drawStaggeredLegs64,
  SPRITE_PART,
  type HdPixelPainter,
} from '../../../hdPixelEngine';
import type { RigPose, SpriteRigSpec } from '../../../voxelSprites';
import {
  drawBlossom64,
  drawHollowRing64,
  drawRadiantStar64,
  drawSparkStar64,
  drawWrappedHand64,
  HD_NATURE_BASE,
} from '../helpers';

export const HD_NATURE_LEPRECHAUN_SPEC: SpriteRigSpec = {
  ...HD_NATURE_BASE,
  backdropTop: '#160d18',
  backdropBottom: '#331c28',
  backdropGlow: '#ffe066',
  avatarCrop: { x: 13, y: 5, size: 36 },
  portraitCrop: { x: 2, y: 3, w: 60, h: 65 },
  hdDraw: (p: HdPixelPainter, pose: RigPose) => {
    const isAtk = pose.state === 'attack';
    const isMove = pose.state === 'move';
    const isHit = pose.state === 'hit';
    const f = pose.frame;
    const phase = pose.phase * Math.PI * 2;

    const bx = isAtk && (f === 1 || f === 2) ? 27 : isHit ? 27 : Math.round(29 + pose.leanX * 0.8);
    const by = Math.max(-1, Math.round(pose.breathY * 1.0 - pose.stepLift * 0.8));
    const sway = Math.sin(phase) * 1.2 + pose.flutter * 1.4 + (isMove ? -1.8 : 0);
    const headY = 26 + by;

    // [1] 乌黑亮泽姬发式黑长直背影
    p.setPart(SPRITE_PART.BACK_HAIR);
    p.poly(
      [
        [bx - 11, headY - 1],
        [bx + 10, headY - 1],
        [bx + 12 - sway * 0.3, 46 + by],
        [bx + 9 - sway * 0.4, 53 + by],
        [bx - 9 + sway * 0.5, 53 + by],
        [bx - 12 + sway * 0.5, 46 + by],
      ],
      '#110c1c',
    );
    p.poly(
      [
        [bx - 9, headY],
        [bx + 8, headY],
        [bx + 10 - sway * 0.3, 44 + by],
        [bx - 10 + sway * 0.4, 45 + by],
      ],
      '#282042',
    );
    p.hline(bx - 8, headY + 8, 16, '#4c4278');

    // [2] 可爱白足袋 + 朱红小木屐
    drawStaggeredLegs64(p, bx, 55, 66, pose, {
      sockShadow: '#d4dceb',
      sockLight: '#ffffff',
      shoeDark: '#4f0d18',
      shoeMain: '#d4223a',
      shoeHighlight: '#ffe078',
    });

    // [3] 朱红金樱纹小振袖和服下裙 + 鎏金波浪下摆 + 雪白内衬
    drawCleanAnimeSkirt64(p, {
      waistX: bx + 0.5,
      waistY: 42 + by,
      waistW: 11.2,
      hemY: 58 + by,
      hemW: 30,
      tiltRight: 0.8,
      archDepth: 2.5,
      waveLobes: 4,
      waveAmp: 1.7,
      swayX: -pose.leanX * 0.4 + sway * 0.75,
      colors: {
        deep: '#4f0c18',
        shadow: '#94182a',
        main: '#de2b43',
        light: '#ff5c6e',
        highlight: '#ff9ea8',
      },
      trimBand: {
        offsetFromHem: 2.0,
        thickness: 1.4,
        color: '#ffe478',
        shadowColor: '#b8821d',
      },
      petticoat: {
        peekDepth: 1.9,
        shade: '#d4deed',
        main: '#ffffff',
        highlight: '#ffffff',
      },
    });
    // 裙面樱花与金云纹点缀
    p.setPart(SPRITE_PART.SKIRT);
    p.px(bx - 6, 50 + by, '#ffe6ec');
    p.px(bx + 6, 51 + by, '#ffe878');
    p.px(bx + 1, 53 + by, '#ffe6ec');
    p.px(bx - 2, 48 + by, '#ffe878');

    // [4] 朱红振袖和服上身 + 纯白交领 + 翡翠绿鎏金宽腰带 + 左侧四叶幸运御守袋
    p.setPart(SPRITE_PART.BACK_ARM);
    p.poly(
      [
        [bx - 5, 35 + by],
        [bx - 14, 37 + by],
        [bx - 16 + Math.round(sway * 0.3), 48 + by],
        [bx - 7, 46 + by],
      ],
      '#94182a',
    );
    p.poly(
      [
        [bx - 5, 36 + by],
        [bx - 13, 38 + by],
        [bx - 14 + Math.round(sway * 0.3), 46 + by],
        [bx - 7, 45 + by],
      ],
      '#e63249',
    );
    p.line(bx - 15 + Math.round(sway * 0.3), 47 + by, bx - 8, 46 + by, '#ffe478', 1);
    const lHandX = Math.max(9, bx - 13);
    const lHandY = 41 + by;
    drawSoftChibiArm64(p, bx - 7, 37 + by, lHandX + 1, lHandY, '#fff2eb', '#e0b3a4');
    p.setPart(SPRITE_PART.WEAPON);
    p.poly([[lHandX - 2, lHandY + 1], [lHandX + 2, lHandY + 1], [lHandX + 3, lHandY + 7], [lHandX - 3, lHandY + 7]], '#1a8559');
    p.hline(lHandX - 2, lHandY + 2, 5, '#ffe478');
    p.px(lHandX, lHandY + 4, '#ffe885', true);

    p.setPart(SPRITE_PART.TORSO);
    p.poly([[bx - 5.5, 34 + by], [bx + 5.5, 34 + by], [bx + 5.5, 42 + by], [bx - 5.5, 42 + by]], '#94182a');
    p.poly([[bx - 4.5, 35 + by], [bx + 4.5, 35 + by], [bx + 4.5, 41 + by], [bx - 4.5, 41 + by]], '#e63249');
    p.line(bx - 4, 35 + by, bx, 39 + by, '#ffffff', 2);
    p.line(bx + 4, 35 + by, bx, 39 + by, '#eef5ff', 2);
    p.setPart(SPRITE_PART.APRON_WAIST);
    p.rect(bx - 6, 40 + by, 12, 4, '#136b47');
    p.hline(bx - 6, 40 + by, 12, '#ffe478');
    p.hline(bx - 6, 43 + by, 12, '#ffe478');
    p.hline(bx - 5, 41 + by, 10, '#36c982');
    p.rect(bx - 2, 41 + by, 4, 2, '#ffe878');

    // [5] 俏皮软萌座敷童子容颜 + 琥珀金福眸 + 乌黑姬发 + 大红描金蝴蝶结发饰
    drawKawaiiHead64(p, bx, headY, pose, {
      skinLight: '#fff8f5',
      skinMain: '#ffe6de',
      skinShade: '#deb3a6',
      lashColor: '#1a0e24',
      irisDark: '#9e520a',
      irisMid: '#f5a824',
      irisGlow: '#fff499',
      blushColor: '#ff96ad',
    });
    drawCleanAnimeHair64(p, bx, headY, {
      deep: '#110c1c',
      dark: '#221a38',
      mid: '#3c3061',
      light: '#685999',
      spec: '#d6d0ff',
      leftLockLen: 11,
      rightLockLen: 10,
      fluff: 1,
      bobFlare: false,
      sway,
    });
    drawCuteRibbonBow64(p, bx - 1, Math.max(8, headY - 9), {
      leftSpan: 8,
      rightSpan: 8,
      wingHeight: 5,
      tailLen: 6,
      sway: sway * 0.5,
      dark: '#7a0e1f',
      main: '#e6223d',
      light: '#ff7085',
      trim: '#ffe878',
    });
    drawBlossom64(p, bx - 9, headY - 6, '#b81a34', '#ff6e85', '#ffe878');
    drawBlossom64(p, bx + 9, headY - 6, '#b81a34', '#ff6e85', '#ffe878');

    // [6] 右振袖高举精致立体「古风红漆鎏金双鼓万宝小槌（带垂金流苏穗！）」
    p.setPart(SPRITE_PART.FRONT_ARM);
    const handX = isAtk && (f === 1 || f === 2) ? bx + 16 : bx + 13;
    const handY = isAtk && f === 0 ? 31 + by : isAtk && (f === 1 || f === 2) ? 38 + by : 37 + by;
    p.poly([[bx + 5, 35 + by], [handX - 1, handY - 1], [handX - 2, handY + 7], [bx + 7, 45 + by]], '#94182a');
    p.poly([[bx + 5, 36 + by], [handX - 2, handY], [handX - 3, handY + 5], [bx + 7, 44 + by]], '#e63249');
    p.line(handX - 2, handY + 6, bx + 7, 45 + by, '#ffe478', 1);

    // 精雕古风小宝槌（斜角度立体双圆鼓面 + 漆金槌腰 + 垂挂朱红金流苏，告别红砖灯笼！）
    p.setPart(SPRITE_PART.WEAPON);
    const malX = Math.min(52, isAtk && (f === 1 || f === 2) ? handX + 6 : handX + 2);
    const malY = isAtk && f === 0 ? Math.max(16, handY - 11) : isAtk && (f === 1 || f === 2) ? handY - 4 : handY - 8;
    p.line(handX - 1, handY + 4, malX, malY + 1, '#59200d', 3);
    p.line(handX, handY + 3, malX, malY + 1, '#e6a83a', 1);
    // 左鼓面 + 细腰 + 右鼓面（真实立体木槌轮廓！）
    p.ellipse(malX - 3.5, malY - 1, 2.8, 3.8, '#8c141c');
    p.ellipse(malX + 3.5, malY + 1, 2.8, 3.8, '#8c141c');
    p.line(malX - 3, malY - 1, malX + 3, malY + 1, '#d92938', 5);
    p.line(malX - 3, malY - 2, malX + 3, malY, '#ff6e78', 2);
    // 两端高亮鎏金鼓边与中央金铃福徽
    p.ellipse(malX - 4.2, malY - 1, 1.4, 3.1, '#ffe466');
    p.ellipse(malX + 4.2, malY + 1, 1.4, 3.1, '#ffe466');
    p.px(malX - 4, malY - 2, '#ffffff');
    p.px(malX + 4, malY, '#ffffff');
    p.setPart(SPRITE_PART.GLOW_FX);
    p.ellipse(malX, malY, 1.6, 1.6, '#ffe878', true);
    // 槌柄尾垂挂金色福绳流苏
    p.setPart(SPRITE_PART.WEAPON);
    p.line(handX - 2, handY + 4, handX - 3 + Math.round(sway * 0.4), handY + 9, '#ffe066', 1);
    p.px(handX - 3 + Math.round(sway * 0.4), handY + 9, '#e6223d');
    drawWrappedHand64(p, handX, handY, '#deb3a6', '#ffe6de', '#ffffff');

    // [7] 幸运金小判与四叶福星演出（严格收于 x<=59 零裁切！）
    if (isAtk && f === 0) {
      drawHollowRing64(p, malX, malY, 8.0, 8.0, 0.82, '#e6a81c', '#ffe878', '#ffffff');
    } else if (isAtk && (f === 1 || f === 2)) {
      drawHollowRing64(p, Math.min(50, malX + 2), malY, 8.6, 8.6, 0.82, '#24c97a', '#ffe878', '#ffffff');
      drawRadiantStar64(p, Math.min(57, malX + 7), Math.max(8, malY - 5), 3, '#ffe866', '#ffffff');
      // 飞洒金色小判椭圆福币
      p.setPart(SPRITE_PART.GLOW_FX);
      p.ellipse(Math.min(58, malX + 8), malY + 6, 2.2, 1.3, '#ffe052', true);
      p.px(Math.min(58, malX + 8), malY + 6, '#ffffff', true);
      drawSparkStar64(p, Math.max(6, bx - 15), 25 + by, 2, '#ffe878');
    } else {
      drawSparkStar64(p, Math.min(58, malX + 6), Math.max(8, malY - 5), 2, '#ffe878');
      drawSparkStar64(p, Math.max(6, bx - 16), 30 + by, 1, '#6ef5a8');
    }
  },
};
