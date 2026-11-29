/**
 * 召唤元素 1. 青岚风灵（自然 3 阶 · 1×1 飞行 · 元素体质）
 * v5 彻底告别“白菱形头十字架甜筒”！重铸空灵绝美「苍岚御风元素灵姬」：
 * - 3/4 侧身轻盈凌空风精灵颜（微透清蓝玉肌 + 璀璨苍碧风瞳）+ 向左后方狂舞如云浪的「银青×雪白流风长发」；
 * - 优雅鎏金双羽风神额饰 + 青白轻盈流风纱衣与胸心翡翠勾玉风核；
 * - 下半身自然 S 形大弧度弯曲盘旋而下的「半透明青白疾风大龙卷尾」，环绕飞舞的山林翠竹灵叶；
 * - 右手挥斩凝聚的「苍青白炽真空风刃弧」（全帧 0 边界裁切！）。
 */

import {
  drawCleanAnimeHair64,
  drawKawaiiHead64,
  drawSlashArc64,
  SPRITE_PART,
  type HdPixelPainter,
} from '../../../hdPixelEngine';
import type { RigPose, SpriteRigSpec } from '../../../voxelSprites';
import {
  drawHollowRing64,
  drawSparkStar64,
  drawSpiritLeaf64,
  drawWindRibbon64,
  HD_NATURE_BASE,
} from '../helpers';

export const HD_NATURE_AIR_ELEM_SPEC: SpriteRigSpec = {
  ...HD_NATURE_BASE,
  backdropTop: '#071b24',
  backdropBottom: '#133d4a',
  backdropGlow: '#9cf7ff',
  avatarCrop: { x: 13, y: 4, size: 37 },
  portraitCrop: { x: 2, y: 2, w: 60, h: 66 },
  hdDraw: (p: HdPixelPainter, pose: RigPose) => {
    const isAtk = pose.state === 'attack';
    const isMove = pose.state === 'move';
    const isHit = pose.state === 'hit';
    const f = pose.frame;
    const phase = pose.phase * Math.PI * 2;
    const spin = Math.round(Math.sin(phase * 2) * 2.2);

    const bx = isAtk && (f === 1 || f === 2) ? 27 : isHit ? 27 : Math.round(29 + pose.leanX * 0.8);
    const by = Math.max(-1, Math.round(Math.sin(phase) * 1.6) + (isMove ? -1 : 0));
    const sway = Math.sin(phase) * 1.8 + pose.flutter * 2.0 + (isMove ? -2.2 : 0);
    const headY = 23 + by;

    // [1] 后景：向左后方狂舞飞扬的「云浪银青流风长发尾」+ 飘逸风神羽带！
    p.setPart(SPRITE_PART.BACK_HAIR);
    p.bezierRibbon([bx - 4, headY - 3], [Math.max(5, bx - 17), headY - 1 + Math.round(sway * 0.4)], [Math.max(4, bx - 22), headY + 11 + Math.round(sway)], 6.4, 1.4, '#1b7a96');
    p.bezierRibbon([bx - 4, headY - 2], [Math.max(6, bx - 16), headY + Math.round(sway * 0.4)], [Math.max(5, bx - 20), headY + 10 + Math.round(sway)], 3.8, 1.0, '#78ecfa');
    p.bezierRibbon([bx - 5, headY - 2], [Math.max(7, bx - 14), headY + Math.round(sway * 0.3)], [Math.max(6, bx - 18), headY + 8 + Math.round(sway)], 1.6, 0.6, '#e6ffff', true);
    p.bezierRibbon([bx - 5, headY + 3], [Math.max(6, bx - 15), headY + 10], [Math.max(5, bx - 19), headY + 19 + Math.round(sway * 0.6)], 4.2, 1.0, '#2ea8c4');
    p.bezierRibbon([bx + 6, headY], [bx + 12, headY + 7], [bx + 10 - Math.round(sway * 0.3), headY + 16], 3.4, 0.9, '#5ce0eb');

    // [2] 下半身：灵动 S 形弯曲盘旋的「苍青雪白疾风大龙卷尾」（告别僵硬垂直锥筒！）
    p.setPart(SPRITE_PART.LEGS);
    const tailTipX = Math.max(12, bx - 6 + Math.round(Math.sin(phase) * 2.8));
    p.bezierRibbon([bx, 41 + by], [bx + 7 - spin, 52 + by], [tailTipX, 65], 12.2, 2.2, '#0e4c66');
    p.bezierRibbon([bx + 1, 41 + by], [bx + 6 - spin, 52 + by], [tailTipX + 1, 64], 8.4, 1.5, '#2db3cf');
    p.bezierRibbon([bx + 1, 42 + by], [bx + 5 - spin, 51 + by], [tailTipX + 2, 62], 4.2, 0.9, '#b8ffff', true);
    // 盘绕龙卷斜向升腾的双层透明风带
    drawWindRibbon64(p, [Math.max(5, bx - 13), 46 + by], [bx + 2, 51 + by], [Math.min(55, bx + 14), 43 + by], '#24a8c4', '#e6ffff', '#ffffff', 2.4, 0.9, true);
    drawWindRibbon64(p, [Math.max(7, bx - 10), 56 + by], [bx + 1, 60 + by], [Math.min(52, bx + 11), 53 + by], '#47d9e8', '#ffffff', undefined, 1.8, 0.7, true);

    // [3] 上半身：轻灵飘逸「青白流风神灵纱衣 + 鎏金轻羽领口 + 胸心翡翠风眼勾玉」！
    p.setPart(SPRITE_PART.TORSO);
    p.poly([[bx - 6.5, 33 + by], [bx + 6.5, 33 + by], [bx + 6, 42 + by], [bx - 6, 42 + by]], '#186b85');
    p.poly([[bx - 5.5, 33 + by], [bx + 5.5, 33 + by], [bx + 5, 41 + by], [bx - 5, 41 + by]], '#7cf2fa');
    p.poly([[bx - 4, 34 + by], [bx + 4, 34 + by], [bx + 3, 40 + by], [bx - 3, 40 + by]], '#e6ffff');
    // 飘逸微扬的鎏金双翼轻肩饰与腰环
    p.setPart(SPRITE_PART.APRON_WAIST);
    p.hline(bx - 6, 40 + by, 13, '#e6b83c');
    p.hline(bx - 5, 41 + by, 11, '#fff5a6');
    p.setPart(SPRITE_PART.GLOW_FX);
    p.poly([[bx, 34 + by], [bx + 3, 37 + by], [bx, 40 + by], [bx - 3, 37 + by]], '#30e8b8', true);
    p.px(bx, 37 + by, '#ffffff', true);

    // [4] 左手轻扬牵引流风气带
    p.setPart(SPRITE_PART.BACK_ARM);
    const lHandX = Math.max(8, bx - 14);
    const lHandY = isAtk ? 34 + by : 39 + by + Math.round(Math.sin(phase) * 1.2);
    p.bezierRibbon([bx - 6, 34 + by], [bx - 11, 36 + by], [lHandX, lHandY], 3.0, 1.4, '#8cf5ff');
    drawWindRibbon64(p, [lHandX, lHandY], [Math.max(4, lHandX - 5), lHandY - 8], [Math.max(5, lHandX + 2), lHandY - 14], '#38c9e0', '#e6ffff', '#ffffff', 1.6, 0.6, true);

    // [5] 空灵绝美御风元素灵颜 + 璀璨翡翠青神眸 + 银青飘逸空气刘海 + 鎏金双羽风神额冠！
    drawKawaiiHead64(p, bx, headY, pose, {
      skinLight: '#f2ffff',
      skinMain: '#d4f7fc',
      skinShade: '#8cccd9',
      lashColor: '#0e3c4d',
      irisDark: '#0c6b66',
      irisMid: '#24e0c8',
      irisGlow: '#e6ffff',
      blushColor: '#8cf0e8',
    });
    drawCleanAnimeHair64(p, bx, headY, {
      deep: '#14617a',
      dark: '#289cb8',
      mid: '#78eaf2',
      light: '#d1ffff',
      spec: '#ffffff',
      leftLockLen: 11,
      rightLockLen: 10,
      fluff: 1,
      bobFlare: true,
      sway,
    });
    // 清雅高贵「鎏金双翼风神额饰」（严控 y>=5 零顶部裁切！）
    p.setPart(SPRITE_PART.HEADWEAR);
    p.hline(bx - 6, headY - 8, 12, '#e6b23c');
    p.poly([[bx - 6, headY - 8], [bx - 13, Math.max(5, headY - 13)], [bx - 9, headY - 6]], '#c9f8ff', true);
    p.poly([[bx + 6, headY - 8], [bx + 13, Math.max(5, headY - 13)], [bx + 9, headY - 6]], '#e6ffff', true);
    p.setPart(SPRITE_PART.GLOW_FX);
    p.px(bx, headY - 9, '#6ef5d8', true);

    // [6] 右手凝结「新月流风双风刃」+ 飞舞山林翠竹灵叶（严格 x<=59 零裁切！）
    p.setPart(SPRITE_PART.FRONT_ARM);
    const rHandX = isAtk && (f === 1 || f === 2) ? bx + 16 : bx + 13;
    const rHandY = isAtk && f === 0 ? 31 + by : isAtk && (f === 1 || f === 2) ? 34 + by : 37 + by;
    p.bezierRibbon([bx + 6, 34 + by], [bx + 11, 35 + by], [rHandX, rHandY], 3.2, 1.5, '#aefaff');

    p.setPart(SPRITE_PART.WEAPON);
    if (isAtk && f === 0) {
      drawHollowRing64(p, Math.min(53, rHandX + 4), rHandY - 2, 6.2, 6.2, 0.78, '#1cb8c9', '#c9ffff', '#ffffff');
    } else if (isAtk && (f === 1 || f === 2)) {
      drawSlashArc64(p, Math.min(47, rHandX + 1), rHandY, 11, 14, -1.2, 1.05, '#149ec2', '#9cf7ff', '#ffffff');
      drawSlashArc64(p, Math.min(50, rHandX + 4), rHandY, 8, 12, -1.0, 0.9, '#30e8b8', '#e6ffff', '#ffffff');
      drawSparkStar64(p, 57, rHandY - 10, 2, '#ffffff');
      drawSparkStar64(p, 57, rHandY + 9, 2, '#7ef5d8');
    } else {
      // 待机掌心旋舞半月苍风刃
      drawSlashArc64(p, Math.min(51, rHandX + 4), rHandY - 1, 6, 8, -1.2, 1.1, '#28b8cf', '#c9ffff', '#ffffff');
    }

    // 环绕周身飞舞的 3 片自然翠绿灵叶
    drawSpiritLeaf64(p, Math.max(5, bx - 18 + spin), 49 + by, 1, -1, '#126342', '#4ee096', '#d6ffea', true);
    drawSpiritLeaf64(p, Math.min(57, bx + 17 - spin), 17 + by, -1, 1, '#126342', '#5ef0a6', '#e6fff2', true);
    drawSpiritLeaf64(p, Math.min(55, bx + 13 + spin), 56 + by, 1, 0.5, '#126342', '#38c982', '#b8ffd6', true);
  },
};
