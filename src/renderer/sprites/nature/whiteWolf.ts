/**
 * 3. 白狼哨（翠岚灵境 T1-B · 1×1 · 高速 + 双重攻击连咬）
 * v7 同步对标镇守狛犬/梦境兽平滑肌肉过渡精雕升级——妖怪之山「雪银苍鬃神道白狼哨」：
 * - 同层平滑肌肉过渡（彻底消除腿部与躯干间的僵尸黑断缝！）；
 * - 饱满俊朗白狼首（立耳粉内耳 + 丰盈颊鬃 + 炯炯 4×2 苍翠狼眸带白高光 + 精悍吻鼻）；
 * - 醒目「红白神道注连绳 + 纸垂 + 璀璨金铃铛」+ 蓬松苍银大狼尾 + 双重连咬苍青金白双爪弧！
 */

import { drawSlashArc64, SPRITE_PART, type HdPixelPainter } from '../../hdPixelEngine';
import type { RigPose, SpriteRigSpec } from '../../voxelSprites';
import {
  drawShimenawaNecklace64,
  drawSparkStar64,
  HD_NATURE_BASE,
} from './helpers';

export const HD_NATURE_WHITE_WOLF_SPEC: SpriteRigSpec = {
  ...HD_NATURE_BASE,
  backdropTop: '#0b1824',
  backdropBottom: '#1a3647',
  backdropGlow: '#6ef2cc',
  avatarCrop: { x: 20, y: 10, size: 35 },
  portraitCrop: { x: 2, y: 7, w: 60, h: 59 },
  hdDraw: (p: HdPixelPainter, pose: RigPose) => {
    const isAtk = pose.state === 'attack';
    const isMove = pose.state === 'move';
    const isHit = pose.state === 'hit';
    const f = pose.frame;
    const fl = Math.round(pose.flutter * 2.2);

    let hipX = 18;
    let hipY = 47;
    let chestX = 33;
    let chestY = 41;
    let headX = 40;
    let headY = 28;
    let farHind: [number, number] = [10, 63];
    let nearHind: [number, number] = [17, 65];
    let farFore: [number, number] = [36, 63];
    let nearForeKnee: [number, number] = [40, 52];
    let nearFore: [number, number] = [43, 64];
    let roarOpen = false;
    let clawFlash = false;

    if (isAtk) {
      if (f === 0) {
        hipX = 17; hipY = 50; chestX = 30; chestY = 45; headX = 38; headY = 34;
        farHind = [9, 63]; nearHind = [16, 65];
        farFore = [37, 63]; nearForeKnee = [36, 55]; nearFore = [42, 64];
        roarOpen = true;
      } else if (f === 1 || f === 2) {
        hipX = 14; hipY = 46; chestX = 29; chestY = 38; headX = 38; headY = 25;
        farHind = [7, 61]; nearHind = [13, 64];
        farFore = [40, 47]; nearForeKnee = [39, 40]; nearFore = [46, 39];
        roarOpen = true;
        clawFlash = true;
      } else {
        hipX = 18; hipY = 48; chestX = 33; chestY = 42; headX = 40; headY = 29;
        farHind = [11, 63]; nearHind = [18, 65];
        farFore = [36, 63]; nearForeKnee = [40, 53]; nearFore = [43, 63];
      }
    } else if (isMove) {
      if (f === 0) {
        hipX = 16; hipY = 46; chestX = 33; chestY = 40; headX = 42; headY = 28;
        farHind = [6, 59]; nearHind = [11, 61];
        farFore = [45, 55]; nearForeKnee = [42, 46]; nearFore = [50, 52];
      } else if (f === 1) {
        hipX = 19; hipY = 42; chestX = 34; chestY = 38; headX = 42; headY = 26;
        farHind = [12, 57]; nearHind = [17, 59];
        farFore = [39, 57]; nearForeKnee = [41, 48]; nearFore = [45, 58];
      } else if (f === 2) {
        hipX = 21; hipY = 47; chestX = 33; chestY = 42; headX = 41; headY = 30;
        farHind = [20, 62]; nearHind = [26, 63];
        farFore = [31, 62]; nearForeKnee = [35, 53]; nearFore = [36, 63];
      } else {
        hipX = 17; hipY = 44; chestX = 33; chestY = 39; headX = 42; headY = 27;
        farHind = [8, 61]; nearHind = [14, 63];
        farFore = [43, 52]; nearForeKnee = [41, 44]; nearFore = [48, 49];
      }
    } else if (isHit) {
      hipX = 15; hipY = 50; chestX = 28; chestY = 46; headX = 35; headY = 34;
      farHind = [8, 63]; nearHind = [15, 65];
      farFore = [34, 63]; nearForeKnee = [35, 54]; nearFore = [39, 62];
    } else {
      const by = Math.round(pose.breathY * 1.1);
      hipY = 47 + by;
      chestY = 41 + by;
      headY = 28 + by;
      nearForeKnee = [40, 52 + by];
      nearFore = [43, 64];
    }

    const drawSilverPaw = (px: number, py: number, isNear: boolean) => {
      p.ellipse(px + 1, py - 1, isNear ? 3.8 : 3.2, 2.2, isNear ? '#9cb3cc' : '#657d99');
      p.hline(px - 1, py - 1, 4, isNear ? '#ffffff' : '#bfd2e6');
      p.px(px + 4, py, isNear ? '#7cf5d4' : '#63a89a', isNear);
    };

    // [1] 蓬松如雪云飘卷的「苍银雪白大狼尾」
    p.setPart(SPRITE_PART.BACK_ACC);
    const tailTipX = Math.max(4, hipX - 14);
    const tailTipY = Math.max(19, hipY - 16 + fl);
    p.bezierRibbon([hipX - 5, hipY - 1], [hipX - 14, hipY - 2], [tailTipX + 2, tailTipY + 4], 7.0, 2.4, '#7d97b3');
    p.bezierRibbon([hipX - 6, hipY - 2], [hipX - 14, hipY - 5], [tailTipX + 1, tailTipY + 1], 5.0, 1.7, '#dceefa');
    p.bezierRibbon([hipX - 7, hipY - 3], [hipX - 13, hipY - 7], [tailTipX, tailTipY], 2.6, 1.0, '#ffffff');

    // [2] 远侧冷蓝灰屈节狼肢
    p.setPart(SPRITE_PART.LEGS);
    const fHockX = Math.round((hipX + farHind[0]) * 0.5) - 3;
    const fHockY = Math.round((hipY + farHind[1]) * 0.5);
    p.bezierRibbon([hipX - 2, hipY + 3], [fHockX, fHockY], [farHind[0], farHind[1] - 1], 5.4, 2.2, '#69839e');
    drawSilverPaw(farHind[0], farHind[1], false);
    p.bezierRibbon([chestX + 1, chestY + 3], [Math.round((chestX + farFore[0]) * 0.5) + 1, Math.round((chestY + farFore[1]) * 0.5)], [farFore[0], farFore[1] - 1], 4.8, 2.1, '#7993ad');
    drawSilverPaw(farFore[0], farFore[1], false);

    // [3] 健美雪狼躯干 + 同层无缝融合近侧四肢（彻底告别黑断缝！）
    p.setPart(SPRITE_PART.TORSO);
    p.bezierRibbon([hipX, hipY], [Math.round((hipX + chestX) * 0.5), Math.round((hipY + chestY) * 0.5) + 1], [chestX, chestY], 11.4, 13.6, '#8da6bf');
    p.ellipse(hipX, hipY, 7.8, 6.2, '#a3bbd4');
    p.ellipse(hipX + 1.5, hipY - 1.5, 5.6, 4.2, '#edf6ff');
    p.ellipse(chestX, chestY, 9.2, 7.8, '#bad0e6');
    p.ellipse(chestX + 1, chestY - 1.5, 7.2, 5.8, '#ffffff');
    // 苍蓝脊毛流光过渡
    p.bezierRibbon([hipX - 3, hipY - 4], [Math.round((hipX + chestX) * 0.5), chestY - 5], [chestX + 2, chestY - 6], 2.4, 2.8, '#5a809e');
    // 同层无缝融合近侧后腿与前腿
    const nHockX = Math.round((hipX + nearHind[0]) * 0.5) - 3;
    const nHockY = Math.round((hipY + nearHind[1]) * 0.5) + 1;
    p.bezierRibbon([hipX + 1, hipY + 2], [nHockX, nHockY], [nearHind[0], nearHind[1] - 2], 6.8, 2.4, '#a6bfd6');
    p.bezierRibbon([hipX + 2, hipY + 1], [nHockX + 1, nHockY], [nearHind[0] + 1, nearHind[1] - 2], 4.0, 1.4, '#ffffff');
    drawSilverPaw(nearHind[0], nearHind[1], true);

    p.bezierRibbon([chestX + 2, chestY + 2], [nearForeKnee[0], nearForeKnee[1]], [nearFore[0], nearFore[1] - 2], 6.0, 2.3, '#b5cce3');
    p.bezierRibbon([chestX + 3, chestY + 1], [nearForeKnee[0] + 1, nearForeKnee[1] - 1], [nearFore[0] + 1, nearFore[1] - 2], 3.4, 1.3, '#ffffff');
    drawSilverPaw(nearFore[0], nearFore[1], true);

    // [4] 颈间蓬松雪白颈鬃 + 妖怪之山标志性「红白神道注连绳 + 纸垂 + 璀璨金铃铛」
    p.setPart(SPRITE_PART.APRON_WAIST);
    drawShimenawaNecklace64(p, chestX - 1, chestY - 5, chestX + 7, chestY + 2, fl);

    // [5] 俊朗饱满雪狼首（蓬松颊毛 + 立耳粉内耳 + 4×2 苍青亮狼眸带高光 + 优雅吻鼻！）
    const hx = headX;
    const hy = headY;
    p.setPart(SPRITE_PART.NECK_HEAD);
    p.bezierRibbon([chestX, chestY - 3], [chestX + 4, Math.round((chestY + hy) * 0.5)], [hx - 2, hy + 2], 10.6, 7.6, '#a6bfd6');
    p.bezierRibbon([chestX + 1, chestY - 3], [chestX + 5, Math.round((chestY + hy) * 0.5)], [hx - 1, hy + 2], 7.4, 5.4, '#ffffff');
    p.ellipse(hx - 4, hy + 2, 6.2, 5.4, '#e3effa');

    // 尖锐立耳（外冷银、内淡樱粉）
    p.setPart(SPRITE_PART.HEADWEAR);
    const earDrop = isHit ? 4 : 0;
    p.poly([[hx - 5, hy - 3], [hx - 10, hy - 14 + earDrop], [hx - 1, hy - 7]], '#8ca6bf');
    p.poly([[hx - 5, hy - 4], [hx - 8, hy - 12 + earDrop], [hx - 2, hy - 7]], '#f59eb2');
    p.poly([[hx + 1, hy - 4], [hx, hy - 15 + earDrop], [hx + 6, hy - 5]], '#d6e8f7');
    p.poly([[hx + 1, hy - 5], [hx + 1, hy - 12 + earDrop], [hx + 4, hy - 5]], '#ffb8c8');

    // 饱满俊美狼首与修长鼻吻（柔和曲线！）
    p.setPart(SPRITE_PART.NECK_HEAD);
    p.ellipse(hx + 1, hy, 7.6, 6.4, '#b5cce3');
    p.ellipse(hx + 1.5, hy - 0.5, 6.4, 5.4, '#ffffff');
    p.poly([[hx + 4, hy - 2], [hx + 13, hy + 1], [hx + 12, hy + 4], [hx + 3, hy + 5]], '#e6f2fc');
    p.poly([[hx + 4, hy - 2], [hx + 12, hy + 1], [hx + 4, hy + 3]], '#ffffff');
    p.setPart(SPRITE_PART.FACE_FEATURES);
    p.rect(hx + 11, hy, 2, 2, '#1e293b');
    // 锐利眉骨 + 4×2 苍翠狼神大眸（带晶亮白高光！）
    p.line(hx, hy - 3, hx + 6, hy - 2, '#1d364d', 2);
    p.rect(hx + 1, hy - 2, 4, 2, '#16283b');
    p.setPart(SPRITE_PART.GLOW_FX);
    p.rect(hx + 2, hy - 2, 3, 2, '#47f0cc', true);
    p.px(hx + 2, hy - 2, '#ffffff', true);
    // 优雅锐利狼口与小犬齿
    p.setPart(SPRITE_PART.FACE_FEATURES);
    if (roarOpen) {
      p.poly([[hx + 3, hy + 3], [hx + 11, hy + 3], [hx + 9, hy + 7], [hx + 2, hy + 6]], '#7a1628');
      p.vline(hx + 9, hy + 3, 2, '#ffffff');
      p.px(hx + 5, hy + 3, '#ffffff');
      p.px(hx + 7, hy + 6, '#ffffff');
    } else {
      p.hline(hx + 4, hy + 4, 7, '#758ca3');
      p.px(hx + 9, hy + 3, '#ffffff');
    }

    // [6] 攻击帧「双重连咬」双层苍青金白交叉爪光（严格收于 x<=59 零裁切！）
    if (clawFlash) {
      drawSlashArc64(p, 47, 34, 9, 11, -1.15, 1.0, '#1ab894', '#78f5d8', '#ffffff');
      drawSlashArc64(p, 50, 36, 8, 10, -1.0, 0.9, '#e6b23a', '#ffe878', '#ffffff');
      drawSparkStar64(p, 57, 27, 2, '#78f5d8');
      drawSparkStar64(p, 57, 43, 2, '#ffe878');
    }
  },
};
