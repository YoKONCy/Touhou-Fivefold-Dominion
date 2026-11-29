/**
 * 召唤元素 4. 磐岳岩灵（自然 3 阶 · 2×2 · 95HP / 23防 / 50% 魔抗 + 元素体质）
 * v7 彻底重铸（对齐魔导巨像/非想天则的东方神像高定画风，告别沉闷灰褐西式石怪）：
 * - 温润青白玉砂岩 × 东方神龛鎏金 × 璀璨翡翠地脉晶 × 生机山岳青苔的高对比四色配色体系；
 * - 背后真·镂空断裂「古金地脉神环」与两侧上下微浮的棱面翡翠晶锥，尽显东方山岳神格；
 * - 俊逸威严的青玉石雕武神头盔 + 鎏金弯月山岳双角 + 深眉影下锐利清澈的翡翠神目；
 * - 宏伟强倒三角 V 字鎏金石铠胸甲 + 脉动八角翡翠地脉炉心 + 垂挂苍翠山苔 + 三片式金边护胯裙甲；
 * - 雄迈 3/4 外八重装战胫（配尖锐鎏金护膝）+ 翡翠地脉光缆牵引的棱面青岩金纹巨拳（全帧严控 x∈[3..60], y∈[4..67]）。
 */

import { drawSlashArc64, SPRITE_PART, type HdPixelPainter } from '../../../hdPixelEngine';
import type { RigPose, SpriteRigSpec } from '../../../voxelSprites';
import {
  clampX64,
  clampY64,
  drawHollowRing64,
  drawSparkStar64,
  HD_NATURE_BASE,
} from '../helpers';

export const HD_NATURE_EARTH_ELEM_SPEC: SpriteRigSpec = {
  ...HD_NATURE_BASE,
  backdropTop: '#081712',
  backdropBottom: '#1a382c',
  backdropGlow: '#6cf5b0',
  avatarCrop: { x: 12, y: 3, size: 40 },
  portraitCrop: { x: 1, y: 1, w: 62, h: 70 },
  hdDraw: (p: HdPixelPainter, pose: RigPose) => {
    const isAtk = pose.state === 'attack';
    const isHit = pose.state === 'hit';
    const f = pose.frame;
    const phase = pose.phase * Math.PI * 2;

    const bx = isAtk && (f === 1 || f === 2) ? 26 : isHit ? 27 : Math.round(30 + pose.leanX * 0.7);
    // 严控上浮确保弯月鎏金双角与踏靴 100% 零顶底裁切
    const by = Math.max(0, Math.round(pose.breathY * 0.85 - pose.stepLift * 0.45) + 2);
    const st = Math.round(pose.stride * 3.2);
    const hover = Math.round(Math.sin(phase) * 1.5);

    // [1] 背后真·镂空断裂「古金地脉神环」+ 两侧斜立浮游翡翠晶锥（与魔导巨像一脉相承的东方神格构图！）
    p.setPart(SPRITE_PART.BACK_ACC);
    const ringY = 27 + by;
    for (let i = 0; i < 36; i++) {
      if (i % 9 === 0 || i % 9 === 1) continue;
      const a = (i / 36) * Math.PI * 2 + phase * 0.3;
      const rx = Math.round(bx + Math.cos(a) * 22);
      const ry = Math.round(ringY + Math.sin(a) * 15);
      if (rx >= 3 && rx <= 60 && ry >= 4 && ry <= 65) {
        p.rect(rx, ry, 2, 2, i % 3 === 0 ? '#ffe478' : '#3be698', true);
      }
    }
    // 左浮游棱面翡翠晶锥
    const lcX = Math.max(5, bx - 23);
    const lcY = clampY64(16 + by + hover, 9);
    p.poly([[lcX, lcY - 5], [lcX + 3, lcY], [lcX, lcY + 5], [lcX - 3, lcY]], '#116e47');
    p.poly([[lcX, lcY - 4], [lcX + 2.2, lcY], [lcX, lcY + 4], [lcX - 1.2, lcY]], '#4ef2a6', true);
    p.px(lcX, lcY - 2, '#ffffff', true);
    // 右浮游棱面翡翠晶锥
    const rcX = Math.min(58, bx + 23);
    const rcY = clampY64(16 + by - hover, 9);
    p.poly([[rcX, rcY - 5], [rcX + 3, rcY], [rcX, rcY + 5], [rcX - 3, rcY]], '#116e47');
    p.poly([[rcX, rcY - 4], [rcX + 2.2, rcY], [rcX, rcY + 4], [rcX - 1.2, rcY]], '#4ef2a6', true);
    p.px(rcX, rcY - 2, '#ffffff', true);

    // [2] 雄迈 3/4 外八重装「青玉岩柱战胫」（左后稳撑 + 右前踏重步 + 尖锐鎏金护膝 + 翡翠灵脉！）
    p.setPart(SPRITE_PART.LEGS);
    const lLift = pose.stride > 0.3 ? -2 : 0;
    const rLift = pose.stride < -0.3 ? -2 : 0;

    // 左后蹬青岩重腿
    p.poly(
      [
        [bx - 11 - st, 44 + lLift],
        [bx - 3 - st, 44 + lLift],
        [bx - 6 - st, 63 + lLift],
        [bx - 17 - st, 63 + lLift],
      ],
      '#1c2623',
    );
    p.poly(
      [
        [bx - 10 - st, 45 + lLift],
        [bx - 4 - st, 45 + lLift],
        [bx - 7 - st, 61 + lLift],
        [bx - 14 - st, 61 + lLift],
      ],
      '#435952',
    );
    // 左棱角鎏金护膝 + 翡翠地脉竖纹
    p.poly([[bx - 13 - st, 49 + lLift], [bx - 4 - st, 48 + lLift], [bx - 6 - st, 54 + lLift], [bx - 11 - st, 54 + lLift]], '#d49d2f');
    p.hline(bx - 12 - st, 49 + lLift, 7, '#fff2a6');
    p.line(bx - 9 - st, 54 + lLift, bx - 11 - st, 61 + lLift, '#45eb9d', 1, true);
    p.poly([[bx - 19 - st, 61 + lLift], [bx - 4 - st, 61 + lLift], [bx - 4 - st, 66 + lLift], [bx - 20 - st, 66 + lLift]], '#293833');
    p.hline(bx - 18 - st, 62 + lLift, 13, '#e6b842');

    // 右前跨受光青岩重腿（立体玉岩亮面 + 翡翠灵脉 + 鎏金战靴边！）
    p.poly(
      [
        [bx + 3 + st, 44 + rLift],
        [bx + 11 + st, 44 + rLift],
        [bx + 18 + st, 64 + rLift],
        [bx + 6 + st, 64 + rLift],
      ],
      '#24332e',
    );
    p.poly(
      [
        [bx + 4 + st, 45 + rLift],
        [bx + 10 + st, 45 + rLift],
        [bx + 15 + st, 62 + rLift],
        [bx + 7 + st, 62 + rLift],
      ],
      '#5f7d73',
    );
    p.line(bx + 9 + st, 46 + rLift, bx + 13 + st, 61 + rLift, '#a8c7ba', 2);
    p.poly([[bx + 4 + st, 48 + rLift], [bx + 13 + st, 49 + rLift], [bx + 12 + st, 55 + rLift], [bx + 6 + st, 55 + rLift]], '#ffd459');
    p.hline(bx + 5 + st, 49 + rLift, 7, '#ffffff');
    p.line(bx + 9 + st, 55 + rLift, bx + 11 + st, 62 + rLift, '#7cf5b8', 1, true);
    p.poly([[bx + 5 + st, 62 + rLift], [bx + 19 + st, 62 + rLift], [bx + 21 + st, 67 + rLift], [bx + 5 + st, 67 + rLift]], '#32453e');
    p.hline(bx + 6 + st, 63 + rLift, 13, '#ffe478');

    // [3] 地脉翡翠悬光收腰 + 东方神龛三片式鎏金青岩护胯裙甲
    p.setPart(SPRITE_PART.GLOW_FX);
    p.ellipse(bx, 42 + by, 7.2, 3.0, '#24cf84', true);
    p.hline(bx - 5, 42 + by, 10, '#d9ffec', true);

    p.setPart(SPRITE_PART.APRON_WAIST);
    p.poly([[bx - 11, 41 + by], [bx - 4, 41 + by], [bx - 5, 47 + by], [bx - 12, 46 + by]], '#374a44');
    p.hline(bx - 11, 42 + by, 6, '#e6b842');
    p.poly([[bx + 4, 41 + by], [bx + 11, 41 + by], [bx + 12, 46 + by], [bx + 5, 47 + by]], '#516e64');
    p.hline(bx + 5, 42 + by, 6, '#ffe478');
    // 正中鎏金神龛垂甲
    p.poly([[bx - 3, 41 + by], [bx + 3, 41 + by], [bx + 2, 48 + by], [bx, 50 + by], [bx - 2, 48 + by]], '#d9a438');
    p.vline(bx, 42 + by, 6, '#fff5bd');

    // [4] 宏伟强倒三角 V 字立体「青玉鎏金石神胸铠 + 山岳苍苔斜披 + 八角翡翠地脉炉心」
    p.setPart(SPRITE_PART.TORSO);
    p.poly([[bx - 16, 21 + by], [bx + 16, 21 + by], [bx + 10, 40 + by], [bx - 10, 40 + by]], '#1c2623');
    p.poly([[bx - 14, 22 + by], [bx + 14, 22 + by], [bx + 8, 39 + by], [bx - 8, 39 + by]], '#4a635a');
    p.poly([[bx - 12, 22 + by], [bx + 12, 22 + by], [bx + 7, 28 + by], [bx - 7, 28 + by]], '#7b9c90');
    // 左肩生机盎然的翠绿神山青苔斜披（保留自然系灵山风貌！）
    p.poly([[bx - 14, 22 + by], [bx - 4, 22 + by], [bx - 7, 28 + by], [bx - 13, 30 + by]], '#196939');
    p.poly([[bx - 13, 22 + by], [bx - 6, 22 + by], [bx - 8, 26 + by], [bx - 12, 27 + by]], '#3ec76c');
    p.hline(bx - 12, 23 + by, 5, '#99f599');
    // V 型东方鎏金神纹胸棱
    p.line(bx - 14, 22 + by, bx - 8, 38 + by, '#e6b842', 2);
    p.line(bx + 14, 22 + by, bx + 8, 38 + by, '#ffe878', 2);
    p.hline(bx - 14, 22 + by, 28, '#ffe073');
    // 胸口裂石八角地脉炉膛 + 璀璨翡翠星晶核心
    p.ellipse(bx, 31 + by, 6.8, 7.0, '#10211c');
    p.setPart(SPRITE_PART.GLOW_FX);
    const pulse = isAtk ? 1.2 : pose.flutter > 0.3 ? 0.5 : 0;
    p.ellipse(bx, 31 + by, 5.4 + pulse, 5.6 + pulse, '#1bc97c', true);
    p.poly(
      [
        [bx, 24 + by - Math.round(pulse)],
        [bx + 5 + Math.round(pulse), 31 + by],
        [bx, 38 + by + Math.round(pulse)],
        [bx - 5 - Math.round(pulse), 31 + by],
      ],
      '#9effc4',
      true,
    );
    p.poly([[bx, 27 + by], [bx + 3, 31 + by], [bx, 35 + by], [bx - 3, 31 + by]], '#ffffff', true);

    // [5] 俊逸威严「青玉鎏金东方石神首」（鎏金弯月山岳双角严控 y>=4 + 深邃锐利翡翠神目！）
    const hy = 13 + by + Math.round(hover * 0.4);
    p.setPart(SPRITE_PART.GLOW_FX);
    p.hline(bx - 4, hy + 7, 9, '#3be698', true);
    p.hline(bx - 2, hy + 7, 5, '#ffffff', true);

    p.setPart(SPRITE_PART.HEADWEAR);
    const hornTopY = Math.max(4, hy - 8);
    // 左右上挑鎏金弯月山岳神角
    p.bezierRibbon([bx - 6, hy - 1], [bx - 13, hy - 3], [bx - 12, hornTopY], 3.0, 0.9, '#b88220');
    p.bezierRibbon([bx - 6, hy - 2], [bx - 12, hy - 3], [bx - 12, hornTopY], 1.3, 0.5, '#fff299', true);
    p.bezierRibbon([bx + 6, hy - 1], [bx + 13, hy - 3], [bx + 12, hornTopY], 3.0, 0.9, '#db9e2a');
    p.bezierRibbon([bx + 6, hy - 2], [bx + 12, hy - 3], [bx + 12, hornTopY], 1.3, 0.5, '#ffffff', true);

    // 棱角雕塑青玉石雕武神头盔
    p.poly([[bx - 7, hy - 4], [bx + 1, hy - 8], [bx + 8, hy - 4], [bx + 7, hy + 4], [bx + 1, hy + 6], [bx - 6, hy + 4]], '#202b28');
    p.poly([[bx - 5, hy - 3], [bx + 1, hy - 7], [bx + 6, hy - 3], [bx + 6, hy + 3], [bx + 1, hy + 5], [bx - 4, hy + 3]], '#6a8a7e');
    p.line(bx - 4, hy - 3, bx + 1, hy - 7, '#c2d9ce', 1);
    // 额顶金翠菱印
    p.px(bx + 1, hy - 7, '#ffe878', true);
    p.px(bx + 1, hy - 5, '#7cf5b8', true);

    // 深影眼槽 + 干净锐利的 3/4 翡翠神目（绝无憨嘴！）
    p.setPart(SPRITE_PART.FACE_FEATURES);
    p.rect(bx - 3, hy - 1, 9, 3, '#0e1714');
    p.setPart(SPRITE_PART.GLOW_FX);
    p.hline(bx - 2, hy, 2, '#5ef5a8', true);
    p.hline(bx + 2, hy, 3, '#9effc4', true);
    p.px(bx + 4, hy, '#ffffff', true);

    // [6] 外翘斜切山岳鎏金巨肩甲（顶生天然翠晶尖簇）+ 翡翠地脉牵引「青岩金纹棱面巨拳」！
    // 左斜切山岳肩甲 + 左悬空巨拳
    p.setPart(SPRITE_PART.BACK_ARM);
    const lShOut = Math.max(4, bx - 23);
    p.poly([[lShOut, 18 + by], [bx - 13, 21 + by], [bx - 12, 31 + by], [lShOut + 1, 30 + by]], '#283631');
    p.poly([[lShOut + 1, 19 + by], [bx - 14, 22 + by], [bx - 13, 29 + by], [lShOut + 2, 28 + by]], '#58756b');
    p.line(lShOut, 18 + by, bx - 13, 21 + by, '#ffe073', 2);
    // 左肩顶生翠晶尖簇
    p.poly([[lShOut + 2, 18 + by], [lShOut + 4, 12 + by], [lShOut + 7, 19 + by]], '#3be698', true);
    p.px(lShOut + 4, 14 + by, '#ffffff', true);

    const lfX = Math.max(8, bx - 21);
    const lfY = isAtk && f === 0 ? 33 + by : 39 + by - Math.round(pose.stride * 2.0);
    p.setPart(SPRITE_PART.GLOW_FX);
    p.line(lShOut + 5, 31 + by, lfX + 1, lfY, '#26cf84', 2, true);
    p.line(lShOut + 6, 31 + by, lfX + 2, lfY, '#d9ffec', 1, true);
    p.setPart(SPRITE_PART.BACK_ARM);
    p.poly([[lfX - 5, lfY], [lfX + 5, lfY], [lfX + 5, lfY + 9], [lfX, lfY + 13], [lfX - 5, lfY + 10]], '#23302c');
    p.poly([[lfX - 4, lfY + 1], [lfX + 4, lfY + 1], [lfX + 4, lfY + 8], [lfX, lfY + 11], [lfX - 4, lfY + 8]], '#5e7d72');
    p.hline(lfX - 4, lfY + 9, 9, '#5ef5a8', true);
    p.rect(lfX - 1, lfY + 3, 3, 3, '#ffe478', true);

    // 右斜切山岳巨肩甲 + 雄壮前架格斗「右悬空崩山青岩巨拳」（3/4 霸气不对称！）
    p.setPart(SPRITE_PART.FRONT_ARM);
    const rShOut = Math.min(58, bx + 23);
    p.poly([[bx + 13, 21 + by], [rShOut, 18 + by], [rShOut - 1, 30 + by], [bx + 12, 31 + by]], '#32453e');
    p.poly([[bx + 14, 22 + by], [rShOut - 1, 19 + by], [rShOut - 2, 28 + by], [bx + 13, 29 + by]], '#719488');
    p.line(bx + 13, 21 + by, rShOut, 18 + by, '#ffe885', 2);
    p.poly([[rShOut - 2, 18 + by], [rShOut - 4, 12 + by], [rShOut - 7, 19 + by]], '#5ef5a8', true);
    p.px(rShOut - 4, 14 + by, '#ffffff', true);

    let rfX = Math.min(52, bx + 21);
    let rfY = 33 + by + Math.round(pose.stride * 2.0);
    if (isAtk && f === 0) {
      rfX = Math.min(50, bx + 16);
      rfY = 23 + by;
    } else if (isAtk && (f === 1 || f === 2)) {
      rfX = Math.min(52, bx + 25);
      rfY = 31 + by;
    }

    p.setPart(SPRITE_PART.GLOW_FX);
    p.line(rShOut - 5, 31 + by, rfX - 1, rfY, '#3be698', 2, true);
    p.line(rShOut - 6, 31 + by, rfX - 2, rfY, '#ffffff', 1, true);

    p.setPart(SPRITE_PART.WEAPON);
    p.poly([[rfX - 5, rfY], [rfX + 6, rfY], [rfX + 6, rfY + 10], [rfX + 1, rfY + 14], [rfX - 5, rfY + 11]], '#24332e');
    p.poly([[rfX - 4, rfY + 1], [rfX + 5, rfY + 1], [rfX + 5, rfY + 9], [rfX + 1, rfY + 12], [rfX - 4, rfY + 9]], '#7ea396');
    p.hline(rfX - 4, rfY + 1, 9, '#d6ebe1');
    p.hline(rfX - 4, rfY + 10, 10, '#7cf5b8', true);
    p.rect(rfX - 1, rfY + 4, 4, 3, '#ffe878', true);
    p.px(rfX + 1, rfY + 5, '#ffffff', true);

    // [7] 攻击帧「翠金崩山地震重锤波」（严格收于 x<=59，零裁切！）
    if (isAtk && f === 0) {
      drawHollowRing64(p, clampX64(rfX + 1, 7), clampY64(rfY + 5, 8), 6.5, 6.5, 0.78, '#19b86e', '#9effc4', '#ffffff');
    } else if (isAtk && (f === 1 || f === 2)) {
      drawSlashArc64(p, Math.min(47, rfX - 1), clampY64(rfY + 5, 16), 11, 14, -1.25, 1.05, '#19a864', '#8cf5b8', '#ffffff');
      drawSlashArc64(p, Math.min(50, rfX + 2), clampY64(rfY + 6, 16), 8, 11, -1.0, 0.9, '#e6b842', '#ffe878', '#ffffff');
      drawSparkStar64(p, 58, clampY64(rfY - 6, 6), 2, '#9effc4');
      drawSparkStar64(p, 57, clampY64(rfY + 15, 6), 2, '#ffe878');
    } else {
      drawSparkStar64(p, clampX64(bx - 16, 4), clampY64(11 + by, 5), 2, '#9effc4');
      drawSparkStar64(p, clampX64(bx + 17, 4), clampY64(11 + by, 5), 1, '#ffe878');
    }
  },
};
