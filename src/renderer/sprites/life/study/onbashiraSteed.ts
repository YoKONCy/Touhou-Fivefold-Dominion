import { SPRITE_PART as Part, type HdPixelPainter } from '../../../pixelEngine/rasterizer';
import type { RigPose, SpriteRigSpec } from '../../voxel/types';
import { blue as b, gem, gold as g, ink, paper, pen, red, silk as w, star, type Point } from './materials';
import { wing } from './wings';

function tail(p: HdPixelPainter, x: number, y: number, f: number) {
  const a = pen(p,Part.BACK_ACC,x,y, f*0.14);
  a.fill(w[0], 5,1, -5,-2, -14,2, -21,12, -25,24, -31,31, -37,31,
    -30,35, -22,32, -17,27, -18,34, -22,40, -13,35, -7,26, -6,15, 2,11);
  a.fill(w[2], 4,1, -6,0, -13,4, -19,12, -24,24, -29,31, -34,32,
    -27,33, -20,28, -14,19, -14,29, -19,37, -12,32, -9,24, -5,11, 4,8);
  a.arc(w[4],7,0, 0,4, -12,3, -23,25);
  a.arc(w[3],4,0, -8,6, -19,33, -33,31);
  a.arc(w[3],4,0, -6,10, -11,33, -18,35);
  a.arc(w[5],2,0, 2,2, -11,-2, -24,23);
  a.arc(w[5],1,1, -10,11, -17,27, -26,30);
  a.arc(w[1],2,0, -10,14, -13,23, -21,29);
  a.arc(w[3],2,0, -10,3, -24,6, -28,22);
}

// 前膝朝前折起，后肢从膝关节先向后收至飞节，再到球节和蹄冠。
function leg(p: HdPixelPainter, near: boolean, front: boolean, root: Point, joint: Point, foot: Point) {
  const a = pen(p,Part.LEGS,...root);
  const u = joint[0]-root[0], v = joint[1]-root[1], tx = foot[0]-root[0], ty = foot[1]-root[1];
  const base = near ? w[4] : w[2], light = near ? w[5] : w[3], shade = near ? w[2] : w[1];
  const knee = front ? u*0.55+1 : u*0.23+5;
  a.arc(w[0],front ? 16 : 23,10, 0,0, knee,6, u,v);
  a.arc(shade,front ? 14 : 20,8, 0,-1, knee,6, u,v);
  a.arc(base,front ? 10 : 16,5, 2,0, knee+2,6, u+1,v);
  a.arc(light,front ? 5 : 8,2, 3,1, knee+4,7, u+2,v-2);
  a.line(w[0],8, u,v, tx,ty-7);
  a.line(shade,6, u,v, tx,ty-6);
  a.line(base,4, u+1,v, tx+1,ty-7);
  a.line(light,2, u+2,v+1, tx+2,ty-8);
  a.oval(shade, u,v,4,3.5);
  a.oval(base, u+1,v-1,3,2.5);
  a.arc(light, 2,0, u-1,v-4, u+3,v-1, u+3,v+1);
  if (near && front) {
    a.line(g[1],3, u-6,v+4, u,v+5, u+3,v+7);
    a.line(g[4],2, u-6,v+3, u,v+4, u+3,v+6);
    a.line(g[5],1, u-2,v+3, u,v+3);
  }
  a.fill(w[0], tx-5,ty-11, tx+4,ty-11, tx+5,ty-6, tx+9,ty-2, tx+8,ty+1, tx-4,ty+1);
  a.fill(g[1], tx-4,ty-10, tx+3,ty-10, tx+4,ty-5, tx+7,ty-2, tx-3,ty-2);
  a.fill(g[3], tx-2,ty-10, tx+2,ty-10, tx+3,ty-5, tx+6,ty-3, tx-2,ty-3);
  a.line(g[4],2, tx-4,ty-10, tx+1,ty-9, tx+4,ty-11);
  a.line(g[5],1, tx,ty-9, tx+3,ty-5);
  a.line(ink,2, tx-3,ty, tx+7,ty);
}

function body(p: HdPixelPainter, x: number, y: number, shift: number) {
  const a = pen(p,Part.PETTICOAT,x,y,shift);
  a.fill(w[0], -38,-1, -33,-10, -25,-14, 1,-10, 20,-16, 31,-8, 32,4, 28,12,
    20,16, 13,13, 3,16, -9,16, -25,13, -35,10);
  a.fill(w[2], -37,0, -31,-10, -25,-13, 4,-8, 22,-14, 30,-7, 31,5, 27,11,
    21,14, 13,11, 2,15, -17,13, -30,9, -35,8);
  a.oval(w[4],-22,-1,14,12);
  a.oval(w[5],-24,-4,10,7);
  a.oval(w[4],20,0,11,12);
  a.arc(w[5],8,1, 21,7, 31,2, 23,-12);
  a.arc(w[3],6,1, -23,5, -9,14, 12,8);
  a.arc(w[3],4,1, -21,4, -25,9, -32,13);
  a.arc(w[5],3,0, -31,2, -27,7, -22,9);
  a.line(g[0],5, -33,-9, -23,4, -7,9);
  a.line(g[3],3, -33,-9, -23,4, -7,9);
  a.line(g[5],1, -32,-10, -22,3, -7,8);
  a.oval(g[1],-25,1,4,4);
  a.oval(g[4],-25,1,3,3);
  a.oval(g[2],-25,1,1,1);
  // 绣边鞍毯搭在马背上，末端让出前腿。
  a.fill(ink, -21,-13, 13,-15, 18,2, 2,15, -14,17, -27,9, -23,0);
  a.fill(b[2], -20,-12, 14,-12, 16,1, 1,13, -13,16, -25,9);
  a.fill(b[3], -17,-9, -5,0, -9,12, -16,11, -22,7);
  a.fill(b[4], -14,-9, -10,-3, -18,8, -21,6);
  a.line(g[2],3, -22,-3, -25,8, -13,15, -2,13, 15,2);
  a.line(g[4],2, -23,-4, -26,8, -13,14, -3,12, 13,1);
  a.line(g[5],1, -22,8, -13,13, -6,12);
  star(a,-15,5,5);
  a.line(g[3],1, -20,1, -13,7, -9,3);
  a.line(red[0],6, -16,-12, 6,-10, 12,-16);
  a.line(red[2],2, -16,-14, 7,-12, 12,-17);
}

function neck(p: HdPixelPainter, x: number, y: number, pitch: number) {
  const a = pen(p,Part.SKIRT,x,y,pitch);
  a.fill(w[0], -8,-5, 1,-16, 11,-27, 20,-34, 29,-34, 39,-26, 37,-16,
    30,-14, 28,-7, 26,5, 21,15, 13,21, 2,18, -5,13);
  a.fill(w[2], -6,-5, 4,-17, 14,-27, 23,-33, 29,-32, 37,-25, 36,-17,
    29,-14, 26,-6, 24,6, 17,16, 10,19, 1,15);
  a.fill(w[4], 0,-7, 12,-21, 23,-28, 29,-24, 20,-6, 23,-2, 22,8, 15,17, 7,17);
  a.arc(w[5],9,1, 11,10, 21,-6, 21,-18);
  a.arc(w[3],2,0, 10,8, 17,7, 19,0);
  a.arc(w[3],4,0, 15,14, 19,16, 26,12);
  a.arc(w[5],2,0, 15,13, 19,15, 23,12);
  // 马鬃沿着颈部弧线向后翻。
  a.arc(b[1],13,5, 22,-30, 8,-30, -6,-8);
  a.arc(b[3],10,2, 21,-31, 7,-29, -8,-10);
  a.arc(w[3],6,0, 20,-32, 10,-32, -4,-13);
  for (let i=0; i<4; i++) {
    const u = 17-i*5, v = -30+i*6;
    a.arc(b[1],7,0, u,v, u-5,v+11, u-16,v+10);
    a.arc(b[4],5,0, u,v, u-5,v+9, u-16,v+9);
    a.arc(b[5],2,0, u,v-1, u-7,v+9, u-15,v+9);
    a.arc(w[5],1,1, u-2,v-2, u-6,v+4, u-9,v+5);
  }
  a.arc(b[2],6,0, 14,-23, 11,-9, 2,-7);
  a.arc(b[4],4,1, 15,-23, 9,-10, 1,-10);
  a.arc(b[5],2,1, 14,-23, 10,-13, 6,-13);
  a.arc(w[5],2,0, 18,-20, 9,-4, 19,-5);
  a.fill(g[0], -5,-10, 1,-12, 15,-3, 25,-2, 25,4, 19,11, 5,8, -3,2);
  a.fill(b[2], -3,-8, 0,-10, 15,-2, 24,-1, 22,5, 16,9, 6,6);
  a.line(g[3],2, -3,-11, 15,-3, 24,-2);
  a.line(g[5],1, 0,-11, 15,-4, 24,-3);
  a.line(g[4],2, -1,0, 4,5, 16,9, 21,6);
  gem(a, 16,3,3);
  a.line(g[1],2, 16,8, 15,14);
  a.line(g[4],1, 17,8, 16,13);
}

function bridle(p: HdPixelPainter, x: number, y: number, pitch: number) {
  const a = pen(p,Part.APRON_WAIST,x,y,pitch);
  a.fill(w[0], -9,-5, -11,-17, -4,-13, -1,-8, 4,-10, 5,-17, 10,-14, 10,-6,
    15,-1, 17,5, 25,13, 26,17, 22,22, 16,21, 12,18, 4,15, -3,16, -9,11, -11,3);
  a.fill(w[3], -8,-4, -10,-14, -5,-11, 0,-5, 3,-5, 7,-14, 8,-5, 14,1, 16,7,
    24,13, 24,17, 21,20, 17,19, 8,14, 1,15, -6,13, -9,6);
  a.fill(w[5], -7,-6, -3,-4, 7,-5, 13,2, 15,8, 23,13, 21,17, 17,17, 8,12,
    2,13, -4,10, -6,6);
  a.fill('#ce8790', -9,-13, -5,-10, -5,-6);
  a.fill(w[2], 16,11, 22,12, 25,16, 21,21, 17,20, 13,15);
  a.fill(w[4], 17,11, 22,12, 24,15, 22,18, 18,18, 15,15);
  a.oval(ink,22,15,1.3,1);
  a.line(w[0],1, 16,18, 19,18, 22,20);
  a.line(g[0],3, -6,-5, -4,8, 13,14, 16,10);
  a.line(g[2],1, -6,-5, -4,8, 13,14, 16,10);
  a.line(g[0],4, 10,15, 16,9, 19,10);
  a.line(g[3],2, 11,15, 16,9, 19,10);
  a.line(g[5],1, 14,11, 17,9);
  a.oval(g[0], -4,8,3,3);
  a.oval(g[3], -4,8,2,2);
  a.dot(g[5],-5,7);
  a.oval(g[0], 11,15,3,3);
  a.oval(g[4], 11,15,2,2);
  a.dot(g[0],11,15);
  a.line(w[1],2, 3,4, 8,3, 10,4);
  a.oval(ink,7,5,2,2);
  a.dot(b[4],7,6);
  a.dot('#ffffff',8,4);
  a.arc(b[3],6,0, 1,-6, -6,-3, -9,4);
  a.arc(b[5],4,1, 0,-7, -5,-6, -9,1);
  a.fill(g[0], -5,-8, 5,-10, 13,-6, 18,3, 16,8, 11,1, 3,-1);
  a.fill(g[3], -3,-7, 5,-9, 12,-5, 17,3, 16,6, 11,0, 3,-2);
  a.line(g[5],2, 0,-7, 5,-8, 12,-4, 15,0);
  gem(a,8,-5,2);
}

function helmet(p: HdPixelPainter, x: number, y: number, wind: number) {
  const a = pen(p,Part.HEADWEAR,x,y);
  const f = wind*3;
  a.arc(b[0],8,2, 0,-11, -16,-32, -36,-6+f);
  a.arc(b[3],6,0, -2,-12, -15,-30, -36,-6+f);
  a.arc(b[5],2,0, -3,-15, -17,-27, -33,-10+f);
  a.arc(b[1],12,0, -6,-15, -21,-16, -29,-3+f);
  a.arc(b[3],9,0, -7,-16, -20,-18, -32,-4+f);
  a.arc(b[4],3,0, -9,-18, -22,-19, -28,-7+f);
  a.arc(b[4],2,0, -9,-13, -24,-9, -25,-1+f);
  a.arc(b[5],1,1, -7,-19, -21,-20, -28,-12+f);
  a.arc(b[1],8,0,-19,-14, -26,-6, -39,-8+f);
  a.arc(b[3],6,0,-19,-15, -28,-6, -39,-9+f);
  a.arc(b[4],3,0,-18,-17, -23,-9, -36,-9+f);
  a.arc(b[2],5,0,-17,-13, -27,0, -37,-3+f);
  a.arc(b[4],1,0,-17,-15, -28,1, -37,-4+f);
  a.arc(b[5],1,0,-11,-18, -18,-22, -24,-15+f);
  a.line(g[1],7, -1,-10, -5,-16);
  a.line(g[4],4, 0,-11, -4,-16);
  a.oval(g[0],0,0,14,14);
  a.oval(g[2],0,-2,13,12);
  a.oval(g[3],1,-3,12,10);
  a.fill(g[1], -11,-5, -3,-3, 4,3, 12,5, 6,13, -2,14, -10,8);
  a.fill(g[4], -9,-7, -4,-12, 4,-12, 10,-8, 13,-3, 1,-7);
  a.line(g[5],2, -8,-8, -3,-12, 4,-12, 8,-10);
  a.line(g[1],2, -3,-13, 3,-10, 8,-6, 11,0);
  a.line(g[5],1, -3,-14, 4,-11, 8,-7, 11,-2);
  a.fill(b[0], -5,-4, 9,-3, 14,-1, 13,5, 0,3);
  a.line('#118ec9',3, -1,-1, 11,1);
  a.line('#8efaff',1, 1,-1, 11,1);
  a.dot('#e7ffff',8,0,true);
  a.fill(g[0], -5,0, 6,3, 13,4, 10,11, 5,15, -4,10);
  a.fill(g[3], -4,2, 6,4, 12,5, 9,10, 5,13, -3,9);
  a.fill(g[4], -1,3, 8,5, 6,12, 4,11);
  a.line(g[5],1, 7,4, 6,12);
  for (let i=0; i<3; i++) a.line(g[1],1, 0+i*2,5+i, 0+i*2,7+i);
  a.fill(g[0], -9,2, -18,-5, -22,-18, -14,-12, -8,-6, -6,0);
  a.fill(w[3], -9,1, -17,-6, -21,-16, -10,-8);
  a.fill(w[5], -11,-3, -19,-14, -11,-8);
  a.line(g[4],2, -9,-1, -13,-9, -20,-15);
  a.line(w[5],2, -10,2, -16,-2, -19,-7);
  a.line(g[2],2, -9,5, -16,1);
  a.oval(g[0],-8,1,5,5);
  a.oval(g[3],-8,1,4,4);
  a.oval(g[5],-8,1,2,2);
  a.oval(g[1],-8,1,1,1);
}

function knight(p: HdPixelPainter, x: number, y: number, pose: RigPose) {
  const a = pen(p,Part.TORSO,x,y,pose.leanX*0.033);
  a.fill(ink, -14,-12, 0,-18, 16,-11, 14,12, 23,23, 7,27, -14,21, -23,24, -19,4);
  a.fill(b[2], -13,-11, 2,-16, 15,-11, 12,12, 21,22, 10,24, -9,17, -21,22, -16,2);
  a.fill(b[3], -14,1, -7,13, -20,21);
  a.line(g[4],2, -9,16, -21,22, -18,12);
  a.fill(g[0], -12,-11, 0,-18, 15,-12, 17,-4, 13,3, 11,11, -10,9);
  a.fill(g[2], -11,-11, 0,-17, 14,-11, 16,-4, 12,2, 9,9, -8,8);
  a.fill(g[4], -5,-12, 12,-9, 15,-4, 10,0, 2,-3);
  a.line(g[5],2, 1,-9, 7,-6, 14,-5);
  a.line(g[1],2, -6,-4, 8,1, 15,-1);
  a.line(g[4],2, -6,-2, 7,3, 13,1);
  a.line(g[0],6, -10,6, 10,7);
  a.line(red[1],3, -10,5, 10,6);
  a.fill(g[0], -10,11, 6,12, 18,20, 20,26, 11,40, 14,46, -4,45, 1,29, -12,22);
  a.fill(g[2], -9,12, 5,13, 17,20, 18,25, 9,39, 11,44, -2,43, 3,28, -10,21);
  a.fill(b[3], -9,11, 6,13, 14,19, 6,22, -5,17, -14,24, -14,19);
  a.line(g[4],2, -13,22, -5,16, 5,22);
  a.fill(g[4], -1,21, 14,19, 19,25, 13,31, 4,27);
  a.fill(g[2], 1,22, 10,20, 15,23, 7,26);
  a.line(g[5],2, 6,20, 14,20, 18,24);
  a.line(g[1],2, 3,24, 10,26, 16,22);
  a.line(g[5],1, 6,24, 10,25, 15,22);
  a.line(g[1],1, 8,19, 11,23, 11,25);
  a.line(g[0],2, 2,26, 11,31, 18,27);
  a.fill(g[4], 7,30, 12,32, 8,40, 4,40);
  a.line(g[5],1, 8,33, 5,39);
  a.fill(g[0], -2,39, 9,39, 18,46, 16,48, -3,48);
  a.fill(g[3], -1,40, 8,40, 15,45, -1,45);
  a.line(g[5],1, 4,41, 11,44);
  a.line(g[1],2, 3,20, 0,43, 9,45);
  a.line(g[4],1, 2,20, -1,43, 8,46);
  // 护颈的披巾和迎风的肩甲。
  a.line(b[0],7, -9,-15, 6,-10, 12,-14);
  a.line(b[3],4, -10,-16, 5,-11, 11,-14);
  a.oval(g[0],-10,-7,11,9);
  a.oval(g[3],-10,-8,10,7);
  a.oval(g[4],-11,-10,8,4);
  a.line(g[5],2, -18,-10, -14,-13, -9,-14, -5,-12);
  a.line(g[1],3, -20,-7, -14,-7, -5,-3);
  a.line(g[4],1, -20,-5, -15,-5, -6,-1);
  gem(a,-10,-7,2);
  a.line(g[0],9, -14,0, -13,6, -7,9);
  a.line(g[3],6, -14,0, -13,6, -7,9);
  a.line(g[5],2, -15,2, -14,6, -8,8);
  helmet(p,...a.to(1,-24),pose.flutter);
}

function lance(p: HdPixelPainter, x: number, y: number, angle: number, pose: RigPose) {
  const a = pen(p,Part.WEAPON,x,y,angle);
  const length = pose.state === 'attack' ? [66,77,76,83][pose.frame] : 90;
  const ring = length-25;
  const t = pose.flutter*2;
  const [fx, fy] = a.to(ring,0);
  const flag = pen(p,Part.WEAPON,fx,fy,0.09*pose.flutter);
  flag.fill(b[0], 1,0, -4,-10, -10,-16, -22,-15, -34,-19+t, -29,-13+t, -35,-9+t,
    -24,-6, -12,-8, -8,-6, -4,2);
  flag.fill(b[3], 0,0, -5,-10, -11,-15, -22,-14, -32,-17+t, -28,-13+t, -33,-9+t,
    -24,-7, -12,-9, -7,-7, -4,1);
  flag.fill(b[4], -5,-6, -12,-12, -20,-10, -18,-14, -10,-14);
  flag.line(g[4],1, -1,-2, -5,-10, -11,-15, -23,-14, -31,-17+t);
  star(flag,-15,-11,4);
  a.line(g[0],6, -39,0, ring,0);
  a.line(g[2],4, -39,0, ring,0);
  a.line(g[4],2, -39,-1, ring,-1);
  a.line(g[5],1, -37,-2, ring,-2);
  for (const i of [-38,9,ring]) {
    a.line(g[0],4, i,-4, i,4);
    a.line(g[3],2, i,-4, i,4);
    a.line(g[5],1, i,-3, i,0);
  }
  a.fill(b[1], ring+1,0, ring+7,-6, length+1,0, ring+7,6);
  a.fill(b[4], ring+2,0, ring+7,-5, length,0, ring+7,5);
  a.fill(w[4], ring+2,0, ring+7,-5, length,0, ring+6,1);
  a.line(b[5],2, ring+7,1, length,0);
  a.line('#ffffff',1, ring+3,0, length,0);
  if (pose.slashAlpha) star(a, length-5,0,7,b[5]);
  for (const u of [0,24]) {
    a.fill(g[0], u-6,-3, u-2,-6, u+4,-5, u+6,1, u+3,6, u-4,5);
    a.fill(g[2], u-5,-2, u-2,-5, u+3,-4, u+5,1, u+3,5, u-3,4);
    a.fill(g[4], u-4,-1, u-2,-5, u+3,-3, u+4,2, u-2,1);
    a.line(g[5],1, u-3,-3, u+2,-4);
    a.line(g[1],1, u,-1, u+1,4);
  }
}

export const steedStudy: SpriteRigSpec = {
  ...paper,
  avatarCrop: { x: 42, y: 7, size: 79 },
  backdropTop: '#102340', backdropBottom: '#254674', backdropGlow: '#ffe29a',
  hdDraw(p,pose) {
    const { state, flutter: f, armAction: action } = pose;
    const run = state === 'move', charge = state === 'attack' ? action : 0;
    const h = Math.round(pose.breathY - pose.stepLift*2);
    const stride = Math.round(run ? pose.stride*9 : 0);
    const rear = Math.round(Math.min(0,charge)*9);
    const x = Math.round(78+pose.leanX*0.8), y = 86+h;
    const neckAngle = charge*0.16 + (run ? f*0.055 : f*0.012);
    const headX = x+39+Math.round(neckAngle*22), headY = y-31+rear+Math.round(neckAngle*20);
    tail(p,x-33,y-8,f);
    wing(p,x+6,y-21+rear,1,0.89,-0.11-f*(run ? 0.21 : 0.04),true,false);
    leg(p,false,false,[x-19,y+6],[x-19+stride,y+23],[x-11+stride,124+h]);
    leg(p,false,true,[x+20,y+5+rear],[x+22-stride,y+23+rear],[x+16-stride,124+h+rear]);
    body(p,x,y,rear*0.021);
    leg(p,true,false,[x-27,y+3],[x-36-stride,y+22],[x-38-stride,130+h]);
    const knee: Point = [x+44+stride*0.5,y+10+rear+Math.round(f*1.5)];
    const hoof: Point = [x+34+stride,y+28+rear+Math.round(f*2)];
    leg(p,true,true,[x+22,y+3+rear],knee,hoof);
    neck(p,x+10,y-7+rear,neckAngle);
    bridle(p,headX,headY,neckAngle*1.12);
    p.bezierRibbon([headX+12,headY+16],[headX-4,headY+23],[x+6,y-24+rear],3,2,g[0]);
    p.bezierRibbon([headX+11,headY+15],[headX-4,headY+21],[x+6,y-25+rear],1,1,g[3]);
    wing(p,x-9,y-16+rear,-1,1.01,-0.07-f*(run ? 0.23 : 0.048),false,true,Part.APRON_WAIST);
    const ky = y-28+Math.round(rear*0.42);
    knight(p,x-1,ky,pose);
    const angle = state === 'attack' ? [-1.04,-0.09,-0.16,-0.49][pose.frame] : -0.65 + action*0.14;
    lance(p,x-9+Math.round(action*4),ky+9,angle,pose);
  },
};
