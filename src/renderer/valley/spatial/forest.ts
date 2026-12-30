import { Ink, mix, randomStream, wash } from '../../spring/pixels';
import { forestAt, regionAt } from '../../../strategy/regions';
import { approachAt } from '../approaches';
import type { Stamp } from '../landmarks';
import { grove } from '../provinceArt';
import { canopy } from '../provincePlants';
import { borderTree } from '../woods';
import type { Valley } from '../relief';
import { boulder } from './outcrop';
import { inYard } from './quarry';
import { type Vec, unit } from './camera';
import { type Mesh, type Patch, surface, WHITE } from './mesh';
import { COLS, LEFT, LENGTH, SOUTH_UNIT as S, SPAN, STEP, TOP } from './terrain';
import type { Landscape } from './world';

interface Part {
  patch: Patch;
  l: number; r: number; top: number; base: number;
  x: number; y: number;
}

// 原画中每一笔叶团都有独立的支点。按各自的墨迹裁切，保留枝梢的空隙，不复制整顶树冠。
function layer(world: Landscape, id: string, art: Stamp, index: number): Part {
  const p = art.sheet.paper, branch = art.branches![index];
  const { offsets, colors } = branch;
  let x0 = p.width, x1 = 0, y0 = p.height, y1 = 0;
  for (const n of offsets) {
    const x = n % p.width, y = Math.floor(n / p.width);
    x0 = Math.min(x0, x); x1 = Math.max(x1, x);
    y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  const patch = world.paints.get(id + ':' + index, () => {
    const result = new Ink(x1 - x0 + 1, y1 - y0 + 1);
    for (let j = 0; j < offsets.length; j++) {
      const n = offsets[j];
      result.dot(n % p.width - x0, Math.floor(n / p.width) - y0, colors[j]);
    }
    return result;
  });
  return {
    patch, l: x0 / 2 - art.x, r: (x1 + 1) / 2 - art.x, top: art.y - y0 / 2, base: art.y - (y1 + 1) / 2,
    x: branch.x - art.x, y: art.y - branch.y,
  };
}

// 横向支点来自原画，纵深沿主干四周分布。每株树都有固定的生长角，换镜头不会带动树影。
const branchDepth = [0, -0.76, -0.63, -0.52, -0.12, 0.09, 0.76, 0.33, 0.45, 0.71, -0.27, -0.29, 0.38, 0];

// 主干按截面收尖，侧视时枝条仍连到树身。根部略埋进斜坡。
function trunk(m: Mesh, x: number, h: number, z: number, size: number, turn: number, pine: boolean) {
  const lean = pine ? 0.04 : 0.15;
  const rings = pine ? [[-0.19, 0.09, 0], [0.81, 0.07, 1], [3.83, 0.025, -0.3]]
    : [[-0.21, 0.19, 0], [0.29, 0.12, 0.25], [0.68, 0.104, 1], [1.97, 0.04, -0.4]];
  const colors = [0x462635, 0x2f2032, 0x573040, 0x8c4a37, 0x633133];
  for (let j = 0; j < rings.length; ++j) {
    const [y, r, offset] = rings[j];
    const start = m.count;
    for (let i = 0; i < 5; i++) {
      const angle = turn + Math.PI * 0.4 * i;
      const u = Math.cos(angle), v = Math.sin(angle);
      m.vertex(x + (u * r + Math.cos(turn) * lean * offset) * size, h + y * size,
        z + (v * r + Math.sin(turn) * lean * offset) * size, [u, 0.07, v], -1, 0, colors[i], surface.solid);
    }
    if (!j) continue;
    for (let i = 0; i < 5; i++) {
      const a = start + i, b = start + (i + 1) % 5;
      m.tri(a, b, a - 5);
      m.tri(b, b - 5, a - 5);
    }
  }
}

// 杉枝自树心向外一层层放射，长短枝交错垂下。每圈错开芽位，从山谷仰看和俯视都保留针叶间隙。
function cedarTier(m: Mesh, p: Part, x: number, y: number, z: number, ratio: number, angle: number,
                   tint: number, wind: number) {
  const [l, t, r, b] = p.patch;
  const span = (p.r - p.l) * ratio * 0.51, depth = (p.top - p.base) * ratio;
  const radius = span * (0.96 + 0.07 * Math.cos(angle * 3));
  const center = m.vertex(x, y + depth * 0.35, z, [0, 1, 0], (l + r) / 2, t + (b - t) * 0.14,
    tint, surface.crown + wind * 0.27);
  const count = 12;
  for (let i = 0; i < count; i++) {
    const phase = angle + i * Math.PI * 2 / count, u = Math.cos(phase), v = Math.sin(phase);
    const tip = i % 2 === 0;
    const f = (tip ? 1 : 0.70) + Math.sin(phase * 3 + angle) * 0.057;
    const side = i % 4 < 2 ? 1 : -1;
    const s = 0.5 + side * (tip ? 0.49 : 0.23);
    const drop = tip ? 0.55 : 0.19;
    m.vertex(x + u * radius * f, y - depth * drop, z + v * radius * f,
      unit([u, tip ? 0.62 : 1.07, v]), l + (r - l) * s, t + (b - t) * (tip ? 0.97 : 0.57),
      tip ? tint : mix(tint, 0xadb8db, 0.15), surface.crown + wind * f);
    m.tri(center, center + 1 + (i + 1) % count, center + 1 + i);
  }
}

// 每一簇枫叶按自身的生长方向弯成有顶面和垂边的小伞，顶端向内聚拢，梢头向外下垂。
function bough(m: Mesh, p: Part, x: number, y: number, z: number, ratio: number, angle: number,
               tint: number, wind: number, tip: boolean, far: number[]) {
  const [l, t, r, b] = p.patch, u = Math.sin(angle), v = Math.cos(angle);
  const span = (p.r - p.l) * ratio / 2;
  const start = m.count;
  for (let row = 0; row < 3; row++) {
    const f = row * 0.5;
    const rise = (p.top - p.y + (p.base - p.top) * f) * ratio;
    const out = (row === 0 ? -0.71 : row === 1 ? 0.14 : 0.46) * span;
    for (let col = -1; col <= 1; col++) {
      const side = col * span, forward = out - Math.abs(side) * 0.23;
      const normal = unit([u * f + v * col * 0.58, 1.18 - f, v * f - u * col * 0.58]);
      const k = m.vertex(x + side * v + forward * u, y + rise * (tip ? 0.9 : 1) - Math.abs(side) * 0.135,
        z - side * u + forward * v, normal, (l + r + col * (r - l)) / 2, t + (b - t) * f,
        tint, surface.crown + wind * (0.72 + f * 0.22));
      if (k <= start + 2 || col === -1) continue;
      m.tri(k - 4, k - 1, k - 3);
      m.tri(k - 3, k - 1, k);
    }
  }
  // 远景只连四角和叶心，和近景共用相同的顶点、纹理、法线和风向。
  for (const [a, b] of [[0,6],[6,8],[8,2],[2,0]]) far.push(start + a, start + b, start + 4);
}

interface Tree {
  layers: Part[];
  x: number; h: number; z: number;
  size: number; ratio: number;
  pine: boolean; tint: number;
}

function crown(m: Mesh, tree: Tree, far: number[]) {
  const { layers, x, h, z, size, ratio, pine, tint } = tree;
  const turn = wash(x + 71, z) * 2 * Math.PI, a = Math.cos(turn), b = Math.sin(turn);
  const base = m.count;
  trunk(m, x, h, z, size, turn, pine);
  const peak = m.count - 5;
  for (const [i, k] of [[0, 2], [2, 3], [3, 0]]) {
    far.push(peak + i, peak + k, base + i, peak + k, base + k, base + i);
  }
  for (let j = 1; j <= layers.length; j++) {
    const p = layers[j - 1], rise = p.y * ratio, y = h + rise * (pine ? 1.06 : 1.04);
    const wind = 0.16 + 0.34 * rise / (size * (pine ? 4 : 2.8));
    if (pine) {
      // 远处保留树顶、树裙及中间相间的轮枝，避免高空一片树林叠绘九次。
      const first = m.size;
      cedarTier(m, p, x, y, z, ratio, turn + j * 0.47, tint, wind);
      if (j % 2 || j === layers.length) {
        for (let n = first; n < m.size; n++) far.push(m.faces[n]);
      }
      continue;
    }
    const tip = j === layers.length;
    const side = p.x * ratio, depth = (branchDepth[j] ?? 0) * size;
    const dx = a * side + b * depth, dz = a * depth - b * side;
    const direction = tip ? turn : Math.atan2(dx, dz);
    if (j === 1 || j === 4 || j === 5 || j === 6) {
      const root = m.count;
      for (let k = 0; k < 3; k++) {
        const f = k === 0 ? 0 : k === 1 ? 0.74 : 1;
        const elevation = k === 0 ? size * 0.56 : k === 1 ? rise * 0.69 : rise;
        const radius = size * (0.064 - 0.019 * k);
        for (let i = 0; i < 3; i++) {
          const angle = direction + Math.PI * 2 * i / 3;
          const u = Math.sin(angle), v = Math.cos(angle);
          const index = m.vertex(x + dx * f + a * size * 0.11 * (1 - f) + u * radius, h + elevation,
            z + dz * f + b * size * 0.11 * (1 - f) + v * radius, [u, 0.19, v], -1, 0,
            i === 1 ? 0x794034 : 0x382437, surface.solid);
          if (k) {
            const next = root + k * 3 + (i + 1) % 3;
            m.tri(index, index - 3, next);
            m.tri(next, index - 3, next - 3);
          }
        }
      }
    }
    const shade = mix(tint, 0x8992ba, Math.max(0, 0.16 - rise / size * 0.087));
    bough(m, p, x + dx, y, z + dz, ratio, direction, shade, wind, tip, far);
    if (tip) bough(m, p, x + dx, y - size * 0.035, z + dz, ratio * 0.96, turn + Math.PI, shade, wind, true, far);
  }
}

function nursery(world: Landscape) {
  const templates = new Map<string, Part[]>();
  const groups = new WeakMap<Mesh, Tree[]>();
  function tree(x: number, v: number, size: number, hue: number, variant: number, pine: boolean, snow: boolean) {
    const z = v * S, h = world.heights.ground(x, v);
    if (inYard(x, v, S, size * 0.67)) return;
    if (world.heights.bank(x, v) < 1.8 || world.heights.road(x, v) < 12 || approachAt(x, v, 3)) return;
    world.root(x, v, size * 1.41, size * 0.94, 0.36, pine ? 0 : [0xe7482c, 0xfd8a3c, 0xffc447, 0x988f2f][hue]);
    world.root(x, v, size * 0.48, size * 0.31, 0.61);
    const m = world.block(x, v, 'grove');
    const key = ['木', pine, hue, variant, snow].join('.');
    const standard = pine ? 18 : 21;
    let layers = templates.get(key);
    if (!layers) {
      const art = canopy(standard, hue, variant, pine, snow);
      // 首层是平面原画的树干，空间场景已经有独立树干。
      layers = art.branches!.slice(1).map((_, index) => layer(world, key, art, index + 1));
      templates.set(key, layers);
    }
    const tint = mix(0xf2e4e8, 0xfffbe8, wash(x / 79, v / 114));
    let trees = groups.get(m);
    if (!trees) groups.set(m, trees = []);
    trees.push({ layers, x, h, z, size, ratio: size / standard, pine, tint });
    if (!pine && hue < 3 && size >= 13) world.maples.push([x, h + size * 1.95, z]);
  }

  function grow(m: Mesh) {
    const trees = groups.get(m);
    if (!trees) return;
    const existing = m.size, far: number[] = [];
    for (const item of trees) crown(m, item, far);
    m.coarse = m.size;
    // 同一块里的山石、竹丛和地被不降级，两个索引区都要保留。
    for (let i = 0; i < existing; i += 3) m.tri(m.faces[i], m.faces[i + 1], m.faces[i + 2]);
    for (let i = 0; i < far.length; i += 3) m.tri(far[i], far[i + 1], far[i + 2]);
    groups.delete(m);
  }
  return { tree, grow };
}

function seedGrass(world: Landscape) {
  const rand = randomStream(6389), land = world.heights;
  const blades = (kind: number, variant: number) => world.paints.get('草.' + [kind, variant], () => {
    const r = randomStream(1215 + variant * 387), p = new Ink(32, 24);
    const tones = [
      [0x304132, 0x65803a, 0xccda5b], [0x374535, 0x768935, 0xffcf6e],
      [0x48413a, 0x978745, 0xffdb82], [0x393348, 0x3e7064, 0xa1c667],
    ][kind];
    for (let k = 0; k < 19; k++) {
      const base = 4 + r() * 23, u = base + r() * 8 - 4, b = 16 + r() * 5, y = b - r() * 14;
      p.line(base, b + 1, u, y + 2, tones[0]);
      p.line(base + 1, b, u + 1, y, tones[1]);
      p.line(u + 1, y + 2, u + 2, y, tones[2]);
      if (kind === 2) p.rect(u, y, 2, 3, 0xffedb2);
      if (variant === 3 && r() < 0.26) {
        p.rect(u, y, 3, 2, kind === 3 ? 0xc792da : 0xef6039);
        p.dot(u + 1, y, 0xffec97);
      }
    }
    return p;
  });
  for (let j = TOP; j < TOP + LENGTH; j += 8) {
    for (let i = LEFT; i < LEFT + SPAN; i += 9) {
      const x = i + rand() * 9, v = j + rand() * 8;
      const bank = land.bank(x, v), h = land.ground(x, v);
      if (bank < -6 || h > 277 || land.road(x, v) < 14 || approachAt(x, v)) continue;
      const density = wash(x / 34, v / 19) + rand() * 0.27;
      const field = land.fields[Math.round((v - TOP) / STEP) * COLS + Math.round((x - LEFT) / STEP)];
      if (bank > 7 && !field && density < 0.72 || Math.abs(h - land.ground(x, v + 3)) > 2.1) continue;
      const kind = bank < 7 || field ? 2 : regionAt(x, v) === 'marsh' ? 3 : +(rand() < 0.41);
      const w = 5 + rand() * 4, height = kind === 2 ? (field ? 11 : 18) : 5 + rand() * 5;
      const z = v * S, angle = (rand() - 0.5) * Math.PI;
      const patch = blades(kind, Math.floor(rand() * 4));
      if (inYard(x, v, S, w * 0.47)) continue;
      const a = Math.cos(angle), b = Math.sin(angle);
      const at = (s: number, rise: number): Vec => [
        x + a * s * w + b * rise * 0.37, h + rise, z + b * s * w - a * rise * 0.37,
      ];
      world.block(x, v, 'detail').quad(at(-1, height), at(1, height), at(1, -2), at(-1, -2),
        patch, [-b * 0.44, 0.9, a * 0.44], surface.grass, WHITE, 0.42);
    }
  }
}

export function forest(world: Landscape, land: Valley) {
  const { tree, grow } = nursery(world);
  for (const { x, v, size, hue, index, tall } of land.forest.sites) {
    if (!borderTree(x, land.ground(x, v), size, tall)) tree(x, v, size, hue, index % 3, tall, false);
  }
  const stamps = new Map<string, { image: Patch; left: number; right: number; top: number; bottom: number }>();
  for (const item of grove(land)) {
    const { x, v, size, type, key } = item;
    const y = world.heights.ground(x, v), z = v * S;
    if (type === 'maple' || type === 'pine') {
      const [, , hue, variant, snow] = key.split('.');
      tree(x, v, size, +hue, +variant, type === 'pine', snow === 'true');
      continue;
    }
    if (type === 'building' || type === 'pass' || key === '苇洲浅滩' || key.startsWith('rail.') || key === 'jetty') continue;
    if (inYard(x, v, S, size * 0.55)) continue;
    if (type === 'stone') {
      world.root(x, v, size * 1.72, size * 1.06, 0.52);
      boulder(world.block(x, v, 'grove'), x, y, z, size, size * 0.89, size * 0.8, x * 33 + v, y < 240);
      continue;
    }
    let stamp = stamps.get(key);
    if (!stamp) {
      const art = item.make(), image = world.paints.get(key, () => art.sheet.paper);
      stamp = { image, left: -art.x, right: art.sheet.width - art.x, top: art.y, bottom: art.y - art.sheet.height };
      stamps.set(key, stamp);
    }
    const { top, bottom, left, right, image } = stamp;
    const plant = type === 'bamboo' || type === 'reed' || type === 'flower' || key.startsWith('shrub.');
    const flat = key.startsWith('lily.');
    if (!flat) world.root(x, v, Math.min(size * 1.25, 32), Math.min(size * 0.88, 14), 0.34);
    const m = world.block(x, v, plant && size <= 10 ? 'detail' : 'grove');
    const h = y + (type === 'pond' ? 0.9 : 0.2);
    const plane = (turn: number, width = 1) => {
      const a = Math.cos(turn), b = Math.sin(turn);
      const at = (u: number, rise: number): Vec => {
        const reach = rise * (flat ? 1.15 : plant ? 0.14 : 0.42);
        return [x + a * u * width + b * reach, h + (flat ? 0 : rise), z + b * u * width - a * reach];
      };
      m.quad(at(left, top), at(right, top), at(right, bottom), at(left, bottom), image,
        flat ? [0, 1, 0] : [-b * 0.65, 0.76, a * 0.65], plant ? surface.leaves : surface.solid, WHITE, plant ? 0.26 : 0);
    };
    const angle = plant ? Math.PI * wash(x * 0.9, v * 0.37) : 0;
    plane(angle);
    if (plant) plane(angle + 1.46, 0.79);
    if (item.lamps) for (const [dx, dy, r] of item.lamps) world.lights.push({ at: [x + dx, h - dy, z], radius: r * 2 });
  }

  // 在地图外缘延续林脊，近景向北看时不会露出一条空白的山背。
  const rand = randomStream(291159);
  for (let v = TOP + 10; v < TOP + LENGTH; v += 21) {
    for (let x = LEFT; x < LEFT + SPAN; x += 24) {
      if (x >= -638 && x < 1910 && v >= -152 && v < 1210) continue;
      if (rand() > 0.68 || !forestAt(x, v)) continue;
      tree(x + rand() * 20, v + rand() * 19, 15 + rand() * 11, 4, 1, true, v < 0);
    }
  }
  seedGrass(world);
  return grow;
}
