import { SPRITE_PART } from '../../hdPixelEngine';
import type { SpriteRigSpec } from '../../voxelSprites';
import { drawSpiritLeaf64, HD_NATURE_BASE } from './helpers';

export const kudzuTreantRig: SpriteRigSpec = {
  ...HD_NATURE_BASE, backdropTop: '#102521', backdropBottom: '#274333', backdropGlow: '#84d96d',
  avatarCrop: { x: 12, y: 8, size: 41 },
  hdDraw(p, pose) {
    const swing = pose.state === 'attack' && (pose.frame === 1 || pose.frame === 2);
    const step = pose.state === 'move' ? [3,0,-3,0][pose.frame % 4] : 0;
    const x = 29 + Math.round(pose.leanX), y = 39 + Math.round(pose.breathY) + (swing ? 2 : 0);
    const bark = '#65391f', grain = '#c0813d', moss = '#226631', leaf = '#56b549';
    p.setPart(SPRITE_PART.LEGS);
    for (const [dx, foot, lift] of [[-8,-21,step],[6,15,-step],[-3,-7,0]]) {
      p.bezierRibbon([x+dx,y+7],[x+dx*1.5,y+19],[x+foot,65-Math.max(0,lift)],6.7,2.6,bark);
      p.bezierRibbon([x+dx,y+8],[x+dx*1.5-1,y+20],[x+foot-1,64-Math.max(0,lift)],3.3,0.7,grain);
      p.line(x+foot,63-lift/2,x+foot-3,65-lift/2,'#987751',2);
    }
    p.setPart(SPRITE_PART.BACK_ARM);
    p.bezierRibbon([x-9,y],[x-22,y-1],[x-23,y-15],6,2.3,bark);
    p.line(x-22,y-9,x-26,y-14,grain,2);
    p.setPart(SPRITE_PART.TORSO);
    p.poly([[x-11,y-14],[x-2,y-19],[x+10,y-14],[x+13,y-5],[x+10,y+5],[x+11,y+14],[x+3,y+16],[x-3,y+12],[x-11,y+15],[x-8,y+3],[x-13,y-4]],bark);
    p.bezierRibbon([x-7,y-13],[x-11,y+1],[x-5,y+12],4.2,1.3,grain);
    p.bezierRibbon([x+7,y-12],[x+13,y],[x+4,y+14],4,1.7,'#995925');
    p.bezierRibbon([x-9,y+4],[x+3,y+11],[x+11,y-2],2.4,1.4,moss);
    p.bezierRibbon([x-10,y+2],[x+3,y+9],[x+9,y],1.2,0.6,leaf);
    p.setPart(SPRITE_PART.FRONT_ARM);
    const wrist = swing ? x+25 : x+17, wristY = swing ? y-8 : y+11+step/2;
    p.bezierRibbon([x+8,y-6],[x+21,y-1],[wrist,wristY],5.2,3.5,bark);
    p.bezierRibbon([x+10,y-7],[x+21,y-2],[wrist,wristY],2.4,1.4,grain);
    for (let i=0;i<3;i++) p.bezierRibbon([wrist+i-1,wristY],[wrist+i+3,wristY+3],[wrist+i*2+1,wristY+7-i*2],1.9,0.6,moss);
    p.setPart(SPRITE_PART.HEADWEAR);
    for (const [dx, dy, radius] of [[-15,-16,7],[-8,-22,9],[1,-26,8],[10,-20,9],[16,-14,6],[0,-15,8]]) {
      p.ellipse(x+dx,y+dy,radius,radius*0.72,'#123a25');
      p.ellipse(x+dx-1,y+dy-2,radius-1,radius*0.53,moss);
      p.ellipse(x+dx-2,y+dy-3,radius*0.67,radius*0.32,'#409b38');
      drawSpiritLeaf64(p,x+dx-3,y+dy-3,-2,-1,moss,leaf,'#a3df65');
      drawSpiritLeaf64(p,x+dx+2,y+dy-3,1,-2,moss,'#409b38','#80ce58');
    }
    p.line(x+8,y-23,x+14,y-32,grain,2);
    p.line(x+12,y-28,x+18,y-29,grain,1);
    for (const [dx,dy] of [[-17,-11],[-14,-12],[11,-15],[15,-12]]) {
      p.bezierRibbon([x+dx,y+dy],[x+dx-2,y+dy+5],[x+dx+1,y+dy+9],1.4,0.5,moss);
      for (let i=0;i<3;i++) {
        const petalX = x+dx+(i%2), petalY = y+dy+3+i*2;
        p.ellipse(petalX,petalY,2-i*0.4,1.5,'#8445a6');
        p.hline(petalX-1,petalY-1,i===2 ? 1 : 2,i===0 ? '#cb8be5' : '#efb6eb');
      }
    }
    p.setPart(SPRITE_PART.FACE_FEATURES);
    p.line(x-5,y-6,x-1,y-4,'#483c37',3);
    p.line(x+4,y-5,x+9,y-8,'#483c37',3);
    p.line(x-4,y-5,x-1,y-4,'#ffc95d',1,true);
    p.line(x+5,y-5,x+8,y-7,'#ffe787',1,true);
    p.poly([[x+1,y-5],[x+4,y],[x-1,y+1]],'#cc9751');
    p.bezierRibbon([x-5,y+2],[x,y+8],[x+7,y+1],1.5,0.8,'#4d483e');
  },
};
