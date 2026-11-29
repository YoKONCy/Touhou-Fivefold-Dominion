/**
 * 召唤元素 4. 磐岳岩灵（自然 3 阶 · 2×2 · 95HP / 23防 / 移动力 2 / 50% 魔抗 + 元素体质）
 * v8 彻底重铸（100% 去机甲化！告别一切金属钢板、金边护膝、悬浮拳与科技光环，重塑「东方千年青苔古石神像」）：
 * - 温润风化的青暖古砂岩浑厚身躯（古钟山丘廓形、天然不对称层岩肩峰与岁月石纹），沉稳厚重如苏醒的镇山古石俑；
 * - 宽厚胸肩缠绕东方神道「粗麻绞编注连绳 + 随风轻摆的纯白之字折纸垂（Shide）」，一眼锁定幻想乡古神社石像神格；
 * - 左肩与头顶自然覆着丰厚深山青苔毯、垂挂古藤蔓、嫩绿灵叶与一朵淡黄小白野花，背脊岩缝嵌生原生翡翠晶矿；
 * - 古朴圆润的石雕山神面容（阴刻宽石眉下温润微光的翡翠灵目，零金属角、零目镜）；
 * - 100% 实心连体的粗壮青苔原石巨臂与厚重石墩双足，挥击砸出翠绿地脉裂石冲击波（全帧严控 x∈[3..60], y∈[4..67]）。
 */

import { drawSlashArc64, SPRITE_PART, type HdPixelPainter } from '../../../hdPixelEngine';
import type { RigPose, SpriteRigSpec } from '../../../voxelSprites';
import {
  clampX64,
  clampY64,
  drawBlossom64,
  drawHollowRing64,
  drawSparkStar64,
  drawSpiritLeaf64,
  HD_NATURE_BASE,
} from '../helpers';

/** 绘制东方神社「纯白之字折纸垂（Shide）」（挂在粗麻注连绳下方，随动作摇曳） */
function drawStoneShide64(p: HdPixelPainter, x: number, y: number, sway: number, scale = 1): void {
  const sw = Math.round(sway);
  const s = scale;
  p.setPart(SPRITE_PART.APRON_WAIST);
  // 第一折（右上）
  p.poly(
    [
      [x - 1 * s, y],
      [x + 2 * s, y],
      [x + 1 * s + sw * 0.3, y + 3 * s],
      [x - 2 * s + sw * 0.3, y + 3 * s],
    ],
    '#c4d2e3',
  );
  p.poly(
    [
      [x - 1 * s, y],
      [x + 1.5 * s, y],
      [x + 0.5 * s + sw * 0.3, y + 2.5 * s],
      [x - 1.5 * s + sw * 0.3, y + 2.5 * s],
    ],
    '#ffffff',
  );
  // 第二折（折返向下）
  p.poly(
    [
      [x - 0.5 * s + sw * 0.3, y + 2.8 * s],
      [x + 2.5 * s + sw * 0.3, y + 3.2 * s],
      [x + 1.5 * s + sw, y + 6.5 * s],
      [x - 1.5 * s + sw, y + 6.0 * s],
    ],
    '#b8c7db',
  );
  p.poly(
    [
      [x + sw * 0.3, y + 3 * s],
      [x + 2 * s + sw * 0.3, y + 3.3 * s],
      [x + 1 * s + sw, y + 5.8 * s],
      [x - 1 * s + sw, y + 5.5 * s],
    ],
    '#f7fbff',
  );
}

/** 绘制粗麻绞编「神道注连绳」弧段（天然稻草暖黄绞结，完全区别于金属金边！） */
function drawShimenawaRope64(
  p: HdPixelPainter,
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  maxThickness = 3.2,
): void {
  p.setPart(SPRITE_PART.APRON_WAIST);
  const steps = 15;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const inv = 1 - t;
    const rx = inv * inv * p0[0] + 2 * inv * t * p1[0] + t * t * p2[0];
    const ry = inv * inv * p0[1] + 2 * inv * t * p1[1] + t * t * p2[1];
    // 注连绳经典“两头略细、中段饱满”的编麻轮廓
    const bulge = 0.62 + Math.sin(t * Math.PI) * 0.45;
    const r = maxThickness * bulge;
    p.ellipse(rx, ry + 0.6, r, r * 0.9, '#5e421d');
    const isTwistedLight = i % 2 === 0;
    p.ellipse(rx, ry, r * 0.82, r * 0.72, isTwistedLight ? '#c99f54' : '#a87d38');
    p.px(clampX64(rx, 3), clampY64(ry - r * 0.45, 4), isTwistedLight ? '#f5dfa6' : '#dec07c');
  }
}

export const HD_NATURE_EARTH_ELEM_SPEC: SpriteRigSpec = {
  ...HD_NATURE_BASE,
  backdropTop: '#0b1711',
  backdropBottom: '#1f3326',
  backdropGlow: '#7af0a6',
  avatarCrop: { x: 13, y: 5, size: 38 },
  portraitCrop: { x: 1, y: 2, w: 62, h: 67 },
  hdDraw: (p: HdPixelPainter, pose: RigPose) => {
    const isAtk = pose.state === 'attack';
    const isMove = pose.state === 'move';
    const isHit = pose.state === 'hit';
    const f = pose.frame;
    const phase = pose.phase * Math.PI * 2;
    const sway = Math.sin(phase) * 1.4 + pose.flutter * 1.3;

    const bx = isAtk && (f === 1 || f === 2) ? 26 : isHit ? 27 : Math.round(29 + pose.leanX * 0.55);
    const by = Math.max(0, Math.round(pose.breathY * 0.8 - pose.stepLift * 0.45) + 1);
    const st = isMove ? Math.round(pose.stride * 3.4) : 0;
    const lLift = isMove && pose.stride > 0.28 ? -2 : 0;
    const rLift = isMove && pose.stride < -0.28 ? -2 : 0;

    // [1] 后景：自然层叠的「背脊山岩峰」+ 真正嵌生于岩缝中的野生翡翠晶簇（零悬浮星环、零科技物！）
    p.setPart(SPRITE_PART.BACK_ACC);
    // 左背高耸层叠古岩峰（自然不对称山脊剪影）
    p.poly(
      [
        [bx - 18, 28 + by],
        [bx - 14, 14 + by],
        [bx - 6, 11 + by],
        [bx + 2, 18 + by],
        [bx - 5, 31 + by],
      ],
      '#282e28',
    );
    p.poly(
      [
        [bx - 16, 27 + by],
        [bx - 13, 16 + by],
        [bx - 6, 13 + by],
        [bx, 19 + by],
        [bx - 6, 29 + by],
      ],
      '#637063',
    );
    p.line(bx - 13, 16 + by, bx - 6, 13 + by, '#c7d1c0', 1);

    // 嵌生在背岩裂缝中的三枚原矿翡翠晶簇（自然倾角、直接从石头中破岩长出！）
    const crystals: Array<{ base: [number, number]; midL: [number, number]; tip: [number, number]; midR: [number, number] }> = [
      {
        base: [bx - 13, 17 + by],
        midL: [bx - 17, 11 + by],
        tip: [clampX64(bx - 15, 5), Math.max(5, 6 + by)],
        midR: [bx - 10, 12 + by],
      },
      {
        base: [bx - 7, 15 + by],
        midL: [bx - 9, 9 + by],
        tip: [bx - 4, Math.max(5, 5 + by)],
        midR: [bx - 2, 11 + by],
      },
      {
        base: [bx + 9, 20 + by],
        midL: [bx + 9, 14 + by],
        tip: [clampX64(bx + 15, 5), Math.max(7, 10 + by)],
        midR: [bx + 15, 17 + by],
      },
    ];
    for (const c of crystals) {
      p.poly([c.base, c.midL, c.tip, c.midR], '#0f5e3c');
      p.poly([c.base, c.tip, c.midR], '#33cc80', true);
      p.line(c.base[0], c.base[1], c.tip[0], c.tip[1] + 1, '#c7ffe0', 1, true);
    }

    // [2] 远侧（右后）实心连体「风化原石大臂与磐石巨拳」（绝对连体、无悬浮断裂！）
    p.setPart(SPRITE_PART.BACK_ARM);
    let rShX = bx + 11;
    let rShY = 25 + by;
    let rElX = bx + 17;
    let rElY = 36 + by;
    let rFiX = Math.min(52, bx + 19);
    let rFiY = 47 + by;
    if (isAtk && f === 0) {
      rElX = bx + 16;
      rElY = 20 + by;
      rFiX = Math.min(50, bx + 19);
      rFiY = 12 + by;
    } else if (isAtk && (f === 1 || f === 2)) {
      rElX = bx + 17;
      rElY = 32 + by;
      rFiX = Math.min(53, bx + 26);
      rFiY = 35 + by;
    }
    // 实心原石大臂（带厚重圆润关节转折）
    p.bezierRibbon([rShX, rShY], [rElX, rElY], [rFiX, rFiY], 9.2, 8.2, '#282e28');
    p.bezierRibbon([rShX, rShY], [rElX, rElY - 1], [rFiX, rFiY - 1], 6.4, 5.8, '#697567');
    p.bezierRibbon([rShX + 1, rShY - 1], [rElX + 1, rElY - 2], [rFiX, rFiY - 2], 2.6, 2.2, '#b0bca8');
    // 缠绕右臂的一圈深翠野藤
    p.line(rElX - 3, rElY - 2, rElX + 3, rElY + 3, '#1e6e3a', 2);
    p.line(rElX - 2, rElY - 2, rElX + 2, rElY + 2, '#4cc46a', 1);
    // 右天然凿石大拳
    p.poly(
      [
        [rFiX - 6, rFiY - 5],
        [rFiX + 5, rFiY - 5],
        [rFiX + 7, rFiY + 1],
        [rFiX + 4, rFiY + 7],
        [rFiX - 5, rFiY + 6],
        [rFiX - 7, rFiY],
      ],
      '#282e28',
    );
    p.poly(
      [
        [rFiX - 4, rFiY - 4],
        [rFiX + 4, rFiY - 4],
        [rFiX + 5, rFiY + 1],
        [rFiX + 3, rFiY + 5],
        [rFiX - 4, rFiY + 4],
      ],
      '#849181',
    );
    p.hline(rFiX - 4, rFiY - 4, 8, '#cfd9c7');
    // 指节自然凿石缝 + 微亮地脉石裂
    p.vline(rFiX + 1, rFiY - 1, 5, '#3b423a');
    p.setPart(SPRITE_PART.GLOW_FX);
    p.line(rFiX - 2, rFiY + 1, rFiX + 4, rFiY + 1, '#5ee8a0', 1, true);

    // [3] 沉稳扎根大地的「千年古石墩双足」（短粗圆厚、覆着泥苔，完全零装甲零护膝！）
    p.setPart(SPRITE_PART.LEGS);
    const lFootX = Math.max(10, bx - 10 - st);
    const rFootX = Math.min(46, bx + 8 + st);
    const lFootY = 66 + lLift;
    const rFootY = 66 + rLift;

    // 左后粗圆古石腿与宽大石基足
    p.poly(
      [
        [bx - 13, 44 + by],
        [bx - 2, 44 + by],
        [lFootX + 6, lFootY - 3],
        [lFootX - 7, lFootY - 3],
      ],
      '#252b25',
    );
    p.poly(
      [
        [bx - 11, 45 + by],
        [bx - 3, 45 + by],
        [lFootX + 4, lFootY - 4],
        [lFootX - 5, lFootY - 4],
      ],
      '#586357',
    );
    // 左石足宽圆基座
    p.ellipse(lFootX - 0.5, lFootY - 2.5, 8.2, 3.6, '#2e362e');
    p.ellipse(lFootX, lFootY - 3.2, 6.4, 2.4, '#7d8a7b');
    p.hline(lFootX - 5, lFootY - 4, 8, '#b8c4b2');
    // 左腿脚踝青苔斑
    p.ellipse(lFootX - 3, lFootY - 6, 3.2, 2.0, '#22753d');
    p.px(lFootX - 3, lFootY - 7, '#64d970');

    // 右前迈粗圆古石腿与宽大石基足（受光温润暖灰石面 + 岁月石裂）
    p.poly(
      [
        [bx + 1, 44 + by],
        [bx + 13, 44 + by],
        [rFootX + 6, rFootY - 3],
        [rFootX - 6, rFootY - 3],
      ],
      '#282e28',
    );
    p.poly(
      [
        [bx + 2, 45 + by],
        [bx + 11, 45 + by],
        [rFootX + 4, rFootY - 4],
        [rFootX - 4, rFootY - 4],
      ],
      '#788576',
    );
    p.line(bx + 7, 46 + by, rFootX + 1, rFootY - 6, '#b5c2af', 2);
    // 右腿岁月风化横裂纹
    p.line(bx + 3, 52 + by, bx + 9, 53 + by, '#394038', 1);
    p.ellipse(rFootX + 0.5, rFootY - 2.2, 8.5, 3.6, '#323a31');
    p.ellipse(rFootX + 0.5, rFootY - 3.0, 6.8, 2.4, '#929e8e');
    p.hline(rFootX - 5, rFootY - 4, 9, '#d6dfd0');

    // [4] 浑厚古钟山丘形「风化整块巨石躯干」（圆润饱满绝非钢铁高达V甲！）
    p.setPart(SPRITE_PART.TORSO);
    p.poly(
      [
        [bx - 18, 28 + by],
        [bx - 13, 19 + by],
        [bx + 9, 19 + by],
        [bx + 16, 27 + by],
        [bx + 15, 44 + by],
        [bx + 9, 49 + by],
        [bx - 9, 49 + by],
        [bx - 16, 43 + by],
      ],
      '#232923',
    );
    p.poly(
      [
        [bx - 16, 28 + by],
        [bx - 12, 20 + by],
        [bx + 8, 20 + by],
        [bx + 14, 27 + by],
        [bx + 13, 43 + by],
        [bx + 8, 47 + by],
        [bx - 8, 47 + by],
        [bx - 14, 42 + by],
      ],
      '#6d7a6c',
    );
    // 温润圆弧受光上胸石面（模拟历经风雨打磨的古老庙宇巨石）
    p.ellipse(bx + 1, 29 + by, 11.5, 8.2, '#96a392');
    p.ellipse(bx + 1, 26 + by, 8.2, 4.6, '#c2ccb9');
    // 岁月风化斜裂纹 + 自然透出腹中温润翡翠地脉微光（非科技反应炉！）
    p.line(bx - 8, 36 + by, bx - 1, 41 + by, '#323a32', 1);
    p.line(bx + 8, 35 + by, bx + 2, 40 + by, '#323a32', 1);
    p.setPart(SPRITE_PART.GLOW_FX);
    p.line(bx - 5, 37 + by, bx + 1, 39 + by, '#2bc478', 1, true);
    p.line(bx + 1, 39 + by, bx + 6, 36 + by, '#2bc478', 1, true);
    p.poly(
      [
        [bx + 1, 35 + by],
        [bx + 4, 38 + by],
        [bx + 1, 42 + by],
        [bx - 2, 38 + by],
      ],
      '#4be397',
      true,
    );
    p.px(bx + 1, 38 + by, '#e6fff2', true);

    // 左肩与左背丰厚蓬松的「深山青苔草毯 + 野生灵叶小花」（满满大自然生机！）
    p.setPart(SPRITE_PART.TORSO);
    p.ellipse(bx - 11, 23 + by, 7.2, 4.4, '#16522d');
    p.ellipse(bx - 11, 22 + by, 6.2, 3.4, '#2fa354');
    p.ellipse(bx - 12, 21 + by, 4.0, 2.0, '#72e078');
    // 顺肩垂落的鲜绿苔须
    p.bezierRibbon([bx - 15, 25 + by], [bx - 17, 30 + by], [bx - 15, 34 + by], 2.0, 0.7, '#278a47');
    p.bezierRibbon([bx - 10, 25 + by], [bx - 11, 29 + by], [bx - 10, 32 + by], 1.6, 0.6, '#44ba64');
    // 苔藓上绽放的两片嫩叶与一朵小巧林间白黄野花！
    drawSpiritLeaf64(p, bx - 14, 19 + by, -1, -1.2, '#175930', '#48cc68', '#b8ffa8');
    drawBlossom64(p, bx - 9, 20 + by, '#d9d4b8', '#ffffff', '#ffe066');

    // [5] 东方灵魂点睛：斜挂胸腹的粗麻绞编「神道注连绳 + 3 片随风摇曳纯白纸垂（Shide）」！
    drawShimenawaRope64(p, [bx - 15, 29 + by], [bx + 1, 37 + by], [bx + 14, 28 + by], 3.0);
    // 绳结左侧/正中/右侧三张经典之字折纸垂
    drawStoneShide64(p, bx - 8, 34 + by, sway * 0.7, 0.9);
    drawStoneShide64(p, bx + 1, 37 + by, sway * 0.9, 1.0);
    drawStoneShide64(p, bx + 9, 33 + by, sway * 0.7, 0.9);

    // [6] 古朴庄严的「千年风化石雕山神首」（圆润厚重、顶覆青苔、阴刻宽石眉下温润翡翠灵眸！）
    const hx = bx + 2 + (isAtk && (f === 1 || f === 2) ? 2 : 0);
    const hy = 16 + by;
    p.setPart(SPRITE_PART.NECK_HEAD);
    // 圆拱古佛/道祖神式厚重风化石雕头颅（彻底告别尖角机甲头盔！）
    p.ellipse(hx, hy, 8.6, 7.8, '#242a24');
    p.ellipse(hx, hy, 7.2, 6.6, '#7f8c7d');
    p.ellipse(hx, hy - 1.5, 5.8, 4.5, '#b2bfa9');
    p.hline(hx - 4, hy - 5, 8, '#dce3d5');
    // 岁月风化石纹与古朴厚重石下颌
    p.line(hx - 6, hy + 2, hx - 3, hy + 4, '#3d453c', 1);
    p.line(hx + 6, hy + 2, hx + 4, hy + 4, '#3d453c', 1);

    // 头顶左侧一簇自然绒润青苔帽 + 一叶新芽（把自然山灵与古石像完美融合！）
    p.setPart(SPRITE_PART.HEADWEAR);
    p.ellipse(hx - 4, hy - 6, 4.6, 2.4, '#185930');
    p.ellipse(hx - 4, hy - 6.5, 3.4, 1.6, '#39b35e');
    p.hline(hx - 5, hy - 7, 3, '#88eb88');
    drawSpiritLeaf64(p, hx - 5, clampY64(hy - 9, 5), -0.6, -1.3, '#1a6133', '#52d672', '#c7ffb8');
    // 额间古朴细麻箍带与阴刻山字石纹
    p.hline(hx - 5, hy - 3, 11, '#8c6932');
    p.hline(hx - 4, hy - 3, 9, '#d6b269');

    // 深邃宽石眉阴刻槽 + 两道温润沉静的翡翠神目（绝无目镜框与怪兽嘴！）
    p.setPart(SPRITE_PART.FACE_FEATURES);
    p.hline(hx - 4, hy - 1, 9, '#323a32');
    p.rect(hx - 3, hy, 3, 2, '#171c17');
    p.rect(hx + 2, hy, 3, 2, '#171c17');
    // 庄严温和的极简石雕口鼻轮廓线
    p.vline(hx + 1, hy + 1, 3, '#4c574b');
    p.hline(hx - 1, hy + 4, 4, '#4c574b');
    p.setPart(SPRITE_PART.GLOW_FX);
    p.hline(hx - 2, hy, 2, '#6cf2a8', true);
    p.hline(hx + 2, hy, 2, '#99ffc2', true);
    p.px(hx + 3, hy, '#ffffff', true);

    // [7] 近侧（左前）实心连体「青苔巨岩大臂与原石重掌」（天然连体巨石块，力量感爆棚！）
    p.setPart(SPRITE_PART.FRONT_ARM);
    const lShX = bx - 13;
    const lShY = 26 + by;
    let lElX = bx - 16;
    let lElY = 39 + by;
    let lFiX = Math.max(8, bx - 11);
    let lFiY = 48 + by;
    if (isAtk && f === 0) {
      lElX = bx - 16;
      lElY = 33 + by;
      lFiX = Math.max(8, bx - 15);
      lFiY = 42 + by;
    } else if (isAtk && (f === 1 || f === 2)) {
      lElX = bx - 12;
      lElY = 37 + by;
      lFiX = bx - 5;
      lFiY = 45 + by;
    }

    // 厚重圆润的自然叠岩左大臂与前臂（100% 实心连体！）
    p.bezierRibbon([lShX, lShY], [lElX, lElY], [lFiX, lFiY], 9.8, 8.8, '#232923');
    p.bezierRibbon([lShX, lShY], [lElX + 1, lElY - 1], [lFiX + 1, lFiY - 1], 7.0, 6.2, '#7c8a7a');
    p.bezierRibbon([lShX + 1, lShY - 1], [lElX + 1, lElY - 2], [lFiX + 1, lFiY - 2], 3.0, 2.4, '#c4cfc0');
    // 缠绕左前臂的鲜活深绿古藤与嫩苔
    p.line(lElX - 3, lElY - 1, lElX + 4, lElY + 3, '#175930', 2);
    p.line(lElX - 2, lElY - 1, lElX + 3, lElY + 2, '#4bc76a', 1);
    p.ellipse(lShX - 2, lShY + 2, 3.8, 2.2, '#28914b');
    p.hline(lShX - 3, lShY + 1, 4, '#72e078');

    // 左前厚重风化原石巨掌
    p.setPart(SPRITE_PART.WEAPON);
    p.poly(
      [
        [lFiX - 6, lFiY - 5],
        [lFiX + 5, lFiY - 5],
        [lFiX + 7, lFiY + 1],
        [lFiX + 4, lFiY + 7],
        [lFiX - 5, lFiY + 7],
        [lFiX - 7, lFiY + 1],
      ],
      '#232923',
    );
    p.poly(
      [
        [lFiX - 4, lFiY - 4],
        [lFiX + 4, lFiY - 4],
        [lFiX + 5, lFiY + 1],
        [lFiX + 3, lFiY + 5],
        [lFiX - 4, lFiY + 5],
      ],
      '#94a191',
    );
    p.hline(lFiX - 4, lFiY - 4, 8, '#dae3d4');
    p.vline(lFiX + 1, lFiY - 1, 5, '#3b423a');
    p.vline(lFiX - 2, lFiY, 4, '#3b423a');

    // [8] 攻击演出：古神震岳「翡翠地脉震波弧 + 飞溅原石碎岩」（严控 x<=59，零裁切！）
    if (isAtk && f === 0) {
      drawHollowRing64(p, clampX64(rFiX, 8), clampY64(rFiY, 8), 6.2, 6.2, 0.8, '#1fa660', '#8cf5b8', '#ffffff');
    } else if (isAtk && (f === 1 || f === 2)) {
      drawSlashArc64(p, Math.min(46, rFiX - 2), clampY64(rFiY, 16), 11.5, 14.5, -1.25, 1.05, '#198f52', '#7cf5b0', '#ffffff');
      drawSlashArc64(p, Math.min(49, rFiX + 1), clampY64(rFiY + 1, 16), 8, 11, -1.0, 0.9, '#6e7d6c', '#d6e0d0', '#ffffff');
      // 震飞的两小块天然原石碎块与地脉绿星
      p.setPart(SPRITE_PART.WEAPON);
      p.poly([[54, clampY64(rFiY - 9, 6)], [57, clampY64(rFiY - 10, 6)], [58, clampY64(rFiY - 7, 6)], [55, clampY64(rFiY - 6, 6)]], '#8a9687');
      p.poly([[55, clampY64(rFiY + 9, 6)], [58, clampY64(rFiY + 8, 6)], [57, clampY64(rFiY + 11, 6)], [54, clampY64(rFiY + 11, 6)]], '#758273');
      drawSparkStar64(p, 57, clampY64(rFiY - 4, 6), 2, '#99ffc2');
      drawSparkStar64(p, 56, clampY64(rFiY + 6, 6), 1, '#e6fff2');
    } else {
      // 待机：一缕温柔飘浮的山林翠光萤火
      drawSparkStar64(p, clampX64(bx - 16, 4), clampY64(13 + by + Math.round(sway), 5), 1, '#9effc4');
      drawSparkStar64(p, clampX64(bx + 15, 4), clampY64(11 + by - Math.round(sway), 5), 1, '#d9ffec');
    }
  },
};
