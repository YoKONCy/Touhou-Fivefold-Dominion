/**
 * 召唤元素 4. 磐岳岩灵（自然 3 阶 · 2×2 · 高甲 50% 魔抗 + 元素体质）
 * v5 彻底粉碎“灰砖直腿我的世界铁傀儡”！直接对标熔岩巨兽 3/4 侧身雄浑山岳巨兽雕塑骨架重铸：
 * - 极度雄浑前倾 3/4 侧身「山岳石神巨像」：高耸不对称多面体古岩峰驼背 + 垂落鲜翠古苔藓与 4 座破岩而出的翡翠水晶柱！
 * - 粗壮屈膝跨步的多棱巨岩重腿（后腿蹬地、前腿弓步，彻底告别两条直方柱！）+ 胸腹发光翡翠地脉裂隙网；
 * - 嵌在雄伟岩肩间前探低吼的「天然岩石角冠石狮山神兽首」（翡翠神目 + 裂光岩颚）；
 * - 不成比例的超重型屈肘前挥「多面体花岗岩巨锤右拳」+ 撑地左巨岩拳，攻击砸出崩山翠金裂岩波（全帧 0 裁切！）。
 */

import { drawSlashArc64, SPRITE_PART, type HdPixelPainter } from '../../../hdPixelEngine';
import type { RigPose, SpriteRigSpec } from '../../../voxelSprites';
import {
  drawHollowRing64,
  drawSparkStar64,
  HD_NATURE_BASE,
} from '../helpers';

export const HD_NATURE_EARTH_ELEM_SPEC: SpriteRigSpec = {
  ...HD_NATURE_BASE,
  backdropTop: '#0d140e',
  backdropBottom: '#223020',
  backdropGlow: '#6ef2a8',
  avatarCrop: { x: 18, y: 10, size: 36 },
  portraitCrop: { x: 1, y: 2, w: 62, h: 67 },
  hdDraw: (p: HdPixelPainter, pose: RigPose) => {
    const isAtk = pose.state === 'attack';
    const isMove = pose.state === 'move';
    const isHit = pose.state === 'hit';
    const f = pose.frame;
    const stride = isMove ? Math.round(pose.stride * 5.4) : 0;
    const lStepLift = isMove && pose.stride < 0 ? 3 : 0;
    const rStepLift = isMove && pose.stride > 0 ? 3 : 0;

    const bx =
      isAtk && (f === 1 || f === 2)
        ? 27
        : isAtk && f === 0
          ? 28
          : isHit
            ? 26
            : Math.round(29 + pose.leanX * 0.6);
    const by = Math.max(-1, Math.round(pose.breathY * 1.0 - pose.stepLift * 0.5));

    // [1] 后景：4 座高低错落、破岩而出的「璀璨翡翠石英晶柱」+ 粗犷岩石短尾脊！
    p.setPart(SPRITE_PART.BACK_ACC);
    const crystals: Array<[number, number, number, number, number, number]> = [
      [bx - 18, 30 + by, Math.max(4, bx - 23), 17 + by, bx - 11, 23 + by],
      [bx - 12, 22 + by, bx - 15, Math.max(5, 8 + by), bx - 4, 18 + by],
      [bx - 3, 19 + by, bx - 2, Math.max(5, 6 + by), bx + 6, 18 + by],
      [bx + 5, 21 + by, bx + 10, Math.max(7, 9 + by), bx + 13, 22 + by],
    ];
    for (const [x1, y1, tx, ty, x2, y2] of crystals) {
      p.poly([[x1, y1], [tx, ty], [x2, y2]], '#0e5e42');
      p.poly([[Math.round((x1 + x2) * 0.5), Math.round((y1 + y2) * 0.5)], [tx, ty], [x2, y2]], '#47e8a2', true);
      p.line(Math.round((x1 + x2) * 0.5), Math.round((y1 + y2) * 0.5) - 1, tx, ty + 1, '#e6fff5', 1, true);
    }

    // [2] 远侧巨岩臂（沉稳前撑，3/4 侧身纵深！）
    p.setPart(SPRITE_PART.BACK_ARM);
    const bHandX = isAtk && (f === 1 || f === 2) ? Math.min(54, bx + 20) : bx + 16;
    const bHandY = isAtk && f === 0 ? 48 + by : isAtk && (f === 1 || f === 2) ? 49 + by : 53 + by;
    p.bezierRibbon([bx + 8, 29 + by], [bx + 17, Math.round((29 + bHandY) * 0.5) + by], [bHandX, bHandY], 7.8, 6.0, '#26231d');
    p.bezierRibbon([bx + 9, 29 + by], [bx + 17, Math.round((28 + bHandY) * 0.5) + by], [bHandX, bHandY - 1], 4.2, 3.2, '#5c5548');
    p.poly([[bHandX - 4, bHandY - 4], [bHandX + 5, bHandY - 4], [bHandX + 6, bHandY + 4], [bHandX - 4, bHandY + 4]], '#3d382f');
    p.hline(bHandX - 3, bHandY - 3, 7, '#8f8773');

    // [3] 雄健微屈跨步的多棱「花岗巨岩双后肢与岩甲兽足」（彻底告别两条直方砖腿！）
    p.setPart(SPRITE_PART.LEGS);
    const lFootX = Math.max(8, bx - 15 - Math.round(stride * 0.75));
    const rFootX = Math.min(46, bx + 5 + Math.round(stride * 0.75));
    const lFootY = 66 - lStepLift;
    const rFootY = 66 - rStepLift;
    // 左后屈膝重岩腿
    p.bezierRibbon([bx - 12, 46 + by], [bx - 19, 54 + by - Math.round(lStepLift * 0.5)], [lFootX, lFootY - 4], 9.4, 6.4, '#24211b');
    p.bezierRibbon([bx - 11, 46 + by], [bx - 17, 54 + by - Math.round(lStepLift * 0.5)], [lFootX + 1, lFootY - 5], 5.4, 3.6, '#595346');
    p.poly([[lFootX - 5, lFootY - 5], [lFootX + 6, lFootY - 5], [lFootX + 8, lFootY], [lFootX - 6, lFootY]], '#36322a');
    p.hline(lFootX - 4, lFootY - 4, 9, '#857d6a');
    p.px(lFootX + 6, lFootY - 1, '#5ef5a8', true);
    // 右前屈膝重岩腿（覆盖鲜翠苔藓石护膝！）
    p.bezierRibbon([bx - 2, 48 + by], [bx + 2, 55 + by - Math.round(rStepLift * 0.5)], [rFootX, rFootY - 4], 10.2, 6.8, '#2b2821');
    p.bezierRibbon([bx - 1, 47 + by], [bx + 3, 54 + by - Math.round(rStepLift * 0.5)], [rFootX + 1, rFootY - 5], 6.0, 4.0, '#736c5b');
    p.poly([[bx - 1, 51 + by], [bx + 5, 51 + by], [bx + 4, 56 + by], [bx - 1, 55 + by]], '#24854d');
    p.poly([[rFootX - 5, rFootY - 5], [rFootX + 7, rFootY - 5], [rFootX + 9, rFootY], [rFootX - 6, rFootY]], '#3d382f');
    p.hline(rFootX - 4, rFootY - 4, 10, '#a39b85');
    p.px(rFootX + 7, rFootY - 1, '#9effc4', true);
    p.px(rFootX + 3, rFootY - 1, '#4ee89c', true);

    // [4] 雄浑驼峰山岳式「多面体花岗古岩躯干 + 翠绿古苔肩毯 + 翡翠地脉裂隙网」！
    p.setPart(SPRITE_PART.TORSO);
    p.poly(
      [
        [bx - 17, 45 + by],
        [bx - 20, 31 + by],
        [bx - 12, 19 + by],
        [bx + 4, 17 + by],
        [bx + 15, 25 + by],
        [bx + 14, 41 + by],
        [bx + 4, 50 + by],
        [bx - 10, 51 + by],
      ],
      '#211e18',
    );
    p.poly(
      [
        [bx - 15, 43 + by],
        [bx - 18, 31 + by],
        [bx - 11, 21 + by],
        [bx + 3, 19 + by],
        [bx + 12, 26 + by],
        [bx + 11, 40 + by],
        [bx + 2, 47 + by],
        [bx - 9, 48 + by],
      ],
      '#575144',
    );
    // 顶部与肩峰锐利石甲切面高光 + 垂挂生机盎然深翠古苔藓！
    p.poly([[bx - 15, 30 + by], [bx - 10, 21 + by], [bx + 2, 20 + by], [bx + 7, 26 + by], [bx - 4, 31 + by]], '#8c8470');
    p.line(bx - 10, 21 + by, bx + 2, 20 + by, '#c7bfa8', 1);
    p.poly([[bx - 17, 29 + by], [bx - 10, 20 + by], [bx - 2, 22 + by], [bx - 8, 28 + by], [bx - 14, 33 + by]], '#1b733e');
    p.poly([[bx - 15, 28 + by], [bx - 10, 21 + by], [bx - 4, 22 + by], [bx - 9, 26 + by]], '#45c46f');
    p.line(bx - 13, 31 + by, bx - 12, 39 + by, '#34a85c', 1);

    // 奔涌发光的「远古翡翠地脉裂隙网 + 符石核心」（呼应 50% 魔抗大地神力！）
    p.setPart(SPRITE_PART.GLOW_FX);
    p.bezierRibbon([bx - 11, 30 + by], [bx - 1, 36 + by], [bx + 10, 35 + by], 2.6, 1.3, '#138559', true);
    p.bezierRibbon([bx - 9, 30 + by], [bx, 36 + by], [bx + 9, 35 + by], 1.2, 0.7, '#7cf5b8', true);
    p.line(bx - 2, 26 + by, bx, 36 + by, '#4ee89c', 2, true);
    p.line(bx, 36 + by, bx - 4, 45 + by, '#38d98a', 2, true);
    p.poly([[bx + 1, 32 + by], [bx + 5, 36 + by], [bx + 1, 40 + by], [bx - 3, 36 + by]], '#6ef5b8', true);
    p.px(bx + 1, 36 + by, '#ffffff', true);

    // [5] 嵌在雄伟岩肩间前探低吼的「石狮山神多面体兽首」（粗犷天然岩角冠 + 翡翠神目 + 符光岩颚！）
    const hx = bx + 11 + (isAtk && (f === 1 || f === 2) ? 3 : 0);
    const hy = 27 + by + (isAtk && f === 0 ? -2 : 0);
    p.setPart(SPRITE_PART.NECK_HEAD);
    p.poly(
      [
        [hx - 9, hy - 6],
        [hx + 1, hy - 9],
        [hx + 10, hy - 4],
        [hx + 13, hy + 1],
        [hx + 9, hy + 8],
        [hx + 1, hy + 9],
        [hx - 8, hy + 6],
      ],
      '#24211b',
    );
    p.poly(
      [
        [hx - 7, hy - 5],
        [hx + 1, hy - 8],
        [hx + 9, hy - 3],
        [hx + 11, hy + 1],
        [hx + 7, hy + 7],
        [hx + 1, hy + 7],
        [hx - 6, hy + 5],
      ],
      '#78715e',
    );
    p.line(hx - 5, hy - 5, hx + 1, hy - 8, '#c7bfa8', 1);
    p.line(hx + 1, hy - 8, hx + 10, hy - 3, '#b0a892', 1);
    // 额顶天然双翡翠岩角冠
    p.setPart(SPRITE_PART.HEADWEAR);
    p.poly([[hx - 4, hy - 6], [hx - 8, Math.max(6, hy - 14)], [hx, hy - 7]], '#363229');
    p.line(hx - 4, hy - 7, hx - 7, Math.max(7, hy - 13), '#6ef5b8', 1, true);
    p.poly([[hx + 2, hy - 7], [hx + 9, Math.max(6, hy - 14)], [hx + 6, hy - 5]], '#4a453a');
    p.line(hx + 3, hy - 7, hx + 8, Math.max(7, hy - 13), '#9effc4', 1, true);
    // 威严厚重压眉 + 翡翠双瞳 + 发光翡翠符文岩颌缝！
    p.setPart(SPRITE_PART.FACE_FEATURES);
    p.line(hx - 1, hy - 3, hx + 5, hy - 1, '#1e1c17', 2);
    p.line(hx + 5, hy - 1, hx + 10, hy - 2, '#1e1c17', 2);
    const jawDrop = isAtk ? 3 : 1;
    p.poly([[hx, hy + 2], [hx + 10, hy + 2], [hx + 8, hy + 4 + jawDrop], [hx + 1, hy + 4 + jawDrop]], '#124a34');
    p.setPart(SPRITE_PART.GLOW_FX);
    p.rect(hx + 2, hy - 1, 3, 2, '#9effc4', true);
    p.rect(hx + 7, hy - 1, 3, 2, '#9effc4', true);
    p.px(hx + 3, hy - 1, '#ffffff', true);
    p.hline(hx + 2, hy + 3, 7, '#6ef5b8', true);

    // [6] 近侧超雄壮屈肘「多面体花岗岩巨锤前臂与崩山重拳」（严控 x<=59 零裁切！）
    p.setPart(SPRITE_PART.FRONT_ARM);
    let elX = bx - 10;
    let elY = 44 + by;
    let wrX = bx + 2;
    let wrY = 49 + by;
    if (isAtk && f === 0) {
      elX = bx - 9;
      elY = 26 + by;
      wrX = bx - 2;
      wrY = 17 + by;
    } else if (isAtk && (f === 1 || f === 2)) {
      elX = bx + 2;
      elY = 41 + by;
      wrX = bx + 16;
      wrY = 41 + by;
    }
    p.bezierRibbon([bx - 8, 31 + by], [elX, elY], [wrX, wrY], 10.2, 7.8, '#24211b');
    p.bezierRibbon([bx - 7, 30 + by], [elX + 1, elY - 1], [wrX, wrY - 1], 6.4, 5.0, '#696252');
    p.bezierRibbon([bx - 6, 29 + by], [elX + 2, elY - 2], [wrX, wrY - 2], 2.4, 1.8, '#aba38e');
    // 臂甲裂隙流淌翡翠灵光
    p.setPart(SPRITE_PART.GLOW_FX);
    p.line(bx - 6, 33 + by, elX + 2, elY, '#38d98a', 1, true);
    p.line(elX + 2, elY, wrX - 1, wrY - 1, '#8cf5b8', 1, true);

    // 超巨型多面体玄岩崩山重锤拳（带苔藓与翡翠棱晶！）
    p.setPart(SPRITE_PART.WEAPON);
    p.poly(
      [
        [wrX - 7, wrY - 6],
        [wrX + 6, wrY - 7],
        [wrX + 9, wrY],
        [wrX + 6, wrY + 7],
        [wrX - 6, wrY + 7],
        [wrX - 8, wrY],
      ],
      '#2e2a23',
    );
    p.poly(
      [
        [wrX - 5, wrY - 5],
        [wrX + 5, wrY - 5],
        [wrX + 7, wrY],
        [wrX + 4, wrY + 5],
        [wrX - 4, wrY + 5],
      ],
      '#827a66',
    );
    p.hline(wrX - 5, wrY - 5, 10, '#c7bfa8');
    p.setPart(SPRITE_PART.GLOW_FX);
    p.poly([[wrX + 2, wrY - 3], [wrX + 7, wrY], [wrX + 2, wrY + 3]], '#5ef5a8', true);
    p.px(wrX + 4, wrY, '#ffffff', true);

    // [7] 攻击帧「磐岳崩山翠金裂岩重锤波」（严格收于 x<=59 零裁切！）
    if (isAtk && f === 0) {
      drawHollowRing64(p, wrX + 2, wrY, 7.2, 7.2, 0.8, '#26b873', '#9effc4', '#ffffff');
    } else if (isAtk && (f === 1 || f === 2)) {
      drawSlashArc64(p, Math.min(46, wrX + 1), wrY - 1, 11, 14, -1.25, 1.05, '#1ca866', '#8cf5b8', '#ffffff');
      drawSlashArc64(p, Math.min(49, wrX + 4), wrY, 8, 11, -1.0, 0.9, '#d9b23b', '#ffe878', '#ffffff');
      drawSparkStar64(p, 57, Math.max(10, wrY - 11), 2, '#9effc4');
      drawSparkStar64(p, 57, Math.min(62, wrY + 10), 2, '#ffe878');
    } else {
      drawSparkStar64(p, bx - 14, Math.max(6, 9 + by), 2, '#9effc4');
    }
  },
};
