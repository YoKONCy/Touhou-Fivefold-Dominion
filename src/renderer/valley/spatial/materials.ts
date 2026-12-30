import { Ink, mix, randomStream, wash } from '../../spring/pixels';
import { bark, blossom, cream, front, glaze, gold, ink, red, tileSets } from '../architecture';
import { FineInk } from '../fineInk';
import { type PaintBox } from './mesh';

export function shingles(box: PaintBox, style: number, wide: boolean, snowy: boolean) {
  return box.get('瓦.' + [style, wide, snowy], () => {
    const palette = tileSets[style], p = new Ink(wide ? 256 : 128, 80);
    for (let y = 0; y < p.height; y++) {
      for (let x = 0; x < p.width; x++) {
        const noise = wash(x / 3, y / 3);
        const base = 0.4 + wash(x >> 3, y >> 3) * 0.14 - 0.12 * y / p.height;
        const rib = x % 8, row = y % 8;
        let c = glaze(palette, rib, row, base + noise * 0.065);
        if (rib === 0 && row === 0) c = palette[0];
        if (rib === 2 && row === 1) c = palette[4];
        if (style === 3) {
          const straw = wash(x / 1.8, y / 28) * 0.35;
          c = mix(0x41273a, 0xf3b74f, base + straw + 0.17 * (noise - 0.5) - (y % 20 < 2 ? 0.3 : 0));
        }
        if (snowy && wash(x / 29, y / 9) + 0.13 * noise > 0.28 + 0.45 * y / p.height) {
          c = mix(0x92a6ce, 0xfff4dd, Math.max(0, 0.39 + noise * 0.4 - rib * 0.031));
        }
        if (y > 75) c = y === 76 ? palette[0] : rib === 0 ? ink : rib < 4 ? palette[3] : palette[1];
        p.dot(x, y, c);
      }
    }
    return p;
  });
}

export function boards(box: PaintBox, dark = false) {
  return box.get('木.' + dark, () => {
    const p = new Ink(96, 64), rand = randomStream(7345);
    for (let y = 0; y < 64; y += 8) {
      const base = rand() * 0.26 + (dark ? 0.21 : 0.42);
      for (let x = 0; x < 96; x++) {
        for (let b = 0; b < 8; b++) {
          const d = b === 0 ? -0.35 : b === 1 ? 0.21 : b === 7 ? -0.12 : 0;
          p.dot(x, y + b, mix(0x3c1b32, 0xf8b15c, base + d + (wash(x / 16, (y + b) / 1.3) - 0.5) * 0.22));
        }
      }
      for (const x of [3, 92]) {
        p.rect(x, y + 3, 2, 2, 0x391d32);
        p.dot(x, y + 3, 0xffca72);
      }
    }
    return p;
  });
}

export function stones(box: PaintBox, light = false) {
  return box.get('砌.' + light, () => {
    const p = new Ink(128, 64), rand = randomStream(23781);
    p.rect(0, 0, 128, 64, 0x29273e);
    for (let y = 0; y < 64; y += 8) {
      for (let x = -Math.floor(rand() * 16); x < 128;) {
        const w = 11 + Math.floor(rand() * 13);
        const c = mix(0x39334e, 0xc79379, rand() * 0.42 + (light ? 0.38 : 0.08));
        p.rect(x + 1, y, w - 1, 7, c);
        p.rect(x + 2, y, w - 3, 1, mix(c, 0xffd598, 0.45));
        p.rect(x + 1, y + 1, 1, 5, mix(c, 0xc7b6ab, 0.21));
        p.rect(x + 1, y + 6, w - 2, 1, mix(c, ink, 0.41));
        for (let i = 0; i < 5; i++) p.dot(x + rand() * (w - 3) + 1, y + 2 + rand() * 3, mix(c, ink, rand() * 0.34));
        x += w;
      }
    }
    return p;
  });
}

export function facade(box: PaintBox, width: number, height: number, style: 'white' | 'vermilion' | 'timber') {
  const r = Math.max(9, Math.round(width / 2)), h = Math.ceil(height);
  return box.get('间.' + [r, h, style], () => {
    const p = new FineInk(r * 2 + 1, h);
    front(p, r, h, r, h, style === 'white');
    if (style === 'timber') {
      const rand = randomStream(r + 154);
      p.rect(0, 0, 2 * r + 1, h, 0x312037);
      const count = Math.max(2, Math.round(r / 6));
      for (let k = 0; k < count; k++) {
        const x = Math.round(k * 2 * r / count), w = Math.round((k + 1) * 2 * r / count) - x;
        for (let i = 1; i < h - 2; i += 2) {
          p.rect(x + 1, i, w - 1, 1.5, mix(0x562537, 0xef8940, 0.2 + i / h * 0.21 + rand() * 0.17));
        }
        p.rect(x + 2, 5, w - 4, h - 11, ink);
        for (let i = 3; i < w - 3; i += 2) {
          p.rect(x + i, 6, 1.5, h - 13, 0xf37325);
          p.rect(x + i, 7, 1.5, (h - 12) * 0.51, 0xffcf60);
        }
        p.rect(x + 1, h / 2, w - 2, 0.5, bark);
        p.rect(x + 1, h - 6, w - 2, 1, 0xe98a42);
        p.rect(x, 2, 1, h - 2, 0x9c462f);
      }
    }
    return p.paper;
  });
}

// 后墙按开间铺板，格扇留出暗间，窗纸的暖色仍走昼夜发光材质。
export function rearWall(box: PaintBox, width: number, height: number, grand: boolean, shrine: boolean) {
  const w = Math.round(width * 2), h = Math.round(height * 2);
  return box.get('后轩.' + [w, h, grand, shrine], () => {
    const p = new Ink(w, h), rand = randomStream(w + h * 31);
    const count = Math.max(2, Math.round(width / (grand ? 14 : 10)));
    const frame = grand ? 0x81303a : 0x50303b;
    p.rect(0, 0, w, h, ink);
    const high = Math.round(h * 0.24), low = Math.round(h * 0.67);
    for (let k = 0; k < count; k++) {
      const a = Math.round(k * w / count), b = Math.round((k + 1) * w / count);
      const shutter = grand ? k % 4 === 0 : k === 0 || (k > 1 && k % 3 === 1);
      for (let y = 1; y < h - 1; y++) {
        const wash = Math.min(1, y * 3 / h);
        const tone = grand ? mix(0x604152, shrine ? 0xc65639 : 0xe7ceb0, 0.43 + wash * 0.45)
          : mix(0x392334, 0xb46138, 0.32 + wash * 0.25);
        p.rect(a + 1, y, b - a - 2, 1, mix(tone, ink, y % 4 || grand ? rand() * 0.09 : 0.52));
      }
      p.rect(a, 0, 3, h, frame);
      p.rect(a + 1, 4, 1, h - 6, grand ? 0xb75439 : 0x945739);
      p.rect(a + 4, high - 1, b - a - 6, low - high + 3, ink);
      if (shutter) {
        for (let y = high; y < low; y += 3) {
          p.rect(a + 5, y, b - a - 8, 2, y % 2 ? 0x753b37 : 0x864737);
          p.rect(a + 5, y, b - a - 8, 1, 0xb5613a);
        }
      } else {
        for (let u = a + 6; u < b - 4; u += 3) {
          p.rect(u, high, 2, low - high, 0xee7c33);
          p.rect(u, high + 1, 2, Math.floor((low - high) * 0.58), 0xffca68);
        }
        p.rect(a + 4, Math.round((high + low) / 2), b - a - 6, 1, frame);
        p.rect(Math.floor((a + b) / 2), high, 2, low - high, bark);
      }
      p.rect(a + 3, low + 2, b - a - 3, 1, 0xbb7247);
      for (let u = a + 4; u < b; u += 4) p.rect(u, low + 4, 3, h - low - 5, frame);
    }
    p.rect(0, 0, w, 5, bark);
    p.rect(0, high - 4, w, 2, frame);
    p.rect(0, h - 4, w, 4, ink);
    p.rect(0, h - 4, w, 1, 0xb15a38);
    return p;
  });
}

export function banner(box: PaintBox, color = red, long = false) {
  return box.get('纹.' + [color, long], () => {
    const w = 28, h = long ? 64 : 29;
    const p = new Ink(w, h);
    p.rect(0, 0, w, h - 2, ink);
    for (let x = 1; x < w - 1; x++) {
      const y = h - 3 - Math.floor(2 * Math.sin(x * Math.PI / 28));
      p.rect(x, 1, 1, y, mix(color, bark, Math.sin(x * 0.43) * 0.2 + 0.23));
      p.dot(x, y - 3, gold);
    }
    p.rect(2, 3, 24, 1, gold);
    p.rect(2, 2, 1, h - 7, gold);
    p.rect(w - 3, 2, 1, h - 7, gold);
    blossom(p, 14, long ? 22 : 14, cream);
    if (long) {
      p.rect(7, 38, 14, 2, gold);
      p.rect(10, 42, 8, 1, cream);
      p.oval(14, 49, 2, 2, cream);
    }
    return p;
  });
}
