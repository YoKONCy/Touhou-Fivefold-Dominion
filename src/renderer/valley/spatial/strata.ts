import { Ink, randomStream } from '../../spring/pixels';
import { clamp } from '../../../core/terrainNoise';
import { PAGE, type PaintBox, type Patch } from './mesh';

const side = 256, bleed = 8;

// 石纹要跨岩面重复。每级色块都在环面上插值，留出最远一级缩小采样的边带。
function field(n: number, m: number, rand: () => number) {
  const lattice = Float32Array.from({ length: n * m }, rand);
  const at = (i: number, j: number) => lattice[((j % m + m) % m) * n + (i % n + n) % n];
  return (u: number, v: number) => {
    const x = u * n / side, y = v * m / side, i = Math.floor(x), j = Math.floor(y);
    const a = x - i, b = y - j;
    return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
  };
}

// 红色记录断面明暗，绿色记录岩缝里的苔斑，蓝色记录碎屑与积雪的落点。所有山体只画一次。
export function strata(box: PaintBox): Patch {
  const tile = box.get('片岩断面', () => {
    const map = new Ink(side + bleed * 2, side + bleed * 2), rand = randomStream(7783);
    const fold = field(6, 5, rand), vein = field(18, 27, rand), grain = field(67, 103, rand);
    const mineral = field(51, 31, rand), lichen = field(12, 10, rand);
    const cols = 9, rows = 16;
    const chips = Array.from({ length: cols * rows }, () => [0.14 + rand() * 0.72, 0.1 + rand() * 0.8, rand()]);
    for (let y = 0; y < side; y++) {
      for (let x = 0; x < side; x++) {
        const ledge = fold(x, y), nick = grain(x, y);
        const u = x + 13 * fold(x + 58, y + 97) + 4.4 * vein(x, y) + mineral(x, y) * 2.5;
        const v = y + 17 * ledge + 3.5 * vein(x, y) + 1.5 * nick;
        const a = u * cols / side, b = v * rows / side;
        let best = Infinity, next = Infinity, face = 0, depth = 0;
        for (let j = Math.floor(b) - 1; j <= Math.floor(b) + 1; j++) {
          for (let i = Math.floor(a) - 1; i <= Math.floor(a) + 1; i++) {
            const [cx, cy, shade] = chips[((j + rows) % rows) * cols + (i + cols) % cols];
            const dx = a - i - cx, dy = b - j - cy;
            const d = dx * dx + dy * dy;
            if (d < best) {
              next = best; best = d; face = shade; depth = dy + dx * 0.21;
            } else if (d < next) next = d;
          }
        }
        const seam = next - best, streak = vein(u, y * 2);
        const split = seam < 0.065 && streak < 0.67;
        const lip = seam < 0.17 && depth < -0.08;
        const flake = nick > 0.78 && mineral(x, y) > 0.56;
        const tone = 0.22 + 0.22 * ledge + 0.18 * face + 0.13 * streak + 0.08 * nick - depth * 0.08
          + (split ? -0.21 : lip ? 0.17 : 0) + (flake ? 0.14 : 0);
        const damp = lichen(x, y) * 0.56 + mineral(x, y) * 0.24 + nick * 0.2 + (lip ? 0.08 : 0);
        const red = Math.round(clamp(tone) * 21) * 12;
        const green = Math.round(clamp((damp - 0.43) * 2.5) * 15) * 17;
        const blue = Math.round((0.57 * mineral(x, y) + nick * 0.43) * 15) * 17;
        map.dot(x + bleed, y + bleed, red << 16 | green << 8 | blue);
      }
    }
    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        if (x >= bleed && y >= bleed && x < side + bleed && y < side + bleed) continue;
        const u = (x - bleed + side) % side + bleed, v = (y - bleed + side) % side + bleed;
        map.data[y * map.width + x] = map.data[v * map.width + u];
      }
    }
    return map;
  });
  const start = (bleed - 0.25) / PAGE;
  return [tile[0] % 1 + start, tile[1] + start, Math.floor(tile[0]), side / PAGE];
}
