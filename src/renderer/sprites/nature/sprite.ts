/**
 * 2. 小妖精（翠岚灵境 T1-A · 1×1 飞行 · 不受反击）
 * v2 林间花仙精雕重铸：
 * - 巨大晶莹「翠碧×冰青×鎏金脉络四瓣凤蝶晶翼」，高帧频柔美振翅，彻底告别扁平绿纸片！
 * - 明媚暖蜂蜜金波浪长发 + 鲜红雪白森林双朵花冠 + 娇俏纯白花瓣蕾丝上衫 × 嫩绿金脉花萼蓬裙；
 * - 轻盈悬浮交叉白丝足尖 + 手持绽放璀璨金蕊的花枝精灵魔杖，攻击挥洒漫天流萤星芒弧！
 */

import {
  drawCleanAnimeHair64,
  drawCleanAnimeSkirt64,
  drawKawaiiHead64,
  drawPuffSleeve64,
  drawSlashArc64,
  drawSoftChibiArm64,
  SPRITE_PART,
  type HdPixelPainter,
} from '../../hdPixelEngine';
import type { RigPose, SpriteRigSpec } from '../../voxelSprites';
import {
  drawBlossom64,
  drawButterflyWing64,
  drawRadiantStar64,
  drawSparkStar64,
  drawWrappedHand64,
  HD_NATURE_BASE,
} from './helpers';

export const HD_NATURE_SPRITE_SPEC: SpriteRigSpec = {
  ...HD_NATURE_BASE,
  backdropTop: '#0a1f18',
  backdropBottom: '#1c4734',
  backdropGlow: '#7ef5b8',
  avatarCrop: { x: 13, y: 4, size: 36 },
  portraitCrop: { x: 2, y: 2, w: 60, h: 66 },
  hdDraw: (p: HdPixelPainter, pose: RigPose) => {
    const isAtk = pose.state === 'attack';
    const isMove = pose.state === 'move';
    const isHit = pose.state === 'hit';
    const f = pose.frame;
    const phase = pose.phase * Math.PI * 2;

    // 轻盈凌空悬浮韵律（始终高于地面，展现真正精灵飞行体态！）
    const hoverY = Math.round(Math.sin(phase) * 2.2) + (isMove ? -2 : 0) + (isHit ? 2 : 0);
    const flap = isMove
      ? [-6, 5, 2, -4][f % 4]
      : isAtk
        ? [-5, 6, 4, -2][f % 4]
        : Math.round(Math.sin(phase * 2) * 4.2);

    const bx = isAtk && (f === 1 || f === 2) ? 28 : isHit ? 27 : Math.round(30 + pose.leanX * 0.8);
    const by = hoverY - 3;
    const sway = Math.sin(phase) * 1.4 + pose.flutter * 1.5;
    const headY = 25 + by;

    // [1] 后景：超级华丽透亮的「翠绿→冰青→鎏金四瓣大凤蝶晶翼」（双侧大幅舒展，零粘连！）
    drawButterflyWing64(p, bx - 4, 36 + by, -1, 21, 18, flap, {
      edgeDark: '#0d5e48',
      wingMid: '#30c994',
      wingLight: '#a6ffea',
      veinGold: '#ffe878',
      sparkColor: '#ffffff',
    });
    drawButterflyWing64(p, bx + 5, 36 + by, 1, 19, 17, Math.round(flap * 0.9), {
      edgeDark: '#0d5e48',
      wingMid: '#38d49c',
      wingLight: '#b8fff0',
      veinGold: '#ffe878',
      sparkColor: '#ffffff',
    });

    // [2] 蓬松飞扬的「蜜桃暖金波浪后发」（与翠绿裙翼形成极清爽高对比！）
    p.setPart(SPRITE_PART.BACK_HAIR);
    p.poly(
      [
        [bx - 10, headY - 1],
        [bx + 9, headY - 1],
        [bx + 12 - sway * 0.3, 39 + by],
        [bx + 9 - sway * 0.4, 44 + by],
        [bx - 9 + sway * 0.5, 44 + by],
        [bx - 12 + sway * 0.5, 39 + by],
      ],
      '#9e5e10',
    );
    p.poly(
      [
        [bx - 8, headY],
        [bx + 7, headY],
        [bx + 10 - sway * 0.3, 37 + by],
        [bx - 10 + sway * 0.4, 38 + by],
      ],
      '#f7c548',
    );
    p.bezierRibbon([bx - 9, headY + 4], [bx - 11 + sway * 0.4, 37 + by], [bx - 10 + sway * 0.6, 42 + by], 1.8, 0.7, '#fff2a6');

    // [3] 轻盈凌空屈膝的修长雪白精灵双腿与花瓣绑带小舞鞋
    p.setPart(SPRITE_PART.LEGS);
    const lFootX = bx - 5 + Math.round(sway * 0.3);
    const lFootY = 60 + by;
    const rFootX = bx + 5 + Math.round(sway * 0.4);
    const rFootY = 62 + by;
    // 左悬浮微屈腿
    p.line(bx - 3, 52 + by, lFootX - 1, 56 + by, '#ffe4d4', 3);
    p.line(lFootX - 1, 56 + by, lFootX, lFootY, '#ffffff', 2);
    p.ellipse(lFootX, lFootY + 1, 2.2, 1.5, '#1b8a5c');
    p.px(lFootX + 1, lFootY, '#ffe878');
    // 右悬浮伸展足尖
    p.line(bx + 3, 52 + by, rFootX, 57 + by, '#ffe4d4', 3);
    p.line(rFootX, 57 + by, rFootX + 1, rFootY, '#ffffff', 2);
    p.ellipse(rFootX + 1, rFootY + 1, 2.2, 1.5, '#1b8a5c');
    p.px(rFootX + 2, rFootY, '#ffe878');

    // [4] 盛开倒悬花萼般「翠绿×嫩黄渐变花瓣层叠蓬裙 + 纯白花瓣衬裙 + 绯红花结腰带！」
    drawCleanAnimeSkirt64(p, {
      waistX: bx + 0.5,
      waistY: 41 + by,
      waistW: 10.6,
      hemY: 54 + by,
      hemW: 29,
      tiltRight: 0.9,
      archDepth: 2.5,
      waveLobes: 4,
      waveAmp: 2.3,
      swayX: -pose.leanX * 0.4 + sway * 0.9,
      colors: {
        deep: '#0e4d34',
        shadow: '#1b8558',
        main: '#3ad48a',
        light: '#7ef2a8',
        highlight: '#d6ff99',
      },
      trimBand: {
        offsetFromHem: 2.0,
        thickness: 1.3,
        color: '#ffe878',
        shadowColor: '#c99324',
      },
      petticoat: {
        peekDepth: 2.1,
        shade: '#d6e3f0',
        main: '#ffffff',
        highlight: '#ffffff',
      },
    });
    // 鲜明粉红花瓣腰带 + 金芯小花结（明快娇俏！）
    p.setPart(SPRITE_PART.APRON_WAIST);
    p.hline(bx - 5, 41 + by, 11, '#b82548');
    p.hline(bx - 5, 40 + by, 11, '#ff668c');
    p.rect(bx - 1, 40 + by, 3, 2, '#ffe878');

    // [5] 纯白花瓣褶领上衫 + 左臂轻扬平衡
    p.setPart(SPRITE_PART.BACK_ARM);
    drawPuffSleeve64(p, bx - 6.2, 35 + by, '#c9d9e8', '#ffffff', '#3ad48a', 'left');
    const lHandX = Math.max(10, bx - 13);
    const lHandY = isAtk ? 34 + by : 39 + by + Math.round(Math.sin(phase) * 1.2);
    drawSoftChibiArm64(p, bx - 7, 36 + by, lHandX, lHandY, '#fff4eb', '#e0b3a0');
    drawWrappedHand64(p, lHandX, lHandY, '#deb09b', '#ffe6d8', '#ffffff', SPRITE_PART.BACK_ARM);

    p.setPart(SPRITE_PART.TORSO);
    p.poly([[bx - 5, 34 + by], [bx + 5, 34 + by], [bx + 5, 40 + by], [bx - 5, 40 + by]], '#d2deed');
    p.poly([[bx - 4, 34 + by], [bx + 4, 34 + by], [bx + 4, 39 + by], [bx - 4, 39 + by]], '#ffffff');
    // 领口双片小翠叶领饰
    p.poly([[bx - 4, 34 + by], [bx, 37 + by], [bx - 2, 38 + by]], '#3ad48a');
    p.poly([[bx + 4, 34 + by], [bx, 37 + by], [bx + 2, 38 + by]], '#66eba6');
    p.px(bx, 37 + by, '#ffe878', true);

    // [6] 灵动甜美花仙少女颜 + 碧翠星辰大眼 + 暖蜜金刘海 + 双朵绯白森林花环头冠！
    drawKawaiiHead64(p, bx, headY, pose, {
      skinLight: '#fff8f2',
      skinMain: '#ffe6d8',
      skinShade: '#dfb4a0',
      lashColor: '#4a2614',
      irisDark: '#127a52',
      irisMid: '#30e096',
      irisGlow: '#c9ffeb',
      blushColor: '#ff96a8',
    });
    drawCleanAnimeHair64(p, bx, headY, {
      deep: '#995c10',
      dark: '#d98f26',
      mid: '#fad052',
      light: '#ffeb94',
      spec: '#fffde0',
      leftLockLen: 9,
      rightLockLen: 8,
      fluff: 1,
      bobFlare: true,
      sway,
    });
    // 清新森林藤蔓花环（绿叶衬底 + 绯红与雪白双朵鲜花，绝不与金发糊成一块！）
    p.setPart(SPRITE_PART.HEADWEAR);
    p.bezierRibbon([bx - 8, headY - 7], [bx, headY - 10], [bx + 8, headY - 7], 2.0, 2.0, '#1e8c58');
    drawBlossom64(p, bx - 5, headY - 8, '#c91e42', '#ff6e8c', '#ffe878');
    drawBlossom64(p, bx + 1, headY - 9, '#b8cce0', '#ffffff', '#ffe066');
    drawBlossom64(p, bx + 6, headY - 7, '#c91e42', '#ff6e8c', '#ffe878');

    // [7] 右前臂轻挥「绽放璀璨金蕊的嫩绿花枝精灵魔杖」+ 漫天流萤光尘！
    p.setPart(SPRITE_PART.FRONT_ARM);
    drawPuffSleeve64(p, bx + 6.2, 35 + by, '#c9d9e8', '#ffffff', '#3ad48a', 'right');
    const rHandX = isAtk && (f === 1 || f === 2) ? bx + 15 : bx + 12;
    const rHandY = isAtk && f === 0 ? 31 + by : isAtk && (f === 1 || f === 2) ? 35 + by : 37 + by;
    drawSoftChibiArm64(p, bx + 7, 36 + by, rHandX, rHandY, '#fff4eb', '#e0b3a0');

    // 精灵花枝魔杖（优雅细枝 + 嫩叶 + 顶部发光金蕊花灯！）
    p.setPart(SPRITE_PART.WEAPON);
    const wandTipX = Math.min(57, isAtk && (f === 1 || f === 2) ? rHandX + 12 : rHandX + 8);
    const wandTipY = isAtk && f === 0 ? Math.max(12, rHandY - 12) : isAtk && (f === 1 || f === 2) ? rHandY - 5 : rHandY - 10;
    p.line(rHandX - 2, rHandY + 4, wandTipX, wandTipY, '#1b7a4c', 2);
    p.line(rHandX - 1, rHandY + 3, wandTipX, wandTipY, '#6ef09e', 1);
    drawWrappedHand64(p, rHandX, rHandY, '#deb09b', '#ffe6d8', '#ffffff');

    // 魔杖顶端璀璨金星花蕊 + 飞舞流萤
    drawRadiantStar64(p, wandTipX, wandTipY, isAtk ? 4 : 3, '#ffe466', '#ffffff');
    drawSparkStar64(p, Math.max(5, bx - 17), 24 + by, 1, '#a6ffea');
    drawSparkStar64(p, Math.min(58, bx + 18), 50 + by, 1, '#ffe878');

    if (isAtk && (f === 1 || f === 2)) {
      drawSlashArc64(p, rHandX + 4, rHandY - 2, 10, 12, -1.1, 1.0, '#2dd494', '#b8ffda', '#ffffff');
      drawSparkStar64(p, Math.min(59, wandTipX + 4), wandTipY - 4, 2, '#ffffff');
      drawSparkStar64(p, Math.min(58, wandTipX + 2), wandTipY + 7, 2, '#7ef5b8');
    }
  },
};
