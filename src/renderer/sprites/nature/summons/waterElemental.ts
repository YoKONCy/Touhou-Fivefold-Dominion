/**
 * 召唤元素 3. 沧澜水灵（自然 3 阶 · 1×2 · 近战施法 · 寒冰抗性 + 冰瀑/迟缓/虚弱/泥沼）
 * v6 彻底重铸（消灭僵硬蓝灯罩裙 + C 形怪把手 + 塑料三角头冠 + 远程激光束）：
 * - 对标道法灵仙/怨灵的温润肌理与深海琉璃配色（深靛海蓝×碧水青×雪白泡沫高光，层次清晰）；
 * - 浓密流动不对称「深海钴蓝波浪长发 + 精雕银金水滴珠冠」；
 * - 飘逸雪白交领和风内衬 + 海蓝流水振袖 + 金青腰结垂带 + 多瓣叠褶动态水灵仙裙；
 * - 右手托举浮空「寒冰水镜权杖 / 沧澜宝珠」，贴合新近战施法设定，挥击迸发寒冰新月斩浪弧（全帧 0 裁切）。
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
  drawRadiantStar64,
  drawSparkStar64,
  drawWindRibbon64,
  drawWrappedHand64,
  HD_NATURE_BASE,
} from '../helpers';

export const HD_NATURE_WATER_ELEM_SPEC: SpriteRigSpec = {
  ...HD_NATURE_BASE,
  backdropTop: '#06152b',
  backdropBottom: '#0f3661',
  backdropGlow: '#78e3ff',
  avatarCrop: { x: 13, y: 4, size: 37 },
  portraitCrop: { x: 2, y: 2, w: 60, h: 66 },
  hdDraw: (p: HdPixelPainter, pose: RigPose) => {
    const isAtk = pose.state === 'attack';
    const isMove = pose.state === 'move';
    const isHit = pose.state === 'hit';
    const f = pose.frame;
    const phase = pose.phase * Math.PI * 2;
    const wave = Math.sin(phase);

    const bx = isAtk && (f === 1 || f === 2) ? 26 : isHit ? 26 : Math.round(28 + pose.leanX * 0.75);
    const by = Math.max(-1, Math.round(wave * 1.4) + (isMove ? -1 : 0));
    const sway = wave * 1.6 + pose.flutter * 1.8 + (isMove ? -2.0 : 0);
    const headY = 22 + by;

    // [1] 后景：优雅透明感「真·镂空鎏金碧水光轮」+ 飘荡流水水幕披纱（留足空气负空间！）
    drawHollowRing64(p, bx, headY + 3, 14.5, 13.8, 0.87, '#1b6dc2', '#7de0ff', '#e6ffff', SPRITE_PART.BACK_ACC, true);
    p.setPart(SPRITE_PART.BACK_ACC);
    p.bezierRibbon(
      [bx - 9, 31 + by],
      [Math.max(4, bx - 22 + sway * 0.5), 35 + by],
      [Math.max(5, bx - 19 + sway), 56 + by],
      2.6,
      0.9,
      '#104994',
    );
    p.bezierRibbon(
      [bx - 9, 31 + by],
      [Math.max(5, bx - 21 + sway * 0.5), 35 + by],
      [Math.max(6, bx - 18 + sway), 55 + by],
      1.2,
      0.5,
      '#8ae8ff',
      true,
    );

    // [2] 如瀑布倾泻的「深海钴蓝×冰青渐变波浪长发背影」（不对称灵动收尖，绝不垂成直棍！）
    p.setPart(SPRITE_PART.BACK_HAIR);
    p.poly(
      [
        [bx - 10, headY],
        [bx + 9, headY],
        [bx + 11 - sway * 0.3, 45 + by],
        [bx + 8 - sway * 0.4, 54 + by],
        [bx - 9 + sway * 0.6, 56 + by],
        [bx - 13 + sway * 0.6, 44 + by],
      ],
      '#092a66',
    );
    p.poly(
      [
        [bx - 8, headY + 1],
        [bx + 7, headY + 1],
        [bx + 9 - sway * 0.3, 43 + by],
        [bx - 10 + sway * 0.4, 44 + by],
      ],
      '#2479cf',
    );
    p.bezierRibbon([bx - 10, 42 + by], [bx - 12 + sway * 0.5, 49 + by], [bx - 10 + sway * 0.6, 56 + by], 2.2, 0.8, '#5cc8ff');

    // [3] 足下轻盈盘旋的深蓝晶泉涌水涡（替代蠢笨 C 形把手与方砖底！）
    p.setPart(SPRITE_PART.LEGS);
    p.ellipse(bx, 63, 14.5, 3.2, '#08275c');
    p.ellipse(bx + 0.5, 62, 10.5, 2.2, '#1f84db');
    drawWindRibbon64(
      p,
      [Math.max(8, bx - 13), 61],
      [bx, 65],
      [Math.min(48, bx + 13), 60],
      '#2aa6ed',
      '#ccf8ff',
      '#ffffff',
      1.4,
      0.5,
      true,
    );

    // [4] 多层渐层波浪和风水灵仙裙 + 雪白泡沫衬裙 + 前垂金色潮纹绶带（比例修长立体！）
    drawCleanAnimeSkirt64(p, {
      waistX: bx + 0.5,
      waistY: 40 + by,
      waistW: 10.8,
      hemY: 59 + by,
      hemW: 30,
      tiltRight: 0.8,
      archDepth: 2.6,
      waveLobes: 4,
      waveAmp: 1.9,
      swayX: -pose.leanX * 0.4 + sway * 0.85,
      colors: {
        deep: '#0a2f6e',
        shadow: '#1458a8',
        main: '#2ca2eb',
        light: '#7de0ff',
        highlight: '#dcfaff',
      },
      trimBand: {
        offsetFromHem: 2.1,
        thickness: 1.3,
        color: '#ffe278',
        shadowColor: '#ad7a1f',
      },
      petticoat: {
        peekDepth: 2.0,
        shade: '#cde6fa',
        main: '#ffffff',
        highlight: '#ffffff',
      },
    });
    // 正中纯白镶金沧澜前垂绶带
    p.setPart(SPRITE_PART.APRON_WAIST);
    const sashSw = Math.round(sway * 0.35);
    p.poly(
      [
        [bx - 3, 40 + by],
        [bx + 3, 40 + by],
        [bx + 4 + sashSw, 57 + by],
        [bx + sashSw, 60 + by],
        [bx - 3 + sashSw, 57 + by],
      ],
      '#c7dff5',
    );
    p.poly(
      [
        [bx - 2, 41 + by],
        [bx + 2, 41 + by],
        [bx + 3 + sashSw, 56 + by],
        [bx + sashSw, 58 + by],
        [bx - 2 + sashSw, 56 + by],
      ],
      '#ffffff',
    );
    p.line(bx - 3, 41 + by, bx - 3 + sashSw, 57 + by, '#1d82d6', 1);
    p.line(bx + 3, 41 + by, bx + 4 + sashSw, 57 + by, '#ffe278', 1);

    // [5] 上半身：雪白交领配深海蓝金边小袖上衣 + 精致腰结 + 胸前菱形寒冰星核
    p.setPart(SPRITE_PART.TORSO);
    p.poly([[bx - 6, 31 + by], [bx + 6, 31 + by], [bx + 5.5, 40 + by], [bx - 5.5, 40 + by]], '#0d3f82');
    p.poly([[bx - 5, 31 + by], [bx + 5, 31 + by], [bx + 4.5, 39 + by], [bx - 4.5, 39 + by]], '#288ae0');
    p.poly([[bx - 3, 31 + by], [bx + 3, 31 + by], [bx + 2.5, 38 + by], [bx - 2.5, 38 + by]], '#ffffff');
    p.line(bx - 3, 31 + by, bx + 1, 35 + by, '#1357ad', 1);
    p.line(bx + 3, 31 + by, bx, 35 + by, '#4ebbff', 1);

    p.setPart(SPRITE_PART.APRON_WAIST);
    p.hline(bx - 6, 39 + by, 12, '#0a2f6e');
    p.hline(bx - 5, 39 + by, 10, '#ffe278');
    drawCuteRibbonBow64(p, bx + 0.5, 40 + by, {
      leftSpan: 4.2,
      rightSpan: 3.8,
      wingHeight: 3.2,
      tailLen: 5.5,
      sway,
      dark: '#0f4799',
      main: '#3bb5ff',
      light: '#c9f5ff',
      part: SPRITE_PART.APRON_WAIST,
    });
    p.setPart(SPRITE_PART.GLOW_FX);
    p.px(bx + 0.5, 36 + by, '#9cf5ff', true);

    // [6] 左后水纱广袖
    p.setPart(SPRITE_PART.BACK_ARM);
    const lHandX = Math.max(8, bx - 12);
    const lHandY = isAtk ? 35 + by : 39 + by + Math.round(wave * 1.0);
    p.poly(
      [
        [bx - 5, 32 + by],
        [lHandX, lHandY],
        [lHandX - 1, lHandY + 6],
        [bx - 7, lHandY + 9],
        [bx - 5, 38 + by],
      ],
      '#1358a8',
    );
    p.poly(
      [
        [bx - 5, 32 + by],
        [lHandX + 1, lHandY],
        [lHandX, lHandY + 4],
        [bx - 7, lHandY + 6],
      ],
      '#b8f0ff',
    );
    drawWrappedHand64(p, lHandX, lHandY + 1, '#deb0bf', '#ffe6ec', '#ffffff', SPRITE_PART.BACK_ARM);

    // [7] 娇美柔润水神少女颜 + 琉璃深海蓝瞳 + 钴蓝冰青流动长发 + 精致金蓝新月珠冠！
    drawKawaiiHead64(p, bx, headY, pose, {
      skinLight: '#fff8fa',
      skinMain: '#ffe6eb',
      skinShade: '#deb0bf',
      lashColor: '#092454',
      irisDark: '#0a3380',
      irisMid: '#2494f2',
      irisGlow: '#c9f8ff',
      blushColor: '#ff9fb8',
    });
    drawCleanAnimeHair64(p, bx, headY, {
      deep: '#0a2b6e',
      dark: '#1558ad',
      mid: '#3ba6f5',
      light: '#9ee6ff',
      spec: '#ffffff',
      leftLockLen: 12,
      rightLockLen: 10,
      fluff: 1,
      bobFlare: true,
      sway,
    });
    // 精致鎏金半月水滴珠冠（严控 y>=5，告别廉价塑料三锯齿！）
    p.setPart(SPRITE_PART.HEADWEAR);
    p.hline(bx - 6, headY - 8, 12, '#e6b842');
    p.poly([[bx - 4, headY - 8], [bx, Math.max(5, headY - 12)], [bx + 4, headY - 8]], '#289ce8');
    p.poly([[bx - 2, headY - 8], [bx, Math.max(6, headY - 11)], [bx + 2, headY - 8]], '#b8f5ff', true);
    p.setPart(SPRITE_PART.GLOW_FX);
    p.px(bx, Math.max(6, headY - 10), '#ffffff', true);
    p.px(bx - 5, headY - 9, '#b8f5ff', true);
    p.px(bx + 5, headY - 9, '#b8f5ff', true);

    // [8] 右前水袖轻执「冰晶沧澜短戟 / 水镜法杖」（近战挥击绽放冰月新月浪弧，告别远程长激光！）
    p.setPart(SPRITE_PART.FRONT_ARM);
    const rHandX = isAtk && (f === 1 || f === 2) ? bx + 15 : bx + 12;
    const rHandY = isAtk && f === 0 ? 31 + by : isAtk && (f === 1 || f === 2) ? 35 + by : 37 + by;
    p.poly(
      [
        [bx + 5, 32 + by],
        [rHandX, rHandY - 1],
        [rHandX - 1, rHandY + 5],
        [bx + 7, rHandY + 8],
        [bx + 5, 38 + by],
      ],
      '#1966bd',
    );
    p.poly(
      [
        [bx + 5, 32 + by],
        [rHandX, rHandY - 1],
        [rHandX - 2, rHandY + 3],
        [bx + 7, rHandY + 5],
      ],
      '#d9f8ff',
    );
    drawWrappedHand64(p, rHandX, rHandY, '#deb0bf', '#ffe6ec', '#ffffff', SPRITE_PART.FRONT_ARM);

    // 修长「鎏金海蓝冰晶杖」与掌心水镜宝珠
    p.setPart(SPRITE_PART.WEAPON);
    const staffX = Math.min(51, rHandX + 2);
    const staffTop = Math.max(7, rHandY - 19);
    const staffBot = Math.min(62, rHandY + 17);
    if (isAtk && (f === 1 || f === 2)) {
      p.line(rHandX - 2, rHandY + 6, Math.min(55, staffX + 7), Math.max(8, rHandY - 15), '#e6b842', 2);
      const gemX = Math.min(55, staffX + 7);
      const gemY = Math.max(8, rHandY - 15);
      p.setPart(SPRITE_PART.GLOW_FX);
      drawHollowRing64(p, gemX, gemY, 4.4, 4.4, 0.72, '#1f8de8', '#8ce8ff', '#ffffff');
      p.ellipse(gemX, gemY, 2.2, 2.2, '#ffffff', true);
      // 近战斩击寒潮冰弧
      drawSlashArc64(p, Math.min(46, bx + 14), 35 + by, 12, 15, -1.25, 1.05, '#1477cc', '#7de0ff', '#ffffff');
      drawSlashArc64(p, Math.min(49, bx + 17), 36 + by, 8, 12, -1.0, 0.9, '#38b8ff', '#d9fbff', '#ffffff');
      drawRadiantStar64(p, 56, 35 + by, 3, '#9cf2ff', '#ffffff');
    } else {
      p.line(staffX, staffBot, staffX, staffTop, '#d9a438', 2);
      p.line(staffX, staffBot - 1, staffX, staffTop + 1, '#fff099', 1);
      p.setPart(SPRITE_PART.GLOW_FX);
      drawHollowRing64(p, staffX, staffTop, 4.2, 4.2, 0.72, '#1a7fe0', '#7de0ff', '#ffffff');
      p.ellipse(staffX, staffTop, 2.2, 2.2, '#5cd6ff', true);
      p.px(staffX, staffTop, '#ffffff', true);
      drawSparkStar64(p, Math.min(56, staffX + 5), staffTop - 4, 2, '#dcfaff');
      drawSparkStar64(p, Math.max(5, bx - 16), 24 + by - Math.round(wave), 1, '#8ce8ff');
    }
  },
};
