import { SPRITE_PART as Part, type HdPixelPainter } from '../../../pixelEngine/rasterizer';
import type { RigPose, SpriteRigSpec } from '../../voxel/types';
import { blue as b, face, gem, gold as g, hand, ink, paper, pen, red as r, silk as w, skin, star } from './materials';

// 发尾反方向弯折，马尾的承重点始终随发扣，只有下段受风。
function ponytail(p: HdPixelPainter, x: number, y: number, wind: number) {
  const a = pen(p, Part.BACK_HAIR, x, y, wind * 0.087);
  a.arc(b[1], 5,1, -1,-3, -19,-16, -34,1);
  a.arc(b[4], 2,1, -8,-7, -22,-12, -32,-1);
  a.fill(b[0], 2,0, -6,-5, -15,-6, -24,-3, -31,4, -35,17, -39,24, -46,27,
    -38,27, -44,35, -44,43, -40,50, -32,54, -23,52, -17,45, -21,49, -30,50,
    -35,45, -34,39, -30,34, -32,43, -27,46, -27,40, -23,34, -13,29, -6,20);
  a.fill(b[2], 0,2, -10,-4, -20,-3, -29,3, -34,16, -42,25, -35,23, -41,32,
    -43,42, -38,49, -31,51, -36,46, -36,39, -29,27, -19,22, -9,12);
  a.fill(b[3], -3,2, -13,-3, -24,0, -29,5, -32,15, -37,21, -29,18, -19,8, -9,6);
  a.fill(b[4], -7,1, -14,-2, -23,1, -29,7, -31,14, -24,7, -20,6, -23,10, -15,5);
  a.line(b[5], 1, -24,4, -17,1, -13,1);
  a.arc(b[1], 5,1, -6,9, -10,27, -32,32);
  a.arc(b[3], 3,0, -9,11, -15,24, -33,29);
  a.arc(b[4], 1,1, -17,8, -28,21, -39,27);
  a.arc(b[3], 4,0, -36,30, -46,44, -31,51);
  a.arc(b[5], 1,0, -39,32, -43,39, -39,44);
  a.arc(b[2], 3,1, -16,26, -33,36, -27,45);
  a.arc(b[4], 1,0, -10,23, -24,38, -30,33);
  a.line(b[2], 2, -40,48, -32,53, -22,52, -17,47);
  a.arc(b[2], 3,0, -25,15, -42,19, -48,40);
  a.arc(b[4], 1,1, -31,19, -43,26, -46,35);
  a.arc(b[2], 4,1, -14,17, -18,28, -24,31);
  a.arc(b[4], 2,0, -11,12, -13,23, -29,30);
  a.arc(b[3], 3,0, -31,44, -30,56, -15,48);
  a.arc(b[4], 1,0, -27,50, -24,52, -18,49);
  a.line(g[0], 7, -2,-3, -7,6);
  a.line(g[3], 5, -2,-3, -7,6);
  a.line(g[5], 2, -1,-3, -6,5);
  a.line(g[1], 1, -5,-1, -9,5);
}

function head(p: HdPixelPainter, pose: RigPose, x: number, y: number) {
  const a = pen(p, Part.BACK_HAIR, x, y);
  a.oval(b[0], -2,-3, 21,20);
  a.fill(b[1], -21,-8, -21,7, -25,18, -22,15, -20,22, -7,19, 15,16, 18,21, 18,7, 19,4, 17,-6);
  a.fill(b[2], -18,-9, -20,11, -24,17, -19,14, -19,19, -8,13, 1,-7);
  a.arc(b[3], 3,1, 16,-4, 15,11, 21,14);
  face(p, pose, x, y, false);
  p.setPart(Part.FRONT_HAIR);
  // 刘海以大片蓝黑底色连入鬓发，碎光只布在迎光一侧。
  a.fill(b[1], -22,2, -21,-11, -15,-19, -7,-22, 1,-23, 10,-20, 16,-15, 19,-6,
    22,-1, 16,-4, 17,4, 15,8, 12,-3, 10,-7, 7,-3, 6,-7, 2,1, -1,-4, -5,-6, -5,-3,
    -10,-6, -12,0, -10,8, -16,2, -19,7);
  a.fill(b[2], -21,-2, -19,-12, -12,-20, 0,-22, 11,-19, 16,-13, 17,-8,
    12,-11, 14,-6, 9,-9, 7,-5, 6,-11, 2,-2, 0,-6, -6,-10, -6,-5, -11,-8, -14,-3, -14,2, -18,-2, -21,4);
  a.fill(b[3], -19,-8, -16,-15, -10,-19, -1,-21, 6,-20, 11,-17, 4,-18, 6,-15,
    0,-17, 2,-14, -5,-17, -14,-13);
  a.fill(b[3], -14,-2, -12,-10, -5,-13, 5,-12, 3,-5, 2,-3, -1,-8, -4,-10,
    -3,-7, -9,-10, -9,-7, -11,-9);
  a.fill(b[4], -18,-10, -14,-16, -6,-19, -10,-15, -4,-16, -10,-13);
  a.line(b[5], 1, -13,-15, -9,-17);
  a.line(b[4], 2, -9,-10, -7,-10);
  a.line(b[5], 1, -6,-10, -4,-10);
  a.line(b[4], 1, 0,-10, 2,-7, 2,-5);
  a.line(b[3], 2, 9,-13, 14,-9, 16,-4);
  a.arc(b[4], 1,1, 10,-15, 16,-11, 18,-5);
  a.arc(b[0], 9,1, -15,-5, -12,11, -23,20);
  a.arc(b[3], 6,0, -16,-5, -13,11, -23,19);
  a.arc(b[4], 3,0, -18,0, -15,8, -20,14);
  a.arc(b[5], 1,0, -18,0, -17,2, -17,4);
  a.arc(b[2], 5,0, -13,-4, -12,9, -6,13);
  a.arc(b[4], 2,0, -13,-2, -13,7, -8,10);
  a.arc(b[2], 3,1, 14,-6, 17,8, 13,13);
  a.arc(b[4], 1,1, 14,-5, 16,4, 15,7);
  a.arc(b[3], 1,1, -5,-20, 1,-27, 8,-23);
  a.arc(b[3], 3,0, -15,5, -8,16, -17,24);
  a.arc(b[5], 1,0, -13,11, -11,16, -16,21);
  a.arc(b[2], 3,0, 17,7, 19,14, 8,20);
  a.arc(b[4], 1,0, 17,9, 16,15, 11,17);
  p.setPart(Part.HEADWEAR);
  a.arc(w[0], 5,3, -18,-10, -4,-17, 16,-12);
  a.arc(w[2], 4,2, -18,-11, -4,-18, 16,-13);
  a.arc(w[4], 2,2, -15,-12, -1,-18, 16,-13);
  a.line(w[5], 1, -9,-14, -4,-15);
  a.fill(g[0], -6,-22, 3,-17, 6,-15, 14,-20, 10,-13, 5,-9, -2,-16);
  a.fill(g[3], -6,-22, 3,-17, 6,-14, 14,-20, 10,-14, 5,-10, -1,-16);
  a.line(g[5], 1, -5,-22, 3,-16, 6,-14, 12,-19);
  gem(a, 5,-13,2,true);
  a.line(g[1], 2, -12,7, -12,12);
  a.dot(g[5],-12,8);
  a.dot(g[3],-12,11);
}

function boot(p: HdPixelPainter, x: number, y: number, knee: number, far: boolean) {
  const a = pen(p, Part.LEGS, x, y);
  a.line(b[0], 11, knee,-26, 0,-8);
  a.line(far ? w[2] : w[3], 8, knee,-26, 0,-8);
  a.line(far ? w[3] : w[5], 4, knee+1,-18, 1,-10);
  a.line(b[2], 3, knee-5,-21, knee+4,-21);
  a.fill(ink, -7,-11, 5,-11, 6,-7, 13,-4, 14,0, 11,2, -6,2);
  a.fill(b[1], -6,-9, 4,-10, 5,-6, 12,-3, 11,0, -6,0);
  a.fill(b[2], -4,-9, 2,-8, 5,-5, -2,-3, -5,-4);
  a.line(b[3], 1, 3,-6, 9,-4);
  a.line(g[2], 2, -5,-10, 1,-8, 5,-10);
  a.line(g[4], 1, -4,-11, 0,-10, 4,-11);
  a.line(g[1], 1, -5,0, 10,0);
}

function dress(p: HdPixelPainter, x: number, y: number, wind: number) {
  const a = pen(p, Part.SKIRT, x, y, wind * 0.024);
  // 斜向外翻的裙裾。里布的冷灰、外袴的靛蓝和白色前垂分作三层。
  a.fill(w[0], -10,-2, 9,-2, 31,19, 25,25, 18,25, 15,29, 4,31, -1,29,
    -8,32, -22,29, -24,25, -32,26, -36,22, -44,20, -29,13);
  a.fill(w[3], -29,14, 21,14, 28,19, 23,23, 16,23, 15,26, 5,29, -1,27,
    -9,30, -21,27, -23,23, -32,24, -37,20);
  a.fill(w[5], -21,23, -2,22, -7,29, -18,27);
  a.fill(b[0], -12,-2, 9,-2, 19,6, 22,7, 34,18, 23,22, 16,21, 12,25, -5,27,
    -11,25, -21,26, -25,21, -42,20, -44,16, -47,14, -33,11, -26,7);
  a.fill(b[2], -11,-2, 7,-2, 17,6, 25,11, 31,17, 23,20, 15,19, 11,23, -6,25,
    -12,23, -20,24, -25,19, -41,18, -43,15, -32,13, -25,8);
  a.fill(b[1], -7,0, -21,14, -16,21, -21,19, -25,17, -36,16, -28,13, -21,12);
  a.fill(b[1], -3,2, -9,19, -5,24, -14,22);
  a.fill(b[1], 7,1, 18,10, 23,17, 28,17, 19,19, 16,16);
  a.fill(b[3], -6,2, -14,19, -17,21, -22,16, -18,13);
  a.fill(b[3], -11,-1, -25,11, -39,15, -27,9);
  a.fill(b[4], -22,14, -12,7, -17,14, -20,17);
  a.fill(b[3], 7,3, 17,11, 19,16, 15,16);
  a.line(w[3], 2, -41,17, -24,18, -19,22, -11,21, -4,23, 10,22, 15,18, 22,19, 29,16);
  a.line(w[5], 1, -25,18, -19,21, -12,20);
  a.line(b[5], 1, 19,18, 23,18, 28,16);
  p.setPart(Part.APRON_WAIST);
  a.fill(w[1], -3,-1, 9,0, 17,24, 9,28, -4,27);
  a.fill(w[4], -2,0, 8,0, 15,23, 9,26, -2,25);
  a.fill(w[5], -1,2, 3,2, 5,24, -1,24);
  a.fill(w[3], 6,3, 8,3, 15,23, 11,24);
  a.line(r[1], 2, 4,1, 8,22);
  a.line(r[2], 1, 4,1, 8,21);
  a.line(r[1], 1, 3,19, 8,23, 11,18);
  star(a, 7,15,3);
}

function coat(p: HdPixelPainter, x: number, y: number, lean: number) {
  const a = pen(p, Part.TORSO, x, y, lean);
  a.fill(b[0], -15,-21, -6,-27, 5,-26, 15,-21, 16,-12, 11,-4, 12,2, -12,3, -11,-7, -15,-14);
  a.fill(b[2], -14,-20, -5,-26, 5,-24, 14,-21, 15,-12, 10,-5, 9,1, -10,2, -11,-10);
  a.fill(w[2], -9,-23, 4,-26, 10,-22, 14,-14, 12,-10, 6,0, -6,0, -8,-8);
  a.fill(w[5], -6,-23, 2,-24, 10,-21, 13,-13, 3,-11, -5,-12);
  a.fill(w[4], 1,-22, 9,-22, 12,-15, -5,-5);
  a.fill(skin[1], -5,-28, 5,-28, 6,-24, 3,-17, -4,-24);
  a.fill(skin[3], -3,-25, 4,-24, 3,-19);
  a.line(r[1], 3, -6,-26, 2,-16, 10,-11);
  a.line(r[2], 1, -6,-26, 3,-17, 9,-13);
  a.line(r[1], 3, 10,-23, -4,-6);
  a.line(r[2], 1, 10,-23, -4,-6);
  a.line(w[4], 2, 11,-21, -1,-6);
  a.fill(b[3], -11,-21, -6,-18, -1,-8, -10,-5);
  a.line(b[4], 2, -9,-22, -5,-15, -4,-11);
  a.fill(b[1], -12,-5, 1,-8, 11,-6, 12,0, -12,3);
  a.line(r[1], 5, -12,0, 10,-2);
  a.line(g[2], 3, -12,-3, 0,-6, 10,-5);
  a.line(g[4], 2, -11,-4, 0,-7, 10,-6);
  a.line(g[5], 1, -10,-5, -2,-7);
  gem(a, 4,-4,2,true);
}

function arm(p: HdPixelPainter, sx: number, sy: number, x: number, y: number, near: boolean) {
  const dir = near ? -1 : 1;
  const ex = sx + (x - sx) * 0.58, ey = Math.max(sy+10, (y+sy)/2+3);
  const a = pen(p, near ? Part.FRONT_ARM : Part.BACK_ARM, sx,sy, 0,dir);
  const u = (ex-sx)*dir, v = ey-sy;
  a.fill(b[0], -5,1, 1,-4, 7,-2, u+6,v-1, u+5,v+8, u-3,v+14, u-9,v+8, -5,8);
  a.fill(b[2], -4,1, 5,0, u+5,v, u+3,v+7, u-3,v+11, -3,9);
  a.fill(b[3], 0,0, 6,0, u+4,v, u-3,v+4, u,v, -2,6);
  a.line(b[4], 2, 4,3, u+3,v-2);
  a.line(w[3], 2, u+5,v+2, u+3,v+7, u-4,v+12);
  p.line(ex,ey,x,y,ink,8);
  p.line(ex,ey,x,y,w[2],6);
  p.line(ex,ey-1,x,y-1,w[5],3);
  p.line(ex,ey,x*0.35+ex*0.65,y*0.35+ey*0.65,r[1],6);
  p.line(ex,ey-2,x*0.35+ex*0.65,y*0.35+ey*0.65,r[2],2);
  // 弧面金边肩甲。
  a.fill(g[0], -6,1, -4,-5, 1,-8, 6,-7, 11,0, 11,5, 5,3, -2,6);
  a.fill(g[2], -5,0, -3,-5, 1,-7, 6,-6, 10,2, 5,1, -1,4);
  a.fill(g[4], -4,-2, 1,-6, 5,-5, 8,-2, 3,-3, 1,-1, -3,1);
  a.line(g[5], 1, -3,-4, 1,-6, 4,-6);
  a.line(g[3], 1, -2,4, 5,1, 9,3);
  a.line(g[5], 1, -2,3, 3,1);
  a.dot(g[5],2,-2);
}

function sword(p: HdPixelPainter, x: number, y: number, angle: number, short: boolean, glint: boolean) {
  const a = pen(p, Part.WEAPON, x,y,angle);
  const tip = short ? -37 : angle > 1 ? -38 : -55;
  a.line(ink, 6, 0,10, 0,-7);
  a.line(r[1], 4, 0,10, 0,-7);
  for (const k of [-5,5,8]) a.line(r[3],1, -1,k+1, 1,k);
  a.line(g[3], 3, -1,11, 1,11);
  a.fill(short ? b[2] : w[1], -3,-7, -3,tip+12, 0,tip+3, 3,tip, 2,-7);
  a.fill(short ? '#46b6ef' : w[3], -2,-8, -2,tip+11, 2,tip+2, 1,-9);
  a.line(short ? '#91f7ff' : '#ffffff', 2, 2,-9, 2,tip+2);
  a.line(w[5],1, -1,-9, 0,tip+11, 2,tip+2);
  a.line(g[1],3, -6,-6, 0,-8, 6,-6);
  a.line(g[4],2, -6,-7, 0,-9, 6,-7);
  a.line(g[5],1, -5,-8, -2,-9);
  gem(a,0,-7,1, !short);
  if (glint) star(a,1,tip+12,5,short ? b[5] : g[5]);
  hand(p,x,y,angle);
}

export const bladeStudy: SpriteRigSpec = {
  ...paper,
  backdropTop: '#0c142e', backdropBottom: '#1c2b52', backdropGlow: '#78c4ff',
  avatarCrop: { x: 50, y: 9, size: 59 },
  hdDraw(p, pose) {
    const { state, frame, flutter, armAction: action } = pose;
    const run = state === 'move', cut = state === 'attack';
    const reach = cut ? action : 0;
    const x = 78 + Math.round(pose.leanX * 1.4);
    const y = 80 + Math.round(pose.breathY*1.4 - pose.stepLift*1.8);
    const angle = pose.leanX * 0.036;
    const hx = x + 2 + Math.round(40 * angle), hy = y - 41;
    const wind = flutter - (run ? 1 : 0);
    ponytail(p,hx-16,hy-15,wind);
    const stride = Math.round(run ? pose.stride*22 : 16+reach*6);
    const lift = run ? Math.round(pose.stepLift*4) : 0;
    boot(p,76-stride,123-lift,Math.round(stride*0.52),true);
    boot(p,78+stride,130-lift,Math.round(-stride*0.48),false);
    const sh = Math.round(angle*24);
    const rx = x+31+(cut ? reach*3 : action*4), ry = y-9+(cut ? reach*6 : action*5);
    arm(p,x+11+sh,y-19,rx,ry,false);
    dress(p,x,y,wind);
    coat(p,x,y,angle);
    p.setPart(Part.NECK_HEAD);
    p.line(hx,hy+12, x+sh+2,y-20,skin[1],7);
    p.line(hx+1,hy+14, x+sh+2,y-20,skin[3],5);
    head(p,pose,hx,hy);
    const lx = x-27+(cut ? reach*14 : action*10), ly = y+1-(cut ? reach*10 : action*5);
    arm(p,x-13+sh,y-19,lx,ly,true);
    if (pose.slashAlpha) {
      const trail = pen(p,Part.GLOW_FX,x,y);
      trail.arc('#58b7f9',1,6, 25,-53, 67,-36, 69,8);
      trail.arc('#d3ffff',0,3, 26,-52, 63,-36, 68,6);
    }
    const main = cut ? [-0.09,1.78,2.13,0.73][frame] : 0.47 + action*0.24;
    sword(p,rx,ry,main,false,pose.slashAlpha > 0 || frame === 1);
    sword(p,lx,ly,cut ? [3.76,4.78,4.12,3.98][frame] : 3.96+action*0.42,true,frame === 3);
  },
};
