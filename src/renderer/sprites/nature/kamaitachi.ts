import { drawSlashArc64, SPRITE_PART, type HdPixelPainter } from '../../hdPixelEngine';
import type { SpriteRigSpec } from '../../voxelSprites';
import { HD_NATURE_BASE } from './helpers';

type Point = [number, number];

// 先定腕骨，再把镰刃绕腕旋转；跑动时收刃，挥斩时亮出完整月牙。
function drawSickle(p: HdPixelPainter, wrist: Point, angle: number, scale: number, near: boolean) {
  const c = Math.cos(angle) * scale, s = Math.sin(angle) * scale;
  const point = (x: number, y: number): Point => [wrist[0] + c*x - s*y, wrist[1] + s*x + c*y];
  p.setPart(near ? SPRITE_PART.WEAPON : SPRITE_PART.BACK_ARM);
  p.poly([point(-2, 2), point(1, 3), point(6, 1), point(10, -4), point(11, -10),
    point(9, -16), point(4, -21), point(5, -15), point(5, -10), point(2, -5), point(-2, -2)],
    near ? '#316b82' : '#354f72');
  p.poly([point(1, 1), point(5, 0), point(9, -5), point(10, -10), point(8, -15),
    point(5, -19), point(7, -12), point(6, -7), point(3, -3)], near ? '#a5e7ea' : '#84a8c5');
  p.bezierRibbon(point(3, 1), point(14, -6), point(8, -15), 2.1, 0.7, near ? '#f4ffff' : '#ccdfef');
  p.bezierRibbon(point(-1, -1), point(2, -4), point(5, -8), 2.3, 0.6, near ? '#33bdad' : '#578f9c');
  p.line(...point(-2, 1), ...point(0, -2), near ? '#e9a738' : '#b8752e', 2);
}

// 乌尾、短圆耳与浅色喉斑是鼬的识别点，背毛和四肢共用暖褐到琥珀的色阶。
const fur = {
  dark: '#733825', shade: '#ae4e24', amber: '#e3852d', gold: '#ffc159',
  light: '#ffdb85', cream: '#fff2cf', throat: '#e4ba88', ink: '#352b3e',
};

export const kamaitachiRig: SpriteRigSpec = {
  ...HD_NATURE_BASE, backdropTop: '#172023', backdropBottom: '#344033', backdropGlow: '#75daba',
  avatarCrop: { x: 25, y: 15, size: 33 },
  portraitCrop: { x: 2, y: 9, w: 60, h: 57 },
  hdDraw(p, pose) {
    const frame = pose.frame;
    const attack = pose.state === 'attack', move = pose.state === 'move';
    const slash = attack && (frame === 1 || frame === 2);
    const crouch = attack && frame === 0;
    const stretch = move ? pose.stride : 0;
    const lift = slash ? 7 : move ? Math.round(pose.stepLift * 2) : 0;
    const shift = Math.round(pose.leanX * 0.65);
    const hip: Point = [21 + shift - stretch * 2, 50 - lift + (crouch ? 3 : 0)];
    const shoulder: Point = [35 + shift + stretch, 43 - lift + (crouch ? 7 : 0) + Math.round(pose.breathY)];
    const [hx, hy] = [shoulder[0] + 4, shoulder[1] - (move || slash ? 9 : 12)];
    const [tx, ty] = [9 - stretch * 2, 31 + Math.round(pose.flutter * 2) - (slash ? 5 : 0)];

    p.setPart(SPRITE_PART.BACK_ACC);
    p.bezierRibbon(hip, [1, hip[1]+6], [tx-2, ty+4], 8.5, 6.5, fur.shade);
    p.bezierRibbon([hip[0]-1,hip[1]-1], [4,hip[1]+2], [tx-2,ty+3], 7, 4.8, fur.amber);
    p.bezierRibbon([13,hip[1]-1], [3,hip[1]-2], [tx-1,ty+2], 2.6, 2, fur.gold);
    p.bezierRibbon([tx-2,ty+5], [tx+7,ty-1], [tx+4,ty-10], 7.2, 1, fur.ink);
    p.bezierRibbon([tx-3,ty+3], [tx+2,ty], [tx+4,ty-6], 2.5, 1, '#675274');

    const hindFoot: Point = [16 + stretch * 7 + shift - (slash ? 5 : 0), 63 - lift];
    const farFoot: Point = [21 - stretch * 8 + shift, 61 - lift];
    const hindLeg = (foot: Point, near: boolean) => {
      p.setPart(near ? SPRITE_PART.TORSO : SPRITE_PART.LEGS);
      const knee: Point = [hip[0] + (near ? 3 : 1), hip[1]+5];
      p.bezierRibbon(hip, knee, [foot[0]-3,foot[1]-2], near ? 9 : 6, 3.6, near ? fur.shade : fur.dark);
      if (near) p.bezierRibbon([hip[0],hip[1]+1], knee, [foot[0]-3,foot[1]-3], 6.5, 1.7, fur.amber);
      p.ellipse(foot[0],foot[1],4,1.9,near ? fur.amber : fur.shade);
      p.hline(foot[0],foot[1]-1,3,near ? fur.cream : fur.gold);
    };
    hindLeg(farFoot, false);
    const farWrist: Point = [shoulder[0]+9-stretch*3, shoulder[1]+9+(crouch ? 1 : -2)];
    p.setPart(SPRITE_PART.BACK_ARM);
    p.bezierRibbon(shoulder, [shoulder[0]+1,shoulder[1]+11], farWrist, 5, 3, fur.dark);
    drawSickle(p, farWrist, slash ? 0.65 : 0.24, 0.7, false);

    p.setPart(SPRITE_PART.TORSO);
    p.ellipse(hip[0], hip[1], 8.5, 6.8, fur.shade);
    p.bezierRibbon(hip, [29 + shift,hip[1]+2], shoulder, 13, 13, fur.shade);
    p.bezierRibbon([hip[0]-3,hip[1]-1], [30+shift,hip[1]-4], [shoulder[0],shoulder[1]-2], 10, 11, fur.amber);
    p.bezierRibbon([hip[0]-4,hip[1]-3], [27+shift,hip[1]-5], [shoulder[0]-1,shoulder[1]-6], 3.8, 2, fur.gold);
    p.bezierRibbon([hip[0]+6,hip[1]+4], [shoulder[0]+1,hip[1]+4], [hx+1,hy+3], 3, 9, fur.throat);
    p.bezierRibbon([shoulder[0]+1,shoulder[1]+5], [hx+2,shoulder[1]], [hx+1,hy+3], 4.5, 7, fur.cream);
    hindLeg(hindFoot, true);

    p.setPart(SPRITE_PART.NECK_HEAD);
    p.bezierRibbon([shoulder[0]-2,shoulder[1]], [hx-6,hy+7], [hx-2,hy+1], 10, 9, fur.amber);
    // 手绘脸谱把眉眼、吻尖和颊边的暖白毛簇放在同一像素层。
    p.stamp(hx-10, hy-9, [
      '.....ss........ss......',
      '...sAGGs......sGGs.....',
      '..sAGrrGAAaaaAGrrGs....',
      '..sGGrsLLLLGGGGsGGs....',
      '...aAGLLLLLLLGGGgaa....',
      '...aGLLLLLGGGGGGGaa....',
      '..aGGGGGGGGGGGGGGAaa...',
      '..aGGGaassGGGGsGGGAaa..',
      '.aGAaaGGGGGGGGGAaGAAa..',
      '.aAAACCccGGGGGGAcCcCCc.',
      '..aaCCCCCCccGGGCCCCCCIk',
      '...aCCCCCCCCCCCCCCCCIkk',
      '..aacCCCCCCCCCCCCCCc...',
      '...aaccCCCCCCcccsc.....',
      '.....acccCCCCcc........',
      '......accCCcc..........',
    ], { s:fur.dark, a:fur.shade, A:fur.amber, G:fur.gold, L:fur.light, c:fur.throat,
      C:fur.cream, r:'#e59377', k:fur.ink, I:'#767283' });
    p.setPart(SPRITE_PART.FACE_FEATURES);
    const eyeX = hx+2, eyeY = hy-1;
    p.line(eyeX-3,eyeY-1,eyeX+2,eyeY,fur.ink,1);
    if (!pose.blink) {
      p.rect(eyeX-1,eyeY,4,3,fur.ink);
      p.hline(eyeX,eyeY+2,2,'#36c69f');
      p.px(eyeX,eyeY,'#ffffff',true);
    }
    p.px(hx+7,hy,'#64382f');
    p.hline(hx+6,hy+4,3,'#8a584b');
    if (slash) p.px(hx+7,hy+4,'#ffffff');
    p.setPart(SPRITE_PART.APRON_WAIST);
    p.bezierRibbon([shoulder[0]-5,shoulder[1]-6], [shoulder[0],shoulder[1]-1], [shoulder[0]+6,shoulder[1]-2], 3.4, 2, '#18735a');
    p.line(shoulder[0]-4,shoulder[1]-7,shoulder[0]+1,shoulder[1]-4,'#66dfaa',1);
    p.ellipse(shoulder[0]+3,shoulder[1],2.1,2.2,'#bd7628');
    p.hline(shoulder[0]+2,shoulder[1]-1,3,'#ffde77');

    const wrist: Point = attack
      ? ([[28,50],[42,37],[42,48],[39,56]] as Point[])[frame]
      : [38 + shift + stretch * 4, 57 - lift - Math.max(0,stretch)*4];
    p.setPart(SPRITE_PART.FRONT_ARM);
    p.bezierRibbon([shoulder[0]-2,shoulder[1]+1], [shoulder[0]-6,shoulder[1]+11], wrist, 7.8, 4.0, fur.shade);
    p.bezierRibbon([shoulder[0]-2,shoulder[1]], [shoulder[0]-4,shoulder[1]+9], [wrist[0],wrist[1]-1], 5.4, 2.8, fur.gold);
    p.ellipse(wrist[0],wrist[1],2.8,2.2,fur.cream);
    drawSickle(p, wrist, attack ? [-1.4,0.95,1.85,0.22][frame] : 0.35 + stretch*0.23, 1, true);
    if (slash) {
      drawSlashArc64(p,43,38,17,15,frame===1 ? -1.16 : 0.12,frame===1 ? 0.25 : 1.48,
        '#219b8d','#83ebcc','#f4ffff');
    }
  },
};
