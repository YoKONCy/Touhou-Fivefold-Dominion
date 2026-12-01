/**
 * 5. 风神游侠（翠岚灵境 T2-B · 1×1 · 远程 + 双重连射 + 无视障碍物）
 * v2 彻底告别“全身顺色绿+箭杆穿胸”痛点，对标标枪手高颜值撞色法则精雕重铸：
 * - 明媚璀璨「蜂蜜暖金侧高马尾」强对比衬托深翠森林猎帽 + 冲天雪白双风羽；
 * - 「纯白立领衬衣 × 深棕皮质斜挎胸带 × 翠绿金边百褶战裙 × 背后红漆白羽箭筒 × 棕皮短靴」；
 * - 左手前伸优雅稳举「古木鎏金反曲风神长弓」，攻击拉满弓弦瞬发「并列双支翠金破风箭矢」（呼应双重连射！），100% 零穿脸零裁切！
 */

import {
  drawCleanAnimeHair64,
  drawCleanAnimeSkirt64,
  drawKawaiiHead64,
  drawPuffSleeve64,
  drawSoftChibiArm64,
  drawStaggeredLegs64,
  SPRITE_PART,
  type HdPixelPainter,
} from '../../hdPixelEngine';
import type { RigPose, SpriteRigSpec } from '../../voxelSprites';
import {
  drawSparkStar64,
  drawWindRibbon64,
  drawWrappedHand64,
  HD_NATURE_BASE,
} from './helpers';

export const HD_NATURE_WIND_RANGER_SPEC: SpriteRigSpec = {
  ...HD_NATURE_BASE,
  backdropTop: '#0b1d1a',
  backdropBottom: '#1c3e32',
  backdropGlow: '#6ef5a8',
  avatarCrop: { x: 13, y: 4, size: 37 },
  portraitCrop: { x: 2, y: 2, w: 60, h: 66 },
  hdDraw: (p: HdPixelPainter, pose: RigPose) => {
    const isAtk = pose.state === 'attack';
    const isMove = pose.state === 'move';
    const isHit = pose.state === 'hit';
    const f = pose.frame;
    const phase = pose.phase * Math.PI * 2;

    const bx =
      isAtk && (f === 1 || f === 2)
        ? 24
        : isAtk && f === 0
          ? 25
          : isHit
            ? 26
            : Math.round(27 + pose.leanX * 0.8);
    const by = Math.max(-2, Math.round(pose.breathY * 1.0 - pose.stepLift * 0.85));
    const sway = Math.sin(phase) * 1.1 + pose.flutter * 1.6 + (isMove ? -2.0 : 0);
    const headY = 26 + by;

    // [1] 后景：飘逸深森绿游侠短斗篷 + 背后斜插「红漆金箍雪白羽箭筒」+ 活力「蜜桃暖金侧高马尾」！
    p.setPart(SPRITE_PART.BACK_ACC);
    const capeX = Math.max(4, bx - 17 + Math.round(sway));
    p.poly(
      [
        [bx - 6, 35 + by],
        [bx + 4, 35 + by],
        [bx - 11 + Math.round(sway * 0.7), 50 + by],
        [capeX, 45 + by],
      ],
      '#0e3d2b',
    );
    p.poly(
      [
        [bx - 5, 36 + by],
        [bx + 3, 36 + by],
        [bx - 10 + Math.round(sway * 0.6), 48 + by],
        [Math.max(6, capeX + 2), 44 + by],
      ],
      '#1e7a52',
    );
    p.line(Math.max(5, capeX + 1), 45 + by, bx - 10 + Math.round(sway * 0.7), 49 + by, '#ffe078', 1);

    // 背后红漆金箍备箭筒（露出 3 支精致白羽翠箭尾！）
    p.poly([[bx - 11, 30 + by], [bx - 6, 28 + by], [bx - 3, 44 + by], [bx - 8, 46 + by]], '#7a1c22');
    p.line(bx - 10, 32 + by, bx - 6, 30 + by, '#ffe078', 1);
    const fletches: Array<[number, number]> = [
      [Math.max(5, bx - 14), 21 + by],
      [Math.max(7, bx - 11), 19 + by],
      [Math.max(9, bx - 8), 21 + by],
    ];
    for (const [fx, fy] of fletches) {
      p.line(bx - 8, 30 + by, fx, fy + 2, '#9e6232', 1);
      p.poly([[fx - 2, fy + 1], [fx, fy - 2], [fx + 2, fy + 1]], '#ffffff');
      p.px(fx, fy - 1, '#6ef5a8');
    }

    // 活力飞扬的「暖蜂蜜金侧高马尾」（彻底打破绿配绿泥糊！）
    p.setPart(SPRITE_PART.BACK_HAIR);
    const tailX = Math.max(4, bx - 18 + Math.round(sway * 1.1));
    p.bezierRibbon([bx - 7, headY - 2], [bx - 15 + sway * 0.5, headY + 3], [tailX, headY + 15 + sway * 0.7], 5.4, 1.6, '#b06d14');
    p.bezierRibbon([bx - 7, headY - 1], [bx - 14 + sway * 0.4, headY + 3], [tailX + 1, headY + 13 + sway * 0.6], 3.2, 1.0, '#f5c247');
    p.bezierRibbon([bx - 8, headY - 1], [bx - 13 + sway * 0.4, headY + 2], [tailX + 2, headY + 10 + sway * 0.5], 1.4, 0.6, '#fff4b8');
    p.setPart(SPRITE_PART.HEADWEAR);
    p.rect(bx - 9, headY - 3, 3, 4, '#24a86e');
    p.px(bx - 8, headY - 2, '#ffe878');

    // [2] 轻捷 3/4 跨步双腿：象牙白过膝袜 + 栗棕镶金森林游侠长靴
    drawStaggeredLegs64(p, bx, 53, 66, pose, {
      skinColor: '#ffe3d2',
      sockShadow: '#d1d9e8',
      sockLight: '#ffffff',
      shoeDark: '#472112',
      shoeMain: '#9c4e24',
      shoeHighlight: '#ffe078',
    });

    // [3] 深森翠×鎏金森林游侠百褶裙 + 纯白荷叶衬裙 + 栗棕皮质金扣腰带！
    drawCleanAnimeSkirt64(p, {
      waistX: bx + 0.5,
      waistY: 42 + by,
      waistW: 11.0,
      hemY: 54 + by,
      hemW: 28,
      tiltRight: 1.0,
      archDepth: 2.3,
      waveLobes: 3.5,
      waveAmp: 1.7,
      swayX: -pose.leanX * 0.45 + sway * 0.8,
      colors: {
        deep: '#0b3826',
        shadow: '#156142',
        main: '#249964',
        light: '#47cc8a',
        highlight: '#8cf5b8',
      },
      trimBand: {
        offsetFromHem: 1.9,
        thickness: 1.4,
        color: '#ffe078',
        shadowColor: '#ad7a1f',
      },
      petticoat: {
        peekDepth: 2.0,
        shade: '#d4deed',
        main: '#ffffff',
        highlight: '#ffffff',
      },
    });
    p.setPart(SPRITE_PART.APRON_WAIST);
    p.hline(bx - 6, 41 + by, 13, '#542812');
    p.hline(bx - 6, 42 + by, 13, '#8f4720');
    p.rect(bx - 1, 41 + by, 3, 3, '#ffe878');

    // [4] 纯白游侠内衫 + 栗棕皮质斜挎弓带 + 翠绿金边短披肩领！
    p.setPart(SPRITE_PART.TORSO);
    p.poly([[bx - 5, 34 + by], [bx + 6, 34 + by], [bx + 6, 42 + by], [bx - 5, 42 + by]], '#d6dfed');
    p.poly([[bx - 4, 34 + by], [bx + 5, 34 + by], [bx + 4, 41 + by], [bx - 4, 41 + by]], '#ffffff');
    // 醒目棕色皮质斜挎带（衔接背后箭筒！）
    p.line(bx - 5, 35 + by, bx + 4, 41 + by, '#6e3214', 2);
    p.px(bx - 1, 38 + by, '#ffe878');
    // 翠绿短披肩领 + 金扣
    p.poly([[bx - 7, 34 + by], [bx + 7, 34 + by], [bx + 5, 37 + by], [bx - 6, 37 + by]], '#1b7a52');
    p.hline(bx - 6, 36 + by, 12, '#ffe078');

    // [5] 左后臂（蓄力轻拉弓弦，严禁遮挡面部！）
    p.setPart(SPRITE_PART.BACK_ARM);
    drawPuffSleeve64(p, bx - 6.4, 36 + by, '#155c3e', '#2ea873', '#ffe078', 'left');
    const bowX = bx + (isAtk ? [16, 20, 17, 15][f] : isMove ? 13 - pose.stride * 2 : 15);
    const bowY = by + (isAtk ? [37, 36, 37, 39][f] : isMove ? 42 : 38);
    const drawHandX = bx + (isAtk ? [1, -9, -13, -9][f] : -10);
    const drawHandY = isAtk ? bowY + (f === 2 ? -3 : 0) : 42 + by;
    drawSoftChibiArm64(p, bx - 7, 37 + by, drawHandX, drawHandY, '#ffe8d8', '#dfb4a0');
    drawWrappedHand64(p, drawHandX, drawHandY, '#6e3214', '#b8622e', '#ffe078', SPRITE_PART.BACK_ARM);

    // [6] 飒爽元气少女颜 + 碧翠锐目 + 蜂蜜暖金刘海 + 斜戴「深翠鎏金风羽猎帽」！
    drawKawaiiHead64(p, bx, headY, pose, {
      skinLight: '#fff8f2',
      skinMain: '#ffe6d8',
      skinShade: '#dfb4a0',
      lashColor: '#3b1e10',
      irisDark: '#0e6b46',
      irisMid: '#2ad48e',
      irisGlow: '#b8ffdf',
      blushColor: '#ff969e',
    });
    drawCleanAnimeHair64(p, bx, headY, {
      deep: '#995c10',
      dark: '#d48d24',
      mid: '#fad052',
      light: '#ffeb94',
      spec: '#fffde0',
      leftLockLen: 9,
      rightLockLen: 8,
      fluff: 1,
      bobFlare: true,
      sway,
    });
    // 标志性斜戴「深森翠金边游侠猎帽 + 冲天雪白翠尖双风羽」！
    p.setPart(SPRITE_PART.HEADWEAR);
    const hatY = headY - 8;
    p.ellipse(bx, hatY, 12.6, 2.8, '#0b3826');
    p.ellipse(bx + 0.5, hatY - 0.5, 11.4, 2.0, '#1e7a52');
    p.hline(bx - 8, hatY - 1, 16, '#ffe078');
    p.poly(
      [
        [bx - 8, hatY - 1],
        [bx + 8, hatY - 1],
        [bx + 5, hatY - 6],
        [bx - 2, Math.max(4, hatY - 9)],
        [bx - 9, hatY - 5],
      ],
      '#14593c',
    );
    p.poly(
      [
        [bx - 6, hatY - 1],
        [bx + 6, hatY - 1],
        [bx + 4, hatY - 5],
        [bx - 1, Math.max(5, hatY - 8)],
        [bx - 7, hatY - 4],
      ],
      '#2eb078',
    );
    p.line(bx - 6, hatY - 4, bx - 1, Math.max(5, hatY - 8), '#8cf5c4', 1);
    p.rect(bx + 2, hatY - 4, 3, 3, '#ffe478');
    // 冲天飘逸雪白翠尖风神羽
    p.bezierRibbon([bx + 4, hatY - 3], [bx + 10, hatY - 9], [bx + 15, Math.max(4, hatY - 11)], 2.8, 0.8, '#cde6e0');
    p.bezierRibbon([bx + 4, hatY - 4], [bx + 10, hatY - 9], [bx + 15, Math.max(4, hatY - 11)], 1.4, 0.6, '#ffffff', true);
    p.px(bx + 15, Math.max(4, hatY - 11), '#6ef5a8', true);

    // [7] 右前臂稳举优雅「古木鎏金反曲风神长弓」+ 并列双支「流风翠金破空箭」（双重连射！）
    p.setPart(SPRITE_PART.FRONT_ARM);
    drawPuffSleeve64(p, bx + 6.4, 36 + by, '#155c3e', '#2ea873', '#ffe078', 'right');
    drawSoftChibiArm64(p, bx + 7, 37 + by, bowX - 1, bowY, '#ffe8d8', '#dfb4a0');

    // 优雅弯曲古木包金反曲长弓（上下弓梢外弯，严格收于 x<=58！）
    p.setPart(SPRITE_PART.WEAPON);
    const bowTopY = Math.max(17, bowY - 17);
    const bowBotY = Math.min(58, bowY + 17);
    const tipBackX = bowX - 6;
    p.bezierRibbon([tipBackX, bowTopY], [bowX + 6, bowY - 8], [bowX + 1, bowY], 2.2, 2.8, '#592910');
    p.bezierRibbon([tipBackX, bowTopY], [bowX + 5, bowY - 8], [bowX + 1, bowY], 1.0, 1.3, '#d98c3b');
    p.bezierRibbon([bowX + 1, bowY], [bowX + 6, bowY + 8], [tipBackX, bowBotY], 2.8, 2.2, '#592910');
    p.bezierRibbon([bowX + 1, bowY], [bowX + 5, bowY + 8], [tipBackX, bowBotY], 1.3, 1.0, '#d98c3b');
    // 弓梢鎏金饰与弓腹翡翠风石
    p.ellipse(tipBackX, bowTopY, 1.6, 1.6, '#ffe478');
    p.ellipse(tipBackX, bowBotY, 1.6, 1.6, '#ffe478');
    p.px(bowX + 2, bowY, '#6ef5a8', true);
    // 弹性亮银弓弦（蓄力后拉成锐利 V 形！）
    const strPullX = isAtk && f === 0 ? drawHandX : tipBackX;
    p.line(tipBackX, bowTopY, strPullX, bowY, '#dce8f5', 1);
    p.line(strPullX, bowY, tipBackX, bowBotY, '#dce8f5', 1);
    drawWrappedHand64(p, bowX, bowY, '#6e3214', '#b8622e', '#ffe078');

    // [8] 标志性「并列双风矢」蓄力与双重连射爆发（严格 x<=60 零裁切！）
    if (isAtk && f === 0) {
      // 蓄力态：双支翠金风箭并列搭弦（高度 y = bowY - 2 / bowY + 2，完全不挡脸！）
      for (const dy of [-2, 2]) {
        p.line(strPullX, bowY + dy, bowX + 10, bowY + dy, '#e6b84c', 1);
        p.poly([[bowX + 9, bowY + dy - 1], [bowX + 13, bowY + dy], [bowX + 9, bowY + dy + 1]], '#8cffc7', true);
      }
      drawSparkStar64(p, Math.min(58, bowX + 13), bowY, 2, '#ffe878');
    } else if (isAtk && (f === 1 || f === 2)) {
      // 双重连射爆发：上下两支炽亮流风羽箭破空飞驰 + 翠青旋风尾流（严格 x<=60！）
      p.setPart(SPRITE_PART.GLOW_FX);
      const tip1 = Math.min(59, bowX + 17);
      const tip2 = Math.min(57, bowX + 14);
      p.line(bowX + 2, bowY - 3, tip1, bowY - 4, '#2be092', 2, true);
      p.line(bowX + 4, bowY - 3, tip1, bowY - 4, '#ffffff', 1, true);
      p.line(bowX + 1, bowY + 3, tip2, bowY + 4, '#ffe066', 2, true);
      p.line(bowX + 3, bowY + 3, tip2, bowY + 4, '#ffffff', 1, true);
      drawWindRibbon64(p, [bowX + 2, bowY - 8], [bowX + 9, bowY], [bowX + 2, bowY + 8], '#30d994', '#c7ffeb', '#ffffff', 2.0, 0.8, true);
      drawSparkStar64(p, tip1, bowY - 4, 2, '#ffffff');
      drawSparkStar64(p, tip2, bowY + 4, 2, '#ffe878');
    } else {
      // 待机态：弓弦斜搭一支晶亮风箭随身备战
      p.line(bowX - 5, bowY + 1, bowX + 9, bowY - 2, '#d9a441', 1);
      p.px(bowX + 9, bowY - 2, '#8cffc7', true);
      p.px(bowX - 5, bowY + 1, '#ffffff');
    }
  },
};
