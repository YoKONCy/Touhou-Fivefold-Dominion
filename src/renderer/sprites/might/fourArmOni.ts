import { SPRITE_PART as PART, type HdPixelPainter } from '../../hdPixelEngine';
import type { RigPose, SpriteRigSpec } from '../../voxelSprites';
import { drawOniHorn64, HD_MIGHT_BASE } from './helpers';

type Point = [number, number];

const nearSkin = { s: '#8d3441', m: '#d75e42', l: '#f48e54', h: '#ffc080' };
const farSkin = { s: '#652c3d', m: '#aa493d', l: '#d36c48', h: '#efa467' };

// 四分之三侧脸。眉弓、颧骨和方下颌连成大色块，细节留给眼睛与獠牙。
function drawHead(p: HdPixelPainter, x: number, y: number, pose: RigPose) {
  p.setPart(PART.NECK_HEAD);
  p.stamp(x - 9, y - 7, [
    '....ssmmmmmmms....', '..ssllhhhhllmms...', '..smllhhhhlllmms..',
    '.smlllhlmmhhllmms.', '.smlllmmmllhlmms..', '.smmmmmmlmmhllmm..',
    'ssmmllllmmhhllmms.', 'smmsllllmmhhlmmlms', '.smmlllmmmhhlmmmms',
    '..smmllmmmhhlmms..', '...smmlmmmmhlllms.', '...smmlllmmmlllms.',
    '....smmllllllmms..', '....smmllllllmms..', '.....ssmllllmms...',
    '......ssmmmmms....',
  ], nearSkin);
  p.setPart(PART.FACE_FEATURES);
  p.line(x - 6, y - 3, x - 1, y - 1, '#42253b', 2);
  p.line(x + 3, y - 1, x + 7, y - 3, '#42253b', 2);
  if (pose.blink || pose.expr === 'hurt') {
    p.line(x - 4, y + 1, x - 1, y, '#582d38');
    p.hline(x + 4, y, 3, '#582d38');
  } else {
    p.hline(x - 5, y, 5, '#fff0a3');
    p.px(x - 2, y, '#321e30');
    p.hline(x + 3, y, 4, '#ffe978');
    p.px(x + 5, y, '#321e30');
  }
  p.line(x + 1, y + 1, x + 3, y + 3, '#ffbd78');
  p.hline(x + 1, y + 4, 3, '#a84a3b');
  p.line(x - 6, y + 3, x - 4, y + 1, '#a6443e');
  p.line(x - 3, y + 5, x + 5, y + 5, '#682c36');
  p.stamp(x - 5, y + 3, ['t........t', 'ht......ht', '.h......h.'], { t: '#fff3c7', h: '#e5b775' });
  p.stamp(x - 3, y + 7, ['.sssss.', '..llls.', '...ll..'], { s: '#655268', l: '#d0cede' });

  // 朝后掠的银鬃在后颈收尖，左鬓压住脸侧，额头和眼睛露出来。
  p.setPart(PART.FRONT_HAIR);
  p.poly([[x - 7, y + 4], [x - 12, y + 9], [x - 11, y + 2], [x - 15, y + 4],
    [x - 11, y - 3], [x - 15, y - 3], [x - 10, y - 8], [x - 13, y - 10],
    [x - 6, y - 11], [x - 8, y - 15], [x - 1, y - 12], [x + 2, y - 15],
    [x + 3, y - 12], [x + 8, y - 12], [x + 9, y - 9], [x + 6, y - 6],
    [x + 1, y - 7], [x - 2, y - 5], [x - 5, y - 6], [x - 7, y]], '#69708c');
  p.poly([[x - 12, y - 3], [x - 8, y - 8], [x - 10, y - 10], [x - 4, y - 10],
    [x - 6, y - 13], [x, y - 11], [x + 2, y - 14], [x + 4, y - 11], [x + 8, y - 11],
    [x + 6, y - 8], [x + 1, y - 9], [x - 4, y - 6], [x - 6, y - 7]], '#dce4f0');
  p.line(x - 5, y - 11, x - 1, y - 10, '#ffffff', 2);
  p.line(x - 9, y - 3, x - 11, y + 2, '#adbad3', 2);
  const horn = { baseWidth: 4.2, shadowColor: '#964c31', mainColor: '#f4af48', hiColor: '#fff0ab', ringColor: '#d12a34' };
  drawOniHorn64(p, x - 5, y - 8, x - 13, y - 12, x - 12, y - 17, horn);
  drawOniHorn64(p, x + 5, y - 8, x + 12, y - 12, x + 12, y - 19, horn);
}

const fist = ['..lhlm.', '.hmlhll', 'mllmlhs', 'mlmmss.', '.sllms.', '..mms..'];
const claw = ['...l...h.', '..hl..lh.', '..lm.lh..', 'm.llml.hh', 'hlmllllh.', '.hllmlm..', '..mllm...', '...mm....'];

function drawArm(p: HdPixelPainter, shoulder: Point, elbow: Point, wrist: Point, near: boolean) {
  const [sx, sy] = shoulder, [ex, ey] = elbow, [wx, wy] = wrist;
  const skin = near ? nearSkin : farSkin;
  p.setPart(near ? PART.FRONT_ARM : PART.BACK_ARM);
  const bicep: Point = [(sx + ex) / 2, (sy + ey) / 2 - 2];
  p.bezierRibbon(shoulder, bicep, elbow, near ? 8 : 7, 4.8, skin.s);
  p.bezierRibbon([sx, sy - 1], bicep, [ex, ey - 1], near ? 6.5 : 5.5, 3, skin.m);
  p.bezierRibbon([sx, sy - 2], [bicep[0], bicep[1] - 1], [ex, ey - 2], 3.1, 1, skin.l);
  const forearm: Point = [(ex + wx) / 2, (ey + wy) / 2];
  p.bezierRibbon(elbow, forearm, wrist, near ? 6.3 : 5.5, 3.5, skin.s);
  p.bezierRibbon([ex, ey - 1], forearm, [wx, wy - 1], 4, 2.6, skin.l);
  // 护腕顺着前臂转向，宽金边与指根之间留一截皮肤。
  const dx = wx - ex, dy = wy - ey, length = Math.hypot(dx, dy) || 1;
  const ux = dx / length, uy = dy / length;
  const cuffX = wx - 3 * ux, cuffY = wy - 3 * uy;
  p.line(cuffX - ux, cuffY - uy, cuffX + ux, cuffY + uy, '#29344e', 4);
  p.line(cuffX - 2 * uy, cuffY + 2 * ux, cuffX + 2 * uy, cuffY - 2 * ux, near ? '#ffcf62' : '#c99149');
}

function drawLeg(p: HdPixelPainter, hip: Point, knee: Point, foot: Point, near: boolean) {
  const [hx, hy] = hip, [kx, ky] = knee, [fx, fy] = foot;
  p.setPart(PART.LEGS);
  p.poly([[hx - 3, hy], [hx + 4, hy], [kx + 4, ky - 3], [kx + 2, ky + 3],
    [kx - 3, ky + 3], [kx - 5, ky - 2]], near ? '#273c73' : '#222c53');
  p.bezierRibbon([hx, hy + 2], [kx - 3, ky - 7], [kx - 2, ky], 3.2, 1.4, near ? '#5577ac' : '#3e517a');
  p.bezierRibbon(knee, [kx - 1, ky + 3], [fx, fy - 2], 5.8, 3.6, '#323749');
  p.line(kx - 2, ky + 2, kx + 1, ky + 1, '#ddaf62');
  p.line(fx - 2, fy - 5, fx + 1, fy - 6, '#9aa6be');
  p.poly([[fx - 2, fy - 4], [fx + 2, fy - 4], [fx + 4, fy - 2], [fx + 7, fy - 1],
    [fx + 7, fy + 1], [fx - 3, fy + 1]], near ? '#bf6546' : '#8d4942');
  p.hline(fx - 3, fy + 1, 10, '#292538');
  p.line(fx - 2, fy - 3, fx + 2, fy - 1, '#344059', 2);
  p.hline(fx + 4, fy - 1, 2, near ? '#ffbd79' : '#d48961');
}

export const fourArmOni: SpriteRigSpec = {
  ...HD_MIGHT_BASE,
  backdropTop: '#241423', backdropBottom: '#531e2c', backdropGlow: '#ffb74f',
  avatarCrop: { x: 13, y: 0, size: 36 },
  portraitCrop: { x: 0, y: 0, w: 64, h: 69 },
  hdDraw(p, pose) {
    const reach = pose.armAction;
    const grappling = pose.state === 'attack';
    const crouch = grappling ? [4, 5, -2, 4][pose.frame] : 0;
    const x = grappling ? [28, 32, 27, 34][pose.frame] : 30 + Math.round(pose.leanX * 0.65);
    const y = Math.max(-1, Math.round(pose.breathY - pose.stepLift * 0.5)) + crouch;
    const stride = Math.round(pose.stride * 3);
    const hipX = x - 2, waistY = 44 + y;

    const rearFist: Point = grappling
      ? [x + [-18, -6, -12, 2][pose.frame], y + [33, 40, 13, 38][pose.frame]]
      : [x - 20 + Math.round(reach * 3), 22 + y];
    const highFist: Point = grappling
      ? [x + [11, 23, 9, 21][pose.frame], y + [23, 31, 8, 39][pose.frame]]
      : [x + 19 - Math.round(reach * 3), 18 + y - Math.round(reach * 3)];
    const bracedHigh = grappling && pose.frame === 2;
    drawArm(p, [x - 7, 30 + y], [x - 19, (bracedHigh ? 22 : 32) + y], rearFist, false);
    p.stamp(rearFist[0] - 3, rearFist[1] - 5, fist, farSkin);
    drawArm(p, [x + 7, 29 + y], [x + 19, (bracedHigh ? 18 : 28) + y], highFist, false);
    p.stamp(highFist[0] - 2, highFist[1] - 5, fist, farSkin);

    drawLeg(p, [hipX - 3, waistY + 2], [hipX - 10 - stride, 54 + y],
      [hipX - 13 - stride, 62 - Math.max(0, stride)], false);
    drawLeg(p, [hipX + 3, waistY + 2], [hipX + 11 + stride, 55 + y],
      [hipX + 10 + stride, 66 + Math.min(0, stride)], true);

    // 赤膊上身从斜方肌向腰侧内收，近胸受光，远胸留朱红阴影。
    p.setPart(PART.TORSO);
    p.poly([[x - 12, 29 + y], [x - 6, 26 + y], [x - 1, 25 + y], [x + 6, 25 + y],
      [x + 12, 29 + y], [x + 10, 34 + y], [x + 6, 37 + y], [hipX + 5, waistY + 1],
      [hipX - 5, waistY + 1], [x - 8, 36 + y], [x - 12, 34 + y]], nearSkin.s);
    p.poly([[x - 10, 30 + y], [x - 5, 27 + y], [x + 5, 26 + y], [x + 10, 29 + y],
      [x + 8, 33 + y], [x + 4, 36 + y], [hipX + 4, waistY], [hipX - 3, waistY],
      [x - 6, 36 + y]], nearSkin.m);
    p.poly([[x - 10, 30 + y], [x - 6, 28 + y], [x - 2, 29 + y], [x + 1, 31 + y],
      [x, 34 + y], [x - 5, 35 + y], [x - 9, 33 + y]], nearSkin.l);
    p.poly([[x + 2, 31 + y], [x + 5, 28 + y], [x + 10, 29 + y], [x + 8, 32 + y],
      [x + 3, 34 + y]], nearSkin.h);
    p.line(x - 2, 37 + y, x + 1, 36 + y, nearSkin.l, 2);
    p.line(x - 2, 40 + y, x, 39 + y, nearSkin.l);
    // 三枚深朱念珠沿锁骨下垂，胸腹的明面仍连成一片。
    for (const [dx, dy] of [[-7, 29], [-4, 30], [-1, 31]]) {
      p.ellipse(x + dx, dy + y, 1.7, 1.7, '#652336');
      p.px(x + dx, dy + y - 1, '#e88c4b');
    }

    // 虎皮只垂在一侧，绯色腰带斜打结，两腿之间留空。
    p.setPart(PART.APRON_WAIST);
    p.poly([[hipX - 5, waistY - 2], [hipX + 5, waistY - 2], [hipX + 7, waistY + 1],
      [hipX + 2, waistY + 3], [hipX - 6, waistY + 2]], '#b31c36');
    p.line(hipX - 5, waistY, hipX + 4, waistY - 2, '#fa5051', 2);
    p.stamp(hipX - 5, waistY + 1, [
      'ggggggg..', 'mmggghgg.', '.mmgghgg.', '.gggmmgg.', '..gggmmg.',
      '..gmgggg.', '...mmgg..', '...ggg...', '....g....',
    ], { g: '#f2ad37', h: '#ffda6b', m: '#503042' });
    p.bezierRibbon([hipX - 4, waistY], [hipX - 9, waistY + 2],
      [hipX - 13 + Math.round(pose.flutter * 2), waistY + 1], 3.2, 1, '#ec3341');

    drawHead(p, x + 2, 21 + y, pose);

    const lowFist: Point = grappling
      ? [x + [-12, 7, -5, 11][pose.frame], y + [44, 46, 17, 46][pose.frame]]
      : [x - 12 + Math.round(reach * 4), 43 + y - Math.round(reach * 5)];
    // 近臂兜住目标，后臂托举；砸地帧四腕同时压向前下方。
    const openHand: Point = grappling
      ? [Math.min(56, x + [15, 25, 16, 23][pose.frame]), y + [40, 43, 13, 48][pose.frame]]
      : [x + 19 + Math.round(reach * 6), 40 + y - Math.round(reach * 8)];
    drawArm(p, [x - 9, 34 + y], [x - (grappling ? 13 : 20), y + (bracedHigh ? 25 : 42)], lowFist, true);
    p.stamp(lowFist[0] - 2, lowFist[1] - 4, fist, nearSkin);
    drawArm(p, [x + 8, 34 + y], [x + 13 + Math.round(reach * 5), y + (bracedHigh ? 23 : 42 - Math.round(reach * 6))], openHand, true);
    p.stamp(openHand[0] - 2, openHand[1] - 6, claw, nearSkin);

    // 单肩的朱漆甲与偏斜的胸线呼应，另一肩露出筋肉。
    p.poly([[x - 15, 28 + y], [x - 9, 26 + y], [x - 5, 29 + y], [x - 6, 33 + y],
      [x - 13, 35 + y], [x - 16, 32 + y]], '#861a31');
    p.line(x - 15, 29 + y, x - 9, 27 + y, '#ffce5b', 2);
    p.line(x - 14, 31 + y, x - 7, 29 + y, '#ed3c48', 2);
    p.line(x - 13, 33 + y, x - 8, 32 + y, '#fca650');
  },
};
