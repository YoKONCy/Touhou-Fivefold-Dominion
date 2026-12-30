import { clamp } from '../../../core/terrainNoise';
import { smooth } from '../../../strategy/regions';
import { bind, texture } from './device';
import type { GroundMark } from './soil';
import { COLS, LEFT, ROWS, STEP, TOP, type Survey } from './terrain';

// 将地表对间接光的影响保存在地形采样格上。红为近地遮蔽，绿为暖反射，蓝为水色，透明通道记录高度。
// 檐廊、树根和谷底会吃掉一部分天空光。与实时影子分开，太阳移动时暗部仍然贴地。
export class Irradiance {
  private readonly id: WebGLTexture;

  constructor(private readonly gl: WebGL2RenderingContext, soil: Survey, marks: GroundMark[]) {
    const { heights, fields, banks, roads } = soil;
    const pixels = new Uint8Array(COLS * ROWS * 4);
    for (let j = 0, i = 0; j < ROWS; j++) {
      for (let x = 0; x < COLS; x++, i++) {
        const h = heights[i];
        let hollow = 0;
        if (x >= 6 && j >= 6 && x < COLS - 6 && j < ROWS - 6) {
          // 对向的高度差同时参与，连续的斜坡保持平滑，只有凹角和邻近高墙压暗。
          for (let d = 2; d <= 6; d += 4) {
            const dx = heights[i - d] + heights[i + d] - 2 * h;
            const dz = heights[i - d * COLS] + heights[i + d * COLS] - 2 * h;
            hollow += clamp(dx / (d * STEP)) + 0.8 * clamp(dz / (d * STEP * 1.48));
          }
        }
        pixels[i * 4] = Math.min(196, hollow * 61);
        pixels[i * 4 + 1] = fields[i] ? 143 : 55 * smooth(18, 2, roads[i]);
        pixels[i * 4 + 2] = 255 * smooth(34, -4, banks[i]);
        pixels[i * 4 + 3] = Math.round(255 * clamp((h + 32) / 512));
      }
    }
    for (const mark of marks) {
      const { x, v, rx, rv, square, strength, litter } = mark;
      const east = rx * (litter ? 1.36 : 1) + (square ? 10 : 5);
      const south = rv * (litter ? 1.36 : 1) + (square ? 7 : 3);
      const right = Math.min(COLS - 1, (x + east - LEFT) / STEP);
      const bottom = Math.min(ROWS - 1, (v + south - TOP) / STEP);
      const left = Math.max(0, Math.ceil((x - east - LEFT) / STEP));
      const top = Math.max(0, Math.ceil((v - south - TOP) / STEP));
      const warmth = litter ? clamp(((litter >> 16) - (litter & 255)) / 176) : 0;
      for (let j = top; j <= bottom; j++) {
        const dz = (TOP + j * STEP - v) / south;
        for (let k = left; k <= right; k++) {
          const dx = (LEFT + k * STEP - x) / east;
          const d = square ? Math.max(dx * dx, dz * dz) : dx * dx + dz * dz;
          if (d >= 1) continue;
          const i = (k + j * COLS) * 4;
          const weight = (1 - d) * (square ? 1 : 1 - d);
          pixels[i] += (255 - pixels[i]) * weight * strength;
          if (litter) pixels[i + 1] += (255 - pixels[i + 1]) * warmth * (1 - d) * 0.88;
        }
      }
    }
    this.id = texture(gl, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, COLS, ROWS, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
  }

  use() { bind(this.gl, 9, this.id); }
  dispose() { this.gl.deleteTexture(this.id); }
}
