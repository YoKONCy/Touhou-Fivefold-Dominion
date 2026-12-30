import { Valley as Board, WIDTH, SOUTH, project, shadeGround } from '../../strategy/relief';
import { surfaceBank, surfaceHeight } from './groundProfile';
export * from '../../strategy/relief';

// 路网、林地与岸线仍由棋盘持有。只在扩展地图上另存一份放坡后的地表，避免改动通行与驻军。
export class Valley {
  readonly board = new Board();
  readonly bank = this.board.bank;
  readonly road = this.board.road;
  readonly field = this.board.field;
  readonly depth = this.board.depth;
  readonly occupied = this.board.occupied;
  readonly outerRoad = this.board.outerRoad;
  readonly forest = this.board.forest;
  readonly height: Float32Array;
  private lightMap?: Float32Array;
  // 三维路径使用光源深度图，旧画布需要时才计算平行投影遮挡。
  get light() { return this.expanded ? this.lightMap ??= shadeGround(this.height) : this.board.light; }

  constructor(readonly expanded = false) {
    const { board, bank, road } = this;
    if (!expanded) {
      this.height = board.height;
      return;
    }
    this.height = new Float32Array(board.height.length);
    for (let v = 0; v < SOUTH; v++) {
      for (let x = 0, i = v * WIDTH; x < WIDTH; x++, i++) {
        this.height[i] = surfaceHeight(x, v, road[i], board.height[i], bank[i]);
      }
    }
  }

  index(x: number, v: number) { return this.board.index(x, v); }
  ground(x: number, v: number) { return project(v, this.height[this.index(x, v)]); }

  sample(x: number, v: number) {
    const sample = this.board.sample(x, v);
    if (this.expanded) {
      if (x >= 0 && x < WIDTH && v >= 0 && v < SOUTH) sample.height = this.height[this.index(x, v)];
      else {
        sample.bank = surfaceBank(x, v, sample.bank);
        sample.height = surfaceHeight(x, v, sample.road, sample.height, sample.bank);
      }
    }
    return sample;
  }
}
