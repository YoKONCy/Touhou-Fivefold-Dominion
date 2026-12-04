/**
 * 秩序阵营 T4-A 兵种：净秽者（creature_purity_titan）HD 像素绘谱。
 */

import {
  SPRITE_PART,
  type HdPixelPainter,
} from '../../hdPixelEngine';
import type { RigPose, SpriteRigSpec } from '../../voxelSprites';
import { drawWrappedHand, HD_BASE } from './helpers';

// 银甲、金饰、夜蓝珐琅沿用原色阶，面甲的明暗分界偏向持戟侧。
const enamel = {
  a: '#4f6494', n: '#142152', b: '#24479e', v: '#2b4a9c', m: '#7a8eb8', s: '#b8cae8',
  i: '#dce7fc', w: '#ffffff', g: '#c28b29', y: '#ffd966', h: '#fff2ad',
  c: '#29b6ff', l: '#b8f4ff',
};

export const purityTitanRigSpec: SpriteRigSpec = {
  ...HD_BASE,
  backdropTop: '#081029',
  backdropBottom: '#192a5e',
  backdropGlow: '#78d8ff',
  avatarCrop: { x: 14, y: 2, size: 36 },
  portraitCrop: { x: 2, y: 1, w: 60, h: 69 },
  hdDraw: (p: HdPixelPainter, pose: RigPose) => {
    const isAtk = pose.state === 'attack';
    const f = pose.frame;
    const phase = pose.phase * Math.PI * 2;
    const bx = isAtk && (f === 1 || f === 2) ? 24 : Math.round(29 + pose.leanX * 0.7);
    const by = Math.round(pose.breathY * 0.9 - pose.stepLift * 0.8);
    const sway = pose.flutter * 1.4;
    const headY = 17 + by;

    // 星盘向披风侧偏置，戟尖与冠冕各留出一块天际线。
    p.setPart(SPRITE_PART.BACK_ACC);
    const haloX = bx - 5;
    const haloY = 21 + by;
    // 星盘上沿用背光银色衔接两侧金弧，低于冠尖的亮度。
    const radius = 18;
    for (let i = 0; i < 32; i++) {
      const a = i * Math.PI / 16;
      const b = (i + 1) * Math.PI / 16;
      const rim = i >= 21 && i <= 27 ? enamel.m : i >= 16 ? enamel.h : enamel.g;
      p.line(haloX + radius * Math.cos(a), haloY + radius * Math.sin(a),
        haloX + radius * Math.cos(b), haloY + radius * Math.sin(b),
        rim);
    }
    for (let i = 0; i < 8; i++) {
      if (i === 6) continue;
      const angle = i * Math.PI / 4 + Math.sin(phase) * 0.08;
      const dx = Math.cos(angle);
      const dy = Math.sin(angle);
      p.line(haloX + dx * 16, haloY + dy * 16, haloX + dx * 20, haloY + dy * 20, enamel.g);
      p.px(haloX + dx * 20, haloY + dy * 20, enamel.h);
    }

    const hem = bx - 21 + Math.round(sway);
    p.poly([[bx - 8, 25 + by], [bx + 6, 26 + by], [bx + 6, 48 + by], [bx + 10, 56 + by],
      [bx - 1, 53 + by], [bx - 11, 61 + by], [bx - 12, 56 + by], [hem, 59 + by],
      [hem + 3, 53 + by], [hem - 1, 54 + by], [bx - 14, 39 + by]], enamel.n);
    p.bezierRibbon([bx - 8, 28 + by], [bx - 13, 48 + by], [hem, 57 + by], 5, 1, enamel.b);
    p.bezierRibbon([bx - 5, 29 + by], [bx - 7, 49 + by], [bx - 11, 58 + by], 4, 1, '#203b85');
    p.line(hem + 1, 57 + by, hem + 6, 53 + by, enamel.g);

    // 银发从后枕向披风落下，面甲前缘露出完整的侧面。
    p.setPart(SPRITE_PART.BACK_HAIR);
    p.bezierRibbon([bx - 2, headY - 2], [bx - 7, headY + 10],
      [bx - 17 + sway, headY + 14], 3.8, 0.7, enamel.m);
    p.bezierRibbon([bx - 2, headY - 3], [bx - 6, headY + 8],
      [bx - 15 + sway, headY + 12], 2.2, 0.6, enamel.i);
    p.bezierRibbon([bx - 2, headY + 1], [bx - 7, headY + 12],
      [bx - 8 + sway, headY + 17], 2.3, 0.6, enamel.s);

    // [4] 修长威严 3/4 跨步深海蓝×白金神胫甲与高筒圣靴（彻底摆脱灯笼阔腿裤！）
    p.setPart(SPRITE_PART.LEGS);
    const stride = Math.round(pose.stride * 4.5);
    const rearLift = pose.state === 'move' && f === 1 ? 5 : 0;
    const foreLift = pose.state === 'move' && f === 3 ? 5 : 0;
    // 后撑左神腿
    p.poly(
      [
        [bx - 7, 43 + by],
        [bx - 2, 43 + by],
        [bx - 5 - stride, 62 - rearLift],
        [bx - 10 - stride, 62 - rearLift],
      ],
      '#213878',
    );
    p.poly(
      [
        [bx - 6 - stride / 2, 49 - rearLift / 2],
        [bx - 2 - stride / 2, 49 - rearLift / 2],
        [bx - 5 - stride, 61 - rearLift],
        [bx - 9 - stride, 61 - rearLift],
      ],
      '#c2d4f2',
    );
    p.rect(bx - 9 - stride / 2, 49 - rearLift / 2, 6, 3, '#e0af42');
    p.stamp(bx - 12 - stride, 60 - rearLift, [
      '.....mgiism', '....mhywiim', '...myiwisgm', '..miwisggsm',
      '.msiismmsm', 'miiiiissm', '.mssmmm',
    ], enamel);
    // 前跨右神腿
    p.poly(
      [
        [bx + 2, 43 + by],
        [bx + 7, 43 + by],
        [bx + 11 + stride, 63 - foreLift],
        [bx + 5 + stride, 63 - foreLift],
      ],
      '#2b4a9c',
    );
    p.poly(
      [
        [bx + 3 + stride / 2, 49 - foreLift / 2],
        [bx + 8 + stride / 2, 49 - foreLift / 2],
        [bx + 10 + stride, 62 - foreLift],
        [bx + 5 + stride, 62 - foreLift],
      ],
      '#edf5ff',
    );
    p.rect(bx + 3 + stride / 2, 49 - foreLift / 2, 6, 3, '#ffd966');
    p.stamp(bx + 4 + stride, 60 - foreLift, [
      '.gyiism', '.hwiisg', '.giwwisg', '.miswiism', 'msiwwwwiism',
      'miiisiiwwiis', '.msssmiisssm', '......mmmm',
    ], enamel);

    // [5] 修长霸气分体神将战裙甲 + 窄长中央金纹战旌 + V 字白金蓝胸铠！
    p.setPart(SPRITE_PART.SKIRT);
    // 两侧修长外斜雕金裙甲
    p.poly([[bx - 8, 40 + by], [bx - 3, 40 + by], [bx - 7, 54 + by], [bx - 13 + sway * 0.3, 52 + by]], '#d9e4f7');
    p.poly([[bx - 7, 41 + by], [bx - 4, 41 + by], [bx - 8, 52 + by], [bx - 11 + sway * 0.3, 51 + by]], '#ffffff');
    p.line(bx - 12 + sway * 0.3, 52 + by, bx - 7, 54 + by, '#ffe078', 1);
    p.poly([[bx + 3, 40 + by], [bx + 8, 40 + by], [bx + 13 - sway * 0.2, 52 + by], [bx + 7, 54 + by]], '#d9e4f7');
    p.poly([[bx + 4, 41 + by], [bx + 7, 41 + by], [bx + 11 - sway * 0.2, 51 + by], [bx + 8, 52 + by]], '#ffffff');
    p.line(bx + 7, 54 + by, bx + 12 - sway * 0.2, 52 + by, '#ffe078', 1);
    // 中央修长月蓝金边神将战旌（优雅垂于双膝间！）
    p.setPart(SPRITE_PART.APRON_WAIST);
    p.poly([[bx - 3, 40 + by], [bx + 3, 40 + by], [bx + 2, 56 + by], [bx, 59 + by], [bx - 2, 56 + by]], '#24479e');
    p.vline(bx, 42 + by, 14, '#ffe278');
    p.px(bx, 47 + by, '#8ce8ff', true);

    // 胸甲两侧包住夜蓝胸芯，金边随肋甲向侧腰收拢。
    p.setPart(SPRITE_PART.TORSO);
    p.stamp(bx - 11, 24 + by, [
      '....mmssnnnngssm', '..sswwihyggggyiism', '.iwwisgybbvvbyhwiism',
      'wwisgybbvvbbbbbgywws', 'wisgybbvvbblvbbbgyis', 'ismgibbbblwlbbvbyis',
      '.smiiybbvlwlbbbbgis', '..miwwgybbllbbgywis', '..msiwwyggbbgywiiim',
      '...msiiiihyyhwiism', '....mswwiigyiiism', '.....msiwwygiism',
      '......miigygiim', '......gggghyggg', '.......nbvvbbn',
    ], enamel);
    p.px(bx - 1, 30 + by, enamel.l, true);
    p.stamp(bx - 18, 24 + by, [
      '......gyhhyg', '...gyhhwwisygg', '.gyhwiisgiiwsg',
      'gywwiigyyiism', '.gyiisgyiism', '..gssgggism', '...gg..mss',
    ], enamel);
    p.stamp(bx + 7, 24 + by, [
      '...ghygg', '.ghhwwiiyg', 'ghwiisgyhhy', 'yiisgg..gyyg',
      'gssg.....gy', '.gm',
    ], enamel);

    // [6] 左臂前掌托浮滋滋跃动的「苍雷净秽星核」！
    p.setPart(SPRITE_PART.BACK_ARM);
    const orbX = isAtk && f === 0 ? bx - 12 : bx - 14;
    const orbY = isAtk ? 31 + by : 36 + by;
    p.line(bx - 10, 29 + by, orbX + 1, orbY + 4, '#cfdcf5', 3);
    p.ellipse(orbX + 1, orbY + 4, 2.2, 2.0, '#ffffff');
    p.setPart(SPRITE_PART.GLOW_FX);
    p.stamp(orbX - 4, orbY - 5, [
      '....l', '..bccl', '.vclwcb', '.blwwlcb', 'bclwlccb', '.bccclvb',
      '..vbccb', '...vbb', '....b',
    ], enamel);
    p.px(orbX, orbY - 2, enamel.w, true);
    p.line(orbX - 5, orbY, orbX - 3, orbY + 2, enamel.c, 1, true);
    p.line(orbX + 3, orbY - 4, orbX + 5, orbY - 2, enamel.l, 1, true);
    if (isAtk) p.px(orbX - 1, orbY - 6, enamel.l, true);

    // 冠心、鼻梁和下颌落在颈轴右侧一格，远侧眼隙略短。
    const maskX = bx - 6;
    const maskY = headY - 10;
    p.setPart(SPRITE_PART.NECK_HEAD);
    p.stamp(bx - 3, 21 + by, [
      '.maann', 'masaann', 'mssannn', '.mgannn', '..mgyyn',
    ], enamel);
    p.setPart(SPRITE_PART.HEADWEAR);
    p.stamp(maskX, maskY, [
      '........y',
      '.......gh',
      '..g....gy...g',
      '..yg.ssgbg.gy',
      '...yhisiiygy',
      '...msgyhyygs',
      '..msiwwgywism',
      '..miswiigiisg',
      '.msagywygiygm',
      '.msaannngnnns',
      '.msasbbngnbsam',
      'msmasiiwyismm',
      'ammasiwwgism',
      'a.samsiigism',
      '..ma.msiism',
      '......msism',
      '.......msm',
      '.......ma',
    ], enamel);
    if (pose.expr !== 'hurt') {
      p.px(maskX + 6, maskY + 10, enamel.c);
      p.px(maskX + 10, maskY + 10, enamel.v);
    }

    // [8] 右臂高擎宏伟「苍雷三叉天戟」+ 完整零裁切净秽裁决苍雷长枪光束！
    p.setPart(SPRITE_PART.FRONT_ARM);
    const handX = bx + (isAtk ? [8, 20, 16, 13][f] : 14);
    const handY = by + (isAtk ? [36, 31, 34, 37][f] : 37);
    p.line(bx + 10, 29 + by, handX, handY, '#dce7fc', 3);
    p.line(bx + 10, 28 + by, handX, handY - 1, '#ffffff', 1);

    p.setPart(SPRITE_PART.WEAPON);
    if (isAtk && (f === 1 || f === 2)) {
      const tipX = handX + 10;
      const tipY = handY - 2;
      p.line(bx - 2, handY + 2, tipX, tipY, '#d9a436', 2);
      p.line(bx - 1, handY + 1, tipX, tipY - 1, '#fff2ad', 1);
      p.poly([[tipX - 3, tipY - 5], [tipX + 3, tipY - 4], [tipX, tipY - 1]], '#ffe478', true);
      p.poly([[tipX - 3, tipY + 5], [tipX + 3, tipY + 4], [tipX, tipY + 1]], '#ffe478', true);
      p.poly([[tipX - 2, tipY - 2], [tipX + 6, tipY], [tipX - 2, tipY + 2]], '#99f0ff', true);
      drawWrappedHand(p, handX, handY, '#dce7fc', '#ffffff', '#7a8eb8');

      p.setPart(SPRITE_PART.GLOW_FX);
      const beamEnd = Math.min(60, tipX + 12);
      p.line(tipX + 3, tipY, beamEnd, tipY, '#339eff', 4, true);
      p.hline(tipX + 4, tipY, Math.max(2, beamEnd - tipX - 4), '#ffffff', true);
      p.line(tipX + 2, tipY - 5, tipX + 7, tipY - 2, '#99f4ff', 1, true);
      p.line(tipX + 7, tipY - 2, beamEnd - 2, tipY - 4, '#ffffff', 1, true);
      p.line(tipX + 3, tipY + 5, tipX + 8, tipY + 2, '#99f4ff', 1, true);
    } else {
      const tipX = handX + 6;
      const tipY = 4 + by;
      p.line(handX - 4, 64 + by, tipX, tipY + 11, enamel.g, 2);
      p.line(handX - 3, 63 + by, tipX + 1, tipY + 11, enamel.h);
      p.stamp(tipX - 6, tipY, [
        '.......l', '.......c.....h', '.y....lc.....y', '.h....lc....hy',
        '.yg...lc...hyg', '..yg..lcc..yg', '..hyg.lcc.yg', '...hygcccyg',
        '....gywcwyg', '.....ghchg', '.....ghyg', '......yg', '.....ghyg',
      ], enamel);
      p.px(tipX + 1, tipY + 3, enamel.l, true);
      drawWrappedHand(p, handX, handY, enamel.i, enamel.w, enamel.m);
    }
  },
};
