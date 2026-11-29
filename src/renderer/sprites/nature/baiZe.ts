/**
 * 7. 圣林白泽（翠岚灵境 T3-B · 2×2 · 圣光致盲 + 额外 20% 魔抗总 25%）
 * v7 直接对标梦境兽绝美奇兽黄金骨架与动态扬蹄姿态彻底推倒重铸——「昆仑圣林·九目玉角白泽神麒」：
 * - 彻底告别 v4 “四根直立白柱木板凳 + 瘦羊脖 + 细线小眼”！
 * - 待机即昂首扬起近侧前蹄踏云的神骏麒麟/天马体态 + 同层无缝柔和肌理（零关节黑断缝！）；
 * - 温润玉脂白毛（冷青玉影 → 莹白柔光）+ 从额顶顺 S 弯颈背瀑布般垂流的「翡翠苍青丝绸长鬃」与「祥云卷浪瑞尾」；
 * - 俊逸高贵瑞兽龙驹首（额心黄金第三灵眼宝石 + 4×2 炯炯碧玉金眸带白高光 + 颌下轻飘白玉短仙须 + 分杈鎏金双玉鹿角！）；
 * - 3 颗围绕身周 3D 轨道悬浮的「翠金圣光结界灵珠」（呼应 25% 魔抗！），攻击人立扬蹄绽放双层圆弧圣光致盲神辉！
 */

import { drawSlashArc64, SPRITE_PART, type HdPixelPainter } from '../../hdPixelEngine';
import type { RigPose, SpriteRigSpec } from '../../voxelSprites';
import {
  drawRadiantStar64,
  drawSacredHorn64,
  drawSparkStar64,
  HD_NATURE_BASE,
} from './helpers';

export const HD_NATURE_BAI_ZE_SPEC: SpriteRigSpec = {
  ...HD_NATURE_BASE,
  backdropTop: '#081b21',
  backdropBottom: '#153b3d',
  backdropGlow: '#8cf5dc',
  avatarCrop: { x: 20, y: 4, size: 36 },
  portraitCrop: { x: 2, y: 2, w: 60, h: 66 },
  hdDraw: (p: HdPixelPainter, pose: RigPose) => {
    const isAtk = pose.state === 'attack';
    const isMove = pose.state === 'move';
    const isHit = pose.state === 'hit';
    const f = pose.frame;
    const phase = pose.phase * Math.PI * 2;
    const fl = Math.round(pose.flutter * 2.2);

    // 直接采用梦境兽最优雅的「前蹄微扬踏云」神骏麒麟骨骼关键帧！
    let hipX = 19;
    let hipY = 46;
    let chestX = 33;
    let chestY = 39;
    let headX = 38;
    let headY = 23;
    let farHind: [number, number] = [11, 63];
    let nearHind: [number, number] = [18, 65];
    let farFore: [number, number] = [36, 63];
    let nearForeKnee: [number, number] = [40, 49];
    let nearFore: [number, number] = [44, 57];
    let waveStage: 0 | 1 | 2 = 0;
    let eyeFlare = false;

    if (isAtk) {
      if (f === 0) {
        // 圣兽优雅人立扬起前蹄，玉角汇聚圣光！
        hipX = 19; hipY = 49; chestX = 27; chestY = 35; headX = 33; headY = 20;
        farHind = [11, 63]; nearHind = [19, 65];
        farFore = [38, 48]; nearForeKnee = [36, 40]; nearFore = [44, 37];
        eyeFlare = true;
      } else if (f === 1) {
        hipX = 15; hipY = 45; chestX = 28; chestY = 38; headX = 34; headY = 23;
        farHind = [7, 60]; nearHind = [14, 63];
        farFore = [38, 50]; nearForeKnee = [37, 43]; nearFore = [45, 44];
        waveStage = 1;
        eyeFlare = true;
      } else if (f === 2) {
        hipX = 17; hipY = 46; chestX = 31; chestY = 39; headX = 37; headY = 24;
        farHind = [10, 62]; nearHind = [17, 64];
        farFore = [39, 54]; nearForeKnee = [39, 47]; nearFore = [46, 51];
        waveStage = 2;
        eyeFlare = true;
      } else {
        hipX = 19; hipY = 47; chestX = 33; chestY = 40; headX = 38; headY = 23;
        farHind = [11, 63]; nearHind = [18, 65];
        farFore = [36, 63]; nearForeKnee = [40, 50]; nearFore = [44, 60];
      }
    } else if (isMove) {
      if (f === 0) {
        hipX = 16; hipY = 45; chestX = 32; chestY = 38; headX = 39; headY = 22;
        farHind = [8, 61]; nearHind = [14, 63]; farFore = [42, 59]; nearForeKnee = [41, 47]; nearFore = [48, 55];
      } else if (f === 1) {
        hipX = 19; hipY = 40; chestX = 33; chestY = 34; headX = 39; headY = 19;
        farHind = [12, 54]; nearHind = [17, 56]; farFore = [39, 51]; nearForeKnee = [41, 42]; nearFore = [46, 48];
      } else if (f === 2) {
        hipX = 21; hipY = 46; chestX = 34; chestY = 39; headX = 40; headY = 23;
        farHind = [16, 62]; nearHind = [22, 64]; farFore = [36, 62]; nearForeKnee = [39, 50]; nearFore = [42, 60];
      } else {
        hipX = 17; hipY = 43; chestX = 32; chestY = 36; headX = 39; headY = 21;
        farHind = [9, 58]; nearHind = [15, 60]; farFore = [43, 55]; nearForeKnee = [41, 45]; nearFore = [48, 51];
      }
    } else if (isHit) {
      const back = f === 0 ? -4 : -2;
      hipX = 18 + back; hipY = 49; chestX = 29 + back; chestY = 43; headX = 34 + back; headY = 27;
      farHind = [11 + back, 63]; nearHind = [17 + back, 65];
      farFore = [35 + back, 62]; nearForeKnee = [35 + back, 52]; nearFore = [39 + back, 59];
    } else {
      const by = Math.round(pose.breathY * 1.2);
      hipY = 46 + by;
      chestY = 39 + by;
      headY = 23 + by;
      nearForeKnee = [40, 49 + by];
      nearFore = [44, 56 + by];
    }

    // 环绕圣林白泽的「翠金魔抗圣光灵珠」（3D 椭圆轨道，一眼展现 25% 魔抗结界！）
    const drawSacredOrb64 = (ox: number, oy: number, variant: number, isFront: boolean) => {
      p.setPart(isFront ? SPRITE_PART.GLOW_FX : SPRITE_PART.BACK_ACC);
      const outer = variant === 0 ? '#24d9a6' : variant === 1 ? '#f5c43b' : '#5ce8e0';
      const inner = variant === 0 ? '#c4ffed' : variant === 1 ? '#fff7bd' : '#e6ffff';
      p.ellipse(ox, oy, 2.7, 2.7, outer, true);
      p.ellipse(ox, oy, 1.4, 1.4, inner, true);
      p.px(ox - 1, oy - 1, '#ffffff', true);
    };

    // 精致斜切「鎏金圣蹄 + 飘逸翡翠距毛」
    const drawSacredHoof = (fx: number, fy: number, isNear: boolean) => {
      p.line(fx - 3, fy - 2, fx, fy - 3, isNear ? '#6ef5d4' : '#3ea390', 1, true);
      p.poly(
        [
          [fx - 2, fy - 2],
          [fx + 2, fy - 2],
          [fx + 4, fy + 1],
          [fx - 1, fy + 1],
        ],
        isNear ? '#e6ac24' : '#9c6e14',
      );
      p.hline(fx - 1, fy - 1, 4, isNear ? '#fff5a6' : '#e0b852');
      p.px(fx + 3, fy, '#ffffff', isNear);
    };

    // [1] 后景 3D 椭圆轨道圣光结界灵珠
    const orbRadius = isAtk && f === 0 ? 15 : 20;
    for (let i = 0; i < 3; i++) {
      const a = phase + (i * Math.PI * 2) / 3;
      if (Math.sin(a) < 0) {
        const ox = Math.max(5, Math.min(58, Math.round(chestX - 3 + Math.cos(a) * orbRadius)));
        const oy = Math.max(24, Math.min(61, Math.round(chestY + 3 + Math.sin(a) * 7 - Math.cos(a) * 2)));
        drawSacredOrb64(ox, oy, i, false);
      }
    }

    // [2] 流动卷曲「翡翠祥云大瑞尾」（宛若仙云卷浪！）
    p.setPart(SPRITE_PART.BACK_ACC);
    const tx = Math.max(5, hipX - 13);
    const ty = Math.max(19, hipY - 12 + fl);
    p.bezierRibbon([hipX - 5, hipY - 1], [hipX - 13, hipY - 2], [tx + 2, ty + 3], 5.6, 2.2, '#167a6b');
    p.bezierRibbon([hipX - 6, hipY - 2], [hipX - 13, hipY - 4], [tx + 1, ty], 3.4, 1.4, '#66f0c8', true);
    p.ellipse(tx + 2, ty + 1, 4.4, 3.4, '#24ad92');
    p.ellipse(tx + 1, ty - 2, 3.2, 2.5, '#c4fff0', true);
    p.px(tx + 1, ty - 2, '#ffffff', true);

    // [3] 远侧纤健玉白瑞兽肢 + 鎏金圣蹄
    p.setPart(SPRITE_PART.LEGS);
    p.bezierRibbon([hipX - 3, hipY + 3], [Math.round((hipX + farHind[0]) * 0.5) - 2, Math.round((hipY + farHind[1]) * 0.5)], [farHind[0], farHind[1] - 1], 4.8, 2.0, '#7ea8b0');
    drawSacredHoof(farHind[0], farHind[1], false);
    p.bezierRibbon([chestX + 1, chestY + 3], [Math.round((chestX + farFore[0]) * 0.5) + 1, Math.round((chestY + farFore[1]) * 0.5)], [farFore[0], farFore[1] - 1], 4.4, 1.9, '#8fb8bf');
    drawSacredHoof(farFore[0], farFore[1], false);

    // [4] 优雅丰润玉脂白麒麟躯干 + 同层无缝融合近侧四肢（彻底消除黑缝拼接感！）
    p.setPart(SPRITE_PART.TORSO);
    p.bezierRibbon([hipX, hipY], [Math.round((hipX + chestX) * 0.5), Math.round((hipY + chestY) * 0.5) + 2], [chestX, chestY], 12.2, 13.8, '#95b8c2');
    p.ellipse(hipX, hipY, 7.8, 6.6, '#a8c8d1');
    p.ellipse(hipX + 1.5, hipY - 1.5, 5.8, 4.6, '#eaf7fa');
    p.ellipse(chestX, chestY, 8.8, 7.6, '#bdd9e0');
    p.ellipse(chestX + 1.5, chestY - 1.5, 6.6, 5.6, '#ffffff');
    // 胸背淡雅金玉麒麟纹锦鞍（轻盈高贵不笨重！）
    const midX = Math.round((hipX + chestX) * 0.5);
    const midY = Math.round((hipY + chestY) * 0.5);
    p.poly([[midX - 5, midY - 4], [midX + 6, midY - 5], [midX + 4, midY + 1], [midX - 4, midY + 1]], '#14856e');
    p.poly([[midX - 3, midY - 4], [midX + 4, midY - 4], [midX + 3, midY], [midX - 2, midY]], '#47e0b8');
    p.hline(midX - 4, midY + 1, 9, '#ffe478');
    p.px(midX + 1, midY - 2, '#fff8bd', true);
    // 同层柔和衔接的近侧修长瑞兽四肢（肌肉饱满→踝细→鎏金圣蹄！）
    const hHockX = Math.round((hipX + nearHind[0]) * 0.5) - 2;
    const hHockY = Math.round((hipY + nearHind[1]) * 0.5) + 1;
    p.bezierRibbon([hipX, hipY + 3], [hHockX, hHockY], [nearHind[0], nearHind[1] - 2], 6.4, 2.2, '#b2d1d9');
    p.bezierRibbon([hipX + 1, hipY + 2], [hHockX + 1, hHockY], [nearHind[0] + 1, nearHind[1] - 2], 3.6, 1.2, '#ffffff');
    drawSacredHoof(nearHind[0], nearHind[1], true);

    p.bezierRibbon([chestX + 2, chestY + 2], [nearForeKnee[0], nearForeKnee[1]], [nearFore[0], nearFore[1] - 2], 5.6, 2.1, '#c4dfe6');
    p.bezierRibbon([chestX + 3, chestY + 1], [nearForeKnee[0] + 1, nearForeKnee[1] - 1], [nearFore[0] + 1, nearFore[1] - 2], 2.8, 1.1, '#ffffff');
    drawSacredHoof(nearFore[0], nearFore[1], true);

    // 颈间绯红鎏金神道项带 + 璀璨金铃
    p.setPart(SPRITE_PART.APRON_WAIST);
    p.line(chestX - 5, chestY - 5, chestX + 7, chestY + 1, '#a61c34', 3);
    p.line(chestX - 4, chestY - 5, chestX + 6, chestY, '#ff6e82', 1);
    p.setPart(SPRITE_PART.GLOW_FX);
    p.ellipse(chestX + 6, chestY + 2, 2.6, 2.6, '#ffe066', true);
    p.px(chestX + 5, chestY + 1, '#ffffff', true);

    // [5] 优雅天鹅弧 S 弯玉颈 + 瀑布般垂流的「翡翠苍青丝绸长鬃」+ 俊逸麒麟白泽首 + 分杈鎏金双玉角！
    const hx = headX;
    const hy = headY;
    p.setPart(SPRITE_PART.NECK_HEAD);
    p.bezierRibbon([chestX - 1, chestY - 2], [chestX + 1, Math.round((chestY + hy) * 0.5)], [hx, hy + 2], 8.2, 5.4, '#a8c8d1');
    p.bezierRibbon([chestX + 1, chestY - 2], [chestX + 2, Math.round((chestY + hy) * 0.5)], [hx + 1, hy + 2], 5.2, 3.4, '#ffffff');

    // 从头顶顺 S 颈背飞舞流泻的「翡翠苍青丝绸长鬃」（宛若神兽光环！）
    p.setPart(SPRITE_PART.BACK_HAIR);
    p.bezierRibbon([hx - 2, hy - 5], [hx - 12 + fl * 0.4, hy + 2], [chestX - 11 + fl * 0.6, chestY - 2], 6.0, 2.0, '#137a69');
    p.bezierRibbon([hx - 2, hy - 4], [hx - 10 + fl * 0.3, hy + 2], [chestX - 8 + fl * 0.5, chestY - 3], 3.6, 1.3, '#47e8bd', true);
    p.bezierRibbon([hx - 1, hy - 5], [hx - 7 + fl * 0.3, hy], [chestX - 6 + fl * 0.4, chestY - 5], 1.6, 0.7, '#e6fff9', true);

    // 修长后掠瑞兽尖耳（带淡樱粉内耳）
    p.setPart(SPRITE_PART.HEADWEAR);
    const earDrop = isHit ? 4 : 0;
    p.poly([[hx - 4, hy - 4], [hx - 11, hy - 11 + earDrop], [hx - 1, hy - 7]], '#8cb0ba');
    p.poly([[hx - 4, hy - 5], [hx - 9, hy - 10 + earDrop], [hx - 2, hy - 7]], '#ffadc2');
    p.poly([[hx + 1, hy - 5], [hx - 2, hy - 13 + earDrop], [hx + 6, hy - 5]], '#d9eef2');
    p.poly([[hx + 1, hy - 6], [hx - 1, hy - 11 + earDrop], [hx + 4, hy - 6]], '#ffd1de');

    // 标志性晶莹分杈「鎏金玉鹿双角」（温润暖金+玉白，严控 y>=5 零顶部裁切！）
    const hornTipX = Math.min(54, hx + 11);
    const hornTipY = Math.max(5, hy - 15);
    drawSacredHorn64(p, hx - 1, hy - 5, hx + 1, Math.max(8, hy - 11), Math.min(50, hx + 5), Math.max(6, hy - 14), {
      baseWidth: 2.5,
      shadeColor: '#b8821c',
      mainColor: '#fff5b8',
      hiColor: '#ffffff',
      goldBandColor: '#ffe052',
    });
    drawSacredHorn64(p, hx + 3, hy - 5, hx + 7, Math.max(8, hy - 11), hornTipX, hornTipY, {
      baseWidth: 2.9,
      shadeColor: '#c98e1e',
      mainColor: '#fff8cc',
      hiColor: '#ffffff',
      goldBandColor: '#ffe052',
      branch: [Math.min(56, hx + 13), Math.max(7, hy - 10)],
    });

    // 俊逸高贵流线白泽/麒麟首（完整雕塑鼻梁与柔润腮线 + 额心黄金第三灵眼 + 炯炯碧玉大眼！）
    p.setPart(SPRITE_PART.NECK_HEAD);
    p.poly(
      [
        [hx - 4, hy - 5],
        [hx + 5, hy - 5],
        [hx + 14, hy + 1],
        [hx + 13, hy + 5],
        [hx + 4, hy + 6],
        [hx - 4, hy + 4],
      ],
      '#99bcc4',
    );
    p.poly(
      [
        [hx - 2, hy - 4],
        [hx + 5, hy - 4],
        [hx + 13, hy + 1],
        [hx + 12, hy + 4],
        [hx + 3, hy + 5],
        [hx - 2, hy + 3],
      ],
      '#ffffff',
    );
    p.line(hx + 4, hy - 3, hx + 13, hy + 1, '#e6fff9', 1);
    // 腮侧向后轻飘的雅致「白泽瑞兽龙须」（沿下颌优雅后掠，绝不垂直挡颈造成张大嘴错觉！）
    p.bezierRibbon([hx + 8, hy + 4], [hx + 3, hy + 7], [hx - 3 + fl * 0.4, hy + 6], 1.5, 0.6, '#47e8bd');
    p.line(hx + 7, hy + 4, hx + 2, hy + 6, '#ffffff', 1);
    // 精巧鼻尖 + 宁静优雅嘴线 + 额心「圣林白泽黄金第三灵眼宝石」
    p.setPart(SPRITE_PART.FACE_FEATURES);
    p.rect(hx + 12, hy + 1, 2, 2, '#5a828c');
    p.hline(hx + 7, hy + 4, 4, '#8db5bd');
    p.setPart(SPRITE_PART.GLOW_FX);
    p.px(hx + 4, hy - 3, '#ffe052', true);
    p.px(hx + 5, hy - 3, '#ffffff', true);
    // 温润璀璨 4×2 翡翠碧玉神眸（深青睫线 + 清透翡翠虹膜 + 亮白星点高光，施法帧也清澈动人！）
    p.setPart(SPRITE_PART.FACE_FEATURES);
    if (pose.expr === 'hurt') {
      p.hline(hx + 2, hy, 4, '#1b4745');
    } else if (pose.blink) {
      p.hline(hx + 2, hy + 1, 4, '#245c59');
    } else {
      p.hline(hx + 2, hy - 1, 5, '#0c3330');
      p.setPart(SPRITE_PART.GLOW_FX);
      p.rect(hx + 3, hy, 4, 2, eyeFlare ? '#47f5d2' : '#18cca2', true);
      p.px(hx + 3, hy, '#ffffff', true);
      p.px(hx + 6, hy + 1, '#c4fff0', true);
    }

    // [6] 前景 3D 椭圆轨道圣光灵珠（优雅环绕身躯胸腹，绝不遮挡面部轮廓！）
    for (let i = 0; i < 3; i++) {
      const a = phase + (i * Math.PI * 2) / 3;
      if (Math.sin(a) >= 0) {
        const ox = Math.max(5, Math.min(58, Math.round(chestX - 3 + Math.cos(a) * orbRadius)));
        const oy = Math.max(24, Math.min(61, Math.round(chestY + 3 + Math.sin(a) * 7 - Math.cos(a) * 2)));
        drawSacredOrb64(ox, oy, i, true);
      }
    }

    // [7] 攻击净空「双层圆弧圣光致盲神辉 + 璀璨金玉八芒圣星」（严格 x<=59 零裁切！）
    if (waveStage === 1) {
      drawSlashArc64(p, 45, 29, 8, 12, -1.15, 1.15, '#17bd91', '#ffe066', '#ffffff');
      drawSlashArc64(p, 50, 29, 8, 15, -1.1, 1.1, '#47e8bd', '#fff5a6', '#ffffff');
      drawRadiantStar64(p, 54, 29, 4, '#ffe866', '#ffffff');
    } else if (waveStage === 2) {
      drawSlashArc64(p, 50, 29, 8, 14, -1.1, 1.1, '#24d9a6', '#ffe878', '#ffffff');
      drawSparkStar64(p, 57, 21, 2, '#ffe878');
      drawSparkStar64(p, 57, 38, 2, '#8cf5dc');
    } else if (isAtk && f === 0) {
      drawRadiantStar64(p, Math.min(55, hornTipX + 1), Math.max(6, hornTipY), 3, '#ffe866', '#ffffff');
    } else {
      drawSparkStar64(p, Math.min(56, hornTipX), Math.max(6, hornTipY), 2, '#ffe878');
    }
  },
};
