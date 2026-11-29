/**
 * 召唤野生 4. 大天狗（自然 4 阶 · 2×2 飞行 · 先攻 + 天狗风缚定身）
 * v5 彻底粉碎“红面方块机器人”！重铸《东方》妖怪之山巅峰「黑羽山伏大天狗战姬/天狗神将」：
 * - 遮天蔽日三层叠羽「墨黑×绀蓝×银锋鸦天狗巨翼」（高耸弧展、5 根根根分明的锯齿黑曜长飞羽！）；
 * - 英姿飒爽 3/4 动漫东方大天狗神颜（如瀑狂舞的银白长发 + 炽红锐眸 + 侧额斜戴经典「赤红高鼻小天狗面具」+ 额顶赤金山伏兜巾！）；
 * - 极度飘逸挺拔「雪白金边宽大振袖狩衣 × 斜挂红白结袈裟与金梵球 × 猎猎飞扬深绯大口战袴 × 朱漆一本齿高木屐」；
 * - 右手高举华丽「九羽八角赤红金骨天狗羽团扇」，攻击挥扇卷出翡翠白金双重「天狗风缚」裂空飓风刃！
 */

import {
  drawCleanAnimeHair64,
  drawCleanAnimeSkirt64,
  drawKawaiiHead64,
  drawSlashArc64,
  drawSoftChibiArm64,
  drawStaggeredLegs64,
  SPRITE_PART,
  type HdPixelPainter,
} from '../../../hdPixelEngine';
import type { RigPose, SpriteRigSpec } from '../../../voxelSprites';
import {
  drawHollowRing64,
  drawSparkStar64,
  drawWindRibbon64,
  drawWrappedHand64,
  HD_NATURE_BASE,
} from '../helpers';

export const HD_NATURE_TENGU_SPEC: SpriteRigSpec = {
  ...HD_NATURE_BASE,
  backdropTop: '#0d101c',
  backdropBottom: '#2b1826',
  backdropGlow: '#ff6666',
  avatarCrop: { x: 13, y: 4, size: 37 },
  portraitCrop: { x: 1, y: 2, w: 62, h: 67 },
  hdDraw: (p: HdPixelPainter, pose: RigPose) => {
    const isAtk = pose.state === 'attack';
    const isMove = pose.state === 'move';
    const isHit = pose.state === 'hit';
    const f = pose.frame;
    const phase = pose.phase * Math.PI * 2;

    const hoverY = Math.round(Math.sin(phase) * 1.5) + (isMove ? -2 : 0) + (isHit ? 2 : 0);
    const flap = isMove
      ? [-4, 6, 3, -3][f % 4]
      : isAtk && f === 0
        ? -4
        : isAtk && (f === 1 || f === 2)
          ? 6
          : Math.round(Math.sin(phase) * 3.0);

    const bx = isAtk && (f === 1 || f === 2) ? 26 : isHit ? 27 : Math.round(29 + pose.leanX * 0.75);
    const by = hoverY - 1;
    const sway = Math.sin(phase) * 1.4 + pose.flutter * 1.6 + (isMove ? -1.8 : 0);
    const headY = 23 + by;

    // [1] 后景：遮天蔽日高耸弧拱「墨黑×绀蓝三层叠羽鸦天狗神翼」（锯齿玄羽锋利如刀！）
    p.setPart(SPRITE_PART.BACK_ACC);
    // 左主玄翼（大幅高耸舒展）
    const lwWristX = Math.max(8, bx - 16);
    const lwWristY = Math.max(6, 10 + by + Math.round(flap * 0.65));
    const lwT1X = Math.max(3, bx - 26);
    const lwT1Y = Math.max(9, 17 + by + flap);
    const lwT2X = Math.max(4, bx - 25);
    const lwT2Y = Math.min(44, 28 + by + Math.round(flap * 0.75));
    const lwT3X = Math.max(6, bx - 21);
    const lwT3Y = Math.min(50, 38 + by + Math.round(flap * 0.6));
    p.poly(
      [
        [bx - 4, 34 + by],
        [lwWristX, lwWristY],
        [lwT1X, lwT1Y],
        [lwT1X + 6, Math.round((lwT1Y + lwT2Y) * 0.5)],
        [lwT2X, lwT2Y],
        [lwT2X + 6, Math.round((lwT2Y + lwT3Y) * 0.5)],
        [lwT3X, lwT3Y],
        [bx - 6, 43 + by],
      ],
      '#0b0f1c',
    );
    p.poly(
      [
        [bx - 5, 34 + by],
        [lwWristX + 1, lwWristY + 2],
        [lwT1X + 3, lwT1Y + 1],
        [lwT2X + 3, lwT2Y - 1],
        [lwT3X + 3, lwT3Y - 2],
        [bx - 6, 40 + by],
      ],
      '#243254',
    );
    p.bezierRibbon([bx - 4, 33 + by], [bx - 10, Math.max(7, 17 + by + flap * 0.4)], [lwWristX, lwWristY], 3.0, 1.4, '#475c8f');
    p.line(lwWristX, lwWristY + 1, lwT1X, lwT1Y, '#94acd9', 1);
    p.line(lwWristX + 1, lwWristY + 5, lwT2X, lwT2Y, '#6e87bd', 1);
    p.line(lwWristX + 2, lwWristY + 9, lwT3X, lwT3Y, '#4d6394', 1);

    // 右高展玄翼
    const rwWristX = Math.min(52, bx + 15);
    const rwWristY = Math.max(6, 10 + by + Math.round(flap * 0.55));
    const rwT1X = Math.min(58, bx + 25);
    const rwT1Y = Math.max(9, 16 + by + Math.round(flap * 0.7));
    const rwT2X = Math.min(57, bx + 24);
    const rwT2Y = Math.min(43, 27 + by + Math.round(flap * 0.6));
    const rwT3X = Math.min(53, bx + 19);
    const rwT3Y = Math.min(49, 37 + by + Math.round(flap * 0.45));
    p.poly(
      [
        [bx + 4, 34 + by],
        [rwWristX, rwWristY],
        [rwT1X, rwT1Y],
        [rwT1X - 6, Math.round((rwT1Y + rwT2Y) * 0.5)],
        [rwT2X, rwT2Y],
        [rwT2X - 5, Math.round((rwT2Y + rwT3Y) * 0.5)],
        [rwT3X, rwT3Y],
        [bx + 6, 43 + by],
      ],
      '#0b0f1c',
    );
    p.poly(
      [
        [bx + 5, 34 + by],
        [rwWristX - 1, rwWristY + 2],
        [rwT1X - 3, rwT1Y + 1],
        [rwT2X - 3, rwT2Y - 1],
        [rwT3X - 2, rwT3Y - 2],
        [bx + 6, 40 + by],
      ],
      '#28385e',
    );
    p.line(rwWristX, rwWristY + 1, rwT1X, rwT1Y, '#94acd9', 1);
    p.line(rwWristX - 1, rwWristY + 5, rwT2X, rwT2Y, '#6e87bd', 1);

    // [2] 如银瀑飞扬的「雪白长直背发」（绝美高冷大天狗风姿！）
    p.setPart(SPRITE_PART.BACK_HAIR);
    p.poly(
      [
        [bx - 10, headY],
        [bx + 9, headY],
        [bx + 11 - sway * 0.3, 45 + by],
        [bx + 8 - sway * 0.4, 53 + by],
        [bx - 8 + sway * 0.5, 53 + by],
        [bx - 11 + sway * 0.5, 45 + by],
      ],
      '#8c9eb8',
    );
    p.poly(
      [
        [bx - 8, headY + 1],
        [bx + 7, headY + 1],
        [bx + 9 - sway * 0.3, 43 + by],
        [bx - 9 + sway * 0.4, 44 + by],
      ],
      '#eef5ff',
    );

    // [3] 飒爽白足袋 + 标志性天狗「朱漆金饰一本齿高木屐」！
    drawStaggeredLegs64(p, bx, 54, 65, pose, {
      sockShadow: '#cfdceb',
      sockLight: '#ffffff',
      shoeDark: '#690d18',
      shoeMain: '#de2238',
      shoeHighlight: '#ffe478',
    });
    // 标志性一本齿红木屐底齿细节
    p.setPart(SPRITE_PART.LEGS);
    p.rect(bx - 5, 65, 2, 2, '#9e1424');
    p.rect(bx + 4, 65, 2, 2, '#9e1424');

    // [4] 猎猎飞扬「深绯鎏金山伏大口战袴裙 + 纯白内衬」
    drawCleanAnimeSkirt64(p, {
      waistX: bx + 0.5,
      waistY: 41 + by,
      waistW: 11.2,
      hemY: 56 + by,
      hemW: 31,
      tiltRight: 0.9,
      archDepth: 2.5,
      waveLobes: 4,
      waveAmp: 1.9,
      swayX: -pose.leanX * 0.45 + sway * 0.85,
      colors: {
        deep: '#470a14',
        shadow: '#8c1424',
        main: '#d92238',
        light: '#ff4f5e',
        highlight: '#ff969e',
      },
      trimBand: {
        offsetFromHem: 2.0,
        thickness: 1.4,
        color: '#ffe478',
        shadowColor: '#ad7a1f',
      },
      petticoat: {
        peekDepth: 1.9,
        shade: '#d4deed',
        main: '#ffffff',
        highlight: '#ffffff',
      },
    });

    // [5] 雪白金边山伏宽大振袖狩衣 + 斜挂朱金结袈裟六枚金梵球！
    p.setPart(SPRITE_PART.BACK_ARM);
    p.poly([[bx - 5, 33 + by], [bx - 15, 36 + by], [bx - 16 + Math.round(sway * 0.3), 47 + by], [bx - 7, 45 + by]], '#c8d6eb');
    p.poly([[bx - 5, 34 + by], [bx - 14, 36 + by], [bx - 14 + Math.round(sway * 0.3), 45 + by], [bx - 7, 44 + by]], '#ffffff');
    p.line(bx - 15 + Math.round(sway * 0.3), 46 + by, bx - 8, 45 + by, '#d92238', 1);
    const lHandX = Math.max(10, bx - 13);
    const lHandY = 41 + by;
    drawSoftChibiArm64(p, bx - 7, 36 + by, lHandX + 1, lHandY, '#fff5f0', '#deb3a6');

    p.setPart(SPRITE_PART.TORSO);
    p.poly([[bx - 5.5, 33 + by], [bx + 5.5, 33 + by], [bx + 5.5, 41 + by], [bx - 5.5, 41 + by]], '#cfdceb');
    p.poly([[bx - 4.5, 34 + by], [bx + 4.5, 34 + by], [bx + 4.5, 40 + by], [bx - 4.5, 40 + by]], '#ffffff');
    // 标志性山伏斜挂红金结袈裟 + 雪白绒梵球
    p.line(bx - 5, 34 + by, bx + 5, 41 + by, '#9e1424', 3);
    p.line(bx - 5, 34 + by, bx + 5, 41 + by, '#ffe478', 1);
    p.ellipse(bx - 3, 35 + by, 1.5, 1.5, '#fff8cc');
    p.ellipse(bx + 2, 39 + by, 1.5, 1.5, '#fff8cc');
    p.setPart(SPRITE_PART.APRON_WAIST);
    p.rect(bx - 6, 40 + by, 12, 3, '#690d19');
    p.hline(bx - 6, 40 + by, 12, '#ffe478');
    p.rect(bx - 2, 40 + by, 5, 3, '#ffe885');

    // [6] 高冷英气大天狗东方神颜 + 炽金红锐眸 + 雪白银发 + 额顶赤金山伏兜巾 + 侧额「红高鼻小天狗面具」！！
    drawKawaiiHead64(p, bx, headY, pose, {
      skinLight: '#fff8f5',
      skinMain: '#ffe6de',
      skinShade: '#deb3a6',
      lashColor: '#24101c',
      irisDark: '#8f1224',
      irisMid: '#f23045',
      irisGlow: '#ffe078',
      blushColor: '#ff96a8',
    });
    drawCleanAnimeHair64(p, bx, headY, {
      deep: '#788ca8',
      dark: '#a8bcd6',
      mid: '#e6f0ff',
      light: '#ffffff',
      spec: '#ffffff',
      leftLockLen: 12,
      rightLockLen: 11,
      fluff: 1,
      bobFlare: true,
      sway,
    });
    // 标志性「赤红金边山伏小兜巾」+ 侧额斜戴精致「赤红长鼻天狗面具」（帅炸天的东方天狗灵魂！）
    p.setPart(SPRITE_PART.HEADWEAR);
    p.hline(bx - 7, headY - 8, 14, '#1b2236');
    p.hline(bx - 6, headY - 8, 12, '#ffe478');
    p.poly([[bx - 3, headY - 8], [bx + 3, headY - 8], [bx + 2, Math.max(4, headY - 13)], [bx - 2, Math.max(4, headY - 13)]], '#b81828');
    p.hline(bx - 2, Math.max(5, headY - 12), 5, '#ffe478');
    // 左额侧斜挂一枚精致小红鼻天狗神面
    const mx = bx - 8;
    const my = headY - 8;
    p.ellipse(mx, my, 3.6, 3.4, '#8f141e');
    p.ellipse(mx, my, 2.8, 2.6, '#e62e38');
    p.line(mx - 1, my, mx - 5, my + 1, '#ff6e66', 2);
    p.px(mx - 1, my - 1, '#ffe878', true);
    p.px(mx + 1, my - 1, '#ffe878', true);

    // [7] 右广袖挥舞「九羽八角赤红金骨天狗羽团扇」+ 天狗风缚疾风旋刃！（严格 x<=59 零裁切！）
    p.setPart(SPRITE_PART.FRONT_ARM);
    const fanHandX = isAtk && (f === 1 || f === 2) ? bx + 16 : bx + 13;
    const fanHandY = isAtk && f === 0 ? 31 + by : isAtk && (f === 1 || f === 2) ? 35 + by : 37 + by;
    p.poly([[bx + 5, 33 + by], [fanHandX - 1, fanHandY - 1], [fanHandX - 2, fanHandY + 7], [bx + 8, 44 + by]], '#c8d6eb');
    p.poly([[bx + 5, 34 + by], [fanHandX - 2, fanHandY], [fanHandX - 3, fanHandY + 5], [bx + 8, 43 + by]], '#ffffff');
    p.line(fanHandX - 2, fanHandY + 6, bx + 8, 44 + by, '#d92238', 1);

    p.setPart(SPRITE_PART.WEAPON);
    const fanCX = Math.min(51, isAtk && (f === 1 || f === 2) ? fanHandX + 7 : fanHandX + 5);
    const fanCY = isAtk && f === 0 ? Math.max(16, fanHandY - 11) : fanHandY - 6;
    p.line(fanHandX - 2, fanHandY + 5, fanCX, fanCY + 5, '#592912', 3);
    p.line(fanHandX - 1, fanHandY + 4, fanCX, fanCY + 5, '#d98c36', 1);
    p.poly(
      [
        [fanCX, fanCY - 8],
        [fanCX + 6, fanCY - 5],
        [fanCX + 7, fanCY + 1],
        [fanCX + 4, fanCY + 6],
        [fanCX - 4, fanCY + 6],
        [fanCX - 7, fanCY + 1],
        [fanCX - 6, fanCY - 5],
      ],
      '#730e1a',
    );
    p.poly(
      [
        [fanCX, fanCY - 7],
        [fanCX + 5, fanCY - 4],
        [fanCX + 6, fanCY + 1],
        [fanCX + 3, fanCY + 5],
        [fanCX - 3, fanCY + 5],
        [fanCX - 6, fanCY + 1],
        [fanCX - 5, fanCY - 4],
      ],
      '#e6293d',
    );
    p.line(fanCX, fanCY + 5, fanCX, fanCY - 6, '#ffe478', 1);
    p.line(fanCX, fanCY + 3, fanCX - 5, fanCY - 3, '#ffe478', 1);
    p.line(fanCX, fanCY + 3, fanCX + 5, fanCY - 3, '#ffe478', 1);
    p.line(fanCX, fanCY + 2, fanCX - 5, fanCY + 1, '#ff949e', 1);
    p.line(fanCX, fanCY + 2, fanCX + 5, fanCY + 1, '#ff949e', 1);
    drawWrappedHand64(p, fanHandX, fanHandY, '#deb3a6', '#ffe6de', '#ffffff');

    // [8] 脚底清冽斜扬风气旋与攻击「天狗风缚」裂空飓风双刃（严格收于 x<=59 零裁切！）
    drawWindRibbon64(
      p,
      [Math.max(5, bx - 15), 62],
      [bx, 66],
      [Math.min(55, bx + 15), 61],
      '#1cb88a',
      '#a8fff0',
      '#ffffff',
      1.6,
      0.7,
      true,
    );
    if (isAtk && f === 0) {
      drawHollowRing64(p, fanCX, fanCY, 8.4, 8.4, 0.82, '#1cb88a', '#7cf5d4', '#ffffff');
    } else if (isAtk && (f === 1 || f === 2)) {
      drawSlashArc64(p, Math.min(47, fanHandX + 5), fanHandY - 2, 10, 14, -1.2, 1.0, '#149e7c', '#7cf5d4', '#ffffff');
      drawSlashArc64(p, Math.min(50, fanHandX + 7), fanHandY - 1, 8, 12, -1.0, 0.9, '#e62e3d', '#ff8c78', '#fff5b8');
      drawSparkStar64(p, 57, Math.max(8, fanCY - 4), 2, '#7cf5d4');
      drawSparkStar64(p, 57, Math.min(60, fanHandY + 10), 2, '#ffe878');
    } else {
      drawSparkStar64(p, Math.min(57, fanCX + 5), Math.max(6, fanCY - 6), 2, '#7cf5d4');
    }
  },
};
