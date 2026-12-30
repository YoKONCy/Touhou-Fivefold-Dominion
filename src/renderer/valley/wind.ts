import { clamp, wash } from '../spring/pixels';
import { aerialColor, GROUND, type Scene, shadowBits, shadowRun, SURFACE } from './paint';
import type { lighting } from './light';
import type { FineFrame } from './fineFrame';
import { bridge, HEIGHT as H, seed, WIDTH as W } from './relief';
import { blend, packed, type Sky, wind } from './weather';

// 投影采样的是物体的实际轮廓。落在同一格的树影取最深一层，避免林地反复叠黑。
export function castShadows(scene: Scene, frame: FineFrame) {
  const { casts, ground, material } = scene;
  const shade = new Uint8Array(W * H), keys = new Uint32Array(W * H);
  const mask = (1 << shadowBits) - 1;
  const offset = new Int32Array(Math.max(...casts.map(c => c.height)) + 1);
  const sources = casts.map(cast => {
    let x0 = W, y0 = H, x1 = 0, y1 = 0;
    for (const sample of cast.samples) {
      const k = sample & mask, x = k % W, y = k / W | 0;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x);
      y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    const pad = 3 + Math.ceil(0.2 * cast.height);
    return { ...cast, x0: x0 - pad, y0: y0 - pad, w: x1 - x0 + pad * 2, h: y1 - y0 + pad * 2 };
  });
  let count = 0, lastTick = -1, azimuth = 0, length = 0;
  let bounds = frame.bounds;
  function mark(k: number, amount: number) {
    if (!ground[k] || ground[k] === GROUND.bridge || shade[k] >= amount) return;
    if (shade[k] === 0) keys[count++] = k;
    shade[k] = amount;
  }
  function project(t: number) {
    for (let i = 0; i < count; i++) shade[keys[i]] = 0;
    count = 0;
    azimuth = Math.sin(t * 0.106) * 0.074;
    length = Math.sin(t * 0.083) * 0.039;
    for (const source of sources) {
      if (!frame.visible(source.x0, source.y0, source.w, source.h)) continue;
      const { samples, height, leaf, x, v } = source;
      const sway = leaf ? wind(x, v, t) * 0.04 : 0;
      const amount = leaf ? 119 : 142;
      for (let j = 0; j <= height; j++) {
        offset[j] = Math.round((azimuth + sway) * j) + Math.round(length * j) * W;
      }
      for (let j = 0; j < samples.length; j++) {
        const sample = samples[j], src = sample & mask, k = src + offset[sample >>> shadowBits];
        if (Math.abs(k % W - src % W) > 64 || k % W === W - 1) continue;
        mark(k, amount);
        mark(k + 1, amount);
        mark(k + W, amount);
        mark(k + W + 1, amount);
      }
    }
  }
  return (pixels: Uint32Array, t: number, night: boolean, sky: Sky) => {
    // 日照方向的变化慢于水流，复用投影轮廓，只更新透光率。
    const tick = Math.floor(t * 6), b = frame.bounds;
    if (tick !== lastTick || b.x0 !== bounds.x0 || b.y0 !== bounds.y0 || b.x1 !== bounds.x1 || b.y1 !== bounds.y1) {
      project(t);
      lastTick = tick;
      bounds = b;
    }
    const tint = packed(night ? 0x080f28 : 0x1e2447);
    for (let j = 0; j < count; j++) {
      const i = keys[j], light = sky.lightAt(i % W, i / W | 0);
      const strength = (night ? 0.45 : 1) * (material[i] ? 0.54 : 1) * (0.48 + light * 0.52);
      pixels[i] = blend(pixels[i], tint, strength * shade[i] / 255);
    }
    return { shade, dx: shadowRun + azimuth, dy: shadowRun / 3 + length };
  };
}

export type ShadowField = ReturnType<ReturnType<typeof castShadows>>;

type Tint = ReturnType<typeof lighting>;

// 一簇叶子共用一小套调色板，保留叶缘原来的色阶；枝条根部和树干不随叶尖飘动。
export function grove(scene: Scene, day: Tint, night: Tint, frame: FineFrame) {
  const { depth } = scene.land, { ground } = scene;
  const foreground = new Uint8Array(W * H);
  const trees = scene.trees.sort((a, b) => a.v - b.v).map(tree => {
    const { x, y, v, width, height, fine } = tree;
    const density = fine ? 2 : 1;
    const center = x + (width >> 1);
    // 远眺时每个地表像素只取一次树叶颜色。选留稀疏针叶，避免固定隔点采样造成秃枝。
    const occupied = fine ? new Uint8Array(width * height) : undefined;
    const parts = tree.parts.map(({ offsets, colors, x: u, y: j }, index) => {
      const xs = new Int16Array(offsets.length), ys = new Int16Array(offsets.length);
      const sun = new Uint32Array(offsets.length), moon = new Uint32Array(offsets.length);
      const px = Math.max(0, Math.min(W - 1, Math.round(x + u)));
      const py = Math.max(0, Math.min(H - 1, Math.round(y + j)));
      const palette = new Map<number, [number, number]>();
      for (let k = 0; k < offsets.length; k++) {
        const color = colors[k];
        let pair = palette.get(color);
        if (!pair) {
          const fogged = aerialColor(color, px, py, scene.expanded);
          pair = [packed(day(px, py, fogged, SURFACE.foliage)), packed(night(px, py, fogged, SURFACE.foliage))];
          palette.set(color, pair);
        }
        xs[k] = x * density + offsets[k] % (width * density);
        ys[k] = y * density + Math.floor(offsets[k] / (width * density));
        sun[k] = pair[0];
        moon[k] = pair[1];
      }
      let reduced: Uint16Array | undefined;
      if (occupied) {
        occupied.fill(0);
        const indices: number[] = [];
        for (let k = 0; k < offsets.length; k++) {
          const pos = ((ys[k] >> 1) - y) * width + (xs[k] >> 1) - x;
          if (occupied[pos]) continue;
          occupied[pos] = 1;
          indices.push(k);
        }
        reduced = Uint16Array.from(indices);
      }
      const reach = index === 0 ? 0 : clamp(1 - j / height);
      return { xs, ys, sun, moon, reduced, reach, phase: u * 0.26 + j * 0.09 + v, side: (u - width / 2) / width };
    });
    const alongBridge = x + width > bridge.left - 96 && x < bridge.right + 96 && y < 500 && y + height > 300;
    return { center, x, y, width, v, parts, height, alongBridge, phase: x * 0.037 + v * 0.043, density };
  });

  // 行经桥头的马车会经过后排枫树前方，被前排树梢遮住。
  return (pixels: Uint32Array, t: number, dark: boolean, leafDepth?: Uint16Array) => {
    foreground.fill(0);
    leafDepth?.fill(0);
    for (const tree of trees) {
      if (!frame.visible(tree.x - 8, tree.y - 4, tree.width + 16, tree.height + 8)) continue;
      const { parts, center, v, height, phase, alongBridge, density } = tree;
      const breeze = wind(center, v, t), bend = breeze * height * 0.036;
      const pulse = Math.sin(t * 2.62 + phase);
      const compact = frame.distant && density === 2, step = compact ? 1 : density;
      for (const part of parts) {
        const { xs, ys, reach } = part, colors = dark ? part.moon : part.sun;
        const flutter = Math.sin(t * 4.2 + part.phase) * (0.48 + Math.abs(breeze) * 0.34);
        const dx = Math.round((bend * reach + pulse * 0.58 + flutter) * reach * step);
        const dy = Math.round((0.37 * breeze * breeze + flutter * 0.38 + part.side * pulse) * reach * step);
        const indices = compact ? part.reduced : undefined;
        const count = indices ? indices.length : xs.length;
        for (let n = 0; n < count; n++) {
          const i = indices ? indices[n] : n;
          const u = (compact ? xs[i] >> 1 : xs[i]) + dx, j = (compact ? ys[i] >> 1 : ys[i]) + dy;
          const x = step === 2 ? u >> 1 : u, y = step === 2 ? j >> 1 : j;
          if (x < 0 || y < 0 || x >= W || y >= H) continue;
          const k = y * W + x;
          if (depth[k] > v + 4 || ground[k] === GROUND.bridge) continue;
          if (step === 2) frame.dot(u, j, colors[i]);
          else pixels[k] = colors[i];
          if (leafDepth) leafDepth[k] = v;
          if (alongBridge && v > bridge.axis(x) + 12) foreground[k] = 1;
        }
      }
    }
    return foreground;
  };
}

// 在草地和稻垄分别播撒草束，根部固定，挠度沿草叶长度递增。成片的稻穗有一致的迎光面。
export function meadow(scene: Scene, frame: FineFrame) {
  const { ground, material } = scene;
  const rand = seed(776);
  const tufts: { x: number; i: number; length: number; v: number; phase: number; grain: boolean }[] = [];
  for (let n = 0; n < 20000; n++) {
    const x = 7 + Math.floor(rand() * (W - 14)), y = 9 + Math.floor(rand() * (H - 10)), i = x + y * W;
    const grain = ground[i] === GROUND.grain;
    if ((!grain && ground[i] !== GROUND.meadow) || material[i]) continue;
    const v = scene.land.depth[i];
    if (grain && (v + x * 0.15) % 19 < 4) continue;
    const density = wash(x / 34, v / 24);
    if (!grain && density < 0.63) continue;
    const length = grain ? 4 : 3 + Math.round(density * rand() * 4);
    tufts.push({ x, i, v, length, grain, phase: rand() * 6.28 });
  }

  return (pixels: Uint32Array, t: number, night: boolean) => {
    const gleam = packed(night ? 0x80bde3 : 0xffed88);
    for (const { x, i, length, v, phase, grain } of tufts) {
      if (!frame.visible(x - 8, (i / W | 0) - length, 17, length + 1)) continue;
      const gust = wind(x, v, t) + Math.sin(phase + t * 4) * 0.16;
      const bend = gust * length * (grain ? 0.42 : 0.35);
      const base = pixels[i];
      const stem = blend(base, packed(night ? 0x0b1330 : grain ? 0x9b562b : 0x174643), grain ? 0.49 : 0.34);
      const tip = blend(base, gleam, (night ? 0.14 : 0.36) * (0.7 + gust * 0.31));
      for (let b = -1; b <= 1; b++) {
        const tall = Math.max(2, length - Math.abs(b) - Math.floor(Math.abs(bend) * 0.28));
        for (let j = 0; j < tall; j++) {
          const u = j / (tall - 1);
          const k = i - j * W + Math.round((b + bend * u) * u) + b;
          if (ground[k] !== ground[i] || material[k]) continue;
          pixels[k] = j === tall - 1 ? tip : j === 0 || b === -1 ? stem : base;
          if (grain && j === tall - 1 && ground[k + 1] === ground[i]) pixels[k + 1] = tip;
        }
      }
    }
  };
}

// 横杆固定旗首，纵向传播的褶皱把下摆带向风吹的一侧。
export function banners(scene: Scene, tint: Tint) {
  const flags = scene.banners.map(({ x, y, cloth }) => {
    const { width, height } = cloth;
    const rows = cloth.data.map((c, i) => {
      if (!c) return 0;
      const u = x + i % width, v = y + Math.floor(i / width);
      return packed(tint(u, v, aerialColor(c & 0xffffff, u, v, scene.expanded), SURFACE.solid));
    });
    return { x, y, width, height, rows };
  });
  return (pixels: Uint32Array, t: number) => {
    for (const { x, y, width, height, rows } of flags) {
      const breeze = wind(x, y + 200, t);
      for (let j = 0; j < height; j++) {
        const wave = Math.sin(t * 4.8 - j * 0.29 + x);
        const shift = Math.round((breeze * 2.35 + wave * 1.23) * (j / height) ** 1.7);
        const start = x + shift + (y + j) * W;
        for (let k = 0; k < width; k++) {
          const c = rows[j * width + k];
          if (c) pixels[start + k] = blend(c, packed(0x28182c), (1 - wave) * 0.093);
        }
      }
    }
  };
}
