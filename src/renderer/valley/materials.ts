import { clamp, mix, ramp, wash } from '../spring/pixels';
import { smooth } from '../../strategy/regions';
import { GROUND, SURFACE } from './sunlight';
import { farmland } from './paddies';
import { approachAt, pave } from './approaches';

const grass = [0x224354, 0x326055, 0x558452, 0x82a446, 0xb1c754, 0xd2d460, 0xf0da74, 0xffea9e];
const stone = [0x1a2443, 0x273451, 0x3e4865, 0x575f79, 0x747691, 0x958997, 0xbfa192, 0xffda9c];
const dirt = [0x8e594a, 0xbc7951, 0xe1a161, 0xf5c483, 0xffdf9e];
const current = [0x132c57, 0x154a78, 0x127c99, 0x27aeb1, 0x7de1c6, 0xffefc4];
const falls = [0x1c5083, 0x298bbe, 0x5fccde, 0xabece7, 0xe6fff1, 0xfffee4];

const snow = [0x41476b, 0x69769c, 0x9fb4ce, 0xc5dbe4, 0xe8efe1, 0xfff3d3];
const bamboo = [0x15263d, 0x194547, 0x286053, 0x568448, 0x8fac57, 0xc5c85e, 0xe8de80, 0xffec98];
const fen = [0x1d253e, 0x253d4c, 0x365759, 0x567355, 0x879348, 0xb6a345, 0xeac366, 0xffdb95];

export interface Surface {
  ground: number;
  material: number;
}

// 中央河谷和扩展地块共用同一套地表笔触，按世界位置、坡向和距岸距离取色。
// 复用输出记录，避免给每个地表像素分配对象。
export function paintSurface(out: Surface, x: number, y: number, v: number,
  h: number, b: number, slope: number, dx: number, rim: number, road: number, field: boolean,
  live: boolean, expanded: boolean, rand: () => number) {
  const lake = expanded && x > 920 && v < 505;
  const marsh = expanded && x > 908 && v > 723;
  const ice = expanded && x < 412 && b > 223
    ? smooth(412, 215, x) * smooth(238, 318, b + (wash(x / 31, v / 18) - 0.5) * 53)
    : 0;
  out.ground = GROUND.bare;
  let c: number, mat = SURFACE.solid;
  if (rim <= 0 && slope < 14) {
    const ripple = wash(x / 14, y / 1.9);
    const big = wash(x / 61, y / 19);
    const spray = x < 390 || x > 921 ? 0 : Math.max(1 - Math.abs(y - 265) / 19, 1 - Math.abs(y - 779) / 18);
    if (slope > 0.45) {
      const stria = wash(x / 3 + wash(y / 39, 2), y / 38) * 0.6 + wash(x / 9, y / 70) * 0.45;
      const t = stria + (1 - smooth(0, 18, -rim)) * -0.35 + (h - 90) / 290 + Math.max(0, spray) * 0.8 + 0.14;
      c = ramp(falls, Math.floor(t * 8) / 8);
      if (!live && wash(x / 1.4, y / 13) > 0.75) c = mix(c, 0xedfff0, 0.56);
      mat = SURFACE.cascade;
    } else {
      const shore = smooth(36, 0, -rim);
      const sun = smooth(98, 0, Math.abs(x - 529 - Math.cos(y / 47) * 31));
      // 深潭留出一块冷色，浅滩以层层石床与折光带过渡到岸边。
      const plunge = smooth(1, 0, ((x - 577) / 55) ** 2 + ((y - 286) / 39) ** 2);
      c = ramp(current, 0.24 + (big - 0.5) * 0.25 + shore * 0.43 + (ripple - 0.5) * 0.14 + sun * 0.14);
      if (plunge) c = mix(c, 0x07556e, plunge * 0.7);
      if (lake) c = mix(c, 0x1e637c, 0.24 + big * 0.22);
      if (marsh) c = mix(c, 0x21484b, 0.39 + shore * 0.26);
      if (ice) c = mix(c, 0x6999b5, ice * 0.44);
      if (rim > -27) {
        const gravel = wash((x + 4 * ripple) / 4, y / 2.5);
        const shelf = Math.floor((rim + (big - 0.5) * 11 + gravel * 3) / 5);
        c = mix(c, shelf % 2 ? 0x177774 : 0xc0efb5, shore * (0.13 + gravel * 0.16));
        if (gravel > 0.73) c = mix(c, 0xe3edab, shore * 0.46);
        if (gravel < 0.28) c = mix(c, 0x194259, shore * 0.42);
      }
      if (!live && ripple > 0.7) c = mix(c, 0xc4f1d6, (ripple - 0.7) * 1.2);
      if (ripple > 0.84 - sun * 0.07 && rand() > 0.26 && !live) c = mix(c, 0xffedb0, 0.35 + sun * 0.4);
      if (rim > -1.6) c = mix(c, 0xfff9cf, 0.65 * ripple);
      mat = SURFACE.water;
    }
    if (spray + wash(x / 5, y / 4) * 0.75 > 0.94) {
      mat = SURFACE.foam;
      c = ramp(falls, 0.56 + ripple * 0.5);
    }
    if (mat !== SURFACE.water) c = mix(c, 0xecfff8, 0.11);
  } else if ((slope > 0.85 || (rim < 14 && slope > 0.4)) &&
    (!expanded || road > 14 || rim < 2)) {
    // 上下错开的岩板、裂隙和冷色夹层。按山壁朝向分出迎光面。
    const groove = wash(x / 8 + y / 63, y / 40);
    const jagged = wash(x / 24, y / 25);
    const stratum = (h + 2.5 * Math.sin(x / 21) + wash(x / 5, y / 11) * 3.4 + groove * 8 + 350) % 12;
    const toon = Math.floor(5 * wash((x + Math.floor(h / 18) * 4) / 17, y / 23)) / 5;
    let t = 0.32 + (toon - 0.42) * 0.54 + (groove - 0.5) * 0.45 + Math.tanh(dx * 0.22) * 0.24 - clamp(slope / 6) * 0.12;
    if (stratum < 1.2) t -= 0.17;
    else if (stratum > 9.7) t += 0.18;
    if (slope < 1.45) t += 0.19;
    c = ramp(stone, Math.round(t * 9) / 9);
    if (rim < 3) c = mix(c, 0x193a45, 0.48);
    if (wash(x / 8, y / 19) + rand() * 0.18 > 0.74 && slope < 2.5) c = mix(c, 0x48744b, 0.56);
    if (jagged + groove * 0.23 + rand() * 0.15 > 0.95 && rim > 3) {
      c = ramp(grass, 0.09 + t * 0.48 + rand() * 0.14);
    }
    if (ice > 0) {
      const ledge = (stratum > 9 ? 0.7 : 0) + (slope < 1.4 ? 0.32 : 0) + 0.12 * jagged;
      c = mix(c, ramp(snow, 0.39 + t * 0.54), ice * ledge);
    }
  } else {
    // 植被分成冷色土坡、翠绿草甸和向阳金草三层。小片碎叶只长在色块交界。
    const broad = wash(x / 85, v / 57), tuft = wash((x + v * 0.22) / 24, v / 13);
    const grain = wash(x / 6, v / 3);
    const t = 0.439 + (broad - 0.5) * 0.37 + (tuft - 0.5) * 0.16
      + (grain - 0.5) * 0.048 - slope * 0.15 + dx * 0.08 + smooth(18, 1, rim) * -0.14;
    const r = road + (tuft - 0.5) * 3.9 + (grain - 0.5) * 2;
    const tone = Math.round(t * 15) / 15;
    c = ramp(grass, tone);
    if (lake) c = mix(c, ramp(bamboo, tone), smooth(920, 1250, x) * smooth(505, 285, v));
    if (marsh) c = mix(c, ramp(fen, tone), smooth(908, 1240, x) * smooth(723, 901, v));
    if (r < 16) {
      // 车辙在路口与石块旁断开，路肩为一圈露土的阴影和细草。
      const rut = Math.abs(road - 5.4 + (tuft - 0.5) * 1.15);
      const bank = smooth(8, 13, r);
      const clay = 0.61 + (broad - 0.5) * 0.26 + (tuft - 0.5) * 0.095 + (grain - 0.5) * 0.06 - bank * 0.32;
      let path = ramp(dirt, Math.round(clay * 14) / 14);
      if (rut < 1.05) path = mix(path, 0x954634, 0.25 * smooth(0.23, 0.74, grain));
      else if (rut < 1.85) path = mix(path, 0xffdd97, 0.27 * tuft);
      if (expanded && slope > 0.58) {
        // 依照连续坡长横铺踏石，斜坡的一段会投影到多行，不能重复使用同一行的颜色。
        const row = (y + h * 0.45 + 480 + 0.8 * (tuft - 0.5)) / 4.8;
        const joint = (x + 960 + 5 * Math.floor(row)) % 11;
        const bevel = row - Math.floor(row);
        const slab = bevel < 0.19 ? 0xffdaa0 : bevel > 0.78 || joint === 0 ? 0x694b4c
          : mix(0x94776b, 0xc4a47e, grain);
        path = mix(path, slab, smooth(0.58, 1.54, slope) * 0.84);
      }
      if (ice) path = mix(path, 0xb5b4b1, 0.35 * ice + ice * bank * 0.37);
      if (r > 12 && r < 13.5) c = mix(c, 0x715338, 0.33);
      c = mix(c, path, smooth(14.5, 10.4, r));
    } else if (expanded && v > 770 && v < 1105 && x > -577 && x < 510) {
      // 地形的平整范围只供行军与坡度采样，稻田由田埂和道路决定边缘。
      if (r > 18 && slope < 0.5 && rim > 3) out.ground = GROUND.meadow;
      c = farmland(out, x, v, c, tuft, grain, r);
    } else if (field) {
      out.ground = GROUND.grain;
      const row = (v + x * 0.15) % 19;
      const stripe = (x - v * 0.24 + 260) % 44;
      c = row < 3 || stripe < 4 ? row < 1 ? 0x5a4a32 : 0x918034 :
        ramp([0x91662e, 0xd89332, 0xeab340, 0xffde64], 0.53 + (x + v * 0.42) % 5 / 14 - row / 55 + tuft * 0.23);
    } else if (ice > 0) {
      const drift = Math.round((0.51 + (broad - 0.5) * 0.3 + (tuft - 0.5) * 0.14 + dx * 0.047 - slope * 0.21) * 12) / 12;
      c = mix(mix(c, ramp(stone, tone), 0.43), ramp(snow, drift), ice);
    } else if (b > 209 && !lake) {
      c = mix(c, ramp(stone, t * 0.92), smooth(208, 257, b));
    } else if (r > 18 && slope < 0.5 && rim > 3) out.ground = GROUND.meadow;
  }
  if (expanded && mat === SURFACE.solid && rim > 0 && road > 3) {
    const lane = approachAt(x, y + h);
    if (lane) {
      c = pave(lane, x, y + h, road, c);
      out.ground = GROUND.bare;
    }
  }
  out.material = mat;
  return c;
}
