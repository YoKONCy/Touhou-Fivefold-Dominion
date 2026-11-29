/**
 * 4. 虎灵兽（翠岚灵境 T2-A · 2×1 · 仙山白虎猛兽 + 先攻）
 * v7 对标镇守狛犬雕塑神兽精度彻底推倒重铸——「昆仑仙山·玉霜金瞳白虎神兽」：
 * - 彻底告别 v4 “惨白僵硬木偶关节 + 死黑条纹 + 背插绿棍”！
 * - 饱满雄阔的雕塑感虎躯（温润象牙雪白 `#c2cedc → #eef5fc → #ffffff` + 柔和靛蓝弧形虎斑），四肢肌肉顺畅圆润零黑缝；
 * - 丰满霸气的狮虎大首（雪白大腮鬃、圆挺双虎耳粉内耳、清晰额心「王」字纹、炯炯 4×3 琥珀金虎王大眼带白高光！）；
 * - 颈系「翡翠金纹神道绶带与璀璨黄金虎铃」+ 粗壮优雅上卷墨环虎尾 + 4 帧完整蓄力人立咆哮 → 凌空飞扑三道翡翠金虎爪裂空！
 */

import { SPRITE_PART, type HdPixelPainter } from '../../hdPixelEngine';
import type { RigPose, SpriteRigSpec } from '../../voxelSprites';
import { drawSparkStar64, HD_NATURE_BASE } from './helpers';

export const HD_NATURE_TIGER_SPIRIT_SPEC: SpriteRigSpec = {
  ...HD_NATURE_BASE,
  backdropTop: '#0a1826',
  backdropBottom: '#193847',
  backdropGlow: '#6ef2cc',
  avatarCrop: { x: 20, y: 8, size: 35 },
  portraitCrop: { x: 2, y: 5, w: 60, h: 62 },
  hdDraw: (p: HdPixelPainter, pose: RigPose) => {
    const isAtk = pose.state === 'attack';
    const isMove = pose.state === 'move';
    const isHit = pose.state === 'hit';
    const f = pose.frame;
    const wave = Math.round(pose.flutter * 2.0);

    // 对标镇守狛犬的雄阔雕塑四足骨骼关键帧（丰满有力量、零碎断节！）
    let hipX = 18;
    let hipY = 48;
    let chestX = 33;
    let chestY = 40;
    let headX = 40;
    let headY = 26;
    let farHindPaw: [number, number] = [11, 63];
    let nearHindPaw: [number, number] = [17, 65];
    let farForeElbow: [number, number] = [36, 51];
    let farForePaw: [number, number] = [39, 63];
    let nearForeElbow: [number, number] = [39, 52];
    let nearForePaw: [number, number] = [44, 65];
    let tailSway = 0;
    let roarOpen = false;
    let clawGlow = false;
    let slashStage: 0 | 1 | 2 = 0;

    if (isAtk) {
      if (f === 0) {
        // 蓄力帧：后腿稳扎，上身雄壮人立扬爪咆哮！
        hipX = 19; hipY = 52; chestX = 27; chestY = 35; headX = 33; headY = 19;
        farHindPaw = [12, 63]; nearHindPaw = [19, 65];
        farForeElbow = [34, 34]; farForePaw = [42, 26];
        nearForeElbow = [33, 41]; nearForePaw = [45, 36];
        tailSway = 4; roarOpen = true; clawGlow = true;
      } else if (f === 1) {
        // 凌空先攻飞扑：双虎掌猛探，前方撕裂三道翡翠金虎爪波！
        hipX = 14; hipY = 46; chestX = 28; chestY = 38; headX = 35; headY = 24;
        farHindPaw = [7, 60]; nearHindPaw = [13, 63];
        farForeElbow = [36, 38]; farForePaw = [45, 34];
        nearForeElbow = [38, 45]; nearForePaw = [47, 45];
        tailSway = -4; roarOpen = true; clawGlow = true; slashStage = 1;
      } else if (f === 2) {
        hipX = 16; hipY = 48; chestX = 30; chestY = 41; headX = 37; headY = 27;
        farHindPaw = [10, 62]; nearHindPaw = [16, 64];
        farForeElbow = [38, 45]; farForePaw = [46, 47];
        nearForeElbow = [39, 51]; nearForePaw = [47, 56];
        tailSway = -2; roarOpen = true; clawGlow = true; slashStage = 2;
      } else {
        hipX = 18; hipY = 49; chestX = 33; chestY = 41; headX = 40; headY = 27;
        farHindPaw = [11, 63]; nearHindPaw = [17, 65];
        farForeElbow = [38, 52]; farForePaw = [41, 63];
        nearForeElbow = [40, 53]; nearForePaw = [45, 65];
        clawGlow = true;
      }
    } else if (isMove) {
      if (f === 0) {
        hipX = 16; hipY = 47; chestX = 31; chestY = 40; headX = 40; headY = 26;
        farHindPaw = [8, 62]; nearHindPaw = [13, 64];
        farForeElbow = [39, 48]; farForePaw = [46, 61];
        nearForeElbow = [38, 52]; nearForePaw = [43, 64];
        tailSway = -4;
      } else if (f === 1) {
        hipX = 19; hipY = 42; chestX = 33; chestY = 36; headX = 41; headY = 22;
        farHindPaw = [11, 56]; nearHindPaw = [16, 58];
        farForeElbow = [38, 45]; farForePaw = [44, 54];
        nearForeElbow = [41, 47]; nearForePaw = [47, 53];
        tailSway = -5;
      } else if (f === 2) {
        hipX = 21; hipY = 48; chestX = 34; chestY = 41; headX = 41; headY = 27;
        farHindPaw = [16, 63]; nearHindPaw = [22, 65];
        farForeElbow = [37, 52]; farForePaw = [40, 63];
        nearForeElbow = [41, 52]; nearForePaw = [45, 62];
        tailSway = -1;
      } else {
        hipX = 17; hipY = 45; chestX = 31; chestY = 38; headX = 40; headY = 24;
        farHindPaw = [9, 60]; nearHindPaw = [14, 62];
        farForeElbow = [39, 47]; farForePaw = [46, 57];
        nearForeElbow = [41, 48]; nearForePaw = [48, 58];
        tailSway = -4;
      }
    } else if (isHit) {
      const back = f === 0 ? -4 : -2;
      hipX = 18 + back; hipY = 50; chestX = 29 + back; chestY = 45; headX = 35 + back; headY = 30;
      farHindPaw = [10 + back, 63]; nearHindPaw = [16 + back, 65];
      farForeElbow = [34 + back, 53]; farForePaw = [38 + back, 63];
      nearForeElbow = [37 + back, 52]; nearForePaw = [42 + back, 61];
      tailSway = 4;
    } else {
      const by = Math.round(pose.breathY * 1.1);
      hipY = 48 + by;
      chestY = 40 + by;
      headY = 26 + by;
      nearForeElbow = [39, 52 + by];
      farForeElbow = [36, 51 + by];
    }

    // 饱满厚实白虎巨掌（带翠金神道踝环与弹出寒光虎爪！）
    const drawTigerPaw = (px: number, py: number, dark: boolean, spread: boolean) => {
      const base = dark ? '#99adc4' : '#edf5fc';
      const hi = dark ? '#c4d6e8' : '#ffffff';
      p.hline(px - 3, py - 4, 6, dark ? '#186b54' : '#26ba8a');
      p.hline(px - 1, py - 4, 3, '#ffe478');
      p.ellipse(px, py, spread ? 4.8 : 4.4, spread ? 3.2 : 2.7, base);
      p.hline(px - 2, py - 1, 5, hi);
      const clawCol = clawGlow ? '#7cf5d4' : '#ffe078';
      if (spread) {
        p.line(px + 3, py - 2, Math.min(58, px + 7), py - 4, clawCol, 2, clawGlow);
        p.line(px + 4, py, Math.min(59, px + 8), py, '#ffffff', 2, clawGlow);
        p.line(px + 3, py + 2, Math.min(58, px + 7), py + 4, clawCol, 1, clawGlow);
      } else {
        p.line(px + 3, py - 1, px + 5, py, clawCol, 1, clawGlow);
        p.line(px + 3, py + 1, px + 6, py + 1, '#ffffff', 1, clawGlow);
      }
    };

    // [1] 粗壮灵活、带墨靛环纹的「S 形白虎长钢尾」（尾梢绕一缕轻灵青芒！）
    p.setPart(SPRITE_PART.BACK_ACC);
    const tBaseX = hipX - 6;
    const tBaseY = hipY - 2;
    const tMidX = Math.max(5, hipX - 12);
    const tMidY = Math.max(23, hipY - 10 + tailSway);
    const tTopX = Math.max(6, hipX - 8 + Math.round(tailSway * 0.4));
    const tTopY = Math.max(14, tMidY - 11 + wave);
    p.bezierRibbon([tBaseX, tBaseY], [tMidX - 2, tMidY + 2], [tTopX, tTopY + 3], 5.0, 2.8, '#8fa6bf');
    p.bezierRibbon([tBaseX + 1, tBaseY - 1], [tMidX, tMidY], [tTopX, tTopY + 3], 2.8, 1.6, '#ffffff');
    // 清晰柔和的深海靛蓝虎尾环纹
    p.rect(tMidX - 1, tMidY - 1, 4, 2, '#244566');
    p.rect(tTopX - 1, tTopY + 6, 4, 2, '#244566');
    p.ellipse(tTopX, tTopY + 2, 2.5, 2.5, '#1d3957');
    p.setPart(SPRITE_PART.GLOW_FX);
    p.px(tTopX, tTopY, '#7cf5d4', true);

    // [2] 远侧后腿与远侧前腿（冷蓝影立体分层）
    p.setPart(SPRITE_PART.LEGS);
    p.ellipse(hipX - 3, hipY + 4, 5.4, 5.8, '#7b92ab');
    p.line(hipX - 4, hipY + 5, farHindPaw[0], farHindPaw[1] - 1, '#8fa6bf', 5);
    drawTigerPaw(farHindPaw[0] + 1, farHindPaw[1], true, false);

    const farSpread = isAtk && f <= 2;
    p.setPart(SPRITE_PART.BACK_ARM);
    p.line(chestX + 2, chestY + 2, farForeElbow[0], farForeElbow[1], '#8fa6bf', 5);
    p.line(farForeElbow[0], farForeElbow[1], farForePaw[0], farForePaw[1], '#b8cce0', 4);
    drawTigerPaw(farForePaw[0], farForePaw[1], true, farSpread);

    // [3] 雕塑感雄阔「玉霜白虎躯干 + 柔和顺肌靛蓝虎斑 + 同层无缝融合的近侧强健四肢！」
    // 关键秘诀：近侧大腿、前肩与躯干统一绘制在 TORSO，彻底消灭把身体切碎的黑线缝隙！！
    p.setPart(SPRITE_PART.TORSO);
    p.line(hipX, hipY, chestX, chestY, '#a6bcd4', 14);
    p.ellipse(hipX, hipY, 8.8, 7.6, '#9cb3cc');
    p.ellipse(hipX + 1.5, hipY - 1.5, 6.8, 5.6, '#e0ecf7');
    p.ellipse(chestX, chestY, 10.2, 9.0, '#c2d5e8');
    p.ellipse(chestX + 1.5, chestY - 2, 7.8, 6.8, '#f5faff');
    p.ellipse(chestX + 2, chestY - 4, 4.8, 3.6, '#ffffff');
    // 近侧强健猫科后肢（同层圆润衔接臀肌，无黑断缝！）
    p.ellipse(hipX, hipY + 4, 6.4, 6.6, '#d4e4f2');
    p.ellipse(hipX + 1.5, hipY + 2, 4.4, 4.2, '#f7fbff');
    p.line(hipX, hipY + 7, nearHindPaw[0], nearHindPaw[1] - 1, '#e6f0fa', 5);
    p.line(hipX + 1, hipY + 7, nearHindPaw[0] + 1, nearHindPaw[1] - 1, '#ffffff', 2);
    // 优雅顺应肩背腰弧的深海靛蓝虎斑（绝不生硬画直黑杠！）
    const midX = Math.round((hipX + chestX) * 0.5);
    const midY = Math.round((hipY + chestY) * 0.5);
    p.bezierRibbon([hipX - 1, hipY - 5], [hipX + 2, hipY - 1], [hipX - 1, hipY + 4], 2.2, 0.8, '#244669');
    p.bezierRibbon([midX - 2, midY - 6], [midX + 1, midY - 2], [midX - 2, midY + 4], 2.4, 0.9, '#244669');
    p.bezierRibbon([midX + 4, chestY - 7], [midX + 6, chestY - 2], [midX + 4, chestY + 3], 2.4, 0.9, '#244669');
    p.hline(hipX - 2, hipY + 6, 4, '#2f567d');
    drawTigerPaw(nearHindPaw[0] + 1, nearHindPaw[1], false, false);

    // 近侧主角虎前腿与虎掌（圆润衔接宽胸，优雅自然！）
    const nearSpread = isAtk && f <= 2;
    p.ellipse(chestX + 1, chestY + 3, 5.8, 5.6, '#e0edf7');
    p.line(chestX + 1, chestY + 3, nearForeElbow[0], nearForeElbow[1], '#e6f2fc', 6);
    p.line(nearForeElbow[0], nearForeElbow[1], nearForePaw[0], nearForePaw[1], '#f5faff', 5);
    p.line(chestX + 2, chestY + 2, nearForePaw[0], nearForePaw[1] - 1, '#ffffff', 2);
    p.hline(chestX + 1, chestY + 4, 4, '#2f567d');
    drawTigerPaw(nearForePaw[0], nearForePaw[1], false, nearSpread);

    // [4] 颈间华贵「翡翠描金仙山御兽颈带 + 璀璨黄金虎铃」
    p.setPart(SPRITE_PART.APRON_WAIST);
    p.line(chestX - 6, chestY - 6, chestX + 9, chestY + 3, '#0e664b', 4);
    p.line(chestX - 5, chestY - 6, chestX + 8, chestY + 2, '#34d49e', 2);
    p.px(chestX + 1, chestY - 2, '#ffe878');
    const bellX = chestX + 7;
    const bellY = chestY + 4;
    p.ellipse(bellX, bellY, 3.6, 3.6, '#9e6212');
    p.ellipse(bellX - 0.3, bellY - 0.4, 2.7, 2.7, '#ffe066', true);
    p.px(bellX - 1, bellY - 1, '#ffffff', true);
    p.hline(bellX - 2, bellY + 1, 4, '#4f2b12');

    // [5] 霸气雕塑感大白虎首（雪白蓬松狮虎腮鬃 + 圆润双虎耳 + 清晰王字 + 炯炯 4×3 琥珀金虎王大眸！）
    const hx = headX;
    const hy = headY;
    p.setPart(SPRITE_PART.NECK_HEAD);
    // 蓬松向外舒展的雪白×淡青大腮鬃（让虎头雄武饱满，对标狛犬神兽气魄！）
    p.ellipse(hx - 3, hy + 1, 11.4, 10.2, '#99b3cc');
    p.ellipse(hx - 2, hy, 9.8, 8.8, '#e3effa');
    p.ellipse(hx - 9, hy + 2, 4.0, 3.8, '#ffffff');
    p.ellipse(hx - 6, hy + 7, 4.2, 3.4, '#d9e8f5');
    p.ellipse(hx - 4, hy - 6, 4.4, 3.4, '#ffffff');
    // 颊鬃点缀柔和靛蓝纹
    p.line(hx - 10, hy, hx - 7, hy + 1, '#2a4d70', 1);
    p.line(hx - 10, hy + 3, hx - 7, hy + 4, '#2a4d70', 1);

    // 独立圆润挺立双虎耳（背深靛蓝、内柔粉白！）
    p.setPart(SPRITE_PART.HEADWEAR);
    const earDrop = isHit ? 4 : 0;
    p.ellipse(hx - 6, hy - 9 + earDrop, 3.6, 3.4, '#1f3e5e');
    p.ellipse(hx - 5, hy - 9 + earDrop, 2.2, 2.0, '#f5a6ba');
    p.ellipse(hx + 4, hy - 10 + earDrop, 3.6, 3.4, '#2b4f73');
    p.ellipse(hx + 5, hy - 9 + earDrop, 2.2, 2.0, '#ffc2d1');

    // 饱满立体玉霜白虎面庞 + 雕塑感圆润虎吻（带鼻梁高光！）
    p.setPart(SPRITE_PART.NECK_HEAD);
    p.ellipse(hx + 2, hy + 1, 8.6, 7.4, '#b8cde0');
    p.ellipse(hx + 2.8, hy - 0.2, 7.2, 6.2, '#f5faff');
    p.ellipse(hx + 7.2, hy + 3.0, 5.2, 3.6, '#d9e8f5');
    p.ellipse(hx + 7.2, hy + 2.2, 4.6, 2.9, '#ffffff');
    // 额头霸气清晰「王」字墨蓝纹（与眉弓留出纯白毛色呼吸间隙，绝不糊成一字黑眉！）
    p.setPart(SPRITE_PART.FACE_FEATURES);
    p.hline(hx + 1, hy - 7, 5, '#244566');
    p.hline(hx + 2, hy - 5, 4, '#244566');
    p.vline(hx + 3, hy - 7, 3, '#244566');
    // 绯粉虎鼻 + 独立英气上扬双细剑眉（眉心留白，王者霸气十足！）
    p.poly([[hx + 8, hy + 1], [hx + 11, hy + 1], [hx + 10, hy + 3], [hx + 9, hy + 3]], '#cf4864');
    p.hline(hx + 9, hy + 1, 2, '#ff9eb2');
    p.line(hx + 1, hy - 3, hx + 4, hy - 2, '#1f3e5e', 1);
    p.line(hx + 7, hy - 2, hx + 10, hy - 3, '#1f3e5e', 1);
    // 炯炯有神的 4×3 璀璨琥珀黄金虎王神眸（大眼有魂、白点高光，彻底告别细线小眼！）
    if (pose.expr === 'hurt') {
      p.hline(hx + 1, hy, 4, '#1b3857');
      p.hline(hx + 7, hy, 3, '#1b3857');
    } else if (pose.blink) {
      p.hline(hx + 1, hy, 4, '#2b4a69');
      p.hline(hx + 7, hy, 3, '#2b4a69');
    } else {
      const eyeCol = isAtk ? '#ffe84d' : '#f5a81c';
      p.rect(hx + 1, hy - 2, 4, 3, '#1a334d');
      p.rect(hx + 2, hy - 1, 3, 2, eyeCol, true);
      p.px(hx + 2, hy - 1, '#ffffff', true);
      p.rect(hx + 7, hy - 2, 3, 3, '#1a334d');
      p.rect(hx + 8, hy - 1, 2, 2, eyeCol, true);
      p.px(hx + 8, hy - 1, '#ffffff', true);
    }
    // 咆哮白虎口与尖白犬齿
    if (roarOpen) {
      p.rect(hx + 4, hy + 5, 7, 4, '#731426');
      p.hline(hx + 5, hy + 8, 5, '#eb4260');
      p.vline(hx + 5, hy + 5, 2, '#ffffff');
      p.vline(hx + 9, hy + 5, 2, '#ffffff');
      p.px(hx + 6, hy + 8, '#ffffff');
    } else {
      p.hline(hx + 5, hy + 5, 6, '#6e8094');
      p.px(hx + 5, hy + 4, '#ffffff');
      p.px(hx + 9, hy + 4, '#ffffff');
    }

    // [6] 先攻凌空飞扑「三道弯月翡翠金虎爪裂空波」（严格收于 x<=60 零裁切！）
    if (isAtk && f === 0) {
      drawSparkStar64(p, Math.min(57, nearForePaw[0] + 6), nearForePaw[1] - 2, 2, '#7cf5d4');
      drawSparkStar64(p, Math.min(56, farForePaw[0] + 6), farForePaw[1] - 2, 2, '#ffe878');
    } else if (slashStage === 1) {
      p.setPart(SPRITE_PART.GLOW_FX);
      p.bezierRibbon([48, 22], [56, 29], [59, 39], 3.0, 0.9, '#17bd91', true);
      p.bezierRibbon([49, 23], [55, 29], [58, 38], 1.3, 0.5, '#ffffff', true);
      p.bezierRibbon([49, 31], [57, 39], [59, 49], 3.4, 1.0, '#6ef5cc', true);
      p.bezierRibbon([50, 32], [56, 39], [58, 48], 1.5, 0.6, '#fff5b8', true);
      p.bezierRibbon([49, 41], [56, 49], [57, 57], 2.6, 0.8, '#17bd91', true);
      p.bezierRibbon([50, 42], [55, 49], [56, 56], 1.1, 0.5, '#ffffff', true);
    } else if (slashStage === 2) {
      p.setPart(SPRITE_PART.GLOW_FX);
      p.bezierRibbon([50, 29], [57, 38], [59, 46], 2.0, 0.6, '#6ef5cc', true);
      p.bezierRibbon([50, 38], [58, 47], [59, 56], 2.2, 0.7, '#ffe878', true);
    }
  },
};
