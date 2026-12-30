import { type Loom, type Ramp, light, frost } from './loom';

export function spark(p: Loom, x: number, y: number, color: string, size: number) {
  if (size <= 0) return;
  if (size > 1) {
    p.line(color, x - size, y, x + size, y);
    p.line(color, x, y - size - 1, x, y + size + 1);
    if (size > 2) p.oval(color, x, y, 1);
  }
  p.dot(light(frost), x, y);
}

type Point = [number, number];

// 剑尖走过的弧段从根部收细，外沿单独描一行亮刃。
export function trail(p: Loom, start: Point, bend: Point, end: Point, thickness: number, colors: Ramp) {
  p = p.part('flame', 13);
  const line: number[] = [], edge: number[] = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16, u = 1 - t;
    const x = u * u * start[0] + 2 * t * u * bend[0] + t * t * end[0];
    const y = u * u * start[1] + 2 * t * u * bend[1] + t * t * end[1];
    const dx = u * (bend[0] - start[0]) + t * (end[0] - bend[0]);
    const dy = u * (bend[1] - start[1]) + t * (end[1] - bend[1]);
    const w = Math.sin(t * Math.PI) * thickness / Math.max(1, Math.hypot(dx, dy));
    line.push(x, y);
    edge.unshift(x - dy * w, y + dx * w);
  }
  p.fill(colors[2], ...line, ...edge);
  p.line(colors[3], ...edge);
  p.line(light(colors[4]), ...line);
}

// 从手心向外散开的一圈有缺口的星屑，避免与远程弹道重叠。
export function scatter(p: Loom, x: number, y: number, colors: Ramp, radius: number, count = 5, offset = 0) {
  if (radius <= 0) return;
  p = p.attach('flame', x, y, 1.2);
  for (let i = 0; i < count; i++) {
    const angle = offset + i * Math.PI * 2 / count;
    const r = radius * (i % 2 ? 0.8 : 1);
    const size = Math.max(1, Math.min(3, Math.round(4 - radius / 6) - (i % 2)));
    spark(p, x + Math.round(Math.cos(angle) * r), y + Math.round(Math.sin(angle) * r), colors[3], size);
  }
}

// 两道符光交错升起，中心留空给手势。越过头顶前便散成四角星。
export function prayerLight(p: Loom, x: number, y: number, colors: Ramp) {
  const m = p.motion;
  if (!m.casting || m.frame === 7) return;
  p = p.attach('flame', x, y, 1.5);
  const span = m.cast(2, 5, 9, 13, 15, 16, 17, 0);
  const rise = m.cast(0, 1, 3, 5, 8, 13, 17, 0);
  p.release(x, y - rise);
  if (m.frame < 5) {
    const top = y - rise, h = Math.round(span * 0.56);
    p.line(colors[2], x - span, top, x, top + h, x + span, top);
    p.line(colors[4], x - span, top, x, top - h, x + span, top);
    p.line(colors[3], x, top - span, x - h, top, x, top + span, x + h, top, x, top - span);
  }
  spark(p, x, y - rise, colors[4], m.cast(1, 2, 4, 5, 4, 2, 1, 0));
  spark(p, x - span, y - rise, colors[3], m.cast(0, 0, 1, 2, 3, 2, 1, 0));
  spark(p, x + span, y - rise, colors[3], m.cast(0, 0, 1, 2, 3, 2, 1, 0));
}
