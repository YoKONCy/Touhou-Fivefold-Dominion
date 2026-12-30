import { Ink, type Point } from '../spring/pixels';

// 建筑图纸仍使用地形坐标。半格细线、斗拱和瓦片在两倍密度的纸面绘制，
// 粗稿只交给原有的深度、落影和通行逻辑。
export class FineInk extends Ink {
  readonly paper: Ink;
  constructor(width: number, height: number) {
    super(width, height);
    this.paper = new Ink(width * 2, height * 2);
  }

  override dot(x: number, y: number, color: number) {
    this.rect(x, y, 1, 1, color);
  }
  override rect(x: number, y: number, w: number, h: number, color: number) {
    this.paper.rect(x * 2, y * 2, w * 2, h * 2, color);
  }
  override line(x: number, y: number, u: number, v: number, color: number) {
    this.paper.line(x * 2, y * 2, u * 2, v * 2, color);
  }
  override poly(points: Point[], color: number) {
    this.paper.poly(points.map(([x, y]) => [x * 2, y * 2]), color);
  }
  override oval(x: number, y: number, rx: number, ry: number, color: number) {
    this.paper.oval(x * 2, y * 2, rx * 2, ry * 2, color);
  }

  // 每个落影采样点只占一格。细笔触只有四分之一覆盖时也保留。
  resolve() {
    const { data, width } = this.paper;
    for (let i = 0; i < this.data.length; i++) {
      const k = (i % this.width) * 2 + Math.floor(i / this.width) * width * 2;
      const a = data[k], b = data[k + 1], c = data[k + width], d = data[k + width + 1];
      if (a === b && a === c && a === d) { this.data[i] = a; continue; }
      const count = +!!a + +!!b + +!!c + +!!d;
      const average = (shift: number) => (((a >> shift) & 255) + ((b >> shift) & 255)
        + ((c >> shift) & 255) + ((d >> shift) & 255)) / count;
      this.data[i] = 0xff000000 | (average(16) << 16) | (average(8) << 8) | average(0);
    }
    return this;
  }
}
