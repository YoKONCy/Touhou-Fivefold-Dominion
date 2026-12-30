import { type Loom, type Ramp, gold, red, skin as s, silk as w, frost, ink, rose } from './loom';

// 在头、手、饰物各自的格点上画，左右两侧共享部件时只镜像横坐标。
export function nib(p: Loom, x: number, y: number, flip = false) {
  const sx = flip ? -1 : 1;
  const shift = (v: number[]) => v.map((n, i) => (i % 2 ? y + n : x + n * sx));
  return {
    f: (c: string, ...v: number[]) => p.fill(c, ...shift(v)),
    b: (line: string, c: string, ...v: number[]) => p.shape(line, c, ...shift(v)),
    d: (c: string, ...v: number[]) => p.dot(c, ...shift(v)),
    l: (c: string, ...v: number[]) => p.line(c, ...shift(v)),
    o: (c: string, u: number, v: number, a: number, h = a) => p.oval(c, x + u * sx, y + v, a, h),
    t: (u: number, v: number, cols: Ramp, rows: string[]) => p.stamp(x + (flip ? -u - rows[0].length + 1 : u), y + v, cols, rows, flip),
  };
}

// 眼眶上方留额头，鼻尖朝向远眼。下颌逐行收拢，让脸颊到下巴留出转折。
export function complexion(p: Loom, x: number, y: number) {
  const a = nib(p, x, y);
  a.b(s[0], s[2], -10, -7, 8, -7, 9, -3, 9, 4, 6, 8, 3, 10, 1, 10, -5, 7, -9, 3);
  a.f(s[3], -8, -4, 6, -6, 8, -3, 8, 4, 6, 7, 3, 9, 1, 9, -4, 6, -7, 3);
  a.f(s[4], -6, 0, -3, -2, 1, -1, 5, -3, 7, -1, 8, 2, 7, 5, 5, 7, 3, 8, 1, 8, -4, 5, -5, 3);
  a.t(-10, 0, s, ['.000.', '03430', '03233', '.1323', '..013']);
}

// 合眼时保留眉毛和眼下的红晕。受击的睫线向鼻尖绷紧，眨眼则向下弯。
export function closedEyes(p: Loom, x: number, y: number, lashes = ink, small = false) {
  if (!p.motion.pose.blink) return false;
  const a = nib(p, x, y);
  const far = small ? 5 : 7, near = small ? -4 : -5;
  if (p.motion.hurt) {
    a.l(s[1], near + 1, -3, 0, -1);
    a.l(s[1], 3, -1, far, -3);
    a.l(lashes, near, 0, -1, 1, near + 1, 2);
    a.l(lashes, far, 0, 3, 1, far, 2);
    a.l(s[0], 1, 6, 2, 5, 3, 5, 4, 6);
  } else {
    a.l(s[2], near + 1, -2, -1, -2);
    a.l(s[2], 4, -2, far, -2);
    a.l(lashes, near - 1, 0, near + 1, 2, -1, 2, 0, 1);
    a.l(lashes, 3, 1, 4, 2, far - 1, 2, far, 1);
    a.l(s[1], 1, 6, 3, 6);
  }
  a.d(s[2], near, 4, near + 1, 4, far, 4);
  return true;
}

export function face(p: Loom, x: number, y: number, eye: Ramp, mood: 'bright' | 'calm' | 'shy') {
  complexion(p, x, y);
  if (closedEyes(p, x, y)) return;
  const a = nib(p, x, y);
  const soft = mood !== 'bright';
  const iris = [ink, eye[1], eye[2], eye[3], eye[4], frost, s[1], s[2], s[3]];
  a.l(s[1], -5, -4, -3, -5, 0, -4);
  a.l(s[1], 5, -4, 7, -5);
  a.t(
    -6,
    -2,
    iris,
    soft ? ['..0000.', '0001100', '.051510', '..51230', '..52340', '...61..'] : ['..0000.', '0001110', '.051510', '.051230', '..52340', '..5234.', '...61..'],
  );
  a.t(4, -2, iris, soft ? ['..00.', '.0110', '.1510', '.0230', '.5340', '..6..'] : ['..00.', '.0110', '.1510', '.0230', '.5340', '..34.', '..6..']);
  a.l(s[2], -5, 5, -3, 5);
  a.d(s[2], 7, 5);
  a.d(s[3], 3, 4);
  if (mood === 'shy') a.d(rose[3], -4, 5, -2, 5, 7, 5);
  if (mood === 'bright') a.t(1, 6, [s[0], s[1], red[4]], ['000.', '.12.']);
  else a.l(s[1], 2, 6, 4, 6, 5, 5);
}

// 用整片明暗块分出刘海方向，手绘三个发旋，鬓发的末端不加统一暗边。
export function bangs(p: Loom, x: number, y: number, h: Ramp, part: 'side' | 'split' | 'round' | 'wisps' = 'side') {
  p = p.part('fringe', 9.6);
  const a = nib(p, x, y),
    hi = h[5] ?? h[4];
  a.b(h[0], h[2],
    -13, -2, -14, -6, -11, -12, -6, -16, 1, -17, 7, -15, 11, -10, 12, -5, 11, 0, 9, -4,
    8, -6, 6, -3, 4, -2, 5, -8, 0, -3, -2, -3, -1, -8, -5, -3, -7, -2, -8, 3,
    -11, 5, -10, 2,
  );
  a.f(h[1], -13, -3, -13, -8, -9, -12, -11, -5, -9, -2, -8, -8, -7, -10, -8, -1, -10, 3, -10, 0);
  a.f(h[1], -5, -5, -2, -11, -3, -6, -6, -3);
  a.f(h[1], 1, -4, 3, -9, 2, -12, 5, -9, 4, -6);
  a.f(h[1], 9, -9, 11, -6, 11, -3);
  a.f(h[3], -10, -11, -4, -15, 1, -16, 5, -14, 2, -14, -5, -11, -7, -8, -7, -11);
  a.f(h[3], -5, -10, -2, -12, 1, -12, -2, -10, -5, -8);
  a.f(h[3], 0, -10, 2, -12, 5, -11, 6, -9, 3, -10, 1, -8);
  a.l(h[3], 7, -12, 9, -10, 10, -6);
  if (part === 'side') {
    a.b(h[1], h[2], 1, -12, 5, -11, 7, -8, 6, -4, 4, -2, 3, -2, 4, -5, 2, -9);
    a.f(h[3], 3, -11, 5, -10, 6, -6, 4, -8);
    a.l(h[4], -7, -10, -5, -11, -4, -11);
    a.d(hi, -6, -10, -3, -11);
    a.l(h[4], 0, -10, 1, -10);
    a.l(h[4], 4, -9, 5, -9);
  } else if (part === 'split') {
    a.b(h[1], h[2], -2, -12, 2, -10, 3, -6, 2, -2, 0, -6, -4, -9);
    a.f(h[3], -3, -11, 0, -11, 2, -9, 2, -6);
    a.l(h[4], -10, -8, -8, -9, -6, -9);
    a.d(hi, -8, -8, -7, -9, 0, -9, 5, -10);
    a.l(h[4], 7, -10, 8, -9, 9, -9);
  } else if (part === 'round') {
    a.f(h[2], -7, -6, 6, -9, 7, -5, 5, -4, 4, -5, 2, -3, -1, -4, -2, -5, -4, -3, -6, -4);
    a.l(h[1], -4, -9, -5, -4);
    a.l(h[1], 2, -10, 2, -5, 1, -4);
    a.l(h[4], -9, -9, -7, -10, -6, -10);
    a.l(h[4], -3, -9, 0, -9);
    a.d(hi, -7, -10, -2, -9, 4, -10, 8, -9);
    a.l(h[3], 4, -9, 5, -6);
  } else {
    a.b(h[1], h[2], -3, -10, 0, -9, 1, -4, 0, -2, -1, -6, -4, -5);
    a.l(h[4], -10, -8, -8, -9, -6, -9);
    a.l(h[4], 1, -11, 4, -11, 5, -10);
    a.d(hi, -9, -8, -7, -9, 3, -11, 8, -9);
  }
  a.l(h[3], -12, -8, -12, -4, -11, -3);
  a.l(h[0], -7, -2, -7, 2, -9, 5, -11, 6);
  a.l(h[3], -9, -3, -9, 1, -10, 3);
  a.d(h[4], -10, -4);
  a.l(h[1], 9, -5, 10, -3, 10, 0, 12, 2, 13, 1);
  a.d(h[3], 11, 0, 11, -2);
}

export function fist(p: Loom, x: number, y: number, flip = false) {
  const a = nib(p, x, y, flip);
  a.t(-3, -3, [s[0], s[1], s[2], s[3], s[4], s[5]], ['..0000.', '.044440', '0345552', '0342341', '.134341', '..1121.', '...00..']);
}
export function knot(p: Loom, x: number, y: number, r: Ramp = red) {
  const a = nib(p, x, y);
  a.t(-6, -2, [r[0], r[1], r[2], r[3], r[4], gold[3], gold[5]], ['.000.....000.', '043300.003340', '0321256512320', '0122153512210', '.00000.00000.']);
}
export function shoes(p: Loom, x: number, y: number, r: Ramp = red, flip = false, high = false) {
  const a = nib(p, x, y, flip);
  a.t(
    -4,
    -6,
    [r[0], r[1], r[2], r[3], w[0], w[2], w[3], w[4], gold[3]],
    high
      ? ['..45674...', '.456774...', '.05566140.', '.132110340', '0123333330', '0112222210', '.00000000.']
      : ['.456774...', '.4567774..', '.45567774.', '.012217774', '0125621240', '0112222220', '.00000000.'],
  );
}
export function gem(p: Loom, x: number, y: number, r: Ramp) {
  nib(p, x, y).t(
    -3,
    -4,
    [gold[0], gold[2], gold[3], gold[5], r[1], r[2], r[3], r[4]],
    ['...0...', '..020..', '.03420.', '0267520', '0155620', '.01410.', '..010..', '...0...'],
  );
}
export function flower(p: Loom, x: number, y: number, r: Ramp = red) {
  nib(p, x, y).t(
    -4,
    -4,
    [r[0], r[1], r[2], r[3], r[4], gold[3], gold[5]],
    ['...00....', '..0430...', '.0033010.', '043263230', '012555210', '.1320230.', '.021.00..', '..0......'],
  );
}
