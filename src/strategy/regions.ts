import { clamp, wash } from '../core/terrainNoise';

export type Point = [number, number];
export const WORLD = { west: -640, north: -400, east: 1920, south: 1200 } as const;
// 路网、矿轨和场景统一以此比例将压缩后的南距还原为地面距离。
export const southUnit = 1.48;
export const ROAD_SPACING = 4;
export const ROAD_COLUMNS = (WORLD.east - WORLD.west) / ROAD_SPACING;
export const ROAD_ROWS = (WORLD.south - WORLD.north + 320) / ROAD_SPACING;
export const REGIONS = {
  summit: '霜松岭', lake: '青筠湖', heart: '红枫川', farm: '丰穰原', marsh: '芦隐泽',
} as const;
export type Region = keyof typeof REGIONS;

export function regionAt(x: number, v: number): Region {
  const divide = 400 + 55 * Math.sin(x / 230);
  if (x >= 60 && x <= 1220 && v >= 218 && v <= 842) return 'heart';
  if (v < divide) return x < 605 ? 'summit' : 'lake';
  return x < 725 ? 'farm' : 'marsh';
}

export const sites = [
  { name: '霜松银矿', kind: 'mine', x: -365, v: 86, w: 51, h: 19 },
  { name: '封山古道', kind: 'cave', x: 231, v: 4, w: 40, h: 12 },
  { name: '山口驿', kind: 'lodge', x: 406, v: 48, w: 32, h: 15 },
  { name: '镜湖神殿', kind: 'shrine', x: 1052, v: 90, w: 47, h: 19 },
  { name: '竹林书院', kind: 'academy', x: 1618, v: 113, w: 64, h: 20 },
  { name: '望月亭', kind: 'tower', x: 1492, v: 412, w: 29, h: 15 },
  { name: '穰川城', kind: 'keep', x: -302, v: 794, w: 91, h: 31 },
  { name: '西郊农舍', kind: 'farm', x: -429, v: 963, w: 36, h: 15 },
  { name: '枫谷粮仓', kind: 'lodge', x: -74, v: 1010, w: 35, h: 15 },
  { name: '稻荷社', kind: 'shrine', x: 296, v: 1060, w: 43, h: 19 },
  { name: '苇洲渡口', kind: 'lodge', x: 1034, v: 1087, w: 35, h: 15 },
  { name: '沉水遗迹', kind: 'ruins', x: 1514, v: 1018, w: 55, h: 20 },
  { name: '蛛巢', kind: 'nest', x: 1668, v: 648, w: 44, h: 16 },
  { name: '旧哨楼', kind: 'tower', x: 149, v: 895, w: 28, h: 14 },
] as const;
export type Site = typeof sites[number];

// 门前道路只影响铺装和植被。折点使用地图的东西、南北坐标，终点落在原有车道中心。
export const approaches: Record<Site['name'], Point[]> = {
  霜松银矿: [[-329, 116]],
  封山古道: [[213, 47]],
  山口驿: [[403, 62], [388, 65], [379, 53]],
  镜湖神殿: [[1047, 143]],
  竹林书院: [[1621, 150]],
  望月亭: [[1473, 444]],
  穰川城: [[-302, 848]],
  西郊农舍: [[-421, 983], [-395, 991], [-359, 981]],
  枫谷粮仓: [[-65, 1039]],
  稻荷社: [[287, 1093]],
  苇洲渡口: [[1030, 1102], [1009, 1109], [979, 1095], [965, 1058], [970, 1001]],
  沉水遗迹: [[1485, 1037]],
  蛛巢: [[1640, 676], [1590, 672], [1534, 659], [1468, 661]],
  旧哨楼: [[149, 918], [143, 937], [146, 959]],
};

export function roadEnd(site: Site) {
  const path = approaches[site.name];
  return path[path.length - 1];
}

// 两条支路沿桥心的同一条六边形轴线接入。端点是岸上的踏石或锚桩。
export const passages = [
  { kind: 'rope', name: '霜松索桥', q: 20, r: -26, half: 2, x: 577, v: -26 },
  { kind: 'ford', name: '苇洲浅滩', q: -22, r: 30, half: 5, x: 733, v: 1052 },
] as const;
export type Passage = typeof passages[number];

export const trails: Point[][] = [
  [[-601, 312], [-372, 277], [-335, 121], [-119, 49], [83, 97], [181, 43], [320, 74], [451, 11], [495, -11]],
  [[-372, 277], [-228, 436], [-243, 576], [-144, 654], [-10, 667], [92, 655]],
  [[83, 97], [146, 215], [66, 306], [172, 395], [301, 448], [390, 476]],
  [[659, -41], [800, 10], [961, 26], [1005, 127], [1115, 167], [1219, 301], [1286, 350]],
  [[800, 10], [1029, -81], [1360, -99], [1569, -27], [1620, 165], [1534, 309], [1286, 350]],
  [[1534, 309], [1472, 455], [1561, 573], [1469, 636], [1296, 665]],
  [[-542, 888], [-367, 851], [-235, 838], [-126, 735], [-144, 654]],
  [[-367, 851], [-352, 1007], [-270, 1089], [-78, 1043], [118, 977], [178, 922]],
  [[118, 977], [208, 1064], [398, 1116], [528, 1089]],
  [[938, 1015], [1030, 987], [1147, 1040], [1325, 1088], [1512, 1064], [1740, 1099]],
  [[1030, 987], [1030, 930], [1106, 841], [1358, 845], [1455, 728], [1469, 636]],
  [[1512, 1064], [1410, 955], [1358, 845]],
];

export function smooth(a: number, b: number, x: number) {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

const river = [
  [-400, 716, 36], [-135, 543, 47], [-26, 577, 39], [89, 638, 43],
  [150, 626, 37], [221, 634, 37], [290, 576, 43], [347, 603, 70], [401, 649, 62],
  [450, 638, 60], [508, 604, 68], [590, 525, 80], [647, 526, 85], [710, 614, 91],
  [819, 726, 109], [927, 671, 136], [1052, 733, 145], [1192, 598, 104], [1500, 731, 85],
];
export const waterLevel = (v: number) =>
  42 + 113 * (1 - smooth(286, 301, v)) - 44 * smooth(764, 774, v);

export function riverAt(v: number) {
  let i = 1;
  while (i < river.length - 1 && river[i][0] < v) i++;
  const [s, x, w] = river[i - 1], [end, cx, r] = river[i];
  const t = smooth(s, end, v);
  return { center: x + (cx - x) * t, radius: w + (r - w) * t, level: waterLevel(v) };
}

export const lakeBasin = (x: number, v: number) =>
  Math.hypot((x - 1317) / 189, (v - 71) / 126);
export const island = (x: number, v: number) =>
  Math.hypot((x - 733) / 56, (v - 1052) / 68);
export const reedPool = (x: number, v: number) =>
  Math.min(Math.hypot((x - 1200) / 116, (v - 934) / 52),
    Math.hypot((x - 1581) / 121, (v - 834) / 91), Math.hypot((x - 1745) / 72, (v - 995) / 55));
export const farField = (x: number, v: number) =>
  Math.min(((x + 378) / 157) ** 2 + ((v - 938) / 97) ** 2,
    ((x + 47) / 155) ** 2 + ((v - 896) / 89) ** 2,
    ((x - 328) / 145) ** 2 + ((v - 989) / 74) ** 2);

export function northRoadGrade(x: number, v: number) {
  const plateau = 282 - 64 * smooth(900, 1120, x) - 80 * smooth(185, 84, Math.abs(x - 577));
  return 68 + 94 * smooth(373, 282, v) + (plateau - 162) * smooth(282, 100, v);
}

// 同一采样函数供中央精细地形、外圈地块、道路和过河点共用。
export function terrainAt(x: number, v: number, road: number, stream = riverAt(v)) {
  const { center, radius } = stream;
  let level = stream.level;
  const large = wash(x / 79, v / 48) - 0.5, fleck = wash(x / 12, v / 9) - 0.5;
  const ridge = wash(x / 32, v / 21) - 0.5;
  const noise = ridge * 19 + fleck * 7 + (wash(x / 3, v / 2) - 0.5) * 4;
  let bank = Math.abs(x - center) - radius + noise;
  if (v < 250 && x > 1030) {
    bank = Math.min(bank, (lakeBasin(x, v) - 1) * 136 + noise);
    level = 194;
  }
  if (v > 807 && x > 975) {
    bank = Math.min(bank, (reedPool(x, v) - 1) * 70 + noise);
    level = 24;
  }
  if (v > 950 && x > 640 && x < 830) bank = Math.max(bank, (1 - island(x, v)) * 48 + noise * 0.45);
  if (bank <= 0) return { height: level, bank, field: false };
  const edge = large * 40 + ridge * 14 + fleck * 3;
  const north = v + edge + Math.sin(x / 58) * 16 + Math.cos(x / 23) * 5;
  const drop = 1 - smooth(256, 355, north);
  let h = 68 + large * 17 + ridge * 4 + fleck * 1.4;
  h += drop * (108 + ridge * 28 + 25 * wash(x / 104, v / 103));
  h += (1 - smooth(170, 281, north)) * (61 + large * 77);
  const buttress = Math.min(1, Math.abs(x - 603) / 350);
  h += (1 - smooth(310, 369, north)) * buttress * (37 + ridge * 17);
  const terrace = (x - 914) ** 2 / 20600 + (v - 337) ** 2 / 5200;
  h += (111 - h) * smooth(1.5, 0.82, terrace);
  h += (87 - h) * smooth(103, 52, Math.abs(x - 306)) * smooth(318, 361, v) * smooth(453, 385, v);
  if (v < 365 && x < 380) {
    const peak = Math.min(Math.hypot((x + 253) / 146, (v - 114) / 121),
      Math.hypot((x + 491) / 99, (v - 205) / 124), Math.hypot((x - 5) / 124, (v - 172) / 103));
    h += (129 + large * 74 + ridge * 29) * smooth(1.28, 0, peak) * smooth(12, 51, road);
  }
  if (v < 320 && x > 920) h += (219 + large * 24 + ridge * 8 - h) * smooth(920, 1110, x) * smooth(310, 158, v);
  if (v < 155 && Math.abs(x - 577) < 210) h += (202 - h) * smooth(207, 81, Math.abs(x - 577)) * smooth(155, 35, v);
  // 北方盘山道凿入山脊，沿路平缓降高，在河岸与索桥接合。
  if (road < 49 && v < 370) {
    h += (northRoadGrade(x, v) - h) * smooth(49, 21, road) * smooth(370, 312, v);
  }
  h += smooth(695, 749, v + edge) * smooth(100, 208, bank) * (47 + 29 * large);
  if (v > 850) h -= smooth(850, 932, v) * (h - 82);
  if (v > 805 && x > 940) h += (34 + 22 * large + ridge * 5 - h) * smooth(805, 885, v) * smooth(940, 1130, x);
  if (v > 951) {
    const delta = Math.abs(v - 1052 + 0.18 * (x - 733));
    h += (6 - h) * smooth(85, 22, delta) * smooth(296, 161, Math.abs(x - 733));
    if (island(x, v) < 1.3) h = 8 + large * 6;
  }
  const farm = ((x - 1004) / 134) ** 2 + ((v - 731) / 64) ** 2;
  const westFarm = ((x - 170) / 112) ** 2 + ((v - 549) / 54) ** 2;
  const patch = Math.min(farm, westFarm, farField(x, v)) + edge * 0.008;
  const field = patch < 1 && road > 13;
  if (patch < 1.65) h += ((v > 620 ? 84 : 73) + Math.floor((v + x * 0.15) / 19) * 0.3 - h) * smooth(1.65, 0.95, patch);
  const landing = Math.min(Math.hypot(x - 506, v - 500), Math.hypot(x - 752, v - 456));
  h += (68 - h) * smooth(63, 17, landing);
  const rim = smooth(-1, 12 + 9 * ridge, bank);
  return { height: level + (Math.max(level + 4, h) - level) * (0.15 + rim * 0.85), bank, field };
}

export function forestAt(x: number, v: number) {
  const region = regionAt(x, v);
  const forest = wash(x / 127, v / 85) + wash(x / 43, v / 29) * 0.32;
  return forest > (region === 'farm' ? 0.84 : region === 'marsh' ? 0.65 : 0.69);
}

export function siteAt(x: number, v: number) {
  return sites.find(site => Math.abs(site.x - x) <= site.w && Math.abs(site.v - v) <= site.h);
}

export function trailDistance(roads: Float32Array, x: number, v: number) {
  const u = (x - WORLD.west) / ROAD_SPACING, y = (v - WORLD.north) / ROAD_SPACING;
  if (u < 0 || u >= ROAD_COLUMNS - 1 || y < 0 || y >= ROAD_ROWS - 1) return 90;
  const k = Math.floor(u) + Math.floor(y) * ROAD_COLUMNS;
  const dx = u - Math.floor(u), dy = y - Math.floor(y);
  const pair = (i: number) => (roads[i] ?? 90) * (1 - dx) + (roads[i + 1] ?? 90) * dx;
  return pair(k) * (1 - dy) + pair(k + ROAD_COLUMNS) * dy;
}
