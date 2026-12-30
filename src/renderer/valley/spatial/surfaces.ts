import type { Orders } from './company';
import { terrainThread } from '../atlas';
import { bind, texture, type Geometry } from './device';
import { bakeSoil, soilBytes, soilStrip, type GroundMark, type SoilJob } from './soil';
import { LEFT, LENGTH, SOUTH_UNIT, SPAN, STEP, TOP, type Survey } from './terrain';

export class SoilTexture {
  readonly id: WebGLTexture;
  private worker?: Worker;
  private job?: number;
  private stopped = false;
  private pixels?: Uint8Array;
  private stride = STEP;

  constructor(private gl: WebGL2RenderingContext, soil: Survey, marks: GroundMark[]) {
    this.id = texture(gl, false);
    this.upload(bakeSoil({ soil, stride: STEP, marks }), STEP);
    const stride = gl.getParameter(gl.MAX_TEXTURE_SIZE) >= SPAN ? 1 : 2;
    const task: SoilJob = { soil, stride, marks };
    // 只传地表采样数组，不移交主线程仍用于行军的高程缓冲。
    try {
      this.worker = typeof Worker !== 'undefined' ? terrainThread() : undefined;
      if (this.worker) {
        this.worker.onmessage = e => {
          this.worker?.terminate();
          this.worker = undefined;
          if (this.stopped) return;
          this.pixels = e.data;
          this.stride = stride;
        };
        this.worker.onerror = e => {
          e.preventDefault();
          this.worker?.terminate();
          this.worker = undefined;
          this.local(task);
        };
        this.worker.postMessage(task);
        return;
      }
    } catch {
      this.worker?.terminate();
      this.worker = undefined;
    }
    this.local(task);
  }

  private local(task: SoilJob) {
    const image = soilBytes(task.stride);
    let row = 0;
    const next = () => {
      if (this.stopped) return;
      const height = LENGTH / task.stride;
      const count = Math.min(height - row, 24);
      soilStrip(task, row, count, image);
      row += count;
      if (row < height) this.job = window.setTimeout(next, 0);
      else {
        this.pixels = image;
        this.stride = task.stride;
      }
    };
    this.job = window.setTimeout(next, 0);
  }

  private upload(pixels: Uint8Array, stride: number) {
    const gl = this.gl;
    bind(gl, 0, this.id);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, SPAN / stride, LENGTH / stride, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, stride === 1 ? gl.NEAREST : gl.LINEAR);
  }

  use() {
    if (this.pixels) {
      this.upload(this.pixels, this.stride);
      this.pixels = undefined;
    }
    bind(this.gl, 0, this.id);
  }

  dispose() {
    this.stopped = true;
    this.worker?.terminate();
    if (this.job !== undefined) clearTimeout(this.job);
    this.gl.deleteTexture(this.id);
    this.pixels = undefined;
  }
}

const span = 80;
const columns = Math.ceil(SPAN / span), rows = Math.ceil(LENGTH / span);

// 逐格保存可走格线、已知、可见和上一步的情报等级。转动镜头和观赏切换光照都不用更新纹理。
export class BoardMask {
  private readonly id: WebGLTexture;
  private cells = new Uint8Array(0);
  private readonly area = new Uint8Array(columns * rows);
  private width = 0;
  private height = 0;
  private sight?: Orders['view']['sight'];
  private version = -1;
  private changed = -1;
  q = 0;
  r = 0;
  enabled = false;
  reveal = 1;

  constructor(private gl: WebGL2RenderingContext) {
    this.id = texture(gl, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  }

  private reset(orders: Orders) {
    let q0 = Infinity, r0 = Infinity, q1 = -Infinity, r1 = -Infinity;
    for (const { q, r } of orders.world.tiles.values()) {
      q0 = Math.min(q0, q); q1 = Math.max(q1, q);
      r0 = Math.min(r0, r); r1 = Math.max(r1, r);
    }
    this.q = q0;
    this.r = r0;
    this.width = q1 - q0 + 1;
    this.height = r1 - r0 + 1;
    this.cells = new Uint8Array(this.width * this.height * 4);
    this.sight = orders.view.sight;
  }

  // 只做保守剔除，保留与已知区域相交的整批三角形。六边形边界仍由着色器裁切。
  covers(batch: Geometry) {
    if (!this.enabled) return true;
    const [x, , z] = batch.center, [rx, , rz] = batch.extent;
    const west = Math.max(0, Math.floor((x - rx - LEFT) / span));
    const east = Math.min(columns - 1, Math.floor((x + rx - LEFT) / span));
    const top = Math.max(0, Math.floor(((z - rz) / SOUTH_UNIT - TOP) / span));
    const bottom = Math.min(rows - 1, Math.floor(((z + rz) / SOUTH_UNIT - TOP) / span));
    for (let j = top; j <= bottom; j++) {
      for (let i = west; i <= east; i++) if (this.area[i + j * columns]) return true;
    }
    return false;
  }

  use(time: number, orders?: Orders) {
    const gl = this.gl;
    bind(gl, 7, this.id);
    const switched = this.enabled !== !!orders;
    this.enabled = !!orders;
    if (!orders) return switched;
    const { sight } = orders.view;
    const start = this.sight !== sight;
    if (start) this.reset(orders);
    const changed = start || this.version !== sight.revision;
    if (changed) {
      this.version = sight.revision;
      this.changed = start ? time - 1 : time;
      if (start) this.area.fill(0);
      for (const { q, r, key, terrain, x, v } of sight.tiles.values()) {
        const i = ((r - this.r) * this.width + q - this.q) * 4;
        if (!this.cells[i + 1]) {
          // 包围格子并预留树枝摆幅。已探索区域只增不减。
          const east = Math.floor((x - LEFT + 32) / span), bottom = Math.floor((v - TOP + 20) / span);
          for (let b = Math.floor((v - TOP - 20) / span); b <= bottom; b++) {
            for (let a = Math.floor((x - LEFT - 32) / span); a <= east; a++) this.area[b * columns + a] = 1;
          }
        }
        this.cells[i + 3] = this.cells[i + 1] ? this.cells[i + 2] ? 255 : 128 : 0;
        this.cells[i] = terrain === 'cliff' || terrain === 'building' ? 0 : 255;
        this.cells[i + 1] = 255;
        this.cells[i + 2] = sight.canSee(key) ? 255 : 0;
      }
      if (start) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, this.width, this.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, this.cells);
      else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.width, this.height, gl.RGBA, gl.UNSIGNED_BYTE, this.cells);
    }
    this.reveal = Math.min(1, (time - this.changed) / 0.3);
    return switched || changed;
  }

  dispose() { this.gl.deleteTexture(this.id); }
}
