/**
 * 召唤元素 3. 沧澜水灵（自然 3 阶 · 1×2 · 远程 + 寒冰抗性 + 冰瀑/流沙施法 + 元素体质）
 * v5 彻底粉碎“蓝色塑料国际象棋皇后棋子”！重铸柔美绝伦「深谷清泉·沧澜水灵女神」：
 * - 曼妙 3/4 侧身水精灵少女颜（冰透柔蓝玉肤 + 琉璃澄澈深海蓝眸 + 如清泉瀑布倾泻的湛蓝波浪长水发！）；
 * - 精致晶莹「寒冰雪花珍珠额冠」+ 优雅透明水幕轻袖 + 胸心剔透菱形寒冰核；
 * - 下半身浮世绘「大卷浪」式钴蓝×冰青×飞溅雪白泡沫动态水浪裙尾（绝不对称呆板！）；
 * - 右掌托举旋转发光「寒冰水镜灵珠」，攻击轰出璀璨冰晶寒瀑射线与三枚飞冰棱刺（全帧 0 边界裁切！）。
 */

import {
  drawCleanAnimeHair64,
  drawKawaiiHead64,
  SPRITE_PART,
  type HdPixelPainter,
} from '../../../hdPixelEngine';
import type { RigPose, SpriteRigSpec } from '../../../voxelSprites';
import {
  drawHollowRing64,
  drawRadiantStar64,
  drawSparkStar64,
  drawWindRibbon64,
  HD_NATURE_BASE,
} from '../helpers';

export const HD_NATURE_WATER_ELEM_SPEC: SpriteRigSpec = {
  ...HD_NATURE_BASE,
  backdropTop: '#061529',
  backdropBottom: '#103459',
  backdropGlow: '#78e3ff',
  avatarCrop: { x: 13, y: 4, size: 37 },
  portraitCrop: { x: 2, y: 2, w: 60, h: 66 },
  hdDraw: (p: HdPixelPainter, pose: RigPose) => {
    const isAtk = pose.state === 'attack';
    const isMove = pose.state === 'move';
    const isHit = pose.state === 'hit';
    const f = pose.frame;
    const phase = pose.phase * Math.PI * 2;
    const wave = Math.round(Math.sin(phase) * 1.8);

    const bx = isAtk && (f === 1 || f === 2) ? 25 : isHit ? 26 : Math.round(28 + pose.leanX * 0.75);
    const by = Math.max(-1, Math.round(Math.sin(phase) * 1.4) + (isMove ? -1 : 0));
    const sway = Math.sin(phase) * 1.6 + pose.flutter * 1.8 + (isMove ? -2.0 : 0);
    const headY = 23 + by;

    // [1] 后景：如清泉瀑布倾泻飞舞的「深海钴蓝×冰青波浪长水发」+ 飘逸水幕披纱！
    p.setPart(SPRITE_PART.BACK_HAIR);
    p.bezierRibbon([bx - 5, headY - 2], [Math.max(5, bx - 16), headY + 9 + Math.round(sway * 0.4)], [Math.max(4, bx - 19), 50 + by + Math.round(sway * 0.6)], 6.8, 1.8, '#0c3d7a');
    p.bezierRibbon([bx - 5, headY - 1], [Math.max(6, bx - 15), headY + 9 + Math.round(sway * 0.4)], [Math.max(5, bx - 18), 49 + by + Math.round(sway * 0.6)], 4.2, 1.1, '#38a8f0');
    p.bezierRibbon([bx - 6, headY], [Math.max(7, bx - 13), headY + 8], [Math.max(6, bx - 16), 46 + by + Math.round(sway * 0.5)], 1.6, 0.6, '#c7f5ff', true);
    p.bezierRibbon([bx + 6, headY], [bx + 12, headY + 10], [bx + 10 - Math.round(sway * 0.3), 46 + by], 4.2, 1.2, '#1c78c7');
    p.bezierRibbon([bx + 6, headY + 1], [bx + 11, headY + 10], [bx + 9 - Math.round(sway * 0.3), 45 + by], 1.8, 0.7, '#9cf2ff');

    // [2] 下半身：浮世绘「神奈川大卷浪」式动态不对称涌浪水裙 + 飞溅雪白浪花泡沫！（严格 y<=66 零底边裁切！）
    p.setPart(SPRITE_PART.SKIRT);
    // 澎湃深蓝底座水涡（y 最大 66，严留底部安全边距！）
    p.ellipse(bx, 62, 18.0, 3.8, '#092d5c');
    p.ellipse(bx + 1, 61, 13.8, 2.8, '#1e82d9');
    // 曼妙弯曲外扩的清泉浪裙（用立体多边形收底于 y<=64，彻底杜绝 bezierRibbon 粗尾溢出底边！）
    p.poly(
      [
        [bx - 6, 40 + by],
        [bx + 6, 40 + by],
        [bx + 13 - wave, 56],
        [bx + 15 - wave, 62],
        [bx + 4, 64],
        [bx - 6, 64],
        [bx - 16 + wave, 61],
        [bx - 14 + wave, 55],
      ],
      '#0e4c8f',
    );
    p.poly(
      [
        [bx - 5, 41 + by],
        [bx + 5, 41 + by],
        [bx + 10 - wave, 55],
        [bx + 11 - wave, 61],
        [bx + 3, 62],
        [bx - 5, 62],
        [bx - 12 + wave, 60],
        [bx - 11 + wave, 54],
      ],
      '#2ea4f0',
    );
    p.poly(
      [
        [bx - 2, 42 + by],
        [bx + 4, 42 + by],
        [bx + 7 - wave, 55],
        [bx + 6 - wave, 60],
        [bx - 2, 60],
        [bx - 4 + wave, 54],
      ],
      '#9cf0ff',
    );
    // 标志性左侧高卷翻起的「雪白鹰爪大浪花」（浮世绘水神即视感！）
    p.setPart(SPRITE_PART.GLOW_FX);
    p.bezierRibbon([Math.max(5, bx - 17), 59], [Math.max(4, bx - 21), 50 + wave], [Math.max(6, bx - 13), 47 + wave], 3.4, 1.0, '#5cd6ff', true);
    p.bezierRibbon([Math.max(6, bx - 16), 58], [Math.max(5, bx - 19), 51 + wave], [Math.max(7, bx - 12), 48 + wave], 1.6, 0.7, '#ffffff', true);
    // 右下翻卷浪花泡沫与斜旋水纹
    p.bezierRibbon([bx + 13, 60], [Math.min(56, bx + 18), 53 - wave], [Math.min(54, bx + 12), 50 - wave], 3.0, 0.9, '#8ce8ff', true);
    p.bezierRibbon([bx + 12, 59], [Math.min(55, bx + 16), 54 - wave], [Math.min(53, bx + 11), 51 - wave], 1.4, 0.6, '#ffffff', true);
    drawWindRibbon64(p, [bx - 12, 56], [bx, 61], [bx + 13, 55], '#47c4ff', '#ffffff', undefined, 1.8, 0.8, true);

    // [3] 上半身：晶莹透蓝清泉精灵纱衣 + 珍珠水波腰带 + 胸心菱形寒冰核
    p.setPart(SPRITE_PART.TORSO);
    p.poly([[bx - 6, 33 + by], [bx + 6, 33 + by], [bx + 5.5, 42 + by], [bx - 5.5, 42 + by]], '#1462ad');
    p.poly([[bx - 5, 33 + by], [bx + 5, 33 + by], [bx + 4.5, 41 + by], [bx - 4.5, 41 + by]], '#66d6ff');
    p.poly([[bx - 3.5, 34 + by], [bx + 3.5, 34 + by], [bx + 3, 40 + by], [bx - 3, 40 + by]], '#dcfaff');
    // 冰晶珍珠束腰 + 胸心寒冰核
    p.setPart(SPRITE_PART.APRON_WAIST);
    p.hline(bx - 6, 40 + by, 12, '#0e4c8f');
    p.hline(bx - 5, 40 + by, 10, '#e6ffff');
    p.setPart(SPRITE_PART.GLOW_FX);
    p.poly([[bx, 34 + by], [bx + 3, 37 + by], [bx, 40 + by], [bx - 3, 37 + by]], '#7cf0ff', true);
    p.px(bx, 37 + by, '#ffffff', true);

    // [4] 左臂水幕飘袖轻舒
    p.setPart(SPRITE_PART.BACK_ARM);
    const lHandX = Math.max(9, bx - 13);
    const lHandY = isAtk ? 35 + by : 39 + by + Math.round(Math.sin(phase) * 1.0);
    p.bezierRibbon([bx - 6, 34 + by], [bx - 11, 36 + by], [lHandX, lHandY], 3.2, 1.6, '#78e3ff');
    p.bezierRibbon([lHandX, lHandY + 1], [Math.max(5, lHandX - 4), lHandY + 7], [Math.max(6, lHandX - 2), lHandY + 13], 2.0, 0.7, '#d9faff', true);

    // [5] 绝美柔润「沧澜水神精灵颜 + 深海琉璃蓝眸 + 湛蓝波浪刘海 + 冰晶雪花珍珠冠」！
    drawKawaiiHead64(p, bx, headY, pose, {
      skinLight: '#f0faff',
      skinMain: '#d4f2ff',
      skinShade: '#88c4e8',
      lashColor: '#0c2c59',
      irisDark: '#0b3885',
      irisMid: '#2494f2',
      irisGlow: '#c9f8ff',
      blushColor: '#8cd4ff',
    });
    drawCleanAnimeHair64(p, bx, headY, {
      deep: '#0c3e7a',
      dark: '#1b76c7',
      mid: '#54c4ff',
      light: '#b8f2ff',
      spec: '#ffffff',
      leftLockLen: 12,
      rightLockLen: 10,
      fluff: 1,
      bobFlare: true,
      sway,
    });
    // 晶莹剔透「寒冰水晶珊瑚额冠」（严控 y>=5 零顶部裁切！）
    p.setPart(SPRITE_PART.HEADWEAR);
    p.hline(bx - 6, headY - 8, 12, '#78e3ff');
    p.poly([[bx - 5, headY - 8], [bx - 4, Math.max(6, headY - 13)], [bx - 1, headY - 8]], '#78e3ff', true);
    p.poly([[bx - 2, headY - 8], [bx, Math.max(5, headY - 14)], [bx + 2, headY - 8]], '#ffffff', true);
    p.poly([[bx + 1, headY - 8], [bx + 4, Math.max(6, headY - 13)], [bx + 5, headY - 8]], '#78e3ff', true);

    // [6] 右手清泉流袖托举旋转「寒冰水镜灵珠」+ 激射寒冰水瀑！（严格收于 x<=59 零裁切！）
    p.setPart(SPRITE_PART.FRONT_ARM);
    const orbX = Math.min(48, isAtk && (f === 1 || f === 2) ? bx + 19 : bx + 16);
    const orbY = isAtk ? 34 + by : 37 + by + Math.round(Math.sin(phase) * 1.1);
    p.bezierRibbon([bx + 6, 34 + by], [bx + 12, 36 + by], [orbX - 3, orbY + 2], 3.4, 1.6, '#8ce8ff');

    p.setPart(SPRITE_PART.GLOW_FX);
    drawHollowRing64(p, orbX, orbY, isAtk ? 5.8 : 4.5, isAtk ? 5.8 : 4.5, 0.78, '#289ce8', '#9cf2ff', '#ffffff');
    p.ellipse(orbX, orbY, isAtk ? 3.2 : 2.5, isAtk ? 3.2 : 2.5, '#5cd6ff', true);
    p.ellipse(orbX - 0.5, orbY - 0.5, 1.4, 1.4, '#ffffff', true);

    if (isAtk && (f === 1 || f === 2)) {
      p.line(orbX + 3, orbY, 59, orbY, '#38b8ff', 4, true);
      p.line(orbX + 4, orbY, 59, orbY, '#ffffff', 2, true);
      p.poly([[orbX + 5, orbY - 5], [57, orbY - 6], [orbX + 7, orbY - 2]], '#b8f5ff', true);
      p.poly([[orbX + 5, orbY + 5], [57, orbY + 6], [orbX + 7, orbY + 2]], '#b8f5ff', true);
      drawRadiantStar64(p, 57, orbY, 3, '#9cf2ff', '#ffffff');
    } else {
      drawSparkStar64(p, Math.min(57, orbX + 5), orbY - 6, 2, '#d9fbff');
      drawSparkStar64(p, Math.max(5, bx - 16), 24 + by - wave, 1, '#9cf2ff');
    }
  },
};
