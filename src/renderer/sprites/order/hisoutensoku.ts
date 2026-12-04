/**
 * 秩序阵营 T4-B 兵种：非想天则（creature_hisoutensoku）HD 像素绘谱。
 */

import {
  drawSlashArc64,
  SPRITE_PART,
  type HdPixelPainter,
} from '../../hdPixelEngine';
import type { RigPose, SpriteRigSpec } from '../../voxelSprites';
import { HD_BASE } from './helpers';

const metal = {
  k: '#252e47', d: '#354263', m: '#5a6a94', s: '#8598c9', i: '#c4d4f7', w: '#eef6ff',
  r: '#7a1529', a: '#a81e37', v: '#de3554', p: '#ff7890',
  b: '#a66e20', g: '#d9a438', y: '#ffd466', h: '#fff3b0', e: '#59fff0',
};

export const hisoutensokuRigSpec: SpriteRigSpec = {
  ...HD_BASE,
  backdropTop: '#0b1026',
  backdropBottom: '#2b182e',
  backdropGlow: '#ffad33',
  avatarCrop: { x: 12, y: 3, size: 40 },
  portraitCrop: { x: 1, y: 1, w: 62, h: 70 },
  hdDraw: (p: HdPixelPainter, pose: RigPose) => {
    const isAtk = pose.state === 'attack';
    const f = pose.frame;
    // 攻击时左右双肩甲与前冲火箭铁拳+冲击波全部严格留白于 [3..61]，100% 零裁切！
    const bx = isAtk && (f === 1 || f === 2) ? 26 : Math.round(31 + pose.leanX * 0.7);
    const by = Math.round(pose.breathY * 0.85 - pose.stepLift * 0.6) + 2;
    const legStride = Math.round(pose.stride * 3.8);

    // 锅炉双烟囱一前一后，铸铜翻边包住黑色管口。
    p.setPart(SPRITE_PART.BACK_ACC);
    for (const [dx, top] of [[-15, 8], [10, 11]]) {
      const stackX = bx + dx;
      const stackY = top + by;
      p.stamp(stackX - 3, stackY, [
        '.gyyyg', 'bykkkyg', 'bgyhygg', '.smmbg', '.smmbg',
        '.iyhyg', '.smmbg', '.smmbg', '.smmgg', 'bgyhygg', '.mddbg',
      ], metal);
      const drift = Math.round(Math.sin(pose.phase * Math.PI * 2 + dx) * 1.3);
      p.bezierRibbon([stackX, stackY - 1], [stackX - 3, stackY - 3],
        [stackX - 3 + drift, Math.max(3, stackY - 6)], 2.6, 1.2, '#b9cfe8');
      p.px(stackX - 3 + drift, Math.max(2, stackY - 6), metal.w);
    }

    // [2] 雄迈 3/4 跨步超级系外八重装战胫（厚重钢铁蓝胫甲 + 尖锐金护膝 + 朱漆大重靴！）
    p.setPart(SPRITE_PART.LEGS);
    const lLift = pose.state === 'move' && f === 1 ? -5 : 0;
    const rLift = pose.state === 'move' && f === 3 ? -5 : 0;
    // 左后蹬重腿
    p.poly(
      [
        [bx - 11, 43 + by],
        [bx - 3, 43 + by],
        [bx - 6 - legStride, 62 + lLift],
        [bx - 17 - legStride, 62 + lLift],
      ],
      '#252e47',
    );
    p.poly(
      [
        [bx - 10, 44 + by],
        [bx - 4, 44 + by],
        [bx - 7 - legStride, 60 + lLift],
        [bx - 14 - legStride, 60 + lLift],
      ],
      '#5a6a94',
    );
    p.poly(
      [
        [bx - 13 - legStride, 48 + lLift],
        [bx - 4 - legStride, 47 + lLift],
        [bx - 6 - legStride, 54 + lLift],
        [bx - 11 - legStride, 54 + lLift],
      ],
      '#deb043',
    );
    p.hline(bx - 12 - legStride, 48 + lLift, 7, '#fff3b0');
    p.poly(
      [
        [bx - 18 - legStride, 60 + lLift],
        [bx - 4 - legStride, 60 + lLift],
        [bx - 4 - legStride, 66 + lLift],
        [bx - 20 - legStride, 66 + lLift],
      ],
      '#9e1e36',
    );
    p.hline(bx - 17 - legStride, 61 + lLift, 12, '#f25c78');
    p.hline(bx - 19 - legStride, 65 + lLift, 15, '#591120');

    // 右前跨重腿（受光高亮立体面！）
    p.poly(
      [
        [bx + 3, 43 + by],
        [bx + 11, 43 + by],
        [bx + 18 + legStride, 63 + rLift],
        [bx + 6 + legStride, 63 + rLift],
      ],
      '#323f61',
    );
    p.poly(
      [
        [bx + 4, 44 + by],
        [bx + 10, 44 + by],
        [bx + 15 + legStride, 61 + rLift],
        [bx + 7 + legStride, 61 + rLift],
      ],
      '#8598c9',
    );
    p.line(bx + 9 + legStride, 45 + rLift, bx + 13 + legStride, 60 + rLift, '#c4d4f7', 2);
    p.poly(
      [
        [bx + 4 + legStride, 47 + rLift],
        [bx + 13 + legStride, 48 + rLift],
        [bx + 12 + legStride, 54 + rLift],
        [bx + 6 + legStride, 54 + rLift],
      ],
      '#ffd466',
    );
    p.hline(bx + 5 + legStride, 48 + rLift, 7, '#ffffff');
    p.poly(
      [
        [bx + 5 + legStride, 61 + rLift],
        [bx + 19 + legStride, 61 + rLift],
        [bx + 21 + legStride, 67 + rLift],
        [bx + 5 + legStride, 67 + rLift],
      ],
      '#cc2b49',
    );
    p.hline(bx + 6 + legStride, 62 + rLift, 13, '#ff859b');
    p.hline(bx + 6 + legStride, 66 + rLift, 15, '#6e1325');

    // 靴尖与脚背分成两面，后脚内收，前脚压住地面。
    p.stamp(bx - 20 - legStride, 59 + lLift, [
      '......maaaam', '....aavvvvaa', '..ravppvvvaam', '.avvvvvaaaaar',
      'ravvaaaaaarrr', 'raaarrrrkkk', '.rrrkkkk',
    ], metal);
    p.stamp(bx + 6 + legStride, 60 + rLift, [
      '.raavvvva', '.avppvvvvva', 'ravvvvvvaaaa', 'ravvaaaaavvvva',
      'raaaaaavvvvppva', 'rrrraaaaaavvvvaa', '.kkkkrrrrrrrrrr',
    ], metal);

    // 分瓣朱漆胸壳斜包着炉口；腹部可见压杆与黄铜带扣。
    p.setPart(SPRITE_PART.APRON_WAIST);
    p.stamp(bx - 12, 34 + by, [
      '...kmmddkmsddmmmd', '...msiidkssddssmd', '...kmsddkmmddmmmd',
      '..rraagggyyyggarra', '.avvvgbbyhhgygavvvva', 'avvpvgddghygmgaavppvva',
      'avvvaakmbggbdkaavvvvv', 'ravvar..mbbd...ravvvva',
      'ravar...dmm.....ravvva', '.rar.............raar',
    ], metal);
    p.setPart(SPRITE_PART.TORSO);
    p.poly([[bx - 15, 19 + by], [bx - 5, 18 + by], [bx + 13, 20 + by],
      [bx + 14, 26 + by], [bx + 9, 35 + by], [bx + 2, 38 + by],
      [bx - 10, 34 + by], [bx - 16, 26 + by]], metal.k);
    p.poly([[bx - 15, 20 + by], [bx - 6, 19 + by], [bx + 2, 23 + by],
      [bx, 34 + by], [bx - 10, 32 + by]], metal.a);
    p.poly([[bx - 14, 20 + by], [bx - 7, 20 + by], [bx + 1, 24 + by],
      [bx - 2, 30 + by], [bx - 11, 25 + by]], metal.v);
    p.poly([[bx + 1, 23 + by], [bx + 13, 20 + by], [bx + 12, 27 + by],
      [bx + 6, 34 + by], [bx, 35 + by]], metal.v);
    p.line(bx - 14, 21 + by, bx - 1, 34 + by, metal.g, 2);
    p.line(bx + 1, 35 + by, bx + 13, 22 + by, metal.y, 2);
    p.stamp(bx - 11, 21 + by, ['gyyyg', '.bkmmg', '.gbddg', '..gmmmg', '...bkkg'], metal);
    const coreX = bx + 2;
    const coreY = 28 + by;
    p.ellipse(coreX, coreY, 6, 6, metal.r);
    p.ellipse(coreX, coreY, 5, 5, metal.b);
    p.stamp(coreX - 5, coreY - 5, [
      '...gyyyg', '..yhggbyg', '.yhbrvvbbg', 'gybrvvvbkyg', 'ygvvhyyabkg',
      'gbvyyhyyabg', 'gbavyyyaabg', '.gbrvvaagy', '..gygbbgy', '...bggyg',
    ], metal);
    p.ellipse(coreX, coreY, isAtk ? 2.8 : 1.8, isAtk ? 2.4 : 1.6, '#ffe866', true);
    p.px(coreX, coreY - 1, metal.w, true);

    // 朝右的武士面罩，黄铜眉冠从头盔两侧向上折起。
    p.setPart(SPRITE_PART.HEADWEAR);
    const headY = 12 + by;
    p.stamp(bx - 9, headY - 9, [
      '.y................y', '.hyg......ss.....yg', '..yhyg..msiis..gyg',
      '...gyhygsiiiisgyyg', '....bghhyssmgyhyg', '.....sgyhybyhygm',
      '....msimgyyyggmsm', '....simmddbyddmdm', '....msdkdddkmmkmm',
      '....msmekekkeeksm', '....mddmkkmskkmsm', '.....dmsssisismm',
      '.....mmmsisismm', '......dmsivvsd', '.......dmvavd', '.........rr',
    ], metal);
    p.line(bx - 2, headY, bx, headY + 1, metal.e, 1, true);
    p.px(bx + 4, headY, metal.e, true);

    // 厚肩分出上盖、斜侧与悬挂甲。前拳由缸杆推向目标。
    const farX = bx - (isAtk ? 16 : 19);
    const farY = 36 + by - Math.round(pose.stride * 2);
    p.setPart(SPRITE_PART.BACK_ARM);
    p.line(bx - 15, 27 + by, farX, farY, metal.d, 6);
    p.line(bx - 15, 26 + by, farX, farY - 1, metal.s, 2);
    p.poly([[bx - 26, 21 + by], [bx - 18, 19 + by], [bx - 15, 25 + by], [bx - 19, 30 + by],
      [bx - 24, 29 + by], [bx - 26, 26 + by]], metal.b);
    p.line(bx - 24, 25 + by, bx - 22, 28 + by, metal.g, 2);
    p.stamp(bx - 24, 16 + by, [
      '.....ggyyyyyg', '...bgyhhhyyggg', '.bgyyhhyyggvvag', 'bgyyygggvvaaar',
      'gbyygbbgaaaaa', 'gggbbgmmggbb', '.gbbgmssmgg', '..bb.dmmd',
    ], metal);
    p.stamp(farX - 5, farY - 4, [
      '...bbggyyg', '.brggyyhhyg', 'ravvgyyggyg', 'avpvvgyggbg',
      'avvvaagbbbg', 'rvavvvaaar', '.raavvaarr', '..rraaar',
    ], metal);
    let fistX = bx + 18;
    let fistY = 31 + by + Math.round(pose.stride * 2);
    if (isAtk && f === 0) {
      fistX = bx + 11;
      fistY = 34 + by;
    } else if (isAtk && (f === 1 || f === 2)) {
      fistX = f === 1 ? 53 : bx + 20;
      fistY = (f === 1 ? 26 : 30) + by;
    }
    p.setPart(SPRITE_PART.FRONT_ARM);
    p.line(bx + 16, 26 + by, bx + 13, 35 + by, metal.d, 6);
    p.line(bx + 13, 35 + by, fistX, fistY, metal.m, 6);
    p.line(bx + 13, 34 + by, fistX, fistY - 1, metal.i, 2);
    p.poly([[bx + 14, 20 + by], [bx + 22, 18 + by], [bx + 25, 21 + by],
      [bx + 25, 26 + by], [bx + 21, 30 + by], [bx + 15, 27 + by]], metal.b);
    p.line(bx + 22, 22 + by, bx + 22, 27 + by, metal.g, 2);
    p.stamp(bx + 9, 16 + by, [
      '.....bgyyhg', '...ggyyhhhhyg', '.bgyyyyhyyhygg', 'gyyyyyyyggyyggg',
      'ygghyyggbghyygb', 'gggygbbbg.gyygb', '.bbg..mmggbbgb', '.....dmmdggbb',
    ], metal);
    p.setPart(SPRITE_PART.WEAPON);
    p.poly([[fistX - 7, fistY - 2], [fistX - 3, fistY - 5], [fistX + 2, fistY - 4],
      [fistX + 2, fistY + 6], [fistX - 4, fistY + 7], [fistX - 8, fistY + 4]], metal.a);
    p.line(fistX - 6, fistY - 1, fistX - 5, fistY + 3, metal.p, 2);
    p.stamp(fistX - 5, fistY - 4, [
      '...rragggg', '.raavvggyyyg', 'ravpvvyhyhyyg', 'avvpvvghgygyg',
      'avvvvagygbgbyg', 'avvvaaggbgbgbg', 'rvvaaarbvvaabb',
      '.raaavvvvvaaag', '..rrraaaaaaar', '....rrrrrrr',
    ], metal);

    // 先攻火箭铁拳推进烈焰 + 拳锋金翠双重冲击波（左右双侧均 100% 零裁切！）
    if (isAtk && (f === 1 || f === 2)) {
      p.setPart(SPRITE_PART.GLOW_FX);
      p.poly([[bx + 17, 27 + by], [bx + 8, 24 + by], [bx + 11, 31 + by]], '#ff6624', true);
      p.poly([[bx + 16, 27 + by], [bx + 11, 26 + by], [bx + 12, 29 + by]], '#fff4a6', true);
      drawSlashArc64(p, Math.min(52, fistX + 3), fistY + 3, 8, 12, -1.25, 1.25, '#ff9824', '#ffe878', '#ffffff');
      drawSlashArc64(p, Math.min(54, fistX + 5), fistY + 3, 6, 9, -1.0, 1.0, '#4dfce8', '#ffffff', '#ffffff');
    }
  },
};
