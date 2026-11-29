/**
 * 召唤野生 3. 荆棘妖花（自然 3 阶 · 1×2 · 远程 + 无视障碍物 + 剧毒毒刺攻击）
 * v5 彻底告别“碎牙签紫海胆”！重铸华丽邪魅立体「巨型曼珠食人妖花」：
 * - 盘根错节苔藓藤根座 + 4 片宽厚立体大翡翠锯齿叶 + 侧生饱满待放绯红小花苞；
 * - 如眼镜蛇般昂首蓄势的粗壮弯曲翡翠荆棘主藤 + 缠绕深紫毒蔓；
 * - 5 片硕大饱满、外翻卷曲、猩红→绯橙→金边丝绒大花瓣（彻底告别 16 根细碎紫刺！）；
 * - 深邃暗紫锯齿雪白獠牙花口，中央吐出滴落荧光毒液的翡翠巨型毒花蕊，攻击暴射剧毒毒刺波！
 */

import { SPRITE_PART, type HdPixelPainter } from '../../../hdPixelEngine';
import type { RigPose, SpriteRigSpec } from '../../../voxelSprites';
import {
  drawHollowRing64,
  drawRadiantStar64,
  drawSparkStar64,
  HD_NATURE_BASE,
} from '../helpers';

export const HD_NATURE_WASPWORT_SPEC: SpriteRigSpec = {
  ...HD_NATURE_BASE,
  backdropTop: '#0c1a0e',
  backdropBottom: '#1f361b',
  backdropGlow: '#8cf554',
  avatarCrop: { x: 14, y: 4, size: 38 },
  portraitCrop: { x: 2, y: 2, w: 60, h: 66 },
  hdDraw: (p: HdPixelPainter, pose: RigPose) => {
    const isAtk = pose.state === 'attack';
    const isHit = pose.state === 'hit';
    const f = pose.frame;
    const phase = pose.phase * Math.PI * 2;
    const sway = Math.round(Math.sin(phase) * 1.6 + pose.flutter * 1.4);

    const bx = 28;
    const headX = isAtk && (f === 1 || f === 2) ? bx + 11 : isAtk && f === 0 ? bx - 1 : isHit ? bx - 3 : bx + 4 + Math.round(sway * 0.4);
    const headY = isAtk && f === 0 ? 22 : isAtk && (f === 1 || f === 2) ? 26 : 24 + Math.round(pose.breathY * 1.1);

    // [1] 盘根错节的深暗妖藤根座 + 宽厚立体大翡翠锯齿叶 + 侧生绯红伴生小花苞！
    p.setPart(SPRITE_PART.LEGS);
    p.ellipse(bx, 63, 19.5, 4.6, '#123015');
    p.ellipse(bx, 62, 15.0, 3.2, '#215925');
    // 左右舒展的宽大立体锯齿翠叶（清晰中脉与高光叶缘）
    p.poly([[bx - 2, 60], [bx - 16, 48], [bx - 24, 54], [bx - 20, 61], [bx - 8, 63]], '#134d1c');
    p.poly([[bx - 3, 60], [bx - 15, 50], [bx - 21, 55], [bx - 13, 61]], '#3eb842');
    p.line(bx - 3, 60, bx - 20, 54, '#a8ff78', 1);
    p.poly([[bx + 2, 60], [bx + 18, 49], [bx + 25, 55], [bx + 21, 61], [bx + 9, 63]], '#134d1c');
    p.poly([[bx + 3, 60], [bx + 17, 51], [bx + 22, 56], [bx + 14, 61]], '#3eb842');
    p.line(bx + 3, 60, bx + 21, 55, '#a8ff78', 1);
    // 前景双卷叶 + 左侧一朵饱满待放的小绯红副花苞（增加丰富层次！）
    p.poly([[bx - 3, 62], [bx - 14, 60], [bx - 11, 66], [bx - 2, 65]], '#27852e');
    p.poly([[bx + 3, 62], [bx + 15, 60], [bx + 11, 66], [bx + 2, 65]], '#27852e');
    p.bezierRibbon([bx - 5, 58], [bx - 14, 49], [bx - 17, 42 + Math.round(sway * 0.4)], 2.6, 1.4, '#1f7a2c');
    p.ellipse(bx - 17, 40 + Math.round(sway * 0.4), 3.6, 4.2, '#9e1934');
    p.ellipse(bx - 16, 39 + Math.round(sway * 0.4), 2.2, 2.8, '#ff5978');
    p.px(bx - 16, 37 + Math.round(sway * 0.4), '#ffe878');

    // [2] 眼镜蛇般昂首弓起的粗壮「翡翠荆棘妖藤主颈」+ 锋利暗紫棘刺！
    p.setPart(SPRITE_PART.TORSO);
    p.bezierRibbon([bx, 61], [bx - 10 + Math.round(sway * 0.4), 44], [headX - 6, headY + 3], 8.6, 5.8, '#11421a');
    p.bezierRibbon([bx + 1, 61], [bx - 8 + Math.round(sway * 0.4), 44], [headX - 5, headY + 3], 5.4, 3.6, '#3eb540');
    p.bezierRibbon([bx + 2, 60], [bx - 7 + Math.round(sway * 0.4), 43], [headX - 4, headY + 3], 2.0, 1.4, '#a6ff78');
    // 缠绕紫藤与锋利锐刺
    p.bezierRibbon([bx - 5, 57], [bx + 1, 46], [headX - 7, headY + 9], 2.2, 1.2, '#591652');
    p.poly([[bx - 10, 49], [bx - 16, 45], [bx - 8, 44]], '#b8245e');
    p.poly([[bx - 2, 42], [bx + 5, 38], [bx - 2, 37]], '#d93678');
    p.px(bx - 15, 45, '#ffe878');
    p.px(bx + 4, 38, '#ffe878');

    // [3] 3/4 侧仰盛开的「5 片硕大饱满外翻卷曲巨型曼珠花瓣」（优雅大块面丝绒渐变，彻底告别碎牙签！）
    // 后方承托的深碧锯齿大花萼
    p.setPart(SPRITE_PART.BACK_ACC);
    p.ellipse(headX - 4, headY, 9.5, 11.5, '#134d1c');
    p.ellipse(headX - 3, headY, 7.5, 9.5, '#2b8a34');

    // 5 片饱满优雅「水滴尖莲瓣状巨型曼珠妖花瓣」（有柔美瓣腹与锋利花尖，告别圆浆果感！）
    p.setPart(SPRITE_PART.HEADWEAR);
    const drawPointedPetal = (ang: number, len: number, width: number, colDark: string, colMain: string, colEdge: string) => {
      const ux = Math.cos(ang);
      const uy = Math.sin(ang);
      const nx = -uy;
      const ny = ux;
      const tipX = Math.max(5, Math.min(57, Math.round(headX + ux * len)));
      const tipY = Math.max(5, Math.min(47, Math.round(headY + uy * len)));
      const m1X = Math.round(headX + ux * (len * 0.56) + nx * width);
      const m1Y = Math.round(headY + uy * (len * 0.56) + ny * width);
      const m2X = Math.round(headX + ux * (len * 0.56) - nx * width);
      const m2Y = Math.round(headY + uy * (len * 0.56) - ny * width);
      p.poly([[headX, headY], [m1X, m1Y], [tipX, tipY], [m2X, m2Y]], colDark);
      p.poly(
        [
          [Math.round(headX + ux * 3), Math.round(headY + uy * 3)],
          [Math.round(headX + ux * (len * 0.56) + nx * (width * 0.72)), Math.round(headY + uy * (len * 0.56) + ny * (width * 0.72))],
          [Math.round(headX + ux * (len * 0.92)), Math.round(headY + uy * (len * 0.92))],
          [Math.round(headX + ux * (len * 0.56) - nx * (width * 0.72)), Math.round(headY + uy * (len * 0.56) - ny * (width * 0.72))],
        ],
        colMain,
      );
      p.line(Math.round(headX + ux * 5), Math.round(headY + uy * 5), tipX, tipY, colEdge, 1);
      p.px(tipX, tipY, '#ffe878', true);
    };
    const angles = [-1.58, -2.65, -0.58, 2.38, 0.65];
    angles.forEach((a, idx) => {
      const isRight = idx === 2 || idx === 4;
      drawPointedPetal(
        a + Math.sin(phase) * 0.04,
        isRight ? 17.5 : 19.0,
        isRight ? 6.6 : 7.4,
        idx % 2 === 0 ? '#690c26' : '#590b24',
        idx % 2 === 0 ? '#e6294a' : '#cc1e42',
        idx % 2 === 0 ? '#ff9480' : '#ff7096',
      );
    });

    // [4] 深邃暗紫丝绒巨花口 + 环生锐利雪白花齿 + 凶魅金眸 + 荧光毒翠花蕊毒刺！
    p.setPart(SPRITE_PART.NECK_HEAD);
    p.ellipse(headX + 1, headY, 8.8, 9.2, '#290826');
    p.ellipse(headX + 2, headY, 6.8, 7.2, '#591252');
    p.ellipse(headX + 3, headY, 4.4, 4.6, '#4de02e', true);
    p.ellipse(headX + 4, headY, 2.2, 2.4, '#e6ff80', true);
    // 环绕花口的锐利雪白獠牙齿（极具食人妖花威慑力！）
    p.poly([[headX + 4, headY - 7], [headX + 6, headY - 3], [headX + 2, headY - 4]], '#ffffff');
    p.poly([[headX + 4, headY + 7], [headX + 6, headY + 3], [headX + 2, headY + 4]], '#ffffff');
    p.px(headX - 1, headY - 5, '#ffe8f0');
    p.px(headX - 1, headY + 5, '#ffe8f0');
    // 花冠上方隐现一对妖异黄金斜眸
    p.setPart(SPRITE_PART.GLOW_FX);
    p.hline(headX - 1, headY - 6, 3, '#ffe852', true);
    p.hline(headX + 4, headY - 5, 3, '#fff5a6', true);

    // [5] 发光剧毒花蕊蜂针与三连毒刺激射（严格收于 x<=59 零裁切！）
    p.setPart(SPRITE_PART.WEAPON);
    if (isAtk && f === 0) {
      drawHollowRing64(p, Math.min(53, headX + 8), headY, 5.6, 5.6, 0.74, '#38b824', '#a6ff59', '#ffffff');
      drawRadiantStar64(p, Math.min(54, headX + 8), headY, 3, '#8cf547', '#ffffff');
    } else if (isAtk && (f === 1 || f === 2)) {
      p.setPart(SPRITE_PART.GLOW_FX);
      p.line(headX + 5, headY, 59, headY, '#52e62e', 3, true);
      p.line(headX + 6, headY, 59, headY, '#f0ff99', 1, true);
      p.line(headX + 5, headY - 3, 57, headY - 7, '#8cff47', 2, true);
      p.line(headX + 5, headY + 3, 57, headY + 7, '#ffe052', 2, true);
      drawRadiantStar64(p, 57, headY, 3, '#c7ff66', '#ffffff');
      drawSparkStar64(p, 55, headY - 8, 2, '#ffe878');
    } else {
      const tipX = Math.min(56, headX + 14);
      p.bezierRibbon([headX + 4, headY], [headX + 9, headY - 1], [tipX, headY], 2.4, 0.7, '#66eb38', true);
      p.px(tipX, headY, '#f0ff99', true);
      // 悬滴一滴荧光翡翠毒露！
      p.setPart(SPRITE_PART.GLOW_FX);
      p.ellipse(tipX - 2, headY + 4 + Math.round(Math.sin(phase) * 1.2), 1.4, 2.0, '#8cff47', true);
      drawSparkStar64(p, Math.min(58, tipX + 1), headY - 3, 1, '#f0ff99');
    }
  },
};
