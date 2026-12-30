import { Ink, mix } from '../spring/pixels';
import { bridgeBox, deckY, rail } from './bridge';
import { waterWheel, wheelOrigin } from './mill';
import type { Scene } from './paint';
import type { FineFrame } from './fineFrame';
import { bridge, WIDTH } from './relief';

const ink = 0x362333, mane = 0x45232a;
const sun = 0xffb75e, linen = 0xffe6a5, brass = 0xe8903f;
const center = 42, level = 62;
type Road = (x: number) => number;

// 马背只略随坡度起伏，前后蹄各自落在桥板上。
export function horse(p: Ink, road: Road, phase: number) {
  const bay = 0x994328, coat = 0xe28138;
  const step = Math.sin(phase), bob = Math.round(Math.sin(phase * 2) * 0.72);
  const hip = road(53) - 18 + bob, shoulder = road(68) - 18 + bob;
  const back = (x: number) => Math.round(hip + (shoulder - hip) * (x - 53) / 15);
  function leg(x: number, near: boolean, front: boolean) {
    const a = phase + (front ? 1.55 : 0) + (near ? 0 : Math.PI);
    const lift = Math.max(0, Math.cos(a));
    const foot = x + Math.round(Math.sin(a) * 4) + (front ? 1 : -1);
    const ground = road(foot) + (near ? 3 : -2) - Math.round(4 * lift);
    const knee = Math.round((x + foot) * 0.5 + (front ? 1 : -1) * (1 + lift * 2));
    const y = back(x) + 3, bend = Math.round((y + ground) / 2) - 1;
    p.poly([[x - 3, y - 2], [x + 3, y], [knee + 1, bend + 1], [knee - 1, bend + 2]], near ? bay : mane);
    p.line(knee - 1, bend, foot - 1, ground - 2, ink);
    p.line(knee, bend, foot, ground - 2, near ? bay : ink);
    if (near) {
      p.line(x - 2, y, knee - 1, bend - 1, coat);
      p.rect(foot - 1, ground - 4, 2, 3, 0xffda99);
    }
    p.rect(foot - 1, ground - 1, 3, 2, ink);
    p.dot(foot + 2, ground, ink);
  }
  leg(55, false, false);
  leg(69, false, true);
  // 鬃尾、后臀与肩胛。
  for (let j = 0; j < 4; j++) {
    const y = hip - 4 + j;
    p.line(51, y, 46, y + 3, mane);
    p.line(46, y + 3, 43, y + 11 + step * 2, j === 0 ? bay : ink);
    p.line(43, y + 11 + step * 2, 40 + j, y + 12 + step * 2, mane);
  }
  for (let x = 49; x <= 71; x++) {
    const y = back(x), side = (x - 60) / 12;
    const r = Math.round(6 * Math.sqrt(1 - side * side)) + (Math.abs(side) > 0.38 ? 1 : 0);
    p.rect(x, y - r, 1, 2 * r + 1, mane);
    p.rect(x, y - r, 1, r + 3, bay);
    p.rect(x, y - r, 1, 3, coat);
  }
  p.oval(53, hip, 5, 6, bay);
  p.oval(53, hip - 3, 4, 3, coat);
  p.rect(51, hip - 6, 5, 1, sun);
  leg(52, true, false);
  leg(67, true, true);
  const h = shoulder - 13 + Math.round(step);
  p.poly([[62, shoulder - 4], [69, h - 1], [75, h - 2], [72, shoulder + 3], [67, shoulder + 6]], bay);
  p.poly([[61, shoulder - 4], [67, h], [73, h - 2], [68, h + 6], [65, shoulder + 1]], mane);
  p.line(66, h + 1, 61, shoulder - 5, linen);
  p.line(66, h + 1, 69, h - 1, linen);
  p.line(69, h - 6, 70, h - 3, sun);
  for (let j = 0; j < 3; j++) p.line(68 - j, h + 1 + j * 2, 63 - j, h + 5 + j * 2, ink);
  p.line(72, h + 6, 70, shoulder, sun);
  // 额星、双耳、缰绳与缀有铜扣的胸带。
  p.poly([[71, h + 1], [69, h - 6], [73, h - 2], [75, h - 6], [76, h + 1]], mane);
  p.poly([[69, h + 2], [71, h - 2], [76, h - 2], [83, h + 5], [81, h + 9], [74, h + 6], [71, h + 6]], mane);
  p.poly([[70, h], [75, h - 1], [82, h + 5], [79, h + 7], [71, h + 4]], coat);
  p.line(75, h - 1, 81, h + 5, linen);
  p.rect(74, h + 1, 2, 2, ink);
  p.rect(80, h + 5, 3, 3, 0x673239);
  p.line(80, h + 4, 78, h + 7, sun);
  p.line(72, h - 1, 73, h + 5, 0x273046);
  p.line(73, h + 5, 79, h + 6, ink);
  p.dot(73, h + 4, linen);
  p.line(73, h + 5, 58, back(58), mane);
  p.line(58, back(58), 30, road(21) - 24, mane);
  for (let x = 56; x <= 64; x++) {
    const y = back(x);
    p.rect(x, y - 7, 1, 11, 0x242840);
    p.rect(x, y - 6, 1, 8, 0x256064);
    p.dot(x, y - 7, sun);
    p.dot(x, y + 2, brass);
  }
  p.rect(59, back(59) - 5, 3, 5, 0xe44225);
  p.dot(60, back(60) - 3, linen);
  p.line(67, shoulder - 7, 71, shoulder + 1, ink);
  p.line(66, shoulder - 7, 70, shoulder + 1, 0xd72723);
  p.rect(68, shoulder - 4, 2, 2, sun);
  p.line(26, road(21) - 12, 67, shoulder + 3, ink);
  p.line(26, road(21) - 13, 67, shoulder + 2, brass);
  p.rect(61, back(61) + 1, 2, 3, 0x66392f);
}

// 车篷沿横弓起拱，向阳面用暖麻色，背光面用靛色衬布收边。
export function wagon(p: Ink, base: number, phase: number) {
  const y = base - 14;
  p.rect(4, y - 6, 33, 10, ink);
  for (let i = 0; i < 3; i++) {
    p.rect(6, y - 5 + i * 3, 28, 2, 0x924023);
    p.rect(6, y - 5 + i * 3, 26 - i * 6, 1, 0xd47536);
  }
  p.rect(5, y - 7, 29, 2, 0x472834);
  p.rect(5, y - 7, 28, 1, sun);
  for (const x of [7, 29]) {
    p.rect(x, y - 6, 2, 9, mane);
    p.dot(x, y - 5, sun);
    p.dot(x, y + 1, brass);
  }
  const top = y - 24;
  p.oval(28, top + 9, 8, 9, ink);
  p.rect(26, top + 10, 11, 7, ink);
  p.oval(29, top + 9, 6, 7, 0xb26232);
  p.rect(24, top + 9, 12, 8, 0x773329);
  p.oval(29, top + 11, 5, 7, 0x392638);
  p.rect(24, top + 10, 10, 6, 0x392638);
  for (let i = 0; i < 17; i++) {
    const x = Math.round(10 - Math.sqrt(81 - (Math.min(i, 9) - 9) ** 2) * 0.68);
    const cloth = [0xb4784c, 0xffdc92, 0xfff5c1, 0xfff3bc, 0xffe4a1, 0xffe4a1, 0xf2bf77,
      0xe6a761, 0xd78847, 0xbd713b, 0x90503a, 0xffbc64, 0x244254, 0x205065, 0x254357, 0x18253e, 0x482a35][i];
    p.rect(x - 1, top + i, 19, 1, ink);
    p.rect(x, top + i, 18, 1, cloth);
    for (const k of [2, 10, 17]) {
      p.dot(x + k, top + i, i < 5 ? 0xc57639 : 0x6c372e);
      if (i < 10) p.dot(x + k - 1, top + i, linen);
    }
  }
  for (const x of [4, 13, 21]) {
    p.rect(x, y - 8, 2, 3, 0xc32b23);
    p.dot(x, y - 9, sun);
  }
  // 车把式戴斗笠，灯笼悬在车辕外侧。
  p.rect(31, y - 11, 5, 6, 0x265758);
  p.rect(32, y - 15, 4, 5, 0xd68a45);
  p.rect(30, y - 15, 3, 5, mane);
  p.poly([[27, y - 14], [33, y - 19], [40, y - 14]], 0xd78032);
  p.line(28, y - 15, 33, y - 19, linen);
  p.rect(28, y - 14, 12, 1, 0x6d3726);
  p.line(34, y - 10, 39, y - 8, 0x3c7374);
  p.rect(34, y - 8, 6, 3, ink);
  p.rect(37, y - 11, 1, 6, mane);
  p.rect(35, y - 5, 5, 7, 0x7f2121);
  p.rect(36, y - 4, 3, 5, 0xff6830);
  p.rect(37, y - 4, 1, 4, linen);
  const cy = base - 6;
  for (let k = 0; k < 8; k++) {
    const angle = k * Math.PI / 4 + phase;
    const dx = Math.cos(angle) * 7, dy = Math.sin(angle) * 8;
    p.line(20, cy, 20 + dx, cy + dy, ink);
    p.line(19, cy, 19 + dx, cy + dy, 0xc47b39);
  }
  for (let i = 0; i < 72; i++) {
    const a = i * Math.PI / 36;
    for (let r = 7; r < 10; r += 0.5) {
      const c = r < 7.6 || r > 9 ? ink : Math.sin(a + 0.6) > 0 ? 0x985233 : 0xffbd59;
      p.dot(19 + Math.cos(a) * r * 0.9, cy + Math.sin(a) * r, c);
    }
  }
  p.oval(19, cy, 3, 3, mane);
  p.oval(18, cy, 2, 2, brass);
  p.dot(17, cy - 1, linen);
}

// 彩绘底稿和实时河谷共用同一组前景。前栏只作遮罩，避免把灯影盖回车上。
function bridgeMask(scene: Scene) {
  const front = rail('near');
  const x0 = bridge.left - 80, w = bridge.right - bridge.left + 161;
  const mask = new Uint8Array(bridgeBox.h * w);
  for (let j = 0; j < bridgeBox.h; j++) {
    for (let i = 0; i < w; i++) {
      const x = i + x0, y = j + bridgeBox.y, u = x - bridgeBox.x;
      const railing = u >= 0 && u < front.width && front.data[j * front.width + u];
      const nearTree = (x < bridge.left || x > bridge.right) && scene.land.depth[y * WIDTH + x] > bridge.axis(x) + 12;
      if (railing || nearTree) mask[j * w + i] = 1;
    }
  }
  return (x: number, y: number) => mask[(y - bridgeBox.y) * w + x - x0];
}

function nightInk(c: number, warmth: number) {
  const r = c >> 16, g = (c >> 8) & 255, b = c & 255;
  const cool = ((10 + r * 0.28) << 16) | ((15 + g * 0.42) << 8) | (39 + b * 0.49);
  return mix(cool, mix(c, 0xff8d32, 0.25), warmth);
}

function swapRB(c: number) {
  return ((c & 255) << 16) | (c & 0xff00) | ((c >>> 16) & 255);
}

export function makeActors(scene: Scene, night: boolean, output?: FineFrame) {
  const { wheels } = scene, occluded = bridgeMask(scene);
  const cart = new Ink(88, 96);
  const shadow = new Uint8Array((cart.width + 64) * 16);
  const frames = Array.from({ length: 16 }, (_, k) => {
    const wheel = waterWheel(k * Math.PI / 96);
    const p = output ? wheel.paper : wheel.resolve();
    if (night) p.data.forEach((c, i) => {
      if (!c) return;
      // 栈桥灯从右上方斜照，浸水的叶片与水珠仍映出冷月色。
      const x = (i % p.width) / (output ? 2 : 1), y = Math.floor(i / p.width) / (output ? 2 : 1);
      const warmth = Math.max(0, 1 - Math.hypot(x - 58, y - 7) / 50);
      const paint = (c & 255) > 128 ? mix(c & 0xffffff, 0x156795, 0.57) : nightInk(c & 0xffffff, warmth);
      p.data[i] = paint | 0xff000000;
    });
    return p;
  });
  const format = (c: number) => output ? swapRB(c) : c;
  return (dst: Uint32Array, time: number, foreground?: Uint8Array, showCart = true) => {
    const frame = frames[Math.floor(time * 14) % frames.length];
    for (const [x, y] of wheels) {
      if (output && !output.visible(x - wheelOrigin[0], y - wheelOrigin[1], frame.width / 2, frame.height / 2)) continue;
      const start = (y - wheelOrigin[1]) * WIDTH + x - wheelOrigin[0];
      for (let i = 0; i < frame.data.length; i++) {
        if (!frame.data[i]) continue;
        const dx = i % frame.width, dy = Math.floor(i / frame.width);
        const color = format(frame.data[i]) | 0xff000000;
        if (output) output.dot((x - wheelOrigin[0]) * 2 + dx, (y - wheelOrigin[1]) * 2 + dy, color);
        else dst[start + dx + dy * WIDTH] = color;
      }
    }
    if (!showCart) return;
    const t = (time / 28 + 0.248) % 1;
    const face = t < 0.5 ? 1 : -1;
    const distance = (bridge.right - bridge.left + 48) * (t < 0.5 ? t : 1 - t) * 2;
    const cx = bridge.left - 24 + Math.round(distance), cy = deckY(cx);
    if (output && !output.visible(cx - 90, cy - 90, 180, 138)) return;
    const world = (x: number) => cx + face * (x - center);
    const road: Road = x => level + deckY(world(x)) - cy;
    const base = road(19);
    cart.data.fill(0);
    horse(cart, road, distance * face * Math.PI / 11);
    wagon(cart, base, distance * face / 9);
    // 把篷顶和马身的轮廓投到弧形桥面上。投影沿世界坐标向东，不随车头翻转。
    if (!night) {
      shadow.fill(0);
      for (let x = 0; x < cart.width; x++) {
        const ground = road(x);
        for (let y = 0; y < ground; y++) {
          if (!cart.data[y * cart.width + x]) continue;
          const h = ground - y;
          const sx = 32 + x + face * Math.round(h * 0.66), sy = Math.round(h * 0.25);
          if (sy < 15) shadow.fill(1, sx * 16 + sy, sx * 16 + sy + 2);
        }
      }
      for (let x = -32; x < cart.width + 32; x++) {
        const u = world(x), y = deckY(u);
        for (let dy = 0; dy < 16; dy++) {
          if (!shadow[(32 + x) * 16 + dy] || occluded(u, y + dy)) continue;
          const i = (y + dy) * WIDTH + u;
          if (foreground?.[i]) continue;
          dst[i] = mix(dst[i] & 0xffffff, format(0x291c39), 0.41) | 0xff000000;
        }
      }
    }
    for (let x = 0; x < cart.width; x++) {
      const u = world(x), ground = road(x);
      const span = x < 37 ? 17 : 14, offset = x < 37 ? x - 20 : x - 60;
      const r = 6 * Math.sqrt(Math.max(0, 1 - (offset / span) ** 2));
      for (let y = 0; y < cart.height; y++) {
        const v = cy + y - level;
        if (occluded(u, v)) continue;
        const k = v * WIDTH + u, c = cart.data[y * cart.width + x];
        if (foreground?.[k]) continue;
        const contact = Math.abs(y - ground - 2) < r;
        const warmth = night ? Math.max(0, 1 - Math.hypot(x - 37, y - base + 16) / 27) ** 2 : 0;
        if (!c && !contact && !warmth) continue;
        let paint = c ? c & 0xffffff : format(dst[k] & 0xffffff);
        if (!c && contact) paint = mix(paint, 0x201936, 0.46);
        if (night) {
          if (c) {
            const spacing = (bridge.right - bridge.left) / 3;
            const pool = Math.max(0, 1 - Math.abs((u - bridge.left + spacing * 1.5) % spacing - spacing / 2) / 36);
            paint = nightInk(paint, 0.22 + warmth + pool * 0.29);
          }
          if (warmth) paint = mix(paint, warmth > 0.83 ? 0xffed98 : 0xff8024, warmth * (c ? 0.8 : 0.46));
        } else if (c && !cart.data[(y - 1) * cart.width + x - face] && y < ground - 13) {
          paint = mix(paint, 0xffdf85, 0.44);
        }
        dst[k] = format(paint) | 0xff000000;
      }
    }
  };
}
