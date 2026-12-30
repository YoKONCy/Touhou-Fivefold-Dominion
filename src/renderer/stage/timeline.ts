/** 和棋子、弹道共用战场时钟。命中停顿时所有段一起停，切换战局时旧段一起失效。 */
interface Segment {
  duration: number;
  elapsed: number;
  sample?: (t: number) => void;
  finish: (completed: boolean) => void;
  fail: (error: unknown) => void;
}

export class StageTimeline {
  private readonly active = new Set<Segment>();
  private closed = false;

  /** 时长用毫秒，进度始终覆盖起点和终点。丢帧后直接取当前相位，不补播过时的画面。 */
  play(duration: number, sample?: Segment['sample']): Promise<boolean> {
    if (this.closed) return Promise.resolve(false);
    return new Promise<boolean>((finish, fail) => {
      if (duration <= 0) {
        sample?.(1);
        return finish(true);
      }
      sample?.(0);
      this.active.add({ duration, elapsed: 0, sample, finish, fail });
    });
  }

  tick(dt: number) {
    if (!this.active.size) return;
    for (const segment of this.active) {
      segment.elapsed += dt * 1000;
      const t = Math.min(1, segment.elapsed / segment.duration);
      try {
        segment.sample?.(t);
        if (t === 1) {
          this.active.delete(segment);
          segment.finish(true);
        }
      } catch (error) {
        this.active.delete(segment);
        segment.fail(error);
      }
    }
  }

  close() {
    this.closed = true;
    for (const segment of this.active) segment.finish(false);
    this.active.clear();
  }
}
