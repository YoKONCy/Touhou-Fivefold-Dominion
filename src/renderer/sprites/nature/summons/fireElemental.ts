/**
 * 召唤元素 2. 业火炎灵（自然 3 阶 · 1×2 飞行 · 烈焰护盾 + 炽焰抗性 + 元素体质）
 * v5 彻底告别“对称黑肩机器人章鱼”！重铸狂暴炽烈 3/4 侧身「地底业火·燃魂炎魔神」：
 * - 打破呆板对称！强劲 S 形狂卷上升的「白炽→熔金→炽赤→暗曜大烈焰风暴躯干」；
 * - 不对称悬浮焦黑裂纹黑曜浮石肩棘（燃着金红地幔火隙！）；
 * - 极其霸气 3/4 侧颜「燃魂炎魔首」（向后狂飙飘舞的炽焰长发鬃 + 黑曜眉角 + 炽白烈目）；
 * - 巨大狂暴纯焰魔爪前扑 + 环绕斜转的「烈焰护盾」金红双层火环与飞溅火星（全帧 0 边界裁切！）。
 */

import { drawSlashArc64, SPRITE_PART, type HdPixelPainter } from '../../../hdPixelEngine';
import type { RigPose, SpriteRigSpec } from '../../../voxelSprites';
import {
  drawHollowRing64,
  drawRadiantStar64,
  drawSparkStar64,
  HD_NATURE_BASE,
} from '../helpers';

export const HD_NATURE_FIRE_ELEM_SPEC: SpriteRigSpec = {
  ...HD_NATURE_BASE,
  backdropTop: '#1c0505',
  backdropBottom: '#451208',
  backdropGlow: '#ff7b24',
  avatarCrop: { x: 16, y: 6, size: 36 },
  portraitCrop: { x: 2, y: 2, w: 60, h: 66 },
  hdDraw: (p: HdPixelPainter, pose: RigPose) => {
    const isAtk = pose.state === 'attack';
    const isMove = pose.state === 'move';
    const isHit = pose.state === 'hit';
    const f = pose.frame;
    const phase = pose.phase * Math.PI * 2;
    const fl = Math.round(Math.sin(phase * 2) * 1.8);

    const bx = isAtk && (f === 1 || f === 2) ? 26 : isHit ? 25 : Math.round(28 + pose.leanX * 0.7);
    const by = Math.max(-1, Math.round(Math.sin(phase) * 1.4) + (isMove ? -1 : 0));

    // [1] 后景：强劲斜向狂卷而上的「地底业火大风暴焰尾」（单股雄浑大焰涡，彻底告别章鱼三条腿！）
    p.setPart(SPRITE_PART.LEGS);
    const tailX = Math.max(9, bx - 10 + Math.round(Math.sin(phase) * 2.5));
    p.bezierRibbon([bx + 2, 39 + by], [bx + 7 - fl, 52 + by], [tailX, 65], 14.5, 2.6, '#690c0a', true);
    p.bezierRibbon([bx + 3, 39 + by], [bx + 6 - fl, 52 + by], [tailX + 1, 63], 10.4, 1.8, '#e63612', true);
    p.bezierRibbon([bx + 3, 40 + by], [bx + 5 - fl, 51 + by], [tailX + 2, 60], 5.8, 1.1, '#ffaa24', true);
    p.bezierRibbon([bx + 3, 41 + by], [bx + 4 - fl, 49 + by], [bx + 1, 56], 2.6, 0.7, '#fff8bd', true);
    // 左后侧翻卷的次级炎舌涡流
    p.bezierRibbon([bx - 6, 40 + by], [Math.max(5, bx - 17), 47 + by], [Math.max(6, bx - 14), 58 + by], 4.4, 0.9, '#c9220e', true);
    p.bezierRibbon([bx - 6, 41 + by], [Math.max(6, bx - 16), 47 + by], [Math.max(7, bx - 13), 56 + by], 1.8, 0.6, '#ffe052', true);

    // [2] 不对称霸气 3/4 侧倾「黑曜火山岩浮石背棘 & 狂燃上躯」
    p.setPart(SPRITE_PART.BACK_ACC);
    // 左后高耸焦黑黑曜岩浮石肩棘（裂开金红熔岩纹！）
    p.poly([[bx - 16, 30 + by], [Math.max(5, bx - 22), 16 + by], [bx - 7, 22 + by], [bx - 9, 34 + by]], '#241216');
    p.poly([[bx - 14, 29 + by], [Math.max(7, bx - 20), 18 + by], [bx - 8, 23 + by]], '#54323b');
    p.setPart(SPRITE_PART.GLOW_FX);
    p.line(bx - 13, 28 + by, Math.max(8, bx - 19), 19 + by, '#ff801a', 1, true);

    p.setPart(SPRITE_PART.TORSO);
    // 前倾强健倒三角烈焰魔神胸膛（3/4 侧身动势拉满！）
    p.poly(
      [
        [bx - 11, 29 + by],
        [bx + 9, 27 + by],
        [bx + 13, 35 + by],
        [bx + 7, 45 + by],
        [bx - 7, 44 + by],
      ],
      '#9e160c',
      true,
    );
    p.poly(
      [
        [bx - 8, 30 + by],
        [bx + 8, 28 + by],
        [bx + 11, 35 + by],
        [bx + 6, 43 + by],
        [bx - 5, 42 + by],
      ],
      '#ff6614',
      true,
    );
    // 胸前悬浮两块不对称焦黑裂岩肋甲 + 胸心白炽太阳裂焰核！
    p.poly([[bx - 9, 32 + by], [bx - 2, 34 + by], [bx - 4, 41 + by], [bx - 10, 38 + by]], '#291418');
    p.line(bx - 8, 33 + by, bx - 3, 35 + by, '#ffae24', 1, true);
    p.setPart(SPRITE_PART.GLOW_FX);
    p.ellipse(bx + 3, 35 + by, 4.4, 4.8, '#ffcf38', true);
    p.ellipse(bx + 3.5, 35 + by, 2.2, 2.5, '#ffffff', true);

    // [3] 霸气 3/4 侧颜「燃魂炎魔头颅 + 向后狂飙烈焰长鬓鬃 + 黑曜弯角眉骨 + 炽白裂目！」
    const hx = bx + 5 + (isAtk && (f === 1 || f === 2) ? 2 : 0);
    const hy = 21 + by;
    // 向左后方如烈火长发般狂飙飞扬的四缕燃魂焰鬃（帅气度飙升 10 倍，严控 y>=5！）
    p.setPart(SPRITE_PART.HEADWEAR);
    p.bezierRibbon([hx - 2, hy - 5], [hx - 11, Math.max(5, hy - 12)], [Math.max(6, hx - 19), Math.max(6, hy - 8 + fl)], 4.2, 0.9, '#c9220e', true);
    p.bezierRibbon([hx - 2, hy - 5], [hx - 10, Math.max(6, hy - 11)], [Math.max(7, hx - 17), Math.max(7, hy - 8 + fl)], 2.0, 0.6, '#ffe052', true);
    p.bezierRibbon([hx - 3, hy - 1], [hx - 13, Math.max(7, hy - 5)], [Math.max(5, hx - 20), hy - 1 - fl], 3.8, 0.9, '#ff5914', true);
    p.bezierRibbon([hx - 3, hy - 1], [hx - 11, Math.max(8, hy - 4)], [Math.max(6, hx - 18), hy - 1 - fl], 1.6, 0.5, '#fff5a6', true);
    p.bezierRibbon([hx + 1, hy - 5], [hx - 3, Math.max(5, hy - 12)], [hx - 9, Math.max(5, hy - 13)], 3.0, 0.8, '#ffae24', true);

    // 棱角冷峻 3/4 侧颜炎魔面（黑曜石颧颌角 + 熔金炽面 + 压眉白炽烈眸！）
    p.setPart(SPRITE_PART.NECK_HEAD);
    p.poly([[hx - 6, hy - 5], [hx + 5, hy - 6], [hx + 8, hy + 1], [hx + 4, hy + 6], [hx - 5, hy + 5]], '#2b1216');
    p.poly([[hx - 4, hy - 4], [hx + 4, hy - 5], [hx + 7, hy + 1], [hx + 3, hy + 5], [hx - 4, hy + 4]], '#ff6614', true);
    p.poly([[hx - 2, hy - 3], [hx + 4, hy - 3], [hx + 5, hy + 2], [hx - 1, hy + 3]], '#ffe052', true);
    // 一对上挑暗曜火焰额角
    p.poly([[hx - 2, hy - 5], [hx - 6, Math.max(6, hy - 11)], [hx + 1, hy - 5]], '#2e161a');
    p.poly([[hx + 3, hy - 5], [hx + 8, Math.max(6, hy - 11)], [hx + 6, hy - 4]], '#3d1d22');
    // 凶猛斜压眉骨 + 炽白双瞳
    p.setPart(SPRITE_PART.FACE_FEATURES);
    p.line(hx - 1, hy - 3, hx + 6, hy - 2, '#240b0e', 2);
    p.setPart(SPRITE_PART.GLOW_FX);
    p.hline(hx + 1, hy - 1, 4, '#ffffff', true);
    p.px(hx - 2, hy - 1, '#fff5a6', true);

    // [4] 巨型狂暴纯焰魔爪双臂 + 斜绕周身旋转「烈焰护盾」双层金火环！（严格收于 x<=59！）
    p.setPart(SPRITE_PART.BACK_ARM);
    const lClawX = Math.max(6, bx - 16);
    const lClawY = isAtk ? 34 + by : 43 + by;
    p.bezierRibbon([bx - 8, 32 + by], [bx - 16, 36 + by], [lClawX, lClawY], 4.8, 2.2, '#b81c0c', true);
    p.bezierRibbon([bx - 8, 32 + by], [bx - 15, 35 + by], [lClawX + 1, lClawY - 1], 2.2, 1.0, '#ffe052', true);

    p.setPart(SPRITE_PART.WEAPON);
    const rClawX = Math.min(54, isAtk && (f === 1 || f === 2) ? bx + 23 : isAtk && f === 0 ? bx + 14 : bx + 18);
    const rClawY = isAtk && f === 0 ? 22 + by : isAtk && (f === 1 || f === 2) ? 34 + by : 40 + by;
    p.bezierRibbon([bx + 8, 31 + by], [bx + 15, 33 + by], [rClawX, rClawY], 5.6, 2.8, '#c9220e', true);
    p.bezierRibbon([bx + 9, 31 + by], [bx + 15, 32 + by], [rClawX, rClawY - 1], 2.8, 1.4, '#ffcf38', true);
    // 绽放的三道炽白业火爪锋！
    p.line(rClawX, rClawY - 1, Math.min(58, rClawX + 5), rClawY - 4, '#fff8bd', 1, true);
    p.line(rClawX, rClawY, Math.min(59, rClawX + 6), rClawY + 1, '#ffffff', 1, true);
    p.line(rClawX - 1, rClawY + 2, Math.min(57, rClawX + 4), rClawY + 5, '#ffe052', 1, true);

    // 标志性斜绕全身「烈焰护盾」金红流火双环
    p.setPart(SPRITE_PART.GLOW_FX);
    p.bezierRibbon([Math.max(5, bx - 17), 47 + by], [bx + 1, 51 + by], [Math.min(56, bx + 19), 39 + by], 2.2, 0.9, '#ff7314', true);
    p.bezierRibbon([Math.max(6, bx - 16), 47 + by], [bx + 1, 50 + by], [Math.min(55, bx + 18), 39 + by], 1.0, 0.5, '#fff8bd', true);

    if (isAtk && f === 0) {
      drawHollowRing64(p, Math.min(52, rClawX + 3), rClawY - 1, 6.0, 6.0, 0.78, '#e62e0e', '#ffe052', '#ffffff');
      drawRadiantStar64(p, Math.min(52, rClawX + 3), rClawY - 1, 3, '#ffcf38', '#ffffff');
    } else if (isAtk && (f === 1 || f === 2)) {
      drawSlashArc64(p, Math.min(47, bx + 14), 34 + by, 11, 15, -1.15, 1.05, '#c91c0c', '#ff7b1a', '#fff5a6');
      drawSlashArc64(p, Math.min(50, bx + 17), 35 + by, 8, 12, -1.0, 0.9, '#ff4d14', '#ffe052', '#ffffff');
      drawSparkStar64(p, 57, 23 + by, 2, '#ffe878');
      drawSparkStar64(p, 57, 45 + by, 2, '#ff7b24');
    } else {
      drawSparkStar64(p, Math.max(5, bx - 17), 16 + by, 2, '#ff9d2e');
      drawSparkStar64(p, Math.min(57, bx + 18), 24 + by, 2, '#ffe866');
    }
  },
};
