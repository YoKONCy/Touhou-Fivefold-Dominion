import { HD_RENDER_SCALE, SPRITE_PART as Part, type HdPixelPainter, type SpritePartId } from '../../../pixelEngine/rasterizer';
import type { RigPose } from '../../voxel/types';

// 画布两侧多留出挥剑和展翅的空间。所有坐标以原稿的两倍落笔，脚底仍在同一世界坐标。
export const paper = {
  width: 160, height: 144, originX: 80, originY: 132,
  renderScale: HD_RENDER_SCALE / 2,
  portraitCrop: { x: 12, y: 4, w: 136, h: 136 },
  draw: () => {},
};

export const ink = '#251d38';
export const gold = ['#4e2939', '#8e4741', '#c2743e', '#eeaa4c', '#ffdc7a', '#fff4c0'];
export const silk = ['#363154', '#565384', '#868cc0', '#b4c7ee', '#e2eeff', '#fffaf0'];
export const blue = ['#171839', '#212555', '#293986', '#355ac1', '#508ced', '#96dfff'];
export const red = ['#571736', '#9b2141', '#e13d52', '#ff9476'];
export const skin = ['#69334c', '#be6464', '#ee9181', '#ffc4a1', '#ffe0c2', '#fff2d5'];

export type Point = [number, number];

// 局部坐标系随关节转动，描边仍由战斗的整数像素画笔处理。
export function pen(p: HdPixelPainter, part: SpritePartId, x: number, y: number, angle = 0, mirror = 1) {
  p.setPart(part);
  const c = Math.cos(angle), s = Math.sin(angle);
  const to = (u: number, v: number): Point => [x + mirror * u * c - v * s, y + mirror * u * s + v * c];
  return {
    to,
    fill(color: string, ...path: number[]) {
      const pts: Point[] = [];
      for (let i = 0; i < path.length; i += 2) pts.push(to(path[i], path[i + 1]));
      p.poly(pts, color);
    },
    line(color: string, width: number, ...path: number[]) {
      for (let i = 2; i < path.length; i += 2) {
        p.line(...to(path[i - 2], path[i - 1]), ...to(path[i], path[i + 1]), color, width);
      }
    },
    arc(color: string, a: number, b: number, x1: number, y1: number, cx: number, cy: number, x2: number, y2: number) {
      p.bezierRibbon(to(x1, y1), to(cx, cy), to(x2, y2), a, b, color);
    },
    dot(color: string, u: number, v: number, glow = false) {
      p.px(...to(u, v), color, glow);
    },
    oval(color: string, u: number, v: number, rx: number, ry: number) {
      p.ellipse(...to(u, v), rx, ry, color);
    },
  };
}

export type Pen = ReturnType<typeof pen>;

export function gem(b: Pen, x: number, y: number, r: number, ruby = false) {
  const shades = ruby ? ['#831639', '#f34854', '#ffae76'] : ['#22366b', '#159acf', '#65f1ff'];
  const diamond = (color: string, d: number) => b.fill(color, x, y-d-1, x+d, y, x, y+d+1, x-d, y);
  diamond(gold[0], r+2);
  diamond(gold[4], r+1);
  diamond(shades[0], r);
  b.fill(shades[1], x, y-r, x+r-1, y, x, y+r, x-r+1, y);
  b.line(shades[2], 1, x-r+1, y, x, y+r-1, x+r-1, y);
  b.dot('#fffdf5', x, y-1, true);
}

export function star(b: Pen, x: number, y: number, length: number, tint = gold[4]) {
  b.fill(tint, x, y-length, x+1, y-1, x+length*0.7, y, x+1, y+1,
    x, y+length, x-1, y+1, x-length*0.7, y, x-1, y-1);
  b.dot('#fffef0', x, y, true);
}

// 用明暗块划分眉骨、鼻尖、脸颊，近眼比远眼宽两笔。眼睑随姿态收紧。
export function face(p: HdPixelPainter, pose: RigPose, x: number, y: number, gentle: boolean) {
  const b = pen(p, Part.NECK_HEAD, x, y);
  b.fill(skin[0], -15,-7, 11,-10, 15,-3, 14,7, 10,13, 4,16, 1,16, -9,12, -15,6);
  b.fill(skin[2], -13,-6, 11,-9, 14,-2, 13,7, 10,12, 4,15, 2,15, -8,11, -13,5);
  b.fill(skin[4], -10,-2, 10,-6, 13,0, 13,7, 9,12, 4,14, 1,14, -7,10, -10,6);
  b.fill(skin[3], -10,-4, 10,-6, 13,-1, 10,0, 8,-2, 3,1, -2,-2, -5,0, -8,0, -8,6, -11,5);
  b.oval(skin[2], -12, 5, 3, 4);
  b.oval(skin[4], -12, 5, 2, 3);
  b.line(skin[1], 1, -13,4, -12,4, -11,6);
  p.setPart(Part.FACE_FEATURES);
  const closed = pose.expr === 'hurt' || pose.blink;
  const focus = pose.expr === 'focus';
  const brow = gentle ? '#935c6e' : '#683451';
  b.line(brow, 1, -7, -2, -4, -2, 0, focus ? 0 : -1);
  b.line(brow, 1, 7, focus ? 0 : -1, 10, -3, 12,-3);
  b.line('#f89989', 1, -8,7, -5,7);
  b.line('#f89989', 1, 11,6, 12,6);
  if (closed) {
    b.line(ink, 1, -8,3, -5,5, 0,4);
    b.line(ink, 1, 7,4, 10,4, 12,2);
  } else {
    const colors = { k: '#261932', h: '#603355', b: '#283774', u: '#2067c1', l: '#65dfff',
      s: '#fff9e8', w: '#ffffff', m: '#aa7983' };
    const near = [
      'hkkkkkkh.', '.kkbbbkkh', '.swkkkbb.', '.swkkkub.', '.ssbuulb.', '..mulllm.', '...mhhm..',
    ];
    const far = [
      '.hkkkkh', 'hkbbkk.', 'swkkkb.', 'sbkkub.', '.buulb.', '.mllm..', '..hm...',
    ];
    const eyeY = y + 1;
    p.stamp(x-8, eyeY, near, colors);
    p.stamp(x+6, eyeY-1, far, colors);
    if (focus) {
      b.line(skin[3], 1, -4,eyeY-y, -1,eyeY-y);
      b.line(ink, 1, -7,eyeY-y, 0,eyeY-y+1);
      b.line(ink, 1, 6,eyeY-y, 11,eyeY-y-1);
    } else {
      b.dot('#ffffff',-4,3);
      b.dot('#ffffff',9,2);
      b.dot('#b3faff',-3,6);
      b.dot('#b3faff',9,5);
      b.dot(brow,-8,0);
    }
  }
  b.dot('#df8c79', 5, 7);
  b.line('#a54558', 1, 2,10, 5,10);
  if (gentle && !focus) b.dot('#c76564', 6, 9);
  b.dot(skin[5], 4, 11);
}

export function hand(p: HdPixelPainter, x: number, y: number, angle = 0) {
  const b = pen(p, Part.WEAPON, x, y, angle);
  b.fill(skin[0], -5,-2, -2,-5, 3,-5, 5,-2, 5,2, 1,5, -3,4, -5,2);
  b.fill(skin[2], -4,-2, 0,-4, 3,-4, 4,1, 1,4, -3,3);
  b.fill(skin[4], -4,-2, -1,-4, 2,-4, 4,-1, 3,1, 0,2, -3,1);
  b.line(skin[1], 1, 0,-2, 3,0);
  b.line(skin[5], 1, -3,-2, 0,-4);
  b.line(skin[3], 1, 0,1, 2,2);
}
