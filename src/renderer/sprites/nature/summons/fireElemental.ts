/**
 * 召唤元素 2. 业火炎灵（自然 3 阶 · 1×2 飞行 · 远程无限弹药 + 炽焰抗性 + 元素体质）
 * v8 彻底重铸（完全摒弃人类少女外观，也不走暗黑焦岩魔怪路线，重塑清亮神圣的「东方纯焰御灵 · 赤阳火魂」）：
 * - 通体由「深绯红→正朱赤→明橙金→炽阳黄→白炽核」纯净活体烈焰凝聚，无人类肌肤、无衣物发饰；
 * - 灵核上方悬浮一枚精致小巧的「东方雪白玉瓷火神面」（朱红太阳火焰纹 + 灵动上挑炽金灵瞳），冠顶燃起三股舒展飘逸的赤阳火翎；
 * - 身侧舒展两缕流火狐尾/火莲焰翼，下半身自然拖曳 S 形盘旋跃升的纯烈焰长尾；
 * - 贴合远程无限弹药设定：双流火灵臂凌空牵引浮游太阳火球，攻击帧展开日轮火阵并激射爆裂太阳神火弹（全帧严控 x∈[3..60], y∈[4..68]）。
 */

import { SPRITE_PART, type HdPixelPainter } from '../../../hdPixelEngine';
import type { RigPose, SpriteRigSpec } from '../../../voxelSprites';
import {
  clampX64,
  clampY64,
  drawHollowRing64,
  drawRadiantStar64,
  drawSparkStar64,
  drawWindRibbon64,
  HD_NATURE_BASE,
} from '../helpers';

/** 绘制带升腾焰尖的精致浮游太阳火球（远程火元素核心视觉符号） */
function drawSolarOrb64(
  p: HdPixelPainter,
  cx: number,
  cy: number,
  r: number,
  tailDx = -2,
  part = SPRITE_PART.GLOW_FX,
): void {
  const x = clampX64(cx, 4);
  const y = clampY64(cy, 5);
  p.setPart(part);
  // 外层朱红跳动火舌
  p.poly(
    [
      [clampX64(x + tailDx, 3), clampY64(y - r - 2.6, 4)],
      [clampX64(x + r + 1.1, 3), y],
      [x, clampY64(y + r + 1.0, 4)],
      [clampX64(x - r - 1.1, 3), y],
    ],
    '#d9240e',
    true,
  );
  p.ellipse(x, y, r, r, '#ff6e14', true);
  p.ellipse(x, y, Math.max(1.3, r * 0.68), Math.max(1.3, r * 0.68), '#ffe052', true);
  p.ellipse(x - 0.3, y - 0.3, Math.max(0.8, r * 0.35), Math.max(0.8, r * 0.35), '#ffffff', true);
}

/** 绘制飞溅跃动的小火星滴 */
function drawEmberDrop64(p: HdPixelPainter, cx: number, cy: number, color = '#ffe354'): void {
  const x = clampX64(cx, 3);
  const y = clampY64(cy, 4);
  p.setPart(SPRITE_PART.GLOW_FX);
  p.px(x, clampY64(y - 1, 4), '#ff5914', true);
  p.px(x, y, color, true);
  p.px(x, clampY64(y + 1, 4), '#ffffff', true);
}

export const HD_NATURE_FIRE_ELEM_SPEC: SpriteRigSpec = {
  ...HD_NATURE_BASE,
  backdropTop: '#1f0606',
  backdropBottom: '#521708',
  backdropGlow: '#ff9633',
  avatarCrop: { x: 13, y: 5, size: 37 },
  portraitCrop: { x: 2, y: 2, w: 60, h: 66 },
  hdDraw: (p: HdPixelPainter, pose: RigPose) => {
    const isAtk = pose.state === 'attack';
    const isMove = pose.state === 'move';
    const isHit = pose.state === 'hit';
    const f = pose.frame;
    const phase = pose.phase * Math.PI * 2;
    const blaze = Math.sin(phase);
    const flicker = Math.sin(phase * 2);
    const cosP = Math.cos(phase);

    const bx = isAtk && (f === 1 || f === 2) ? 25 : isHit ? 25 : Math.round(28 + pose.leanX * 0.75);
    const by = Math.max(-1, Math.round(blaze * 1.6) + (isMove ? -2 : 0));
    const sway = blaze * 2.1 + pose.flutter * 2.2 + (isMove ? -2.6 : 0);

    // [1] 后景：东方神火「赤阳三焰神翎冠」与左右优雅翻卷的「纯焰流火羽带」（无少女发、无黑岩！）
    p.setPart(SPRITE_PART.BACK_ACC);
    // 左后大弧舒展的赤金流火莲焰尾（向上轻挑，如活体神火灵翼）
    p.bezierRibbon(
      [bx - 6, 30 + by],
      [Math.max(5, bx - 20 + sway * 0.45), 22 + by],
      [Math.max(4, bx - 22 + sway * 0.7), clampY64(13 + by + Math.round(flicker), 5)],
      5.2,
      1.1,
      '#9e1412',
      true,
    );
    p.bezierRibbon(
      [bx - 6, 30 + by],
      [Math.max(6, bx - 19 + sway * 0.45), 22 + by],
      [Math.max(5, bx - 20 + sway * 0.7), clampY64(15 + by + Math.round(flicker), 6)],
      3.0,
      0.8,
      '#ff6614',
      true,
    );
    p.bezierRibbon(
      [bx - 6, 30 + by],
      [Math.max(7, bx - 17 + sway * 0.4), 23 + by],
      [Math.max(7, bx - 17 + sway * 0.6), clampY64(17 + by + Math.round(flicker), 7)],
      1.3,
      0.5,
      '#fff299',
      true,
    );

    // 左中次级小火瓣（丰富轮廓剪影层次）
    p.bezierRibbon(
      [bx - 7, 36 + by],
      [Math.max(5, bx - 18 + sway * 0.4), 37 + by],
      [Math.max(5, bx - 19 + sway * 0.6), 29 + by - Math.round(flicker)],
      3.6,
      0.9,
      '#cc220e',
      true,
    );
    p.bezierRibbon(
      [bx - 7, 36 + by],
      [Math.max(6, bx - 16 + sway * 0.4), 36 + by],
      [Math.max(7, bx - 16 + sway * 0.6), 31 + by - Math.round(flicker)],
      1.6,
      0.5,
      '#ffd954',
      true,
    );

    // 右后呼应扬起的火莲瓣（轻盈不对称）
    p.bezierRibbon(
      [bx + 6, 30 + by],
      [Math.min(56, bx + 18 - sway * 0.35), 24 + by],
      [Math.min(57, bx + 19 - sway * 0.5), clampY64(15 + by - Math.round(flicker), 6)],
      4.2,
      1.0,
      '#b81b10',
      true,
    );
    p.bezierRibbon(
      [bx + 6, 30 + by],
      [Math.min(55, bx + 17 - sway * 0.35), 24 + by],
      [Math.min(56, bx + 17 - sway * 0.5), clampY64(17 + by - Math.round(flicker), 7)],
      2.2,
      0.7,
      '#ff8c1a',
      true,
    );
    p.bezierRibbon(
      [bx + 6, 30 + by],
      [Math.min(54, bx + 15 - sway * 0.3), 25 + by],
      [Math.min(54, bx + 15 - sway * 0.45), clampY64(19 + by - Math.round(flicker), 8)],
      1.0,
      0.4,
      '#fff5a6',
      true,
    );

    // 背后若隐若现的清亮赤金「太阳光轮」（点缀东方御灵神格，极细镂空不抢主体）
    drawHollowRing64(p, bx, 25 + by, 13.5, 13.0, 0.91, '#c92412', '#ffaa24', '#fff5a6', SPRITE_PART.BACK_ACC, true);

    // [2] 主躯干与下半身：纯粹活体烈焰「S 形凌空旋升火魂身」（非人非少女，炽亮明快！）
    p.setPart(SPRITE_PART.LEGS);
    const tailTipX = clampX64(bx - 10 + Math.round(blaze * 2.8 + sway * 0.6), 7);
    // 底层宽阔深绯→正朱→橙金→白炽的 S 形游龙火焰尾
    p.bezierRibbon([bx + 0.5, 36 + by], [bx + 6 - Math.round(blaze * 2.2), 51 + by], [tailTipX, 65], 11.5, 1.8, '#8f1212', true);
    p.bezierRibbon([bx + 0.5, 36 + by], [bx + 5 - Math.round(blaze * 2.0), 50 + by], [tailTipX + 1, 63], 8.6, 1.3, '#eb3612', true);
    p.bezierRibbon([bx + 1, 37 + by], [bx + 4 - Math.round(blaze * 1.6), 49 + by], [tailTipX + 2, 60], 5.2, 0.9, '#ffaa1f', true);
    p.bezierRibbon([bx + 1, 38 + by], [bx + 3 - Math.round(blaze * 1.3), 47 + by], [bx, 55], 2.4, 0.6, '#fff8c2', true);

    // 绕身斜向螺旋起舞的清亮橙金流火气丝（打造空气流动感）
    drawWindRibbon64(
      p,
      [Math.max(7, bx - 13), 53 + by],
      [bx + 2, 57 + by],
      [Math.min(50, bx + 13), 44 + by],
      '#e63612',
      '#ffe052',
      '#ffffff',
      1.8,
      0.5,
      true,
    );

    // 灵核上躯：圆润水滴状「炽阳纯焰火魂躯」（没有衣服也没有胸甲，纯火焰能量体！）
    p.setPart(SPRITE_PART.TORSO);
    p.ellipse(bx, 33 + by, 9.6, 10.2, '#a81612', true);
    p.ellipse(bx, 33 + by, 7.8, 8.6, '#f24414', true);
    p.ellipse(bx + 0.5, 33 + by, 5.6, 6.4, '#ffab24', true);
    p.ellipse(bx + 0.5, 33 + by, 3.2, 4.0, '#fff299', true);
    // 胸心跃动的白炽日轮火心
    p.setPart(SPRITE_PART.GLOW_FX);
    p.poly(
      [
        [bx + 0.5, 29 + by],
        [bx + 3.2, 33 + by],
        [bx + 0.5, 37 + by],
        [bx - 2.2, 33 + by],
      ],
      '#ffffff',
      true,
    );

    // [3] 头部核心：向上熊熊升腾的「三焰赤阳火冠」+ 东方「雪白玉瓷神火御灵面」（100% 非少女、极致东方神韵！）
    const headY = 20 + by;
    p.setPart(SPRITE_PART.HEADWEAR);
    // 顶央主火冠（如东方圣火般优雅微弯上升，严控 y>=4 零贴顶！）
    const crownTipX = clampX64(bx - 1 + Math.round(sway * 0.55), 8);
    const crownTipY = Math.max(4, headY - 15 - (isAtk && f === 0 ? 1 : 0));
    p.bezierRibbon([bx, headY - 3], [bx - 4 + Math.round(sway * 0.3), headY - 9], [crownTipX, crownTipY], 7.4, 1.2, '#b81912', true);
    p.bezierRibbon([bx, headY - 3], [bx - 3 + Math.round(sway * 0.3), headY - 9], [crownTipX, crownTipY + 1], 4.8, 0.9, '#ff6614', true);
    p.bezierRibbon([bx, headY - 3], [bx - 2 + Math.round(sway * 0.2), headY - 8], [crownTipX, crownTipY + 3], 2.2, 0.6, '#fff08c', true);
    // 左右两侧俏皮上扬的对称耳状火翎（略带东方妖火狐耳神韵，绝非少女头发！）
    p.bezierRibbon([bx - 5, headY - 3], [bx - 11 + Math.round(sway * 0.3), headY - 8], [clampX64(bx - 12 + Math.round(sway * 0.4), 5), Math.max(6, headY - 12)], 3.8, 0.8, '#e63212', true);
    p.bezierRibbon([bx - 5, headY - 3], [bx - 10 + Math.round(sway * 0.3), headY - 8], [clampX64(bx - 11 + Math.round(sway * 0.4), 6), Math.max(7, headY - 11)], 1.6, 0.5, '#ffe866', true);
    p.bezierRibbon([bx + 5, headY - 3], [bx + 11 - Math.round(sway * 0.2), headY - 8], [clampX64(bx + 12 - Math.round(sway * 0.3), 5), Math.max(6, headY - 12)], 3.6, 0.8, '#e63212', true);
    p.bezierRibbon([bx + 5, headY - 3], [bx + 10 - Math.round(sway * 0.2), headY - 8], [clampX64(bx + 11 - Math.round(sway * 0.3), 6), Math.max(7, headY - 11)], 1.5, 0.5, '#ffe866', true);

    // 东方「雪白玉瓷神火面具」（干净温润的陶瓷白配朱红火焰神纹，画风瞬间与东方全阵营严丝合缝！）
    p.setPart(SPRITE_PART.NECK_HEAD);
    const mx = bx + 1;
    p.poly(
      [
        [mx - 6, headY - 4],
        [mx, headY - 6],
        [mx + 6, headY - 4],
        [mx + 7, headY + 2],
        [mx + 4, headY + 6],
        [mx, headY + 7],
        [mx - 4, headY + 6],
        [mx - 7, headY + 2],
      ],
      '#9e2219',
    );
    p.poly(
      [
        [mx - 5, headY - 3],
        [mx, headY - 5],
        [mx + 5, headY - 3],
        [mx + 6, headY + 2],
        [mx + 3, headY + 5],
        [mx, headY + 6],
        [mx - 3, headY + 5],
        [mx - 6, headY + 2],
      ],
      '#fff5e8',
    );
    // 面具下半温润玉影 + 顶额受光纯白
    p.hline(mx - 4, headY - 3, 9, '#ffffff');
    p.hline(mx - 3, headY + 5, 7, '#e8c8b5');

    // 面具朱红火焰额印 + 颊侧东方神纹 + 灵动炽金白核灵瞳（无嘴无腮红，纯粹神秘御灵！）
    p.setPart(SPRITE_PART.FACE_FEATURES);
    // 额心朱红太阳火滴印
    p.px(mx, headY - 4, '#e62414');
    p.hline(mx - 1, headY - 3, 3, '#e62414');
    p.px(mx, headY - 2, '#ff801a');
    // 左右颊朱红神乐勾纹
    p.line(mx - 5, headY + 2, mx - 3, headY + 4, '#e62b17', 1);
    p.line(mx + 5, headY + 2, mx + 3, headY + 4, '#e62b17', 1);
    // 深红暗影眼槽衬托炽金双目
    p.hline(mx - 4, headY, 3, '#4a0c0a');
    p.hline(mx + 2, headY, 3, '#4a0c0a');
    p.setPart(SPRITE_PART.GLOW_FX);
    if (isHit) {
      p.hline(mx - 4, headY, 3, '#ff994d', true);
      p.hline(mx + 2, headY, 3, '#ff994d', true);
    } else {
      p.line(mx - 4, headY - 1, mx - 2, headY, '#ffaa1a', 1, true);
      p.px(mx - 2, headY, '#ffffff', true);
      p.line(mx + 4, headY - 1, mx + 2, headY, '#ffaa1a', 1, true);
      p.px(mx + 2, headY, '#ffffff', true);
    }

    // [4] 纯焰凝化的左右「流火灵臂」与远程太阳火弹编队（彻底贴合无限弹药远程定位！）
    p.setPart(SPRITE_PART.BACK_ARM);
    const lArmX = Math.max(7, bx - 14);
    const lArmY = isAtk && f === 0 ? 29 + by : 35 + by + Math.round(blaze * 1.2);
    p.bezierRibbon([bx - 7, 32 + by], [bx - 12, 35 + by], [lArmX, lArmY], 3.8, 1.4, '#d9260e', true);
    p.bezierRibbon([bx - 7, 32 + by], [bx - 11, 34.5 + by], [lArmX + 0.5, lArmY], 1.8, 0.8, '#ffe052', true);
    p.px(lArmX, lArmY, '#ffffff', true);

    p.setPart(SPRITE_PART.FRONT_ARM);
    const rArmX = isAtk && (f === 1 || f === 2) ? bx + 15 : isAtk && f === 0 ? bx + 11 : bx + 13;
    const rArmY = isAtk && f === 0 ? 30 + by : isAtk && (f === 1 || f === 2) ? 32 + by : 34 + by - Math.round(blaze * 1.0);
    p.bezierRibbon([bx + 7, 32 + by], [bx + 11, 34 + by], [rArmX, rArmY], 4.0, 1.5, '#eb3212', true);
    p.bezierRibbon([bx + 7, 32 + by], [bx + 11, 33.5 + by], [rArmX, rArmY], 2.0, 0.9, '#ffe666', true);
    p.px(rArmX, rArmY, '#ffffff', true);

    // [5] 武器/弹幕特效：浮游太阳火球组（待机）/ 日轮蓄能（起手）/ 爆裂太阳神火弹射出（爆发）
    p.setPart(SPRITE_PART.WEAPON);
    if (isAtk && f === 0) {
      // 蓄力帧：身前展开炙亮赤金日轮火阵，双火弹汇聚核心
      const ringX = Math.min(50, rArmX + 6);
      const ringY = rArmY - 1;
      drawHollowRing64(p, ringX, ringY, 6.4, 6.4, 0.78, '#d9220e', '#ffcf38', '#ffffff');
      drawSolarOrb64(p, ringX, ringY, 3.3, -1);
      drawRadiantStar64(p, ringX, ringY, 3, '#ff9c24', '#ffffff');
      drawSolarOrb64(p, lArmX - 1, lArmY - 4, 2.2, 1);
    } else if (isAtk && (f === 1 || f === 2)) {
      // 发射帧：向前激射出带赤金反冲环与炽白长焰尾的「爆裂太阳神火弹」
      const shotX = Math.min(55, rArmX + 12);
      const shotY = rArmY - 1;
      drawHollowRing64(p, Math.min(46, rArmX + 4), shotY, 2.5, 6.5, 0.65, '#e6320e', '#ffe052', '#ffffff');
      p.setPart(SPRITE_PART.GLOW_FX);
      p.bezierRibbon([rArmX + 2, shotY], [Math.min(50, rArmX + 7), shotY], [shotX, shotY], 5.0, 3.8, '#e62e0e', true);
      p.bezierRibbon([rArmX + 3, shotY], [Math.min(51, rArmX + 8), shotY], [shotX, shotY], 2.8, 2.4, '#ffbf2e', true);
      drawSolarOrb64(p, shotX, shotY, 3.8, -3);
      drawSparkStar64(p, Math.min(59, shotX + 3), clampY64(shotY - 6, 5), 2, '#ffe878');
      drawSparkStar64(p, Math.min(58, shotX + 2), clampY64(shotY + 7, 5), 2, '#ff8524');
    } else {
      // 待机帧：双枚凌空旋绕的明艳「太阳火弹」+ 轻灵跃动火星（远程无限弹药一眼辨识！）
      const mainOrbX = Math.min(52, rArmX + 6);
      const mainOrbY = rArmY - 2 + Math.round(blaze * 1.4);
      drawSolarOrb64(p, mainOrbX, mainOrbY, 3.6, -2);
      // 左上伴飞小火球
      drawSolarOrb64(p, Math.max(6, lArmX - 1), clampY64(lArmY - 5 + Math.round(cosP * 1.5), 8), 2.3, 1);
      // 周身点缀轻盈火星与微光星芒
      drawEmberDrop64(p, Math.max(5, bx - 17), clampY64(44 + by - Math.round(blaze * 2), 6));
      drawEmberDrop64(p, Math.min(56, bx + 16), clampY64(48 + by + Math.round(cosP * 1.5), 6), '#ff9c24');
      drawSparkStar64(p, Math.min(57, mainOrbX + 5), clampY64(mainOrbY - 5, 5), 1, '#fff5a6');
      drawSparkStar64(p, clampX64(bx + 12, 4), clampY64(10 + by, 5), 1, '#ffe052');
    }
  },
};
