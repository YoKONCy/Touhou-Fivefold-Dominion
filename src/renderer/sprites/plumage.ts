import { SPRITE_PART, type HdPixelPainter } from '../hdPixelEngine';
import type { RigPose } from '../voxelSprites';

export type Point = [number, number];
export type FeatherColors = readonly [shadow: string, vane: string, light: string];

// 羽轴有弧度，两侧羽片宽度不一。亮面收在羽梢之前，保留能读出层次的深色尖端。
export function feather(p: HdPixelPainter, root: Point, tip: Point, width: number, bend: number, colors: FeatherColors) {
  const dx = tip[0] - root[0], dy = tip[1] - root[1];
  const length = Math.hypot(dx, dy) || 1;
  const nx = -dy / length, ny = dx / length;
  const at = (t: number, offset: number): Point => {
    const n = 4 * t * (1 - t) * bend + offset;
    return [root[0] + dx * t + nx * n, root[1] + dy * t + ny * n];
  };
  const [shade, vane, light] = colors;
  p.poly([root, at(.25, -width * .78), at(.59, -width), at(.84, -width * .51), tip,
    at(.71, width * .66), at(.39, width * .85), at(.12, width * .48)], shade);
  p.poly([root, at(.28, -width * .61), at(.59, -width * .80), at(.91, -width * .19),
    at(.77, width * .16), at(.42, width * .46), at(.13, width * .21)], vane);
  p.poly([at(.12, 0), at(.30, -width * .45), at(.57, -width * .56), at(.77, -width * .27),
  at(.47, -width * .16)], light);
}

export interface WingShape {
  wrist: Point;
  tips: Point[];
}

export function wingBeat(pose: RigPose): number {
  if (pose.state === 'move') return [-2, 9, 22, 7][pose.frame];
  if (pose.state === 'attack') return [-2, 20, 13, 4][pose.frame];
  return pose.flutter * 2;
}

export function wingFold(pose: RigPose): number {
  if (pose.state === 'move') return [0.24, 0, 0.05, 0.38][pose.frame];
  if (pose.state === 'attack') return [0.32, 0, 0.19, 0.08][pose.frame];
  return 0;
}

// 翼根随肩，腕和羽尖沿展向依次加大振幅。每个鸟种单独指定腕位和扇面外缘。
export function flightWing(p: HdPixelPainter, shoulder: Point, span: number, rise: number, beat: number, fold: number,
  shape: WingShape, primaries: FeatherColors, coverts: FeatherColors, shoulderFeathers: FeatherColors,
  outerPrimaries = primaries) {
  // 回翅时只收拢腕以外的飞羽，翼根始终贴肩。
  const [wx, wy] = shape.wrist;
  const at = (x: number, y: number): Point =>
    [shoulder[0] + span * (x - fold * Math.max(0, x - wx)), shoulder[1] + rise * y + beat * x / 28];
  const wrist = at(wx, wy);
  const elbow = at(wx * .54, wy * .63 + 1);
  p.setPart(SPRITE_PART.BACK_ACC);
  p.poly([shoulder, elbow, wrist, at(wx + 3, wy + 5), at(wx * .58, wy + 15), at(1, 9)], primaries[0]);
  for (let i = shape.tips.length - 1; i >= 0; i--) {
    const t = i / (shape.tips.length - 1);
    const [x, y] = shape.tips[i];
    feather(p, at(wx * (1 - .65 * t), wy * (1 - .55 * t) + 3), at(x, y),
      Math.abs(span) * (2.8 + t * 1.1), Math.sign(span) * (2 - t), i < 2 ? outerPrimaries : primaries);
  }
  for (let i = 0; i < 4; i++) {
    const t = i / 4;
    feather(p, at(wx * t, wy * t), at(5 + wx * t, 12 + (wy - 4) * t),
      3.6 * Math.abs(span), Math.sign(span) * 1.4, coverts);
  }
  feather(p, shoulder, wrist, 3.5 * Math.abs(span), Math.sign(span) * -1.5, shoulderFeathers);
}

export function eagleFoot(p: HdPixelPainter, x: number, y: number, extended: number, rear: boolean) {
  p.setPart(SPRITE_PART.LEGS);
  const footX = x + extended, footY = y + 6 - extended * .4;
  p.bezierRibbon([x, y], [x - 1, y + 5], [footX, footY], 3.6, 2.5, rear ? '#965519' : '#d9881f');
  p.stamp(Math.round(footX) - 3, Math.round(footY) - 1, [
    '...aaa...', '..abbaa..', '.aba.abaa', 'as.aas..a', 's..as...s', '...s...s.',
  ], { a: rear ? '#aa671a' : '#f1b128', b: rear ? '#e9a738' : '#ffea95', s: '#373149' });
}
