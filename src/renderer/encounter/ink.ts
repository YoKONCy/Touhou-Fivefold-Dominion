import { Ink, clamp, mix, ramp, wash } from '../spring/pixels';
import { cedar, maple } from '../valley/woods';

export function stamp(p: Ink, layer: Ink, x = 0, y = 0, haze = 0, fade = 0) {
  x = Math.round(x);
  y = Math.round(y);
  for (let v = Math.max(-y, 0); v < Math.min(layer.height, p.height - y); v++) {
    for (let u = Math.max(-x, 0); u < Math.min(layer.width, p.width - x); u++) {
      const c = layer.data[v * layer.width + u];
      if (!(c >>> 24)) continue;
      p.dot(x + u, y + v, fade ? mix(c & 0xffffff, haze, fade) : c);
    }
  }
}

// 叶缘保留颜色差异，暗处微偏紫，越接近月光的地方越偏青。
const moonPalette = [0x100f24, 0x1f203e, 0x273956, 0x38607a, 0x65859d, 0xb3dddb];
export function moonlight(c: number) {
  const r = c >> 16, g = (c >> 8) & 255, b = c & 255;
  const luminance = (r * 0.29 + g * 0.53 + b * 0.18) / 255;
  const color = ramp(moonPalette, luminance);
  const red = clamp((r - Math.max(b, g)) / 173);
  return mix(color, mix(0x402040, 0xca6573, luminance), red * 0.76);
}

export function dim(p: Ink) {
  for (let k = 0; k < p.data.length; k++) {
    const c = p.data[k];
    if (c >>> 24) p.data[k] = 0xff000000 | moonlight(c & 0xffffff);
  }
  return p;
}

export function tree(p: Ink, x: number, y: number, size: number, variety: number, seed: number, fog = 0, fade = 0) {
  const art = (variety >= 4 ? cedar : maple)(Math.round(size), variety, seed, false, 1).p;
  stamp(p, art, x - (art.width - 1) / 2, y - art.height + 2, fog, fade);
}

export function lightPool(p: Ink, x: number, y: number, w: number, h: number, color: number, light: number) {
  for (let j = -h; j <= h; j++) {
    for (let i = -w; i <= w; i++) {
      const f = 1 - (i / w) ** 2 - (j / h) ** 2;
      if (f > 0) p.dot(x + i, y + j, mix(p.at(x + i, y + j), color, f * f * light));
    }
  }
}

// 裂隙进入山体时有长短断续，石顶保留一线冷光和零星草苔。
export function bluff(p: Ink, left: number, right: number, start: number, bottom: number, phase: number, cold: boolean) {
  const seams = [0x26213c, 0x413750, 0x615267, 0x827982, 0xbba497];
  for (let x = left; x <= right; x++) {
    const hill = wash((x + phase) / 42, 9) * 25 + wash(x / 8, phase) * 4;
    const top = Math.round(start - hill + 0.032 * (x - left));
    for (let y = top; y <= bottom; y++) {
      const v = (y - top) / (bottom - top);
      const cut = (x + y * 0.21 + 8 * wash(x / 13, y / 12)) / 13;
      const slate = wash(cut, phase) * 0.55 + wash(cut * 3, Math.floor(y / 13)) * 0.22 +
        wash(x / 7, y / 3) * 0.19 - v * 0.26;
      const fault = wash(x / 28 + phase, y / 3.4);
      let c = ramp(seams, Math.floor(slate * 9) / 9);
      if (fault < 0.19) c = mix(c, 0x1d223a, 0.6);
      if (y - top < 3 + wash(x * 0.6, phase) * 6) c = mix(c, cold ? 0xbfd0dd : 0x94a04c, 1 - (y - top) / 11);
      p.dot(x, y, c);
    }
  }
}
