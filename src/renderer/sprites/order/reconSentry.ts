import { SPRITE_PART as PART, type HdPixelPainter } from '../../hdPixelEngine';
import type { SpriteRigSpec } from '../../voxelSprites';
import { HD_BASE } from './helpers';
import { alloy as c, drawOptic } from './techBrigade';

function drawOutrigger(p: HdPixelPainter, rootX: number, rootY: number, footX: number, footY: number, near: boolean) {
  const side = footX < rootX ? -1 : 1;
  const kneeX = rootX + (footX - rootX) * 0.78, kneeY = footY - 11;
  p.line(rootX, rootY, kneeX, kneeY, c.iron, 5);
  p.line(rootX - 1, rootY - 2, kneeX, kneeY - 2, near ? c.silver : c.rim, 3);
  p.line(kneeX, kneeY, footX, footY - 1, c.steel, 4);
  p.line(kneeX, kneeY + 1, footX, footY - 2, near ? c.white : c.rim);
  p.poly([[kneeX - 3, kneeY - 3], [kneeX + 2, kneeY - 4], [kneeX + 4, kneeY], [kneeX, kneeY + 4], [kneeX - 3, kneeY + 2]], near ? c.rim : c.steelBlue);
  p.hline(kneeX - 1, kneeY - 1, 2, near ? c.green : c.silver);
  p.poly([[footX - 3, footY - 3], [footX + 2, footY - 3], [footX + 5 * side, footY], [footX + 5 * side, footY + 2], [footX - 3 * side, footY + 2]], c.iron);
  p.hline(footX - 2, footY - 1, 5, near ? c.rim : c.steel);
}

function drawScanner(p: HdPixelPainter, x: number, y: number, sweep: number) {
  // 碟面斜向镜头，支撑杆沿曲面汇入馈源，扫描时由宽面转成侧面。
  const width = 11 + sweep * 2, angle = -0.42 + sweep * 0.12;
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const dish = (u: number, v: number): [number, number] => [x + u * cos - v * sin, y + u * sin + v * cos];
  p.line(x + 3, y + 3, x + 8, y + 15, c.iron, 4);
  p.line(x + 4, y + 4, x + 8, y + 12, c.rim, 2);
  p.poly([dish(-width, -1), dish(-6, 6), dish(1, 8), dish(8, 5), dish(width, 0), dish(6, -3), dish(-5, -3)], c.steelBlue);
  p.poly([dish(-width + 1, -1), dish(-6, 3), dish(0, 5), dish(7, 3), dish(width - 1, 0), dish(4, -3), dish(-5, -3)], c.silver);
  p.line(...dish(-width, -1), ...dish(-4, -3), c.white);
  p.line(...dish(-4, -3), ...dish(5, -3), c.white);
  for (const dx of [-7, 0, 7]) p.line(...dish(dx, -2), ...dish(0, 4), c.rim);
  p.line(...dish(-width + 2, 0), ...dish(0, -7), c.steelBlue);
  p.line(...dish(0, -7), ...dish(8, 0), c.rim);
  p.line(...dish(0, 4), ...dish(0, -7), c.cobalt, 2);
  p.ellipse(...dish(0, -7), 1.7, 1.4, c.green);
}

export const sentryRig: SpriteRigSpec = {
  ...HD_BASE, backdropTop: '#182432', backdropBottom: '#354352', backdropGlow: c.rim,
  avatarCrop: { x: 6, y: 13, size: 49 }, portraitCrop: { x: 1, y: 8, w: 62, h: 59 },
  hdDraw(p, pose) {
    const firing = pose.state === 'attack', walking = pose.state === 'move';
    const x = 28 + Math.round(pose.leanX * 0.5);
    const y = 40 + Math.round(pose.breathY * 0.55 - pose.stepLift * 0.5) + (firing && pose.frame === 1 ? 2 : 0);
    const step = walking ? Math.round(3 * pose.stride) : 0;
    p.setPart(PART.LEGS);
    drawOutrigger(p, x + 2, y + 4, x + 9 - step, 52 - Math.max(0, step), false);
    p.ellipse(x, y + 5, 10, 5, c.iron);
    p.ellipse(x, y + 4, 10, 3, c.steel);
    drawOutrigger(p, x - 5, y + 4, x - 18 + step, 60 + Math.min(0, step), true);
    drawOutrigger(p, x + 4, y + 5, x + 16 - step, 63 - Math.max(0, step), true);

    p.setPart(PART.BACK_ACC);
    drawScanner(p, x - 8, y - 17, pose.flutter);
    // 转台与炮塔分层，侧面露出六发弹盒和同轴光学瞄具。
    p.setPart(PART.TORSO);
    p.ellipse(x, y + 3, 12, 4, c.steel);
    p.hline(x - 6, y + 5, 12, c.rim);
    p.poly([[x - 16, y - 6], [x - 11, y - 13], [x + 5, y - 14], [x + 14, y - 8], [x + 12, y + 1], [x + 3, y + 4], [x - 11, y + 2]], c.iron);
    p.poly([[x - 15, y - 7], [x - 10, y - 12], [x + 4, y - 13], [x + 11, y - 9], [x + 5, y - 6], [x - 9, y - 5]], c.silver);
    // 银色炮塔的斜肩带一条蓝色识别纹。
    p.poly([[x - 14, y - 7], [x - 10, y - 12], [x - 4, y - 12], [x - 8, y - 6]], c.rim);
    p.line(x - 11, y - 7, x - 7, y - 11, c.cobalt, 2);
    p.line(x - 3, y - 12, x + 3, y - 12, c.white);
    p.poly([[x - 13, y - 6], [x + 4, y - 6], [x + 1, y + 1], [x - 9, y]], c.rim);
    p.line(x - 8, y - 5, x - 4, y - 5, c.silver);
    p.stamp(x - 12, y - 4, ['.ssssss.', 'nngngngn', '.gngngn.', '..nnnn..'], { s: c.steel, n: c.iron, g: c.rim });

    p.setPart(PART.WEAPON);
    const gun = x + (firing ? [0, -4, -2, 0][pose.frame] : 0);
    p.rect(gun + 7, y - 9, 18, 6, c.iron);
    p.hline(gun + 10, y - 8, 14, c.silver);
    p.hline(gun + 10, y - 5, 14, c.steel);
    p.poly([[gun + 20, y - 10], [gun + 27, y - 10], [gun + 28, y - 8], [gun + 27, y - 3], [gun + 21, y - 3]], c.rim);
    p.hline(gun + 21, y - 10, 6, c.silver);
    p.vline(gun + 26, y - 8, 4, c.iron);
    p.ellipse(x + 6, y - 6, 6, 6, c.steelBlue);
    p.ellipse(x + 6, y - 7, 5, 4, c.silver);
    drawOptic(p, x + 7, y - 7, 2.7);
    if (firing && pose.frame === 1) {
      p.setPart(PART.GLOW_FX);
      p.stamp(gun + 28, y - 12, ['..g.....', '.gg.....', 'gggg.g..', 'gwwgggg.', 'gwwwwggg', '.gggg...', '..g.g...'], { g: '#ffc564', w: '#fff8dd' }, new Set(['g', 'w']));
    }
  },
};
