/**
 * 召唤元素 3. 沧澜水灵（自然 3 阶 · 1×2 · 近战施法 · 寒冰抗性 + 冰瀑/迟缓/虚弱/泥沼）
 * v7 彻底重铸（完全去除人类肉肌、布料和服裙与木杖，重塑真正通透灵动的「纯液态东方水灵姬」）：
 * - 保留东方精魂少女的灵秀比例与明澈琉璃深蓝星瞳，全身肌肤转为澄澈微光的晶水青肌；
 * - 发丝化作向后翻卷飞溅浪花的「深海钴蓝→晴水青→雪白浪沫」动态潮涌长发，头顶浮空玲珑晶水浪滴冠；
 * - 腰际以下彻底告别裙摆，顺滑融出 S 形螺旋盘升的「液态苍蓝水龙卷身躯」，外绕雪白泡沫流带、足底激起同心涟漪水花与悬浮反光水珠；
 * - 双掌直接化作流水轻托两枚浮空旋动晶澈水珠，近战攻击挥甩爆裂出雪沫双层沧澜巨浪新月斩弧（全帧严格收于 x∈[3..60], y∈[4..68]）。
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
  clampX64,
  clampY64,
  drawHollowRing64,
  drawRadiantStar64,
  drawSparkStar64,
  drawWindRibbon64,
  HD_NATURE_BASE,
} from '../helpers';

/** 绘制带折光月牙高光的晶莹浮空水滴（液态水灵核心视觉辨识度） */
function drawWaterDroplet64(
  p: HdPixelPainter,
  cx: number,
  cy: number,
  r: number,
  part = SPRITE_PART.GLOW_FX,
): void {
  const x = clampX64(cx, 3);
  const y = clampY64(cy, 4);
  p.setPart(part);
  // 水滴上方收尖 + 下方饱满圆润
  if (r >= 2.2) {
    p.poly(
      [
        [x, clampY64(y - r - 1.5, 4)],
        [x + r * 0.9, y],
        [x, y + r],
        [x - r * 0.9, y],
      ],
      '#0e5cb8',
    );
    p.ellipse(x, y + 0.4, r, r * 0.95, '#29a8f5', true);
    p.ellipse(x - 0.3, y, r * 0.62, r * 0.58, '#9cf0ff', true);
    p.px(clampX64(x - 1, 2), clampY64(y - 1, 4), '#ffffff', true);
  } else {
    p.ellipse(x, y, Math.max(1.2, r), Math.max(1.4, r * 1.15), '#38beff', true);
    p.px(x, clampY64(y - 1, 4), '#e6ffff', true);
  }
}

export const HD_NATURE_WATER_ELEM_SPEC: SpriteRigSpec = {
  ...HD_NATURE_BASE,
  backdropTop: '#041429',
  backdropBottom: '#0b3866',
  backdropGlow: '#7aeaff',
  avatarCrop: { x: 13, y: 4, size: 37 },
  portraitCrop: { x: 2, y: 2, w: 60, h: 66 },
  hdDraw: (p: HdPixelPainter, pose: RigPose) => {
    const isAtk = pose.state === 'attack';
    const isMove = pose.state === 'move';
    const isHit = pose.state === 'hit';
    const f = pose.frame;
    const phase = pose.phase * Math.PI * 2;
    const wave = Math.sin(phase);
    const wave2 = Math.cos(phase);

    const bx = isAtk && (f === 1 || f === 2) ? 26 : isHit ? 26 : Math.round(28 + pose.leanX * 0.75);
    const by = Math.max(-1, Math.round(wave * 1.4) + (isMove ? -1 : 0));
    const sway = wave * 1.9 + pose.flutter * 2.0 + (isMove ? -2.2 : 0);
    const headY = 21 + by;

    // [1] 后景：通透晶澈「悬浮水珠星环」+ 向双侧舒展翻卷的「纯液态海浪水流仙带」（告别金属环与布披帛）
    p.setPart(SPRITE_PART.BACK_ACC);
    // 脑后若隐若现的极细水光弧与环绕微珠
    drawHollowRing64(p, bx, headY + 2, 13.8, 13.0, 0.9, '#1268c4', '#6ee0ff', '#e8ffff', SPRITE_PART.BACK_ACC, true);
    // 左后大弧翻涌浪带（深海蓝→碧水青→雪白浪沫）
    p.bezierRibbon(
      [bx - 6, 30 + by],
      [Math.max(5, bx - 22 + sway * 0.5), 25 + by],
      [Math.max(5, bx - 18 + sway), 46 + by],
      3.4,
      1.0,
      '#0d4d9e',
    );
    p.bezierRibbon(
      [bx - 6, 30 + by],
      [Math.max(6, bx - 21 + sway * 0.5), 25 + by],
      [Math.max(6, bx - 17 + sway), 45 + by],
      1.8,
      0.7,
      '#5cd6ff',
      true,
    );
    p.bezierRibbon(
      [bx - 6, 29 + by],
      [Math.max(7, bx - 20 + sway * 0.5), 24 + by],
      [Math.max(8, bx - 16 + sway), 42 + by],
      0.8,
      0.4,
      '#f0ffff',
      true,
    );
    // 右后翻起浪花的呼应水带
    p.bezierRibbon(
      [bx + 6, 29 + by],
      [Math.min(56, bx + 19 - sway * 0.4), 24 + by],
      [Math.min(54, bx + 15 - sway * 0.5), 42 + by],
      2.6,
      0.9,
      '#1568c7',
    );
    p.bezierRibbon(
      [bx + 6, 29 + by],
      [Math.min(55, bx + 18 - sway * 0.4), 24 + by],
      [Math.min(53, bx + 14 - sway * 0.5), 41 + by],
      1.2,
      0.5,
      '#99f0ff',
      true,
    );

    // [2] 后发：激浪般向左后飞卷并化作泡沫尖端的「动态海浪长发」
    p.setPart(SPRITE_PART.BACK_HAIR);
    p.bezierRibbon(
      [bx - 5, headY - 2],
      [Math.max(5, bx - 18 + sway * 0.45), headY + 4],
      [Math.max(4, bx - 21 + sway), headY + 15],
      6.8,
      1.4,
      '#083278',
    );
    p.bezierRibbon(
      [bx - 5, headY - 1],
      [Math.max(6, bx - 17 + sway * 0.45), headY + 4],
      [Math.max(5, bx - 19 + sway), headY + 14],
      4.4,
      1.0,
      '#2496eb',
      true,
    );
    p.bezierRibbon(
      [bx - 5, headY],
      [Math.max(7, bx - 15 + sway * 0.4), headY + 3],
      [Math.max(6, bx - 17 + sway * 0.9), headY + 12],
      1.8,
      0.6,
      '#d9fbff',
      true,
    );
    // 第二股翻涌波浪发尾（向上勾出浪尖白沫）
    p.bezierRibbon(
      [bx + 5, headY + 1],
      [Math.min(50, bx + 13), headY + 8],
      [Math.min(48, bx + 11 - sway * 0.3), headY + 18],
      3.8,
      1.0,
      '#1366bf',
    );
    p.bezierRibbon(
      [bx + 5, headY + 1],
      [Math.min(49, bx + 12), headY + 8],
      [Math.min(47, bx + 10 - sway * 0.3), headY + 17],
      1.6,
      0.5,
      '#8ce8ff',
      true,
    );

    // [3] 下半身：纯液态「S 形激流漩涡水柱 + 同心涟漪波纹 + 飞溅浪花珠」（100% 纯水体，彻底取消布裙！）
    p.setPart(SPRITE_PART.LEGS);
    // 地面两层晶莹同心涟漪水波纹
    p.ellipse(bx, 64, 15.5, 3.3, '#09387a');
    p.ellipse(bx, 63, 12.2, 2.5, '#1d82db', true);
    p.ellipse(bx + 0.5, 62.5, 8.0, 1.6, '#9cf0ff', true);
    // 外圈雪白水花涟漪细弧
    drawWindRibbon64(
      p,
      [Math.max(6, bx - 15), 62],
      [bx, 66],
      [Math.min(52, bx + 15), 62],
      '#2aa6f0',
      '#ccf8ff',
      '#ffffff',
      1.3,
      0.5,
      true,
    );

    // 主体 S 形扭转上升的液态苍蓝水龙卷（宽底座汇入细腰，饱满立体！）
    const swirlMidX = bx + Math.round(wave * 2.8);
    const swirlBaseX = clampX64(bx - 4 + Math.round(wave * 1.8), 10);
    p.bezierRibbon([bx + 0.5, 38 + by], [swirlMidX + 4, 51 + by], [swirlBaseX, 62], 8.0, 11.2, '#0a3d85');
    p.bezierRibbon([bx + 0.5, 38 + by], [swirlMidX + 3, 51 + by], [swirlBaseX + 1, 61], 5.6, 8.2, '#1e8be6', true);
    p.bezierRibbon([bx + 1, 39 + by], [swirlMidX + 2, 50 + by], [swirlBaseX + 2, 59], 3.0, 4.6, '#75e3ff', true);
    p.bezierRibbon([bx + 1.5, 40 + by], [swirlMidX + 1.5, 49 + by], [swirlBaseX + 2.5, 57], 1.2, 1.8, '#ebffff', true);

    // 紧贴水柱斜向螺旋飞舞的两道「浪尖雪沫水流波」（营造晶莹透亮折射质感！）
    drawWindRibbon64(
      p,
      [Math.max(8, bx - 12), 56 + by],
      [bx + 2, 59 + by],
      [Math.min(50, bx + 13), 47 + by],
      '#1a88e0',
      '#b8f5ff',
      '#ffffff',
      2.1,
      0.6,
      true,
    );
    drawWindRibbon64(
      p,
      [Math.max(10, bx - 10), 47 + by],
      [bx - 1, 49 + by],
      [Math.min(48, bx + 11), 41 + by],
      '#2ca8f2',
      '#d9fbff',
      '#ffffff',
      1.6,
      0.5,
      true,
    );

    // [4] 上半身：流线晶水凝结的「清透水灵玉躯 + 波纹水纱 + 胸前水滴晶核」（无布料臃肿感！）
    p.setPart(SPRITE_PART.TORSO);
    // 柔美流畅的水晶身形（肩宽收腰）
    p.poly(
      [
        [bx - 6, 30 + by],
        [bx + 6, 30 + by],
        [bx + 4.8, 39 + by],
        [bx - 4.8, 39 + by],
      ],
      '#0e4e9e',
    );
    p.poly(
      [
        [bx - 5, 30 + by],
        [bx + 5, 30 + by],
        [bx + 4, 38 + by],
        [bx - 4, 38 + by],
      ],
      '#3cbef7',
      true,
    );
    // 晶莹受光冰青高光面与斜绕清澈水纹
    p.poly(
      [
        [bx - 3.5, 31 + by],
        [bx + 3.5, 31 + by],
        [bx + 2.6, 37 + by],
        [bx - 2.6, 37 + by],
      ],
      '#b8f5ff',
      true,
    );
    p.line(bx - 4, 32 + by, bx + 3, 35 + by, '#1674d1', 1);
    p.line(bx + 4, 31 + by, bx - 2, 36 + by, '#e8ffff', 1, true);

    // 腰际自然凝成的一圈晶莹流动水环（取代布腰带）
    p.setPart(SPRITE_PART.APRON_WAIST);
    p.bezierRibbon([bx - 7, 39 + by], [bx, 42 + by], [bx + 7, 39 + by], 2.0, 1.6, '#146bc7');
    p.bezierRibbon([bx - 6, 39 + by], [bx, 41 + by], [bx + 6, 39 + by], 1.0, 0.8, '#d9fbff', true);

    // 胸口闪耀的「澄澈水滴灵核」
    p.setPart(SPRITE_PART.GLOW_FX);
    p.poly(
      [
        [bx + 0.5, 32 + by],
        [bx + 3, 35 + by],
        [bx + 0.5, 38 + by],
        [bx - 2, 35 + by],
      ],
      '#28a6f5',
      true,
    );
    p.px(bx + 0.5, 35 + by, '#ffffff', true);

    // [5] 左后晶水流畅手臂 + 托举一颗旋转小水珠
    p.setPart(SPRITE_PART.BACK_ARM);
    const lHandX = Math.max(8, bx - 13);
    const lHandY = isAtk ? 33 + by : 37 + by + Math.round(wave * 1.2);
    p.bezierRibbon([bx - 5, 31 + by], [bx - 10, 35 + by], [lHandX, lHandY], 3.0, 1.5, '#1260bd');
    p.bezierRibbon([bx - 5, 31 + by], [bx - 10, 34.5 + by], [lHandX + 0.5, lHandY - 0.5], 1.5, 0.8, '#99ecff', true);
    // 袖端流淌的水纱水花
    p.bezierRibbon([bx - 7, 34 + by], [lHandX - 1, lHandY + 4], [Math.max(5, lHandX - 3), lHandY + 9], 2.2, 0.6, '#38b8f5', true);
    // 左掌上方浮空小晶水珠
    drawWaterDroplet64(p, lHandX - 1, lHandY - 4 + Math.round(wave2), 2.3, SPRITE_PART.GLOW_FX);

    // [6] 澄澈晶水精灵少女颜（淡冰青晶肌 + 发光琉璃深海蓝瞳 + 浪花流发 + 浮空晶水滴冠！）
    drawKawaiiHead64(p, bx, headY, pose, {
      skinLight: '#f2feff',
      skinMain: '#bdf2ff',
      skinShade: '#5bc2eb',
      lashColor: '#072a61',
      irisDark: '#062b70',
      irisMid: '#1888f0',
      irisGlow: '#ffffff',
      blushColor: '#6ee0ff',
    });
    drawCleanAnimeHair64(p, bx, headY, {
      deep: '#072b6e',
      dark: '#105ab8',
      mid: '#30a6f5',
      light: '#99ecff',
      spec: '#ffffff',
      leftLockLen: 12,
      rightLockLen: 10,
      fluff: 1,
      bobFlare: true,
      sway,
    });
    // 头顶轻灵悬浮的「晶莹三珠浪花水冠」（零金属、纯水晶莹感，严控 y>=5！）
    p.setPart(SPRITE_PART.HEADWEAR);
    p.bezierRibbon([bx - 6, headY - 8], [bx, Math.max(6, headY - 10)], [bx + 6, headY - 8], 1.3, 1.1, '#4cc8ff', true);
    drawWaterDroplet64(p, bx, Math.max(6, headY - 11), 2.3, SPRITE_PART.GLOW_FX);
    drawWaterDroplet64(p, bx - 6, Math.max(7, headY - 9), 1.4, SPRITE_PART.GLOW_FX);
    drawWaterDroplet64(p, bx + 6, Math.max(7, headY - 9), 1.4, SPRITE_PART.GLOW_FX);

    // [7] 右前流水舒展手臂 + 凌空驭水球（近战攻击骤然挥出雪沫新月沧澜巨浪弧！）
    p.setPart(SPRITE_PART.FRONT_ARM);
    const rHandX = isAtk && (f === 1 || f === 2) ? bx + 14 : bx + 11;
    const rHandY = isAtk && f === 0 ? 30 + by : isAtk && (f === 1 || f === 2) ? 34 + by : 36 + by - Math.round(wave * 0.8);
    p.bezierRibbon([bx + 5, 31 + by], [bx + 9, 34 + by], [rHandX, rHandY], 3.2, 1.6, '#1468c7');
    p.bezierRibbon([bx + 5, 31 + by], [bx + 9, 33.5 + by], [rHandX, rHandY - 0.5], 1.6, 0.9, '#b8f5ff', true);
    // 右臂顺垂的晶水浪纱
    p.bezierRibbon([bx + 7, 34 + by], [rHandX, rHandY + 4], [Math.min(54, rHandX + 2), rHandY + 9], 2.0, 0.6, '#5cd6ff', true);

    // 武器特效：浮空旋转的晶莹沧澜水珠（待机）/ 爆裂巨浪新月斩弧（近战攻击）
    p.setPart(SPRITE_PART.WEAPON);
    if (isAtk && f === 0) {
      const orbX = Math.min(51, rHandX + 5);
      const orbY = rHandY - 2;
      drawHollowRing64(p, orbX, orbY, 6.2, 6.2, 0.78, '#0f68cc', '#7de3ff', '#ffffff');
      p.setPart(SPRITE_PART.GLOW_FX);
      p.ellipse(orbX, orbY, 3.2, 3.2, '#38beff', true);
      p.px(orbX - 1, orbY - 1, '#ffffff', true);
    } else if (isAtk && (f === 1 || f === 2)) {
      // 近战挥甩出澎湃雪沫双层沧澜巨浪新月弧 + 飞溅浪花滴
      drawSlashArc64(p, Math.min(46, bx + 14), 35 + by, 12.5, 16, -1.25, 1.1, '#0e66c7', '#6ee0ff', '#ffffff');
      drawSlashArc64(p, Math.min(49, bx + 17), 36 + by, 8.5, 12.5, -1.05, 0.95, '#30b8ff', '#dcfaff', '#ffffff');
      drawWaterDroplet64(p, 56, clampY64(23 + by, 6), 2.0);
      drawWaterDroplet64(p, 57, clampY64(46 + by, 6), 1.8);
      drawRadiantStar64(p, 56, clampY64(35 + by, 6), 3, '#8ce8ff', '#ffffff');
    } else {
      // 待机：右掌前浮空旋转「沧澜水珠」+ 周身灵动悬浮水滴，水元素辨识度拉满！
      const orbX = Math.min(52, rHandX + 6);
      const orbY = rHandY - 2 + Math.round(wave * 1.4);
      drawHollowRing64(p, orbX, orbY, 5.2, 5.2, 0.8, '#1477d6', '#8ce8ff', '#ffffff');
      p.setPart(SPRITE_PART.GLOW_FX);
      p.ellipse(orbX, orbY, 3.3, 3.3, '#1d8be8', true);
      p.ellipse(orbX - 0.4, orbY - 0.4, 2.2, 2.2, '#7ae8ff', true);
      p.px(orbX - 1, orbY - 1, '#ffffff', true);
      // 四周悬浮晶莹反光小水滴与水光星点
      drawWaterDroplet64(p, Math.max(5, bx - 18), clampY64(18 + by - Math.round(wave * 1.5), 6), 1.6);
      drawWaterDroplet64(p, Math.min(56, bx + 18), clampY64(16 + by + Math.round(wave2 * 1.4), 6), 1.5);
      drawWaterDroplet64(p, Math.max(7, bx - 15), clampY64(54 + by + Math.round(wave), 6), 1.7);
      drawWaterDroplet64(p, Math.min(55, bx + 15), clampY64(53 + by - Math.round(wave2), 6), 1.5);
      drawSparkStar64(p, Math.min(57, orbX + 5), clampY64(orbY - 6, 5), 1, '#e6ffff');
    }
  },
};
