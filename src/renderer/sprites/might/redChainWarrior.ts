import { drawCleanAnimeHair64, drawKawaiiHead64, drawStaggeredLegs64, SPRITE_PART as PART, type HdPixelPainter } from '../../hdPixelEngine';
import type { SpriteRigSpec } from '../../voxelSprites';
import { drawIronChain64, HD_MIGHT_BASE } from './helpers';

function lacquerPlates(p: HdPixelPainter, x: number, y: number, width: number, rows: number, slant: number) {
  for (let i = 0; i < rows; i++) {
    const left = x + i * slant, top = y + i * 2.5;
    p.poly([[left, top], [left + width, top - 1], [left + width + 1, top + 1], [left + 1, top + 3]], '#85152c');
    p.line(left, top, left + width - 1, top - 1, i === 0 ? '#ff776b' : '#e9293d', 1);
    p.px(left + 2, top + 1, '#ffcf57');
    if (width > 5) p.px(left + width - 2, top, '#dca53e');
  }
}

function sickle(p: HdPixelPainter, x: number, y: number, thrown: number) {
  // 钩背厚、回折的内刃薄，根部保留可以穿链的镀铜圆孔。
  p.setPart(PART.WEAPON);
  p.poly([[x - 2, y + 3], [x - 3, y], [x - 2, y - 5], [x + 2, y - 10], [x + 7, y - 11 + thrown],
  [x + 11, y - 8 + thrown], [x + 10, y - 3 + thrown], [x + 6, y + thrown], [x + 7, y - 5 + thrown],
  [x + 5, y - 7 + thrown], [x + 2, y - 5], [x + 1, y], [x + 2, y + 2]], '#32425c');
  p.poly([[x - 2, y], [x - 1, y - 5], [x + 3, y - 9], [x + 7, y - 10 + thrown], [x + 10, y - 7 + thrown],
  [x + 9, y - 4 + thrown], [x + 7, y - 1 + thrown], [x + 8, y - 6 + thrown], [x + 5, y - 8 + thrown], [x + 1, y - 5]], '#b5cbed');
  p.line(x + 1, y - 6, x + 5, y - 10 + thrown, '#f3f8ff');
  p.line(x + 6, y - 10 + thrown, x + 9, y - 8 + thrown, '#f3f8ff');
  p.ellipse(x, y + 2, 2.3, 2.2, '#edac38');
  p.px(x, y + 2, '#43364a');
  p.bezierRibbon([x, y + 3], [x + 1, y + 7], [x - 4 - thrown, y + 8], 2, 0.7, '#ff3244');
}

export const redChainWarrior: SpriteRigSpec = {
  ...HD_MIGHT_BASE, backdropTop: '#202334', backdropBottom: '#512f36', backdropGlow: '#e89373',
  avatarCrop: { x: 9, y: 3, size: 41 }, portraitCrop: { x: 1, y: 1, w: 62, h: 67 },
  hdDraw(p, pose) {
    const x = 27 + Math.round(pose.leanX * 0.6), y = Math.round(pose.breathY - pose.stepLift * 0.6);
    const hy = 25 + y, sway = pose.flutter * 2, strike = pose.slashAlpha;
    const castingHook = pose.state === 'attack';
    p.setPart(PART.BACK_HAIR);
    p.bezierRibbon([x - 8, hy - 5], [x - 22, hy - 4], [x - 16 + sway, hy + 16], 6.2, 1, '#19223d');
    p.bezierRibbon([x - 8, hy - 6], [x - 20, hy - 5], [x - 17 + sway, hy + 10], 3.4, 0.7, '#5c689b');
    p.setPart(PART.BACK_ACC);
    p.bezierRibbon([x - 6, 32 + y], [x - 15, 31 + y], [x - 22 + sway, 39 + y], 3.2, 0.8, '#b44443');
    drawStaggeredLegs64(p, x, 47 + y, 66, pose, {
      sockShadow: '#242944', sockLight: '#4c5c8a',
      shoeDark: '#191a2e', shoeMain: '#392541', shoeHighlight: '#f5c558'
    });
    p.setPart(PART.SKIRT);
    p.poly([[x - 6, 39 + y], [x + 6, 39 + y], [x + 10, 51 + y], [x + 6, 56 + y], [x + 1, 52 + y], [x - 5, 56 + y], [x - 12, 50 + y]], '#253554');
    lacquerPlates(p, x - 10, 43 + y, 8, 4, -0.9);
    lacquerPlates(p, x + 1, 43 + y, 7, 4, 0.7);
    p.setPart(PART.TORSO);
    p.poly([[x - 7, 32 + y], [x - 2, 30 + y], [x + 6, 31 + y], [x + 8, 35 + y], [x + 5, 43 + y], [x - 6, 43 + y]], '#9d1930');
    lacquerPlates(p, x - 5, 33 + y, 11, 3, 0);
    p.line(x - 6, 42 + y, x + 6, 40 + y, '#f7bb43', 2);
    p.bezierRibbon([x, 41 + y], [x - 1, 47 + y], [x - 4 + sway, 53 + y], 2.8, 1.2, '#e92a40');
    p.setPart(PART.BACK_ARM);
    const rearX = x + (castingHook ? [-9, -16, -8, -13][pose.frame] : -13);
    const rearY = 45 + y - pose.armAction * 2;
    p.bezierRibbon([x - 7, 33 + y], [x - 15, 39 + y], [rearX, rearY], 5.8, 3.1, '#2d324c');
    lacquerPlates(p, x - 13, 31 + y, 7, 3, -0.7);
    p.hline(rearX - 1, rearY - 1, 3, '#edba9c');
    drawKawaiiHead64(p, x, hy, pose, {
      skinMain: '#fbd6c4', skinShade: '#d39a91', skinLight: '#fff1e1',
      irisDark: '#413246', irisMid: '#dc3d3f', irisGlow: '#ffc37a', blushColor: '#cc9693'
    });
    drawCleanAnimeHair64(p, x, hy, {
      deep: '#1a1d35', dark: '#353959', mid: '#545c89', light: '#8d9cc7', spec: '#cad7ef',
      leftLockLen: 10, rightLockLen: 6, fluff: 1, sway, bobFlare: false
    });
    p.setPart(PART.HEADWEAR);
    // 三枚垂甲护住耳后。额前的铜月与偏向一侧的双叉前立形成头盔剪影。
    lacquerPlates(p, x - 12, hy - 5, 5, 3, -0.4);
    p.poly([[x - 12, hy - 6], [x - 10, hy - 13], [x - 5, hy - 17], [x + 3, hy - 17], [x + 9, hy - 12], [x + 11, hy - 7], [x + 6, hy - 5], [x - 5, hy - 6]], '#65152d');
    p.poly([[x - 10, hy - 9], [x - 7, hy - 14], [x - 3, hy - 16], [x + 2, hy - 15], [x + 6, hy - 11], [x + 6, hy - 9]], '#c42c40');
    p.line(x - 11, hy - 7, x + 8, hy - 8, '#f5ad41', 2);
    p.bezierRibbon([x - 8, hy - 10], [x - 8, hy - 15], [x - 3, hy - 16], 1.8, 1, '#ff5c57');
    p.bezierRibbon([x + 4, hy - 10], [x + 2, hy - 14], [x - 2, hy - 16], 1.8, 1, '#e92939');
    p.bezierRibbon([x + 3, hy - 9], [x - 3, hy - 10], [x - 7, hy - 20], 3.4, 0.7, '#f1b337');
    p.bezierRibbon([x + 3, hy - 10], [x + 10, hy - 13], [x + 12, hy - 21], 3.2, 0.6, '#ffe478');
    p.px(x + 2, hy - 10, '#ffead1');
    p.poly([[x - 4, hy + 4], [x + 2, hy + 5], [x + 9, hy + 2], [x + 8, hy + 6], [x + 3, hy + 9], [x - 3, hy + 7]], '#77132c');
    p.line(x - 1, hy + 5, x + 3, hy + 7, '#e5444b');
    p.setPart(PART.FRONT_ARM);
    const wristX = x + (castingHook ? [5, 20, 13, 9][pose.frame] : 10 + Math.round(pose.armAction * 5));
    const wristY = y + (castingHook ? [32, 36, 39, 41][pose.frame] : 41);
    p.bezierRibbon([x + 5, 33 + y], [x + 9, 43 + y], [wristX, wristY], 5, 3.1, '#364563');
    lacquerPlates(p, x + 4, 32 + y, 6, 2, 0.5);
    const hookX = Math.min(50, wristX + 1 + strike * 6), hookY = wristY - 1;
    // 左手收链，右手甩钩。出手时链腹提起并伸直。
    const links: Array<[number, number]> = [];
    for (let i = 0; i <= 11; i++) {
      const t = i / 11;
      links.push([rearX + (hookX - rearX) * t, rearY + (hookY + 2 - rearY) * t + Math.sin(t * Math.PI) * (12 - strike * 10)]);
    }
    drawIronChain64(p, links);
    p.line(wristX - 2, wristY, wristX + 1, wristY - 1, '#ce927d', 2);
    sickle(p, hookX, hookY, Math.round(strike * 3));
  },
};
