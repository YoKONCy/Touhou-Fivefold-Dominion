/**
 * 召唤元素 2. 业火炎灵（自然 3 阶 · 1×2 飞行 · 远程无限弹药 + 炽焰抗性 + 元素体质，已无烈焰护盾）
 * v7 彻底重铸（彻底告别违和黑脸焦炭恶魔与过时烈焰护盾，统一为与风灵/水灵同族的「东方业火炎灵姬」）：
 * - 温润微光的暖琥珀火灵精魂颜与炽红熔金双瞳，配合向上翻卷升腾的多层「暗朱→炽红→熔金→白炽」活体烈焰长发；
 * - 额间精致鎏金太阳火纹额饰 + 环绕双肩飘扬的「赤金天女流火羽衣（hagoromo）」，画风与全游戏东方精魂体系严丝合缝；
 * - 细腰以下直接融为 S 形盘旋跃升的「纯烈焰火龙卷身躯」与轻舞赤金火星（彻底移除旧版烈焰护盾环）；
 * - 贴合远程无限弹药定位：前手优雅托引「白炽太阳火球」，攻击帧展开日轮聚能环并向前激射爆裂烈日火弹（全帧严格收于 x∈[3..60], y∈[4..68]）。
 */

import {
  drawCleanAnimeHair64,
  drawKawaiiHead64,
  SPRITE_PART,
  type HdPixelPainter,
} from '../../../hdPixelEngine';
import type { RigPose, SpriteRigSpec } from '../../../voxelSprites';
import {
  clampX64,
  clampY64,
  drawHollowRing64,
  drawRadiantStar64,
  drawSparkStar64,
  drawWindRibbon64,
  drawWrappedHand64,
  HD_NATURE_BASE,
} from '../helpers';

/** 绘制跃动升腾的小团星火（装饰炎灵姬周身火星与远程火苗） */
function drawFlameWisp64(
  p: HdPixelPainter,
  cx: number,
  cy: number,
  r: number,
  part = SPRITE_PART.GLOW_FX,
): void {
  const x = clampX64(cx, 3);
  const y = clampY64(cy, 4);
  p.setPart(part);
  p.poly(
    [
      [x, clampY64(y - r - 1.8, 4)],
      [x + r * 0.9, y + 0.3],
      [x, y + r],
      [x - r * 0.9, y + 0.3],
    ],
    '#e63612',
    true,
  );
  if (r >= 2.0) {
    p.ellipse(x, y + 0.2, r * 0.65, r * 0.65, '#ffbe33', true);
    p.px(x, y, '#ffffff', true);
  } else {
    p.px(x, y, '#fff5a6', true);
  }
}

export const HD_NATURE_FIRE_ELEM_SPEC: SpriteRigSpec = {
  ...HD_NATURE_BASE,
  backdropTop: '#1f0606',
  backdropBottom: '#4f1508',
  backdropGlow: '#ff9033',
  avatarCrop: { x: 13, y: 4, size: 37 },
  portraitCrop: { x: 2, y: 2, w: 60, h: 66 },
  hdDraw: (p: HdPixelPainter, pose: RigPose) => {
    const isAtk = pose.state === 'attack';
    const isMove = pose.state === 'move';
    const isHit = pose.state === 'hit';
    const f = pose.frame;
    const phase = pose.phase * Math.PI * 2;
    const blaze = Math.sin(phase);
    const flicker = Math.sin(phase * 2);

    const bx = isAtk && (f === 1 || f === 2) ? 25 : isHit ? 25 : Math.round(28 + pose.leanX * 0.75);
    const by = Math.max(-1, Math.round(blaze * 1.4) + (isMove ? -2 : 0));
    const sway = blaze * 1.8 + pose.flutter * 2.1 + (isMove ? -2.4 : 0);
    const headY = 21 + by;

    // [1] 后景：东方「炽金日轮火羽衣仙带（hagoromo）」+ 向上跃卷的纯焰长发背影
    p.setPart(SPRITE_PART.BACK_ACC);
    // 左后大弧飞扬的赤金天女火带
    p.bezierRibbon(
      [bx - 7, 29 + by],
      [Math.max(4, bx - 22 + sway * 0.5), 22 + by],
      [Math.max(5, bx - 18 + sway), 44 + by],
      3.0,
      1.0,
      '#a81b0c',
      true,
    );
    p.bezierRibbon(
      [bx - 7, 29 + by],
      [Math.max(5, bx - 21 + sway * 0.5), 22 + by],
      [Math.max(6, bx - 17 + sway), 43 + by],
      1.5,
      0.6,
      '#ffb82e',
      true,
    );
    p.bezierRibbon(
      [bx - 7, 28 + by],
      [Math.max(6, bx - 20 + sway * 0.5), 21 + by],
      [Math.max(8, bx - 16 + sway), 39 + by],
      0.7,
      0.4,
      '#fff8c2',
      true,
    );
    // 右后呼应飞扬的天女火带
    p.bezierRibbon(
      [bx + 7, 29 + by],
      [Math.min(56, bx + 19 - sway * 0.4), 23 + by],
      [Math.min(54, bx + 15 - sway * 0.5), 40 + by],
      2.4,
      0.9,
      '#cc280e',
      true,
    );
    p.bezierRibbon(
      [bx + 7, 29 + by],
      [Math.min(55, bx + 18 - sway * 0.4), 23 + by],
      [Math.min(53, bx + 14 - sway * 0.5), 39 + by],
      1.1,
      0.5,
      '#ffe673',
      true,
    );

    // 向后方与上方熊熊升腾的「活体烈焰长发尾」（严控 y>=5，兼具少女飘逸感与纯粹烈火辨识度！）
    p.setPart(SPRITE_PART.BACK_HAIR);
    p.bezierRibbon(
      [bx - 4, headY - 2],
      [Math.max(5, bx - 17 + sway * 0.4), Math.max(6, headY - 3)],
      [Math.max(4, bx - 21 + sway), headY + 12 + Math.round(flicker)],
      6.8,
      1.4,
      '#8f140c',
      true,
    );
    p.bezierRibbon(
      [bx - 4, headY - 2],
      [Math.max(6, bx - 16 + sway * 0.4), Math.max(7, headY - 2)],
      [Math.max(5, bx - 19 + sway), headY + 10 + Math.round(flicker)],
      4.2,
      1.0,
      '#ff5c14',
      true,
    );
    p.bezierRibbon(
      [bx - 4, headY - 1],
      [Math.max(7, bx - 14 + sway * 0.35), Math.max(8, headY - 1)],
      [Math.max(6, bx - 17 + sway * 0.9), headY + 8 + Math.round(flicker)],
      1.8,
      0.6,
      '#fff08c',
      true,
    );
    // 顶部向上跃舔的一缕炽金焰发冠尾（严控 y>=5）
    p.bezierRibbon(
      [bx - 1, headY - 7],
      [bx - 6 + Math.round(sway * 0.4), Math.max(5, headY - 13)],
      [bx - 12 + Math.round(sway * 0.6), Math.max(5, headY - 11 + Math.round(flicker))],
      3.4,
      0.9,
      '#ff4714',
      true,
    );
    p.bezierRibbon(
      [bx - 1, headY - 7],
      [bx - 5 + Math.round(sway * 0.4), Math.max(6, headY - 12)],
      [bx - 10 + Math.round(sway * 0.6), Math.max(6, headY - 11 + Math.round(flicker))],
      1.5,
      0.5,
      '#fff5a6',
      true,
    );
    p.bezierRibbon(
      [bx + 5, headY + 1],
      [Math.min(49, bx + 13), headY + 8],
      [Math.min(47, bx + 11 - sway * 0.3), headY + 17],
      3.4,
      0.9,
      '#d92b0e',
      true,
    );

    // [2] 下半身：S 形螺旋升腾的「纯烈焰火龙卷身躯」（无旧版烈焰护盾环，轻盈飘逸！）
    p.setPart(SPRITE_PART.LEGS);
    const tailTipX = clampX64(bx - 10 + Math.round(blaze * 2.5 + sway * 0.55), 8);
    p.bezierRibbon([bx + 0.5, 41 + by], [bx + 5 - Math.round(blaze * 2.0), 54 + by], [tailTipX, 65], 10.6, 1.8, '#7a100a', true);
    p.bezierRibbon([bx + 0.5, 41 + by], [bx + 4 - Math.round(blaze * 1.8), 53 + by], [tailTipX + 1, 63], 7.4, 1.3, '#e83b12', true);
    p.bezierRibbon([bx + 1, 42 + by], [bx + 3 - Math.round(blaze * 1.5), 52 + by], [tailTipX + 2, 60], 4.2, 0.9, '#ffb524', true);
    p.bezierRibbon([bx + 1, 42 + by], [bx + 2.5 - Math.round(blaze * 1.2), 50 + by], [bx, 56], 1.8, 0.6, '#fff8bd', true);
    // 紧贴火龙卷斜向轻跃的一缕赤金焰丝（增强螺旋流动感）
    drawWindRibbon64(
      p,
      [Math.max(7, bx - 13), 55 + by],
      [bx + 2, 59 + by],
      [Math.min(50, bx + 12), 47 + by],
      '#e63b12',
      '#ffd954',
      '#ffffff',
      1.7,
      0.5,
      true,
    );

    // [3] 上半身：修身流火羽纹炎衣 + 东方鎏金太阳腰饰 + 炽阳莲心晶核
    p.setPart(SPRITE_PART.TORSO);
    p.poly(
      [
        [bx - 6, 30 + by],
        [bx + 6, 30 + by],
        [bx + 5, 39 + by],
        [bx - 5, 39 + by],
      ],
      '#8f140c',
    );
    p.poly(
      [
        [bx - 5, 30 + by],
        [bx + 5, 30 + by],
        [bx + 4.2, 38 + by],
        [bx - 4.2, 38 + by],
      ],
      '#eb4214',
      true,
    );
    // 胸前金红交领羽纹与明亮受光面
    p.poly(
      [
        [bx - 3.5, 31 + by],
        [bx + 3.5, 31 + by],
        [bx + 2.8, 37 + by],
        [bx - 2.8, 37 + by],
      ],
      '#ffe699',
      true,
    );
    p.line(bx - 3.5, 31 + by, bx + 1, 35 + by, '#c9200e', 1);
    p.line(bx + 3.5, 31 + by, bx, 35 + by, '#ff9c24', 1, true);

    // 鎏金烈火腰环 + 左右飘逸火焰流苏瓣（优雅衔接腰部与纯焰龙卷！）
    p.setPart(SPRITE_PART.APRON_WAIST);
    p.hline(bx - 6, 39 + by, 12, '#99180c');
    p.hline(bx - 5, 39 + by, 10, '#ffe066', true);
    // 左前/右前各两片轻巧火焰羽瓣，突出东方衣袂神韵而不遮挡纯火尾
    p.poly([[bx - 6, 40 + by], [bx - 2, 40 + by], [bx - 5 + Math.round(sway * 0.4), 48 + by], [bx - 9 + Math.round(sway * 0.4), 45 + by]], '#d92b0e', true);
    p.line(bx - 5, 40 + by, bx - 6 + Math.round(sway * 0.4), 47 + by, '#ffe878', 1, true);
    p.poly([[bx + 2, 40 + by], [bx + 6, 40 + by], [bx + 9 + Math.round(sway * 0.3), 46 + by], [bx + 5 + Math.round(sway * 0.3), 48 + by]], '#ff5c14', true);
    p.line(bx + 5, 40 + by, bx + 6 + Math.round(sway * 0.3), 47 + by, '#fff5a6', 1, true);

    // 胸口炽阳炎核
    p.setPart(SPRITE_PART.GLOW_FX);
    p.poly(
      [
        [bx + 0.5, 32 + by],
        [bx + 3, 35 + by],
        [bx + 0.5, 38 + by],
        [bx - 2, 35 + by],
      ],
      '#ffaa1a',
      true,
    );
    p.px(bx + 0.5, 35 + by, '#ffffff', true);

    // [4] 左后修长火袖臂（轻托一簇伴生灵火）
    p.setPart(SPRITE_PART.BACK_ARM);
    const lHandX = Math.max(8, bx - 12);
    const lHandY = isAtk ? 32 + by : 37 + by + Math.round(blaze * 1.0);
    p.poly(
      [
        [bx - 5, 31 + by],
        [lHandX, lHandY],
        [lHandX - 1, lHandY + 5],
        [bx - 7, lHandY + 7],
        [bx - 5, 38 + by],
      ],
      '#b81f0e',
    );
    p.poly(
      [
        [bx - 5, 31 + by],
        [lHandX + 1, lHandY],
        [lHandX, lHandY + 3.5],
        [bx - 7, lHandY + 5],
      ],
      '#ffad33',
      true,
    );
    drawWrappedHand64(p, lHandX, lHandY + 1, '#d98852', '#ffdfa8', '#fff8e0', SPRITE_PART.BACK_ARM);
    drawFlameWisp64(p, lHandX - 1, lHandY - 4 + Math.round(flicker), 2.2, SPRITE_PART.GLOW_FX);

    // [5] 东方炎灵少女颜（微光暖琥珀晶肌 + 炽红金眸 + 烈焰蓬松秀发 + 鎏金太阳火焰额饰！）
    drawKawaiiHead64(p, bx, headY, pose, {
      skinLight: '#fff9e6',
      skinMain: '#ffe3b3',
      skinShade: '#d98c57',
      lashColor: '#5c100a',
      irisDark: '#8c100c',
      irisMid: '#ff4814',
      irisGlow: '#fffab8',
      blushColor: '#ff7d52',
    });
    drawCleanAnimeHair64(p, bx, headY, {
      deep: '#78100a',
      dark: '#c9260e',
      mid: '#ff6e1a',
      light: '#ffd147',
      spec: '#fffce0',
      leftLockLen: 11,
      rightLockLen: 10,
      fluff: 1,
      bobFlare: true,
      sway,
    });
    // 精致鎏金日轮火焰额饰（小巧神圣、严控 y>=5！）
    p.setPart(SPRITE_PART.HEADWEAR);
    p.hline(bx - 5, headY - 8, 10, '#e6a82e');
    p.poly([[bx - 3, headY - 8], [bx, Math.max(5, headY - 12)], [bx + 3, headY - 8]], '#ff4814', true);
    p.poly([[bx - 1.5, headY - 8], [bx, Math.max(6, headY - 11)], [bx + 1.5, headY - 8]], '#fff28c', true);
    p.setPart(SPRITE_PART.GLOW_FX);
    p.px(bx, Math.max(6, headY - 10), '#ffffff', true);

    // [6] 右前优雅火袖臂 + 远程太阳火球召唤/发射（彻底贴合远程无限弹药设定！）
    p.setPart(SPRITE_PART.FRONT_ARM);
    const rHandX = isAtk && (f === 1 || f === 2) ? bx + 15 : isAtk && f === 0 ? bx + 10 : bx + 12;
    const rHandY = isAtk && f === 0 ? 31 + by : isAtk && (f === 1 || f === 2) ? 33 + by : 35 + by - Math.round(blaze * 0.8);
    p.poly(
      [
        [bx + 5, 31 + by],
        [rHandX, rHandY - 1],
        [rHandX - 1, rHandY + 4],
        [bx + 7, rHandY + 6],
        [bx + 5, 38 + by],
      ],
      '#cc280e',
    );
    p.poly(
      [
        [bx + 5, 31 + by],
        [rHandX, rHandY - 1],
        [rHandX - 2, rHandY + 3],
        [bx + 7, rHandY + 4],
      ],
      '#ffd147',
      true,
    );
    drawWrappedHand64(p, rHandX, rHandY, '#d98852', '#ffdfa8', '#fff8e0', SPRITE_PART.FRONT_ARM);

    // 远程火球与发射特效（严控 x<=59, y∈[5..66] 零裁切！）
    p.setPart(SPRITE_PART.WEAPON);
    if (isAtk && f === 0) {
      // 蓄力帧：掌前展开炙热日轮聚能火阵
      const orbX = Math.min(50, rHandX + 6);
      const orbY = rHandY - 1;
      drawHollowRing64(p, orbX, orbY, 6.2, 6.2, 0.78, '#d9220e', '#ffcf38', '#ffffff');
      drawRadiantStar64(p, orbX, orbY, 3, '#ff9c24', '#ffffff');
    } else if (isAtk && (f === 1 || f === 2)) {
      // 发射帧：向前激射出带炽烈尾焰与光环的「爆裂太阳火弹」
      const shotX = Math.min(55, rHandX + 12);
      const shotY = rHandY - 1;
      // 发射口赤金反冲光环
      drawHollowRing64(p, Math.min(46, rHandX + 4), shotY, 2.4, 6.2, 0.65, '#e63612', '#ffe052', '#ffffff');
      // 高速拖尾烈焰弹体
      p.setPart(SPRITE_PART.GLOW_FX);
      p.bezierRibbon([rHandX + 2, shotY], [Math.min(50, rHandX + 7), shotY], [shotX, shotY], 4.8, 3.6, '#e62e0e', true);
      p.bezierRibbon([rHandX + 3, shotY], [Math.min(51, rHandX + 8), shotY], [shotX, shotY], 2.8, 2.4, '#ffbf2e', true);
      p.ellipse(shotX, shotY, 3.8, 3.6, '#ff6614', true);
      p.ellipse(shotX + 0.3, shotY, 2.5, 2.4, '#ffe666', true);
      p.ellipse(shotX + 0.5, shotY, 1.3, 1.3, '#ffffff', true);
      drawSparkStar64(p, Math.min(59, shotX + 3), clampY64(shotY - 6, 5), 2, '#ffe878');
      drawSparkStar64(p, Math.min(58, shotX + 2), clampY64(shotY + 7, 5), 2, '#ff8524');
    } else {
      // 待机帧：掌前凌空悬浮一枚明艳燃烧的「太阳火球」+ 周身跳跃微火星（远程火球射手一眼辨识！）
      const orbX = Math.min(52, rHandX + 6);
      const orbY = rHandY - 2 + Math.round(blaze * 1.2);
      // 火球外焰尖舌
      p.setPart(SPRITE_PART.GLOW_FX);
      p.poly(
        [
          [orbX - 1, clampY64(orbY - 6.5, 5)],
          [orbX + 4.5, orbY],
          [orbX, orbY + 4.5],
          [orbX - 4.5, orbY],
        ],
        '#e6320e',
        true,
      );
      p.ellipse(orbX, orbY, 3.8, 3.8, '#ff7314', true);
      p.ellipse(orbX, orbY, 2.6, 2.6, '#ffdb4d', true);
      p.ellipse(orbX - 0.3, orbY - 0.3, 1.4, 1.4, '#ffffff', true);
      // 周身轻盈浮游星火点
      drawFlameWisp64(p, Math.max(6, bx - 18), clampY64(17 + by - Math.round(blaze * 1.5), 6), 1.5);
      drawSparkStar64(p, Math.min(57, orbX + 5), clampY64(orbY - 5, 5), 1, '#fff5a6');
      drawSparkStar64(p, Math.min(55, bx + 16), clampY64(51 + by + Math.round(flicker), 6), 1, '#ff9c24');
    }
  },
};
