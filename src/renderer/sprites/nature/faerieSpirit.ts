/**
 * 9. 道法灵仙（翠岚灵境 T4-B · 1×2 飞行 · 天生折光魔镜 + 妖精龙 5 术技能组）
 * v2 对标红祭司/幻月妖仙女颜值天花板彻底推倒重铸：
 * - 彻底清除 v1 胸口紫斑与单调雪糕筒裙！
 * - 如瀑月白渐层苍青极长仙发 + 清雅鎏金半月翡翠珠冠 + 璀璨琉璃紫金仙眸；
 * - 纯净雪白宽大金边仙家大振袖 × 深紫绀星穹渐层青碧仙裙 × 纯白描金太极前垂绶带；
 * - 背后真·镂空鎏金仙气星环 + 幻彩紫青飞天仙带；左手悬浮七彩棱镜晶，右手执握修长「鎏金六棱八卦魔镜仙杖」！
 */

import {
  drawCleanAnimeHair64,
  drawCleanAnimeSkirt64,
  drawKawaiiHead64,
  drawSoftChibiArm64,
  SPRITE_PART,
  type HdPixelPainter,
} from '../../hdPixelEngine';
import type { RigPose, SpriteRigSpec } from '../../voxelSprites';
import {
  drawHollowRing64,
  drawRadiantStar64,
  drawSparkStar64,
  drawWrappedHand64,
  HD_NATURE_BASE,
} from './helpers';

export const HD_NATURE_FAERIE_SPIRIT_SPEC: SpriteRigSpec = {
  ...HD_NATURE_BASE,
  backdropTop: '#0d1429',
  backdropBottom: '#1d3b4a',
  backdropGlow: '#7cf5e8',
  avatarCrop: { x: 13, y: 4, size: 37 },
  portraitCrop: { x: 2, y: 2, w: 60, h: 66 },
  hdDraw: (p: HdPixelPainter, pose: RigPose) => {
    const isAtk = pose.state === 'attack';
    const isMove = pose.state === 'move';
    const isHit = pose.state === 'hit';
    const f = pose.frame;
    const phase = pose.phase * Math.PI * 2;

    const hoverY = Math.round(Math.sin(phase) * 1.8) + (isMove ? -2 : 0) + (isHit ? 2 : 0);
    const bx = isAtk && (f === 1 || f === 2) ? 26 : isHit ? 27 : Math.round(28 + pose.leanX * 0.8);
    const by = hoverY - 2;
    const sway = Math.sin(phase) * 1.5 + pose.flutter * 1.5 + (isMove ? -1.8 : 0);
    const headY = 23 + by;

    // [1] 后景：清澈高贵的「真·镂空鎏金仙气星环」+ 大幅外展「幻彩紫青飞天仙带」（留足空气负空间！）
    drawHollowRing64(p, bx, headY + 3, 15.5, 14.5, 0.87, '#2d9eb8', '#9cf5ff', '#ffe885', SPRITE_PART.BACK_ACC, true);
    p.setPart(SPRITE_PART.BACK_ACC);
    // 左肩后大弧外展幻紫青仙带
    p.bezierRibbon(
      [bx - 10, 31 + by],
      [Math.max(4, bx - 24 + sway * 0.5), 35 + by],
      [Math.max(5, bx - 21 + sway), 57 + by],
      2.8,
      0.9,
      '#5932a8',
    );
    p.bezierRibbon(
      [bx - 10, 31 + by],
      [Math.max(5, bx - 23 + sway * 0.5), 35 + by],
      [Math.max(6, bx - 20 + sway), 56 + by],
      1.3,
      0.5,
      '#8cf5f0',
      true,
    );
    // 右侧微扬金青仙带
    p.bezierRibbon(
      [bx + 9, 32 + by],
      [Math.min(58, bx + 20 - sway * 0.4), 40 + by],
      [Math.min(56, bx + 16 - sway * 0.5), 57 + by],
      2.3,
      0.9,
      '#247a8c',
    );
    p.bezierRibbon(
      [bx + 9, 32 + by],
      [Math.min(57, bx + 19 - sway * 0.4), 40 + by],
      [Math.min(55, bx + 15 - sway * 0.5), 56 + by],
      1.0,
      0.4,
      '#ffe885',
      true,
    );

    // [2] 如瀑垂落的「月白渐层青碧极长仙发背影」
    p.setPart(SPRITE_PART.BACK_HAIR);
    p.poly(
      [
        [bx - 10, headY],
        [bx + 9, headY],
        [bx + 12 - sway * 0.3, 47 + by],
        [bx + 9 - sway * 0.4, 57 + by],
        [bx - 9 + sway * 0.5, 58 + by],
        [bx - 12 + sway * 0.5, 47 + by],
      ],
      '#1e6678',
    );
    p.poly(
      [
        [bx - 8, headY + 1],
        [bx + 7, headY + 1],
        [bx + 9 - sway * 0.3, 44 + by],
        [bx - 10 + sway * 0.4, 46 + by],
      ],
      '#9ee8f5',
    );
    p.bezierRibbon([bx - 9, 44 + by], [bx - 10 + sway * 0.4, 51 + by], [bx - 9 + sway * 0.5, 57 + by], 2.0, 0.8, '#5ce6cf');

    // [3] 凌空飘垂的仙靴微露（御风飞行姿态）
    p.setPart(SPRITE_PART.LEGS);
    p.ellipse(bx - 3, 63 + by, 2.4, 1.8, '#382278');
    p.ellipse(bx + 4, 64 + by, 2.4, 1.8, '#382278');
    p.px(bx - 3, 62 + by, '#ffe878');
    p.px(bx + 4, 63 + by, '#ffe878');

    // [4] 深紫绀星穹渐层青碧层叠仙裙 + 雪白蕾丝衬裙 + 纯白描金太极道家前垂绶带（彻底告别单调蓝裙！）
    drawCleanAnimeSkirt64(p, {
      waistX: bx + 0.5,
      waistY: 40 + by,
      waistW: 11.2,
      hemY: 60 + by,
      hemW: 32,
      tiltRight: 0.9,
      archDepth: 2.8,
      waveLobes: 4,
      waveAmp: 2.0,
      swayX: -pose.leanX * 0.4 + sway * 0.85,
      colors: {
        deep: '#1a1142',
        shadow: '#2f2278',
        main: '#4742ad',
        light: '#59a6d9',
        highlight: '#9cf5f0',
      },
      trimBand: {
        offsetFromHem: 2.2,
        thickness: 1.4,
        color: '#ffe478',
        shadowColor: '#ad7a1f',
      },
      petticoat: {
        peekDepth: 2.1,
        shade: '#d4e2f2',
        main: '#ffffff',
        highlight: '#ffffff',
      },
    });
    // 正中纤雅纯白描金太极道袍前垂绶带
    p.setPart(SPRITE_PART.APRON_WAIST);
    const sashSw = Math.round(sway * 0.35);
    p.poly(
      [
        [bx - 3, 40 + by],
        [bx + 4, 40 + by],
        [bx + 5 + sashSw, 59 + by],
        [bx + 1 + sashSw, 62 + by],
        [bx - 4 + sashSw, 59 + by],
      ],
      '#d4e2f2',
    );
    p.poly(
      [
        [bx - 2, 41 + by],
        [bx + 3, 41 + by],
        [bx + 4 + sashSw, 58 + by],
        [bx + 1 + sashSw, 60 + by],
        [bx - 3 + sashSw, 58 + by],
      ],
      '#ffffff',
    );
    p.line(bx - 3, 41 + by, bx - 4 + sashSw, 59 + by, '#f0be4d', 1);
    p.line(bx + 4, 41 + by, bx + 5 + sashSw, 59 + by, '#ffe878', 1);
    // 精致小巧金色八卦太极徽（清晰雅致！）
    p.vline(bx + 1 + Math.round(sashSw * 0.4), 43 + by, 14, '#54c8d9');
    p.px(bx + 1 + Math.round(sashSw * 0.4), 49 + by, '#ffe878', true);

    // [5] 纯净雪白金边仙家大振袖 + 左手托悬浮「七彩折光棱镜水晶体」
    p.setPart(SPRITE_PART.BACK_ARM);
    p.poly(
      [
        [bx - 5, 33 + by],
        [bx - 15, 36 + by],
        [bx - 17 + Math.round(sway * 0.4), 47 + by],
        [bx - 7, 45 + by],
      ],
      '#cfdcf0',
    );
    p.poly(
      [
        [bx - 5, 34 + by],
        [bx - 14, 36 + by],
        [bx - 15 + Math.round(sway * 0.4), 45 + by],
        [bx - 7, 44 + by],
      ],
      '#ffffff',
    );
    p.line(bx - 15, 36 + by, bx - 17 + Math.round(sway * 0.4), 47 + by, '#4d42b8', 1);
    p.line(bx - 16 + Math.round(sway * 0.4), 46 + by, bx - 8, 45 + by, '#ffe078', 1);
    const lHandX = Math.max(9, bx - 14);
    const lHandY = isAtk ? 34 + by : 37 + by;
    drawSoftChibiArm64(p, bx - 7, 35 + by, lHandX + 1, lHandY, '#fff5f0', '#deb3a6');
    // 掌心上方悬浮折光六棱水晶（紫/青/金折光闪耀，呼应天生魔镜！）
    p.setPart(SPRITE_PART.GLOW_FX);
    const crY = lHandY - 5 + Math.round(Math.sin(phase * 1.5) * 1.2);
    p.poly([[lHandX, crY - 4], [lHandX + 3, crY], [lHandX, crY + 4], [lHandX - 3, crY]], '#7cf5ff', true);
    p.poly([[lHandX, crY - 3], [lHandX + 2, crY], [lHandX, crY + 2]], '#ff9cf2', true);
    p.px(lHandX, crY - 1, '#ffffff', true);

    // 纯净雪白仙家交领短衣 + 紫绀鎏金束腰织带（100% 干净零紫斑！）
    p.setPart(SPRITE_PART.TORSO);
    p.poly([[bx - 5.5, 33 + by], [bx + 5.5, 33 + by], [bx + 5.5, 41 + by], [bx - 5.5, 41 + by]], '#d2dff0');
    p.poly([[bx - 4.5, 34 + by], [bx + 4.5, 34 + by], [bx + 4.5, 40 + by], [bx - 4.5, 40 + by]], '#ffffff');
    p.line(bx - 4, 34 + by, bx, 38 + by, '#3b3299', 1);
    p.line(bx + 4, 34 + by, bx, 38 + by, '#5ce0d4', 1);
    p.setPart(SPRITE_PART.APRON_WAIST);
    p.rect(bx - 6, 39 + by, 12, 3, '#2d2275');
    p.hline(bx - 6, 39 + by, 12, '#ffe078');
    p.rect(bx - 2, 39 + by, 5, 3, '#ffe885');
    p.px(bx, 40 + by, '#7cf5ff', true);

    // [6] 超凡脱俗道法仙姬容颜 + 紫蓝琉璃星眸 + 月白渐层青碧仙发 + 鎏金半月翡翠珠冠！
    drawKawaiiHead64(p, bx, headY, pose, {
      skinLight: '#fffaf8',
      skinMain: '#ffeae3',
      skinShade: '#deb5aa',
      lashColor: '#1f1640',
      irisDark: '#3b248f',
      irisMid: '#8a66ff',
      irisGlow: '#c9f5ff',
      blushColor: '#ffa6c4',
    });
    drawCleanAnimeHair64(p, bx, headY, {
      deep: '#1e6678',
      dark: '#3899ad',
      mid: '#8ce3eb',
      light: '#d6fcff',
      spec: '#ffffff',
      leftLockLen: 12,
      rightLockLen: 11,
      fluff: 1,
      bobFlare: true,
      sway,
    });
    // 清雅尊贵的「鎏金新月翡翠珠冠」（纤细通透零噪点！）
    p.setPart(SPRITE_PART.HEADWEAR);
    p.hline(bx - 7, headY - 8, 14, '#e6b23c');
    p.line(bx - 5, headY - 9, bx - 2, headY - 12, '#ffe878', 1);
    p.line(bx + 5, headY - 9, bx + 2, headY - 12, '#ffe878', 1);
    p.setPart(SPRITE_PART.GLOW_FX);
    p.poly([[bx, Math.max(4, headY - 13)], [bx + 2, headY - 10], [bx, headY - 8], [bx - 2, headY - 10]], '#6ef5d8', true);
    p.px(bx, headY - 10, '#ffffff', true);

    // [7] 右侧纯白大广袖 + 执握「鎏金六棱八卦折光魔镜仙杖」！
    p.setPart(SPRITE_PART.FRONT_ARM);
    const staffX = isAtk && (f === 1 || f === 2) ? bx + 18 : isAtk && f === 0 ? bx + 16 : bx + 15;
    const staffHandY = isAtk && f === 0 ? 35 + by : 39 + by;
    p.poly(
      [
        [bx + 5, 33 + by],
        [staffX - 1, staffHandY - 1],
        [staffX - 2, staffHandY + 7],
        [bx + 8, 46 + by],
        [bx + 5, 42 + by],
      ],
      '#cfdcf0',
    );
    p.poly(
      [
        [bx + 5, 34 + by],
        [staffX - 2, staffHandY],
        [staffX - 3, staffHandY + 5],
        [bx + 8, 44 + by],
      ],
      '#ffffff',
    );
    p.line(staffX - 1, staffHandY - 1, staffX - 2, staffHandY + 7, '#4d42b8', 1);
    p.line(staffX - 2, staffHandY + 6, bx + 8, 45 + by, '#ffe078', 1);

    // 纤雅尊贵的「玉青盘金仙杖 + 顶部真·镂空鎏金折光水晶魔镜」！
    p.setPart(SPRITE_PART.WEAPON);
    const ringCY = isAtk ? 17 + by : 20 + by;
    p.line(staffX, 64, staffX, ringCY + 7, '#1d5263', 3);
    p.line(staffX, 63, staffX, ringCY + 7, '#ffe078', 1);
    p.px(staffX, 64, '#ffe885');
    // 杖颈飘逸青紫丝带
    p.bezierRibbon([staffX, ringCY + 8], [staffX - 3, ringCY + 13], [staffX - 5 + sway * 0.4, ringCY + 17], 2.0, 0.7, '#6652d9');
    p.bezierRibbon([staffX, ringCY + 8], [staffX - 2, ringCY + 12], [staffX - 4 + sway * 0.3, ringCY + 16], 1.0, 0.5, '#9cf5ff');
    // 真·镂空鎏金八卦镜框 + 内部幻彩折光魔镜面！
    drawHollowRing64(p, staffX, ringCY, 6.4, 6.4, 0.72, '#b87618', '#ffe466', '#ffffff', SPRITE_PART.WEAPON, true);
    p.setPart(SPRITE_PART.GLOW_FX);
    p.ellipse(staffX, ringCY, 3.6, 3.6, '#42b8e8', true);
    p.poly([[staffX - 2, ringCY - 1], [staffX + 2, ringCY - 2], [staffX + 1, ringCY + 2]], '#ff99f0', true);
    p.px(staffX - 1, ringCY - 1, '#ffffff', true);
    drawWrappedHand64(p, staffX, staffHandY, '#deb3a6', '#ffeae3', '#ffffff');

    // [8] 施法演出：魔镜绽放「折光奥术星环」与七彩雷火折射射线（严格 x<=58 零裁切！）
    if (isAtk && f === 0) {
      drawHollowRing64(p, staffX, ringCY, 9.2, 9.2, 0.84, '#6652ff', '#7cf5ff', '#ffffff');
      drawSparkStar64(p, Math.min(56, staffX + 7), Math.max(5, ringCY - 7), 2, '#ffe878');
    } else if (isAtk && (f === 1 || f === 2)) {
      drawHollowRing64(p, staffX, ringCY, 9.6, 9.6, 0.85, '#ff66d9', '#7cf5ff', '#ffffff');
      p.setPart(SPRITE_PART.GLOW_FX);
      const beamEnd = Math.min(57, staffX + 13);
      p.line(staffX + 4, ringCY, beamEnd, ringCY + 2, '#7cf5ff', 3, true);
      p.line(staffX + 5, ringCY, beamEnd, ringCY + 2, '#ffffff', 1, true);
      p.line(staffX + 4, ringCY - 2, beamEnd - 1, ringCY - 6, '#ff8ce6', 1, true);
      p.line(staffX + 4, ringCY + 2, beamEnd - 1, ringCY + 8, '#ffe066', 1, true);
      drawRadiantStar64(p, beamEnd - 1, ringCY + 2, 2, '#ffe878', '#ffffff');
    }
  },
};
