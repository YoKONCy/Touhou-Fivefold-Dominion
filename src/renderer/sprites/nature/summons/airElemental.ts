/**
 * 召唤元素 1. 青岚风灵（自然 3 阶 · 1×1 飞行 · 元素体质 + 虚无体质）
 * v6 彻底重铸：
 * - 温润微光瓷肌与苍碧星瞳，配以晴青渐层多缕飘逸流风长发 + 精巧流金羽蝶发饰；
 * - 天女风羽衣飘带（hagoromo）与雪白交领轻纱上衣 + 宽飘半透振袖；
 * - 使用 drawCleanAnimeSkirt64 刻画轻盈多层波浪青白百褶风裙，裙摆下方顺滑融出 S 形灵动旋风尾与微光风羽；
 * - 前手扬袖凝聚苍青雪白新月飓风刃弧（彻底告别僵硬圆锥与横橡皮筋）。
 */

import {
  drawCleanAnimeHair64,
  drawCleanAnimeSkirt64,
  drawCuteRibbonBow64,
  drawKawaiiHead64,
  drawSlashArc64,
  SPRITE_PART,
  type HdPixelPainter,
} from '../../../hdPixelEngine';
import type { RigPose, SpriteRigSpec } from '../../../voxelSprites';
import {
  drawHollowRing64,
  drawSparkStar64,
  drawWindRibbon64,
  drawWrappedHand64,
  HD_NATURE_BASE,
} from '../helpers';

export const HD_NATURE_AIR_ELEM_SPEC: SpriteRigSpec = {
  ...HD_NATURE_BASE,
  backdropTop: '#071c26',
  backdropBottom: '#134252',
  backdropGlow: '#82f5ff',
  avatarCrop: { x: 13, y: 4, size: 37 },
  portraitCrop: { x: 2, y: 2, w: 60, h: 66 },
  hdDraw: (p: HdPixelPainter, pose: RigPose) => {
    const isAtk = pose.state === 'attack';
    const isMove = pose.state === 'move';
    const isHit = pose.state === 'hit';
    const f = pose.frame;
    const phase = pose.phase * Math.PI * 2;
    const gust = Math.sin(phase);

    const bx = isAtk && (f === 1 || f === 2) ? 27 : isHit ? 26 : Math.round(29 + pose.leanX * 0.75);
    const by = Math.max(-1, Math.round(gust * 1.5) + (isMove ? -2 : 0));
    const sway = gust * 1.9 + pose.flutter * 2.1 + (isMove ? -2.4 : 0);
    const headY = 22 + by;

    // [1] 后景：如青岚云流般向左后方扬起的「晴空翠青渐变飘逸长发尾」+ 天女金边流风羽衣仙带（hagoromo）
    p.setPart(SPRITE_PART.BACK_HAIR);
    p.bezierRibbon(
      [bx - 5, headY - 2],
      [Math.max(5, bx - 17 + sway * 0.4), headY + 4],
      [Math.max(4, bx - 21 + sway), headY + 15],
      6.4,
      1.3,
      '#105570',
    );
    p.bezierRibbon(
      [bx - 5, headY - 1],
      [Math.max(6, bx - 16 + sway * 0.4), headY + 4],
      [Math.max(5, bx - 19 + sway), headY + 14],
      4.0,
      1.0,
      '#47c8de',
    );
    p.bezierRibbon(
      [bx - 5, headY],
      [Math.max(7, bx - 14 + sway * 0.3), headY + 4],
      [Math.max(6, bx - 17 + sway * 0.9), headY + 12],
      1.6,
      0.5,
      '#dcfaff',
      true,
    );
    p.bezierRibbon(
      [bx + 6, headY + 1],
      [Math.min(48, bx + 13), headY + 9],
      [Math.min(46, bx + 11 - sway * 0.3), headY + 19],
      3.4,
      0.9,
      '#289bb8',
    );

    // 背后环绕双肩大弧起舞的鎏金天女风带
    p.setPart(SPRITE_PART.BACK_ACC);
    p.bezierRibbon(
      [bx - 8, 29 + by],
      [Math.max(4, bx - 23 + sway * 0.6), 24 + by],
      [Math.max(6, bx - 18 + sway), 46 + by],
      2.6,
      0.9,
      '#1c8da6',
    );
    p.bezierRibbon(
      [bx - 8, 29 + by],
      [Math.max(5, bx - 22 + sway * 0.6), 24 + by],
      [Math.max(7, bx - 17 + sway), 45 + by],
      1.1,
      0.5,
      '#ffe88c',
      true,
    );
    p.bezierRibbon(
      [bx + 8, 30 + by],
      [Math.min(58, bx + 20 - sway * 0.4), 25 + by],
      [Math.min(55, bx + 16 - sway * 0.5), 44 + by],
      2.2,
      0.8,
      '#2eaec7',
    );
    p.bezierRibbon(
      [bx + 8, 30 + by],
      [Math.min(57, bx + 19 - sway * 0.4), 25 + by],
      [Math.min(54, bx + 15 - sway * 0.5), 43 + by],
      0.9,
      0.4,
      '#e6ffff',
      true,
    );

    // [2] 下半身：S 形舒展收尖的半透明疾风旋涡幻光尾（融合虚无体质灵动感，严控 y<=66）
    p.setPart(SPRITE_PART.LEGS);
    const tailTipX = Math.max(9, bx - 11 + Math.round(gust * 2.6 + sway * 0.6));
    p.bezierRibbon([bx, 47 + by], [bx + 4 - Math.round(gust * 2), 57 + by], [tailTipX, 65], 9.2, 1.5, '#13607a');
    p.bezierRibbon([bx + 0.5, 47 + by], [bx + 3 - Math.round(gust * 2), 56 + by], [tailTipX + 1, 64], 5.6, 1.0, '#4ed9eb');
    p.bezierRibbon([bx + 1, 48 + by], [bx + 2 - Math.round(gust * 1.8), 55 + by], [tailTipX + 2, 62], 2.4, 0.6, '#d9ffff', true);
    // 斜向轻绕旋涡尾的灵动细风丝（自然斜升弧，不做生硬横杠）
    drawWindRibbon64(
      p,
      [Math.max(6, bx - 14), 56 + by],
      [bx + 1, 61 + by],
      [Math.min(52, bx + 12), 50 + by],
      '#28b3cc',
      '#e6ffff',
      '#ffffff',
      1.6,
      0.5,
      true,
    );

    // [3] 轻盈多层波浪青白百褶风裙（先立住少女腰臀比例再过渡进旋风尾！）
    drawCleanAnimeSkirt64(p, {
      waistX: bx + 0.5,
      waistY: 39 + by,
      waistW: 10.6,
      hemY: 51 + by,
      hemW: 25,
      tiltRight: 0.7,
      archDepth: 2.4,
      waveLobes: 4,
      waveAmp: 1.8,
      swayX: sway * 0.9,
      colors: {
        deep: '#145873',
        shadow: '#278fa8',
        main: '#66def0',
        light: '#b8f7ff',
        highlight: '#f2ffff',
      },
      trimBand: {
        offsetFromHem: 1.8,
        thickness: 1.2,
        color: '#ffe078',
        shadowColor: '#ad7a1f',
      },
      petticoat: {
        peekDepth: 1.8,
        shade: '#cdecf2',
        main: '#ffffff',
        highlight: '#ffffff',
      },
    });

    // [4] 上半身：雪白交领和风轻纱上衣 + 翡翠风核勾玉 + 精致腰带蝴蝶结
    p.setPart(SPRITE_PART.TORSO);
    p.poly([[bx - 6, 31 + by], [bx + 6, 31 + by], [bx + 5.5, 40 + by], [bx - 5.5, 40 + by]], '#1b7a94');
    p.poly([[bx - 5, 31 + by], [bx + 5, 31 + by], [bx + 4.5, 39 + by], [bx - 4.5, 39 + by]], '#8cf2fc');
    p.poly([[bx - 3.5, 32 + by], [bx + 3.5, 32 + by], [bx + 3, 38 + by], [bx - 3, 38 + by]], '#ffffff');
    // 清新青绿交领V线
    p.line(bx - 3, 31 + by, bx + 1, 35 + by, '#1d8ba8', 1);
    p.line(bx + 3, 31 + by, bx, 35 + by, '#45c7d9', 1);

    p.setPart(SPRITE_PART.APRON_WAIST);
    p.hline(bx - 6, 39 + by, 12, '#13607a');
    p.hline(bx - 5, 39 + by, 10, '#ffe078');
    drawCuteRibbonBow64(p, bx + 0.5, 40 + by, {
      leftSpan: 4.0,
      rightSpan: 3.6,
      wingHeight: 3.0,
      tailLen: 5.5,
      sway,
      dark: '#14697d',
      main: '#3de0cb',
      light: '#b8fff2',
      part: SPRITE_PART.APRON_WAIST,
    });
    p.setPart(SPRITE_PART.GLOW_FX);
    p.px(bx + 0.5, 39 + by, '#ffffff', true);

    // [5] 左后柔美青白渐层广袖（告别水平僵硬细竹竿）
    p.setPart(SPRITE_PART.BACK_ARM);
    const lHandX = Math.max(8, bx - 12);
    const lHandY = isAtk ? 34 + by : 39 + by + Math.round(gust * 1.1);
    p.poly(
      [
        [bx - 5, 32 + by],
        [lHandX, lHandY],
        [lHandX - 1, lHandY + 5],
        [bx - 7, lHandY + 7],
        [bx - 5, 38 + by],
      ],
      '#248ca8',
    );
    p.poly(
      [
        [bx - 5, 32 + by],
        [lHandX + 1, lHandY],
        [lHandX, lHandY + 4],
        [bx - 7, lHandY + 5],
      ],
      '#b8f8ff',
    );
    drawWrappedHand64(p, lHandX, lHandY + 1, '#e8bac2', '#fff0f2', '#ffffff', SPRITE_PART.BACK_ARM);

    // [6] 温润清透御风精灵颜 + 苍碧风瞳 + 晴空青丝秀发 + 灵巧青金蝴蝶风冠
    drawKawaiiHead64(p, bx, headY, pose, {
      skinLight: '#fffafc',
      skinMain: '#ffeae6',
      skinShade: '#dfbac0',
      lashColor: '#0e3f52',
      irisDark: '#0b6661',
      irisMid: '#24dbbe',
      irisGlow: '#d9ffff',
      blushColor: '#ffadba',
    });
    drawCleanAnimeHair64(p, bx, headY, {
      deep: '#105570',
      dark: '#1f88a8',
      mid: '#56d6eb',
      light: '#b8f8ff',
      spec: '#ffffff',
      leftLockLen: 11,
      rightLockLen: 10,
      fluff: 1,
      bobFlare: true,
      sway,
    });
    // 左侧轻斜佩戴「鎏金青羽蝶结风饰」（彻底替代尴尬对称双白牛角）
    p.setPart(SPRITE_PART.HEADWEAR);
    p.hline(bx - 6, headY - 8, 12, '#e8b948');
    drawCuteRibbonBow64(p, bx - 5, headY - 8, {
      leftSpan: 4.5,
      rightSpan: 3.2,
      wingHeight: 3.2,
      tailLen: 4.8,
      sway: sway * 0.6,
      dark: '#14697d',
      main: '#47e3cf',
      light: '#dcfff9',
      part: SPRITE_PART.HEADWEAR,
    });
    p.setPart(SPRITE_PART.GLOW_FX);
    p.px(bx, headY - 8, '#ffe878', true);

    // [7] 右前优雅弧袖轻抬 + 旋风风刃灵纹（攻击横斩双色真空风弧！）
    p.setPart(SPRITE_PART.FRONT_ARM);
    const rHandX = isAtk && (f === 1 || f === 2) ? bx + 15 : bx + 12;
    const rHandY = isAtk && f === 0 ? 31 + by : isAtk && (f === 1 || f === 2) ? 34 + by : 37 + by;
    p.poly(
      [
        [bx + 5, 32 + by],
        [rHandX, rHandY - 1],
        [rHandX - 1, rHandY + 4],
        [bx + 7, rHandY + 6],
        [bx + 5, 38 + by],
      ],
      '#2a99b5',
    );
    p.poly(
      [
        [bx + 5, 32 + by],
        [rHandX, rHandY - 1],
        [rHandX - 2, rHandY + 3],
        [bx + 7, rHandY + 4],
      ],
      '#d9fbff',
    );
    drawWrappedHand64(p, rHandX, rHandY, '#e8bac2', '#fff0f2', '#ffffff', SPRITE_PART.FRONT_ARM);

    p.setPart(SPRITE_PART.WEAPON);
    if (isAtk && f === 0) {
      drawHollowRing64(p, Math.min(52, rHandX + 5), rHandY - 2, 5.8, 5.8, 0.78, '#1cb8c9', '#c9ffff', '#ffffff');
    } else if (isAtk && (f === 1 || f === 2)) {
      drawSlashArc64(p, Math.min(46, rHandX + 1), rHandY, 11, 14, -1.2, 1.05, '#149ec2', '#9cf7ff', '#ffffff');
      drawSlashArc64(p, Math.min(49, rHandX + 4), rHandY, 8, 11, -1.0, 0.9, '#30e8b8', '#e6ffff', '#ffffff');
      drawSparkStar64(p, 57, rHandY - 9, 2, '#ffffff');
      drawSparkStar64(p, 56, rHandY + 9, 2, '#7ef5d8');
    } else {
      // 待机掌侧轻舞半月流风微弧与细碎风星
      drawSlashArc64(p, Math.min(50, rHandX + 4), rHandY - 1, 5.5, 7.5, -1.15, 1.05, '#26b8cf', '#c9ffff', '#ffffff');
      drawSparkStar64(p, Math.min(56, rHandX + 8), rHandY - 10, 2, '#b8ffff');
      drawSparkStar64(p, Math.max(5, bx - 17), 22 + by - Math.round(gust), 1, '#9cf7ff');
    }
  },
};
