/**
 * 秩序阵营 T3-B 兵种：战斗 II 型（creature_combat_mk2）HD 像素绘谱。
 */

import {
  drawSlashArc64,
  SPRITE_PART,
  type HdPixelPainter,
} from '../../hdPixelEngine';
import type { RigPose, SpriteRigSpec } from '../../voxelSprites';
import { HD_BASE } from './helpers';

// 枪灰机架、钛白外甲、翠青水路与黄铜包边。
const plating = {
  k: '#101c26', d: '#304052', m: '#667a8f', s: '#bdcee0', i: '#e6f2fc', w: '#ffffff',
  t: '#147a73', j: '#229c87', e: '#2ec4a8', l: '#78ffe8', g: '#d9a844', y: '#ffe078',
};

export const combatMk2RigSpec: SpriteRigSpec = {
  ...HD_BASE,
  backdropTop: '#081b26',
  backdropBottom: '#133747',
  backdropGlow: '#4df5d0',
  avatarCrop: { x: 14, y: 2, size: 36 },
  portraitCrop: { x: 2, y: 1, w: 60, h: 69 },
  hdDraw: (p: HdPixelPainter, pose: RigPose) => {
    const isAtk = pose.state === 'attack';
    const f = pose.frame;
    const bx = isAtk && (f === 1 || f === 2) ? 25 : Math.round(31 + pose.leanX * 0.7);
    const by = Math.round(pose.breathY * 0.9 - pose.stepLift * 0.8);
    const stride = Math.round(pose.stride * 3.2);
    const headY = 18 + by;

    // 一节臂架由承力杆、黄铜肘轴与分面的陶瓷护臂组成。副臂的刃芯更细。
    const drawArm = (shoulderX: number, shoulderY: number, elbowX: number, elbowY: number,
      handX: number, handY: number, tipX: number, tipY: number, main = false) => {
      const dx = tipX - handX;
      const dy = tipY - handY;
      const length = Math.hypot(dx, dy);
      const ux = dx / length;
      const uy = dy / length;
      const nx = -uy;
      const ny = ux;
      p.setPart(main ? SPRITE_PART.FRONT_ARM : SPRITE_PART.BACK_ACC);
      p.line(shoulderX, shoulderY, elbowX, elbowY, plating.d, main ? 5 : 3);
      p.line(shoulderX, shoulderY - 1, elbowX, elbowY - 1, plating.m);
      p.line(elbowX, elbowY, handX, handY, plating.d, main ? 5 : 4);
      p.bezierRibbon([elbowX, elbowY - 1], [(elbowX + handX) / 2 - 1, (elbowY + handY) / 2 - 1],
        [handX, handY], main ? 4 : 3, 1.5, main ? plating.i : plating.s);
      p.ellipse(elbowX, elbowY, main ? 2.5 : 2, 2, plating.t);
      p.px(elbowX, elbowY - 1, plating.y);
      p.line(handX - ux * 2, handY - uy * 2, handX + ux * 3, handY + uy * 3, plating.k, 2);
      const guardX = handX + ux * 2;
      const guardY = handY + uy * 2;
      p.line(guardX - nx * 2, guardY - ny * 2, guardX + nx * 2, guardY + ny * 2, plating.g);
      p.poly([[guardX, guardY], [guardX + nx * 2, guardY + ny * 2],
        [tipX - ux * 3 + nx, tipY - uy * 3 + ny], [tipX, tipY],
        [guardX - nx, guardY - ny]], plating.e);
      p.line(guardX + ux, guardY + uy, tipX, tipY, plating.l, 1, true);
      if (main) p.line(guardX + ux * 2, guardY + uy * 2,
        handX + dx * 0.7, handY + dy * 0.7, plating.w, 1, true);
    };

    // 上排刀尖向上，中排一收一放，前排留出腰间的负空间。
    const cut = isAtk && f === 1;
    drawArm(bx - 7, 28 + by, bx - 15, 23 + by, bx - 15, 13 + by,
      bx + (cut ? -4 : -25), by + (cut ? 3 : 6));
    drawArm(bx + 6, 29 + by, bx + 11, 19 + by, bx + 16, 14 + by,
      bx + (cut ? 29 : 21), by + (cut ? 14 : 3));
    drawArm(bx - 7, 31 + by, bx - 18, 34 + by, bx - 23, 28 + by,
      Math.max(2, bx - 29), by + (cut ? 32 : 19));
    const sideHandX = bx + (isAtk ? [16, 13, 21, 18][f] : 20);
    const sideHandY = by + (isAtk ? [30, 37, 26, 31][f] : 30);
    drawArm(bx + 8, 31 + by, bx + 13, 35 + by, sideHandX, sideHandY,
      Math.min(61, sideHandX + 9), sideHandY + (cut ? 6 : -10));

    // [2] 超帅 3/4 英雄外八跨步机动长腿（彻底告别立正军姿！外斜撑地 + 尖锐翠青护膝与侧喷翼！）
    p.setPart(SPRITE_PART.LEGS);
    const lLift = pose.state === 'move' && f === 1 ? -5 : 0;
    const rLift = pose.state === 'move' && f === 3 ? -5 : 0;
    // 后撤外斜左机械长腿
    p.poly(
      [
        [bx - 8, 43 + by],
        [bx - 2, 43 + by],
        [bx - 7 - stride, 62 + lLift],
        [bx - 14 - stride, 62 + lLift],
      ],
      '#44566b',
    );
    p.poly(
      [
        [bx - 7, 44 + by],
        [bx - 3, 44 + by],
        [bx - 8 - stride, 60 + lLift],
        [bx - 13 - stride, 60 + lLift],
      ],
      '#bdcee0',
    );
    // 尖锐左翠青护膝与外侧机翼鳍
    p.poly([[bx - 11 - stride, 49 + lLift], [bx - 4 - stride, 48 + lLift], [bx - 6 - stride, 54 + lLift], [bx - 11 - stride, 53 + lLift]], '#1f9682');
    p.hline(bx - 10 - stride, 49 + lLift, 5, '#78ffe8');
    p.stamp(bx - 16 - stride, 59 + lLift, [
      '.....mmgssm', '....mtgisdm', '....jessmd', '..mssimmmd',
      '.miisssmd', 'msssmtjjd', '.mmtjjdk', '..dddd',
    ], plating);

    // 前跨霸气外八右机械长腿（受光高亮钛白 + 侧喷装甲鳍！）
    p.poly(
      [
        [bx + 2, 43 + by],
        [bx + 8, 43 + by],
        [bx + 15 + stride, 63 + rLift],
        [bx + 7 + stride, 63 + rLift],
      ],
      '#536780',
    );
    p.poly(
      [
        [bx + 3, 44 + by],
        [bx + 7, 44 + by],
        [bx + 13 + stride, 61 + rLift],
        [bx + 8 + stride, 61 + rLift],
      ],
      '#edf6ff',
    );
    // 右小腿外侧机动装甲鳍
    p.poly([[bx + 11 + stride, 52 + rLift], [bx + 16 + stride, 55 + rLift], [bx + 14 + stride, 60 + rLift]], '#24a68e');
    p.poly([[bx + 4 + stride, 48 + rLift], [bx + 11 + stride, 49 + rLift], [bx + 11 + stride, 54 + rLift], [bx + 6 + stride, 54 + rLift]], '#2ac4a8');
    p.hline(bx + 5 + stride, 49 + rLift, 5, '#c4fff5');
    p.stamp(bx + 6 + stride, 60 + rLift, [
      '.gissm', '.yiism', '.gisssd', '.tjiisssd', '.msiwiissmd',
      'msssssiiismd', '.djjettjsssd', '..dddddmmdd',
    ], plating);

    // 腰部的分片能露出关节，腹部保留两节可伸缩的暗色机柱。
    p.setPart(SPRITE_PART.APRON_WAIST);
    p.stamp(bx - 11, 36 + by, [
      '.....dmmtddttmmd', '.....diiidmmssmd', '.....dmtddmttddd',
      '...msssgyygggyism', '..siiisgymtdgwiism', '.siwwsmgmmmdgiwwism',
      '.ismmd..tjt..giiism', 'sismd...tej...gisstm', 'mtmd....mj....gstm',
    ], plating);
    p.setPart(SPRITE_PART.TORSO);
    p.stamp(bx - 11, 23 + by, [
      '....mssmdddssm', '..mswiissmdgsiiis', '.siwwiiissgyswwiism',
      'giwissggegyjgyissssm', 'ygssgjjeejgggywwiism', '.gjtjjellemmtgyiiism',
      '..jjjeelltjjjgysssm', '..djjeejtdjejjjsmm', '...dtjjtdmjeejtm',
      '....dtmmsjjjjtmd', '.....dssijjtmsm', '......dsmmtmsm', '.......dmssmd',
    ], plating);
    p.px(bx - 2, 28 + by, plating.l, true);
    // 双侧颊甲围住颈轴，目镜在额甲中心下折一格。
    const helmX = bx - 7;
    const helmY = headY - 10;
    p.setPart(SPRITE_PART.NECK_HEAD);
    p.stamp(bx - 3, 20 + by, [
      'dmdkk', 'dmsdd', '.dmdkk', '.mmsdk', '.dddmm',
    ], plating);
    p.setPart(SPRITE_PART.HEADWEAR);
    p.stamp(helmX, helmY, [
      '..g',
      '...yg......g',
      '....yg....gy',
      '.....ygmsyg',
      '....msgyygsm',
      '...msisgyiism',
      '..dmsiisyissmd',
      '..dmsimmsismmd',
      '..dmkkddmddkkd',
      '..ddstetkttjdm',
      '...dmsktetksm',
      '...dmsiisisdm',
      '....dmsimmmd',
      '.....dsmtmd',
      '......dmtd',
      '.......dk',
    ], plating);

    // 主刀起落随攻击关键帧，护肩盖住臂架与胸甲的接合处。
    const frontHandX = bx + (isAtk ? [9, 20, 18, 14][f] : 14);
    const frontHandY = by + (isAtk ? [34, 40, 37, 42][f] : 41);
    drawArm(bx - 9, 28 + by, bx - 14, 35 + by, bx - (cut ? 6 : 13), 43 + by,
      bx + (cut ? 15 : -23), by + (cut ? 45 : 57), true);
    drawArm(bx + 7, 29 + by, bx + 10, 35 + by, frontHandX, frontHandY,
      Math.min(61, frontHandX + (isAtk && f === 0 ? 8 : 14)),
      frontHandY + (isAtk && f === 0 ? -14 : cut ? 2 : 7), true);
    p.stamp(bx - 16, 23 + by, [
      '....msssm', '..mywiiiss', '.gyiiejjgsm', 'gyjeeejtgm',
      'gjjtttgsm', 'gttggsis', '.g..msm',
    ], plating);
    p.stamp(bx + 6, 23 + by, [
      '...ssm', '..sywisg', '.gywiieeg', 'gyiieejjyg',
      'gjjjejjtyg', 'mjtttggg', '.mmd',
    ], plating);

    // [6] 攻击爆发：六刃齐斩无反击高频翠白光网（100% 完整在画幅内零裁切！）
    if (isAtk && (f === 1 || f === 2)) {
      drawSlashArc64(p, bx + 17, 30 + by, 14, 18, -1.25, 1.1, '#19bfa8', '#78fff0', '#ffffff');
      drawSlashArc64(p, bx + 21, 38 + by, 11, 12, -0.9, 1.05, '#ffe478', '#b8fff5', '#ffffff');
    }
  },
};
