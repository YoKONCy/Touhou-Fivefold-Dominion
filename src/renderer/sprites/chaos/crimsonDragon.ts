/**
 * 红莲魔龙的战场绘谱。双翼错开半个翼幅，颈、下颌与四肢各有独立的支点。
 */
import { SPRITE_PART, type HdPixelPainter } from '../../hdPixelEngine';
import type { RigPose, SpriteRigSpec } from '../../voxelSprites';
import { drawSparkStar64, HD_BASE } from './helpers';

const scale = {
  k: '#260512', d: '#470b1f', b: '#6e1026', r: '#9c1632', m: '#bf1c3b',
  v: '#de2847', p: '#f24460', l: '#ff7890', a: '#a85714', g: '#d9982b',
  y: '#ffe478', h: '#fff5bd',
};

export const CREATURE_CRIMSON_DRAGON_RIG_SPEC: SpriteRigSpec = {
  ...HD_BASE,
  width: 84,
  originX: 42,
  backdropTop: '#140510',
  backdropBottom: '#3d0a1c',
  backdropGlow: '#ff3852',
  avatarCrop: { x: 43, y: 3, size: 37 },
  portraitCrop: { x: 2, y: 2, w: 80, h: 67 },
  hdDraw: (p: HdPixelPainter, pose: RigPose) => {
    const flying = pose.state === 'move';
    const attack = pose.state === 'attack';
    const blowing = attack && (pose.frame === 1 || pose.frame === 2);
    const phase = pose.phase * Math.PI * 2;
    const bodyX = blowing ? 34 : Math.round(38 + pose.leanX * 0.65);
    const bob = flying ? [-2, 0, 1, -1][pose.frame] : Math.round(pose.breathY);
    const flap = flying ? [-4, 7, 2, -3][pose.frame] : Math.round(Math.sin(phase) * 2);
    const tailLift = Math.round(pose.flutter * 3);

    // 远翼露出窄长的第二片翼膜，前沿的腕爪与龙首错开。
    p.setPart(SPRITE_PART.BACK_ACC);
    const farWrist = Math.max(4, 8 + bob + Math.round(flap * 0.55));
    const farX = bodyX + 4;
    const farTip = bodyX + 18;
    p.poly([[bodyX + 1, 40 + bob], [bodyX + 1, 22 + bob], [farX, farWrist],
      [farTip - 5, farWrist - 2], [farTip, farWrist + 6], [farTip - 5, farWrist + 4],
      [farTip - 6, farWrist + 11], [farTip - 11, farWrist + 9], [farTip - 15, farWrist + 16],
      [farX - 2, farWrist + 12], [bodyX + 9, 34 + bob]], scale.d);
    p.poly([[bodyX + 6, 33 + bob], [farX, farWrist + 2], [farTip - 5, farWrist],
      [farTip - 1, farWrist + 5], [farTip - 7, farWrist + 3], [farTip - 7, farWrist + 9],
      [farTip - 12, farWrist + 7], [farTip - 15, farWrist + 12], [farX, farWrist + 9]], scale.r);
    p.poly([[farX + 2, farWrist + 3], [farTip - 6, farWrist], [farTip - 5, farWrist + 2],
      [farTip - 10, farWrist + 3], [farTip - 9, farWrist + 6]], scale.p);
    p.line(farX, farWrist + 1, farTip - 7, farWrist + 9, scale.b);
    p.line(farX, farWrist + 1, farTip - 15, farWrist + 13, scale.b);
    p.bezierRibbon([bodyX + 5, 36 + bob], [bodyX, 19 + bob], [farX, farWrist], 3, 1, scale.m);
    p.line(farX, farWrist, farTip - 5, farWrist - 2, scale.p);
    p.line(farX, farWrist, farX + 4, farWrist - 3, scale.y);

    // 近翼的三片透光膜分别收进指骨之间，末梢留出弧形缺口。
    const wristX = bodyX - 16;
    const wristY = 11 + bob + flap;
    const tipX = Math.max(2, bodyX - 35);
    const tipY = 24 + bob + flap;
    const lowY = 41 + bob + Math.round(flap * 0.8);
    p.poly([[bodyX + 1, 38 + bob], [bodyX - 7, 26 + bob], [wristX, wristY],
      [wristX - 7, wristY + 1], [tipX, tipY], [tipX + 4, tipY - 1],
      [tipX + 5, tipY + 3], [tipX + 1, lowY], [tipX + 8, lowY - 5],
      [tipX + 11, lowY - 5], [tipX + 11, lowY + 3], [tipX + 17, lowY - 2],
      [tipX + 20, lowY - 2], [tipX + 22, lowY + 5], [bodyX - 6, 40 + bob]], scale.k);
    p.poly([[wristX, wristY + 2], [wristX - 7, wristY + 3], [tipX + 3, tipY - 1],
      [tipX + 7, tipY - 1], [tipX + 2, lowY - 3], [tipX + 9, lowY - 8]], scale.m);
    p.poly([[wristX, wristY + 3], [tipX + 10, lowY - 7], [tipX + 13, lowY - 7],
      [tipX + 12, lowY], [tipX + 17, lowY - 5]], scale.v);
    p.poly([[wristX + 2, wristY + 5], [tipX + 18, lowY - 5], [tipX + 21, lowY - 5],
      [tipX + 22, lowY + 1], [bodyX - 7, 38 + bob]], scale.r);
    p.bezierRibbon([bodyX + 1, 39 + bob], [bodyX - 12, 26 + bob], [wristX, wristY], 5.6, 2.4, scale.b);
    p.bezierRibbon([bodyX + 1, 37 + bob], [bodyX - 9, 24 + bob], [wristX, wristY], 2.8, 1, scale.p);
    p.bezierRibbon([wristX, wristY], [wristX - 9, wristY - 1], [tipX, tipY], 2, 0.6, scale.l);
    p.line(wristX, wristY + 1, tipX + 2, lowY - 2, scale.r);
    p.line(wristX + 1, wristY + 3, tipX + 12, lowY + 1, scale.b);
    p.line(wristX + 2, wristY + 3, tipX + 22, lowY + 2, scale.d);
    p.stamp(wristX - 2, wristY - 5, ['..g', '.gh', '.gy', '.ay', 'bayg', 'mbb'], scale);
    p.bezierRibbon([wristX - 3, wristY + 4], [tipX + 8, tipY], [tipX + 3, lowY - 5], 2.4, 0.5, scale.p);
    p.bezierRibbon([wristX, wristY + 5], [wristX - 1, tipY + 5], [tipX + 13, lowY - 4], 2.4, 0.6, '#ff6a33');
    p.line(wristX + 2, wristY + 9, tipX + 21, lowY - 4, scale.v);

    // 尾根从髋后绕回，末段渐细并向上翻出尾刃。
    const tailY = 44 + bob + tailLift;
    p.bezierRibbon([bodyX - 6, 46 + bob], [bodyX - 20, 61 + bob], [tipX + 4, 52 + bob], 9, 4, scale.d);
    p.bezierRibbon([bodyX - 7, 46 + bob], [bodyX - 21, 58 + bob], [tipX + 4, 51 + bob], 6, 2, scale.m);
    p.bezierRibbon([tipX + 4, 52 + bob], [tipX - 1, 48 + bob], [tipX + 2, tailY], 3.6, 1, scale.v);
    p.stamp(tipX, tailY - 4, ['....y', '...gy', '..yp', '.gvb', '.vb', '.b'], scale);

    // 后排两足压暗并略抬高，前排的膝、跗、趾分别折转。
    p.setPart(SPRITE_PART.LEGS);
    const footY = flying ? 58 + bob : 63;
    p.bezierRibbon([bodyX - 4, 45 + bob], [bodyX - 7, 53 + bob],
      [bodyX - 3, footY - 3], 6, 2.5, scale.b);
    p.line(bodyX - 3, footY - 3, bodyX + 2, footY, scale.r, 2);
    p.px(bodyX + 3, footY, scale.g);
    p.bezierRibbon([bodyX + 12, 39 + bob], [bodyX + 8, 48 + bob],
      [bodyX + 14, footY - 5], 5, 2, scale.b);
    p.line(bodyX + 14, footY - 5, bodyX + 19, footY - 4, scale.g, 2);

    // 龙背鳞片沿髋到肩层层抬高，腹侧金鳞沿胸腔转面。
    p.setPart(SPRITE_PART.TORSO);
    p.poly([[bodyX - 16, 47 + bob], [bodyX - 10, 38 + bob], [bodyX, 34 + bob],
      [bodyX + 9, 31 + bob], [bodyX + 16, 35 + bob], [bodyX + 14, 43 + bob],
      [bodyX + 6, 49 + bob], [bodyX - 5, 52 + bob], [bodyX - 13, 52 + bob]], scale.d);
    p.stamp(bodyX - 15, 35 + bob, [
      '..............rrrmppprr', '..........brrmmvppplpvvmrr', '........brmvvpppmmvvvppvmrb',
      '......brmvpplpvbbbrmvvpmmbbb', '....brmvppmmvbb.rmmvvvmbbb', '...rmvvlvbbbrmmvvppvmbb',
      '..rmvpppmmvvpppvmmbbr', '.rmppmmmvppvlvmmbrmvv', 'bmvmmbrvplpvmbbrmvpvm',
      'rrrbrmvvpmmbbrmvppvmb', 'bbrmvvpvmmbrrvvvmbb', '.rmvvmmmbrrmvvmmb',
      '..rmbbbrrmvvmmbb', '...bbrrmmmbb',
    ], scale);
    p.stamp(bodyX - 10, 40 + bob, [
      '..bpppvm....bppvm', '.mpplvmb..rmplvm', 'mvvvmb...mvvmb..b',
      '..b...bmvpvm..rmm', '....rmvplvm..mpvm', '...mvvvmb..bvvmb',
    ], scale);
    for (let i = 0; i < 4; i++) {
      const x = bodyX + 9 - i;
      const y = 36 + bob + i * 3;
      p.poly([[x, y - 1], [x + 7, y - 2], [x + 5, y + 2], [x - 1, y + 4]], scale.a);
      p.line(x, y + 1, x + 5, y - 1, i < 2 ? scale.y : scale.g);
    }

    const heelY = flying ? 56 + bob : 58;
    const heelX = bodyX - (flying ? 7 : 11);
    p.setPart(SPRITE_PART.FRONT_ARM);
    p.bezierRibbon([bodyX - 9, 44 + bob], [bodyX - 18, 50 + bob],
      [heelX, heelY], 9, 4, scale.b);
    p.bezierRibbon([bodyX - 9, 43 + bob], [bodyX - 15, 49 + bob],
      [heelX, heelY - 1], 6.5, 1, scale.v);
    const hindX = heelX + (flying ? 7 : -1);
    const hindY = flying ? heelY + 4 : 63;
    p.line(heelX, heelY, hindX, hindY, scale.m, 4);
    p.stamp(hindX - 2, hindY - 1, ['.rmmv', 'brvmmmg', 'bbbyy..y', '.ag..g'], scale);
    const wrist = bodyX + (flying ? 22 : blowing ? 21 : 16);
    const pawY = flying ? 52 + bob : attack ? 55 + bob : 62;
    p.bezierRibbon([bodyX + 10, 40 + bob], [bodyX + 7, 51 + bob], [wrist, pawY], 7.5, 3.6, scale.b);
    p.bezierRibbon([bodyX + 10, 40 + bob], [bodyX + 9, 50 + bob], [wrist, pawY - 1], 4.8, 1.5, scale.v);
    p.stamp(wrist - 2, pawY - 1, ['.mvv', 'rmvvvrr', 'rmmvvgmyg', 'bragg.ay.y', '..y..y'], scale);

    // 颈部两道曲线从胸背分出；顺着喉腹排布的金鳞通往可张合的下颌。
    const headX = bodyX + (blowing ? 24 : attack ? 17 : 22);
    const headY = 22 + bob + (attack && !blowing ? -3 : 0);
    p.setPart(SPRITE_PART.NECK_HEAD);
    p.bezierRibbon([bodyX + 7, 37 + bob], [bodyX + 8, 21 + bob], [headX + 1, headY - 1], 12, 6.4, scale.d);
    p.bezierRibbon([bodyX + 6, 36 + bob], [bodyX + 10, 22 + bob], [headX + 1, headY - 2], 8, 5, scale.m);
    p.bezierRibbon([bodyX + 12, 36 + bob], [bodyX + 13, 26 + bob], [headX + 2, headY + 1], 4.4, 2.6, scale.a);
    for (let i = 0; i < 3; i++) {
      const x = bodyX + 9 + i * 2;
      const y = 32 + bob - i * 4;
      p.poly([[x + 1, y], [x - 5, y - 1], [x - 7, y - 6], [x + 3, y - 4]], scale.r);
      p.line(x - 6, y - 5, x - 1, y - 3, scale.g);
      p.line(x, y - 4, x + 2, y - 4, scale.l);
      p.line(x + 3, y + 2, x + 6, y, scale.y);
      p.px(x + 4, y + 3, scale.g);
    }
    const jaw = blowing ? 4 : attack ? 2 : 0;
    p.stamp(headX - 3, headY + jaw, [
      'bbmmb..........', '.brrmb......h..', '..brvvb....yh.g',
      '...brpmmbbygyg', '....bvpppvvvm', '......brrrrb',
    ], scale);
    p.stamp(headX - 9, headY - 9, [
      '....brr.......', '..brmvvpm.......', '.brvvpllpvrr......',
      'brvplpvvmmvvmrr......', '.rvpvmmbkbvvpplppr...', '..mbvvyhhkmmvvmpvmrb..',
      'brmvvmbkykbvvmrrmmvvvr', 'rppvrrmmbbbbrrmvvplvmb', '.rmbvvplvmrrbbrbbbkrrr',
      'rb.bmvmmbrddd.h.bmmmb', '..brmmbb.....hy..h.h', '.brb.............h..',
    ], scale);
    p.px(headX - 2, headY - 4, scale.h, true);
    p.px(headX - 1, headY - 3, scale.k);
    p.setPart(SPRITE_PART.HEADWEAR);
    p.bezierRibbon([headX - 1, headY - 5], [headX - 6, headY - 11],
      [headX - 13, headY - 10], 3.8, 0.6, scale.g);
    p.bezierRibbon([headX, headY - 6], [headX - 6, headY - 11],
      [headX - 12, headY - 10], 1.8, 0.5, scale.h);
    p.bezierRibbon([headX + 3, headY - 6], [headX, headY - 12],
      [headX - 5, headY - 15], 3.2, 0.5, scale.g);
    p.px(headX - 4, headY - 14, scale.h);

    if (attack) {
      const muzzleX = headX + 12;
      p.setPart(SPRITE_PART.GLOW_FX);
      if (blowing) {
        const endX = 81;
        const spread = pose.frame === 1 ? 8 : 5;
        p.poly([[muzzleX - 2, headY], [endX - 2, headY - spread], [endX - 4, headY - 2],
          [endX, headY], [endX - 3, headY + 3], [endX, headY + spread], [muzzleX - 2, headY + 4]], '#e62038', true);
        p.poly([[muzzleX - 1, headY + 1], [endX - 3, headY - spread / 2],
          [endX - 5, headY + 1], [endX - 1, headY + spread / 2], [muzzleX, headY + 3]], '#ff8f24', true);
        p.line(muzzleX, headY + 2, endX - 3, headY, '#fff499', 2, true);
      } else if (pose.frame === 0) {
        p.ellipse(muzzleX - 1, headY + 1, 3, 2, '#ff5924', true);
        drawSparkStar64(p, muzzleX, headY + 1, 2, scale.y);
      }
    }
  },
};
