import {
  drawCleanAnimeHair64, drawKawaiiHead64, drawStaggeredLegs64, SPRITE_PART as PART,
  type HdPixelPainter,
} from '../../hdPixelEngine';
import type { SpriteRigSpec } from '../../voxelSprites';
import { drawWrappedHand, HD_BASE } from './helpers';

/** 线装簿摊在左手，左页卷起，右页露出新盖的朱印。 */
function drawLedger(p: HdPixelPainter, x: number, y: number) {
  p.setPart(PART.WEAPON);
  p.stamp(x - 7, y - 5, [
    '..nn............',
    '.npppn...nnnn...',
    '.npiipnnnppppn..',
    '..nppipbpiiipn..',
    '..npiipbppprpn..',
    '...npppbpirrpn..',
    '...nnnpbppppn...',
    '......nnnnnn....',
  ], { n: '#342140', p: '#ffedc7', i: '#af83a0', b: '#b97960', r: '#c71947' });
  drawWrappedHand(p, x - 2, y + 2);
}

function drawTablet(p: HdPixelPainter, x: number, y: number, angle: number) {
  const sin = Math.sin(angle), cos = Math.cos(angle);
  const point = (length: number, width = 0): [number, number] =>
    [x + length * sin + width * cos, y - length * cos + width * sin];
  p.setPart(PART.WEAPON);
  p.line(...point(-4), ...point(5), '#7f153b', 3);
  p.poly([point(3, -2), point(16, -3), point(20, -1), point(20, 2), point(17, 3), point(3, 2)], '#251831');
  p.poly([point(5, -1), point(16, -2), point(19, 0), point(17, 1), point(5, 1)], '#50304e');
  p.line(...point(6, 2), ...point(17, 2), '#d89b43');
  p.line(...point(16, -2), ...point(19, 0), '#ffe48b', 2);
  p.line(...point(9), ...point(14), '#ed3558');
  p.line(...point(13, -1), ...point(13, 1), '#ff777b');
  p.line(...point(3, -2), ...point(3, 2), '#ffd466', 2);
  drawWrappedHand(p, x, y);
}

export const yamaSpec: SpriteRigSpec = {
  ...HD_BASE, avatarCrop: { x: 9, y: 3, size: 40 },
  backdropTop: '#180c21', backdropBottom: '#44122c', backdropGlow: '#ed3558',
  hdDraw(p, pose) {
    const x = 29 + Math.round(pose.leanX * 0.7);
    const y = Math.round(pose.breathY - pose.stepLift * 0.65);
    const head = 24 + y;
    const sway = Math.round(pose.flutter * 2);
    const attacking = pose.state === 'attack';

    // 盘髻在后脑偏左，长发从单肩垂下。金簪与流苏随步伐轻摆。
    p.setPart(PART.BACK_HAIR);
    p.bezierRibbon([x - 7, head - 5], [x - 15, head + 9], [x - 12 - sway, head + 25], 9, 2, '#25152e');
    p.bezierRibbon([x - 8, head - 4], [x - 13, head + 11], [x - 13 - sway, head + 21], 4.5, 1.2, '#593456');
    p.ellipse(x - 6, head - 12, 7, 6, '#25152e');
    p.ellipse(x - 7, head - 14, 5, 3.5, '#533352');
    p.hline(x - 9, head - 16, 4, '#916078');
    p.line(x - 17, head - 10, x - 2, head - 16, '#d18c42', 2);
    p.line(x - 16, head - 11, x - 3, head - 16, '#ffdb77');
    p.line(x - 16, head - 9, x - 16 - sway, head - 2, '#d9974d');
    p.ellipse(x - 16 - sway, head - 1, 1.5, 2, '#ec3556');

    drawStaggeredLegs64(p, x, 51 + y, 65, pose, {
      sockShadow: '#8e81a5', sockLight: '#fff4f6', shoeDark: '#2c1630',
      shoeMain: '#771937', shoeHighlight: '#ecac64',
    });
    // 及踝大氅左右开衩，步伐带出象牙色中衣和一小片桃红里衬。
    p.setPart(PART.SKIRT);
    p.poly([[x - 6, 39 + y], [x + 5, 39 + y], [x + 9, 58 + y], [x + 5, 61 + y], [x - 5, 59 + y], [x - 11, 57 + y]], '#d9bdce');
    p.poly([[x - 2, 40 + y], [x + 4, 41 + y], [x + 6, 58 + y], [x + 1, 59 + y], [x - 4, 57 + y]], '#fff0de');
    const train = x - 18 - sway;
    p.poly([[x - 8, 35 + y], [x, 38 + y], [x - 1, 49 + y], [x - 5, 56 + y], [train + 3, 62 + y],
    [train - 2, 60 + y], [train + 2, 52 + y]], '#5b1237');
    p.poly([[x - 7, 36 + y], [x - 1, 40 + y], [x - 3, 48 + y], [train + 6, 58 + y], [train + 1, 59 + y], [train + 6, 49 + y]], '#bc2043');
    p.bezierRibbon([x - 7, 41 + y], [x - 10, 52 + y], [train + 3, 56 + y], 4, 1, '#ef344b');
    p.line(train + 1, 59 + y, train + 7, 56 + y, '#ffc163');
    p.poly([[x + 1, 39 + y], [x + 6, 38 + y], [x + 13 + sway, 54 + y], [x + 9 + sway, 59 + y], [x + 5, 56 + y]], '#611438');
    p.poly([[x + 4, 41 + y], [x + 6, 41 + y], [x + 11 + sway, 54 + y], [x + 8 + sway, 56 + y]], '#d02a48');

    p.setPart(PART.TORSO);
    p.poly([[x - 8, 31 + y], [x - 3, 30 + y], [x + 5, 30 + y], [x + 9, 34 + y], [x + 5, 43 + y], [x - 5, 44 + y], [x - 10, 36 + y]], '#9d153c');
    p.poly([[x - 7, 32 + y], [x + 4, 32 + y], [x + 5, 37 + y], [x - 4, 41 + y]], '#df2d48');
    p.poly([[x - 7, 31 + y], [x - 3, 30 + y], [x + 3, 35 + y], [x - 1, 38 + y]], '#fff0dc');
    p.poly([[x + 5, 31 + y], [x + 9, 33 + y], [x - 2, 42 + y], [x - 6, 40 + y]], '#2a1934');
    p.line(x + 5, 32 + y, x - 3, 40 + y, '#efb14e');
    p.rect(x - 6, 41 + y, 13, 3, '#371b36');
    p.stamp(x - 2, 40 + y, ['.ggg.', 'gpppg', '.ggg.'], { g: '#c1873d', p: '#ffe090' });

    const bookX = x - 15 - Math.round(pose.armAction);
    const bookY = 39 + y + Math.round(pose.armAction);
    p.setPart(PART.BACK_ARM);
    p.poly([[x - 6, 32 + y], [x - 9, 33 + y], [bookX - 1, bookY - 2], [bookX - 3, bookY + 5],
    [bookX, bookY + 9], [x - 8, 44 + y], [x - 4, 37 + y]], '#881439');
    p.line(x - 8, 34 + y, bookX, bookY, '#ed3951', 3);
    drawLedger(p, bookX, bookY);

    drawKawaiiHead64(p, x, head, pose, {
      skinLight: '#fff8f3', skinMain: '#ffe4db', skinShade: '#e3a6ac', blushColor: '#ffa8b4',
      irisDark: '#7e2333', irisMid: '#c85b30', irisGlow: '#ffd66a', lashColor: '#30142b',
    });
    drawCleanAnimeHair64(p, x, head, {
      deep: '#24162f', dark: '#402540', mid: '#623953', light: '#915970', spec: '#c98ca2',
      leftLockLen: 11, rightLockLen: 5, fluff: 1, sway: sway * 0.5,
    });
    p.setPart(PART.HEADWEAR);
    p.stamp(x - 13, head - 12, ['.gg..', 'grrg.', '.rRr.', '..g..'], {
      g: '#e8b551', r: '#bc1842', R: '#ff6581',
    });

    const handX = x + (attacking ? [8, 13, 12, 11][pose.frame] : 12);
    const handY = y + (attacking ? [31, 37, 42, 38][pose.frame] : 38);
    p.setPart(PART.FRONT_ARM);
    p.poly([[x + 5, 32 + y], [x + 9, 33 + y], [handX + 2, handY - 2], [handX + 3, handY + 2],
    [handX - 1, handY + 9], [handX - 7, handY + 4], [x + 4, 37 + y]], '#811338');
    p.poly([[x + 6, 33 + y], [x + 9, 34 + y], [handX + 1, handY - 1], [handX - 3, handY + 5], [x + 6, 37 + y]], '#e53049');
    p.line(handX - 3, handY + 6, handX + 2, handY, '#321c38', 2);
    p.line(handX - 3, handY + 5, handX + 1, handY, '#ffc368');
    drawTablet(p, handX, handY, attacking ? [-0.44, 0.99, 1.61, 0.46][pose.frame] : 0.23);
  },
};
