import { drawCleanAnimeHair64, drawKawaiiHead64, drawStaggeredLegs64, SPRITE_PART as PART, type HdPixelPainter } from '../../hdPixelEngine';
import type { SpriteRigSpec } from '../../voxelSprites';
import { drawHollowRing64, drawSparkStar64, HD_BASE } from './helpers';

function starAtlas(p: HdPixelPainter, x: number, y: number, open: number) {
  p.setPart(PART.WEAPON);
  // 双页向书脊收拢，右侧页较窄。铜护角与书签跟随下缘。
  p.poly([[x - 9, y - 4], [x - 2, y - 3], [x, y], [x + 7, y - 3 - open], [x + 7, y + 4], [x, y + 8], [x - 9, y + 4]], '#85213f');
  p.poly([[x - 8, y - 5], [x - 3, y - 4], [x, y - 2], [x, y + 5], [x - 3, y + 3], [x - 8, y + 2]], '#f0dba5');
  p.poly([[x - 7, y - 5], [x - 3, y - 4], [x - 1, y - 2], [x - 1, y + 2], [x - 7, y]], '#fff7da');
  p.poly([[x + 1, y - 2], [x + 7, y - 5 - open], [x + 6, y + 2], [x + 1, y + 5]], '#e8ca98');
  p.line(x + 2, y - 1, x + 6, y - 4 - open, '#fff3d5');
  p.line(x - 6, y - 2, x - 3, y, '#9c7a87');
  p.px(x - 4, y - 3, '#b45a56');
  p.line(x + 2, y + 1, x + 5, y - 1, '#816b82');
  p.line(x + 2, y + 3, x + 4, y + 2, '#ac6d68');
  p.line(x + 1, y + 5, x + 2, y + 10, '#c65556');
  p.px(x - 8, y + 3, '#ffcf78');
  p.px(x + 6, y + 3, '#ffcf78');
}

export const arcaneHexer: SpriteRigSpec = {
  ...HD_BASE, backdropTop: '#161830', backdropBottom: '#382545', backdropGlow: '#bba0ff',
  avatarCrop: { x: 11, y: 3, size: 39 }, portraitCrop: { x: 1, y: 1, w: 62, h: 67 },
  hdDraw(p, pose) {
    const x = 29 + Math.round(pose.leanX * 0.6), y = Math.round(pose.breathY - pose.stepLift * 0.6);
    const hy = 25 + y, sway = pose.flutter * 1.7;
    const casting = pose.state === 'attack';
    // 兜帽的后半片连着一整幅星图披风，尖角向后坠落。
    p.setPart(PART.BACK_ACC);
    p.poly([[x - 5, hy - 16], [x + 6, hy - 9], [x + 4, hy + 10], [x + 13, 56 + y], [x + 5, 60 + y],
    [x - 3, 57 + y], [x - 14, 61 + y], [x - 22 + sway, 56 + y], [x - 16, 40 + y], [x - 13, hy + 2], [x - 19, hy + 8]], '#20143f');
    p.poly([[x - 10, hy - 10], [x - 3, hy - 13], [x - 5, hy + 8], [x - 12, 51 + y], [x - 19 + sway, 55 + y], [x - 14, 41 + y]], '#352274');
    p.line(x - 18 + sway, 54 + y, x - 14, 57 + y, '#c79256');
    for (const [dx, dy] of [[-13, 44], [-16, 49], [-12, 52]]) p.px(x + dx, dy + y, '#ffda65');
    drawStaggeredLegs64(p, x, 50 + y, 65, pose, {
      sockShadow: '#555068', sockLight: '#8f8198',
      shoeDark: '#392d46', shoeMain: '#714b59', shoeHighlight: '#dab47d', airborneMove: true
    });
    p.setPart(PART.SKIRT);
    p.poly([[x - 5, 36 + y], [x + 5, 36 + y], [x + 11, 57 + y], [x + 5, 61 + y], [x + 1, 57 + y], [x - 5, 62 + y], [x - 12, 57 + y]], '#261341');
    p.poly([[x - 3, 38 + y], [x + 2, 39 + y], [x + 1, 55 + y], [x - 5, 59 + y], [x - 9, 55 + y]], '#5032a2');
    p.poly([[x + 1, 38 + y], [x + 4, 38 + y], [x + 8, 55 + y], [x + 4, 58 + y], [x + 1, 53 + y]], '#8d67db');
    // 开衩两侧各有一道银线，星图绣在深色一片上。
    p.line(x + 1, 42 + y, x - 2, 54 + y, '#c2c5ff');
    p.line(x - 2, 54 + y, x - 5, 58 + y, '#efebff');
    p.line(x + 4, 44 + y, x + 7, 55 + y, '#efcda5');
    p.line(x - 7, 53 + y, x - 4, 50 + y, '#909ee7');
    p.line(x - 4, 50 + y, x - 5, 47 + y, '#909ee7');
    p.px(x - 7, 53 + y, '#fff1c3');
    p.px(x - 4, 50 + y, '#f9db9b');
    p.px(x - 5, 47 + y, '#fff1c3');
    p.setPart(PART.TORSO);
    p.poly([[x - 6, 32 + y], [x + 7, 32 + y], [x + 5, 41 + y], [x + 1, 43 + y], [x - 6, 40 + y]], '#482480');
    p.poly([[x - 5, 32 + y], [x + 2, 32 + y], [x + 5, 35 + y], [x + 1, 38 + y]], '#f4f4ff');
    p.line(x - 5, 40 + y, x + 6, 39 + y, '#ffcd54', 2);
    p.setPart(PART.BACK_ARM);
    const bookX = x - 12 + (casting ? [4, -2, -1, 1][pose.frame] : 0);
    const bookY = 43 + y + (casting ? [-7, 0, 2, 0][pose.frame] : pose.armAction * 2);
    p.bezierRibbon([x - 6, 34 + y], [x - 12, 39 + y], [bookX, bookY], 5.4, 3.4, '#472371');
    starAtlas(p, bookX, bookY, Math.round(pose.flutter));
    drawKawaiiHead64(p, x, hy, pose, {
      skinLight: '#fff0d9', skinMain: '#f5c5a6', skinShade: '#c88575',
      lashColor: '#302439', irisDark: '#6b2a23', irisMid: '#f28b28', irisGlow: '#ffe59b', blushColor: '#da8b84'
    });
    drawCleanAnimeHair64(p, x, hy, {
      deep: '#35446a', dark: '#6d80ac', mid: '#c7d3ed', light: '#eff5ff', spec: '#ffffff',
      leftLockLen: 13, rightLockLen: 8, bobFlare: false, fluff: 1, sway
    });
    p.setPart(PART.HEADWEAR);
    // 半月形脸孔与外帽沿留出一侧白发和脸。帽角向左下折回。
    p.poly([[x - 15, hy + 4], [x - 15, hy - 5], [x - 11, hy - 13], [x - 2, hy - 20], [x + 5, hy - 16],
    [x + 12, hy - 9], [x + 11, hy - 6], [x + 5, hy - 10], [x - 1, hy - 11], [x - 7, hy - 8], [x - 11, hy - 2]], '#382069');
    p.poly([[x - 14, hy - 4], [x - 11, hy - 12], [x - 2, hy - 18], [x + 3, hy - 15], [x - 5, hy - 12], [x - 10, hy - 7]], '#6946bb');
    p.line(x - 12, hy - 2, x - 6, hy - 9, '#ffca53', 1);
    p.line(x - 6, hy - 9, x + 1, hy - 12, '#fff097', 1);
    p.line(x + 1, hy - 12, x + 10, hy - 7, '#da902e', 1);
    p.ellipse(x - 10, hy - 4, 2, 2.5, '#ffcf51');
    p.px(x - 10, hy - 5, '#fff3c9');
    p.bezierRibbon([x - 10, hy - 2], [x - 14, hy + 5], [x - 12 + sway, hy + 12], 1, 0.7, '#ceb783');
    p.ellipse(x - 12 + sway, hy + 12, 1.6, 2.1, '#b7a0ed', true);
    p.stamp(x - 6, hy - 17, ['..gg.', '.gh..', 'hg...', 'hg..g', '.ggh.'], { g: '#ffda63', h: '#fff5bb' });
    p.setPart(PART.FRONT_ARM);
    // 先向胸前星图取咒，再伸掌把星盘推向敌人。
    const handX = x + (casting ? [2, 20, 16, 11][pose.frame] : 10 + Math.round(pose.armAction * 4));
    const handY = y + (casting ? [37, 32, 35, 39][pose.frame] : 39 - pose.armAction * 4);
    p.bezierRibbon([x + 5, 34 + y], [x + 7, 42 + y], [handX - 1, handY + 1], 5.4, 3, '#6033a4');
    p.line(handX - 3, handY + 1, handX, handY - 1, '#e4b87a', 2);
    p.line(handX, handY, handX + 3, handY - 2, '#f8ccb0', 2);
    // 支在指尖上方的黄铜星盘，中心咒晶沿射线前移。
    const lensX = Math.min(54, handX + 6), lensY = handY - 7;
    p.setPart(PART.WEAPON);
    drawHollowRing64(p, lensX, lensY, 5, 6.5, 0.72, '#916241', '#e7ac38', '#fff097', false);
    drawHollowRing64(p, lensX, lensY, 7.4, 2.8, 0.72, '#5a3b99', '#a877ef', '#f4d6ff', false);
    p.line(lensX - 4, lensY + 4, lensX + 4, lensY - 4, '#bf92d9');
    const gemX = lensX + pose.slashAlpha * 5;
    p.poly([[gemX, lensY - 3], [gemX + 2, lensY], [gemX, lensY + 3], [gemX - 2, lensY]], '#a04dff', true);
    p.px(gemX, lensY - 1, '#fff4ff', true);
    if (pose.slashAlpha > 0) drawSparkStar64(p, gemX + 1, lensY, 3, '#dab4ff');
  },
};
