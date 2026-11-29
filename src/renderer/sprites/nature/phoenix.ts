/**
 * 8. 炽焰不死鸟（翠岚灵境 T4-A · 2×2 飞行 · 先攻 + 火抗 + 直线三格全额穿透火息 + 浴火重生）
 * v7 彻底摆脱“橙红窄身小鸡 + 头顶红尖帽”！重铸全新「蓬莱涅槃 · 七彩流火东方神凰 / 朱雀」：
 * - 100% 独立于天鹰与赤雷巨鹏的高贵「东方天鹅神凰 S 形身姿」：
 *   - 曼妙优雅的双侧「烈火莲华对称大凤翼」（深绯紫暗羽 → 炽朱红覆羽 → 熔金白热圆润阶梯羽梢），两翼正中开阔 V 形天幕；
 *   - 修长曲线 S 弯金焰玉凤颈居中偏右优雅挺立，托起精巧绝美的「三翎金冠朱雀凤首 + 琉璃碧蓝神凰明眸 + 秀气金喙」；
 *   - 下方如五色孔雀屏风般垂飘的「3 条宽幅波浪流火长尾羽」，尾端镶嵌璀璨「翡翠琉璃蓝×金环白心凤凰翎眼」；
 *   - 攻击演出凤翼燃爆金辉，口吐「螺旋翻卷多舌熔金白核涅槃烈焰吐息」（全帧 0 边界裁切！）。
 */

import { SPRITE_PART, type HdPixelPainter } from '../../hdPixelEngine';
import type { RigPose, SpriteRigSpec } from '../../voxelSprites';
import {
  drawFeatheredWing64,
  drawHollowRing64,
  drawRadiantStar64,
  drawSparkStar64,
  HD_NATURE_BASE,
} from './helpers';

export const HD_NATURE_PHOENIX_SPEC: SpriteRigSpec = {
  ...HD_NATURE_BASE,
  backdropTop: '#1c050a',
  backdropBottom: '#47120a',
  backdropGlow: '#ff9d2e',
  avatarCrop: { x: 16, y: 4, size: 36 },
  portraitCrop: { x: 1, y: 1, w: 62, h: 69 },
  hdDraw: (p: HdPixelPainter, pose: RigPose) => {
    const isAtk = pose.state === 'attack';
    const isMove = pose.state === 'move';
    const isHit = pose.state === 'hit';
    const f = pose.frame;
    const phase = pose.phase * Math.PI * 2;

    const bx = isAtk && (f === 1 || f === 2) ? 27 : isHit ? 26 : Math.round(29 + pose.leanX * 0.6);
    const by = isMove
      ? [-2, 1, 2, -1][f % 4]
      : Math.round(Math.sin(phase) * 1.4 + pose.breathY * 0.7);
    const flap = isMove
      ? [-4, 6, 3, -3][f % 4]
      : isAtk && f === 0
        ? -4
        : isAtk && (f === 1 || f === 2)
          ? 6
          : Math.round(Math.sin(phase) * 3.0);
    const tw = Math.round(Math.sin(phase) * 2.0 + pose.flutter * 2.0);

    // [1] 后景绝杀辨识度：3 条宽幅波浪绸缎般「五色流火神凰长尾羽 + 翡翠琉璃蓝凤凰翎眼」！！
    p.setPart(SPRITE_PART.BACK_ACC);
    const tailSpecs: Array<{ c1x: number; c1y: number; ex: number; ey: number; w: number }> = [
      { c1x: bx - 14, c1y: 49 + by, ex: Math.max(6, bx - 22 + Math.round(tw * 0.5)), ey: Math.min(62, 57 + by), w: 4.8 },
      { c1x: bx - 8, c1y: 55 + by, ex: Math.max(12, bx - 12 + tw), ey: Math.min(65, 64 + by), w: 5.2 },
      { c1x: bx + 2, c1y: 56 + by, ex: Math.min(48, bx + 4 + tw), ey: Math.min(65, 64 + by), w: 4.8 },
    ];
    for (const t of tailSpecs) {
      p.bezierRibbon([bx - 3, 44 + by], [t.c1x, t.c1y], [t.ex, t.ey], t.w, 2.2, '#8c1222');
      p.bezierRibbon([bx - 3, 44 + by], [t.c1x + 1, t.c1y - 1], [t.ex, t.ey], t.w * 0.62, 1.3, '#ff6614', true);
      p.bezierRibbon([bx - 2, 44 + by], [t.c1x + 1, t.c1y - 1], [t.ex, t.ey - 1], t.w * 0.28, 0.8, '#ffe866', true);
      // 华美无比的「金环×翠蓝琉璃凤凰孔雀翎眼」（红金神凰绝美点睛！）
      p.setPart(SPRITE_PART.GLOW_FX);
      p.ellipse(t.ex, t.ey, 3.0, 2.5, '#ffe052', true);
      p.ellipse(t.ex, t.ey, 1.9, 1.5, '#18c4d9', true);
      p.px(t.ex, t.ey, '#ffffff', true);
      p.setPart(SPRITE_PART.BACK_ACC);
    }

    // [2] 华美绝伦「双侧烈火莲华对称大凤翼」（左翼高雅大展 + 右翼优雅舒扬，正中为修长天鹅凤颈让出绝对净空！）
    drawFeatheredWing64(p, bx - 5, 34 + by, -1, 24, 24, flap, {
      deep: '#6b0c22',
      mid: '#e63214',
      light: '#ff9d24',
      tip: '#fff5a6',
      ridge: '#ffe866',
    }, true);
    drawFeatheredWing64(p, bx + 5, 36 + by, 1, 21, 18, Math.round(flap * 0.8), {
      deep: '#6b0c22',
      mid: '#d92b14',
      light: '#ff8c1a',
      tip: '#ffe878',
      ridge: '#fff299',
    }, true);

    // [3] 曼妙修长流线神凰躯干（朱红炽羽 + 熔金波纹凤胸 + 轻盈收拢的优雅鎏金凤爪）
    p.setPart(SPRITE_PART.TORSO);
    p.ellipse(bx - 1, 41 + by, 9.2, 9.6, '#8c121e');
    p.ellipse(bx, 40 + by, 7.6, 8.2, '#eb3e14');
    // 高贵流金凤羽胸鳞
    p.ellipse(bx + 1.5, 40 + by, 5.8, 7.0, '#ff9d24');
    p.ellipse(bx + 2, 38.5 + by, 4.0, 5.0, '#ffe866', true);
    p.hline(bx, 37 + by, 5, '#fff8bd', true);
    p.hline(bx, 41 + by, 5, '#ffd147');

    // 精致纤雅收拢的黄金双凤爪（不再拖沓笨重！）
    p.setPart(SPRITE_PART.LEGS);
    const fx = bx + 3 + (isAtk ? 3 : 0);
    const fy = Math.min(58, 53 + by + (isAtk ? -3 : 0));
    p.line(bx + 2, 47 + by, fx, fy, '#e69d1c', 2);
    p.line(fx, fy, fx + 4, fy + 1, '#ffe878', 2);
    p.line(fx, fy, fx + 2, fy + 4, '#ffcf40', 1);
    p.line(fx, fy, fx - 3, fy + 3, '#d98a1c', 1);

    // [4] 绝美核心：修长优美「天鹅 S 弯金焰玉凤颈 + 精巧朱雀凤首 + 三缕流火长凤冠 + 琉璃碧蓝神凰明眸」！！
    const hx = bx + 5 + (isAtk && (f === 1 || f === 2) ? 3 : 0);
    const hy = Math.max(15, 20 + by + (isAtk && f === 0 ? -1 : 0));
    p.setPart(SPRITE_PART.NECK_HEAD);
    // 优雅 S 形弧度天鹅长颈（区别于老鹰短粗颈的凤凰最高辨识特征！）
    p.bezierRibbon([bx + 1, 35 + by], [bx - 2, 26 + by], [hx - 1, hy + 2], 6.4, 4.4, '#b81c18');
    p.bezierRibbon([bx + 2, 34 + by], [bx - 1, 26 + by], [hx, hy + 2], 4.2, 2.8, '#ff731a');
    p.bezierRibbon([bx + 3, 34 + by], [bx, 26 + by], [hx + 1, hy + 2], 1.8, 1.2, '#fff08a', true);

    // 三缕如绸缎般向后优雅卷扬的「熔金流火长凤冠翎」（带垂端金珠火花，严控 y>=5！）
    p.setPart(SPRITE_PART.HEADWEAR);
    p.bezierRibbon([hx - 2, hy - 4], [hx - 10, Math.max(5, hy - 10)], [hx - 17, Math.max(7, hy - 6 + Math.round(tw * 0.4))], 2.8, 0.8, '#e62e14', true);
    p.bezierRibbon([hx - 2, hy - 4], [hx - 9, Math.max(6, hy - 9)], [hx - 16, Math.max(8, hy - 6 + Math.round(tw * 0.4))], 1.3, 0.6, '#ffe866', true);
    p.bezierRibbon([hx, hy - 5], [hx - 6, Math.max(5, hy - 12)], [hx - 12, Math.max(5, hy - 11)], 2.4, 0.7, '#ffae24', true);
    p.bezierRibbon([hx, hy - 5], [hx - 5, Math.max(5, hy - 11)], [hx - 11, Math.max(5, hy - 11)], 1.0, 0.5, '#ffffff', true);
    p.setPart(SPRITE_PART.GLOW_FX);
    p.px(hx - 17, Math.max(7, hy - 6 + Math.round(tw * 0.4)), '#ffe866', true);
    p.px(hx - 12, Math.max(5, hy - 11), '#ffffff', true);

    // 精巧秀美「朱雀玉凤首 + 优雅流金凤喙 + 璀璨琉璃碧蓝神凰瞳！」
    p.setPart(SPRITE_PART.NECK_HEAD);
    p.ellipse(hx, hy, 6.4, 5.4, '#c92614');
    p.ellipse(hx + 0.6, hy - 0.5, 5.0, 4.2, '#ff881a');
    p.ellipse(hx + 1, hy - 1.5, 3.2, 2.2, '#ffe878', true);
    // 优雅纤长鎏金凤喙（不画粗钩鹰喙，彰显仙凰清贵！）
    p.poly([[hx + 4, hy - 2], [Math.min(56, hx + 12), hy], [Math.min(54, hx + 10), hy + 3], [hx + 4, hy + 3]], '#e69d18');
    p.poly([[hx + 4, hy - 2], [Math.min(55, hx + 11), hy], [hx + 4, hy + 2]], '#fff285');
    p.line(hx + 5, hy - 2, Math.min(55, hx + 11), hy, '#ffffff', 1);
    // 高贵绝美「琉璃青蓝凤凰明眸」（红金配青蓝眸，瞬间仙气爆表！）
    p.setPart(SPRITE_PART.FACE_FEATURES);
    p.line(hx - 1, hy - 2, hx + 5, hy - 2, '#590c14', 1);
    p.rect(hx + 1, hy - 1, 3, 2, '#102940');
    p.setPart(SPRITE_PART.GLOW_FX);
    p.rect(hx + 1, hy - 1, 3, 2, '#38e8ff', true);
    p.px(hx + 1, hy - 1, '#ffffff', true);

    // [5] 攻击演出：凤口聚蓄涅槃太阳核 → 喷涌「螺旋翻卷多舌三格穿透涅槃烈焰吐息」（严格 x<=59！）
    if (isAtk && f === 0) {
      const fx2 = Math.min(52, hx + 11);
      const fy2 = hy + 1;
      drawHollowRing64(p, fx2, fy2, 5.0, 5.0, 0.72, '#ff3b14', '#ffe052', '#ffffff');
      drawRadiantStar64(p, fx2, fy2, 3, '#ffe866', '#ffffff');
    } else if (isAtk && (f === 1 || f === 2)) {
      p.setPart(SPRITE_PART.GLOW_FX);
      const sx = hx + 9;
      const sy = hy + 1;
      // 狂涌多舌涅槃烈焰吐息（上卷赤金舌 + 主干白炽火柱 + 下卷烈焰舌 + 飞溅金火星！）
      p.bezierRibbon([sx, sy], [sx + 7, sy - 6], [58, Math.max(7, sy - 10)], 3.8, 1.0, '#e62e12', true);
      p.bezierRibbon([sx + 1, sy], [sx + 7, sy - 5], [57, Math.max(8, sy - 9)], 1.8, 0.6, '#ffcf38', true);
      p.bezierRibbon([sx, sy], [sx + 9, sy + 1], [59, sy + 1], 4.8, 2.2, '#ff5914', true);
      p.bezierRibbon([sx + 1, sy], [sx + 9, sy + 1], [58, sy + 1], 2.5, 1.0, '#fff5a6', true);
      p.line(sx + 2, sy, 57, sy + 1, '#ffffff', 1, true);
      p.bezierRibbon([sx, sy + 1], [sx + 7, sy + 7], [58, Math.min(52, sy + 12)], 3.8, 1.0, '#d92612', true);
      p.bezierRibbon([sx + 1, sy + 1], [sx + 7, sy + 6], [57, Math.min(51, sy + 11)], 1.8, 0.6, '#ffae24', true);
      drawRadiantStar64(p, 56, sy + 1, 3, '#ffe866', '#ffffff');
      drawSparkStar64(p, 57, Math.max(6, sy - 11), 2, '#ffe878');
      drawSparkStar64(p, 57, Math.min(56, sy + 12), 2, '#ff7b29');
    } else {
      // 翼尖漂浮的涅槃流火星屑
      drawSparkStar64(p, Math.max(5, bx - 24), Math.max(7, 15 + by + flap), 2, '#ffe878');
      drawSparkStar64(p, Math.min(57, bx + 22), Math.max(10, 26 + by + flap), 1, '#fff5a6');
    }
  },
};
