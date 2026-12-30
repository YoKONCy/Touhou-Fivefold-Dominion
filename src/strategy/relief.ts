import { clamp, randomStream, wash } from '../core/terrainNoise';
import { trailDistance, riverAt, smooth, southUnit, terrainAt, trails, WORLD, ROAD_COLUMNS, ROAD_ROWS, ROAD_SPACING, type Point } from './regions';
export { smooth, waterLevel } from './regions';

// 正交相机的仰角固定。南北距离和高度分别预乘相机的正弦、余弦，屏幕纵坐标为南距减高度。
export const WIDTH = 1280, HEIGHT = 800;
export const SOUTH = HEIGHT + 150;
export const project = (south: number, height: number) => Math.round(south - height);
export const channel = Array.from({ length: SOUTH }, (_, v) => riverAt(v));

export const bridge = {
  left: 506, right: 752, half: 15,
  axis: (x: number) => 478 - (x - 629) * 0.18,
  deck: (x: number) => 68 + 26 * Math.sin(Math.PI * clamp((x - 506) / 246)),
};

// 名称仅用于标识绘制区域，道路和地形的高度取自同一片土地。
export const tracks: Point[][] = [
  [[298, 364], [360, 384], [410, 424], [390, 476], [426, 506], [474, 508], [506, 500]],
  [[-10, 667], [129, 651], [247, 609], [290, 537], [372, 506], [398, 494]],
  [[288, 540], [337, 590], [398, 634], [358, 695], [286, 726], [240, 808], [178, 922]],
  [[752, 456], [801, 440], [860, 453], [914, 424], [914, 364]],
  [[806, 440], [788, 504], [747, 557], [780, 600], [861, 621], [956, 662], [1130, 631], [1296, 665]],
  [[860, 453], [982, 473], [1075, 456], [1150, 390], [1286, 350]],
  [[956, 662], [998, 565], [979, 471]],
  [[863, 622], [823, 670], [879, 747], [1011, 803], [1030, 930]],
  ...trails,
];

export class Valley {
  readonly height = new Float32Array(WIDTH * SOUTH);
  readonly bank = new Float32Array(WIDTH * SOUTH);
  readonly road = new Float32Array(WIDTH * SOUTH).fill(90 * 90);
  readonly field = new Uint8Array(WIDTH * SOUTH);
  readonly depth = new Float32Array(WIDTH * HEIGHT);
  private lightMap?: Float32Array;
  readonly occupied = new Uint8Array(WIDTH * SOUTH);

  // 远郊仅保存稀疏地形和道路线，地表细节随镜头分块生成。
  readonly roadPoints: Point[] = [];
  readonly outerRoad = new Float32Array(ROAD_COLUMNS * ROAD_ROWS).fill(90 * 90);
  readonly forest: ReturnType<typeof plantForest>;

  constructor() {
    for (const path of tracks) this.trace(path);
    for (let i = 0; i < this.outerRoad.length; i++) this.outerRoad[i] = Math.sqrt(this.outerRoad[i]);
    for (let i = 0; i < this.road.length; i++) this.road[i] = Math.sqrt(this.road[i]);
    for (let v = 0; v < SOUTH; v++) {
      for (let x = 0, i = v * WIDTH; x < WIDTH; x++, i++) {
        const sample = terrainAt(x, v, this.road[i], channel[v]);
        this.bank[i] = sample.bank;
        this.height[i] = sample.height;
        this.field[i] = +sample.field;
      }
    }
    this.forest = plantForest(this);
  }

  // 仅在使用原始地表绘制时才需要这份投影，行军和扩展地图都不需要额外分配。
  get light() { return this.lightMap ??= shadeGround(this.height); }

  index(x: number, v: number) {
    return Math.max(0, Math.min(WIDTH - 1, Math.round(x))) +
      WIDTH * Math.max(0, Math.min(SOUTH - 1, Math.round(v)));
  }
  ground(x: number, v: number) { return project(v, this.height[this.index(x, v)]); }

  sample(x: number, v: number) {
    if (x >= 0 && x < WIDTH && v >= 0 && v < SOUTH) {
      const i = this.index(x, v);
      return { height: this.height[i], bank: this.bank[i], road: this.road[i], field: !!this.field[i] };
    }
    const road = trailDistance(this.outerRoad, x, v);
    return { ...terrainAt(x, v, road), road };
  }

  // 样条路径转为距车辙中心的距离，避让树木、铺路和布置路灯都读它。
  private trace(path: Point[]) {
    for (let k = 1; k < path.length; k++) {
      const a = path[Math.max(k - 2, 0)], b = path[k - 1], c = path[k], d = path[Math.min(path.length - 1, k + 1)];
      const length = Math.ceil(Math.hypot(b[0] - c[0], b[1] - c[1]));
      for (let j = 0; j <= length; j++) {
        const t = j / length;
        const at = (n: number) => b[n] + t * 0.5 * ((c[n] - a[n]) * (1 - t) ** 2 +
          t * (2 * (c[n] - b[n]) * (3 - 2 * t) + (b[n] - d[n]) * (1 - t)));
        const x = at(0), v = at(1);
        if (j % 2 === 0 || j === length) this.roadPoints.push([x, v]);
        const margin = v < 385 ? 52 : 24;
        // 先取最短距离的平方，全部路段采样完再统一开方。
        if (x < 94 || x > WIDTH - 94 || v < 360 || v > 785) {
          const left = Math.max(0, Math.ceil((x - margin - WORLD.west) / ROAD_SPACING));
          const right = Math.min(ROAD_COLUMNS - 1, Math.floor((x + margin - WORLD.west) / ROAD_SPACING));
          const top = Math.max(0, Math.ceil((v - margin / southUnit - WORLD.north) / ROAD_SPACING));
          const bottom = Math.min(ROAD_ROWS - 1, Math.floor((v + margin / southUnit - WORLD.north) / ROAD_SPACING));
          for (let y = top; y <= bottom; y++) {
            const dy2 = ((y * ROAD_SPACING + WORLD.north - v) * southUnit) ** 2;
            for (let u = left; u <= right; u++) {
              const i = u + y * ROAD_COLUMNS;
              this.outerRoad[i] = Math.min(this.outerRoad[i], (u * ROAD_SPACING + WORLD.west - x) ** 2 + dy2);
            }
          }
        }
        if (x < -margin || x > WIDTH + margin) continue;
        const left = Math.max(0, Math.ceil(x - margin)), right = Math.min(WIDTH - 1, Math.floor(x + margin));
        const top = Math.max(0, Math.ceil(v - margin / southUnit)), bottom = Math.min(SOUTH - 1, Math.floor(v + margin / southUnit));
        for (let y = top; y <= bottom; y++) {
          const dy2 = ((y - v) * southUnit) ** 2;
          for (let u = left; u <= right; u++) {
            const i = u + y * WIDTH;
            this.road[i] = Math.min(this.road[i], (u - x) ** 2 + dy2);
          }
        }
      }
    }
  }
}

// 平行光从西北掠过山脊。沿每条光线保留前方投影的最高遮挡点。
export function shadeGround(height: Float32Array) {
  const light = new Float32Array(height.length);
  for (let v = 0; v < SOUTH; v++) {
    for (let x = 0; x < WIDTH; x++) {
      const i = v * WIDTH + x;
      const last = i - 1 - (x % 3 === 0 ? WIDTH : 0);
      light[i] = Math.max(height[i], last >= 0 && x ? light[last] - 0.86 : 0);
    }
  }
  return light;
}

export const seed = (n: number) => randomStream(n + 7349852);

// 留出矿场、参道、工坊和聚落，林线由坡度、距水距离和相邻树冠共同决定。
const clearings = [
  [303, 350, 95, 60], [922, 340, 157, 129], [700, 588, 91, 67],
  [996, 551, 134, 76], [515, 504, 63, 39], [747, 457, 65, 41],
  [345, 588, 57, 32], [198, 649, 58, 38], [1128, 398, 49, 44],
];

function plantForest(land: Valley) {
  const W = WIDTH, H = HEIGHT, rand = seed(8135);
  const sites: { x: number; v: number; size: number; hue: number; tall: boolean; index: number; litter: Float64Array }[] = [];
  function tree(x: number, v: number, size: number, hue: number, tall: boolean) {
    if (x > 272 && x < 312 && v > 390 && v < 431) x -= 24;
    const index = Math.floor(rand() * 9);
    // 保持固定地形种子的取数顺序，绘制落叶时不再消耗地形随机流。
    const litter = new Float64Array(hue <= 2 ? size * 20 : 0);
    for (let k = 0; k < litter.length; k++) litter[k] = rand();
    sites.push({ x, v, size, hue, tall, index, litter });
  }
  for (let j = 0; j < 32500; j++) {
    const x = Math.floor(rand() * W), v = 206 + Math.floor(rand() * 728);
    const i = land.index(x, v), y = land.ground(x, v);
    if (y < -3 || y >= H + 116 || land.bank[i] < 10 || land.road[i] < 20 ||
        land.field[i] || land.occupied[i] || Math.abs(land.height[i] - land.height[i - W]) > 1.4) continue;
    if (clearings.some(([u, w, rx, ry]) => ((x - u) / rx) ** 2 + ((v - w) / ry) ** 2 < 1)) continue;
    const border = clamp(Math.max(smooth(184, 9, Math.min(x, W - x)), smooth(598, 794, y), smooth(250, 85, y)));
    const density = wash(x / 82, v / 73) + border * 0.57 + wash(x / 27, v / 24) * 0.25;
    if (density < 0.74 || rand() > 0.065 + border * 0.35) continue;
    const cold = (y < 154 || v > 788 || rand() < 0.45) && rand() < 0.72;
    const tint = wash(x / 96 + 33, v / 75) + (rand() - 0.5) * 0.36;
    const hue = cold ? rand() < 0.5 ? 5 : 4 : tint < 0.46 ? 0 : tint < 0.64 ? 1 : tint < 0.78 ? 2 : 3;
    const size = Math.round((9 + rand() * 9 + border * 7) * (y < 176 ? 0.69 : y > 685 ? 1.37 : 1));
    tree(x, v, size, hue, cold);
    const radius = Math.floor(size * (cold ? 0.93 : 1.32));
    for (let b = Math.max(0, v - radius); b <= Math.min(SOUTH - 1, v + radius); b++) {
      land.occupied.fill(1, b * W + Math.max(0, x - radius), b * W + Math.min(W, x + radius + 1));
    }
  }
  for (const [x, v, r, hue] of [
    [479, 482, 24, 0], [535, 558, 17, 2], [779, 424, 21, 1], [695, 485, 13, 0],
    [836, 382, 22, 0], [1029, 397, 24, 2], [1093, 441, 17, 0], [782, 354, 17, 2],
    [232, 370, 25, 2], [403, 386, 21, 1], [356, 519, 13, 0],
    [286, 622, 27, 2], [389, 592, 26, 0], [186, 694, 24, 1],
    [688, 643, 21, 0], [767, 615, 15, 1], [976, 625, 18, 0],
    [1083, 573, 24, 2], [1063, 694, 17, 0], [604, 763, 24, 2],
  ]) if (land.bank[land.index(x, v)] > 2) tree(x, v, r, hue, false);


  // 把单独栽种的桥头枫树和院边林地也计入地形。
  for (const { x, v, size } of sites) {
    for (let b = v - size; b <= Math.min(SOUTH - 1, v + size); b++) {
      land.occupied.fill(1, b * W + Math.max(0, x - size), b * W + Math.min(W, x + size + 1));
    }
  }
  return { sites, rockRandom: rand };
}
