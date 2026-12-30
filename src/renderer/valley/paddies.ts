import { mix, ramp, wash } from '../spring/pixels';
import { GROUND } from './sunlight';

const ripe = [0x755134, 0x9b6931, 0xc4903b, 0xdfac46, 0xf0c95d, 0xffed90];
const straw = [0x574441, 0x85613b, 0xb2874c, 0xcfa459, 0xe2c581];
const turf = [0x344038, 0x505739, 0x7d823e, 0xa29c45, 0xcdbe6a];

// 每行依次记录南埂位置、西端、东端和分水口。西郊避开村道，粮仓北侧顺山脚收窄，东田沿参道展开。
type Strip = [number, number, number, number];
interface Plot {
  x: number; v: number; tilt: number; skew: number;
  top: number; rows: Strip[]; cut: number[]; wet: number;
}
const terraces: Plot[] = [
  { x: -378, v: 938, tilt: 0.19, skew: 0.19, top: -78, rows: [
    [-43, -85, 96, 12], [2, -122, 126, -44], [41, -136, 113, -57], [80, -94, 78, 9],
  ], cut: [2, 5], wet: 6 },
  { x: -47, v: 896, tilt: 0.15, skew: -0.18, top: -76, rows: [
    [-49, -78, 30, -32], [-12, -115, 92, 17], [24, -140, 132, 63],
    [55, -112, 114, -40], [81, -51, 82, 12],
  ], cut: [3, 4, 8], wet: 7 },
  { x: 328, v: 989, tilt: 0.12, skew: 0.27, top: -68, rows: [
    [-28, -104, 64, -34], [17, -132, 115, -44], [58, -80, 91, 29],
  ], cut: [0, 5], wet: 2 },
];

export function farmland(out: { ground: number }, x: number, v: number, grass: number, tuft: number, grain: number, road: number) {
  const farm = terraces[x < -210 ? 0 : x < 135 ? 1 : 2];
  const a = x - farm.x, b = v - farm.v;
  const u = a - farm.skew * b + (wash(x / 40, v / 69) - 0.5) * 7;
  const south = b + farm.tilt * a + 1.8 * Math.sin(u / 36) + (tuft - 0.5) * 2;
  let field = 0, top = farm.top;
  while (field < farm.rows.length && south > farm.rows[field][0]) top = farm.rows[field++][0];
  if (south < top || field === farm.rows.length) return grass;
  const [bottom, west, east, gap] = farm.rows[field];
  const row = south - top, height = bottom - top;
  const corner = Math.max(0, 7 - Math.min(row, height - row));
  const shoulder = Math.min(u - west, east - u) + (tuft - 0.5) * 4 - corner * 0.7;
  if (shoulder < 0) return grass;
  const partition = u - gap - 0.11 * (row - height * 0.5);
  const strip = 2 * field + +(partition > 0);
  const channel = field === 1 || field === 3;
  const ridge = Math.min(row, height - row, shoulder, Math.abs(partition) * 0.66, road - 16);
  const d = ridge + (grain - 0.5) * 0.72;
  if (d < 2.7) {
    const canal = channel && Math.min(row, height - row) < 1.45 || Math.abs(partition) < 1.6 && field === 2;
    if (canal && shoulder > 2 && road > 18) {
      out.ground = GROUND.ditch;
      return mix(0x294452, 0x99c5a6, (grain * 0.74 + tuft * 0.26) ** 2);
    }
    out.ground = GROUND.levee;
    const light = (row > height - 3 || partition < 0) && d > 1;
    return ramp(turf, (light ? 0.64 : 0.27) + (grain - 0.5) * 0.24 + 0.18 * tuft);
  }
  const wet = strip === farm.wet;
  const fallow = wet || farm.cut.includes(strip);
  out.ground = fallow ? GROUND.stubble : GROUND.grain;
  const furrow = (u + row * (strip % 3 === 1 ? 0.34 : -0.24) + 320 + (tuft - 0.5) * 4) % 5.3;
  const band = wash((x + row * 0.23) / 12, v / 4.8);
  const value = 0.51 + (band - 0.5) * 0.19 + (grain - 0.5) * 0.16 + (tuft - 0.5) * 0.21
    + Math.cos(strip * 12.1 + farm.x) * 0.095 + (furrow < 1.1 ? -0.125 : furrow < 2.5 ? 0.062 : 0)
    - (height - row < 6 ? 0.14 : row < 7 ? -0.09 : 0);
  const base = ramp(fallow ? straw : ripe, value);
  if (!wet) return base;
  // 收割后的浅积水露出成行稻茬。保留土色，与河道和深水区分开。
  return mix(base, mix(0x40524f, 0xacc3a6, grain * band), Math.max(0, 0.83 - tuft * 0.87 + 0.38 * (band - 0.5)));
}
