import { drawCleanAnimeHair64, drawKawaiiHead64, drawSlashArc64, SPRITE_PART, type HdPixelPainter } from '../../hdPixelEngine';
import type { SpriteRigSpec } from '../../voxelSprites';
import { drawWrappedHand, HD_BASE } from './helpers';

const hakama = { deep: '#122454', shadow: '#1e3c80', blue: '#2e5ec2', light: '#5287ed' };
const lacquer = { dark: '#291829', red: '#9c1635', cord: '#e3304f', gold: '#edbd52' };

function drawSandal(p: HdPixelPainter, x: number, y: number) {
  p.poly([[x-2,y-6],[x+2,y-6],[x+2,y-3],[x+5,y-1],[x+4,y],[x-3,y]], '#acbad3');
  p.line(x-1,y-5,x+1,y-2,'#f5f9ff',3);
  p.line(x-2,y-2,x+1,y-3,lacquer.red,2);
  p.hline(x-3,y,9,'#332338');
  p.hline(x+1,y-1,4,'#d7ab61');
}

export const creatureOmamoriSamuraiSpec: SpriteRigSpec = {
  ...HD_BASE,
  backdropTop: '#10182d', backdropBottom: '#233255', backdropGlow: '#628bd3',
  avatarCrop: { x: 13, y: 12, size: 41 },
  hdDraw(p, pose) {
    const cut = pose.state === 'attack' && pose.frame === 1;
    const follow = pose.state === 'attack' && pose.frame === 2;
    const drawn = cut || follow;
    const step = pose.state === 'move' ? Math.round(5 * pose.stride) : 0;
    const hipX = Math.round(26 + pose.leanX * 0.7);
    const hipY = Math.round(48 + pose.breathY - pose.stepLift + (cut ? 2 : 0));
    const faceX = hipX + (drawn ? 11 : 7), faceY = hipY - (follow ? 17 : 16);
    const backFoot = 13 + step, frontFoot = 43 - step + (drawn ? 3 : 0);
    const backY = 64 - Math.max(0,step), frontY = 66 + Math.min(0,step);
    const flutter = Math.round(pose.flutter * 2);

    // 後脚蹬地，前腿屈膝；两片袴分别包住膝盖，腰线始终压在两脚之间。
    p.setPart(SPRITE_PART.LEGS);
    drawSandal(p,backFoot,backY);
    drawSandal(p,frontFoot,frontY);
    const knee = frontFoot + 2, rear = backFoot + 3;
    p.poly([[hipX-3,hipY-1],[hipX+4,hipY+3],[hipX-2,hipY+10],[rear+2,backY-5],[rear-5,backY-6],[rear-5,backY-10]],hakama.deep);
    p.poly([[hipX-4,hipY],[hipX+1,hipY+3],[rear+1,backY-7],[rear-4,backY-9]],hakama.shadow);
    p.line(hipX-3,hipY+3,rear-2,backY-10,hakama.blue,2);
    p.poly([[hipX-4,hipY],[hipX+3,hipY-2],[knee,hipY+3],[knee+2,hipY+7],[frontFoot+3,frontY-6],[frontFoot-4,frontY-6],[frontFoot-6,hipY+10],[hipX+1,hipY+8]],hakama.deep);
    p.poly([[hipX-1,hipY],[hipX+5,hipY-1],[knee,hipY+4],[knee,hipY+7],[frontFoot-3,frontY-8],[frontFoot-4,hipY+9]],hakama.blue);
    p.poly([[hipX+2,hipY+1],[hipX+6,hipY],[knee-1,hipY+4],[knee-3,hipY+6]],hakama.light);
    p.line(hipX+5,hipY+4,knee-6,hipY+8,hakama.shadow,2);
    p.hline(frontFoot-3,frontY-7,7,'#8298c5');

    p.setPart(SPRITE_PART.BACK_HAIR);
    const knotX = faceX-9, knotY = faceY-9;
    p.bezierRibbon([knotX,knotY],[knotX-10,knotY-7],[knotX-12+flutter,knotY+8],6,1.2,'#1d2040');
    p.bezierRibbon([knotX,knotY-1],[knotX-8,knotY-5],[knotX-11+flutter,knotY+4],3,1,'#415180');
    p.bezierRibbon([knotX,knotY],[knotX-7,knotY+9],[knotX-15+flutter,knotY+8],2,1,lacquer.cord);

    p.setPart(SPRITE_PART.TORSO);
    p.poly([[faceX-5,faceY+6],[faceX+5,faceY+7],[faceX+4,faceY+13],[hipX+4,hipY+2],[hipX-8,hipY],[hipX-6,hipY-7]],'#172342');
    p.poly([[faceX-4,faceY+6],[faceX+4,faceY+7],[faceX+1,faceY+13],[hipX,hipY-2],[hipX-5,hipY-3]],'#4268a0');
    p.line(faceX-4,faceY+7,faceX,faceY+12,'#dde8fc',2);
    p.line(faceX+4,faceY+7,hipX-1,hipY-3,'#ffffff',2);
    p.line(hipX-7,hipY-1,hipX+5,hipY+1,lacquer.dark,4);
    p.line(hipX-7,hipY-2,hipX+5,hipY,lacquer.cord,2);
    // 朱绳串紧三枚肩甲。御守从肩甲下垂，腰间给刀鞘留出完整轮廓。
    p.setPart(SPRITE_PART.BACK_ARM);
    for (let i=0; i<3; i++) {
      const x = faceX-9-i, y = faceY+7+i*2;
      p.poly([[x,y],[x+6,y-1],[x+6,y+1],[x-1,y+2]],'#26385e');
      p.line(x,y,x+5,y-1,'#a8bde0');
      p.px(x+1,y+1,lacquer.cord);
    }
    p.line(faceX-11,faceY+12,hipX-8,hipY-1,'#e6ad98',3);
    p.line(hipX-8,hipY-1,hipX-3,hipY+1,'#ffe2ce',2);
    p.poly([[faceX-13,faceY+11],[faceX-10,faceY+12],[faceX-12,faceY+17],[faceX-15,faceY+16]],'#fff2ce');
    p.line(faceX-12,faceY+13,faceX-13,faceY+15,lacquer.red);

    drawKawaiiHead64(p,faceX,faceY,pose,{ irisDark:'#81351b', irisMid:'#c97b28', irisGlow:'#ffe59b' });
    drawCleanAnimeHair64(p,faceX,faceY,{
      deep:'#191a32',dark:'#2c2f50',mid:'#444c73',light:'#6779a8',spec:'#b2c9ef',
      leftLockLen:8,rightLockLen:6,fluff:1,sway:pose.flutter,
    });
    p.setPart(SPRITE_PART.HEADWEAR);
    p.bezierRibbon([faceX-9,faceY-6],[faceX-1,faceY-9],[faceX+8,faceY-7],2,1,lacquer.red);
    p.line(knotX-2,knotY+1,knotX,knotY-2,lacquer.cord,2);
    p.px(knotX,knotY-2,lacquer.gold);

    // 鞘口系在左腰。只有拔刀的两帧将刀柄从鞘口分离。
    const mouthX = hipX+2, mouthY = hipY;
    p.setPart(SPRITE_PART.WEAPON);
    p.bezierRibbon([mouthX,mouthY],[hipX-10,hipY+5],[hipX-22,hipY+6],4,2.5,'#211729');
    p.bezierRibbon([mouthX-1,mouthY],[hipX-11,hipY+4],[hipX-20,hipY+5],2,1,'#80314a');
    p.line(hipX-22,hipY+5,hipX-21,hipY+7,lacquer.gold,2);
    p.line(mouthX-1,mouthY-2,mouthX+1,mouthY+1,lacquer.gold,2);
    drawWrappedHand(p,mouthX-4,mouthY+1);

    const handX = drawn ? faceX+(cut ? 7 : 10) : mouthX+5;
    const handY = drawn ? faceY+(cut ? 8 : 2) : mouthY-2;
    p.setPart(SPRITE_PART.FRONT_ARM);
    const elbow = drawn ? faceX+2 : faceX+6;
    p.poly([[faceX+3,faceY+8],[faceX+6,faceY+8],[elbow+3,faceY+13],[elbow,faceY+16],[faceX+1,faceY+12]],hakama.shadow);
    p.line(faceX+5,faceY+9,elbow+2,faceY+13,hakama.light,2);
    p.line(elbow,faceY+14,handX,handY,'#364962',4);
    p.line(elbow,faceY+13,handX,handY-1,'#a6b9d8',2);
    p.setPart(SPRITE_PART.WEAPON);
    if (drawn) {
      const tipX = cut ? 62 : 54, tipY = cut ? handY-5 : handY-22;
      const guardX = handX+(cut ? 3 : 1), guardY = handY-(cut ? 1 : 3);
      p.line(handX-2,handY+2,guardX,guardY,lacquer.red,3);
      p.bezierRibbon([guardX,guardY],[tipX-6,(tipY+guardY)/2+2],[tipX,tipY],3,0.8,'#98b4db');
      p.bezierRibbon([guardX,guardY-1],[tipX-6,(tipY+guardY)/2],[tipX,tipY],1.4,0.6,'#f5f9ff');
      p.line(guardX-1,guardY-2,guardX+2,guardY+1,lacquer.gold,2);
      if (cut) drawSlashArc64(p,handX,handY-1,15,15,-1.45,-0.12,'#848dbf','#dae8ff','#fffaf1');
    } else {
      p.line(mouthX+1,mouthY, mouthX+10,mouthY-4,lacquer.dark,3);
      p.line(mouthX+2,mouthY-1,mouthX+9,mouthY-4,lacquer.cord,2);
      p.px(mouthX+8,mouthY-3,'#fff1ce');
      p.line(mouthX+1,mouthY-2,mouthX+3,mouthY+1,lacquer.gold);
    }
    drawWrappedHand(p,handX,handY);
  },
};
