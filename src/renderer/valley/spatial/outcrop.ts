import { Ink, mix, randomStream } from '../../spring/pixels';
import { add, type Vec } from './camera';
import { type Mesh, type PaintBox, slice, surface } from './mesh';
import { SOUTH_UNIT } from './terrain';
import type { Landscape } from './world';

const face = (m: Mesh, a: Vec, b: Vec, c: Vec, d: Vec, color: number) =>
  m.quad(a, b, c, d, color, undefined, surface.crag);

// 同一片岩石的顶面沿一个劈裂方向倾斜。棱角处有破口，底边压进土中。
export function boulder(m: Mesh, x: number, y: number, z: number, w: number, h: number, d: number, seed: number, moss = false) {
  const rand = randomStream(seed * 7817), count = w > 10 ? 9 : w > 3 ? 7 : 5;
  const phase = rand() * 6.28, slant = rand() * 0.3 - 0.15, shift = rand() * 0.38 - 0.19;
  const stone = mix(0x46405b, 0x898296, rand() * 0.7);
  const top = moss ? mix(0x526454, 0xabaf59, rand() * 0.74) : mix(stone, 0xd2b4a6, 0.27);
  const foot: Vec[] = [], edge: Vec[] = [], ridge: Vec[] = [], cap: Vec[] = [];
  const center: Vec = [x + shift * w, y + h * 0.91, z - d * 0.08];
  for (let j = 0; j < count; j++) {
    const t = phase + (j + rand() * 0.4) * Math.PI * 2 / count;
    const a = Math.sin(t), b = Math.cos(t), k = 0.79 + 0.29 * rand(), cut = 0.33 + rand() * 0.42;
    const slope = 0.07 * b + a * slant;
    foot.push([x + a * w * k, y - 0.55 * h, z + b * d * k]);
    edge.push([x + a * w * k, y + h * (0.14 + 0.21 * rand()), z + b * d * k]);
    ridge.push([x + w * (a * k * 0.85 + shift * 0.63), y + h * (0.58 + 0.19 * rand() + slope), z + d * (b * k * 0.86 - 0.04)]);
    cap.push([center[0] + w * a * k * cut, center[1] + h * slope * k * cut, center[2] + d * b * k * cut]);
  }
  for (let i = 0; i < count; i++) {
    const j = (i + 1) % count;
    if (w > 3) face(m, edge[i], edge[j], foot[j], foot[i], mix(stone, 0x28213a, 0.46));
    const base = w > 3 ? edge : foot;
    face(m, ridge[i], ridge[j], base[j], base[i], mix(stone, 0x31283e, rand() * 0.35));
    face(m, cap[i], cap[j], ridge[j], ridge[i], mix(stone, top, 0.35 + rand() * 0.29));
    face(m, center, center, cap[j], cap[i], top);
  }
}

export type Opening = 'mine' | 'silver' | 'nest' | 'pass';

// 横断面控制线为横距、前缘和峰高。井架后退让，东侧岩舌探出，中央留出独立的拱洞。
const spine = [
  [-66, -16, 9], [-60, -9, 22], [-51, -4, 32], [-44, -7, 39], [-35, -4, 57],
  [-27, -6, 51], [-21, -1, 55], [-14, -2, 66], [-6, -3, 70], [3, -2, 64],
  [14, -2, 57], [21, 1, 62], [31, 6, 60], [40, 2, 39], [48, 3, 44], [56, -6, 24], [63, -15, 11],
];

// 矿脉依照东侧岩舌的断面展开。细线在同一张图上连通，翻过岩台时不跳到另一处。
function vein(box: PaintBox, silver: boolean) {
  return box.get('露脉.' + silver, () => {
    const p = new Ink(81, 90), rand = randomStream(silver ? 578 : 941);
    const stone = silver ? 0x716e87 : 0x676079;
    const dark = silver ? 0x35435e : 0x25374a;
    const crystal = silver ? 0x839cc4 : 0x36878b;
    const bright = silver ? 0xe2edfa : 0x86cca9;
    p.rect(0, 0, p.width, p.height, stone);
    const fissure = (route: number[][], width: number) => {
      for (let i = 1; i < route.length; i++) {
        const [x, y] = route[i - 1], [u, v] = route[i];
        const count = Math.ceil(Math.hypot(u - x, v - y));
        p.line(x, y, u, v, dark);
        for (let j = 0; j < count; j++) {
          const a = x + (u - x) * j / count + rand() * 1.4 - 0.7, b = y + (v - y) * j / count;
          const r = Math.round(width * (0.43 + rand() * 0.86));
          p.rect(a - r, b, 2 * r + 1, 2, dark);
          if (rand() > 0.29) p.rect(a - r, b - 1, r + 1, 2, mix(crystal, bright, rand() * 0.63));
          if (r > 1 && rand() > 0.56) p.rect(a + r + 1, b + rand() * 4, r, 1, bright);
        }
      }
    };
    fissure([[63, 5], [57, 21], [42, 30], [43, 40], [24, 55], [28, 66], [13, 85]], 2.4);
    fissure([[43, 40], [58, 54], [55, 64], [69, 79]], 1.3);
    fissure([[27, 54], [11, 44], [9, 30]], 0.92);
    return p;
  });
}

function tendril(m: Mesh, origin: Vec, length: number, rand: () => number, autumn: boolean) {
  const color = autumn ? [0x7d3741, 0xb04831, 0xf38734, 0xfbb643] : [0x314339, 0x517245, 0x849b3b, 0xcabd52];
  let at = origin;
  for (let j = 0; j < length; j++) {
    const s = j % 2 ? -1 : 1;
    const end = add(at, [rand() * 1.6 - 0.8, -1.25, j < 3 ? 0.42 : 0.08]);
    m.quad(at, add(at, [0.25, 0, 0]), add(end, [0.23, 0, 0]), end, color[0]);
    const tip = add(end, [s * (0.73 + rand() * 0.67), -0.58, 0.22]);
    const joint = add(at, [s * 1.3, -0.34, 0.36]);
    m.quad(at, joint, tip, end, color[1 + Math.floor(rand() * 2)], [0, 0.48, 0.88]);
    if (j < 4) m.quad(at, joint, add(joint, [0, -0.38, 0]), at, color[3]);
    at = end;
  }
}

// 上层崖壁向山脊收回，底部只在洞口两翼落地。中间留空，能从门外望进后面的巷道。
export function outcrop(world: Landscape, x: number, h: number, z: number, kind: Opening) {
  const silver = kind === 'silver', nest = kind === 'nest', pass = kind === 'pass';
  const v = z / SOUTH_UNIT, m = world.block(x, v), detail = world.block(x, v, 'detail');
  const rand = randomStream(71831 + x * 435);
  const shade = nest ? 0x535460 : silver ? 0x777991 : 0x706a82;
  const top = nest ? 0x798342 : silver ? 0xa2a5b8 : 0x938582;
  // 洞门宽度不变，只把两翼和后坡收在各自的不可通行地块内。
  const left = silver ? 45 : nest ? 38 : pass ? 32 : 66;
  const right = silver ? 39 : nest ? 38 : pass ? 32 : 63;
  const rear = silver ? 38 : nest ? 21 : pass ? 24 : 56;
  const depthScale = rear / 56;
  const widthScale = (dx: number) => dx < 0 ? (left - 14) / 52 : (right - 14) / 49;
  const localX = (dx: number) => Math.abs(dx) < 14 ? dx : Math.sign(dx) * (14 + (Math.abs(dx) - 14) * widthScale(dx));
  const sections = spine.map(([dx, edge, peak]) => {
    const u = x + localX(dx);
    const lip = Math.max(-16, edge - (silver && dx > 14 ? (dx - 14) * 0.36 : 0));
    const front = z + lip * depthScale;
    const ceiling = Math.min(26, peak * 0.77), extra = rand() * 4 - 2;
    const high = Math.max(ceiling + 4, peak * (nest ? 0.69 : pass ? 0.86 : silver ? 0.92 : 1) + extra);
    const cap = high - ceiling;
    const heel = Math.min(h - 6, world.heights.ground(u, front / SOUTH_UNIT) - 7);
    const back = z - rear;
    const buried = world.heights.ground(u, back / SOUTH_UNIT) - 8;
    const shelf = front - (13.7 + rand() * 2.7) * depthScale;
    const p: Vec[] = [
      [u, heel, front], [u, h + ceiling * 0.48, front - 0.8 * depthScale],
      [u, h + ceiling * 0.81, front - 5 * depthScale], [u, h + ceiling, front - 5.6 * depthScale],
      [u + extra * 0.52, h + ceiling + cap * 0.23, front - 10 * depthScale],
      [u + extra, h + ceiling + cap * 0.29, shelf],
      [u + extra, h + ceiling + cap * 0.64, shelf - (2.8 + rand()) * depthScale],
      [u + extra * 0.5, h + high - 3, z - (30 - 0.54 * lip) * depthScale],
      [u, h + high, z - (40 + rand() * 3) * depthScale],
      [u, h + high * 0.54, z - 49 * depthScale],
      [u, Math.min(buried, h - 9), back],
    ];
    return { p, dx };
  });
  const seam = silver || kind === 'mine' ? vein(world.paints, silver) : undefined;
  for (let j = 1; j < sections.length; j++) {
    const { p: a, dx } = sections[j - 1], { p: b } = sections[j];
    for (let k = dx >= -14 && dx < 14 ? 3 : 0; k < a.length - 1; k++) {
      const ledge = k === 4 || k === 7;
      const tone = ledge ? top : mix(shade, 0x322f4b, (k === 0 ? 0.44 : 0.08) + rand() * 0.24);
      if (seam && dx >= 21 && dx < 48 && k >= 2 && k < 7) {
        const patch = slice(seam, (dx - 21) / 27, (6 - k) / 5, (sections[j].dx - 21) / 27, (7 - k) / 5);
        m.quad(a[k + 1], b[k + 1], b[k], a[k], patch, undefined, surface.crag);
      } else {
        face(m, a[k + 1], b[k + 1], b[k], a[k], tone);
      }
      if (!silver && ledge && Math.abs(dx) > 15 && rand() > 0.37) {
        const start = add(a[k], [0.23, 0.32, 0.8]);
        for (let t = 0; t < 3; t++) tendril(detail, add(start, [t * 1.24, 0, 0.7]), 3 + rand() * 6, rand, !nest && dx < 0);
      }
    }
  }
  for (const end of [0, sections.length - 1]) {
    const { p } = sections[end];
    for (let j = 1; j < p.length - 1; j++) {
      if (end) face(m, p[j], p[j + 1], p[0], p[0], shade);
      else face(m, p[j + 1], p[j], p[0], p[0], shade);
    }
  }

  // 侧面石脊彼此咬合，露出不等高的层台。草木只生在岩舌和碎石滩上。
  for (const [dx, dz, y, r, rise, depth] of [
    [-49, -26, 7, 17, 26, 15], [-33, -34, 32, 17, 24, 13], [-10, -32, 40, 19, 22, 15],
    [9, -28, 36, 15, 17, 12], [33, -24, 18, 17, 31, 18], [49, -16, 0, 13, 28, 17],
    [-55, -9, -1, 12, 17, 11], [30, -6, 0, 13, 19, 16], [45, -2, 0, 12, 14, 12],
  ]) {
    const u = x + localX(dx);
    const w = z + (dz - (silver && dx > 14 ? 5 : 0)) * depthScale;
    const yy = y * (nest ? 0.66 : pass ? 0.79 : 1);
    const width = r * (Math.abs(dx) <= 14 ? 0.93 : widthScale(dx));
    boulder(m, u, h + yy, w, width, rise * (nest ? 0.76 : 1), depth * depthScale, x + dx, !silver && (nest || dx % 2 !== 0));
  }
  world.root(x, v - 7, (right + left) * 0.56, rear * 0.52, 0.74);
  world.root(x, v - 1, 32, 12, 0.83);
}
