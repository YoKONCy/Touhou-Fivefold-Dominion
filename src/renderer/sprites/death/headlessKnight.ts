import { SPRITE_PART as PART, type HdPixelPainter } from '../../hdPixelEngine';
import type { RigPose, SpriteRigSpec } from '../../voxelSprites';
import { HD_BASE } from './helpers';

type Point = [number, number];

function drawHorseLeg(p: HdPixelPainter, hip: Point, knee: Point, hoof: Point, near: boolean) {
  const shade = near ? '#484069' : '#28233f';
  const ridge = near ? '#887bad' : '#4d426b';
  p.setPart(PART.LEGS);
  p.bezierRibbon(hip, [hip[0] - 1, knee[1] - 4], knee, 6, 3.3, shade);
  p.line(...knee, hoof[0] - 1, hoof[1] - 2, shade, 3);
  p.line(knee[0], knee[1] - 1, knee[0] + 1, knee[1] + 1, ridge, 2);
  p.line(knee[0] + 1, knee[1] + 1, hoof[0], hoof[1] - 3, ridge);
  p.stamp(hoof[0] - 2, hoof[1] - 2, ['.gg..', 'gbbb.', 'bbbbh'], { b: '#211b34', g: ridge, h: '#a3a5ce' });
}

function drawSteed(p: HdPixelPainter, pose: RigPose, y: number, buckle = 0) {
  const moving = pose.state === 'move';
  const beat = moving ? [1, 0.25, -1, -0.25][pose.frame] : 0;
  const tuck = moving ? [0, 4, 1, 3][pose.frame] : 0;
  const surge = pose.state === 'attack' ? [0, 3, 2, 0][pose.frame] : 0;
  const tail = Math.round(pose.flutter * 2);
  // 远侧双腿落在较高的基线上；近侧后腿跗关节向后折，前腿向前屈膝。
  drawHorseLeg(p, [25, 46 + y], [20 - beat * 4 - buckle * 4, 55 + y], [23 - beat * 6, 64 - tuck], false);
  drawHorseLeg(p, [47, 44 + y], [52 + beat * 5 + buckle * 6, 54 + y], [51 + beat * 7 - buckle * 5, 63 - tuck], false);
  p.setPart(PART.BACK_ACC);
  p.bezierRibbon([21, 37 + y], [9, 31 + y], [6 - tail, 50 + y], 7, 3, '#281644');
  p.bezierRibbon([18, 37 + y], [10, 35 + y], [8 - tail, 46 + y], 4, 1, '#5f3f89');
  p.bezierRibbon([10, 42 + y], [7 - tail, 50 + y], [3, 52 + y - tail], 3, 0.5, '#9883c2');
  p.poly([[15, 37 + y], [20, 33 + y], [32, 33 + y], [42, 35 + y], [50, 32 + y], [55, 38 + y], [51, 47 + y],
  [45, 50 + y], [33, 49 + y], [27, 47 + y], [20, 49 + y], [15, 46 + y], [13, 41 + y]], '#342946');
  p.ellipse(23, 40 + y, 8, 6, '#4c3d65');
  p.ellipse(23, 38 + y, 5, 3, '#71628e');
  p.poly([[31, 36 + y], [43, 34 + y], [48, 36 + y], [47, 44 + y], [41, 47 + y], [31, 46 + y]], '#5d4f79');
  drawHorseLeg(p, [22, 44 + y], [16 + beat * 4 - buckle * 4, 55 + y], [22 + beat * 7, 68 - Math.max(0, beat) * 3], true);
  drawHorseLeg(p, [48, 43 + y], [52 - beat * 5 + surge + buckle * 7, 55 + y - tuck], [50 - beat * 8 + surge - buckle * 7, 68 - tuck], true);

  // 军毯从鞍后垂下，压住后腿的髋部；银边在马身和披风之间留出一道亮线。
  p.setPart(PART.SKIRT);
  p.poly([[20, 35 + y], [43, 35 + y], [45, 42 + y], [40, 47 + y], [34, 44 + y], [27, 52 + y], [21, 47 + y]], '#361338');
  p.poly([[22, 36 + y], [39, 36 + y], [39, 42 + y], [34, 41 + y], [27, 49 + y], [23, 46 + y]], '#8e1d50');
  p.line(22, 45 + y, 27, 50 + y, '#ffd66a');
  p.line(27, 50 + y, 34, 42 + y, '#be8544');
  p.stamp(25, 39 + y, ['..g..', '.gGg.', '..G..', '.gGg.', '..g..'], { g: '#ca8c4a', G: '#ffdb82' });

  const hx = 58 + surge;
  const hy = 24 + y + (moving ? Math.round(beat) : 0) + buckle * 5;
  p.setPart(PART.BACK_HAIR);
  p.poly([[42, 38 + y], [45, 28 + y], [hx - 6, hy - 3], [hx - 1, hy - 5], [hx + 1, hy], [hx - 2, hy + 12],
  [51, 43 + y], [46, 47 + y], [40, 43 + y]], '#453558');
  p.poly([[44, 38 + y], [49, 29 + y], [hx - 2, hy - 1], [hx - 3, hy + 7], [49, 41 + y]], '#7d6998');
  p.bezierRibbon([hx - 1, hy - 3], [48, hy - 10], [40 - tail, 32 + y], 5, 1, '#514173');
  p.bezierRibbon([hx - 3, hy - 2], [48, hy - 6], [43 - tail, 32 + y], 2.5, 1, '#9384b6');
  p.poly([[hx - 5, hy + 2], [hx - 1, hy - 4], [hx - 2, hy - 10], [hx + 2, hy - 7], [hx + 4, hy - 2],
  [hx + 6, hy - 5], [hx + 7, hy - 1], [hx + 5, hy + 2], [hx + 10, hy + 8], [hx + 12, hy + 11],
  [hx + 10, hy + 14], [hx + 6, hy + 13], [hx + 2, hy + 9], [hx - 2, hy + 8]], '#302740');
  // 骨色护额沿鼻梁收尖，鼻孔、缰扣与幽绿的眼睛在侧面各占一个色块。
  p.poly([[hx - 2, hy], [hx + 2, hy - 2], [hx + 6, hy + 3], [hx + 10, hy + 9], [hx + 7, hy + 10], [hx + 2, hy + 6], [hx - 2, hy + 4]], '#c2bfd8');
  p.line(hx, hy - 1, hx + 8, hy + 7, '#f3effc', 2);
  p.line(hx + 1, hy + 4, hx + 4, hy + 3, '#271e3b', 2);
  p.hline(hx + 2, hy + 4, 2, '#64fff2', true);
  p.px(hx + 10, hy + 10, '#1b1831');
  p.line(hx + 6, hy + 10, hx + 9, hy + 8, '#ffcf78', 2);
  p.bezierRibbon([hx + 7, hy + 11], [51, 48 + y], [39, 32 + y], 1.5, 1, '#c4935d');
}

function drawSabaton(p: HdPixelPainter, hip: Point, knee: Point, toe: Point, near: boolean) {
  const metal = near ? '#53618e' : '#353b60';
  const shine = near ? '#a0b4dc' : '#697cac';
  p.setPart(PART.LEGS);
  p.line(...hip, ...knee, '#24243e', 6);
  p.ellipse(...knee, 3.6, 3, '#3c4265');
  p.line(knee[0] - 2, knee[1], knee[0] + 1, knee[1] - 2, shine);
  p.bezierRibbon(knee, [knee[0], knee[1] + 4], [toe[0] - 2, toe[1] - 2], 4.5, 3, metal);
  p.line(knee[0] + 1, knee[1] + 2, toe[0] - 1, toe[1] - 3, shine);
  p.stamp(toe[0] - 4, toe[1] - 2, ['.ssm...', 'smmmms.', 'ddddddm'], { s: shine, m: metal, d: '#201d37' });
}

function drawGreatsword(p: HdPixelPainter, grip: Point, angle: number) {
  const sin = Math.sin(angle), cos = Math.cos(angle);
  const point = (along: number, across = 0): Point =>
    [grip[0] + along * sin + across * cos, grip[1] - along * cos + across * sin];
  p.setPart(PART.WEAPON);
  p.poly([point(4, -2), point(7, -3), point(26, -3), point(32, 0), point(27, 3), point(9, 3), point(7, 4), point(4, 2)], '#151326');
  p.poly([point(6, -2), point(27, -2), point(31, 0), point(8, 0)], '#373251');
  p.line(...point(8, 2), ...point(26, 2), '#9cb2d9');
  p.line(...point(26, 2), ...point(31), '#e9f2ff');
  p.line(...point(9), ...point(18), '#725592');
  p.poly([point(3, -7), point(5, -6), point(4, -2), point(5, 0), point(4, 3), point(6, 6), point(4, 7), point(2, 4), point(2, -4)], '#dcab5b');
  p.line(...point(1), ...point(-6), '#762843', 2.4);
  p.ellipse(...point(-7), 1.8, 1.8, '#d2b5a9');
  p.px(...point(4), '#6ffff1', true);
}

interface SaddlePose {
  seat: number;
  knee: number;
  crouch: number;
  sword: number;
}

function knightSpec(mounted: boolean, saddle?: SaddlePose): SpriteRigSpec {
  return {
    ...HD_BASE, width: 84, height: 76, originX: 42, originY: 68,
    portraitCrop: { x: mounted ? 2 : 10, y: 1, w: mounted ? 79 : 65, h: 71 },
    avatarCrop: { x: mounted ? 17 : 21, y: 5, size: 42 },
    backdropTop: '#171728', backdropBottom: '#332b44', backdropGlow: '#94d6c6',
    hdDraw(p, pose) {
      const attacking = pose.state === 'attack';
      const moving = pose.state === 'move';
      const bob = Math.round(pose.breathY - pose.stepLift * 0.65);
      if (mounted && !saddle) drawSteed(p, pose, bob);
      const seat = saddle?.seat ?? Number(mounted);
      const x = 40 - 6 * seat + Math.round(pose.leanX * (mounted ? 0.6 : 0.85));
      const y = 6 * (1 - seat) + bob + (saddle?.crouch ?? 0);
      const swing = Math.round(pose.flutter * 2);
      const step = Math.round(pose.stride * (moving ? 5 : 2));
      if (saddle) {
        // 远腿先踩镫，近腿随后提膝越过马背。
        if (seat < 1) drawSabaton(p, [x - 4, 42 + y], [x - 7 + 7 * seat, 53 + y],
          [x - 7 + 10 * seat, 65 - 11 * seat], false);
      } else if (!mounted) {
        drawSabaton(p, [x - 4, 42 + y], [x - 6 - step, 52 + y], [x - 7 - step, 65 - Math.max(0, step)], false);
        drawSabaton(p, [x + 3, 43 + y], [x + 5 + step, 53 + y], [x + 5 + step, 68 + Math.min(0, step)], true);
      }
      p.setPart(PART.BACK_ACC);
      const hem = x - (19 + 5 * seat) - swing;
      p.poly([[x - 8, 22 + y], [x - 2, 23 + y], [x + 1, 34 + y], [x - 3, 42 + y], [x - 10, 48 + y],
      [x - 11, 44 + y], [hem + 5, 49 + y], [hem + 5, 44 + y], [hem - 3, 47 + y], [hem, 39 + y], [x - 14, 32 + y]], '#341640');
      p.poly([[x - 8, 23 + y], [x - 4, 26 + y], [x - 8, 37 + y], [hem + 5, 45 + y], [hem + 3, 42 + y], [x - 13, 33 + y]], '#8b245d');
      p.bezierRibbon([x - 8, 24 + y], [x - 11, 32 + y], [hem + 4, 40 + y], 2.7, 0.8, '#e75587');
      p.setPart(PART.TORSO);
      p.poly([[x - 10, 23 + y], [x - 5, 21 + y], [x + 5, 21 + y], [x + 11, 25 + y], [x + 8, 34 + y], [x + 4, 39 + y],
      [x, 43 + y], [x - 7, 39 + y], [x - 10, 32 + y]], '#26253e');
      p.poly([[x - 7, 25 + y], [x - 1, 23 + y], [x + 7, 25 + y], [x + 6, 30 + y], [x + 1, 35 + y], [x - 5, 32 + y]], '#5d6e99');
      p.poly([[x - 6, 25 + y], [x - 2, 24 + y], [x + 1, 26 + y], [x - 1, 31 + y], [x - 5, 30 + y]], '#a1b6e4');
      p.line(x - 6, 31 + y, x, 34 + y, '#33354e');
      p.line(x, 34 + y, x + 6, 29 + y, '#d6e3ff');
      p.hline(x - 4, 25 + y, 4, '#e2ecff');
      for (const row of [35, 38]) {
        p.line(x - 6, row + y, x, row + 2 + y, '#454d72', 2);
        p.line(x, row + 2 + y, x + 5, row - 1 + y, '#8999bd');
      }
      p.rect(x - 6, 40 + y, 12, 2, '#702a44');
      p.rect(x, 40 + y, 3, 2, '#ffdb81');
      if (saddle) {
        const knee = saddle.knee;
        drawSabaton(p, [x + 3 * (1 - seat), 43 + y - 3 * seat], [x + 5 + 2 * seat + 9 * knee, 53 + y - 9 * seat - 9 * knee],
          [x + 5 - seat + 5 * knee, 68 - 14 * seat - 13 * knee], true);
        if (seat > 0.8) p.bezierRibbon([x + 5, 52 + y], [x + 6, 58 + y], [x + 11, 52 + y], 1.4, 1, '#cda877');
      } else if (mounted) {
        drawSabaton(p, [x, 40 + y], [x + 7, 44 + y], [x + 4, 54 + y], true);
        p.bezierRibbon([x + 5, 52 + y], [x + 6, 58 + y], [x + 11, 52 + y], 1.4, 1, '#cda877');
      }
      // 空颈口压出内外两道钢边，冷焰偏向后方；击中时烟缕向前甩动。
      p.setPart(PART.NECK_HEAD);
      p.ellipse(x, 22 + y, 5.8, 2.4, '#8795bd');
      p.ellipse(x + 0.5, 21.5 + y, 4.4, 1.7, '#141528');
      p.bezierRibbon([x - 1, 20 + y], [x - 8, 17 + y], [x - 3 - swing, 7 + y], 4.5, 0.6, '#139dad', true);
      p.bezierRibbon([x - 2, 19 + y], [x - 6, 16 + y], [x - 4 - swing, 10 + y], 2.4, 0.5, '#54efec', true);
      p.bezierRibbon([x, 20 + y], [x + 4, 16 + y], [x + 1 + swing, 12 + y], 3, 0.6, '#48f2df', true);
      p.line(x, 19 + y, x + 1, 17 + y, '#cafff9', 1, true);
      p.setPart(PART.FRONT_ARM);
      p.poly([[x - 13, 24 + y], [x - 8, 21 + y], [x - 4, 23 + y], [x - 3, 26 + y], [x - 8, 30 + y], [x - 14, 28 + y]], '#475074');
      p.line(x - 12, 24 + y, x - 8, 22 + y, '#b1c3ee', 2);
      p.line(x - 13, 27 + y, x - 8, 28 + y, '#8695bc');
      p.ellipse(x + 7, 25 + y, 4.4, 3.5, '#7890b6');

      const grip: Point = [x + (attacking ? [5, 10, 7, 8][pose.frame] : 9), y + (attacking ? [32, 32, 36, 35][pose.frame] : 35)];
      const angle = saddle?.sword ?? (attacking ? [-0.77, 1.18, 1.77, 0.62][pose.frame] : 0.36 + pose.armAction * 0.15);
      drawGreatsword(p, grip, angle);
      p.setPart(PART.FRONT_ARM);
      p.bezierRibbon([x + 6, 27 + y], [x + 12, 30 + y], grip, 5.4, 3.3, '#394467');
      p.line(x + 7, 27 + y, x + 10, 29 + y, '#a4b5d4');
      if (saddle && seat > 0 && seat < 1) {
        p.bezierRibbon([x - 6, 28 + y], [x - 1, 37 + y], [x + 10, 33 + y], 4.8, 2.8, '#495173');
        p.hline(x + 8, 32 + y, 4, '#a0b4dc');
      } else if (!mounted && seat < 1) {
        p.bezierRibbon([x - 6, 28 + y], [x - 4, 38 + y], [grip[0] - 4, grip[1] + 4], 5, 3, '#495173');
        p.hline(grip[0] - 6, grip[1] + 3, 4, '#8d9fc7');
      }
      p.ellipse(...grip, 2.5, 2, '#7082a7');
      p.hline(grip[0] - 1, grip[1] - 1, 3, '#d4e1fa');
    },
  };
}

export const mountedKnightSpec = knightSpec(true);
export const dismountedKnightSpec = knightSpec(false);

/** 仅供上下马演出使用，与常态模型共用绘谱、画布和脚底锚点。 */
export const saddleRiderSpecs = {
  standing: dismountedKnightSpec,
  stirrup: knightSpec(false, { seat: 0.18, knee: 0.2, crouch: 2, sword: -0.35 }),
  vault: knightSpec(false, { seat: 0.62, knee: 1, crouch: 0, sword: -0.7 }),
  seated: knightSpec(true, { seat: 1, knee: 0, crouch: 0, sword: 0.36 }),
  unseated: knightSpec(false, { seat: 0.68, knee: 0.55, crouch: 0, sword: 1.38 }),
  braced: knightSpec(false, { seat: 0, knee: 0.14, crouch: 5, sword: 2.32 }),
};

export function bareSteedSpec(buckle: number): SpriteRigSpec {
  return { ...mountedKnightSpec, hdDraw(p, pose) { drawSteed(p, pose, Math.round(8 * buckle), buckle); } };
}
