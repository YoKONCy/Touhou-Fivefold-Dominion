/**
 * 1. 茨木华扇（翠岚灵境 · 自然英雄 · 1×1 · 东方茨歌仙 / 深秘录 正统官方立绘精雕还原！）
 * 严格遵循《东方茨歌仙》与《东方深秘录》正统人设：
 * - 温润樱桃粉齐肩中长发 + 标志性「纯白蕾丝边中式包子头布罩（双丸子头）+ 飘扬长缎带」；
 * - 沉静温柔「绯红/蔷薇红双眸」（告别错误绿眼！）；
 * - 「纯白泡泡袖衬衫 × 酒红/绯暗红荆棘纹中式开叉长罩衫（领口大朵醒目蔷薇胸花）× 罩衫两侧露出的深翠绿长裙 × 酒红系带鞋」；
 * - 左手腕佩戴标志性「沉重玄铁鬼王手铐与垂荡断裂锁链」（告别错误红酒葫芦！）；
 * - 整条右臂从肩至掌「层层厚实雪白绷带封缠」，蓄力/爆发时绷带微绽涌出「暗紫鬼气黑烟 + 龙符·金翡翠龙神咆哮波」！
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
import {
  drawHollowRing64,
  drawRadiantStar64,
  drawSparkStar64,
  drawWrappedHand64,
  HD_NATURE_BASE,
} from './helpers';

/** 华扇左腕专属「断裂玄铁鬼族锁链」绘制（与星熊勇仪四天王渊源呼应！） */
function drawKasenBrokenChain64(
  p: HdPixelPainter,
  pts: Array<[number, number]>,
  part: (typeof SPRITE_PART)[keyof typeof SPRITE_PART],
): void {
  p.setPart(part);
  for (let i = 0; i < pts.length; i++) {
    const [cx, cy] = pts[i];
    const vert = i % 2 === 0;
    p.ellipse(cx, cy, vert ? 1.8 : 2.3, vert ? 2.4 : 1.7, '#1b2030');
    p.ellipse(cx, cy, vert ? 1.1 : 1.5, vert ? 1.6 : 1.0, '#6c7c9e');
    p.px(cx - 1, cy - 1, '#dbe6ff');
    p.px(cx, cy, '#111521');
  }
}

export const HD_HERO_KASEN_SPEC: SpriteRigSpec = {
  ...HD_NATURE_BASE,
  backdropTop: '#160d14',
  backdropBottom: '#2b2429',
  backdropGlow: '#ff9ec2',
  avatarCrop: { x: 11, y: 3, size: 39 },
  portraitCrop: { x: 2, y: 2, w: 60, h: 66 },
  hdDraw: (p: HdPixelPainter, pose: RigPose) => {
    const isAtk = pose.state === 'attack';
    const isMove = pose.state === 'move';
    const isHit = pose.state === 'hit';
    const f = pose.frame;
    const phase = pose.phase * Math.PI * 2;

    const bx =
      isAtk && (f === 1 || f === 2)
        ? 26
        : isAtk && f === 0
          ? 27
          : isHit
            ? 27
            : Math.round(29 + pose.leanX * 0.9);
    const by = Math.max(-2, Math.round(pose.breathY * 1.0 - pose.stepLift * 0.8));
    const sway = Math.sin(phase) * 1.2 + pose.flutter * 1.5 + (isMove ? -2.0 : 0);
    const headY = 25 + by;

    // [1] 后景：双丸子头纯白包子罩下方飘扬的「纤细樱粉×雪白丝带尾」（清晰区分于右臂白绷带！）+ 温润樱桃粉齐肩中长后发
    p.setPart(SPRITE_PART.BACK_ACC);
    // 左包子头下飘扬樱粉丝带
    p.bezierRibbon(
      [bx - 12, headY - 4],
      [Math.max(5, bx - 17 + sway * 0.6), headY + 5],
      [Math.max(4, bx - 18 + sway), headY + 14],
      1.8,
      0.7,
      '#d95b87',
    );
    p.bezierRibbon(
      [bx - 12, headY - 4],
      [Math.max(6, bx - 16 + sway * 0.6), headY + 5],
      [Math.max(5, bx - 17 + sway), headY + 13],
      0.9,
      0.5,
      '#ffd6e6',
    );
    // 右包子头下轻拂肩后的樱粉丝带（收短至肩上，绝不与右臂白绷带交叉缠绕！）
    p.bezierRibbon(
      [bx + 12, headY - 4],
      [Math.min(56, bx + 15 - sway * 0.3), headY + 3],
      [Math.min(57, bx + 14 - sway * 0.4), headY + 9],
      1.7,
      0.6,
      '#d95b87',
    );
    p.bezierRibbon(
      [bx + 12, headY - 4],
      [Math.min(55, bx + 14 - sway * 0.3), headY + 3],
      [Math.min(56, bx + 13 - sway * 0.4), headY + 8],
      0.8,
      0.4,
      '#ffd6e6',
    );

    // 温润柔美的樱桃粉红齐肩中长后发（柔和微弧收于肩背，高度还原茨歌仙发型！）
    p.setPart(SPRITE_PART.BACK_HAIR);
    p.poly(
      [
        [bx - 11, headY - 1],
        [bx + 10, headY - 1],
        [bx + 12 - sway * 0.25, 38 + by],
        [bx + 9 - sway * 0.3, 43 + by],
        [bx - 9 + sway * 0.35, 43 + by],
        [bx - 12 + sway * 0.4, 38 + by],
      ],
      '#a83c63',
    );
    p.poly(
      [
        [bx - 9, headY],
        [bx + 8, headY],
        [bx + 10 - sway * 0.25, 36 + by],
        [bx - 10 + sway * 0.35, 37 + by],
      ],
      '#f58bb0',
    );

    // [2] 纯白长袜 + 酒红色单扣系带仙履（严格匹配罩衫酒红色！）
    drawStaggeredLegs64(p, bx, 56, 67, pose, {
      sockShadow: '#d4deed',
      sockLight: '#ffffff',
      shoeDark: '#47121b',
      shoeMain: '#8f2234',
      shoeHighlight: '#d9687a',
    });

    // [3] 深森翠绿色百褶长裙（从酒红中式荆棘前垂罩衫两侧与裙摆下方优雅露出！）
    drawCleanAnimeSkirt64(p, {
      waistX: bx + 0.5,
      waistY: 41 + by,
      waistW: 11.4,
      hemY: 60 + by,
      hemW: 32,
      tiltRight: 0.9,
      archDepth: 2.7,
      waveLobes: 4,
      waveAmp: 1.9,
      swayX: -pose.leanX * 0.4 + sway * 0.75,
      colors: {
        deep: '#0d3624',
        shadow: '#175c3e',
        main: '#24875a',
        light: '#45b57f',
        highlight: '#7ee0ae',
      },
      trimBand: {
        offsetFromHem: 2.0,
        thickness: 1.2,
        color: '#b8f0d0',
        shadowColor: '#165237',
      },
      petticoat: {
        peekDepth: 1.8,
        shade: '#d4deed',
        main: '#ffffff',
        highlight: '#ffffff',
      },
    });

    // [4] 正统招牌服饰：酒红/暗蔷薇绯红「中式荆棘纹无袖开叉前垂长罩衫」！！
    // 罩在纯白衬衫与森绿长裙外，前摆宽大修长直垂近膝下，表面绣有精致暗金/淡粉荆棘藤纹！
    p.setPart(SPRITE_PART.APRON_WAIST);
    const tabSw = Math.round(sway * 0.35);
    p.poly(
      [
        [bx - 5, 41 + by],
        [bx + 6, 41 + by],
        [bx + 9 + tabSw, 58 + by],
        [bx + 1 + tabSw, 61 + by],
        [bx - 7 + tabSw, 58 + by],
      ],
      '#4f111c',
    );
    p.poly(
      [
        [bx - 4, 41 + by],
        [bx + 5, 41 + by],
        [bx + 7 + tabSw, 57 + by],
        [bx + 1 + tabSw, 59 + by],
        [bx - 6 + tabSw, 57 + by],
      ],
      '#8f2236',
    );
    // 罩衫受光绯红面与优雅浅金细镶边
    p.poly(
      [
        [bx - 2, 42 + by],
        [bx + 4, 42 + by],
        [bx + 5 + tabSw, 56 + by],
        [bx - 2 + tabSw, 56 + by],
      ],
      '#b8334c',
    );
    p.line(bx - 5, 41 + by, bx - 7 + tabSw, 58 + by, '#f0c478', 1);
    p.line(bx + 6, 41 + by, bx + 9 + tabSw, 58 + by, '#ffe49e', 1);
    // 罩衫前片标志性「淡粉棘刺荆棘蔓纹」（茨歌仙「茨」之徽记！）
    p.bezierRibbon([bx - 2, 45 + by], [bx + 3 + tabSw * 0.5, 49 + by], [bx - 1 + tabSw, 55 + by], 1.1, 0.8, '#ff9eb8');
    p.px(bx + 2 + Math.round(tabSw * 0.5), 48 + by, '#ffe49e');
    p.px(bx - 2 + Math.round(tabSw * 0.8), 53 + by, '#ffe49e');

    // [5] 左手纯白短泡泡袖 + 招牌鬼王象征「漆黑玄铁手铐 + 垂荡断裂铁锁链」！！
    p.setPart(SPRITE_PART.BACK_ARM);
    drawPuffSleeve64(p, bx - 6.8, 35 + by, '#cfd8eb', '#ffffff', '#b8334c', 'left');
    const lHandX = Math.max(11, bx - 13);
    const lHandY = isAtk ? 38 + by : 42 + by;
    drawSoftChibiArm64(p, bx - 7, 36 + by, lHandX + 1, lHandY, '#fff2eb', '#e0b3a4');
    drawWrappedHand64(p, lHandX, lHandY, '#deb09e', '#ffe8de', '#ffffff', SPRITE_PART.BACK_ARM);
    // 标志性左手腕「沉重漆黑玄铁手铐」+ 向下轻甩的三环「断铁锁链」！
    p.setPart(SPRITE_PART.WEAPON);
    p.rect(lHandX - 1, lHandY - 2, 4, 4, '#1b2030');
    p.vline(lHandX + 1, lHandY - 2, 4, '#8c9ec4');
    p.px(lHandX + 1, lHandY - 1, '#ffffff');
    const cSw = Math.round(sway * 1.1);
    drawKasenBrokenChain64(
      p,
      [
        [lHandX, lHandY + 4],
        [Math.max(7, lHandX - 1 + Math.round(cSw * 0.5)), lHandY + 8],
        [Math.max(6, lHandX - 2 + cSw), lHandY + 12],
      ],
      SPRITE_PART.WEAPON,
    );

    // [6] 纯白短袖立领衬衫 + 酒红无袖上身罩衫 + 领口正中醒目「大朵蔷薇玫瑰胸花」！！
    p.setPart(SPRITE_PART.TORSO);
    // 纯白立领底衬
    p.poly([[bx - 6, 33 + by], [bx + 6, 33 + by], [bx + 6, 41 + by], [bx - 6, 41 + by]], '#d4deed');
    p.poly([[bx - 5, 33 + by], [bx + 5, 33 + by], [bx + 5, 36 + by], [bx - 5, 36 + by]], '#ffffff');
    // 酒红中式无袖罩衫胸片（左右肩带留出雪白衬衣肩领！）
    p.poly([[bx - 4.5, 35 + by], [bx + 4.5, 35 + by], [bx + 5, 42 + by], [bx - 5, 42 + by]], '#7a1a2c');
    p.poly([[bx - 3.5, 35 + by], [bx + 3.5, 35 + by], [bx + 4, 41 + by], [bx - 4, 41 + by]], '#a82b42');
    // 领口正中标志性「大朵盛开蔷薇玫瑰胸花饰 + 双片翠绿玫瑰萼叶」！
    p.setPart(SPRITE_PART.APRON_WAIST);
    p.hline(bx - 4, 37 + by, 2, '#30c97a');
    p.hline(bx + 3, 37 + by, 2, '#38d985');
    p.ellipse(bx, 36 + by, 3.0, 2.6, '#7a0e24');
    p.ellipse(bx, 36 + by, 2.2, 1.9, '#ff4778');
    p.px(bx, 35 + by, '#ffe6ee');
    p.px(bx + 1, 36 + by, '#ffe899');
    // 细雅金红收腰结
    p.hline(bx - 5, 41 + by, 11, '#5e1422');
    p.hline(bx - 4, 41 + by, 9, '#f0c478');

    // [7] 温柔端庄茨木华扇容颜 + 正统「绯红/蔷薇红宝石双眸」+ 柔美樱粉刘海 + 标志性「纯白中式双包子头套」！！
    drawKawaiiHead64(p, bx, headY, pose, {
      skinLight: '#fff8f5',
      skinMain: '#ffe6de',
      skinShade: '#deb3a6',
      lashColor: '#4a142c',
      irisDark: '#7a122e',
      irisMid: '#e63960',
      irisGlow: '#ffadc2',
      blushColor: '#ff96b2',
    });
    drawCleanAnimeHair64(p, bx, headY, {
      deep: '#9e3259',
      dark: '#d95b87',
      mid: '#fa91b6',
      light: '#ffc4da',
      spec: '#fff0f5',
      leftLockLen: 10,
      rightLockLen: 10,
      fluff: 1,
      bobFlare: false,
      sway,
    });
    // 茨木华扇最高辨识度灵魂「包子仙」：两侧高耸饱满的「纯白蕾丝边中式圆包子头罩 + 粉红绸带束口」！
    // （里面藏着她的鬼角——纯白立体包子头套正是东方粉丝一秒认出华扇的核心视觉锚点！）
    const drawWhiteBunCover = (cx: number, cy: number, side: -1 | 1) => {
      p.setPart(SPRITE_PART.HEADWEAR);
      // 底层包子头轮廓（略露出一点点发根粉发过渡！）
      p.ellipse(cx - side * 1, cy + 1, 4.4, 4.4, '#c74875');
      // 标志性纯白立体半圆绸布包子头罩（青灰底影 + 纯白主面 + 雪白顶光！）
      p.ellipse(cx, cy, 5.2, 5.0, '#aebcd4');
      p.ellipse(cx - side * 0.4, cy - 0.6, 4.3, 4.1, '#eef5ff');
      p.ellipse(cx - side * 0.8, cy - 1.5, 2.5, 2.1, '#ffffff');
      // 包子套褶皱细纹与罩口粉红×金色中式花边束带！
      p.line(cx - side * 2, cy - 3, cx + side * 2, cy + 3, '#d4e0f0', 1);
      p.line(cx - side * 4, cy + 2, cx + side * 2, cy + 4, '#e64d7a', 1);
      p.px(cx - side * 1, cy + 3, '#ffe499');
    };
    drawWhiteBunCover(bx - 10, Math.max(7, headY - 8), -1);
    drawWhiteBunCover(bx + 10, Math.max(7, headY - 8), 1);

    // [8] 灵魂特征：右肩雪白泡泡袖 + 整条右臂「层层厚实雪白绷带封缠」（茨木童子之臂！）
    p.setPart(SPRITE_PART.FRONT_ARM);
    drawPuffSleeve64(p, bx + 6.8, 35 + by, '#cfd8eb', '#ffffff', '#b8334c', 'right');
    let rHandX = bx + 14;
    let rHandY = 39 + by - Math.round(pose.armAction * 1.4);
    if (isAtk && f === 0) {
      // 蓄力帧：绷带右臂抬起前指，绷带间逸散出神秘黑紫鬼气与金色龙神罡环！
      rHandX = bx + 15;
      rHandY = 32 + by;
    } else if (isAtk && (f === 1 || f === 2)) {
      // 爆发帧：绷带右臂猛然前推释放「龙符·龙神之怒」与鬼王怪力冲击波！
      rHandX = bx + 18;
      rHandY = 35 + by;
    }
    // 粗实明显的层层白绷带缠绕右臂（深灰蓝阴影缠缝 + 雪白绷带布条，一眼辨识独臂绷带！）
    p.line(bx + 6, 36 + by, rHandX, rHandY, '#8b9bb5', 5);
    p.line(bx + 6, 35 + by, rHandX, rHandY - 1, '#ffffff', 3);
    // 清晰斜向交叉绷带压缝
    const mAx = Math.round((bx + 6 + rHandX) * 0.5);
    const mAy = Math.round((36 + by + rHandY) * 0.5);
    p.line(mAx - 2, mAy - 2, mAx - 1, mAy + 2, '#6d7f9c', 1);
    p.line(mAx + 1, mAy - 2, mAx + 2, mAy + 2, '#6d7f9c', 1);
    p.line(rHandX - 3, rHandY - 2, rHandX - 2, rHandY + 2, '#6d7f9c', 1);
    // 缠紧白绷带的右手掌 + 随风轻扬的一缕短绷带尾
    drawWrappedHand64(p, rHandX, rHandY, '#99abc4', '#eef5ff', '#ffffff');
    p.setPart(SPRITE_PART.WEAPON);
    p.bezierRibbon(
      [rHandX - 2, rHandY + 2],
      [rHandX - 4, rHandY + 6],
      [rHandX - 7 + Math.round(sway * 0.5), rHandY + 9],
      1.6,
      0.6,
      '#dce6f5',
    );
    p.bezierRibbon(
      [rHandX - 2, rHandY + 2],
      [rHandX - 4, rHandY + 5],
      [rHandX - 6 + Math.round(sway * 0.5), rHandY + 8],
      0.8,
      0.4,
      '#ffffff',
    );

    // [9] 攻击演出：蓄力逸散黑紫鬼气与金龙仙环 → 爆发「龙符·龙神之怒」双层翡翠金龙爪波（严格 x<=58 零裁切！）
    if (isAtk && f === 0) {
      const orbX = Math.min(52, rHandX + 4);
      const orbY = Math.max(12, rHandY - 4);
      // 绷带缝隙溢出一缕暗紫黑鬼气（暗示中空鬼臂真身！）+ 外层金色仙术法环
      p.setPart(SPRITE_PART.GLOW_FX);
      p.ellipse(orbX, orbY, 3.2, 3.2, '#4f1b6e', true);
      drawHollowRing64(p, orbX, orbY, 6.2, 6.2, 0.76, '#d9981e', '#ffe878', '#ffffff');
      drawRadiantStar64(p, orbX, orbY, 3, '#6ef5c8', '#ffffff');
    } else if (isAtk && (f === 1 || f === 2)) {
      const arcCx = Math.min(46, rHandX - 1);
      // 暗紫鬼气内影 + 璀璨仙山金龙翡翠双层冲击波（完美融合仙人与鬼王双重底色！）
      drawSlashArc64(p, arcCx - 1, rHandY, 9, 11, -1.15, 1.05, '#591c7a', '#ff6e9c', '#ffe899');
      drawSlashArc64(p, arcCx + 2, rHandY, 10, 13, -1.05, 1.0, '#14b88a', '#7cf5cb', '#ffffff');
      drawSlashArc64(p, arcCx + 4, rHandY, 9, 11, -0.95, 0.9, '#e6a824', '#ffe878', '#ffffff');
      drawSparkStar64(p, Math.min(56, arcCx + 10), rHandY - 9, 2, '#ffe878');
      drawSparkStar64(p, Math.min(57, arcCx + 11), rHandY + 8, 2, '#7cf5cb');
    } else {
      // 待机态右臂绷带间偶有一点隐约仙山微光与飘逸灵气（清爽不抢人物本体！）
      drawSparkStar64(p, Math.min(56, rHandX + 4), rHandY - 5, 1, '#ffe899');
    }
  },
};
