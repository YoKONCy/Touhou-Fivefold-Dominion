/**
 * 召唤野生 2. 溪谷河童（自然 2 阶 · 1×1 · 施放神乐欢欣鼓舞全军士气）
 * v5 彻底告别“绿皮表情包青蛙桶”！重铸为《东方风神录》美学水准「玄武之泽·清流河童少女」：
 * - 灵动娇俏东方少女颜 + 璀璨清泉蔚蓝大眼 + 俏皮碧蓝双辫短发；
 * - 标志性河童「荷叶边清透水晶水皿圆帽」（戴在头顶反射晶莹水波！）+ 背后「深墨绿鎏金玄甲小龟壳」；
 * - 清爽「纯白水手领上衣 × 蔚蓝波浪百褶短裙 × 朱红结绳腰带 × 绑腿小短靴」；
 * - 左手提饱满「朱绳青瓷大酒葫芦」（鼓舞全军士气！），右手执握「绽叶滴露翠竹清泉水杖」！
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
} from '../../../hdPixelEngine';
import type { RigPose, SpriteRigSpec } from '../../../voxelSprites';
import {
  drawHollowRing64,
  drawSparkStar64,
  drawWindRibbon64,
  drawWrappedHand64,
  HD_NATURE_BASE,
} from '../helpers';

export const HD_NATURE_SATYR_SPEC: SpriteRigSpec = {
  ...HD_NATURE_BASE,
  backdropTop: '#081b21',
  backdropBottom: '#143b42',
  backdropGlow: '#78f0d8',
  avatarCrop: { x: 13, y: 4, size: 37 },
  portraitCrop: { x: 2, y: 2, w: 60, h: 66 },
  hdDraw: (p: HdPixelPainter, pose: RigPose) => {
    const isAtk = pose.state === 'attack';
    const isMove = pose.state === 'move';
    const isHit = pose.state === 'hit';
    const f = pose.frame;
    const phase = pose.phase * Math.PI * 2;

    const bx = isAtk && (f === 1 || f === 2) ? 27 : isHit ? 27 : Math.round(29 + pose.leanX * 0.85);
    const by = Math.max(-2, Math.round(pose.breathY * 1.0 - pose.stepLift * 0.8));
    const sway = Math.sin(phase) * 1.2 + pose.flutter * 1.5 + (isMove ? -1.8 : 0);
    const headY = 26 + by;

    // [1] 后景：标志性「深墨绿×鎏金六角玄甲河童小龟壳背包」+ 俏皮碧蓝双小辫！
    p.setPart(SPRITE_PART.BACK_ACC);
    p.ellipse(bx - 8, 43 + by, 7.6, 10.2, '#0d3826');
    p.ellipse(bx - 8, 43 + by, 6.0, 8.4, '#1e7552');
    p.bezierRibbon([bx - 12, 35 + by], [bx - 15, 43 + by], [bx - 11, 51 + by], 2.0, 1.6, '#ffe078');
    p.line(bx - 13, 40 + by, bx - 6, 41 + by, '#0b2b1d', 1);
    p.line(bx - 13, 46 + by, bx - 6, 45 + by, '#0b2b1d', 1);

    // 活力碧蓝双小辫后发（《东方》河童经典萌点！）
    p.setPart(SPRITE_PART.BACK_HAIR);
    p.poly([[bx - 10, headY - 1], [bx + 9, headY - 1], [bx + 11, 36 + by], [bx - 11, 36 + by]], '#134c6b');
    p.bezierRibbon([bx - 9, headY + 3], [bx - 14 + sway * 0.5, headY + 11], [bx - 12 + sway * 0.8, headY + 18], 3.2, 1.0, '#1e7ca3');
    p.bezierRibbon([bx - 9, headY + 3], [bx - 13 + sway * 0.5, headY + 10], [bx - 11 + sway * 0.7, headY + 16], 1.4, 0.5, '#8ce8ff');
    p.bezierRibbon([bx + 9, headY + 3], [bx + 13 - sway * 0.3, headY + 10], [bx + 11 - sway * 0.5, headY + 16], 2.8, 0.9, '#1e7ca3');
    p.bezierRibbon([bx + 9, headY + 3], [bx + 12 - sway * 0.3, headY + 9], [bx + 10 - sway * 0.4, headY + 14], 1.2, 0.5, '#8ce8ff');

    // [2] 活泼 3/4 跨步双腿：雪白短袜 + 栗棕金扣溪涧小短靴
    drawStaggeredLegs64(p, bx, 53, 66, pose, {
      skinColor: '#ffe6d8',
      sockShadow: '#d1dceb',
      sockLight: '#ffffff',
      shoeDark: '#472210',
      shoeMain: '#9c4e24',
      shoeHighlight: '#ffe078',
    });

    // [3] 蔚蓝波浪白边河童工装百褶短裙 + 纯白荷叶衬裙 + 朱红金结腰带！
    drawCleanAnimeSkirt64(p, {
      waistX: bx + 0.5,
      waistY: 42 + by,
      waistW: 11.0,
      hemY: 54 + by,
      hemW: 29,
      tiltRight: 0.9,
      archDepth: 2.3,
      waveLobes: 4,
      waveAmp: 1.8,
      swayX: -pose.leanX * 0.45 + sway * 0.8,
      colors: {
        deep: '#0d305c',
        shadow: '#175494',
        main: '#2482c9',
        light: '#4db8f0',
        highlight: '#9cf0ff',
      },
      trimBand: {
        offsetFromHem: 1.9,
        thickness: 1.4,
        color: '#ffffff',
        shadowColor: '#8cd8f5',
      },
      petticoat: {
        peekDepth: 2.0,
        shade: '#d4e2f2',
        main: '#ffffff',
        highlight: '#ffffff',
      },
    });
    // 正中活泼翠绿口袋围裙巾 + 朱红金扣腰带
    p.setPart(SPRITE_PART.APRON_WAIST);
    p.poly([[bx - 4, 42 + by], [bx + 4, 42 + by], [bx + 5 + Math.round(sway * 0.2), 51 + by], [bx - 4 + Math.round(sway * 0.2), 51 + by]], '#1e8c66');
    p.hline(bx - 3, 49 + by, 7, '#ffe078');
    p.hline(bx - 6, 41 + by, 13, '#8f1826');
    p.hline(bx - 6, 42 + by, 13, '#e63245');
    p.rect(bx - 1, 41 + by, 3, 3, '#ffe878');

    // [4] 纯白水手短袖上衣 + 翠青水手领 + 鲜红领结 + 左手豪迈提举「朱绳青瓷大酒葫芦」！
    p.setPart(SPRITE_PART.BACK_ARM);
    drawPuffSleeve64(p, bx - 6.4, 36 + by, '#cfdceb', '#ffffff', '#2482c9', 'left');
    const gourdX = Math.max(9, bx - 14);
    const gourdY = isAtk ? 36 + by : 39 + by + Math.round(Math.sin(phase) * 0.9);
    drawSoftChibiArm64(p, bx - 7, 37 + by, gourdX + 3, gourdY + 1, '#fff2eb', '#e0b3a4');
    // 饱满润泽「琥珀漆金朱绳河童酒葫芦」（施放神乐欢欣核心信物！）
    p.setPart(SPRITE_PART.WEAPON);
    p.ellipse(gourdX, gourdY + 4, 4.4, 4.8, '#8c3d10');
    p.ellipse(gourdX, gourdY + 3.5, 3.4, 3.8, '#e68c2e');
    p.ellipse(gourdX - 1, gourdY + 2.5, 1.6, 1.8, '#ffe478');
    p.ellipse(gourdX, gourdY - 2.5, 3.0, 3.0, '#e68c2e');
    p.hline(gourdX - 3, gourdY, 6, '#e6223d');
    p.px(gourdX - 1, gourdY - 3, '#fff5b8');
    p.rect(gourdX - 1, gourdY - 6, 3, 2, '#f0c46b');

    p.setPart(SPRITE_PART.TORSO);
    p.poly([[bx - 5.5, 34 + by], [bx + 5.5, 34 + by], [bx + 5.5, 41 + by], [bx - 5.5, 41 + by]], '#d2dff0');
    p.poly([[bx - 4.5, 34 + by], [bx + 4.5, 34 + by], [bx + 4.5, 40 + by], [bx - 4.5, 40 + by]], '#ffffff');
    // 碧翠水手领巾与金扣红结
    p.poly([[bx - 5, 34 + by], [bx + 5, 34 + by], [bx + 1, 38 + by], [bx - 1, 38 + by]], '#1e8c66');
    p.rect(bx - 1, 37 + by, 3, 2, '#e62945');
    p.px(bx, 37 + by, '#ffe878');

    // [5] 俏皮元气河童少女颜 + 澄澈碧蓝宝石大眼 + 碧蓝空气刘海 + 招牌「荷叶清泉水皿圆帽」！
    drawKawaiiHead64(p, bx, headY, pose, {
      skinLight: '#fff8f2',
      skinMain: '#ffe6d8',
      skinShade: '#dfb4a0',
      lashColor: '#123047',
      irisDark: '#0e4c85',
      irisMid: '#2aa6eb',
      irisGlow: '#b8f5ff',
      blushColor: '#ff96a8',
    });
    drawCleanAnimeHair64(p, bx, headY, {
      deep: '#114463',
      dark: '#1c739e',
      mid: '#42b8db',
      light: '#94ebff',
      spec: '#e6ffff',
      leftLockLen: 9,
      rightLockLen: 8,
      fluff: 1,
      bobFlare: true,
      sway,
    });
    // 标志性「荷叶金边河童清泉水皿圆帽」（一眼认出幻想乡河童！）
    p.setPart(SPRITE_PART.HEADWEAR);
    const capY = headY - 8;
    p.ellipse(bx, capY + 1, 11.4, 3.0, '#0f5c42');
    p.ellipse(bx, capY, 10.2, 2.2, '#2ec98a');
    p.ellipse(bx, capY - 2, 8.0, 3.4, '#1c7a5c');
    // 帽顶晶莹发光河童清泉水皿！
    p.ellipse(bx, capY - 4, 6.2, 2.2, '#47d4ff', true);
    p.hline(bx - 3, capY - 4, 6, '#e6ffff', true);
    p.px(bx + 2, capY - 3, '#ffffff', true);
    // 帽檐侧边一枚精致黄色小钥匙/齿轮徽章（致敬河童巧匠！）
    p.rect(bx - 7, capY - 2, 3, 2, '#ffe466');

    // [6] 右手挥舞「绽叶滴露翠竹清泉水杖」+ 浪花弧光（严格收于 x<=59 零裁切！）
    p.setPart(SPRITE_PART.FRONT_ARM);
    drawPuffSleeve64(p, bx + 6.4, 36 + by, '#cfdceb', '#ffffff', '#2482c9', 'right');
    const handX = isAtk && (f === 1 || f === 2) ? bx + 15 : bx + 12;
    const handY = isAtk && f === 0 ? 31 + by : isAtk && (f === 1 || f === 2) ? 37 + by : 38 + by;
    drawSoftChibiArm64(p, bx + 7, 37 + by, handX, handY, '#fff2eb', '#e0b3a4');

    p.setPart(SPRITE_PART.WEAPON);
    const staffTopX = Math.min(54, isAtk && (f === 1 || f === 2) ? handX + 10 : handX + 7);
    const staffTopY = Math.max(10, isAtk && (f === 1 || f === 2) ? handY - 12 : handY - 19);
    const staffBotX = handX - 5;
    const staffBotY = Math.min(64, handY + 15);
    p.line(staffBotX, staffBotY, staffTopX, staffTopY, '#145e3d', 3);
    p.line(staffBotX + 1, staffBotY - 1, staffTopX, staffTopY, '#66e094', 1);
    p.px(Math.round((staffBotX + staffTopX) * 0.5), Math.round((staffBotY + staffTopY) * 0.5), '#ffe478');
    // 杖顶绽开双片嫩竹叶 + 悬垂发光清泉灵珠
    p.poly([[staffTopX, staffTopY], [staffTopX - 5, staffTopY - 3], [staffTopX - 2, staffTopY + 1]], '#30c978');
    p.poly([[staffTopX, staffTopY], [Math.min(58, staffTopX + 5), staffTopY - 4], [Math.min(57, staffTopX + 3), staffTopY + 1]], '#7cf5b8');
    p.setPart(SPRITE_PART.GLOW_FX);
    p.ellipse(staffTopX + 1, staffTopY + 3, 2.2, 2.6, '#5cd6ff', true);
    p.px(staffTopX + 1, staffTopY + 2, '#ffffff', true);
    drawWrappedHand64(p, handX, handY, '#deb09b', '#ffe6d8', '#ffffff');

    // [7] 攻击态清澈水浪挥击与欢欣星光
    if (isAtk && f === 0) {
      drawHollowRing64(p, staffTopX, staffTopY + 2, 6.2, 6.2, 0.78, '#289ce8', '#9cf2ff', '#ffffff');
    } else if (isAtk && (f === 1 || f === 2)) {
      drawSlashArc64(p, bx + 14, 34 + by, 10, 13, -1.15, 0.95, '#1a9ec9', '#8cf0ff', '#ffffff');
      drawWindRibbon64(p, [handX, handY - 4], [Math.min(53, handX + 9), handY - 9], [Math.min(57, handX + 12), handY - 2], '#4ad6f5', '#e6ffff', '#ffffff', 1.8, 0.7, true);
      drawSparkStar64(p, Math.min(58, staffTopX + 3), Math.max(6, staffTopY - 2), 2, '#ffe878');
    } else {
      drawSparkStar64(p, gourdX - 2, gourdY - 7, 2, '#ffe878');
    }
  },
};
