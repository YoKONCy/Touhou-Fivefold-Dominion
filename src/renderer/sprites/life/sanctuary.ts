import { drawCleanAnimeHair64, drawCleanAnimeSkirt64, drawKawaiiHead64, drawStaggeredLegs64, SPRITE_PART } from '../../hdPixelEngine';
import type { SpriteRigSpec } from '../../voxelSprites';
import { creatureExorcismCannonSpec } from './exorcismCannon';
import { drawShideTassel64, drawWrappedHand, HD_BASE } from './helpers';
import { creatureKaguraDancerSpec } from './kaguraDancer';
import { creatureOmamoriSamuraiSpec } from './omamoriSamurai';

const shideChild: SpriteRigSpec = {
  ...HD_BASE, backdropTop: '#201322', backdropBottom: '#3c141d', backdropGlow: '#f4777e',
  hdDraw(p, pose) {
    const swinging = pose.state === 'attack' && (pose.frame === 1 || pose.frame === 2);
    const stride = pose.state === 'move' ? pose.stepLift : 0;
    const sway = pose.flutter;
    const x = Math.round(28 + pose.leanX), y = Math.round(28 + pose.breathY - stride);
    const waist = y + 15;
    const vermilion = '#e02841', darkRed = '#6e0d1d', gold = '#f2c85b';
    p.setPart(SPRITE_PART.BACK_HAIR);
    p.ellipse(x - 4, y - 2, 10, 10, '#59281d');
    drawStaggeredLegs64(p, x, 50, 65, pose, {
      sockShadow: '#d9dfe8', sockLight: '#ffffff', shoeDark: '#5c121e', shoeMain: '#c4273e', shoeHighlight: gold,
    });
    p.setPart(SPRITE_PART.BACK_ARM);
    const left = x - 12, sleeve = y + 12 - (swinging ? 4 : 0);
    p.poly([[x - 4,y + 8],[left,sleeve - 2],[left - 3,sleeve + 6],[left + 3,sleeve + 10],[x - 2,y + 15]], '#adbdd6');
    p.poly([[x - 4,y + 8],[left,sleeve - 2],[left - 2,sleeve + 4],[left + 4,sleeve + 7],[x - 2,y + 13]], '#d5e0f0');
    drawCleanAnimeSkirt64(p, { waistX: x, waistY: waist, waistW: 11, hemY: 53, hemW: 23, swayX: sway, waveAmp: 1.6,
      colors: { deep: darkRed, shadow: '#a8182e', main: vermilion, light: '#f7546a', highlight: '#ff96a5' },
      trimBand: { offsetFromHem: 2, thickness: 1, color: gold } });
    p.setPart(SPRITE_PART.TORSO);
    p.poly([[x-5,y+7],[x+5,y+7],[x+8,y+12],[x+5,waist+1],[x-6,waist+1],[x-8,y+10]], '#d5e0f0');
    p.poly([[x-5,y+7],[x+4,y+8],[x+5,waist-1],[x-5,waist-1]], '#f2f7ff');
    p.line(x-5,y+7,x+4,y+14,'#a8182e',2);
    p.line(x+5,y+7,x-4,y+17,vermilion,2);
    p.rect(x-6,waist-2,13,4,darkRed);
    p.hline(x-6,waist-1,13,gold);
    drawKawaiiHead64(p,x,y,pose,{ irisDark:'#7a1226',irisMid:'#d5344e',irisGlow:'#ffbcc7' });
    drawCleanAnimeHair64(p,x,y,{
      deep:'#542419',dark:'#7d3a29',mid:'#a8573f',light:'#cf7c61',spec:'#ffd4b8',
      leftLockLen:8,rightLockLen:7,fluff:1,sway,
    });
    p.setPart(SPRITE_PART.HEADWEAR);
    p.poly([[x-6,y-11],[x-5,y-17],[x-1,y-21],[x+3,y-17],[x+5,y-11]], '#22243d');
    p.line(x-3,y-16,x-1,y-19,'#6779a8');
    p.hline(x-6,y-11,12,gold);
    const handX = x + (swinging ? 17 : 11), handY = y + 11 - (swinging ? 5 : 0);
    p.setPart(SPRITE_PART.FRONT_ARM);
    p.poly([[x+5,y+8],[handX,handY-2],[handX+1,handY+4],[x+7,y+18],[x+3,y+15]], '#fafdff');
    p.line(handX-2,handY-1,handX,handY+4,vermilion,2);
    p.setPart(SPRITE_PART.WEAPON);
    const tipX = handX+(swinging ? 9 : 4), tipY = handY-16;
    p.line(handX-2,handY+6,tipX,tipY,'#661c17',3);
    p.line(handX-1,handY+5,tipX,tipY,gold);
    p.line(tipX-6,tipY+1,tipX+6,tipY-1,'#a83c32',2);
    for (const dx of [-5,0,5]) drawShideTassel64(p,tipX+dx,tipY+1,sway,dx === 0 ? 4 : 3);
    drawWrappedHand(p,handX,handY);
  },
};

export const SANCTUARY_RIGS = {
  creature_shide_child: shideChild,
  creature_omamori_samurai: creatureOmamoriSamuraiSpec,
  creature_kagura_dancer: creatureKaguraDancerSpec,
  creature_exorcism_cannon: creatureExorcismCannonSpec,
};
