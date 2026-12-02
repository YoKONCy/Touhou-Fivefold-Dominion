import { SPRITE_PART, type HdPixelPainter } from '../../hdPixelEngine';
import type { SpriteRigSpec } from '../../voxelSprites';
import { drawGlossyTaijiOrb64, drawShideTassel64, HD_BASE } from './helpers';

const vermilion = { dark:'#57132a', shadow:'#921530', main:'#d62646', light:'#fa5567' };
const gilt = { shadow:'#805021', mid:'#cc9434', light:'#ffe278', glint:'#fff6c8' };
const iron = { dark:'#201c35', body:'#364261', bevel:'#647599', rim:'#b8c9df' };

// 承台用有纵深的两道石橇和四只铜包角压住炮身，前后橇之间透出背景。
function drawPlinth(p: HdPixelPainter, dy: number) {
  p.setPart(SPRITE_PART.LEGS);
  for (const [x,y] of [[21,51+dy],[4,58+dy]]) {
    p.poly([[x,y-2],[x+5,y+1],[x+24,y],[x+31,y-4],[x+29,y+2],[x+24,y+5],[x+4,y+6],[x,y+3]],iron.dark);
    p.poly([[x+2,y],[x+6,y+2],[x+24,y+1],[x+29,y-2],[x+27,y+2],[x+22,y+4],[x+5,y+4]],iron.bevel);
    p.line(x+6,y+2,x+23,y+1,iron.rim);
    p.line(x+1,y,x+4,y+4,gilt.mid,2);
    p.line(x+25,y+3,x+29,y-1,gilt.light,2);
    p.rect(x+7,y-4,4,6,vermilion.dark);
    p.rect(x+21,y-5,4,6,vermilion.dark);
  }
  const y = 51+dy;
  p.setPart(SPRITE_PART.TORSO);
  p.poly([[4,y],[23,y-10],[51,y-9],[52,y-4],[31,y+7],[4,y+5]],iron.dark);
  p.poly([[4,y],[23,y-10],[51,y-9],[30,y+2]],'#ab4857');
  p.poly([[5,y],[30,y+2],[30,y+6],[5,y+4]],vermilion.main);
  p.poly([[30,y+2],[51,y-9],[51,y-4],[30,y+6]],vermilion.shadow);
  p.line(5,y,30,y+2,gilt.light,2);
  p.line(30,y+2,50,y-8,gilt.mid,2);
  p.hline(7,y+3,4,gilt.mid);
  // 承轴铸成向上分叉的两瓣，内侧露出绯色悬架。
  p.poly([[12,y-3],[15,y-12],[19,y-16],[23,y-13],[26,y-7],[34,y-14],[38,y-12],[32,y],[25,y+1]],iron.dark);
  p.poly([[14,y-4],[16,y-11],[19,y-14],[21,y-11],[23,y-6],[19,y-3]],iron.bevel);
  p.line(16,y-8,18,y-13,iron.rim,2);
  p.poly([[23,y-3],[27,y-5],[34,y-12],[37,y-12],[31,y-3],[26,y]],vermilion.main);
  p.line(26,y-3,35,y-12,gilt.mid);
}

// 封印框八边各留有厚度；炮口中空，中心的灵光与朱漆炮轨分开。
function drawSeal(p: HdPixelPainter, x: number, y: number, charge: boolean) {
  const corners: [number,number][] = [[-2,-8],[2,-8],[5,-4],[5,3],[2,8],[-2,8],[-5,4],[-5,-3]];
  p.setPart(SPRITE_PART.WEAPON);
  for (let i=0; i<corners.length; i++) {
    const [a,b] = corners[i], [c,d] = corners[(i+1)%corners.length];
    p.line(x+a-2,y+b+1,x+c-2,y+d+1,vermilion.dark,3);
  }
  for (let i=0; i<corners.length; i++) {
    const [a,b] = corners[i], [c,d] = corners[(i+1)%corners.length];
    p.line(x+a,y+b,x+c,y+d,i<3 ? gilt.mid : gilt.shadow,2);
    p.px(x+a,y+b,i%2 === 0 ? gilt.glint : gilt.light);
  }
  p.line(x-2,y-8,x+2,y-8,gilt.light);
  p.line(x-4,y-4,x-2,y-7,gilt.light);
  if (charge) {
    p.ellipse(x,y,3,5,'#fa4863',true);
    p.ellipse(x+1,y-1,1.6,3,'#fff1ac',true);
  } else {
    p.poly([[x,y-3],[x+2,y],[x,y+3],[x-1,y]],'#ffd574',true);
  }
}

function drawCarriage(p: HdPixelPainter, x: number, y: number, flutter: number, rotation: number, charge: boolean) {
  // 以阴阳玉为炮膛，前伸的两道破魔轨一高一低，能直接看到其间的灵力通路。
  p.setPart(SPRITE_PART.BACK_ACC);
  p.poly([[x-1,y-3],[x+3,y-10],[x+24,y-20],[x+31,y-21],[x+27,y-16],[x+4,y-4]],iron.dark);
  p.poly([[x+2,y-6],[x+5,y-10],[x+24,y-19],[x+29,y-20],[x+26,y-17]],vermilion.main);
  p.line(x+5,y-10,x+26,y-20,'#f2f5ff',2);
  p.line(x+13,y-12,x+24,y-17,gilt.mid);
  p.setPart(SPRITE_PART.WEAPON);
  p.bezierRibbon([x+4,y-1],[x+18,y-8],[x+31,y-15],charge ? 3.5 : 1.4,0.8,charge ? '#fff1ac' : '#f891a0',true);
  p.poly([[x-2,y+2],[x+5,y],[x+23,y-8],[x+30,y-10],[x+27,y-5],[x+4,y+6],[x-2,y+6]],iron.dark);
  p.poly([[x+1,y+2],[x+24,y-9],[x+29,y-10],[x+26,y-7],[x+4,y+4]],vermilion.light);
  p.poly([[x+5,y+4],[x+26,y-7],[x+24,y-4],[x+4,y+6]],vermilion.shadow);
  p.line(x+9,y-1,x+26,y-9,gilt.light);
  for (const offset of [13,20]) {
    p.line(x+offset,y+2-offset/2,x+offset+2,y+5-offset/2,iron.bevel,2);
    p.px(x+offset,y+2-offset/2,'#f2f5ff');
  }
  // 后膛取神辇的反翘屋脊，侧壁保留大片深色来衬托琉璃和纸垂。
  p.setPart(SPRITE_PART.TORSO);
  p.poly([[x-13,y-8],[x-5,y-12],[x+5,y-10],[x+9,y-3],[x+6,y+7],[x-5,y+11],[x-14,y+5]],vermilion.dark);
  p.poly([[x-12,y-6],[x-5,y-7],[x+5,y-7],[x+4,y+4],[x-5,y+8],[x-12,y+4]],vermilion.main);
  p.poly([[x-14,y-17],[x-10,y-14],[x-3,y-17],[x+1,y-21],[x+4,y-16],[x+9,y-13],[x+13,y-14],[x+9,y-9],[x-5,y-5],[x-14,y-9]],iron.dark);
  p.poly([[x-12,y-14],[x-9,y-12],[x-3,y-15],[x+1,y-19],[x+3,y-15],[x+8,y-12],[x-5,y-7],[x-12,y-10]],iron.bevel);
  p.line(x-10,y-13,x-4,y-15,iron.rim);
  p.line(x-13,y-10,x-5,y-7,gilt.mid,2);
  p.line(x-5,y-7,x+11,y-13,gilt.light,2);
  p.line(x-13,y-17,x-11,y-15,gilt.light,2);
  p.px(x+1,y-21,gilt.glint);

  p.setPart(SPRITE_PART.FACE_FEATURES);
  p.ellipse(x-2,y+1,8.6,8.6,gilt.shadow);
  p.ellipse(x-2,y,8.2,8.2,gilt.light);
  p.ellipse(x-2,y+1,7.3,7.3,iron.dark);
  drawGlossyTaijiOrb64(p,x-2,y+1,6.4,rotation);
  p.setPart(SPRITE_PART.FRONT_ARM);
  p.bezierRibbon([x-13,y+4],[x-10,y+10],[x-4,y+9],2.4,1.8,gilt.mid);
  drawShideTassel64(p,x-11,y+8,flutter,3);
  drawShideTassel64(p,x+17,y-1,flutter,2);
  drawSeal(p,x+33,y-15,charge);
}

export const creatureExorcismCannonSpec: SpriteRigSpec = {
  ...HD_BASE,
  backdropTop:'#181427', backdropBottom:'#3a1a31', backdropGlow:'#e97650',
  avatarCrop:{ x:1,y:7,size:60 }, portraitCrop:{ x:0,y:5,w:64,h:62 },
  hdDraw(p,pose) {
    const attack = pose.state === 'attack', fire = attack && pose.frame === 1;
    const recoil = fire ? 4 : (attack && pose.frame === 2) || (pose.state === 'hit' && pose.frame === 0) ? 2 : 0;
    const drift = Math.round(pose.breathY - pose.stepLift);
    drawPlinth(p,drift);
    const x = 21-recoil, y = 37+drift+Math.round(recoil/2);
    const flutter = fire ? -2 : pose.flutter;
    drawCarriage(p,x,y,flutter,pose.phase*Math.PI*2,attack && pose.frame < 2);
    if (fire) {
      const mx = x+33, my = y-15;
      p.setPart(SPRITE_PART.GLOW_FX);
      p.poly([[mx-1,my],[mx+3,my-4],[mx+5,my-3],[62,my-9],[mx+8,my-2],[mx+10,my-1],[mx+2,my+3]],'#f34767',true);
      p.bezierRibbon([mx,my],[mx+6,my-2],[62,my-8],3.6,0.8,'#fff2ad',true);
      p.line(mx,my,60,my-6,'#fffaf1',1,true);
      p.px(mx+6,my-9,gilt.light,true);
    }
  },
};
