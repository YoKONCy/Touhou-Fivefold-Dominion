import {
  drawCleanAnimeHair64, drawCleanAnimeSkirt64, drawKawaiiHead64, drawStaggeredLegs64,
  SPRITE_PART, type HdPixelPainter,
} from '../../hdPixelEngine';
import type { RigPose, SpriteRigSpec } from '../../voxelSprites';
import { drawBlossom64, drawHollowRing64, drawSparkStar64, drawSpiritLeaf64, HD_NATURE_BASE } from './helpers';

const silk = {
  deep: '#103f40', shadow: '#17694f', main: '#249964', light: '#47cc8a', highlight: '#9aefbd',
};
const white = '#fffaf1', fold = '#cddae9', gold = '#ffe078', bronze = '#a56a2a';
const garnet = '#aa2950', coral = '#f16576';

function drawBrocadeSleeve(p: HdPixelPainter, sx: number, sy: number, wx: number, wy: number, front: boolean) {
  const d = front ? 1 : -1;
  const endX = wx - d*3, hemX = endX - d*3, hemY = wy + 10;
  p.setPart(front ? SPRITE_PART.FRONT_ARM : SPRITE_PART.BACK_ARM);
  p.poly([[sx,sy-2],[endX,wy-3],[wx,wy+1],[hemX,hemY+2],[sx-d*4,sy+11]],fold);
  p.poly([[sx,sy-2],[endX,wy-3],[wx-2*d,wy+1],[hemX,hemY-1],[sx-d*2,sy+8]],white);
  p.poly([[endX,wy-3],[wx+1*d,wy-1],[hemX+1*d,hemY+1],[hemX-3*d,hemY]],silk.deep);
  p.line(endX,wy-3,hemX-2*d,hemY,silk.light,2);
  p.line(endX-d,wy-3,hemX-3*d,hemY,gold);
  p.line(sx-d,sy+5,hemX-5*d,hemY-2,'#a6c8bb');
  p.ellipse(wx+1*d,wy-1,2.6,2,'#dfad9a');
  p.hline(wx-1,wy-2,4,'#ffebdb');
}

// 四颗勾玉嵌在中空祭轮上。转腕时玉轮侧转，中央始终透出底色。
function drawSpiritWheel(p: HdPixelPainter, cx: number, cy: number, rx: number, ry: number, pose: RigPose) {
  const angle = pose.state === 'attack' ? [-0.55,0.42,1.06,1.55][pose.frame] : pose.flutter*0.11;
  drawHollowRing64(p,cx,cy,rx,ry,0.70,'#196854','#4fc09b','#b5f6c8',SPRITE_PART.WEAPON,false);
  p.setPart(SPRITE_PART.WEAPON);
  const stones = [['#1e9970','#a4ffd2'],['#bb3a42','#ff9c60'],['#3274c2','#8ceaff'],[bronze,gold]];
  for (let i=0;i<4;i++) {
    const t = angle + i*Math.PI/2 - Math.PI/2;
    const x = cx + Math.cos(t)*(rx-0.7), y = cy + Math.sin(t)*(ry-0.8);
    p.ellipse(x,y,2,2,bronze);
    p.ellipse(x,y-0.5,1.5,1.5,stones[i][0]);
    p.px(x,y-1,stones[i][1],true);
  }
  p.line(cx-1,cy+ry,cx-2,cy+ry+4,bronze);
  p.bezierRibbon([cx-2,cy+ry+3],[cx-4-pose.flutter,cy+ry+5],[cx-3-pose.flutter*2,cy+ry+8],2.8,0.8,coral);
  if (pose.state === 'attack' && pose.frame === 2) drawSparkStar64(p,cx,cy,3,'#acffe2');
}

export const spiritCallerRig: SpriteRigSpec = {
  ...HD_NATURE_BASE, backdropTop: '#0b2028', backdropBottom: '#184538', backdropGlow: '#78f0c8',
  avatarCrop: { x: 9, y: 3, size: 40 },
  portraitCrop: { x: 2, y: 1, w: 60, h: 67 },
  hdDraw(p, pose) {
    const ritual = pose.state === 'attack', step = pose.state === 'move' ? pose.stride : 0;
    const sway = pose.flutter + step;
    const x = 28 + Math.round(pose.leanX * 0.65);
    const y = 23 + Math.round(pose.breathY - pose.stepLift * 0.55) + (ritual && pose.frame === 0 ? 2 : 0);
    const waist = y+19, hem = 61+Math.round(pose.breathY*0.6);
    const spread = ritual ? [0,4,8,2][pose.frame] : 0;

    // 乌青长发的冷色亮带和暖白上衣分开，背后留出长发束与羽衣两条轮廓。
    p.setPart(SPRITE_PART.BACK_HAIR);
    p.bezierRibbon([x-5,y-5],[x-11,y+10],[x-10-sway*2,y+25],10,5.0,'#232549');
    p.bezierRibbon([x-7,y-4],[x-14,y+13],[x-14-sway*2,y+24],6.4,0.9,'#374775');
    p.bezierRibbon([x-7,y-2],[x-10,y+6],[x-12-sway,y+15],3.4,1,'#688db1');
    p.bezierRibbon([x+4,y-4],[x+13,y+12],[x+9-sway,y+25],7,2.6,'#293452');
    p.setPart(SPRITE_PART.BACK_ACC);
    p.bezierRibbon([x-7,y+10],[x-17,y+12],[x-20-sway,y+23-spread],5,2,silk.main);
    p.bezierRibbon([x-8,y+9],[x-18,y+13],[x-20-sway,y+23-spread],2,0.7,silk.highlight);

    drawStaggeredLegs64(p,x,50,66,pose,{
      sockShadow:fold, sockLight:white, shoeDark:'#45273b', shoeMain:'#873c44', shoeHighlight:'#f6c567',
    });
    drawCleanAnimeSkirt64(p,{
      waistX:x, waistY:waist, waistW:12, hemY:hem, hemW:30+spread*0.4,
      tiltRight:0.8, archDepth:2.1, waveLobes:3, waveAmp:1.5, swayX:-sway*1.3,
      colors:silk, trimBand:{offsetFromHem:2,thickness:1.3,color:gold,shadowColor:bronze},
      petticoat:{peekDepth:1.6,shade:fold,main:white,highlight:'#ffffff'},
    });
    // 前后两幅衣襟错开，一幅是白地叶纹，一幅露出深绿褶裥。
    p.setPart(SPRITE_PART.SKIRT);
    const skirtX = x-4-sway;
    p.poly([[x-7,waist-1],[x+1,waist],[skirtX+1,hem-3],[skirtX-7,hem],[skirtX-11,hem-3]],fold);
    p.poly([[x-6,waist],[x,waist],[skirtX-1,hem-4],[skirtX-7,hem-2],[skirtX-10,hem-4]],white);
    p.line(x,waist+2,skirtX-1,hem-4,gold);
    p.bezierRibbon([skirtX-8,hem-4],[skirtX-3,hem-9],[skirtX-2,hem-13],1.6,0.6,silk.main);
    p.line(skirtX-5,hem-7,skirtX-8,hem-9,silk.light,2);
    p.line(skirtX-3,hem-10,skirtX,hem-10,silk.main,1);

    const backX = x-13-spread*0.7, backY = y+17-spread;
    drawBrocadeSleeve(p,x-5,y+10,backX,backY,false);
    p.setPart(SPRITE_PART.TORSO);
    p.poly([[x-6,y+7],[x+5,y+7],[x+8,y+11],[x+5,waist+1],[x-7,waist+1],[x-9,y+10]],fold);
    p.poly([[x-5,y+7],[x+4,y+7],[x+6,y+11],[x+3,waist],[x-5,waist]],white);
    p.line(x-5,y+7,x+3,y+14,silk.shadow,2);
    p.line(x+5,y+7,x-4,waist-2,silk.main,2);
    p.line(x+5,y+8,x,waist-5,gold);
    // 梅红结绳穿过青玉带扣，在翠色衣摆上留一处暖色重心。
    p.setPart(SPRITE_PART.APRON_WAIST);
    p.rect(x-7,waist-3,14,4,garnet);
    p.hline(x-7,waist-3,13,coral);
    p.hline(x-6,waist,13,bronze);
    p.ellipse(x+3,waist-1,2,2,gold);
    p.px(x+3,waist-1,silk.light);
    p.bezierRibbon([x+4,waist],[x+9,waist+4],[x+7+sway,waist+11],2.5,1,garnet);
    p.px(x+7+sway,waist+11,gold);

    drawKawaiiHead64(p,x,y,pose,{skinMain:'#ffe6d8',skinLight:'#fff8f2',skinShade:'#dfb4a0',
      irisDark:'#804418',irisMid:'#df9134',irisGlow:'#ffe39c',lashColor:'#382441',blushColor:'#ff9aa4'});
    drawCleanAnimeHair64(p,x,y,{deep:'#242749',dark:'#374770',mid:'#526f9c',light:'#80a4c2',spec:'#c8e4eb',
      leftLockLen:11,rightLockLen:7,fluff:2,sway:sway*0.6});
    // 折成扇面的榊叶斜插在发髻后，金簪下的紫藤随步轻摆。
    p.setPart(SPRITE_PART.HEADWEAR);
    p.ellipse(x-9,y-8,4.7,4.8,'#293353');
    p.bezierRibbon([x-12,y-5],[x-6,y-14],[x+2,y-12],2.6,1.4,bronze);
    p.line(x-12,y-4,x-5,y-13,gold);
    drawSpiritLeaf64(p,x-13,y-12,-1,-1.3,silk.deep,silk.main,silk.highlight);
    drawSpiritLeaf64(p,x-10,y-15,0,-1,silk.deep,silk.light,'#d2ffbd');
    drawSpiritLeaf64(p,x-6,y-15,0.9,-1,silk.deep,silk.main,silk.highlight);
    drawBlossom64(p,x-10,y-9,'#b54673','#ff99b6',gold);
    p.line(x-11,y-7,x-12+sway,y+2,bronze);
    for (const [dx,dy] of [[-13,0],[-11,2],[-12,5]]) {
      p.ellipse(x+dx+sway,y+dy,1.3,2.0,'#9861bb');
      p.px(x+dx+sway,y+dy-1,'#ecd3ff');
    }
    const wristX = ritual ? [x+6,x+11,x+13,x+10][pose.frame] : x+11;
    const wristY = ritual ? [y+16,y+9,y+10,y+14][pose.frame] : y+15+step;
    drawBrocadeSleeve(p,x+5,y+10,wristX,wristY,true);
    const wheelX = wristX+7, wheelY = wristY-6;
    drawSpiritWheel(p,wheelX,wheelY,ritual ? [4.5,6.3,8.2,6.7][pose.frame] : 6.7,9,pose);
    if (ritual && pose.frame === 2) {
      drawSpiritLeaf64(p,wheelX+8,wheelY-7,1,-1,'#24876b','#78e5ab','#d4ffe2',true);
      drawSparkStar64(p,wheelX+9,wheelY+2,1,'#c3ffde');
    }
  },
};
