import type { PixelPainter, ReleasePoint, RigPose, RigView, SpriteRigSpec } from '../voxel/types';
import type { AuraFrame, Emitter } from '../aura/brush';
import { basePoses, Motion } from './motion';
import { Parts, type Part } from './volume';

// 点绘统一用 96×96 方格，脚底落在第 88 行。每格只取一个色板色，不进行插值。
export const side = 96;
export const ground = 88;
export type Ramp = readonly string[];
export function palette(s: string) {
  return s.split(' ').map((v) => '#' + v);
}
export const silk = palette('484271 7775aa a6a9dc d6d9fa fffbff');
export const red = palette('681e46 a62249 d82a49 f94b54 ff9480 ffd5a2');
export const gold = palette('793653 ba5c40 e7943d ffca58 fff299 fffae0');
export const skin = palette('863e56 d26b6b f6a07c ffd1a4 ffe7ce fff2e1');
export const navy = palette('27204f 383278 484ba0 6972c9 98aeff');
export const blue = palette('231e56 2d3186 354fc4 4975ec 72adff b6eaff');
export const ice = palette('274884 337dce 3bc2ee 8df8ff e5ffff');
export const jade = palette('163c58 195d6a 178783 27b69c 68eac2 c7fff0');
export const rose = palette('541e4a 96255a e23a73 ff7197 ffb4b3');
export const plum = palette('3d2259 64316e 9c4180 d4658f ff99ae');
export const violet = palette('402865 5a4296 9359cc ba84e7 dbaaff fbe5ff');
export const mist = palette('51407c 7a61ad a188d4 c8acf3 e7d9ff fff6ff');
export const bronze = palette('552042 803344 b3533e d77747 faad64 ffd697');
export const ink = '#301b42';
export const frost = '#fffaff';

// 身体仍按 96 格原稿落笔。画布外沿留给刀锋、翅尖、枪口火光，脚底始终用原锚点。
function paper(marginX: number, marginY: number, bottom: number) {
  return { marginX, marginY, width: side + marginX * 2, height: side + marginY + bottom };
}
const papers = { standard: paper(16, 12, 4), reach: paper(36, 28, 12) };
type Sheet = typeof papers.standard;
type Grid = { sheet: Sheet; release?: ReleasePoint; aura?: AuraFrame; pixels: string[]; motion: Motion; parts?: Parts };

// 关节共享同一幅底稿。变换作用于落笔前的顶点，之后按整数格勾线、填色。
// 头脸、手指和细饰可跟随关节平移，保留逐像素画好的高光。
export class Loom {
  constructor(
    private readonly grid: Grid,
    private readonly dx = 0, private readonly dy = 0,
    private readonly cos = 1, private readonly sin = 0, private readonly piece = 1,
  ) { }
  get pixels() { return this.grid.pixels; }
  get motion() { return this.grid.motion; }

  // 每支画笔只在所属部件落笔。子关节继承部件，换手或换衣层时才分开。
  part(kind: Part, depth?: number, slopeX = 0, slopeY = 0, pivot?: [number, number]) {
    if (!this.grid.parts) return this;
    const id = this.grid.parts.add(kind, depth, this.cos * slopeX - this.sin * slopeY,
      this.sin * slopeX + this.cos * slopeY, pivot && this.pivot(...pivot));
    return new Loom(this.grid, this.dx, this.dy, this.cos, this.sin, id);
  }

  private pivot(x: number, y: number): [number, number] {
    const [u, v] = this.point(x, y);
    const { marginX, marginY } = this.grid.sheet;
    return [marginX + u + 0.5, marginY + v + 0.5];
  }

  // 枪缨、铃带、纸垂和手指固定在母件上的系点，母件翻转时随它一起改变纵深。
  attach(kind: Part, x: number, y: number, offset = 0, slopeX = 0, slopeY = 0) {
    if (!this.grid.parts) return this;
    const depth = this.grid.parts.at(this.piece, ...this.pivot(x, y));
    return this.part(kind, depth + offset, slopeX, slopeY, [x, y]);
  }

  offset(x: number, y: number) {
    return new Loom(this.grid, this.dx + this.cos * x - this.sin * y,
      this.dy + this.sin * x + this.cos * y, this.cos, this.sin, this.piece);
  }
  turn(x: number, y: number, degrees: number) {
    if (!degrees) return this;
    const t = degrees * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
    const a = this.cos * c - this.sin * s, b = this.sin * c + this.cos * s;
    return new Loom(this.grid, this.dx + (this.cos - a) * x - (this.sin - b) * y,
      this.dy + (this.sin - b) * x + (this.cos - a) * y, a, b, this.piece);
  }
  pin(x: number, y: number) {
    const [u, v] = this.point(x, y);
    return new Loom(this.grid, u - x, v - y, 1, 0, this.piece);
  }
  point(x: number, y: number): [number, number] {
    return [Math.round(this.dx + x * this.cos - y * this.sin), Math.round(this.dy + y * this.cos + x * this.sin)];
  }
  // 随关节记录发光点。光焰不落到实体色段上，不扩大命中轮廓，也不随本体闪白、投影。
  aura(x: number, y: number, emit: Emitter, variant = 0) {
    const [u, v] = this.point(x, y);
    const { sheet, parts } = this.grid;
    const frame = this.grid.aura ??= { pose: this.motion.pose, pins: [] };
    frame.pins.push({
      x: u + 0.5 - side / 2, y: v + 0.5 - ground,
      z: parts?.at(this.piece, sheet.marginX + u + 0.5, sheet.marginY + v + 0.5) ?? 0,
      angle: Math.atan2(this.sin, this.cos), emit, variant,
    });
  }
  // 在持弓手、炮口或法器自己的坐标系里标记出手点，跟随关节旋转和位移。
  release(x: number, y: number) {
    if (this.grid.parts || (!this.motion.striking && !this.motion.casting)) return;
    const [u, v] = this.point(x, y);
    this.grid.release = { x: u - side / 2, y: v - ground };
  }
  private project(v: number[]) {
    const { marginX, marginY } = this.grid.sheet;
    for (let i = 0; i < v.length; i += 2) {
      const x = v[i], y = v[i + 1];
      v[i] = marginX + Math.round(this.dx + x * this.cos - y * this.sin);
      v[i + 1] = marginY + Math.round(this.dy + y * this.cos + x * this.sin);
    }
    return v;
  }
  private pixel(c: string, x: number, y: number) {
    const { width, height } = this.grid.sheet;
    if (x < 0 || x >= width || y < 0 || y >= height) return;
    if (this.grid.parts) this.grid.parts.put(this.piece, c, x, y, 1);
    else this.pixels[y * width + x] = c;
  }
  private span(c: string, x: number, y: number, length: number) {
    const { width, height } = this.grid.sheet;
    // 小数半径先投到同一行，半格纵坐标直接乘行宽会使扁平稿错开半张画布。
    const row = Math.floor(y);
    const start = Math.max(0, Math.floor(x)), end = Math.min(width, Math.floor(x + length));
    if (row < 0 || row >= height || start >= end) return;
    if (this.grid.parts) this.grid.parts.put(this.piece, c, start, row, end - start);
    else this.pixels.fill(c, row * width + start, row * width + end);
  }
  dot(c: string, ...v: number[]) {
    this.project(v);
    for (let i = 0; i < v.length; i += 2) this.pixel(c, v[i], v[i + 1]);
  }
  bar(c: string, x: number, y: number, w: number, h = 1) {
    if (w <= 0 || h <= 0) return;
    if (this.sin !== 0 || this.cos !== 1) {
      const right = x + w - 1, bottom = y + h - 1;
      if (w === 1 || h === 1) this.line(c, x, y, right, bottom);
      else this.fill(c, x, y, right, y, right, bottom, x, bottom);
      return;
    }
    const [u, v] = this.point(x, y);
    const { marginX, marginY } = this.grid.sheet;
    for (let j = 0; j < h; j++) this.span(c, u + marginX, v + j + marginY, w);
  }
  line(c: string, ...v: number[]) {
    this.stroke(c, this.project(v));
  }
  private stroke(c: string, v: number[]) {
    for (let i = 2; i < v.length; i += 2) {
      const x = v[i - 2], y = v[i - 1], dx = v[i] - x, dy = v[i + 1] - y;
      const d = Math.max(Math.abs(dx), Math.abs(dy), 1);
      for (let j = 0; j <= d; j++) this.pixel(c, Math.round(x + dx * j / d), Math.round(y + dy * j / d));
    }
  }
  shape(edge: string, fill: string, ...v: number[]) {
    this.project(v);
    const { height } = this.grid.sheet;
    let lo = height, hi = 0;
    for (let i = 1; i < v.length; i += 2) {
      lo = Math.min(lo, v[i]);
      hi = Math.max(hi, v[i]);
    }
    // 多边形的绝大多数扫描线只有两个交点，边写边插入，整块衣料只分配一次数组。
    const cuts: number[] = [];
    for (let y = Math.max(0, lo); y <= Math.min(hi, height - 1); y++) {
      let count = 0;
      for (let i = 0, j = v.length - 2; i < v.length; j = i, i += 2) {
        const a = v[j + 1], b = v[i + 1];
        if ((a <= y) === (b <= y)) continue;
        const cut = v[j] + ((y - a) * (v[i] - v[j])) / (b - a);
        let k = count++;
        while (k > 0 && cuts[k - 1] > cut) {
          cuts[k] = cuts[k - 1];
          k--;
        }
        cuts[k] = cut;
      }
      for (let k = 0; k + 1 < count; k += 2) {
        const x = Math.ceil(cuts[k]);
        this.span(fill, x, y, Math.floor(cuts[k + 1]) - x + 1);
      }
    }
    v.push(v[0], v[1]);
    this.stroke(edge, v);
  }
  fill(c: string, ...v: number[]) { this.shape(c, c, ...v); }
  oval(c: string, x: number, y: number, a: number, b = a) {
    if (a !== b && Math.abs(this.sin) > 0.04) {
      const points = [];
      for (let i = 0; i < 32; i++) {
        const t = Math.PI * i / 16;
        points.push(x + Math.cos(t) * a, y + Math.sin(t) * b);
      }
      this.fill(c, ...points);
      return;
    }
    const [u, v] = this.point(x, y);
    const { marginX, marginY } = this.grid.sheet;
    for (let h = -Math.floor(b); h <= b; h++) {
      const r = Math.floor((a + 0.35) * Math.sqrt(1 - (h * h) / (b + 0.36) ** 2));
      this.span(c, u + marginX - r, v + marginY + h, r * 2 + 1);
    }
  }
  stamp(x: number, y: number, colors: Ramp, rows: string[], mirror = false) {
    const [u, v] = this.point(x + Math.floor(rows[0].length / 2), y + Math.floor(rows.length / 2));
    const { marginX, marginY } = this.grid.sheet;
    const ox = u + marginX - Math.floor(rows[0].length / 2), oy = v + marginY - Math.floor(rows.length / 2);
    for (const [j, row] of rows.entries()) {
      for (let k = 0; k < row.length; k++) {
        const digit = row[k];
        if (digit !== '.') this.pixel(colors[parseInt(digit, 16)], ox + (mirror ? row.length - 1 - k : k), oy + j);
      }
    }
  }
}

export type Art = (p: Loom) => void;

// 发光仅标在刀光、灵火、炮口等亮点，本体和彩边不参与叠加。
export function light(color: string) { return '+' + color; }

function paintPose(paint: Art, pose: RigPose, view: RigView, sheet: Sheet) {
  const { width, height } = sheet;
  const grid: Grid = { sheet, pixels: new Array(width * height).fill(''), motion: new Motion(pose, view) };
  const p = new Loom(grid);
  paint(p);
  const ids = new Map<string, number>();
  const colors: { hex: string; lit: boolean }[] = [];
  const runs: number[] = [];
  for (let v = 0; v < height; v++) {
    for (let u = 0; u < width;) {
      const start = u;
      const color = p.pixels[v * width + u++];
      while (u < width && p.pixels[v * width + u] === color) u++;
      if (!color) continue;
      let id = ids.get(color);
      if (id === undefined) {
        id = colors.length;
        const lit = color.startsWith('+');
        colors.push({ hex: lit ? color.slice(1) : color, lit });
        ids.set(color, id);
      }
      runs.push(start, v, u - start, id);
    }
  }
  return { spans: Uint16Array.from(runs), colors, release: grid.release, aura: grid.aura };
}

export function token(paint: Art, x: number, y: number, size: number, poses: SpriteRigSpec['poses'] = basePoses,
  extent: keyof typeof papers = 'standard'): SpriteRigSpec {
  const sheet = papers[extent];
  const { width, height, marginX, marginY } = sheet;
  // 战场直接烘焙整套图集，地图自行缓存缩绘和立体网格。这里无需再长期持有每个角度的全部色段。
  function angle(view: RigView) {
    return function draw(brush: Pick<PixelPainter, 'hline'>, pose: RigPose) {
      const { spans, colors, aura } = paintPose(paint, pose, view, sheet);
      for (let i = 0; i < spans.length; i += 4) {
        const color = colors[spans[i + 3]];
        brush.hline(spans[i], spans[i + 1], spans[i + 2], color.hex, color.lit);
      }
      return aura;
    };
  }
  const draw = angle(1);
  return {
    width, height,
    originX: 48 + marginX,
    originY: ground + marginY,
    renderScale: 0.585,
    authoredOutline: true,
    inkFrame: pose => paintPose(paint, pose, 1, sheet),
    poses,
    backdropTop: '#261e3a',
    backdropBottom: '#461e36',
    backdropGlow: '#e89e76',
    portraitCrop: { x: marginX, y: marginY, w: side, h: side },
    avatarCrop: { x: x + marginX, y: y + marginY, size },
    draw,
    hdDraw: draw,
    hdViews: { 0: angle(0), 1: draw, 2: angle(2), 3: angle(3), 4: angle(4) },
    volume(pose, view, reuse) {
      const parts = reuse instanceof Parts && reuse.width === width && reuse.height === height
        ? reuse.reset() : new Parts(width, height);
      parts.add('torso');
      const grid: Grid = { sheet, pixels: [], motion: new Motion(pose, view), parts };
      paint(new Loom(grid));
      parts.aura = grid.aura;
      return parts;
    },
  };
}
