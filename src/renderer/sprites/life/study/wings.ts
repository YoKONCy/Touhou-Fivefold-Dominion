import { SPRITE_PART, type HdPixelPainter, type SpritePartId } from '../../../pixelEngine/rasterizer';
import { gold, pen, type Pen } from './materials';

// 飞羽由翼根向外逐片覆盖，羽轴在迎光侧。远翼压暗一级，和前排白羽分开。
const sun = ['#403455', '#6365a1', '#8da9db', '#bdddfa', '#edf6ff', '#fffddd'];
const shade = ['#31294e', '#4c5187', '#637fbc', '#89a7db', '#b8d1f5', '#d9ebff'];

function feather(a: Pen, colors: string[], x: number, y: number, tx: number, ty: number, width: number, warm = false) {
  const dx = tx-x, dy = ty-y, d = Math.hypot(dx,dy);
  const nx = -dy/d*width, ny = dx/d*width;
  const ox = (t: number, n: number) => x+dx*t+nx*n;
  const oy = (t: number, n: number) => y+dy*t+ny*n;
  const shape = (color: string, ...points: number[]) => {
    for (let i=0; i<points.length; i+=2) {
      const t = points[i], n = points[i+1];
      points[i] = ox(t,n);
      points[i+1] = oy(t,n);
    }
    a.fill(color,...points);
  };
  shape(colors[0], -0.14,0.1, 0,-0.41, 0.42,-0.21, 0.77,0.02, 1.03,-0.05,
    0.93,0.37, 0.68,0.72, 0.28,0.75, 0,0.5);
  shape(warm ? gold[2] : colors[2], 0,-0.28, 0.54,-0.08, 1,0, 0.88,0.34, 0.65,0.6, 0.29,0.62, 0,0.39);
  shape(warm ? gold[4] : colors[4], 0.16,-0.18, 0.62,0.09, 0.99,0.02, 0.77,0.35, 0.49,0.46, 0.23,0.26);
  shape(warm ? gold[5] : colors[5], 0.42,0, 0.7,0.12, 0.96,0.04, 0.73,0.24);
  if (d>18) a.line(warm ? gold[3] : colors[3],1,ox(0.16,0.17),oy(0.16,0.17),ox(0.72,0.3),oy(0.72,0.3));
}

export function wing(p: HdPixelPainter, x: number, y: number, dir: 1 | -1, size: number,
                     angle: number, far: boolean, trim: boolean, part: SpritePartId = SPRITE_PART.BACK_ACC) {
  const a = pen(p,part,x,y,angle*dir,dir);
  const palette = far ? shade : sun;
  const shape = (color: string, ...path: number[]) => a.fill(color,...path.map(v => v*size));
  const plume = (u: number, v: number, tx: number, ty: number, w: number, warm = false) =>
    feather(a,palette,u*size,v*size,tx*size,ty*size,w*size,warm);
  shape(palette[0], -3,2, 3,-9, 15,-21, 28,-25, 44,-29, 50,-12, 37,2, 18,8, 6,7);
  shape(palette[2], 0,2, 8,-12, 22,-22, 42,-27, 43,-9, 30,3, 15,6);
  // 长羽末端向上反钩，最下方的短羽分束下垂。
  plume(25,-20, 54,-48,10,trim);
  plume(28,-19, 59,-38,10);
  plume(30,-16, 60,-28,10);
  plume(30,-12, 59,-18,10);
  plume(29,-9, 55,-9,10);
  plume(26,-6, 49,-1,10);
  plume(20,-4, 40,5,9,trim);
  plume(15,-3, 31,9,9);
  plume(10,-3, 22,11,8);
  plume(7,-2, 13,10,7);
  plume(18,-17, 40,-26,9);
  plume(18,-13, 43,-18,9);
  plume(17,-11, 43,-10,10);
  plume(15,-9, 39,-4,9);
  plume(11,-7, 32,1,8);
  plume(6,-6, 22,5,8);
  shape(palette[1], -2,1, 3,-11, 14,-21, 31,-26, 25,-18, 19,-10, 20,-6, 13,-8, 9,0);
  shape(palette[4], -1,-1, 4,-10, 14,-20, 34,-27, 30,-22, 21,-18, 13,-11, 7,-3);
  plume(6,-6, 24,-16,8);
  plume(3,-4, 22,-9,8);
  plume(1,-2, 16,-2,7);
  if (trim) {
    shape(gold[1], -3,-1, 2,-12, 13,-22, 29,-26, 38,-30, 32,-23, 15,-17, 7,-8, 2,3);
    shape(gold[3], -2,-2, 3,-12, 13,-21, 29,-25, 37,-29, 30,-23, 15,-18, 6,-9, 1,2);
    a.line(gold[5],1,2*size,-9*size,13*size,-21*size,27*size,-25*size);
  }
}
