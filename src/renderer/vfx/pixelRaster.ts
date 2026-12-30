import { createFx, smooth, type PixelFxFrame, type PixelFxInstance } from 'pixelfx';
import {
  MODULE_POST_PROCESS_RULES, PIXELFX_MODULES, SILENT_PIXELFX_ACTOR,
  type FxPostProcessRule, type PixelFxEffectId,
} from './pixelLibrary';
import { mixRgb, PixelPlane } from './pixelPlane';

/** 仅传入可序列化的绘制参数。时间来自舞台，粒子模拟保留在绘制端。 */
export interface FxCue {
  effect: PixelFxEffectId;
  seed: number;
  x: number;
  y: number;
  palette: readonly string[];
  angle?: number;
  flip?: boolean;
  light: number;
  speedScale: number;
  maxDuration: number;
  start: number;
  expires: number;
}

export interface FxRequest {
  generation: number;
  time: number;
  cues: readonly FxCue[];
  width: number;
  height: number;
  pixels: ArrayBuffer;
}

// 同一批粒子的坐标、调色板和速度不变时，后续帧只同步进度并归还缓冲区。
export type FxJob = Omit<FxRequest, 'cues'> & { cues?: readonly FxCue[] };

export interface FxImage {
  generation: number;
  x: number;
  y: number;
  width: number;
  height: number;
  stride: number;
  pixels: ArrayBuffer;
}

export function blendSanitizedScratchIntoFrame(
  scratch: PixelFxFrame,
  dest: PixelFxFrame,
  originY: number,
  rule: FxPostProcessRule,
  from?: PixelPlane,
  into?: PixelPlane,
): void {
  const w = scratch.w;
  const h = scratch.h;
  const sc = scratch.color;
  const sl = scratch.light;
  const dc = dest.color;
  const dl = dest.light;

  const topScreenY = originY + rule.topOffset;
  const featherEnd = topScreenY + rule.featherPx;
  const stripDark = Boolean(rule.stripDarkVeil);

  for (let y = 0; y < h; y++) {
    const start = from ? from.left[y] : 0;
    const end = from ? from.end[y] : w;
    if (end <= start) continue;
    into?.include(y, start, end);
    const sy = y + scratch.oy;
    // 柔化高空光柱的顶缘。
    let feather = 1;
    if (sy < featherEnd) {
      feather = smooth(topScreenY - 2, featherEnd, sy);
    }
    const rowOff = y * w;

    for (let x = start; x < end; x++) {
      const idx = rowOff + x;
      let c = sc[idx];
      const l = sl[idx];
      if (!c && !l) continue;

      if (c) {
        let ca = c >>> 24;
        const r = c & 255;
        const g = (c >>> 8) & 255;
        const b = (c >>> 16) & 255;

        // 剥离闪电等模块自带的低亮度半透明背景黑幕，避免把暗夜棋盘糊出一块脏黑圆斑
        if (stripDark && ca < 215 && r < 24 && g < 22 && b < 34) {
          c = 0;
        } else if (feather < 0.999) {
          ca = Math.round(ca * feather);
          if (ca <= 2) {
            c = 0;
          } else {
            c = (ca << 24) | (b << 16) | (g << 8) | r;
          }
        }

        if (c) {
          const srcA = (c >>> 24) / 255;
          const prev = dc[idx];
          if (!prev || srcA >= 0.996) {
            dc[idx] = c;
          } else {
            const dstA = (prev >>> 24) / 255;
            const outA = srcA + dstA * (1 - srcA);
            if (outA > 0.004) {
              dc[idx] = ((outA * 255) << 24) | mixRgb(c, prev, srcA / outA);
            }
          }
        }
      }

      if (l) {
        const lr = Math.round((l & 255) * feather);
        const lg = Math.round(((l >>> 8) & 255) * feather);
        const lb = Math.round(((l >>> 16) & 255) * feather);
        if (lr > 0 || lg > 0 || lb > 0) {
          const prevL = dl[idx];
          const nr = Math.min(255, (prevL & 255) + lr);
          const ng = Math.min(255, ((prevL >>> 8) & 255) + lg);
          const nb = Math.min(255, ((prevL >>> 16) & 255) + lb);
          dl[idx] = (255 << 24) | (nb << 16) | (ng << 8) | nr;
        }
      }
    }
  }
}

// 一次合成颜色、发光和透明度，直接写入 Pixi 所需的预乘 RGBA。留白和旧帧尾部不参与计算。
function pack(plane: PixelPlane, { pixels, generation }: FxRequest): FxImage {
  const { color, light, w, h } = plane.frame;
  let x = w, y = h, right = 0, bottom = 0;
  for (let row = 0; row < h; row++) {
    if (!plane.end[row]) continue;
    x = Math.min(x, plane.left[row]);
    right = Math.max(right, plane.end[row]);
    y = Math.min(y, row);
    bottom = row + 1;
  }
  const width = Math.max(0, right - x), height = Math.max(0, bottom - y);
  const stride = Math.min(w, width <= 128 ? 128 : width <= 256 ? 256 : width <= 448 ? 448 : width <= 704 ? 704 : w);
  const out = new Uint8ClampedArray(pixels);
  const words = new Uint32Array(pixels);
  words.fill(0, 0, stride * height);
  for (let row = y; row < bottom; row++) {
    const left = plane.left[row], end = plane.end[row];
    let dst = (row - y) * stride + left - x;
    for (let i = row * w + left, stop = row * w + end; i < stop; i++, dst++) {
      const c = color[i], l = light[i] & 0xffffff;
      if (!l && !c) continue;
      if (!l && (c >>> 24) === 255) {
        words[dst] = c;
        continue;
      }
      const a = c >>> 24, opacity = a / 255;
      const r = (l & 255) * 1.25, g = ((l >>> 8) & 255) * 1.25, b = (l >>> 16) * 1.25;
      const alpha = Math.min(255, Math.max(a, r, g, b));
      const j = dst * 4;
      out[j] = Math.min(alpha, (c & 255) * opacity + r);
      out[j + 1] = Math.min(alpha, ((c >>> 8) & 255) * opacity + g);
      out[j + 2] = Math.min(alpha, ((c >>> 16) & 255) * opacity + b);
      out[j + 3] = alpha;
    }
  }
  return { generation, x, y, width, height, stride, pixels };
}

type Slot = { instance?: PixelFxInstance; rule?: FxPostProcessRule; seen: number };

function createSlot(cue: FxCue): Slot {
  const mod = PIXELFX_MODULES[cue.effect];
  const instance = createFx(mod, {
    x: cue.x, y: cue.y, seed: cue.seed, palette: [...cue.palette], light: cue.light,
    flip: cue.flip ?? false, angle: cue.angle ?? 0, actor: SILENT_PIXELFX_ACTOR,
  });
  return { instance, rule: MODULE_POST_PROCESS_RULES.get(mod), seen: 0 };
}

export class PixelRaster {
  private readonly plane: PixelPlane;
  private scratch?: PixelPlane;
  private readonly slots = new Map<number, Slot>();
  private serial = 0;

  constructor(width: number, height: number) {
    this.plane = new PixelPlane(width, height);
  }

  draw(request: FxRequest): FxImage {
    const { time, cues, width, height } = request;
    this.serial++;
    this.plane.clear();
    for (let i = cues.length - 1; i >= 0; i--) {
      const cue = cues[i];
      let slot = this.slots.get(cue.seed);
      try {
        if (!slot) {
          slot = createSlot(cue);
          this.slots.set(cue.seed, slot);
        }
        slot.seen = this.serial;
        const { instance, rule } = slot;
        if (!instance) continue;
        // 合并积压请求时，按绝对进度推进。穿过停播点时分两段，避免余光随负载被延长。
        const target = (time - cue.start) * cue.speedScale;
        const stop = cue.maxDuration * cue.speedScale;
        if (target >= stop) {
          if (instance.t < stop) instance.update(stop - instance.t);
          instance.stop();
        }
        if (target > instance.t) instance.update(target - instance.t);
        if (instance.done()) continue;
        if (rule) {
          const scratch = this.scratch ??= new PixelPlane(width, height);
          scratch.clear();
          instance.draw(scratch.frame);
          blendSanitizedScratchIntoFrame(scratch.frame, this.plane.frame, cue.y, rule, scratch, this.plane);
        } else {
          instance.draw(this.plane.frame);
        }
      } catch (error) {
        // 只停掉这一个异常实例，避免下一帧重建后又从头模拟。
        this.slots.set(cue.seed, { seen: this.serial });
        console.warn('已跳过异常的像素特效', cue.effect, error);
      }
    }
    for (const [seed, slot] of this.slots) {
      if (slot.seen !== this.serial) this.slots.delete(seed);
    }
    return pack(this.plane, request);
  }

  clear() {
    this.slots.clear();
  }
}
