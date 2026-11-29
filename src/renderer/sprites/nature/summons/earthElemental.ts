/**
 * 召唤元素 4. 磐岳岩灵（自然 3 阶 · 2×2 · 高甲 50% 魔抗 + 元素体质）
 * v6 彻底重铸（消灭憨憨绿嘴蛙脸、橡皮管四肢与平行排队绿三角）：
 * - 对标非想天则/熔岩巨兽的雄浑「太古山岳石神 · 翡翠岩魂泰坦」：
 *   1. 厚重棱面花岗岩重盔面甲首（深阴影眉甲下锐利 1px 翡翠神目，彻底取消大绿方嘴！）；
 *   2. 高低交错天然倾角的多面体「深海翡翠石英晶簇」（带晶脊切面与透光棱线）+ 断崖花岗岩重肩；
 *   3. 倒三角重装裂岩胸铠 + 翡翠地脉核 + 岩石护胯甲裙 + 短粗敦实前弓后蹬重岩柱双腿；
 *   4. 棱角切削的巨岩战拳前臂与崩山翠金裂地冲击波（全帧 0 边界裁切！）。
 */

import { drawSlashArc64, SPRITE_PART, type HdPixelPainter } from '../../../hdPixelEngine';
import type { RigPose, SpriteRigSpec } from '../../../voxelSprites';
import {
  drawHollowRing64,
  drawSparkStar64,
  HD_NATURE_BASE,
} from '../helpers';

export const HD_NATURE_EARTH_ELEM_SPEC: SpriteRigSpec = {
  ...HD_NATURE_BASE,
  backdropTop: '#0c140e',
  backdropBottom: '#1f2e1e',
  backdropGlow: '#6ef2a8',
  avatarCrop: { x: 15, y: 7, size: 35 },
  portraitCrop: { x: 1, y: 2, w: 62, h: 67 },
  hdDraw: (p: HdPixelPainter, pose: RigPose) => {
    const isAtk = pose.state === 'attack';
    const isMove = pose.state === 'move';
    const isHit = pose.state === 'hit';
    const f = pose.frame;
    const stride = isMove ? Math.round(pose.stride * 4.5) : 0;
    const lLift = isMove && pose.stride < -0.25 ? 2 : 0;
    const rLift = isMove && pose.stride > 0.25 ? 2 : 0;

    const bx =
      isAtk && (f === 1 || f === 2)
        ? 27
        : isAtk && f === 0
          ? 28
          : isHit
            ? 26
            : Math.round(29 + pose.leanX * 0.6);
    const by = Math.max(-1, Math.round(pose.breathY * 0.9 - pose.stepLift * 0.5));

    // [1] 后景：错落交叠、倾角自然的「天然多面体翡翠石英晶簇」+ 岩背脊（告别 4 根平行塑料三角）
    p.setPart(SPRITE_PART.BACK_ACC);
    const shardList: Array<{ base: [number, number]; midL: [number, number]; tip: [number, number]; midR: [number, number]; spineEnd: [number, number] }> = [
      {
        base: [bx - 16, 28 + by],
        midL: [Math.max(4, bx - 22), 21 + by],
        tip: [Math.max(5, bx - 21), 13 + by],
        midR: [bx - 12, 18 + by],
        spineEnd: [bx - 15, 25 + by],
      },
      {
        base: [bx - 9, 21 + by],
        midL: [bx - 14, 13 + by],
        tip: [bx - 11, Math.max(5, 6 + by)],
        midR: [bx - 4, 14 + by],
        spineEnd: [bx - 8, 19 + by],
      },
      {
        base: [bx - 1, 19 + by],
        midL: [bx - 3, 12 + by],
        tip: [bx + 3, Math.max(6, 7 + by)],
        midR: [bx + 7, 15 + by],
        spineEnd: [bx + 1, 18 + by],
      },
    ];
    for (const sh of shardList) {
      p.poly([sh.base, sh.midL, sh.tip, sh.midR], '#0a4a33');
      p.poly([sh.spineEnd, sh.tip, sh.midR], '#2ad48c', true);
      p.line(sh.spineEnd[0], sh.spineEnd[1], sh.tip[0], sh.tip[1] + 1, '#ccffea', 1, true);
    }

    // [2] 远侧巨岩护臂（厚重多面体板岩肩块 + 重石战拳前撑）
    p.setPart(SPRITE_PART.BACK_ARM);
    const bHandX = isAtk && (f === 1 || f === 2) ? Math.min(54, bx + 20) : bx + 16;
    const bHandY = isAtk && f === 0 ? 46 + by : isAtk && (f === 1 || f === 2) ? 47 + by : 51 + by;
    p.poly(
      [
        [bx + 7, 25 + by],
        [bx + 15, 27 + by],
        [bHandX + 3, bHandY - 2],
        [bHandX - 4, bHandY + 2],
        [bx + 6, 36 + by],
      ],
      '#24211b',
    );
    p.poly(
      [
        [bx + 8, 26 + by],
        [bx + 14, 28 + by],
        [bHandX + 1, bHandY - 2],
        [bHandX - 3, bHandY + 1],
      ],
      '#595244',
    );
    p.poly([[bHandX - 4, bHandY - 4], [bHandX + 5, bHandY - 4], [bHandX + 6, bHandY + 4], [bHandX - 4, bHandY + 4]], '#38342b');
    p.hline(bHandX - 3, bHandY - 3, 7, '#99907a');

    // [3] 敦实雄厚的「阶梯重岩双柱腿与巨石踏靴」（重心稳重、彻底告别火柴小细腿）
    p.setPart(SPRITE_PART.LEGS);
    const lFootX = Math.max(10, bx - 12 - stride);
    const rFootX = Math.min(46, bx + 6 + stride);
    const lFootY = 66 - lLift;
    const rFootY = 66 - rLift;
    // 左后重岩战胫
    p.poly([[bx - 12, 44 + by], [bx - 3, 44 + by], [lFootX + 4, lFootY - 4], [lFootX - 6, lFootY - 4]], '#211e18');
    p.poly([[bx - 11, 45 + by], [bx - 4, 45 + by], [lFootX + 2, lFootY - 5], [lFootX - 5, lFootY - 5]], '#524b3e');
    p.poly([[lFootX - 7, lFootY - 5], [lFootX + 6, lFootY - 5], [lFootX + 7, lFootY], [lFootX - 8, lFootY]], '#2f2b23');
    p.hline(lFootX - 6, lFootY - 4, 11, '#8c846f');
    p.hline(lFootX - 7, lFootY - 1, 13, '#171410');

    // 右前跨重岩战胫（加装翡翠护膝与鲜翠石苔！）
    p.poly([[bx - 1, 44 + by], [bx + 10, 44 + by], [rFootX + 5, rFootY - 4], [rFootX - 6, rFootY - 4]], '#26231c');
    p.poly([[bx, 45 + by], [bx + 9, 45 + by], [rFootX + 3, rFootY - 5], [rFootX - 5, rFootY - 5]], '#6e6655');
    p.poly([[bx + 1, 48 + by], [bx + 9, 48 + by], [bx + 8, 54 + by], [bx, 54 + by]], '#99907a');
    p.px(bx + 4, 51 + by, '#5ef5a8', true);
    p.poly([[rFootX - 7, rFootY - 5], [rFootX + 7, rFootY - 5], [rFootX + 9, rFootY], [rFootX - 7, rFootY]], '#383329');
    p.hline(rFootX - 6, rFootY - 4, 12, '#b0a891');
    p.px(rFootX + 6, rFootY - 2, '#5ef5a8', true);
    p.hline(rFootX - 6, rFootY - 1, 14, '#171410');

    // 岩石重甲护胯裙板（把上下身腰胯强有力咬合起来）
    p.setPart(SPRITE_PART.APRON_WAIST);
    p.poly([[bx - 13, 41 + by], [bx + 11, 41 + by], [bx + 9, 48 + by], [bx - 11, 48 + by]], '#2d2922');
    p.poly([[bx - 5, 41 + by], [bx + 5, 41 + by], [bx + 4, 49 + by], [bx - 4, 49 + by]], '#4f493d');
    p.hline(bx - 4, 42 + by, 8, '#9e9680');

    // [4] 强倒三角「断崖花岗岩胸铠 + 垂挂翠苔斜披 + 地脉翡翠星核」
    p.setPart(SPRITE_PART.TORSO);
    p.poly(
      [
        [bx - 18, 28 + by],
        [bx - 13, 18 + by],
        [bx + 6, 17 + by],
        [bx + 16, 24 + by],
        [bx + 13, 41 + by],
        [bx - 10, 42 + by],
      ],
      '#1e1b16',
    );
    p.poly(
      [
        [bx - 16, 28 + by],
        [bx - 12, 19 + by],
        [bx + 5, 19 + by],
        [bx + 14, 25 + by],
        [bx + 11, 39 + by],
        [bx - 9, 40 + by],
      ],
      '#595244',
    );
    // 顶部锐利削石切面高光
    p.poly([[bx - 14, 26 + by], [bx - 11, 20 + by], [bx + 5, 19 + by], [bx + 11, 25 + by], [bx - 3, 29 + by]], '#99907a');
    p.line(bx - 11, 20 + by, bx + 5, 19 + by, '#cfC7b0', 1);
    // 左肩生机勃勃深翠垂苔披毯
    p.poly([[bx - 17, 27 + by], [bx - 11, 19 + by], [bx - 2, 20 + by], [bx - 7, 27 + by], [bx - 14, 32 + by]], '#196939');
    p.poly([[bx - 15, 26 + by], [bx - 11, 20 + by], [bx - 4, 21 + by], [bx - 8, 25 + by]], '#3bb866');
    p.line(bx - 13, 29 + by, bx - 12, 36 + by, '#2a9c54', 1);

    // 胸甲地脉裂纹 + 翡翠魔抗星核
    p.setPart(SPRITE_PART.GLOW_FX);
    p.line(bx - 6, 30 + by, bx + 1, 34 + by, '#2ad48c', 2, true);
    p.line(bx + 1, 34 + by, bx + 8, 33 + by, '#2ad48c', 1, true);
    p.line(bx + 1, 34 + by, bx - 2, 41 + by, '#2ad48c', 1, true);
    p.poly([[bx + 2, 30 + by], [bx + 6, 34 + by], [bx + 2, 38 + by], [bx - 2, 34 + by]], '#5ef5a8', true);
    p.px(bx + 2, 34 + by, '#ffffff', true);

    // [5] 威严厚重「战神花岗岩重盔头雕」（彻底移除丑陋大绿嘴，改用重眉面甲+锐利翡翠双眸！）
    const hx = bx + 9 + (isAtk && (f === 1 || f === 2) ? 3 : 0);
    const hy = 23 + by + (isAtk && f === 0 ? -1 : 0);
    p.setPart(SPRITE_PART.NECK_HEAD);
    p.poly(
      [
        [hx - 7, hy - 7],
        [hx + 2, hy - 8],
        [hx + 9, hy - 4],
        [hx + 10, hy + 2],
        [hx + 6, hy + 7],
        [hx - 1, hy + 7],
        [hx - 7, hy + 4],
      ],
      '#1e1b16',
    );
    p.poly(
      [
        [hx - 5, hy - 6],
        [hx + 2, hy - 7],
        [hx + 8, hy - 3],
        [hx + 8, hy + 2],
        [hx + 5, hy + 6],
        [hx, hy + 6],
        [hx - 5, hy + 3],
      ],
      '#7d7562',
    );
    // 重盔上缘切面亮边 + 额顶翡翠岩冠
    p.line(hx - 4, hy - 6, hx + 2, hy - 7, '#c7bfa8', 1);
    p.line(hx + 2, hy - 7, hx + 8, hy - 3, '#b5ad96', 1);
    p.setPart(SPRITE_PART.HEADWEAR);
    p.poly([[hx - 2, hy - 7], [hx + 1, Math.max(5, hy - 12)], [hx + 4, hy - 6]], '#0d573d');
    p.line(hx + 1, Math.max(6, hy - 11), hx + 3, hy - 7, '#7cf5b8', 1, true);
    // 深邃凹陷重眉眼缝 + 雕塑面颊与护颌石铠（庄严沉稳！）
    p.setPart(SPRITE_PART.FACE_FEATURES);
    p.poly([[hx, hy - 3], [hx + 9, hy - 2], [hx + 8, hy + 1], [hx + 1, hy]], '#14120f');
    p.poly([[hx + 1, hy + 2], [hx + 8, hy + 2], [hx + 6, hy + 6], [hx + 1, hy + 5]], '#5e5849');
    p.hline(hx + 2, hy + 2, 5, '#a8a08a');
    p.setPart(SPRITE_PART.GLOW_FX);
    p.hline(hx + 2, hy - 1, 2, '#7cf5b8', true);
    p.hline(hx + 6, hy - 1, 2, '#9effc4', true);
    p.px(hx + 7, hy - 1, '#ffffff', true);

    // [6] 近侧「棱面石铠巨拳护臂与崩山重锤拳」（明确多段石块拼接而非弯曲灰胶管！）
    p.setPart(SPRITE_PART.FRONT_ARM);
    let shX = bx - 10;
    let shY = 26 + by;
    let elX = bx - 12;
    let elY = 40 + by;
    let wrX = bx + 2;
    let wrY = 46 + by;
    if (isAtk && f === 0) {
      elX = bx - 10;
      elY = 24 + by;
      wrX = bx - 1;
      wrY = 14 + by;
    } else if (isAtk && (f === 1 || f === 2)) {
      elX = bx + 1;
      elY = 38 + by;
      wrX = bx + 16;
      wrY = 38 + by;
    }
    // 巨大突崖石肩甲
    p.poly([[shX - 8, shY - 4], [shX + 5, shY - 6], [shX + 7, shY + 6], [shX - 7, shY + 7]], '#24211b');
    p.poly([[shX - 6, shY - 3], [shX + 4, shY - 5], [shX + 5, shY + 4], [shX - 5, shY + 5]], '#78705e');
    p.hline(shX - 5, shY - 4, 8, '#c2baa4');

    // 上臂与重装护腕直棱拼接
    p.bezierRibbon([shX, shY + 3], [elX, elY], [wrX, wrY], 8.6, 7.2, '#24211b');
    p.bezierRibbon([shX + 1, shY + 3], [elX + 1, elY - 1], [wrX, wrY - 1], 5.2, 4.4, '#6b6352');
    p.bezierRibbon([shX + 2, shY + 2], [elX + 2, elY - 2], [wrX, wrY - 2], 2.0, 1.6, '#aba38d');
    p.setPart(SPRITE_PART.GLOW_FX);
    p.line(shX + 1, shY + 4, elX + 2, elY, '#2ad48c', 1, true);
    p.line(elX + 2, elY, wrX - 1, wrY - 1, '#7cf5b8', 1, true);

    // 雕凿棱面崩山重锤拳（带暗曜拳指缝与翡翠能量核）
    p.setPart(SPRITE_PART.WEAPON);
    p.poly(
      [
        [wrX - 7, wrY - 6],
        [wrX + 6, wrY - 7],
        [wrX + 9, wrY],
        [wrX + 6, wrY + 7],
        [wrX - 6, wrY + 7],
        [wrX - 8, wrY],
      ],
      '#24211b',
    );
    p.poly(
      [
        [wrX - 5, wrY - 5],
        [wrX + 5, wrY - 5],
        [wrX + 7, wrY],
        [wrX + 4, wrY + 5],
        [wrX - 4, wrY + 5],
      ],
      '#827a66',
    );
    p.hline(wrX - 5, wrY - 5, 10, '#d1c9b2');
    p.vline(wrX + 3, wrY - 3, 7, '#2e2a23');
    p.setPart(SPRITE_PART.GLOW_FX);
    p.poly([[wrX + 4, wrY - 2], [wrX + 7, wrY], [wrX + 4, wrY + 2]], '#5ef5a8', true);
    p.px(wrX + 5, wrY, '#ffffff', true);

    // [7] 攻击帧「翠金崩山地震重锤波」（严格收于 x<=59）
    if (isAtk && f === 0) {
      drawHollowRing64(p, wrX + 2, wrY, 7.0, 7.0, 0.8, '#1fb873', '#8cf5b8', '#ffffff');
    } else if (isAtk && (f === 1 || f === 2)) {
      drawSlashArc64(p, Math.min(46, wrX + 1), wrY - 1, 11, 14, -1.25, 1.05, '#1ca866', '#8cf5b8', '#ffffff');
      drawSlashArc64(p, Math.min(49, wrX + 4), wrY, 8, 11, -1.0, 0.9, '#d9b23b', '#ffe878', '#ffffff');
      drawSparkStar64(p, 57, Math.max(10, wrY - 11), 2, '#9effc4');
      drawSparkStar64(p, 57, Math.min(62, wrY + 10), 2, '#ffe878');
    } else {
      drawSparkStar64(p, bx - 14, Math.max(7, 9 + by), 2, '#9effc4');
    }
  },
};
