import { Ink, mix } from '../../spring/pixels';

// 同一组小纹样用于棋子、远景行军和近景。明芯留硬边，只在外层铺一两格透色。
export const marks: Ink[] = [];
function sheet(w: number, h: number) {
  const a = new Ink(w, h);
  marks.push(a);
  return a;
}

function light(rgb: number) {
  const a = sheet(23, 23);
  for (let y = 0; y < 23; y++) {
    for (let x = 0; x < 23; x++) {
      const d = Math.hypot(x - 11, y - 11) / 11.5;
      a.veil(x, y, rgb, Math.max(0, 1 - d) ** 2);
    }
  }
  return a;
}

export const glow = {
  ice: light(0x5bdcff), fire: light(0xff7526), sun: light(0xffcd4a), ruby: light(0xff345e),
  spell: light(0xaf69ff), dream: light(0xf592ff), ghost: light(0x4afdcf), ash: light(0x6a4054),
  blood: light(0xff1038),
};

// 随行的小血蝠单独振翅。保持在纹样图集内，不把它们计入主蝠的实体轮廓。
export const bloodBats = [-5, -3, 1, 4, 2, 0, -2, -4].map(lift => {
  const a = sheet(17, 13);
  for (const d of [-1, 1]) {
    const wrist = 4 + Math.round(lift * 0.5), tip = 6 + lift;
    const u = 8 + d * 4, v = 8 + d * 8;
    a.poly([[8, 6], [u, wrist], [v, tip], [v - 2 * d, tip + 1],
      [8 + 5 * d, 8 + lift * 0.5], [8 + 4 * d, 7 + lift * 0.5], [8 + 2 * d, 9], [8, 8]], 0x761133);
    a.line(8, 6, u, wrist, 0xea173e);
    a.line(u, wrist, v, tip, 0xff707b);
    a.dot(8 + d, 4, 0x780e37);
  }
  a.rect(7, 5, 3, 4, 0xa31037);
  a.dot(8, 6, 0xffeff4);
  a.dot(8, 7, 0xff3352);
  return a;
});

function jewel(rows: string[], base: number, mid: number, bright: number) {
  const a = sheet(rows[0].length, rows.length);
  const colors = [base, base, mid, bright, 0xfffdf4];
  const coverage = [0, 0.57, 0.88, 1, 1];
  for (let y = 0; y < rows.length; y++) {
    for (let x = 0; x < a.width; x++) {
      const n = Number(rows[y][x]) || 0;
      a.veil(x, y, colors[n], coverage[n]);
    }
  }
  return a;
}

const cross = ['...1...', '...2...', '..131..', '1234321', '..131..', '...2...', '...1...'];
const drop = ['..1..', '..2..', '.132.', '.342.', '13221', '.211.'];
const fleck = ['.1.', '.32', '142', '221', '.1.'];
const lozenge = ['...1...', '..121..', '.12221.', '1223321', '.13421.', '..131..', '...1...'];
const ring = ['..111..', '.23112.', '141...2', '23....1', '12...12', '.12221.', '..121..'];
export const motes = {
  paper: jewel(['.2332.', '.2442.', '.3223.', '.2322.', '.3232.', '.2322.', '.2442.', '.2442.'], 0xab3145, 0xe8544e, 0xffefc0),
  feather: jewel(['......32', '....2342', '...23432', '..23432.', '.23423..', '12422...', '.32.....', '2.......'], 0x8f87c7, 0xe3e6ff, 0xfffeef),
  bolt: jewel(cross, 0x335bfc, 0x72eaff, 0xf3ffff),
  sun: jewel(cross, 0xff7625, 0xffda4d, 0xfff7a4),
  dream: jewel(cross, 0x9f54eb, 0xe8a4ff, 0xffffef),
  gem: jewel(lozenge, 0x7a46d2, 0xb46afd, 0xfed5ff),
  scarlet: jewel(lozenge, 0x8d0c45, 0xff2457, 0xff9685),
  crystal: jewel(lozenge, 0x387edd, 0x83eaff, 0xfcffff),
  fire: jewel(fleck, 0xdd341c, 0xff9b24, 0xfff97c),
  coal: jewel(fleck, 0xaa1921, 0xff551b, 0xffcb4a),
  steam: jewel(['....111...', '..112221..', '.12333221.', '1233321111', '1222211221', '.11222221.', '...11111..'], 0x8396c5, 0xc4d7ef, 0xf5fbff),
  spirit: jewel(drop, 0x0a8292, 0x5af5d1, 0xf4ffff),
  water: jewel(drop, 0x276ddf, 0x38ccff, 0xcfffff),
  bubble: jewel(ring, 0x5092fb, 0x8be9ff, 0xefffff),
  pearl: jewel(ring, 0x8945ee, 0xb79afa, 0xffc8ea),
  leaf: jewel(['.....1', '...132', '..1421', '.2321.', '122...', '1.....'], 0x13745d, 0x7ad765, 0xe8ff91),
  stone: jewel(['..1131.', '.233321', '1322112', '1221111', '.11111.'], 0x614344, 0xa68c64, 0xf1de93),
  cinder: jewel(['..121.', '.23321', '121112', '112111', '.1211.'], 0x5b2330, 0xf35521, 0xffce45),
  scale: jewel(['.....1', '....21', '...231', '..232.', '.342..', '321...', '1.....'], 0xa41439, 0xf3392a, 0xffcb70),
  moon: jewel(['..122..', '.132...', '132....', '23.....', '34....1', '232..12', '.23332.', '..221..'], 0x9955df, 0xf1b7ff, 0xffefc8),
};

export const runes = [
  ['...2...', '..131..', '.2.2.2.', '3..4..3', '.2.2.2.', '..131..', '...2...'],
  ['.2...2.', '.3...3.', '..2.2..', '...4...', '..232..', '.2.3.2.', '...2...'],
  ['...3...', '..2.2..', '.2...2.', '..3.3..', '..242..', '...3...', '..232..'],
].map(row => jewel(row, 0x9339fe, 0xca7cff, 0xf2ceff));

// 以两条错开高度的焰舌组成透薄的火衣。火尖先分叉再脱落，根部始终在同一位置。
function tongue(outer: number, inner: number, core: number) {
  return Array.from({ length: 8 }, (_, i) => {
    const a = sheet(13, 16), phase = i * Math.PI / 4;
    for (let y = 0; y < 16; y++) {
      const h = (15 - y) / 15;
      const u = 6 + Math.sin(phase - 6 * h) * (0.4 + 2.1 * h) + 1.6 * h;
      const v = 3 - Math.sin(phase - 8 * h) * (0.6 + h);
      const cap = 0.89 + 0.1 * Math.sin(phase);
      const w = 3.6 * (1 - h / cap) + 0.46 * Math.cos(phase - 8 * h);
      const s = 2.1 - 3.9 * h + 0.6 * Math.cos(phase - 2 * h);
      for (let x = 0; x < 13; x++) {
        const edge = Math.max(w - Math.abs(x - u), s - Math.abs(x - v));
        const rgb = edge > 1.7 ? mix(inner, core, (edge - 1.7) * 0.62) : mix(outer, inner, edge * 0.59);
        const alpha = (edge < -1.2 ? 0 : edge < -0.4 ? 0.15 : edge < 0.5 ? 0.49 : 0.86) * (y === 15 ? 0.5 : 1);
        a.veil(x, y, rgb, alpha);
      }
    }
    return a;
  });
}

export const goldFire = tongue(0xff4915, 0xffad23, 0xfff7ac);
export const redFire = tongue(0xc6113c, 0xff5423, 0xffd558);
export const blueFire = tongue(0x5541dc, 0x5aafff, 0xc6ffff);
export const violetFire = tongue(0x5a29c5, 0xbb70ff, 0xffeeff);
export const greenFire = tongue(0x1977a5, 0x36e8bb, 0xcfffff);

// 放电始末两点固定。主干与侧支分开画，第二次短闪会走相邻的折线。
function arc(path: number[], branch: number[]) {
  const a = sheet(21, 29);
  function stroke(points: number[], color: number) {
    for (let n = 2; n < points.length; n += 2)
      a.line(points[n - 2], points[n - 1], points[n], points[n + 1], color);
  }
  stroke(branch, 0x7ceaff);
  stroke(path, 0xf3ffff);
  const core = a.data.slice();
  for (let y = 0; y < a.height; y++) {
    for (let x = 0; x < a.width; x++) {
      if (core[y * a.width + x]) continue;
      let dist = 8;
      for (let j = -2; j <= 2; j++) {
        for (let k = -2; k <= 2; k++) {
          if (x + k < 0 || x + k >= a.width || !core[(y + j) * a.width + x + k]) continue;
          dist = Math.min(dist, k * k + j * j);
        }
      }
      a.veil(x, y, dist < 2 ? 0x58ccff : 0x654ffa, dist < 2 ? 0.84 : dist < 3 ? 0.43 : dist < 6 ? 0.21 : 0);
    }
  }
  return a;
}
export const bolts = [
  arc([6,1, 14,8, 10,9, 16,15, 12,15, 14,19, 5,27], [14,19, 17,21, 16,22, 19,26]),
  arc([6,1, 10,7, 8,8, 16,12, 11,13, 12,17, 8,20, 10,21, 5,27], [10,7, 14,5, 14,7, 19,6]),
  arc([6,1, 16,6, 12,9, 17,12, 10,16, 14,17, 5,27], [10,16, 6,14, 7,17, 2,19]),
];
