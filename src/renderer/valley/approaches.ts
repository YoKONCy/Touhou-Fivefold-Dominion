import { clamp, mix, wash } from '../spring/pixels';
import { approaches, roadEnd, sites, smooth, southUnit, terrainAt, type Point, type Site } from '../../strategy/regions';
export { roadEnd } from '../../strategy/regions';

interface Segment {
  site: Site;
  grade?: { start: number; end: number };
  x: number; v: number; dx: number; dv: number;
  start: number; length: number; total: number;
}

// 距离单位与车道的样条一致。索引只覆盖引道附近的小块，不让每个地表像素遍历全部院落。
const aspect = southUnit, cell = 64;
const buckets = new Map<number, Segment[]>();
const key = (x: number, v: number) => Math.floor(x / cell) + 64 * Math.floor(v / cell);
for (const site of sites) {
  const points: Point[] = [[site.x, site.v], ...approaches[site.name]];
  const [endX, endV] = roadEnd(site);
  const grade = ['keep', 'mine', 'shrine', 'tower', 'cave'].includes(site.kind)
    ? { start: terrainAt(site.x, site.v, 90).height, end: terrainAt(endX, endV, 0).height }
    : undefined;
  const pieces: Segment[] = [];
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const [x, v] = points[i - 1], [u, z] = points[i];
    const dx = u - x, dv = (z - v) * aspect, length = Math.hypot(dx, dv);
    const part = { site, grade, x, v, dx, dv, start: total, length, total: 0 };
    pieces.push(part);
    total += length;
    const left = Math.floor((Math.min(x, u) - 60) / cell), top = Math.floor((Math.min(v, z) - 42) / cell);
    for (let j = top; j * cell <= Math.max(v, z) + 42; j++) {
      for (let k = left; k * cell <= Math.max(x, u) + 60; k++) {
        const id = k + j * 64;
        if (!buckets.has(id)) buckets.set(id, []);
        buckets.get(id)!.push(part);
      }
    }
  }
  for (const part of pieces) part.total = total;
}

export function approachAt(x: number, v: number, margin = 0) {
  const parts = buckets.get(key(x, v));
  if (!parts) return;
  let nearest: Segment | undefined, best = (22 + margin) ** 2, along = 0, across = 0;
  for (const part of parts) {
    const u = x - part.x, w = (v - part.v) * aspect;
    const t = clamp((u * part.dx + w * part.dv) / (part.length * part.length));
    const d2 = (u - t * part.dx) ** 2 + (w - t * part.dv) ** 2;
    if (d2 >= best) continue;
    nearest = part;
    best = d2;
    along = part.start + t * part.length;
    across = (u * part.dv - w * part.dx) / part.length;
  }
  if (!nearest) return;
  const kind = nearest.site.kind, fraction = along / nearest.total;
  const formal = kind === 'keep' || kind === 'academy' || kind === 'shrine' || kind === 'tower';
  const width = kind === 'keep' ? 20 - 5 * fraction + 1.4 * smooth(9, 4, Math.abs(along - 42)) : kind === 'mine' ? 11 :
    formal ? 10 - 3 * fraction : kind === 'nest' ? 4.5 : 7 - 2 * fraction;
  if (best > (width + 2 + margin) ** 2) return;
  return { kind, grade: nearest.grade, formal, fraction, along, across, width, distance: Math.sqrt(best) };
}

type Lane = NonNullable<ReturnType<typeof approachAt>>;

// 台阶下垫实路基。两侧缓缓退入原来的边坡，在与车道相切的地方保留原路高度。
export function approachHeight(x: number, v: number, road: number, base: number) {
  const lane = approachAt(x, v, 19);
  if (!lane?.grade) return base;
  const { grade, distance, width, fraction } = lane;
  const height = grade.start + (grade.end - grade.start) * fraction;
  return base + (height - base) * smooth(20, 0, distance - width) * smooth(1, 12, road);
}

// 门槛下先留平台，再用错缝石阶消化坡差。两侧压条比踏面更厚，路口逐渐露出夯土。
export function pave(lane: Lane, x: number, v: number, road: number, ground: number) {
  const { kind, formal, fraction, along, across, width, distance } = lane;
  const grit = wash(x / 2.1, v / 1.8), dirt = wash(x / 8, v / 5);
  const edge = width - distance + (grit - 0.5) * (formal ? 1.2 : 2.6);
  const cover = smooth(-1.5, 1.1, edge) * smooth(3, 11, road);
  if (cover <= 0) return ground;
  const clay = mix(0xae704a, 0xf5cb88, 0.24 + 0.45 * dirt + 0.22 * grit);
  let path = mix(0x796043, clay, smooth(-1, 3, edge));
  if (formal || kind === 'ruins') {
    const keep = kind === 'keep', landing = keep && along >= 35 && along < 50;
    const run = keep ? 5 : 6;
    const row = Math.floor(along / run), step = along - row * run;
    const joint = across + 120 + (row % 2) * 5, block = Math.floor(joint / 10);
    const worn = wash(block * 3.7, row * 1.5);
    const flat = landing || !keep && fraction > 0.32;
    let stone = mix(0x706078, 0xd0ac87, 0.24 + 0.45 * worn + 0.18 * grit);
    if (step > run - 1.1) stone = mix(stone, 0x35283d, flat ? 0.29 : 0.64);
    else if (step < 1) stone = mix(stone, 0xffdfaa, flat ? 0.21 : 0.57);
    else if (joint - block * 10 < 0.94) stone = mix(stone, 0x473343, flat ? 0.35 : 0.58);
    if (landing) {
      // 转折平台用深色嵌边和菱形石心收住两段台阶。
      const border = Math.min(edge - 4, along - 36, 49 - along);
      const diamond = Math.abs(across) * 0.66 + Math.abs(along - 42.5);
      if (Math.abs(border) < 0.72 || diamond > 3.4 && diamond < 4.6) stone = 0x68525c;
      else if (diamond < 2.3) stone = 0xd7b687;
    }
    if (keep && edge < 2.9) {
      stone = edge < 0.9 || step > 4.25 ? 0x534152 : edge < 1.8 ? 0xd2ae87 : 0x927d74;
    }
    const finish = keep ? 0.72 : kind === 'ruins' ? 0.22 : 0.48;
    const wear = (1 - fraction) + (worn - 0.5) * (keep ? 0.17 : 0.42) + (grit - 0.5) * 0.08;
    path = mix(path, stone, smooth(0.04, 1 - finish, wear) * smooth(-0.6, 0.8, edge));
  } else {
    // 田间小径与林中兽道有裸土、车辙和零星碎石，尽头让出主路。
    if (grit > 0.78 && edge > 1) path = mix(path, 0xffe1ac, 0.54);
    else if (grit < 0.23 || Math.abs(distance - 2.8) < 0.53) path = mix(path, 0x7a4536, 0.21);
    if (kind === 'nest') path = mix(path, 0x795d47, 0.49);
  }
  return mix(ground, path, cover);
}
