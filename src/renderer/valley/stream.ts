import { wash } from '../spring/pixels';
import { SURFACE, type Scene } from './paint';
import { WIDTH as W, HEIGHT as H, channel, seed, smooth } from './relief';
import { blend, packed, type Sky } from './weather';
import type { FineFrame } from './fineFrame';

const falls = [
  { x: 577, top: 131, bottom: 260, width: 43 },
  { x: 696, top: 722, bottom: 777, width: 99 },
];
const piers = [[555, 461], [616, 449], [677, 438], [592, 553]];

// 纵轴按行水时间采样。上下接缝处过渡到同一个噪声值，避免水面整排跳帧。
function waveTable() {
  const table = new Float32Array(256 * 256);
  for (let i = 0; i < table.length; i++) {
    const x = i & 255, y = i >> 8;
    const k = smooth(202, 256, y);
    table[i] = wash(x / 8, y / 5) * (1 - k) + wash(x / 8, (y - 256) / 5) * k;
  }
  return table;
}

function wave(table: Float32Array, u: number, v: number) {
  const y = Math.floor(v), t = v - y;
  return table[((y & 255) << 8) + u] * (1 - t) + table[(((y + 1) & 255) << 8) + u] * t;
}

// 顺着河心走的是主流，河弯处维持距两岸的相对位置。桥墩分流，背水一侧有短小的回流区。
export function river(scene: Scene, frame: FineFrame) {
  const { material } = scene;
  const water: number[] = [], sheets: number[] = [], foam: number[] = [];
  for (let i = 0; i < material.length; i++) {
    if (material[i] === SURFACE.water) water.push(i);
    if (material[i] === SURFACE.cascade) sheets.push(i);
    if (material[i] === SURFACE.foam) foam.push(i);
  }
  // 各材质按地表行号排列，直接跳过镜头上下的河段。
  function offsets(points: number[]) {
    const rows = new Uint32Array(H + 1);
    let n = 0;
    for (let y = 0; y <= H; y++) {
      while (n < points.length && points[n] < y * W) n++;
      rows[y] = n;
    }
    return rows;
  }
  const currentRows = offsets(water), fallRows = offsets(sheets), foamRows = offsets(foam);
  const waves = waveTable(), travel = new Float32Array(channel.length);
  for (let v = 1; v < channel.length; v++) {
    const { radius } = channel[v];
    const lip = Math.min(Math.abs(286 - v), Math.abs(764 - v));
    travel[v] = travel[v - 1] + (1.8 + radius * 0.018) * (0.66 + 0.34 * smooth(0, 40, lip));
  }
  const u = new Uint8Array(water.length), v = new Float32Array(water.length);
  const sheen = new Float32Array(water.length), curl = new Float32Array(water.length);
  const skyBand = new Float32Array(water.length);
  // 按列烘焙崖壁、桥身、滩石的倒影。只把近水部分打散，远处留给天光。
  const mirror = new Uint32Array(water.length), depth = new Float32Array(water.length);
  const bankY = new Int16Array(W).fill(-128);
  const lantern = new Float32Array(water.length), along = new Float32Array(water.length);
  for (let j = 0; j < water.length; j++) {
    const i = water[j], x = i % W, y = i / W | 0, south = Math.round(scene.land.depth[i]);
    const { center, radius } = channel[south];
    const side = (x - center) / radius;
    if (i > W && material[i - W] === SURFACE.solid) bankY[x] = y;
    const distance = y - bankY[x];
    if (distance < 45) {
      const sampleY = bankY[x] - 1 - Math.floor(distance * 1.2);
      if (sampleY >= 0 && material[sampleY * W + x] === SURFACE.solid) {
        mirror[j] = packed(scene.picture.at(x, sampleY));
        depth[j] = smooth(45, 0, distance);
      }
    }
    let du = 0, dv = 0;
    for (const [px, py] of piers) {
      const a = x - px, b = y - py;
      if (Math.abs(a) > 32 || b < -13 || b > 52) continue;
      const wake = smooth(28, 7, Math.abs(a)) * smooth(-13, -1, b) * smooth(52, 1, b);
      du -= Math.sign(a) * Math.min(Math.abs(a), 12) * wake;
      dv -= Math.cos(a * 0.32) * wake * 6;
      curl[j] = Math.max(curl[j], wake * smooth(2, 8, b));
    }
    u[j] = Math.round(128 + side * 91 + du);
    v[j] = travel[south] + dv + side * side * 10 + wash(x / 35, y / 49) * 4;
    sheen[j] = smooth(92, 4, Math.abs(x - 536 - 38 * Math.cos(y / 54))) * smooth(11, 27, radius - Math.abs(x - center));
    skyBand[j] = smooth(4, 34, scene.land.bank[scene.land.index(x, south)] * -1)
      * (0.4 + 0.6 * wash(x / 58, y / 28));
    for (const [cx, cy, length] of [[588, 423, 90], [668, 399, 79], [604, 553, 68]]) {
      const d = (y - cy) / length;
      if (d >= 0 && d < 1 && Math.abs(x - cx) < 47) {
        lantern[j] = 1 - d;
        along[j] = (x - cx) / (21 + d * 13);
      }
    }
  }
  // 水帘中同一滴水的飞行时间满足 h = v₀t + gt²/2，水束自崖顶向下逐渐拉长。
  const age = new Float32Array(sheets.length), drop = new Float32Array(sheets.length);
  for (let j = 0; j < sheets.length; j++) {
    const i = sheets[j], y = i / W | 0, fall = falls[y < 500 ? 0 : 1];
    const d = Math.max(0, y - fall.top);
    age[j] = (Math.sqrt(42 * 42 + 2 * 216 * d) - 42) / 216;
    drop[j] = d / (fall.bottom - fall.top);
  }
  const rand = seed(4551);
  const plumes = falls.flatMap(fall => Array.from({ length: fall.width }, () => {
    const x = Math.round(fall.x + (rand() - 0.5) * 1.9 * fall.width);
    return { ...fall, x, phase: rand(), drift: rand() * 4 - 2, span: 4 + rand() * 14 };
  }));
  // 潭底的涌浪与桥墩后的回流共享断开的椭圆弧，半径随水流展开。
  const eddies = [[567, 263, 31], [596, 266, 23], [694, 778, 50], ...piers.map(([x, y]) => [x, y, 10])];
  const arcs = Array.from({ length: 128 }, (_, i) => {
    const angle = i * Math.PI / 64;
    return { x: Math.cos(angle), y: Math.sin(angle) * 0.32, gain: wash(i / 6, 0.71) };
  });
  const spray = falls.flatMap(fall => Array.from({ length: fall.width * 3 }, () => ({
    x: fall.x + (rand() * 2 - 1) * fall.width, y: fall.bottom + 2 + rand() * 7,
    vx: (rand() - 0.48) * 31, vy: 17 + rand() * 38, phase: rand(), size: 1 + Math.floor(rand() * 2),
  })));
  const sparkle = packed(0xfff4ad), blue = packed(0x88ecff), ember = packed(0xff872f);
  const deep = packed(0x0c384b), indigo = packed(0x0a1e43), ivory = packed(0xfffee0);
  const flecks = Array.from({ length: 91 }, () => ({
    v: 303 + rand() * 455, side: rand() * 1.88 - 0.94, phase: rand() * 7, size: rand() * 5 + 2,
  }));
  return (pixels: Uint32Array, t: number, night: boolean, sky: Sky) => {
    const { x0, x1, y0, y1 } = frame.bounds;
    const shine = night ? blue : sparkle, shade = night ? indigo : deep;
    const skylight = packed(night ? 0x427dc2 : 0x95e8ff);
    const white = night ? packed(0xb6faff) : ivory, foamColor = night ? packed(0x56bbe7) : packed(0xc7f5dc);
    const reflection = 0.92 + 0.06 * Math.sin(t * 3.6) + 0.04 * Math.sin(t * 6.1);
    for (let j = currentRows[y0]; j < currentRows[y1]; j++) {
      const i = water[j], x = i % W, y = i / W | 0;
      if (x < x0 || x >= x1) continue;
      const a = wave(waves, u[j], v[j] - t * 35);
      const b = wave(waves, x & 255, y * 1.84 + t * 12);
      const face = 0.67 * a + 0.33 * b;
      let c = blend(pixels[i], face > 0.53 ? foamColor : shade, Math.abs(face - 0.53) * 0.32);
      c = blend(c, skylight, skyBand[j] * smooth(0.23, 0.8, b) * (night ? 0.26 : 0.32));
      if (depth[j] && !night) {
        const k = j + Math.round((b - 0.5) * 6);
        const color = water[k] - i === k - j && mirror[k] ? mirror[k] : mirror[j];
        c = blend(c, color, depth[j] * smooth(0.75, 0.29, a) * 0.51);
      }
      if (face > 0.55) {
        const glint = smooth(0.55, 0.93, face);
        const exposure = sky.lightAt(x, y);
        c = blend(c, shine, exposure * (sheen[j] * 0.86 + 0.22) * glint * glint);
        if (face > 0.82) c = blend(c, white, smooth(0.82, 0.94, face) * exposure);
      }
      if (night && lantern[j]) {
        const k = smooth(1, 0, Math.abs(along[j] + (b - 0.5) * 0.83)) * lantern[j] * reflection;
        c = blend(c, ember, k * (0.16 + a * 0.75));
        c = blend(c, sparkle, k * smooth(0.4, 0.88, a) * 1.6);
      }
      if (curl[j]) c = blend(c, white, smooth(0.48, 0.82, b) * curl[j] * 0.83);
      pixels[i] = c;
      // 仅在向阳的波峰压一条半像素的反光线，水面大色块保持通透。
      if (face > 0.73 && sheen[j] > 0.12) {
        const flash = smooth(0.73, 0.92, face) * sky.lightAt(x, y) * sheen[j];
        frame.dot(x * 2, y * 2, white, flash * 0.84);
        frame.dot(x * 2 + 1, y * 2, shine, flash * 0.72);
      }
    }
    // 漂沫沿弯道逐段流过，靠岸的漂沫被滩石拖慢，越过崖口后消散。
    for (const f of flecks) {
      const speed = 19 - 7 * f.side ** 2;
      const south = 303 + Math.floor((f.v - 303 + speed * t) % 459);
      const { center, radius, level } = channel[south], y = Math.round(south - level);
      const x = Math.round(center + radius * f.side + 3 * Math.sin(t * 1.6 + f.phase));
      const fade = Math.max(0, Math.sin(f.phase + t * 2.36)) * smooth(0, 23, Math.min(762 - south, south - 303));
      for (let j = 0; j < f.size; j++) {
        const k = x + j + y * W;
        if (material[k] === SURFACE.water) pixels[k] = blend(pixels[k], foamColor, fade * 0.76);
      }
    }
    for (let j = fallRows[y0]; j < fallRows[y1]; j++) {
      const i = sheets[j], x = i % W;
      if (x < x0 || x >= x1) continue;
      const a = wave(waves, (x * 2) & 255, (age[j] - t) * 66);
      const b = wave(waves, (x * 5) & 255, (age[j] - t) * 109);
      const veil = a * 0.54 + b * 0.46;
      const c = blend(pixels[i], shade, smooth(0.51, 0.15, veil) * 0.26);
      pixels[i] = blend(c, white, smooth(0.53, 0.89, veil) * (0.55 + 0.29 * drop[j]));
    }
    for (let j = foamRows[y0]; j < foamRows[y1]; j++) {
      const i = foam[j], x = i % W, y = i / W | 0;
      if (x < x0 || x >= x1) continue;
      const bulge = wave(waves, (x * 2) & 255, 3 * y - t * 42);
      pixels[i] = blend(pixels[i], bulge > 0.51 ? white : shade, Math.abs(bulge - 0.51) * 0.71);
    }
    for (const p of plumes) {
      if (!frame.visible(p.x - 3, p.top, 7, p.bottom - p.top)) continue;
      const progress = (p.phase + t * 1.12) % 1;
      const d = progress * (0.29 + progress * 0.71);
      const v = Math.round(p.top + (p.bottom - p.top) * d);
      const span = Math.floor((0.36 + d) * p.span);
      const u = p.x + p.drift * d;
      for (let n = 0; n < span; n++) {
        const a = Math.round((u - n * p.drift * 0.023) * 2), b = v - n;
        if (material[(a >> 1) + b * W] !== SURFACE.cascade) continue;
        frame.dot(a, b * 2, white, (1 - n / span) * 0.72);
        frame.dot(a, b * 2 + 1, white, (1 - n / span) * 0.72);
      }
    }
    for (const [cx, cy, r] of eddies) {
      if (!frame.visible(cx - 2 * r, cy - r, 4 * r, 3 * r)) continue;
      for (let n = 0; n < 3; n++) {
        const wave = (t * (r === 10 ? 0.56 : 0.42) + n / 3 + cx * 0.01) % 1;
        const width = r * (0.39 + wave), y = cy + wave * (r === 10 ? 15 : 24);
        for (const a of arcs) {
          if (a.gain < 0.4) continue;
          const u = Math.round((cx + a.x * width) * 2), v = Math.round((y + width * a.y) * 2);
          const k = (u >> 1) + (v >> 1) * W;
          if (material[k] !== SURFACE.water && material[k] !== SURFACE.foam) continue;
          const alpha = Math.sin(wave * Math.PI) * a.gain;
          frame.dot(u, v, white, alpha);
          frame.dot(u + 1, v, foamColor, alpha * 0.82);
        }
      }
    }
    for (const f of spray) {
      const duration = f.vy / 62, age = (t + duration * f.phase) % duration;
      const x = Math.round(f.x + age * f.vx), y = Math.round(f.y - age * (f.vy - 62 * age));
      if (y < 0 || y >= H) continue;
      const opacity = Math.sin(Math.PI * age / duration);
      for (let j = 0; j < f.size; j++) {
        const k = x + j + y * W;
        if (material[k] !== SURFACE.solid) pixels[k] = blend(pixels[k], white, opacity);
      }
    }
  };
}
