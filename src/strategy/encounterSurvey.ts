import { getHexRange, hexDistance, hexKey, hexToLocalWorld, projectWorldPoint } from '../core/hex';
import { clamp } from '../core/terrainNoise';
import { REGIONS, riverAt, type Point } from './regions';
import { cottages, projection, type ValleyPlace, type ValleyTile } from './valley';
import type { Battlefield } from './rehearsal';

interface Sample {
  u: number;
  v: number;
  terrain: ValleyTile['terrain'];
  rise: number;
  crop: boolean;
  shore: number;
}

export interface LocalBuilding {
  name: string;
  kind: ValleyPlace['kind'];
  house: number;
  u: number;
  v: number;
}

export interface Survey {
  // 单位为战略格心间距。u 沿来袭方向，v 指向下翼，旋转后不用再查原地图。
  cos: number;
  sin: number;
  cells: Sample[];
  buildings: LocalBuilding[];
  road: Point[];
  rail: [u: number, v: number, distance: number][];
  wagon?: Point;
  crossing?: { kind: 'bridge' | 'rope' | 'ford'; half: number; skew: number; bend: number };
  shore?: number[];
  fields: boolean;
  branchCount: number;
}

const step = Math.sqrt(3) * projection.radius;
const squash = projection.ySquash;
const limit = (a: number) => Math.min(1, Math.max(-1, a));

// 在各纵剖面找到靠近陆地的水线。稀疏的外圈回落到最近一段，中央保留大型兵的通道。
function shoreline(cells: Sample[], side: number) {
  return Array.from({ length: 13 }, (_, i) => {
    const x = i * 0.5 - 3;
    let sum = 0, total = 0;
    for (const cell of cells) {
      const { u, v, shore } = cell;
      if (v * side < -0.25 || shore > 1.7) continue;
      const d = (x - u) ** 2 + 0.06;
      const wt = 1 / (d * (0.4 + Math.abs(shore)));
      sum += (v * side + shore) * wt;
      total += wt;
    }
    return Math.min(1.93, Math.max(0.65, total ? sum / total : 1.3));
  });
}

function junction(points: Point[]) {
  // 只统计穿出内圈的独立出口。按极角合并相近的车辙，避免把有宽度的弯道误记为岔口。
  const exits = points.filter(([u, v]) => Math.abs(Math.hypot(u, v) - 1) < 0.12)
    .map(([u, v]) => Math.atan2(v, u)).sort((a, b) => a - b);
  return exits.filter((a, i) => a - (i ? exits[i - 1] : exits.at(-1)! - 2 * Math.PI) > 0.45).length;
}

function crossingAt(tile: ValleyTile, cos: number, sin: number): Survey['crossing'] {
  const kind = tile.terrain;
  if (kind !== 'bridge' && kind !== 'rope' && kind !== 'ford') return;
  // 过河点的宽度和转向取自河谷的同一条曲线。沿进攻轴压缩河宽，两岸各留一块布阵地。
  const mid = riverAt(tile.v), up = riverAt(tile.v - 20), down = riverAt(tile.v + 20);
  const tangent = (down.center - up.center) / (40 / squash);
  const skew = limit((cos * tangent + sin) / (cos - sin * tangent || 0.001));
  const bend = limit((up.center + down.center - 2 * mid.center) / 15) * Math.sign(cos);
  return { kind, skew, bend, half: Math.round(Math.min(108, 39 + mid.radius * 0.59)) };
}

export function surveyGround(chart: ReadonlyMap<string, ValleyTile>, center: ValleyTile, origin: ValleyTile) {
  // 用未取整的格心确定进攻轴，从相反两侧进入时，地物坐标恰好翻转。
  const at = hexToLocalWorld(center, projection), from = hexToLocalWorld(origin, projection);
  const base = projectWorldPoint(at.wx, at.wy, projection);
  const axis = Math.atan2(at.wy - from.wy, at.wx - from.wx);
  const heading = axis + projection.rotationRad;
  const cos = Math.cos(heading), sin = Math.sin(heading);
  function project(x: number, v: number): Point {
    const dx = (x - base.x) / step, dz = (v - base.y) / (squash * step);
    return [dx * cos + dz * sin, dz * cos - dx * sin];
  }
  const cells: Sample[] = [], buildings = new Map<string, LocalBuilding>();
  const road: Point[] = [], rail: Survey['rail'] = [];
  let cover = 0, crag = 0, water = 0, flank = 0, rise = 0, weight = 0;
  let woodedSide = 0, rockySide = 0, crops = 0;
  let crossing: ValleyTile | undefined;
  let wagon: Point | undefined;
  for (const coord of getHexRange(center, 2)) {
    const tile = chart.get(hexKey(coord));
    if (!tile) continue;
    const { wx, wy } = hexToLocalWorld(tile, projection);
    const pt = projectWorldPoint(wx, wy, projection);
    const [u, v] = project(pt.x, pt.y);
    const d = hexDistance(tile, center), w = d === 2 ? 1 : d === 1 ? 3 : 5;
    const lateral = v / Math.max(1, Math.hypot(u, v));
    const terrain = tile.terrain;
    const h = limit((tile.elevation - center.elevation) / 22);
    const bank = (tile.shore ?? (terrain === 'water' ? -18 : 86)) / step;
    cells.push({ u, v, rise: h, terrain, crop: !!tile.field, shore: bank });
    weight += w;
    if (tile.field) crops += w;
    if (terrain === 'forest') { cover += w; woodedSide += w * lateral; }
    if (terrain === 'slope' || terrain === 'cliff') { crag += w; rockySide += w * lateral; }
    if (terrain === 'water' || terrain === 'ford') { water += w; flank += w * lateral; }
    if (d <= 1 && (terrain === 'bridge' || terrain === 'rope' || terrain === 'ford')
        && (!crossing || d === 0)) crossing = tile;
    rise += lateral * h * w;
    if (tile.path) for (const [x, y] of tile.path) road.push(project(x, y));
    if (tile.rail) for (const [s, x, y] of tile.rail) rail.push([...project(x, y), s]);
    if (tile.wagon) wagon = project(...tile.wagon);
    const place = tile.place;
    if (place) {
      const [a, b] = project(place.x, place.v);
      const house = cottages.findIndex(([x, y]) => x === place.x && y === place.v);
      buildings.set(place.x + ',' + place.v, { name: place.name, kind: place.kind, house, u: a, v: b });
    }
  }
  const through = center.bank === 0 || origin.bank !== center.bank || origin.key === center.key ? crossing : undefined;
  const shore = !through && (crossing || water / weight > 0.09 || water > 0 && (center.region === 'marsh' || center.region === 'lake'));
  const field: Battlefield = through ? 'bridge' : shore ? 'marsh'
    : center.region === 'summit' || crag / weight > 0.22 ? 'ridge' : 'grove';
  const bank: -1 | 0 | 1 = shore ? (flank < 0 ? -1 : 1) : 0;
  const survey: Survey = {
    cos, sin, cells, road, rail: rail.sort((a, b) => a[2] - b[2]), wagon,
    buildings: [...buildings.values()].sort((a, b) => Math.hypot(a.u, a.v) - Math.hypot(b.u, b.v)),
    crossing: through ? crossingAt(through, cos, sin) : undefined,
    shore: shore ? shoreline(cells, bank) : undefined,
    fields: !!center.field || crops >= 4, branchCount: junction(road),
  };
  const title = center.landmark ?? through?.landmark ?? survey.buildings[0]?.name
    ?? (survey.fields ? REGIONS[center.region] + '稻田' : survey.branchCount > 2 ? REGIONS[center.region] + '岔路' : REGIONS[center.region]);
  return {
    title, field, survey, bank,
    heights: limit(rise * 4 / weight), woods: clamp(cover * 2 / weight),
    crags: clamp(crag * 1.7 / weight), woodBias: woodedSide / Math.max(1, cover),
    cragBias: rockySide / Math.max(1, crag),
  };
}
