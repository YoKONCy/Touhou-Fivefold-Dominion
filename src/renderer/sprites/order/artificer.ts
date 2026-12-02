import {
  drawCleanAnimeHair64, drawCleanAnimeSkirt64, drawKawaiiHead64, drawPuffSleeve64,
  drawSoftChibiArm64, drawStaggeredLegs64, SPRITE_PART as PART, type HdPixelPainter,
} from '../../hdPixelEngine';
import type { SpriteRigSpec } from '../../voxelSprites';
import { drawWrappedHand, HD_BASE } from './helpers';
import { enamel as c, toolFrame } from './techBrigade';

/** 青染棉布在折痕处偏蓝，受光面偏绿。 */
const canvas = { fold: '#154955', shadow: '#176775', main: '#208e87', light: '#42b39b' };

function drawWrench(p: HdPixelPainter, x: number, y: number, angle: number) {
  const tip = toolFrame(x, y, angle);
  p.setPart(PART.WEAPON);
  p.line(...tip(-6), ...tip(14), c.iron, 4);
  p.line(...tip(-5, -0.5), ...tip(13, -0.5), c.rim, 2);
  p.line(...tip(-4), ...tip(3), '#87563e', 3);
  p.line(...tip(-4, -1), ...tip(2, -1), c.brass);
  // 固定钳口与活动钳口之间留出六角螺帽的空隙。
  p.poly([tip(9, -2), tip(12, -5), tip(18, -5), tip(20, -3), tip(15, -2), tip(14, 1),
    tip(17, 3), tip(20, 2), tip(18, 5), tip(13, 5), tip(9, 2)], c.steel);
  p.poly([tip(11, -2), tip(13, -4), tip(18, -4), tip(15, -2), tip(13, 1), tip(11, 1)], c.silver);
  p.line(...tip(13, -4), ...tip(18, -4), c.white);
  p.line(...tip(14, 2), ...tip(17, 4), c.rim, 2);
  p.line(...tip(10, -1), ...tip(10, 2), c.brass, 2);
  drawWrappedHand(p, x, y);
}

function drawWorkCap(p: HdPixelPainter, x: number, y: number) {
  p.setPart(PART.HEADWEAR);
  p.poly([[x - 13, y - 7], [x - 13, y - 12], [x - 9, y - 17], [x - 1, y - 18],
    [x + 7, y - 16], [x + 10, y - 10], [x + 9, y - 7], [x - 2, y - 8]], canvas.shadow);
  p.poly([[x - 12, y - 11], [x - 8, y - 16], [x - 2, y - 17], [x + 3, y - 15], [x + 4, y - 11], [x - 6, y - 10]], canvas.main);
  p.line(x - 10, y - 13, x - 6, y - 16, canvas.light);
  p.poly([[x + 1, y - 11], [x + 10, y - 11], [x + 14, y - 8], [x + 7, y - 7], [x + 2, y - 8]], canvas.fold);
  p.hline(x + 6, y - 9, 6, canvas.main);
  p.line(x - 12, y - 9, x + 7, y - 13, '#805042', 3);
  // 护目镜推到帽檐上，靠镜头的一片更大，双眼完整露出。
  for (const [dx, dy, radius] of [[-6, -10, 4], [3, -12, 3]]) {
    p.ellipse(x + dx, y + dy, radius + 1, 3.4, c.bronze);
    p.ellipse(x + dx, y + dy - 0.5, radius, 2.8, c.gold);
    p.ellipse(x + dx, y + dy, radius - 0.7, 2, '#22509a');
    p.line(x + dx - 1, y + dy, x + dx + 1, y + dy - 1, '#c8eeff');
  }
}

export const artificerRig: SpriteRigSpec = {
  ...HD_BASE, backdropTop: '#202235', backdropBottom: '#334747', backdropGlow: '#ebb779',
  avatarCrop: { x: 9, y: 4, size: 38 }, portraitCrop: { x: 1, y: 2, w: 62, h: 67 },
  hdDraw(p, pose) {
    const x = 28 + Math.round(pose.leanX * 0.72), y = Math.round(pose.breathY - pose.stepLift * 0.6);
    const head = 25 + y, sway = pose.flutter * 1.6;
    const striking = pose.state === 'attack';
    // 马尾和背箱在一侧，右肩留给扬起的长柄扳手。
    p.setPart(PART.BACK_HAIR);
    p.bezierRibbon([x - 8, head - 5], [x - 20, head - 9], [x - 18 + sway, head + 5], 5, 5, '#6e3d20');
    p.bezierRibbon([x - 18 + sway, head + 2], [x - 18 + sway, head + 10], [x - 24 + sway, head + 11], 5, 0.8, '#a66236');
    p.bezierRibbon([x - 11, head - 5], [x - 18, head - 5], [x - 18 + sway, head + 2], 3, 1, '#d68e58');
    p.line(x - 12, head - 7, x - 12, head - 3, c.mint, 2);
    p.setPart(PART.BACK_ACC);
    p.poly([[x - 15, y + 33], [x - 7, y + 32], [x - 5, y + 45], [x - 14, y + 48], [x - 19, y + 44], [x - 19, y + 37]], '#674b44');
    p.poly([[x - 17, y + 36], [x - 11, y + 33], [x - 8, y + 35], [x - 8, y + 42], [x - 16, y + 45]], '#ab7551');
    p.line(x - 16, y + 37, x - 10, y + 35, c.gold);
    p.line(x - 17, y + 38, x - 18, y + 31, c.rim, 2);
    p.line(x - 14, y + 35, x - 14, y + 29, c.brass, 2);
    drawStaggeredLegs64(p, x, 51 + y, 64, pose, { sockShadow: '#7889b5', sockLight: '#d5e1f7',
      shoeDark: '#493939', shoeMain: '#815941', shoeHighlight: '#e2b570' });
    drawCleanAnimeSkirt64(p, { waistX: x, waistY: 41 + y, hemY: 52 + y, waistW: 13, hemW: 25,
      swayX: sway, waveLobes: 2, colors: { deep: '#0e1b47', shadow: '#172f73', main: '#264fa8', light: '#4d7fe0', highlight: '#8cb5ff' } });
    p.setPart(PART.TORSO);
    p.poly([[x - 9, y + 34], [x - 4, y + 31], [x + 5, y + 31], [x + 9, y + 35], [x + 5, y + 43], [x - 6, y + 43]], '#b5c6e3');
    p.poly([[x - 7, y + 33], [x - 2, y + 32], [x + 4, y + 33], [x + 2, y + 40], [x - 5, y + 39]], '#ffffff');
    p.setPart(PART.APRON_WAIST);
    p.line(x - 5, y + 33, x - 2, y + 39, '#a46b48', 2);
    p.line(x + 5, y + 33, x + 4, y + 39, '#815342', 2);
    // 青染围裙仍用本色皮做背带、腰带和工具袋。
    p.poly([[x - 3, y + 37], [x + 5, y + 37], [x + 6, y + 43], [x + 10 + sway, y + 52], [x + 1 + sway, y + 57], [x - 8, y + 54], [x - 5, y + 44]], canvas.shadow);
    p.poly([[x - 2, y + 39], [x + 3, y + 38], [x + 4, y + 46], [x + 6 + sway, y + 51], [x, y + 55], [x - 6, y + 52]], canvas.main);
    p.poly([[x - 4, y + 45], [x - 2, y + 45], [x - 3, y + 51], [x - 6, y + 53]], canvas.light);
    p.line(x - 7, y + 43, x + 6, y + 42, '#5a4140', 2);
    p.hline(x + 1, y + 42, 3, c.gold);
    p.stamp(x - 4, y + 46, ['..h..n.', '..s..s.', 'bbbbbbs', 'bdddbb.', '.bdbb..'], { h: c.gold, s: c.silver, n: c.iron, b: '#844529', d: '#bd7a40' });
    p.setPart(PART.BACK_ARM);
    const elbow = x - 12 - pose.armAction * 2;
    drawPuffSleeve64(p, x - 7, y + 35, '#b5c6e3', '#e8f0ff', c.jade);
    drawSoftChibiArm64(p, x - 9, y + 37, elbow, y + 42);
    p.line(elbow, y + 42, x - 10, y + 45, '#825844', 3);

    drawKawaiiHead64(p, x, head, pose, { irisDark: '#125253', irisMid: c.jade, irisGlow: c.mint, blushColor: '#ffa3b0' });
    drawCleanAnimeHair64(p, x, head, { deep: '#472512', dark: '#6e3d20', mid: '#a66236', light: '#d68e58', spec: '#ffddb0',
      leftLockLen: 10, rightLockLen: 7, fluff: 1, bobFlare: true, sway });
    drawWorkCap(p, x, head);
    const handX = x + (striking ? [6, 12, 13, 10][pose.frame] : 10 + Math.round(pose.armAction * 3));
    const handY = y + (striking ? [34, 38, 42, 40][pose.frame] : 42);
    p.setPart(PART.FRONT_ARM);
    drawPuffSleeve64(p, x + 6, y + 35, '#b5c6e3', '#ffffff', c.jade, 'right');
    drawSoftChibiArm64(p, x + 7, y + 37, handX, handY);
    p.line(handX - 1, handY + 1, handX + 2, handY - 1, '#85513e', 3);
    const angle = striking ? [-0.57, 1.24, 1.75, 0.55][pose.frame] : 0.32 + pose.armAction * 0.35;
    drawWrench(p, handX, handY, angle);
  },
};
