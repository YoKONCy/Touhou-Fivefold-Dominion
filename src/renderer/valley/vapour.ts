import { clamp, randomStream } from '../../core/terrainNoise';

// 风从西南往东北。叶片脱枝、炊烟和高空云影共用方向，分别按高度调整风速。
export const flow = { east: 8.2, south: -3.03 };
export function gustAt(x: number, z: number, t: number) {
  return 0.91 + 0.34 * Math.sin(0.016 * x - 0.006 * z - t * 0.69)
    + 0.17 * Math.sin(0.025 * x + 0.018 * z - t * 1.17);
}

// 周期噪声可以铺满河谷。四个通道分别存云体密度、两个方向的坡度和大尺度卷流。
export const cloudSize = 256;
let cached: Uint8Array | undefined;

export function cloudField() {
  if (cached) return cached;
  const size = cloudSize, count = size * size;
  const random = randomStream(0x74ca1);
  const density = new Float32Array(count), curl = new Float32Array(count);
  const add = (data: Float32Array, frequency: number, weight: number) => {
    const lattice = Float32Array.from({ length: frequency * frequency }, random);
    for (let y = 0, i = 0; y < size; y++) {
      const v = y * frequency / size;
      const row = Math.floor(v), a = row * frequency, b = ((row + 1) % frequency) * frequency;
      const ty = v - row, dy = ty * ty * (3 - 2 * ty);
      for (let x = 0; x < size; x++, i++) {
        const u = x * frequency / size, left = Math.floor(u), right = (left + 1) % frequency;
        const tx = u - left, dx = tx * tx * (3 - 2 * tx);
        const lo = lattice[a + left] * (1 - dx) + lattice[a + right] * dx;
        const hi = lattice[b + left] * (1 - dx) + lattice[b + right] * dx;
        data[i] += weight * (lo + (hi - lo) * dy);
      }
    }
  };
  add(density, 5, 0.44);
  add(density, 10, 0.25);
  add(density, 20, 0.15);
  add(density, 40, 0.09);
  add(density, 80, 0.05);
  add(density, 128, 0.02);
  add(curl, 4, 0.72);
  add(curl, 9, 0.28);
  const field = new Uint8Array(count * 4);
  for (let y = 0, i = 0; y < size; y++) {
    for (let x = 0; x < size; x++, i++) {
      const dx = density[y * size + (x + 2) % size] - density[y * size + (x + size - 2) % size];
      const dy = density[(i + size * 2) % count] - density[(i + count - size * 2) % count];
      field[4 * i] = 255 * density[i];
      field[4 * i + 1] = 255 * clamp(0.5 + 3.1 * dx);
      field[4 * i + 2] = 255 * clamp(0.5 + 3.1 * dy);
      field[4 * i + 3] = 255 * curl[i];
    }
  }
  return cached = field;
}
