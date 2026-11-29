/**
 * 2. 御札弓手（T1-B · 精准射击 + 远程先攻）64×72 HD 像素精灵绘谱
 * 信仰圣域红白巫女弓少女 · 暖栗茶短卷双麻花辫 + 朱红巫女大蝶结与白御币头饰 + 洁白小袖红领上衣 + 绯红巫女百褶裙 + 朱漆御札破魔弓
 */

import {
  drawCleanAnimeHair64,
  drawCleanAnimeSkirt64,
  drawKawaiiHead64,
  drawPuffSleeve64,
  drawSlashArc64,
  drawSoftChibiArm64,
  drawStaggeredLegs64,
  SPRITE_PART,
  type HdPixelPainter,
} from '../../hdPixelEngine';
import type { RigPose, SpriteRigSpec } from '../../voxelSprites';
import { drawWrappedHand, HD_BASE } from './helpers';

export const creatureOfudaArcherSpec: SpriteRigSpec = {
  ...HD_BASE,
  backdropTop: '#240b12',
  backdropBottom: '#3c141d',
  backdropGlow: '#ff6e80',
  hdDraw: (p: HdPixelPainter, pose: RigPose) => {
    const isAtk = pose.state === 'attack';
    const f = pose.frame;
    const bx = isAtk && (f === 1 || f === 2) ? 25 : isAtk && f === 0 ? 24 : Math.round(28 + pose.leanX * 0.9);
    const by = Math.round(pose.breathY * 1.1 - pose.stepLift * 1.2);
    const sway = pose.flutter * 1.6;
    const headY = 23 + by;

    // [1] 背后朱红蝶结飘带 + 斜背红漆白羽御札箭筒（告别绿色游侠披风与帽子剪影！）
    p.setPart(SPRITE_PART.BACK_ACC);
    // 巫女后腰垂落的洁白丝带与朱红飘带
    p.bezierRibbon(
      [bx - 5, 36 + by],
      [bx - 13 + sway * 0.8, 43 + by],
      [bx - 16 + sway, 50 + by],
      2.6,
      1.2,
      '#fff5f7',
    );
    p.bezierRibbon(
      [bx - 5, 38 + by],
      [bx - 11 + sway * 0.7, 45 + by],
      [bx - 13 + sway * 0.9, 52 + by],
      2.0,
      1.0,
      '#d9263c',
    );
    // 红漆金箍备箭筒与三枚红白御札羽箭尾
    p.line(bx - 12, 26 + by, bx - 6, 41 + by, '#631d19', 4);
    p.line(bx - 11, 27 + by, bx - 6, 40 + by, '#a83c32', 2);
    p.hline(bx - 13, 27 + by, 4, '#fff5f5');
    p.line(bx - 12, 26 + by, bx - 16, 21 + by, '#ffffff', 2, true);
    p.line(bx - 11, 25 + by, bx - 13, 20 + by, '#ff3852', 1, true);
    p.line(bx - 10, 26 + by, bx - 10, 21 + by, '#ffffff', 1, true);

    // [2] 蓬松暖栗茶红棕齐肩发（温和区别于风神游侠蜂蜜金高马尾！）
    p.setPart(SPRITE_PART.BACK_HAIR);
    p.poly(
      [
        [bx - 10, headY],
        [bx + 8, headY],
        [bx + 9 - sway * 0.35, 35 + by],
        [bx + 4 - sway * 0.4, 39 + by],
        [bx - 8 + sway * 0.5, 39 + by],
        [bx - 11 + sway * 0.5, 34 + by],
      ],
      '#59281d',
    );
    p.poly(
      [
        [bx - 8, headY + 1],
        [bx + 6, headY + 1],
        [bx + 7 - sway * 0.3, 34 + by],
        [bx - 9 + sway * 0.35, 35 + by],
      ],
      '#8c4632',
    );

    // [3] 3/4 斜错步雪白过膝足袋 + 朱红漆皮白扣巫女短靴
    drawStaggeredLegs64(p, bx, 51, 65, pose, {
      sockShadow: '#d9dfe8',
      sockLight: '#ffffff',
      shoeDark: '#5c121e',
      shoeMain: '#c4273e',
      shoeHighlight: '#fff0f2',
      skinColor: '#ffe2cc',
    });

    // [4] 干净大色块 3/4 鲜红巫女波浪褶裙 + 双层雪白滚边 + 蓬松白衬裙
    drawCleanAnimeSkirt64(p, {
      waistX: bx + 0.5,
      waistY: 40 + by,
      waistW: 10,
      hemY: 51 + by,
      hemW: 28,
      tiltRight: 1.0,
      archDepth: 2.5,
      waveLobes: 3.5,
      waveAmp: 1.5,
      swayX: -pose.leanX * 0.5 + sway * 0.75,
      colors: {
        deep: '#6e0d1d',
        shadow: '#a8182e',
        main: '#e02841',
        light: '#f7546a',
        highlight: '#ff96a5',
      },
      trimBand: {
        offsetFromHem: 2.1,
        thickness: 1.5,
        color: '#ffffff',
        shadowColor: '#dbd5dc',
      },
      petticoat: {
        peekDepth: 2.2,
        shade: '#dce0ea',
        main: '#ffffff',
        highlight: '#ffffff',
      },
    });

    // [5] 鲜明洁白博丽巫女小袖上衣（大面积纯白衣身 + 朱红 V 领边 + 胸前红白蝶结 + 朱红腰封与白御札前垂）
    p.setPart(SPRITE_PART.TORSO);
    p.poly([[bx - 6, 31 + by], [bx + 6, 31 + by], [bx + 6, 40 + by], [bx - 6, 40 + by]], '#d9dfe8');
    p.poly([[bx - 5, 31 + by], [bx + 5, 31 + by], [bx + 5, 39 + by], [bx - 5, 39 + by]], '#ffffff');
    // 朱红巫女交领与胸口红白领结
    p.line(bx - 4, 31 + by, bx, 35 + by, '#cf2139', 1.5);
    p.line(bx + 4, 31 + by, bx, 35 + by, '#cf2139', 1.5);
    p.rect(bx - 1, 34 + by, 3, 2, '#f53650');
    p.px(bx, 34 + by, '#ffe885');
    // 绯红腰带 + 正面白色红印御札护符垂饰
    p.setPart(SPRITE_PART.APRON_WAIST);
    p.hline(bx - 6, 39 + by, 13, '#7a1020');
    p.hline(bx - 5, 40 + by, 11, '#d9263c');
    p.rect(bx - 2, 39 + by, 4, 2, '#ffffff');
    p.rect(bx - 5, 41 + by, 3, 5, '#ffffff');
    p.px(bx - 4, 43 + by, '#ff2644');
    p.px(bx - 4, 44 + by, '#ff2644');

    // [6] 清甜元气巫女颜 + 朱绯宝石大眼 + 暖栗茶刘海与左侧精致朱结麻花辫
    drawKawaiiHead64(p, bx, headY, pose, {
      skinLight: '#fff6ed',
      skinMain: '#ffe2cc',
      skinShade: '#e6ad95',
      lashColor: '#291418',
      irisDark: '#7a1226',
      irisMid: '#e03452',
      irisGlow: '#ffbcc7',
      blushColor: '#ff8da3',
    });
    drawCleanAnimeHair64(p, bx, headY, {
      deep: '#542419',
      dark: '#7d3a29',
      mid: '#a8573f',
      light: '#cf7c61',
      spec: '#ffd4b8',
      leftLockLen: 12,
      rightLockLen: 9,
      fluff: 1,
      sway,
    });
    // 左侧垂落小麻花辫 + 雪白发绳
    p.setPart(SPRITE_PART.FRONT_HAIR);
    const braidX = bx - 9;
    p.vline(braidX, headY + 6, 8, '#6b2f22');
    p.vline(braidX + 1, headY + 6, 8, '#b86449');
    p.px(braidX, headY + 8, '#ffd4b8');
    p.rect(braidX - 1, headY + 12, 3, 2, '#ffffff');
    p.px(braidX, headY + 12, '#e02841');

    // [7] 彻底告别帽子！改为标志性「博丽风雪白发箍 + 巨大朱红双翅蝴蝶结 + 垂白折纸御币」头饰！
    p.setPart(SPRITE_PART.HEADWEAR);
    const crownY = headY - 7;
    // 洁白巫女发箍贴合发冠
    p.bezierRibbon([bx - 8, crownY + 2], [bx, crownY - 2], [bx + 8, crownY + 2], 1.6, 1.6, '#ffffff', true);
    p.hline(bx - 6, crownY + 1, 12, '#ffe0e5');
    // 脑后偏左盛放的「巨大朱红镶白边巫女蝴蝶结」（完全脱离猎帽轮廓！）
    p.poly(
      [
        [bx - 7, crownY],
        [bx - 16 + sway * 0.35, crownY - 5],
        [bx - 18 + sway * 0.4, crownY + 1],
        [bx - 9, crownY + 2],
      ],
      '#9c1326',
    );
    p.poly(
      [
        [bx - 8, crownY],
        [bx - 15 + sway * 0.3, crownY - 4],
        [bx - 16 + sway * 0.35, crownY],
        [bx - 9, crownY + 1],
      ],
      '#e62c46',
    );
    p.line(bx - 15 + sway * 0.3, crownY - 4, bx - 9, crownY, '#ff9aa8', 1);
    p.poly(
      [
        [bx - 4, crownY - 1],
        [bx + 4, crownY - 6],
        [bx + 6, crownY - 1],
        [bx - 2, crownY + 1],
      ],
      '#9c1326',
    );
    p.poly(
      [
        [bx - 3, crownY - 1],
        [bx + 3, crownY - 5],
        [bx + 4, crownY - 1],
        [bx - 2, crownY],
      ],
      '#e62c46',
    );
    // 蝶结中心红白金结与迎风飘扬的双白御币/红绸垂饰
    p.bezierRibbon(
      [bx - 8, crownY + 2],
      [bx - 14 + sway * 0.5, crownY + 6],
      [bx - 17 + sway * 0.8, crownY + 12],
      2.2,
      1.0,
      '#d9263c',
    );
    const ofudaHeadX = Math.max(4, bx - 12 + Math.round(sway * 0.3));
    p.rect(ofudaHeadX, crownY + 2, 3, 6, '#ffffff', true);
    p.px(ofudaHeadX + 1, crownY + 4, '#ff2644', true);
    p.px(ofudaHeadX, crownY + 6, '#dbe0eb');
    p.rect(bx - 8, crownY - 1, 3, 3, '#fff7f8');
    p.px(bx - 7, crownY, '#e02841');

    // [8] 双臂白袖红缘巫女袖口（突出“红白巫女”主色调）+ 朱漆金纹反曲长弓 + 炽亮绯白御札灵箭
    const pull = isAtk && f === 0 ? -5 : isAtk && (f === 1 || f === 2) ? 2 : 0;
    const bowX = Math.min(48, bx + 17 + (isAtk && (f === 1 || f === 2) ? 2 : 0));
    const bowY = 37 + by;

    // 后臂（左臂）：纯白广袖配朱红袖口边
    p.setPart(SPRITE_PART.BACK_ARM);
    drawPuffSleeve64(p, bx - 6, 33 + by, '#cfd6e3', '#ffffff', '#e02841', 'left');
    const pullHandX = bx + 5 + pull;
    const pullHandY = bowY;
    drawSoftChibiArm64(p, bx - 4, 36 + by, pullHandX, pullHandY);

    // 前臂（右臂）：纯白广袖配朱红袖口边
    p.setPart(SPRITE_PART.FRONT_ARM);
    drawPuffSleeve64(p, bx + 6, 33 + by, '#cfd6e3', '#ffffff', '#e02841', 'right');
    drawSoftChibiArm64(p, bx + 7, 36 + by, bowX - 1, bowY);

    // 精雕朱漆神木金纹反曲大长弓
    p.setPart(SPRITE_PART.WEAPON);
    const bowTopX = bowX - 6;
    const bowTopY = bowY - 17;
    const bowBotX = bowX - 6;
    const bowBotY = bowY + 17;
    const stringX = isAtk && (f === 1 || f === 2) ? bowTopX + 1 : pullHandX;
    p.line(bowTopX, bowTopY + 1, stringX, bowY, '#fff0f2', 1);
    p.line(bowBotX, bowBotY - 1, stringX, bowY, '#fff0f2', 1);
    // 优雅反曲朱木金纹弓臂
    p.bezierRibbon([bowTopX, bowTopY], [bowX + 3, bowY - 8], [bowX + 1, bowY], 2.4, 2.8, '#661c17');
    p.bezierRibbon([bowTopX + 1, bowTopY + 1], [bowX + 3, bowY - 8], [bowX + 1, bowY], 1.1, 1.2, '#f2c85b');
    p.bezierRibbon([bowX + 1, bowY], [bowX + 3, bowY + 8], [bowBotX, bowBotY], 2.8, 2.4, '#661c17');
    p.bezierRibbon([bowX + 1, bowY], [bowX + 3, bowY + 8], [bowBotX + 1, bowBotY - 1], 1.2, 1.1, '#f2c85b');
    // 弓梢赤玉灵珠
    p.ellipse(bowTopX, bowTopY, 1.6, 1.6, '#ff4d67', true);
    p.ellipse(bowBotX, bowBotY, 1.6, 1.6, '#ff4d67', true);

    // 红白破魔御札灵箭（待机与蓄力搭在弓上，发射帧激射炽绯破魔箭光！）
    const arrowTailX = isAtk && (f === 1 || f === 2) ? bowX + 2 : pullHandX;
    const arrowTipX = Math.min(60, bowX + (isAtk && (f === 1 || f === 2) ? 14 : 9));
    p.line(arrowTailX, bowY, arrowTipX - 3, bowY, '#ffe680', 1, true);
    // 箭身醒目红印白御札纸条
    p.rect(Math.min(54, bowX + 2), bowY - 2, 2, 4, '#ffffff', true);
    p.px(Math.min(54, bowX + 2), bowY, '#ff2442', true);
    // 锋利发光绯白箭簇
    p.poly(
      [
        [arrowTipX, bowY],
        [arrowTipX - 5, bowY - 3],
        [arrowTipX - 4, bowY],
        [arrowTipX - 5, bowY + 3],
      ],
      '#ff3858',
      true,
    );
    p.line(arrowTipX - 4, bowY, arrowTipX, bowY, '#ffffff', 1, true);

    drawWrappedHand(p, bowX, bowY);
    drawWrappedHand(p, pullHandX, pullHandY);

    if (isAtk && f === 0) {
      // 蓄力满弓绯白十字星芒 + 伴生微御札飘舞
      p.setPart(SPRITE_PART.GLOW_FX);
      p.hline(arrowTipX - 2, bowY, 6, '#ffffff', true);
      p.vline(arrowTipX + 1, bowY - 3, 7, '#ff7a8f', true);
      p.rect(bowX - 2, bowY - 9, 2, 3, '#ffffff', true);
      p.px(bowX - 2, bowY - 8, '#ff334f', true);
    } else if (isAtk && (f === 1 || f === 2)) {
      // 离弦绯金灵风破空波纹 + 红白御札护符飞舞
      p.setPart(SPRITE_PART.GLOW_FX);
      drawSlashArc64(p, bowX + 4, bowY, 10, 12, -0.9, 0.9, '#e02442', '#ffe878', '#ffffff');
      p.line(bowX + 4, bowY, 60, bowY, '#ff7a8f', 1.5, true);
      p.hline(bowX + 6, bowY, Math.max(1, 60 - (bowX + 6)), '#ffffff', true);
      p.rect(bowX + 1, bowY - 9, 2, 3, '#ffffff', true);
      p.px(bowX + 1, bowY - 8, '#ff2644', true);
      p.rect(bowX + 1, bowY + 6, 2, 3, '#ffffff', true);
      p.px(bowX + 1, bowY + 7, '#ff2644', true);
    }
  },
};
