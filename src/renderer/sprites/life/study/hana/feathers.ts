import { brush, Part, pearl as w, snow, type Canvas, type Point } from './brush';

// 一束羽毛共用一片淡色覆羽。不逐根勾黑线，羽尖的明度留给最上方的一层。
export function featherFan(p: Canvas, x: number, y: number, dir: number, size: number, lift: number,
  far: boolean, front = false) {
  const a = brush(p, front ? Part.APRON_WAIST : Part.BACK_ACC, x, y, lift * dir, dir);
  const light = far ? w[4] : snow;
  const main = far ? w[3] : '#e1f0ff';
  const shadow = far ? '#776faa' : '#96a7e4';
  const tips: Point[] = [[54, -46], [60, -35], [62, -24], [61, -15], [57, -6], [51, 1], [40, 8], [28, 11], [16, 11]];
  function feather(root: Point, end: Point, width: number, layer: number) {
    const [u, v] = root, [dx, dy] = [end[0] - u, end[1] - v];
    const point = (t: number, h: number): Point => [(u + dx * t) * size, (v + dy * t + width * h) * size];
    const curve = (s: number, n: number, t: number, h: number): [number, number, number, number] => [...point(s, n), ...point(t, h)];
    const shade = layer === 0 ? shadow : w[3];
    a.wash(far ? w[0] : '#655799', ...point(0, -0.3), curve(0.72, 0.6, 1, 0), curve(0.87, 1.4, 0.4, 1.15), curve(0, 1, -0.05, 0.35));
    a.wash(shade, ...point(0, -0.2), curve(0.7, 0.62, 0.98, 0.08), curve(0.74, 1.67, 0.02, 0.72));
    a.wash(main, ...point(0, -0.36), curve(0.5, 0.47, 1, 0), curve(0.82, 1.03, 0.43, 0.81), curve(0.15, 0.62, 0, 0.16));
    a.wash(light, ...point(0.05, -0.16), curve(0.49, 0.41, 1, 0), curve(0.76, 0.64, 0.4, 0.58));
    if (layer === 0) a.trace(far ? w[2] : '#c4d7ff', ...point(0, 0.3), curve(0.55, 0.96, 0.84, 0.38));
  }
  for (let i = tips.length - 1; i >= 0; i--) {
    feather([7 + (9 - i) * 1.65, -22 + i * 2.9], tips[i], 11 - i * 0.42, 0);
  }
  for (let i = 6; i >= 0; i--) {
    feather([3, -9 + 2 * i], [40 - 0.67 * i * i, -28 + 5.9 * i], 8.6 - i * 0.21, 1);
  }
  const pt = (u: number, v: number): Point => [u * size, v * size];
  const arc = (u: number, v: number, m: number, n: number): [number, number, number, number] => [...pt(u, v), ...pt(m, n)];
  a.wash(shadow, ...pt(-4, 2), arc(0, -15, 21, -22), arc(32, -25, 45, -34), arc(40, -20, 19, -15), arc(14, 1, 3, 3));
  a.wash(main, ...pt(-4, 1), arc(0, -16, 20, -23), arc(34, -29, 46, -35), arc(37, -21, 19, -18), arc(10, -7, 19, -5), arc(8, -3, 9, 0));
  a.wash(light, ...pt(-3, -1), arc(1, -15, 20, -23), arc(33, -27, 46, -35), arc(33, -23, 18, -20), arc(17, -16, 25, -18), arc(15, -11, 13, -14), arc(13, -10, 16, -10), arc(9, -5, 7, -9));
  a.trace(far ? w[2] : '#efc3da', ...pt(4, -5), arc(6, -15, 20, -20));
}
