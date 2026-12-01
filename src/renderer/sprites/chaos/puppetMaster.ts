import {
  drawCleanAnimeHair64,
  drawCleanAnimeSkirt64,
  drawKawaiiHead64,
  drawStaggeredLegs64,
  SPRITE_PART as PART,
} from '../../hdPixelEngine';
import type { SpriteRigSpec } from '../../voxelSprites';
import { HD_BASE } from './helpers';

export const puppetMaster: SpriteRigSpec = {
  ...HD_BASE,
  backdropTop: '#190f2c',
  backdropBottom: '#55132e',
  backdropGlow: '#ff5576',
  avatarCrop: { x: 10, y: 2, size: 40 },
  portraitCrop: { x: 1, y: 1, w: 62, h: 68 },
  hdDraw(p, pose) {
    const x = 30 + Math.round(pose.leanX * 0.7);
    const y = Math.max(-1, Math.round(pose.breathY - pose.stepLift * 0.6));
    const headY = 24 + y;
    const sway = Math.round(pose.flutter * 1.8);
    const gesture = pose.armAction;
    const pulling = pose.state === 'attack';

    // 黑天鹅绒后摆向左翻开，露出一整片朱红里衬。
    p.setPart(PART.BACK_ACC);
    p.poly([[x - 5, 30 + y], [x + 5, 32 + y], [x + 8, 48 + y],
      [x + 17 - sway, 57 + y], [x + 8, 60 + y], [x - 4, 54 + y],
      [x - 14 + sway, 62 + y], [x - 23 + sway, 57 + y], [x - 14, 47 + y]], '#241734');
    p.poly([[x - 7, 33 + y], [x - 5, 47 + y], [x - 13 + sway, 59 + y],
      [x - 20 + sway, 57 + y], [x - 14, 53 + y]], '#ce1043');
    p.line(x - 19 + sway, 57 + y, x - 14 + sway, 59 + y, '#ff6574');

    // 低束的银色卷发绕回肩后，外缘压在酒红里衬上。
    p.setPart(PART.BACK_HAIR);
    p.bezierRibbon([x - 8, headY - 6], [x - 17, headY + 2], [x - 11 + sway, headY + 10], 6.8, 4.8, '#7688b7');
    p.bezierRibbon([x - 11 + sway, headY + 9], [x - 6, headY + 15], [x - 14 + sway, headY + 17], 4.6, 1.2, '#aebfe2');
    p.bezierRibbon([x - 10, headY - 4], [x - 16, headY + 2], [x - 12 + sway, headY + 8], 3.8, 2, '#e6efff');
    p.line(x - 12 + sway, headY + 10, x - 9 + sway, headY + 12, '#f8fbff', 2);

    drawStaggeredLegs64(p, x, 54 + y, 66, pose, {
      sockShadow: '#939dbe', sockLight: '#f5f6ff',
      shoeDark: '#19152c', shoeMain: '#602448', shoeHighlight: '#ffcf56',
    });
    drawCleanAnimeSkirt64(p, {
      waistX: x, waistY: 40 + y, waistW: 10, hemY: 56 + y, hemW: 32,
      tiltRight: 1, swayX: -sway, archDepth: 3, waveLobes: 3,
      colors: { deep: '#450927', shadow: '#930c37', main: '#d61946', light: '#fa3c59', highlight: '#ff8791' },
      trimBand: { offsetFromHem: 2, thickness: 1.3, color: '#ffe377', shadowColor: '#aa6426' },
      petticoat: { peekDepth: 2.4, shade: '#9ba5c9', main: '#e3e9ff', highlight: '#ffffff' },
    });
    // 一侧开衩露出象牙白褶裙，另一侧留整幅红绒。
    p.setPart(PART.APRON_WAIST);
    p.poly([[x + 1, 41 + y], [x + 4, 43 + y], [x + 9 - sway, 55 + y],
      [x + 5 - sway, 58 + y], [x - 1 - sway, 58 + y]], '#eff2ff');
    p.line(x + 3, 47 + y, x + 4 - sway, 56 + y, '#afbcdf');
    p.line(x + 1, 42 + y, x - 2 - sway, 56 + y, '#ffcf54');
    p.stamp(x - 12 - sway, 49 + y, ['....g.', '..gg..', '.g..g.', '.gg...', 'g.....'], { g: '#ffca70' });

    p.setPart(PART.TORSO);
    p.poly([[x - 8, 32 + y], [x - 3, 30 + y], [x + 6, 31 + y], [x + 8, 34 + y],
      [x + 5, 41 + y], [x, 44 + y], [x - 6, 41 + y]], '#211a37');
    p.poly([[x - 5, 31 + y], [x + 6, 31 + y], [x + 2, 38 + y], [x - 1, 39 + y]], '#faf8ff');
    p.poly([[x - 8, 31 + y], [x - 3, 32 + y], [x, 39 + y], [x - 5, 36 + y]], '#e3204d');
    p.poly([[x + 7, 31 + y], [x + 6, 35 + y], [x + 1, 39 + y], [x + 3, 33 + y]], '#a80b3b');
    p.hline(x - 5, 41 + y, 10, '#ffcd50');
    p.ellipse(x + 1, 34 + y, 1.8, 1.8, '#edaf39');
    p.px(x + 1, 33 + y, '#49dcff');

    // 后手低提裙侧，指尖从蕾丝袖口探出。
    p.setPart(PART.BACK_ARM);
    const leftX = x + (pulling ? [-9, -18, -14, -15][pose.frame] : -15 + Math.round(gesture * 2));
    const leftY = y + (pulling ? [33, 42, 36, 41][pose.frame] : 43 + Math.round(gesture * 2));
    p.bezierRibbon([x - 7, 33 + y], [x - 13, 32 + y], [leftX, leftY], 6.3, 4.2, '#941039');
    p.bezierRibbon([x - 8, 32 + y], [x - 12, 33 + y], [leftX - 1, leftY - 2], 3, 1.5, '#fc3b58');
    p.stamp(leftX - 6, leftY - 2, ['...aaw', '...wwa', '..aww.', '.ahww.', 'www.w.', '.a....'], {
      a: '#aab8dd', w: '#edf2ff', h: '#ffffff',
    });

    drawKawaiiHead64(p, x, headY, pose, {
      skinLight: '#fff9f5', skinMain: '#ffe5da', skinShade: '#e6acac',
      lashColor: '#23142e', irisDark: '#163d77', irisMid: '#168bc6', irisGlow: '#b4fbff', blushColor: '#ff9fab',
    });
    drawCleanAnimeHair64(p, x, headY, {
      deep: '#56668f', dark: '#94a6cf', mid: '#dce7ff', light: '#f3f7ff', spec: '#ffffff',
      leftLockLen: 12, rightLockLen: 7, fluff: 2, bobFlare: true, sway,
    });

    // 斜戴的小礼帽以弧形帽檐切过银发，绯红山茶留在靠近脸的一端。
    p.setPart(PART.HEADWEAR);
    p.poly([[x - 14, headY - 13], [x - 16, headY - 19], [x - 6, headY - 22],
      [x - 3, headY - 16], [x - 5, headY - 12]], '#211b36');
    p.line(x - 15, headY - 19, x - 7, headY - 21, '#65628a', 2);
    p.line(x - 14, headY - 14, x - 5, headY - 17, '#e42150', 2);
    p.bezierRibbon([x - 19, headY - 11], [x - 12, headY - 11], [x - 1, headY - 16], 2.7, 1.2, '#24182e');
    p.bezierRibbon([x - 12, headY - 11], [x - 19, headY - 13], [x - 21, headY - 20], 3.4, 0.7, '#c0cde9');
    p.bezierRibbon([x - 13, headY - 12], [x - 19, headY - 15], [x - 21, headY - 20], 2, 0.6, '#fbfcff');
    p.stamp(x - 14, headY - 14, ['..rr...', '.rhlrr.', 'rtlrdr.', '.rdrrgg', '..d.gg.', '...gg..'], {
      d: '#820d3a', r: '#e62050', l: '#ff6075', h: '#fff0c4', t: '#ffb0a0', g: '#146c62',
    });

    // 近手从宽袖中翻掌，食指领拍；袖、袖口和手共用一个腕点。
    const wristX = x + (pulling ? [8, 22, 15, 16][pose.frame] : 17 + Math.round(gesture * 3));
    const wristY = y + (pulling ? [27, 38, 29, 36][pose.frame] : 37 - Math.round(gesture * 5));
    p.setPart(PART.FRONT_ARM);
    p.bezierRibbon([x + 7, 33 + y], [x + 11, 44 + y], [wristX, wristY], 6.6, 4.5, '#860e36');
    p.bezierRibbon([x + 7, 32 + y], [x + 11, 41 + y], [wristX - 1, wristY - 1], 4, 2.3, '#ef2851');
    p.stamp(wristX - 3, wristY - 6, [
      '.....h...', '.....wh..', '...h.ww..', '...w.ww.h', '..awwwwh.', '.awwwwa..',
      'ahh.aa...', '.a.......',
    ], { a: '#a2afd3', w: '#e7edff', h: '#ffffff' });
  },
};
