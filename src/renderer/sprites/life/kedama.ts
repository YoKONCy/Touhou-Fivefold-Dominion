/**
 * 1. 博丽毛玉 · 毛玉酱小萝莉（T1-A · 符箓定身 + 无限反击）64×72 HD 像素精灵绘谱
 * 蓬松丁香紫白短卷发 + 俏皮呆毛 + 头顶双侧呆萌「o□o」纯白毛玉团子发包 +
 * 厚实纯白毛绒大围领与胸前双毛球 + 淡丁香紫毛绒滚边蓬蓬连衣裙 + 纯白毛绒腕套乖巧小手！
 */

import {
  drawCleanAnimeHair64,
  drawCleanAnimeSkirt64,
  drawKawaiiHead64,
  drawSlashArc64,
  drawSoftChibiArm64,
  drawStaggeredLegs64,
  SPRITE_PART,
  type HdPixelPainter,
  type SpritePartId,
} from '../../hdPixelEngine';
import type { RigPose, SpriteRigSpec } from '../../voxelSprites';
import { HD_BASE } from './helpers';

/** 绘制一颗毛茸茸的呆萌「o□o」表情纯白毛玉团子（用于头顶双发包与攻击弹射毛玉） */
function drawCuteKedamaBun64(
  p: HdPixelPainter,
  cx: number,
  cy: number,
  r: number,
  faceShiftX = 0,
  part: SpritePartId = SPRITE_PART.HEADWEAR,
): void {
  p.setPart(part);
  // 蓬松绒球外缘暗影（云朵凹凸感）
  p.ellipse(cx, cy + 0.5, r + 0.5, r, '#9e94b8');
  p.ellipse(cx - r * 0.55, cy - r * 0.45, r * 0.55, r * 0.5, '#b5acc9');
  p.ellipse(cx + r * 0.55, cy - r * 0.45, r * 0.55, r * 0.5, '#b5acc9');
  p.ellipse(cx - r * 0.5, cy + r * 0.45, r * 0.5, r * 0.45, '#a69dbf');
  p.ellipse(cx + r * 0.5, cy + r * 0.45, r * 0.5, r * 0.45, '#a69dbf');

  // 蓬松奶白主绒球 + 纯白顶面高光
  p.ellipse(cx, cy, r - 0.5, r - 0.8, '#f2effa');
  p.ellipse(cx - 0.5, cy - 0.8, r - 1.4, r - 1.6, '#ffffff');
  p.hline(Math.round(cx - r * 0.45), Math.round(cy - r * 0.65), Math.max(2, Math.round(r * 0.9)), '#ffffff');

  // 标志性「•□•」可爱呆萌颜文字表情（清晰双圆黑点小眼 + 中间暖橘惊呼小方嘴！）
  const fx = Math.round(cx + faceShiftX);
  const fy = Math.round(cy);
  p.px(fx - 3, fy - 1, '#1e1630');
  p.px(fx + 3, fy - 1, '#1e1630');
  p.rect(fx - 1, fy, 3, 3, '#6e261f');
  p.rect(fx - 1, fy, 2, 2, '#ff8454', true);
  p.px(fx, fy + 1, '#ffa87a', true);
}

/** 绘制一圈连贯云朵感纯白毛绒滚边（用于蓬松大围领与裙摆毛边） */
function drawFluffyTrimArc64(
  p: HdPixelPainter,
  pts: Array<[number, number]>,
  puffR: number,
  part: (typeof SPRITE_PART)[keyof typeof SPRITE_PART],
): void {
  p.setPart(part);
  for (const [x, y] of pts) {
    p.ellipse(x, y + 0.8, puffR + 0.3, puffR * 0.88, '#c2bad4');
  }
  for (const [x, y] of pts) {
    p.ellipse(x, y, puffR - 0.2, puffR * 0.8, '#f5f2fa');
    p.ellipse(x - 0.3, y - 0.4, Math.max(1.0, puffR * 0.58), Math.max(0.9, puffR * 0.5), '#ffffff');
  }
}

export const creatureKedamaSpec: SpriteRigSpec = {
  ...HD_BASE,
  backdropTop: '#161530',
  backdropBottom: '#2d2654',
  backdropGlow: '#d8c2ff',
  avatarCrop: { x: 10, y: 4, size: 42 },
  portraitCrop: { x: 4, y: 2, w: 56, h: 66 },
  hdDraw: (p: HdPixelPainter, pose: RigPose) => {
    const isAtk = pose.state === 'attack';
    const isMove = pose.state === 'move';
    const isHit = pose.state === 'hit';
    const f = pose.frame;
    const phase = pose.phase * Math.PI * 2;
    const bounce = Math.sin(phase);

    const bx = isAtk && (f === 1 || f === 2) ? 27 : isHit ? 26 : Math.round(30 + pose.leanX * 0.85);
    const by = Math.max(-1, Math.round(pose.breathY * 1.1 - pose.stepLift * 1.1) + (isMove ? -1 : 0));
    const sway = pose.flutter * 1.5 + bounce * 1.0;
    const headY = 25 + by;

    // [1] 后景：淡丁香紫白蓬松短卷发后层（微翘小波波头剪影）
    p.setPart(SPRITE_PART.BACK_HAIR);
    p.poly(
      [
        [bx - 12, headY - 1],
        [bx + 12, headY - 1],
        [bx + 14 - sway * 0.3, headY + 8],
        [bx + 10 - sway * 0.3, headY + 12],
        [bx - 10 + sway * 0.4, headY + 12],
        [bx - 14 + sway * 0.4, headY + 8],
      ],
      '#8473ad',
    );
    p.poly(
      [
        [bx - 10, headY],
        [bx + 10, headY],
        [bx + 12 - sway * 0.25, headY + 7],
        [bx - 12 + sway * 0.3, headY + 7],
      ],
      '#c7b8eb',
    );
    // 两侧俏皮外翘的小碎卷发尖
    p.poly([[bx - 13, headY + 5], [bx - 16 + Math.round(sway * 0.3), headY + 4], [bx - 12, headY + 9]], '#b5a3de');
    p.poly([[bx + 13, headY + 5], [bx + 16 - Math.round(sway * 0.3), headY + 4], [bx + 12, headY + 9]], '#d8cdf7');

    // [2] 娇小萝莉白皙小腿 + 淡紫白毛绒小软靴（3/4 俏皮斜错步）
    drawStaggeredLegs64(p, bx, 53, 66, pose, {
      sockShadow: '#e6c2b8',
      sockLight: '#ffe8dc',
      shoeDark: '#695794',
      shoeMain: '#b5a1e6',
      shoeHighlight: '#ffffff',
      skinColor: '#ffe8dc',
    });

    // [3] 淡丁香紫 A 字毛绒小连衣裙 + 裙摆整圈云朵感厚实纯白毛绒滚边！
    drawCleanAnimeSkirt64(p, {
      waistX: bx,
      waistY: 40 + by,
      waistW: 11.2,
      hemY: 53 + by,
      hemW: 30,
      tiltRight: 0.5,
      archDepth: 2.2,
      waveLobes: 3.5,
      waveAmp: 1.2,
      swayX: -pose.leanX * 0.4 + sway * 0.65,
      colors: {
        deep: '#645294',
        shadow: '#8e7ac2',
        main: '#b9a5e8',
        light: '#d6c8fa',
        highlight: '#ebe3ff',
      },
      petticoat: {
        peekDepth: 1.2,
        shade: '#d4cee3',
        main: '#ffffff',
        highlight: '#ffffff',
      },
    });
    // 沿裙摆边缘一圈蓬松纯白毛绒球滚边（完全还原参考图云朵感厚毛边！）
    const hemSw = Math.round(sway * 0.45);
    const hemY = 53 + by;
    drawFluffyTrimArc64(
      p,
      [
        [bx - 13 + hemSw, hemY],
        [bx - 9 + hemSw, hemY + 1],
        [bx - 4 + hemSw, hemY + 1.5],
        [bx + 1 + hemSw, hemY + 1.5],
        [bx + 6 + hemSw, hemY + 1],
        [bx + 11 + hemSw, hemY + 0.5],
        [bx + 14 + hemSw, hemY - 0.5],
      ],
      2.6,
      SPRITE_PART.SKIRT,
    );

    // [4] 淡丁香紫无袖连衣裙上身 + 超蓬松纯白毛绒大围领 + 胸前两颗白毛球挂饰！
    p.setPart(SPRITE_PART.TORSO);
    p.poly(
      [
        [bx - 6.5, 33 + by],
        [bx + 6.5, 33 + by],
        [bx + 7, 42 + by],
        [bx - 7, 42 + by],
      ],
      '#9987c4',
    );
    p.poly(
      [
        [bx - 5.5, 33 + by],
        [bx + 5.5, 33 + by],
        [bx + 6, 41 + by],
        [bx - 6, 41 + by],
      ],
      '#cfc1f2',
    );
    p.poly(
      [
        [bx - 3, 34 + by],
        [bx + 3, 34 + by],
        [bx + 3.5, 41 + by],
        [bx - 3.5, 41 + by],
      ],
      '#e8e0ff',
    );

    // 颈肩超蓬松厚实纯白毛绒大围领（云朵波浪环绕！）
    drawFluffyTrimArc64(
      p,
      [
        [bx - 8, 33 + by],
        [bx - 5, 34.5 + by],
        [bx - 1.5, 35.2 + by],
        [bx + 2, 35.2 + by],
        [bx + 5.5, 34.5 + by],
        [bx + 8, 33 + by],
      ],
      2.8,
      SPRITE_PART.APRON_WAIST,
    );
    // 胸前细紫绳垂挂两颗软萌小白毛球！
    p.setPart(SPRITE_PART.APRON_WAIST);
    p.vline(bx - 3, 36 + by, 3, '#7b68a6');
    p.vline(bx + 3, 36 + by, 3, '#7b68a6');
    p.ellipse(bx - 3, 40 + by, 2.5, 2.4, '#c7bfd9');
    p.ellipse(bx - 3, 39.6 + by, 1.9, 1.8, '#ffffff');
    p.ellipse(bx + 3, 40 + by, 2.5, 2.4, '#c7bfd9');
    p.ellipse(bx + 3, 39.6 + by, 1.9, 1.8, '#ffffff');

    // [5] 娇嫩小臂 + 胖乎乎纯白毛绒手腕套 + 乖巧交叠小手（攻击时向前元气拍出毛玉！）
    const lHandX = isAtk && (f === 1 || f === 2) ? bx - 5 : bx - 2.5;
    const lHandY = isAtk && f === 0 ? 37 + by : isAtk && (f === 1 || f === 2) ? 41 + by : 47 + by;
    p.setPart(SPRITE_PART.BACK_ARM);
    drawSoftChibiArm64(p, bx - 7, 35 + by, lHandX, lHandY, '#ffe6d9', '#e3b3a6');
    // 左腕白毛绒腕套
    p.ellipse(lHandX - 0.8, lHandY - 1.5, 2.9, 2.6, '#c2bad4');
    p.ellipse(lHandX - 0.8, lHandY - 1.8, 2.2, 1.9, '#ffffff');

    const rHandX = isAtk && (f === 1 || f === 2) ? bx + 13 : isAtk && f === 0 ? bx + 4 : bx + 2.5;
    const rHandY = isAtk && f === 0 ? 35 + by : isAtk && (f === 1 || f === 2) ? 39 + by : 47 + by;
    p.setPart(SPRITE_PART.FRONT_ARM);
    drawSoftChibiArm64(p, bx + 7, 35 + by, rHandX, rHandY, '#ffe6d9', '#e3b3a6');
    // 右腕白毛绒腕套与乖巧小手
    p.ellipse(rHandX + 0.5, rHandY - 1.5, 2.9, 2.6, '#c2bad4');
    p.ellipse(rHandX + 0.5, rHandY - 1.8, 2.2, 1.9, '#ffffff');
    p.ellipse(Math.round((lHandX + rHandX) * 0.5), Math.min(50 + by, rHandY + 1), 2.3, 1.8, '#ffe6d9');
    if (isAtk && (f === 1 || f === 2)) {
      p.ellipse(rHandX + 1.5, rHandY, 2.1, 1.8, '#ffe6d9');
    }

    // [6] 软萌无辜小萝莉颜（深紫黑乌亮大眼 + 粉嫩苹果腮红）+ 淡丁香紫白蓬松短卷发！
    drawKawaiiHead64(p, bx, headY, pose, {
      skinLight: '#fff8f2',
      skinMain: '#ffe6d9',
      skinShade: '#e3b3a6',
      lashColor: '#261a38',
      irisDark: '#241838',
      irisMid: '#594580',
      irisGlow: '#e8e0ff',
      blushColor: '#ff9eb5',
    });
    drawCleanAnimeHair64(p, bx, headY, {
      deep: '#7866a3',
      dark: '#a290cc',
      mid: '#cfc2f0',
      light: '#ece6ff',
      spec: '#ffffff',
      leftLockLen: 8,
      rightLockLen: 8,
      fluff: 1,
      bobFlare: true,
      sway,
    });

    // [7] 灵魂辨识度：头顶正中俏皮弯弯呆毛 + 左右对称双颗「•□•」呆萌纯白毛玉团子发包！
    p.setPart(SPRITE_PART.HEADWEAR);
    // 顶部俏皮弯翘大呆毛（严格从发冠顶缘 headY-10 起笔，绝不压过额前发丝！）
    const ahogeTipY = Math.max(4, headY - 17);
    p.bezierRibbon([bx, headY - 10], [bx - 4 + Math.round(sway * 0.4), headY - 14], [bx + 1 + Math.round(sway * 0.6), ahogeTipY], 2.2, 0.7, '#9e8cc4');
    p.bezierRibbon([bx, headY - 10], [bx - 3 + Math.round(sway * 0.4), headY - 14], [bx + 1 + Math.round(sway * 0.6), ahogeTipY + 1], 1.1, 0.5, '#f4f0ff');

    // 左/右对称两颗圆滚滚呆萌「o□o」纯白毛玉团子！
    const bunL_X = Math.max(8, bx - 12);
    const bunL_Y = Math.max(10, headY - 7 + Math.round(bounce * 0.6));
    const bunR_X = Math.min(55, bx + 12);
    const bunR_Y = Math.max(10, headY - 7 - Math.round(bounce * 0.5));
    drawCuteKedamaBun64(p, bunL_X, bunL_Y, 5.8, 0, SPRITE_PART.HEADWEAR);
    drawCuteKedamaBun64(p, bunR_X, bunR_Y, 5.8, 0, SPRITE_PART.HEADWEAR);

    // [8] 攻击特效：元气弹射出「发光呆萌毛玉撞击团 + 朱金博丽定身符箓光弧！」
    if (isAtk && (f === 1 || f === 2)) {
      drawSlashArc64(p, Math.min(46, bx + 13), 39 + by, 11, 14, -1.15, 1.05, '#ff3366', '#ffe066', '#ffffff');
      drawCuteKedamaBun64(p, Math.min(53, bx + 22), 38 + by, 5.2, 1, SPRITE_PART.WEAPON);
      p.setPart(SPRITE_PART.GLOW_FX);
      // 伴随定身特效的小巧发光博丽红白御札
      p.rect(Math.min(55, bx + 20), 26 + by, 4, 6, '#fff8e8', true);
      p.vline(Math.min(56, bx + 21), 27 + by, 4, '#ff2452', true);
      p.px(Math.min(58, bx + 24), 48 + by, '#ffe885', true);
    } else if (isAtk && f === 0) {
      p.setPart(SPRITE_PART.GLOW_FX);
      p.ellipse(bx + 8, 36 + by, 3.2, 3.2, '#ffe066', true);
      p.px(bx + 8, 36 + by, '#ffffff', true);
    }
  },
};
