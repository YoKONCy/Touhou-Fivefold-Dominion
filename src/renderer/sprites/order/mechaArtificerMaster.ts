import { drawCleanAnimeHair64, drawCleanAnimeSkirt64, drawKawaiiHead64, drawStaggeredLegs64,
  SPRITE_PART as PART, type HdPixelPainter } from '../../hdPixelEngine';
import type { SpriteRigSpec } from '../../voxelSprites';
import { drawHollowRing64, drawWrappedHand, HD_BASE } from './helpers';
import { enamel as c, toolFrame } from './techBrigade';

const silk = { deep: '#0e1b47', shade: '#172f73', blue: '#264fa8', light: '#4d7fe0', highlight: '#8cb5ff' };
const porcelain = { deep: '#8296bf', shade: '#c9dcf7', white: '#ffffff' };

function drawOrrery(p: HdPixelPainter, x: number, y: number, phase: number) {
  // 青铜月仪竖在背后，与头发之间保留大块空隙。两颗游星分别行于内外轨。
  p.setPart(PART.BACK_ACC);
  drawHollowRing64(p, x, y, 21, 22, 0.916, '#684c35', c.bronze, c.brass, false);
  drawHollowRing64(p, x, y, 17.8, 19, 0.94, '#586d9e', c.rim, c.silver, false);
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    p.line(x + 19 * Math.cos(a), y + 20 * Math.sin(a), x + 21 * Math.cos(a), y + 22 * Math.sin(a), i % 3 ? c.brass : c.gold);
  }
  for (const offset of [0, Math.PI]) {
    const a = phase + offset;
    const cx = x + 20.6 * Math.cos(a), cy = y + 21.5 * Math.sin(a);
    p.ellipse(cx, cy, 2.6, 2.6, c.bronze);
    p.ellipse(cx, cy - 0.5, 1.7, 1.7, offset ? c.silver : c.green);
    p.px(cx - 0.6, cy - 1, offset ? c.white : c.mint);
  }
}

function drawStaff(p: HdPixelPainter, x: number, y: number, angle: number, active: boolean) {
  const axis = toolFrame(x, y, angle);
  p.setPart(PART.WEAPON);
  p.line(...axis(-20), ...axis(12), '#4b404e', 3);
  p.line(...axis(-18, -0.6), ...axis(11, -0.6), c.brass);
  p.line(...axis(-4), ...axis(4), silk.deep, 3);
  p.line(...axis(-5, -1), ...axis(-5, 1), c.gold, 2);
  p.poly([axis(7), axis(13, -6), axis(18, -6), axis(21, -4), axis(15, -4), axis(11), axis(16, 4), axis(20, 4), axis(17, 6), axis(12, 5)], c.brass);
  p.line(...axis(13, -5), ...axis(19, -5), c.gold);
  const [cx, cy] = axis(16);
  drawHollowRing64(p, cx, cy, 5, 2.8, 0.67, c.steel, c.rim, c.silver, false);
  p.poly([axis(21), axis(16, 2.4), axis(12), axis(16, -2.4)], c.green, true);
  p.line(...axis(19), ...axis(16, -1), '#c4fff0', 1, true);
  if (active) {
    p.line(...axis(16, -5), ...axis(16, -3), c.mint, 1, true);
    p.line(...axis(21), ...axis(23), c.white, 1, true);
  }
  drawWrappedHand(p, x, y);
}

export const masterRig: SpriteRigSpec = {
  ...HD_BASE, backdropTop: '#0d1430', backdropBottom: '#232452', backdropGlow: '#82b6ff',
  avatarCrop: { x: 8, y: 2, size: 41 }, portraitCrop: { x: 0, y: 0, w: 64, h: 70 },
  hdDraw(p, pose) {
    const x = 27 + Math.round(pose.leanX * 0.58), y = Math.round(pose.breathY - pose.stepLift * 0.65);
    const head = 23 + y, sway = pose.flutter * 1.5, attack = pose.state === 'attack';
    drawOrrery(p, x - 1, 29 + y, -2.65 + Math.PI * 2 * pose.phase);
    // 长发在大袖之后分作两绺，银发用蓝紫暗面压在瓷白外衣后面。
    p.setPart(PART.BACK_HAIR);
    p.bezierRibbon([x - 5, head - 8], [x - 15, head + 9], [x - 11 + sway, 53 + y], 9, 3, '#6b7fa8');
    p.bezierRibbon([x - 6, head - 5], [x - 14, head + 10], [x - 13 + sway, 49 + y], 6, 1.2, '#cdddf7');
    p.bezierRibbon([x + 7, head - 6], [x + 12, head + 10], [x + 9 - sway, 46 + y], 7, 1.4, '#92a8cf');
    drawStaggeredLegs64(p, x, 52 + y, 65, pose, { sockShadow: '#94a2bd', sockLight: '#cbd5e5',
      shoeDark: silk.deep, shoeMain: silk.shade, shoeHighlight: c.brass });
    drawCleanAnimeSkirt64(p, { waistX: x, waistY: 37 + y, hemY: 55 + y, waistW: 13, hemW: 30,
      swayX: sway, archDepth: 3, waveLobes: 2.5,
      colors: { deep: silk.deep, shadow: silk.shade, main: silk.blue, light: silk.light, highlight: silk.highlight },
      trimBand: { offsetFromHem: 2, thickness: 1.3, color: c.gold, shadowColor: c.brass },
      petticoat: { peekDepth: 1.7, shade: porcelain.deep, main: porcelain.shade, highlight: porcelain.white } });
    p.setPart(PART.APRON_WAIST);
    // 瓷白褂面从左肩垂下；背光侧翻出的藏蓝里衬衬开银发与白袖。
    p.poly([[x - 6, y + 36], [x - 1, y + 38], [x - 4, y + 51], [x - 14 + sway, y + 58], [x - 11, y + 46]], porcelain.shade);
    p.poly([[x - 5, y + 38], [x - 2, y + 39], [x - 6, y + 50], [x - 13 + sway, y + 55]], porcelain.white);
    p.poly([[x + 2, y + 38], [x + 7, y + 37], [x + 12, y + 51], [x + 10 + sway, y + 58], [x + 5, y + 52]], silk.shade);
    p.poly([[x + 4, y + 40], [x + 6, y + 39], [x + 10, y + 51], [x + 9, y + 54], [x + 7, y + 49]], silk.blue);
    p.line(x - 3, y + 43, x - 7, y + 51, c.brass);
    p.line(x - 7, y + 51, x - 13 + sway, y + 56, c.gold);
    p.line(x + 5, y + 44, x + 8, y + 54, c.brass);
    p.setPart(PART.TORSO);
    p.poly([[x - 9, y + 32], [x - 4, y + 29], [x + 5, y + 29], [x + 10, y + 34], [x + 6, y + 41], [x - 6, y + 41]], silk.shade);
    p.poly([[x - 10, y + 32], [x - 4, y + 29], [x, y + 33], [x + 4, y + 29], [x + 8, y + 31], [x + 2, y + 37], [x - 3, y + 36]], porcelain.white);
    p.line(x - 7, y + 32, x, y + 36, c.brass);
    p.line(x, y + 36, x + 6, y + 31, c.gold);
    p.ellipse(x, y + 36, 1.4, 2, '#ff4d70');
    p.line(x - 7, y + 40, x + 7, y + 39, '#bf2647', 3);
    p.hline(x - 1, y + 39, 4, c.gold);

    p.setPart(PART.BACK_ARM);
    const rear = x - 13 - sway;
    p.poly([[x - 7, y + 32], [x - 10, y + 33], [rear - 5, y + 42], [rear - 6, y + 50], [rear, y + 49], [x - 5, y + 38]], silk.shade);
    p.poly([[x - 9, y + 33], [rear - 3, y + 41], [rear - 4, y + 47], [rear, y + 46], [x - 6, y + 36]], silk.blue);
    p.line(x - 9, y + 34, rear - 3, y + 42, silk.light, 2);
    p.line(rear - 5, y + 47, rear - 1, y + 45, c.brass);
    p.line(rear - 4, y + 42, rear - 7, y + 40, '#f6d5bf', 2);
    drawKawaiiHead64(p, x, head, pose, { irisDark: '#7a450e', irisMid: '#d98a1c', irisGlow: '#ffe878', blushColor: '#ffadbd' });
    drawCleanAnimeHair64(p, x, head, { deep: '#6b7fa8', dark: '#92a8cf', mid: '#cdddf7', light: '#eef5ff', spec: '#ffffff',
      leftLockLen: 17, rightLockLen: 10, fluff: 2, sway });
    p.setPart(PART.HEADWEAR);
    // 鎏金弦月发梳固定在左鬓，和背后的整圈星仪形成一弯一圆。
    p.stamp(x - 13, head - 16, ['....bg....', '...gg.....', '..gh......', '.bgh......', '.bgh......',
      '.bggh....h', '..bggghhgg', '...bbgggb.', '.....bb...'], { b: c.bronze, g: c.brass, h: c.gold });
    p.line(x - 9, head - 9, x + 4, head - 13, c.brass);
    p.px(x + 2, head - 13, c.gold);
    p.line(x - 11, head - 7, x - 13 + sway * 0.5, head + 2, c.brass);
    p.ellipse(x - 13 + sway * 0.5, head + 3, 1.5, 2.1, c.green);

    const handX = x + (attack ? [8, 13, 14, 11][pose.frame] : 12 + Math.round(pose.armAction * 2));
    const handY = y + (attack ? [33, 36, 40, 39][pose.frame] : 40);
    p.setPart(PART.FRONT_ARM);
    p.poly([[x + 6, y + 32], [x + 9, y + 31], [handX + 1, handY - 2], [handX, handY + 1],
      [handX - 5 - sway, handY + 11], [handX - 9 - sway, handY + 7], [x + 5, y + 36]], silk.blue);
    p.poly([[x + 7, y + 32], [x + 9, y + 33], [handX, handY - 2], [handX - 5, handY + 7], [x + 6, y + 36]], porcelain.white);
    p.line(handX - 6 - sway, handY + 8, handX - 1, handY, c.brass, 2);
    const angle = attack ? [-0.32, 1.11, 0.87, 0.32][pose.frame] : 0.19 + pose.armAction * 0.22;
    drawStaff(p, handX, handY, angle, pose.slashAlpha > 0);
  },
};
