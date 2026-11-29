import { SPRITE_PART as PART, type HdPixelPainter } from '../../hdPixelEngine';
import type { SpriteRigSpec } from '../../voxelSprites';
import { drawSparkStar64, HD_BASE } from './helpers';

const fur = {
  night: '#241b34', ash: '#40354f', slate: '#655975', silver: '#a89eb8',
  ginger: '#da5524', ochre: '#ffa032', cream: '#ffdf83', pearl: '#fff8dc',
};

function paw(p: HdPixelPainter, x: number, y: number, near: boolean) {
  p.poly([[x - 3, y - 3], [x, y - 4], [x + 2, y - 2], [x + 5, y - 1], [x + 5, y + 1], [x - 3, y + 1]], near ? '#87505b' : '#523c50');
  p.hline(x, y - 1, 5, near ? '#efaa94' : '#ae7780');
  p.px(x + 2, y, fur.cream);
  p.px(x + 5, y, fur.cream);
}

function ear(p: HdPixelPainter, x: number, y: number, near: boolean) {
  const s = near ? 1 : 0.78;
  p.ellipse(x, y, 7 * s, 8 * s, fur.night);
  p.ellipse(x, y - 1, 6 * s, 7 * s, near ? fur.silver : fur.slate);
  p.ellipse(x + 1, y, 4.5 * s, 5.5 * s, '#b03e57');
  p.bezierRibbon([x - 2, y + 3], [x - 4, y - 5], [x + 2, y - 4], 2.4, 1, '#ffbbab');
  p.bezierRibbon([x + 1, y + 4], [x - 1, y], [x + 3, y - 1], 2, 0.8, '#f26972');
}

export const cinderMouse: SpriteRigSpec = {
  ...HD_BASE, backdropTop: '#22182a', backdropBottom: '#4d2c30', backdropGlow: '#ffad58',
  avatarCrop: { x: 21, y: 23, size: 40 }, portraitCrop: { x: 1, y: 10, w: 62, h: 57 },
  hdDraw(p, pose) {
    const jump = pose.state === 'move' ? pose.stepLift * 1.7 : 0;
    const crouch = pose.state === 'attack' ? -pose.armAction * 2 : 0;
    const x = 29 + Math.round(pose.leanX * 0.7);
    const y = 50 + Math.round(pose.breathY - jump + crouch);
    const hx = x + 12 + Math.round(Math.max(0, pose.armAction) * 2), hy = y - 9;
    const tailX = 8 + pose.flutter * 2, tailY = 32 - pose.flutter * 2 - jump;
    p.setPart(PART.BACK_ACC);
    p.bezierRibbon([x - 8, y + 4], [3, y + 9], [tailX, tailY], 4.6, 2.3, '#70253d');
    p.bezierRibbon([x - 9, y + 3], [5, y + 7], [tailX, tailY], 2.8, 1.4, '#e89b74');
    p.bezierRibbon([tailX, tailY + 3], [tailX - 7, tailY - 2], [tailX + 1, tailY - 12], 5.4, 0.6, '#e22a21');
    p.bezierRibbon([tailX, tailY + 4], [tailX + 8, tailY - 4], [tailX + 4, tailY - 17], 6.3, 0.6, '#ff681b');
    p.bezierRibbon([tailX, tailY + 2], [tailX + 4, tailY - 4], [tailX + 2, tailY - 9], 3.4, 0.5, '#fff387', true);
    p.setPart(PART.LEGS);
    const stride = Math.round(pose.stride * 4);
    p.bezierRibbon([x - 7, y + 3], [x - 14, y + 8], [x - 9 - stride, 61 - jump], 3.8, 1.9, '#68505d');
    p.bezierRibbon([x + 6, y + 2], [x + 5, y + 7], [x + 8 + stride, 60 - jump], 3, 1.7, '#9d756e');
    paw(p, x - 9 - stride, 62 - jump, false);
    paw(p, x + 8 + stride, 61 - jump, false);
    p.setPart(PART.TORSO);
    p.ellipse(x - 3, y + 1, 13, 10, fur.night);
    p.ellipse(x - 4, y - 1, 12, 8, fur.ash);
    p.bezierRibbon([x - 14, y], [x - 9, y - 12], [x + 5, y - 6], 3.2, 2, fur.slate);
    p.poly([[x - 11, y - 3], [x - 8, y - 8], [x + 1, y - 9], [x + 8, y - 6], [x + 2, y - 3], [x - 2, y - 2], [x - 1, y - 5], [x - 7, y - 2], [x - 6, y - 5]], fur.silver);
    p.bezierRibbon([x - 10, y + 7], [x - 1, y + 12], [x + 8, y + 3], 4, 5, fur.ochre);
    // 灰色护毛下露出两道熔金色短纹，鬃尖和炭屑随跑动扬起。
    p.bezierRibbon([x - 12, y - 3], [x - 8, y - 2], [x - 5, y + 2], 2.6, 0.6, '#ff681d');
    p.bezierRibbon([x - 8, y - 5], [x - 4, y - 4], [x - 1, y], 2.5, 0.5, '#ffbf42');
    p.px(tailX + 7, tailY - 13, '#f59b53', true);
    p.px(tailX + 3, tailY - 20 + pose.flutter, '#ffcb78', true);
    // 后腿收在臀下，前爪在扑击时越过围巾探出。
    const ankleX = x - 5 + stride, toeY = 63 - Math.max(0, stride) - jump;
    p.ellipse(x - 8, y + 3, 6, 6, fur.slate);
    p.bezierRibbon([x - 7, y + 4], [x - 13, y + 10], [ankleX, toeY - 2], 4.6, 2.4, fur.ash);
    paw(p, ankleX, toeY, true);
    const foreX = x + 10 - stride + pose.slashAlpha * 9, foreY = 62 - jump - pose.slashAlpha * 11;
    p.bezierRibbon([x + 7, y], [x + 4, y + 8], [foreX, foreY - 2], 4.4, 2.2, fur.cream);
    paw(p, foreX, foreY, true);
    p.setPart(PART.BACK_ACC);
    const flutter = pose.flutter * 2;
    p.bezierRibbon([hx - 7, hy + 6], [x - 4, y - 5], [x - 15, y - 9 + flutter], 4.2, 1, '#b41139');
    p.bezierRibbon([hx - 7, hy + 5], [x - 5, y - 8], [x - 14, y - 11 + flutter], 2, 0.8, '#ff5242');
    p.setPart(PART.NECK_HEAD);
    ear(p, hx + 2, hy - 8, false);
    p.ellipse(hx, hy, 11, 9, fur.ash);
    p.poly([[hx - 9, hy - 3], [hx - 4, hy - 9], [hx + 3, hy - 8], [hx + 8, hy - 4], [hx + 10, hy], [hx + 17, hy + 2], [hx + 16, hy + 5], [hx + 4, hy + 8], [hx - 5, hy + 7]], fur.ginger);
    p.poly([[hx - 5, hy + 1], [hx + 1, hy + 2], [hx + 5, hy], [hx + 8, hy + 1], [hx + 12, hy], [hx + 16, hy + 3], [hx + 15, hy + 5], [hx + 6, hy + 7], [hx - 2, hy + 7], [hx - 6, hy + 4]], fur.cream);
    p.bezierRibbon([hx - 5, hy - 5], [hx + 2, hy - 9], [hx + 7, hy - 4], 2.6, 1, fur.ochre);
    ear(p, hx - 7, hy - 8, true);
    p.setPart(PART.FACE_FEATURES);
    if (pose.blink) p.line(hx + 2, hy, hx + 7, hy - 1, fur.night);
    else {
      p.ellipse(hx + 5, hy - 1, 3.2, 3.5, fur.night);
      p.hline(hx + 4, hy + 1, 3, '#bc5733');
      p.px(hx + 6, hy + 1, '#ffba47');
      p.hline(hx + 3, hy - 3, 2, '#fffafa');
    }
    p.ellipse(hx + 15, hy + 2, 2, 1.4, '#553144');
    p.px(hx + 14, hy + 1, '#ffaf9e');
    p.hline(hx + 8, hy + 5, 4, '#ab6d60');
    p.line(hx + 6, hy + 4, hx + 15, hy + 7, '#d2a18a');
    p.line(hx + 9, hy + 4, hx + 17, hy + 4, '#fce8bf');
    p.setPart(PART.APRON_WAIST);
    p.bezierRibbon([hx - 8, hy + 5], [hx - 3, hy + 11], [hx + 4, hy + 8], 3.4, 2.8, '#e4213b');
    p.ellipse(hx, hy + 11, 2.4, 2.8, '#c27918');
    p.line(hx - 2, hy + 11, hx + 2, hy + 11, '#ffc12f');
    p.hline(hx - 1, hy + 9, 3, '#fff5a8');
    p.px(hx, hy + 12, fur.night);
    if (pose.state === 'move' || pose.slashAlpha > 0) drawSparkStar64(p, tailX + 5, tailY - 14, 2, '#ffb354');
  },
};
