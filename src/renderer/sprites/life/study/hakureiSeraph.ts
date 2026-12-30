import { SPRITE_PART as Part, type HdPixelPainter } from '../../../pixelEngine/rasterizer';
import type { RigPose, SpriteRigSpec } from '../../voxel/types';
import { blue as b, face, gem, gold as g, hand, paper, pen, silk as w, skin, star } from './materials';
import { wing } from './wings';

// 银发偏紫，飞羽偏青，内衬偏蓝。相邻白色材质用各自的中间色分界。
const hair = ['#3b3257','#635783','#9289c2','#bcbcea','#e2e6ff','#fff9ed'];

function tresses(p: HdPixelPainter, x: number, y: number, sway: number) {
  const a = pen(p,Part.BACK_HAIR,x,y,0.046*sway);
  a.oval(hair[0],-2,-3,21,20);
  a.fill(hair[0], -21,-5, 18,-7, 20,7, 23,16, 18,23, 28,41, 24,53, 10,59,
    -6,52, -24,60, -35,56, -32,44, -28,37, -34,33, -27,13);
  a.fill(hair[2], -20,-6, 17,-6, 19,8, 22,16, 17,21, 26,41, 23,52, 8,55,
    -6,50, -22,56, -32,56, -30,41, -22,31, -31,28, -24,12);
  a.arc(hair[3],10,1, 14,-1, 29,30, 33,31);
  a.arc(hair[4],5,0, 17,3, 24,22, 29,25);
  a.arc(hair[1],8,0, -16,-3, -19,16, -40,28);
  a.arc(hair[4],6,1, -17,-3, -20,15, -40,27);
  a.arc(hair[5],2,1, -20,2, -22,12, -34,22);
  const wave = sway*3;
  a.arc(hair[1],13,6, -19,14, -26,26, -36,31);
  a.arc(hair[1],7,0, -35,30, -55,44, -37,59+wave);
  a.arc(hair[3],10,4, -19,13, -24,25, -38,31);
  a.arc(hair[3],5,0, -38,31, -53,45, -37,58+wave);
  a.arc(hair[5],4,0, -20,9, -25,23, -39,31);
  a.arc(hair[5],2,0, -40,33, -49,44, -41,52+wave);
  a.arc(hair[4],4,0, -28,31, -49,46, -31,50+wave);
  a.arc(hair[3],4,1, -16,7, -31,17, -26,35);
  a.arc(hair[5],2,0, -19,19, -28,31, -23,41);
}

function crown(p: HdPixelPainter, pose: RigPose, x: number, y: number) {
  const a = pen(p,Part.BACK_HAIR,x,y);
  a.oval(hair[1],-1,-3,20,19);
  face(p,pose,x,y,true);
  p.setPart(Part.FRONT_HAIR);
  a.fill(hair[1], -23,2, -20,-9, -15,-16, -6,-22, 4,-22, 15,-16, 20,-5,
    21,3, 24,7, 19,6, 21,11, 15,8, 12,0, 10,-5, 8,-2, 4,-6, 3,0,
    -3,-4, -8,0, -11,-1, -13,6, -18,10, -18,6);
  a.fill(hair[3], -21,0, -19,-10, -12,-18, -4,-21, 7,-20, 15,-14, 18,-6,
    19,2, 16,0, 17,5, 12,-4, 10,-8, 8,-4, 4,-11, 2,-3, -2,-7, -6,-3, -9,-2, -8,-6, -15,1, -16,5, -17,-1);
  a.fill(hair[4], -19,-6, -16,-13, -9,-19, 1,-21, 9,-18, 14,-13, 16,-9, 10,-13,
    11,-8, 7,-13, 5,-7, 2,-10, -1,-5, -3,-10, -10,-5, -9,-10);
  a.fill(hair[5], -16,-9, -9,-17, -3,-19, -5,-15, 1,-18, 7,-17, 9,-14, 2,-15, -9,-10, -8,-13);
  a.arc(hair[2],2,0, 3,-17, -1,-16, -3,-10);
  a.arc(hair[2],2,0, -5,-12, -7,-5, -13,-3);
  a.arc(hair[5],3,0, -5,-13, -10,-6, -17,-4);
  a.arc(hair[4],2,0, 2,-12, 0,-7, 3,-3);
  a.line(hair[5],1, 6,-13, 9,-6);
  a.arc(hair[2],5,1, 14,-3, 21,5, 12,14);
  a.arc(hair[4],3,0, 14,-5, 20,4, 13,12);
  a.arc(hair[5],1,1, 15,-3, 18,1, 17,4);
  a.arc(hair[1],9,2, -14,-6, -15,6, -24,14);
  a.arc(hair[3],7,1, -14,-6, -16,6, -24,13);
  a.arc(hair[5],3,0, -16,-4, -17,5, -23,10);
  a.arc(hair[1],5,1, -12,-3, -9,7, -2,12);
  a.arc(hair[4],3,0, -12,-3, -10,7, -3,11);
  a.arc(hair[5],1,0, -11,-3, -10,3, -8,5);
  a.arc(hair[5],1,0, 6,-21, -4,-27, -14,-16);
  p.setPart(Part.HEADWEAR);
  a.line(g[0],4, -19,-4, -9,-9, 0,-10, 5,-8, 10,-11, 17,-8);
  a.line(g[3],3, -19,-5, -9,-10, 0,-11, 5,-9, 10,-12, 17,-9);
  a.line(g[5],1, -19,-6, -9,-11, 0,-12, 5,-10, 10,-13, 17,-10);
  a.fill(g[1], 1,-11, 4,-19, 8,-12, 5,-7);
  a.fill(g[5], 2,-11, 4,-17, 7,-11, 5,-8);
  gem(a,4,-10,2);
  a.fill(g[1], -16,-4, -24,-5, -30,-11, -31,-17, -24,-11, -18,-10);
  a.fill(g[4], -16,-5, -24,-6, -30,-12, -31,-17, -25,-11, -19,-9);
  a.line(g[5],1, -29,-14, -24,-9, -19,-8);
  a.fill(hair[4], -20,-4, -27,-4, -33,-10, -27,-8);
  a.line(hair[5],1, -30,-8, -24,-5);
  gem(a,-18,-5,2);
  a.line(g[2],1, -11,7, -11,13);
  a.line(g[5],1, -12,8, -12,12);
  a.dot(b[5],-11,14,true);
}

function halo(p: HdPixelPainter, x: number, y: number, f: number) {
  const a = pen(p,Part.HEADWEAR,x,y,-0.08+f*0.025);
  a.arc(g[1],2,2, -21,0, 0,-7, 21,0);
  a.arc(g[4],1,1, -21,0, 0,-9, 21,0);
  a.arc(g[2],3,3, -21,1, -2,9, 21,1);
  a.arc(g[5],2,2, -21,0, -2,8, 21,0);
  a.line(g[4],1,-17,3, -12,5, -6,5);
  star(a,5,-4,3);
  star(a,-18,1,4);
  star(a,15,3,2);
}


function robes(p: HdPixelPainter, x: number, y: number, wind: number, lean: number) {
  const a = pen(p,Part.SKIRT,x,y,wind*0.048);
  a.fill(w[0], -11,-2, 10,-3, 17,12, 25,20, 35,24, 30,32, 17,37, -2,39,
    -17,43, -29,40, -40,34, -45,29, -33,28, -22,16);
  a.fill(w[2], -11,-1, 9,-1, 19,15, 32,25, 29,31, 13,35, -3,37,
    -18,41, -29,38, -41,30, -34,29, -22,21);
  a.fill(w[4], -9,0, 7,0, 10,19, 20,30, 12,35, 1,36, -18,40, -21,38, -31,36,
    -39,31, -27,26, -21,19, -14,15);
  a.fill(w[3], -1,8, -14,25, -29,34, -17,33, -7,31);
  a.fill(w[5], -6,6, -20,28, -35,31, -24,23);
  a.fill(w[5], -4,21, -8,33, -20,37, -11,30);
  a.fill(w[2], 3,4, -7,31, -22,40, -4,37, 13,34);
  a.fill(w[5], 9,6, 19,15, 33,25, 28,27, 18,23);
  a.line(g[2],2, -40,32, -28,38, -17,40, -9,37);
  a.line(g[4],2, -40,31, -27,37, -17,39, -9,36);
  a.line(g[4],2, 13,21, 24,28, 32,26);
  a.fill(b[0], -6,-3, 10,-2, 13,17, 21,35, 17,34, 7,39, -7,41, -14,37, -3,19);
  a.fill(b[2], -4,-2, 9,0, 12,17, 19,33, 7,37, -6,39, -11,37, -2,16);
  a.fill(b[3], 0,1, 6,0, 6,23, 9,34, 2,36, -7,37, -2,29);
  a.fill(b[4], 1,4, 4,9, 2,24, -2,33);
  a.line(g[3],2, -4,1, -3,17, -8,31, -13,37, -7,40, 8,38, 18,34, 13,23, 9,5);
  a.line(g[5],1, 9,38, 18,34, 14,25);
  a.line(g[5],1, -4,3, -2,17, -8,31);
  a.line(g[3],1, -6,33, -2,36, 7,34, 13,31);
  a.line(g[3],2, 4,3, 4,17);
  a.fill(g[4], 4,11, 6,20, 10,23, 6,24, 4,32, 2,25, -2,24, 2,21);
  gem(a,4,23,2);
  // 两片外层祭衣从腰间向两侧展开。
  a.fill(w[0], -12,-2, -5,-1, -10,15, -23,29, -36,30, -29,23, -19,7);
  a.fill(w[4], -11,0, -6,0, -11,15, -24,27, -35,30, -23,18);
  a.fill(w[5], -9,3, -12,13, -23,24, -31,27);
  a.line(g[3],2, -6,3, -12,16, -23,28, -35,30);
  a.line(g[5],1, -13,16, -23,27, -33,29);
  a.fill(w[0], 7,-3, 13,-2, 22,13, 33,21, 26,23, 17,19, 12,14);
  a.fill(w[4], 9,0, 12,0, 22,14, 31,21, 24,21, 14,14);
  a.line(g[4],2, 10,3, 15,16, 25,22, 32,21);
  const h = pen(p,Part.TORSO,x,y,lean);
  h.fill(w[0], -14,-19, -6,-24, 4,-24, 13,-20, 15,-12, 10,-3, 12,2, -13,2, -12,-7);
  h.fill(w[4], -13,-18, -5,-22, 5,-22, 12,-19, 13,-12, 8,-2, 11,1, -12,1, -10,-8);
  h.fill(skin[1], -4,-27, 5,-27, 6,-21, 10,-20, 3,-13, -7,-20);
  h.fill(skin[3], -3,-25, 4,-23, 5,-21, 8,-19, 3,-15, -5,-20);
  h.fill(g[1], -12,-17, 1,-13, 13,-17, 14,-9, 10,-3, 12,3, 2,2, -10,4, -11,-6);
  h.fill(g[3], -11,-15, 2,-10, 12,-15, 12,-8, 8,-2, 11,1, 1,-1, -9,2);
  h.fill(g[4], -9,-12, -3,-10, -4,-2, -8,-3);
  h.line(g[5],2, -11,-15, 2,-10, 12,-15);
  h.line(g[2],2, -9,-1, 2,-5, 9,-2);
  h.line(g[5],1, -10,1, 2,-3, 9,0);
  h.fill(g[4], 2,-20, 5,-13, 12,-10, 5,-8, 2,-1, -1,-9, -9,-11, -1,-13);
  gem(h,2,-11,4);
}

function stole(p: HdPixelPainter, x: number, y: number, side: number, wind: number) {
  const a = pen(p,Part.FRONT_ARM,x,y,side*wind*0.04,side);
  a.fill(w[0], -3,-4, 5,-6, 12,-2, 17,5, 23,7, 19,11, 10,10, 8,15, 17,21, 26,20,
    20,29, 12,33, 0,25, -3,14);
  a.fill(w[3], -2,-3, 6,-4, 12,0, 17,6, 21,7, 18,10, 9,9, 7,16, 16,23, 24,21,
    18,29, 12,31, 1,24, -2,13);
  a.fill(w[5], -1,-3, 6,-3, 12,1, 15,6, 8,4, 3,7);
  a.fill(w[4], 5,10, 8,19, 16,24, 22,23, 13,29, 2,20);
  a.line(g[3],2, 4,1, 10,7, 19,9);
  a.line(g[5],1, 4,0, 10,6, 20,8);
  a.line(g[3],2, 2,22, 12,31, 19,28, 24,22);
  a.line(g[5],1, 3,22, 13,30, 19,27);
  a.line(b[2],3, 2,7, 1,17, 7,23, 9,22);
  a.line(b[4],1, 1,9, 2,17);
  star(a,6,0,7);
  gem(a,6,0,1);
}

function hairCurl(p: HdPixelPainter, x: number, y: number, side: number, wind: number) {
  const a = pen(p,Part.FRONT_HAIR,x,y,side*wind*0.04,side);
  a.arc(hair[1],7,5, 0,0, 12,6, 2,13);
  a.arc(hair[3],5,4, 0,-1, 10,6, 1,13);
  a.arc(hair[5],2,1, 0,0, 8,5, 0,12);
  a.arc(hair[1],6,0, 2,13, -6,21, 9,23);
  a.arc(hair[4],4,0, 2,13, -4,20, 8,23);
  a.arc(hair[5],1,0, 5,9, -4,17, 4,22);
}

function blade(p: HdPixelPainter, x: number, y: number, angle: number, pose: RigPose) {
  const a = pen(p,Part.WEAPON,x,y,angle);
  const f = pose.flutter*2;
  const tip = angle>1 ? -37 : -57;
  a.fill('#a64238', -4,-8, -8,-25, -5,-23, -8,-38, -4,-32, -4,tip+13, 1,tip+6,
    5,tip, 5,tip+25, 9,-27, 5,-9);
  a.fill('#f17b32', -3,-8, -6,-23, -2,-20, -6,-33, -2,-30, -3,tip+13, 3+f,tip,
    3,-25, 8,-32, 4,-19, 3,-8);
  a.fill(g[3], -5,-10, -3,-20, -1,tip+17, 3,tip+3, 2,-23, 6,-29, 4,-12);
  a.fill(g[4], -3,-9, -4,-25, -1,-23, -1,tip+12, 2,tip+6, 3,-10);
  a.line(g[5],3, -1,-11, 1,tip+12);
  a.line('#fffdec',1, 1,-11, 2,tip+8);
  for (let v=tip+13; v<-14; v+=3) a.dot('#ffec92',1,v,true);
  a.arc('#ffef88',3,0, -3,-17, -9-f,-23, -8,-30);
  a.arc(g[4],2,0, 5,-23, 10+f,-30, 8,-34);
  a.fill(g[0], -3,-10, 2,-10, 2,9, -3,9);
  a.line(b[3],2, 0,0, 0,8);
  a.fill(g[1], -12,-14, -4,-10, 0,-15, 4,-10, 12,-14, 9,-7, 5,-7, 0,-2, -6,-7, -10,-7);
  a.fill(g[4], -10,-12, -3,-9, 0,-14, 4,-9, 11,-13, 8,-8, 2,-7, 0,-4, -5,-8, -9,-8);
  a.line(g[5],1, -11,-13, -6,-9, 6,-9, 11,-13);
  gem(a,0,-9,2);
  gem(a,0,9,1);
  hand(p,x,y,angle);
  star(a, -5,tip+14,5,g[5]);
  star(a, 7,-20+f,3);
}

function shoe(p: HdPixelPainter, x: number, y: number, angle: number) {
  const a = pen(p,Part.LEGS,x,y,angle);
  a.fill(w[0], -4,-21, 5,-19, 4,-5, 8,0, 5,3, -3,1, -5,-9);
  a.fill(w[3], -3,-19, 4,-17, 3,-8, 0,-4, -3,-9);
  a.fill(w[4], 0,-19, 4,-18, 3,-10, 1,-8);
  a.fill(g[1], -4,-11, 0,-8, 4,-12, 4,-5, 8,0, 5,2, -2,0);
  a.fill(g[3], -3,-9, 1,-6, 3,-10, 3,-4, 6,0, 0,0);
  a.line(g[5],1, 2,-6, 4,-2);
}

export const seraphStudy: SpriteRigSpec = {
  ...paper,
  avatarCrop: { x: 44, y: 3, size: 68 },
  backdropTop: '#183353', backdropBottom: '#65466f', backdropGlow: '#ffcd75',
  hdDraw(p,pose) {
    const { state, armAction: action, flutter: f } = pose;
    const run = state === 'move', cast = state === 'attack';
    const x = 80+Math.round(pose.leanX*1.55);
    const y = 80+Math.round(pose.breathY*1.8-pose.stepLift*1.3);
    const lean = pose.leanX*0.035;
    const hx = x+Math.round(40*lean), hy = y-40;
    const lift = f*(run ? 0.22 : 0.056);
    for (const dir of [-1,1] as const) {
      const root = x+dir*10;
      wing(p,root,y-4,dir,0.61,1.22-lift*0.5,true,false);
      wing(p,root,y-8,dir,0.76,0.61-lift*0.8,false,true);
      wing(p,root,y-19,dir,0.73,-0.31-lift,false,true);
    }
    tresses(p,hx,hy,f);
    shoe(p,x-13+f*3,y+41,0.4);
    shoe(p,x+6+f,y+46,-0.11);
    robes(p,x,y,f,lean);
    const gripX = x+36+(cast ? -5*action : 0), gripY = y+2+(cast ? 8*action : 2*action);
    const palmX = x-39+2*f, palmY = y-6-4*action;
    for (const dir of [-1,1]) {
      const sx=x+dir*15+Math.round(21*lean), sy=y-18;
      const ux=dir<0 ? palmX : gripX, uy=dir<0 ? palmY : gripY;
      stole(p,sx,sy,dir,f);
      p.setPart(Part.FRONT_ARM);
      const ex = sx+dir*11, ey = sy+21;
      const arm = pen(p,Part.FRONT_ARM,sx,sy,0,dir);
      arm.fill(skin[0], 2,8, 9,10, 14,20, 11,24, 8,23, 3,18);
      arm.fill(skin[2], 3,9, 8,10, 13,20, 11,22, 9,22, 4,17);
      arm.fill(skin[4], 4,10, 8,11, 12,19, 10,21, 6,17);
      p.bezierRibbon([ex,ey],[(ex+ux)/2,uy+2],[ux,uy],8,5,skin[0]);
      p.bezierRibbon([ex,ey],[(ex+ux)/2,uy+2],[ux,uy],6,3,skin[3]);
      p.bezierRibbon([ex,ey-1],[(ex+ux)/2,uy],[ux,uy],4,2,skin[4]);
      const bracelet = pen(p,Part.FRONT_ARM,0.55*ux+0.45*ex,0.55*uy+0.45*ey,0,dir);
      bracelet.line(g[0],4, -2,-3, 1,3);
      bracelet.line(g[4],2, -2,-3, 1,3);
      bracelet.line(g[5],1, -2,-3, 0,-1);
    }
    const palm = pen(p,Part.FRONT_ARM,palmX,palmY);
    palm.fill(skin[1], 5,3, -3,2, -9,-3, -4,-3, 0,-1, 2,-4, 4,-2);
    palm.fill(skin[4], 5,2, -2,1, -8,-3, 0,0, 2,-3, 3,-1);
    star(palm,-3,-10-f,7,g[0]);
    star(palm,-3,-10-f,5,g[5]);
    crown(p,pose,hx,hy);
    hairCurl(p,hx+13,hy+10,1,f);
    hairCurl(p,hx-13,hy+9,-1,f);
    halo(p,hx,Math.max(10,hy-28),f);
    if (pose.slashAlpha) {
      p.setPart(Part.GLOW_FX);
      p.bezierRibbon([x+31,y-57],[x+70,y-29],[x+68,y+16],1,5,g[4],true);
    }
    blade(p,gripX,gripY,cast ? [-0.06,1.58,1.82,0.58][pose.frame] : 0.47+0.12*action,pose);
  },
};
