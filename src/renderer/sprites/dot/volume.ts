import type { RigPart, RigVolume } from '../voxel/types';

// 每行为表面深度、隆起半径、边缘厚度、受光光泽。原稿的一格就是一个长度单位。
// 额发略盖住眼眶，五官和脸颊共面。金属边沿薄而硬，衣料转折圆缓。
const section = {
  trail: [-8, 1.7, 1.3, 0.13],
  backHair: [-5, 4.5, 3.8, 0.24],
  leg: [0, 2.9, 2.7, 0.11],
  skirt: [3, 5.2, 3.7, 0.13],
  torso: [4, 4.7, 4.4, 0.15],
  mail: [5, 4, 3.2, 0.52],
  sleeve: [6, 3.9, 2.7, 0.14],
  hand: [9, 2, 1.9, 0.06],
  head: [4, 6, 5.2, 0.21],
  face: [8, 4.2, 3.5, 0.055],
  fringe: [9, 3.1, 1.7, 0.26],
  headdress: [10, 2.6, 1.9, 0.42],
  ribbon: [7, 1.4, 0.95, 0.16],
  blade: [9, 1.5, 1.2, 0.86],
  wood: [7, 2.1, 2.2, 0.27],
  plume: [-7, 3.5, 2.6, 0.2],
  mane: [5, 3.8, 3.2, 0.25],
  mount: [2, 7.6, 6, 0.11],
  bore: [10, 5, 3.5, 0.62],
  sphere: [6, 12, 3.7, 0.5],
  flame: [11, 0, 0.25, 0],
} as const;

export type Part = keyof typeof section;

const empty = new Uint32Array(0);
const palette = new Map<string, number>();
function pigment(c: string) {
  let color = palette.get(c);
  if (color === undefined) {
    const lit = c[0] === '+';
    color = (lit ? 0x2000000 : 0x1000000) | parseInt(c.slice(lit ? 2 : 1), 16);
    palette.set(c, color);
  }
  return color;
}

// 每次烘焙只保留当前姿势的分层底稿。只写过一笔的部件才占用画布。
export class Parts implements RigVolume {
  aura?: RigVolume['aura'];
  readonly parts: RigPart[] = [];
  readonly owner: Uint16Array;
  private readonly sheets: Uint32Array[] = [];
  constructor(readonly width: number, readonly height: number) {
    this.owner = new Uint16Array(width * height);
  }

  // 主画面、日影和水中镜像依次制模，同一台绘制器的底稿可以循环使用。
  reset() {
    this.aura = undefined;
    this.owner.fill(0);
    this.parts.length = 0;
    return this;
  }

  add(kind: Part, depth?: number, slopeX = 0, slopeY = 0, pivot?: [number, number]) {
    const [z, radius, thickness, gloss] = section[kind];
    this.parts.push({
      profile: kind === 'sphere' || kind === 'bore' ? kind : 'rounded',
      depth: depth ?? z, radius, thickness, gloss, slopeX, slopeY, pivot,
      left: this.width, top: this.height, right: -1, bottom: -1, colors: empty,
    });
    return this.parts.length;
  }

  at(id: number, x: number, y: number) {
    const { depth, pivot, slopeX, slopeY } = this.parts[id - 1];
    return pivot ? depth + (x - pivot[0]) * slopeX + (y - pivot[1]) * slopeY : depth;
  }

  put(id: number, c: string, x: number, y: number, length: number) {
    if (!c || length <= 0) return;
    const piece = this.parts[id - 1], start = y * this.width + x;
    if (piece.right === -1) {
      const sheet = this.sheets[id - 1];
      if (sheet) piece.colors = sheet.fill(0);
      else piece.colors = this.sheets[id - 1] = new Uint32Array(this.owner.length);
    }
    piece.left = Math.min(piece.left, x);
    piece.top = Math.min(piece.top, y);
    piece.right = Math.max(piece.right, x + length - 1);
    piece.bottom = Math.max(piece.bottom, y);
    const color = pigment(c);
    if (length === 1) {
      this.owner[start] = id;
      piece.colors[start] = color;
    } else {
      this.owner.fill(id, start, start + length);
      piece.colors.fill(color, start, start + length);
    }
  }
}
