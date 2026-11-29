/**
 * 6. 苍岚天鹰（翠岚灵境 T3-A · 2×2 飞行 · 无限反击）
 * v7 彻底摆脱赤雷巨鹏换皮与“头顶尖角圣诞帽”！重铸全新「苍穹展翅霸主 · 雪首金爪海东青神鹰」：
 * - 全新雄壮 3/4 正侧大展翅构图：双翼采用圆润三层阶梯飞羽向左右两侧宏伟舒展（左翼高展、右翼低舒），
 *   在双翼之间为高昂纯白鹰首留出开阔纯净的天幕负空间，1000% 彻底告别翅膀贴头帽！
 * - 丰满雪白鎏金羽胸 + 宽大折扇形苍蓝白边鹰尾羽 + 覆羽腿裤屈膝黄金钢钩双巨爪；
 * - 饱满霸气纯白海东青鹰首（飘逸苍青双冠羽 + 4×3 炯炯黄金神鹰大眸 + 雕塑级弯钩金喙）！
 */

import { drawSlashArc64, SPRITE_PART, type HdPixelPainter } from '../../hdPixelEngine';
import type { RigPose, SpriteRigSpec } from '../../voxelSprites';
import {
  drawFeatheredWing64,
  drawSparkStar64,
  drawWindRibbon64,
  HD_NATURE_BASE,
} from './helpers';

export const HD_NATURE_SKY_EAGLE_SPEC: SpriteRigSpec = {
  ...HD_NATURE_BASE,
  backdropTop: '#081829',
  backdropBottom: '#163c59',
  backdropGlow: '#7ef0ff',
  avatarCrop: { x: 16, y: 4, size: 36 },
  portraitCrop: { x: 1, y: 1, w: 62, h: 69 },
  hdDraw: (p: HdPixelPainter, pose: RigPose) => {
    const isAtk = pose.state === 'attack';
    const isMove = pose.state === 'move';
    const isHit = pose.state === 'hit';
    const f = pose.frame;
    const phase = pose.phase * Math.PI * 2;

    const bx = isAtk && (f === 1 || f === 2) ? 28 : isHit ? 27 : Math.round(30 + pose.leanX * 0.7);
    const by = isMove
      ? [-2, 1, 2, -1][f % 4]
      : Math.round(Math.sin(phase) * 1.6 + pose.breathY * 0.8);
    const flap = isMove
      ? [-5, 7, 3, -4][f % 4]
      : isAtk && f === 0
        ? -5
        : isAtk && (f === 1 || f === 2)
          ? 7
          : Math.round(Math.sin(phase) * 3.4);
    const tw = Math.round(pose.flutter * 1.8);

    // [1] 后景：展开如折扇的「苍蓝雪缘神鹰宽大扇形尾羽」（沉稳压底、层次分明！）
    p.setPart(SPRITE_PART.BACK_ACC);
    p.poly(
      [
        [bx - 7, 45 + by],
        [bx + 4, 46 + by],
        [bx + 10 + tw, 60 + by],
        [bx + 2 + tw, 64 + by],
        [bx - 8 + tw, 64 + by],
        [bx - 16 + tw, 59 + by],
      ],
      '#0b2c4d',
    );
    p.poly(
      [
        [bx - 6, 46 + by],
        [bx + 3, 47 + by],
        [bx + 8 + tw, 59 + by],
        [bx + 1 + tw, 62 + by],
        [bx - 7 + tw, 62 + by],
        [bx - 13 + tw, 58 + by],
      ],
      '#1e70ad',
    );
    // 清晰扇形尾羽分隔缝与雪白尾羽宽边
    p.line(bx - 3, 48 + by, bx - 7 + tw, 62 + by, '#0b2c4d', 1);
    p.line(bx, 48 + by, bx + 1 + tw, 62 + by, '#0b2c4d', 1);
    p.line(bx - 13 + tw, 58 + by, bx - 7 + tw, 62 + by, '#dff8ff', 2);
    p.line(bx - 7 + tw, 62 + by, bx + 2 + tw, 62 + by, '#ffffff', 2);
    p.line(bx + 2 + tw, 62 + by, bx + 8 + tw, 59 + by, '#dff8ff', 2);

    // [2] 宏伟双翼：左翼高拱大展、右翼偏外低舒（头顶与右翼拉开 8px+ 纯净负空间，彻底杜绝头顶圣诞帽！）
    // 左主巨翼（向左上高雅圆拱大展，三层孔雀蓝→碧空青→霜雪白圆润阶梯飞羽！）
    drawFeatheredWing64(p, bx - 5, 34 + by, -1, 24, 24, flap, {
      deep: '#0c3157',
      mid: '#1f7ab8',
      light: '#64d8f7',
      tip: '#ffffff',
      ridge: '#ffe478',
    }, false);
    // 右副巨翼（锚定于右肩偏下，向右外侧舒展昂扬，既宏伟对称又为鹰首留出清晰天幕净空！）
    drawFeatheredWing64(p, bx + 6, 38 + by, 1, 22, 16, Math.round(flap * 0.75), {
      deep: '#0c3157',
      mid: '#1c6ca6',
      light: '#52c8ed',
      tip: '#e6fbff',
      ridge: '#ffe078',
    }, false);

    // [3] 雄壮饱满「雪白鎏金羽胸 + 苍蓝肩背」猛禽躯干（立体胸腹曲线，告别瘦鸡身！）
    p.setPart(SPRITE_PART.TORSO);
    p.ellipse(bx, 41 + by, 10.6, 11.4, '#144c7a');
    p.ellipse(bx + 0.5, 40 + by, 9.0, 10.0, '#2688c4');
    // 高耸蓬松的雪白神鹰羽胸甲（叠层羽鳞高光！）
    p.ellipse(bx + 2, 41 + by, 7.6, 9.2, '#d1eaf7');
    p.ellipse(bx + 2.5, 39.5 + by, 6.2, 7.6, '#ffffff');
    p.hline(bx - 1, 36 + by, 7, '#ffe478');
    p.hline(bx, 40 + by, 6, '#e6f7ff');
    p.hline(bx + 1, 44 + by, 5, '#b8dcf0');
    // 颈胸间一圈威武鎏金青羽项环
    p.bezierRibbon([bx - 6, 32 + by], [bx + 2, 35 + by], [bx + 8, 32 + by], 2.2, 2.0, '#e6b23a');
    p.px(bx + 2, 34 + by, '#7ef0ff', true);

    // [4] 粗壮雪白覆羽腿裤 + 屈膝收紧的对称「黄金钢钩神鹰双巨爪」！
    p.setPart(SPRITE_PART.LEGS);
    const talonFwd = isAtk && (f === 1 || f === 2) ? 6 : isMove ? 3 : 0;
    const talonLift = isAtk && (f === 1 || f === 2) ? -6 : isMove ? -3 : 0;
    // 左（后侧）鹰爪
    const lx = bx - 5 + Math.round(talonFwd * 0.5);
    const ly = Math.min(62, 56 + by + talonLift);
    p.ellipse(bx - 5, 49 + by, 4.2, 4.4, '#b8dcf0');
    p.line(bx - 5, 51 + by, lx, ly, '#c98818', 3);
    p.line(lx, ly, lx + 5, ly + 1, '#ffe066', 2);
    p.line(lx, ly, lx + 3, ly + 4, '#e6a824', 2);
    p.line(lx, ly, lx - 4, ly + 3, '#c98818', 2);
    p.px(lx + 5, ly + 1, '#ffffff', true);
    // 右（前侧）主力黄金神鹰巨爪
    const rx = bx + 6 + talonFwd;
    const ry = Math.min(63, 57 + by + talonLift);
    p.ellipse(bx + 5, 49 + by, 4.6, 4.8, '#ffffff');
    p.line(bx + 5, 51 + by, rx, ry, '#d9961c', 4);
    p.line(bx + 6, 51 + by, rx, ry - 1, '#fff299', 1);
    p.line(rx, ry, Math.min(58, rx + 6), ry - 1, '#ffe878', 2);
    p.line(rx, ry, Math.min(58, rx + 6), ry + 3, '#ffd147', 2);
    p.line(rx, ry + 1, rx + 2, Math.min(65, ry + 5), '#e6a824', 2);
    p.line(rx - 1, ry + 1, rx - 4, ry + 4, '#c98818', 2);
    p.px(Math.min(58, rx + 6), ry - 1, '#ffffff', true);
    p.px(Math.min(58, rx + 6), ry + 3, '#ffffff', true);

    // [5] 独立高昂于双翼上方净空的「纯白雪首海东青鹰王首 + 飘逸苍青冠翎 + 4×3 璀璨金眸 + 雕塑弯钩金喙！」
    const hx = bx + 3 + (isAtk && (f === 1 || f === 2) ? 3 : 0);
    const hy = Math.max(15, 22 + by + (isAtk && f === 0 ? -1 : 0));
    p.setPart(SPRITE_PART.NECK_HEAD);
    // 雄健厚实的雪白猛禽颈肩覆羽（上窄下阔自然汇入胸羽，绝不细长直筒！）
    p.bezierRibbon([bx + 1, 35 + by], [bx + 2, 28 + by], [hx - 1, hy + 2], 11.4, 7.2, '#b8d9eb');
    p.bezierRibbon([bx + 2, 35 + by], [bx + 3, 28 + by], [hx, hy + 2], 8.2, 5.4, '#ffffff');

    // 两缕灵动俊逸的后掠神鹰短冠羽（利落收束于脑后，与左翼尖之间留出纯净天幕呼吸感！）
    p.setPart(SPRITE_PART.HEADWEAR);
    p.bezierRibbon([hx - 4, hy - 5], [hx - 9, Math.max(8, hy - 8)], [hx - 12, hy - 5], 2.8, 0.8, '#1f82bd');
    p.bezierRibbon([hx - 4, hy - 5], [hx - 8, Math.max(9, hy - 7)], [hx - 11, hy - 5], 1.3, 0.5, '#d9f8ff', true);
    p.bezierRibbon([hx - 1, hy - 6], [hx - 6, Math.max(7, hy - 10)], [hx - 9, Math.max(8, hy - 8)], 2.0, 0.7, '#ffe478');

    // 饱满俊朗的大比例纯白鹰首（高雅圆颅，告别窄条鸟头！）
    p.setPart(SPRITE_PART.NECK_HEAD);
    p.ellipse(hx, hy, 7.8, 6.8, '#b2d4e8');
    p.ellipse(hx + 0.8, hy - 0.6, 6.4, 5.6, '#ffffff');
    // 优雅锐利的「雕塑级弯钩黄金鹰喙」（上喙饱满微弯 + 寒光喙脊 + 威严下喙！）
    p.poly(
      [
        [hx + 5, hy - 3],
        [hx + 12, hy - 2],
        [hx + 16, hy + 2],
        [hx + 14, hy + 6],
        [hx + 10, hy + 2],
        [hx + 5, hy + 2],
      ],
      '#9e5e10',
    );
    p.poly(
      [
        [hx + 5, hy - 3],
        [hx + 11, hy - 2],
        [hx + 15, hy + 2],
        [hx + 13, hy + 5],
        [hx + 10, hy + 1],
        [hx + 5, hy + 1],
      ],
      '#ffd147',
    );
    p.line(hx + 6, hy - 3, hx + 12, hy - 1, '#ffffff', 1);
    const beakDrop = isAtk ? 3 : 1;
    p.poly([[hx + 5, hy + 2], [hx + 10, hy + 2 + beakDrop], [hx + 5, hy + 4 + beakDrop]], '#b87618');

    // 威严压眉 + 炯炯 4×3 黄金神鹰大眸（带晶亮白高光，神采奕奕！）
    p.setPart(SPRITE_PART.FACE_FEATURES);
    p.line(hx - 1, hy - 4, hx + 6, hy - 2, '#10314d', 2);
    p.rect(hx + 1, hy - 2, 4, 3, '#102940');
    p.setPart(SPRITE_PART.GLOW_FX);
    p.rect(hx + 2, hy - 2, 3, 2, '#ffe040', true);
    p.px(hx + 2, hy - 2, '#ffffff', true);

    // [6] 翼下轻盈苍岚旋风尾迹 + 攻击双爪疾风撕裂刃（不遮挡鹰首净空，严格 x<=59 零裁切！）
    drawWindRibbon64(
      p,
      [Math.max(4, bx - 22), Math.min(58, 49 + by + Math.round(flap * 0.3))],
      [bx - 13, Math.min(61, 56 + by)],
      [bx - 4, Math.min(62, 57 + by)],
      '#38c2eb',
      '#e6ffff',
      '#ffffff',
      1.5,
      0.6,
      true,
    );
    if (isAtk && f === 0) {
      drawSparkStar64(p, Math.min(57, hx + 13), hy + 1, 2, '#ffe878');
      drawSparkStar64(p, Math.min(57, rx + 5), ry, 2, '#7ef0ff');
    } else if (isAtk && (f === 1 || f === 2)) {
      drawSlashArc64(p, 46, 40, 10, 14, -1.15, 1.0, '#1a96d4', '#8cf0ff', '#ffffff');
      drawSlashArc64(p, 49, 42, 8, 12, -1.0, 0.9, '#e6b23a', '#ffe878', '#ffffff');
      drawSparkStar64(p, 57, 32, 2, '#ffffff');
      drawSparkStar64(p, 57, 50, 2, '#7ef0ff');
    } else {
      drawSparkStar64(p, Math.max(5, bx - 24), Math.max(7, 15 + by + flap), 2, '#ffe878');
    }
  },
};
