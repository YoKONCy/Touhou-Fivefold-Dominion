import { FineInk } from './fineInk';
import { mix } from '../spring/pixels';
import { lattice } from './street';
import { lantern } from './bridge';
import type { Scene } from './paint';
import { seed } from './relief';

const outline = 0x251e2c, wood = 0x683738, copper = 0xb25d31, amber = 0xffbc57;

/** 废矿口的石砌拱顶、井架、卷扬与出矿用的窄轨。 */
export function mineHead() {
  const p = new FineInk(196, 172), rand = seed(993);
  function post(x: number, y: number, w: number, h: number) {
    p.rect(x, y, w, h, outline);
    p.rect(x + 1, y + 1, w - 2, h - 2, wood);
    p.rect(x + 1, y + 1, w > h ? w - 2 : 1, w > h ? 1 : h - 2, copper);
  }
  for (let j = 0; j < 19; j++) {
    const w = Math.floor(rand() * 11 + 6), u = rand() * 112 + 20;
    const y = 88 + rand() * 14;
    p.oval(u, y, w, w * 0.6, 0x40384a);
    p.poly([[u - w, y], [u, y - w], [u + w, y - 3], [u, y + 2]], 0x6c5e64);
    p.line(u - w, y, u, y - w, 0xd49b61);
  }
  // 左侧是半埋在岩壁里的储矿棚。
  post(14, 65, 48, 34);
  for (let u = 17; u < 60; u += 6) post(u, 64, 5, 33);
  p.poly([[5, 66], [18, 48], [50, 47], [69, 66]], outline);
  for (let i = 0; i < 36; i++) {
    const v = i * 0.5, w = 17 + 0.83 * v;
    for (let u = -w; u < w; u += 0.5) {
      const seam = Math.floor(u * 22 / w + 32) % 4;
      const c = [0x40263c, 0x874133, 0xac6037, 0xc37a47][seam];
      p.rect(36 + u, 48 + v, 0.5, 0.5, i % 9 === 8 ? 0x462939 : i % 9 === 0 ? mix(c, amber, 0.49) : c);
    }
  }
  post(15, 45, 42, 4);
  post(5, 65, 63, 4);
  for (let x = 10; x < 67; x += 6) {
    p.rect(x - 1, 68, 3, 2, outline);
    p.rect(x - 0.5, 68, 2, 1, 0xf39b52);
  }
  lattice(p, 25, 76, 6, 9);
  lattice(p, 41, 76, 6, 9);
  for (const x of [16, 32, 48]) {
    p.rect(x - 1, 68, 2.5, 29, outline);
    p.rect(x - 0.5, 69, 1, 26, 0xb4582d);
    p.rect(x - 1.5, 89, 3.5, 2, 0x3f3c50);
    p.dot(x - 1, 89, amber);
  }
  // 一对向内收的井架。
  for (const s of [-1, 1]) {
    for (let j = 0; j < 101; j++) {
      const u = 143 + s * (11 + j * 0.095);
      p.rect(u - 3, j + 5, 6, 1, outline);
      p.rect(u - 2, j + 5, 3, 1, copper);
    }
    for (let i = 0; i < 5; i++) {
      const y = 17 + i * 17;
      const t = 11 + i * 1.7;
      for (let d = 0; d < 4; d++) p.line(143 - s * t, y + d, 143 + s * t, y + 17 + d, d ? wood : copper);
      post(140 - t, y, 6 + 2 * t, 5);
    }
  }
  post(117, 5, 78, 7);
  p.rect(121, 4, 72, 1, amber);
  p.line(189, 12, 189, 54, outline);
  p.line(186, 12, 186, 54, outline);
  // 索轮、链扣和半空中的吊斗。井架的木料沿着受力方向收束。
  for (let j = 0; j < 4; j++) p.line(160, 28 + j, 185, 9 + j, j === 0 ? 0xc98644 : wood);
  for (let j = 0; j < 6; j++) {
    const y = 12 + j * 6;
    p.rect(186, y, 1, 3, 0xa87952);
    p.rect(189, y + 1, 1, 2, 0x725446);
  }
  p.oval(187, 9, 5, 5, outline);
  p.oval(187, 9, 3, 3, 0xb26c3a);
  p.oval(187, 9, 1, 1, outline);
  p.line(187, 44, 178, 53, outline);
  p.line(187, 44, 194, 53, outline);
  p.poly([[177, 52], [195, 52], [193, 64], [181, 64]], outline);
  for (let i = 0; i < 3; i++) p.rect(180 + i, 54 + i * 3, 14 - i * 2, 2, i === 0 ? 0x9e5841 : wood);
  p.rect(177, 52, 18, 1, 0xffb55d);
  p.rect(186, 53, 2, 10, 0x342c3a);
  p.dot(186, 54, 0xeda15b);
  for (const r of [13, 11, 9]) p.oval(143, 16, r, r, r === 11 ? copper : outline);
  for (let j = 0; j < 8; j++) {
    const a = j * Math.PI / 4 + 0.19;
    p.line(143, 16, 143 + Math.cos(a) * 10, 16 + Math.sin(a) * 10, 0xbd6a32);
    p.dot(143 + Math.cos(a) * 11, 16 + Math.sin(a) * 11, 0xe3a151);
  }
  p.oval(143, 16, 4, 4, wood);
  p.oval(142, 15, 2, 2, amber);
  for (const s of [-1, 1]) {
    for (let j = 0; j < 5; j++) {
      const u = 143 + s * (11 + j * 1.7), v = 17 + j * 17;
      p.rect(u - 3, v - 1, 7, 5, 0x3e3242);
      p.rect(u - 3, v - 1, 6, 1, 0xa37958);
      p.dot(u, v + 1, 0xd79558);
    }
  }
  p.line(143, 4, 85, 46, outline);
  p.line(142, 6, 85, 48, outline);
  // 井架下的绞车与横向绕绳。
  post(126, 86, 35, 16);
  for (let x = 131; x < 155; x++) {
    p.rect(x, 84, 1, 15, x % 2 ? 0x9e5b3c : 0x663533);
    p.rect(x, 86, 1, 4, x % 2 ? 0xf2ad5c : 0xbc7447);
  }
  for (const x of [130, 155]) {
    p.rect(x - 2, 82, 4, 19, outline);
    p.rect(x - 2, 83, 2, 14, 0x586078);
    p.oval(x, 91, 3.5, 3.5, outline);
    p.oval(x, 91, 2, 2, copper);
    p.dot(x - 1, 90, amber);
  }
  for (const x of [137, 149]) {
    p.line(x, 27, x + 2, 84, outline);
    p.line(x + 0.5, 27, x + 2.5, 84, 0xc68641);
  }
  // 洞内的轨道只保留极暗的反光。
  p.oval(86, 73, 38, 35, outline);
  p.rect(48, 70, 77, 34, outline);
  for (let ry = 24; ry < 36; ry++) {
    for (let j = 0; j < 120; j++) {
      const a = j * Math.PI / 120;
      const tint = (j % 11 === 0 || ry === 24) ? outline : mix(0x403749, 0xc2946b, 0.18 + rand() * 0.25 + j / 325);
      p.dot(86 + Math.cos(a) * ry, 73 - Math.sin(a) * ry, tint);
    }
  }
  p.rect(62, 68, 49, 35, 0x1c1826);
  p.rect(67, 74, 39, 28, 0x0f1021);
  for (const s of [-1, 1]) {
    for (let n = 0; n < 4; n++) {
      const d = 5 + n * 3.5, a = 86 + s * d, y = 83 - 3 * n;
      p.rect(a - 1, y, 2, 8 + 4 * n, mix(0x201828, 0x71322e, n / 4));
      p.rect(Math.min(a, 86), y, d, 1.5, 0x382134);
      p.line(a, y + 4, a - 4 * s, y, copper);
      p.rect(a - s * 1.5, y + 6, 1, 2, n % 2 ? 0xf58435 : 0xb34b26);
    }
    p.line(86 + s * 3, 90, 86 + s * 11, 102, 0x71363b);
    p.line(86 + s * 4, 90, 86 + s * 12, 102, 0xd28146);
  }
  for (const u of [53, 116]) {
    post(u - 5, 65, 11, 41);
    for (const y of [76, 96]) p.rect(u - 6, y, 13, 4, 0x333043);
    lantern(p, u, 101, 16);
  }
  post(40, 62, 93, 10);
  p.rect(72, 57, 28, 16, outline);
  p.rect(74, 59, 24, 12, 0x803f24);
  for (const s of [-1, 1]) {
    p.line(86 - s * 5, 69, 86 + s * 4, 61, amber);
    p.line(86 + s, 60, 86 + s * 6, 63, amber);
  }
  // 潮湿的缝隙长出苔藓，岩拱外圈压着几簇垂下的藤。
  for (let j = 0; j < 90; j++) {
    const angle = Math.PI * rand(), radius = 33 + 5 * rand();
    const x = 86 + Math.cos(angle) * radius, y = 73 - Math.sin(angle) * radius;
    if (y > 60 || x > 81 && x < 93) continue;
    p.rect(x, y, rand() * 5, 2, 0x48412f);
    p.rect(x, y - 1, rand() * 4, 1, rand() > 0.5 ? 0x989132 : 0xb69d45);
    if (rand() > 0.84) p.line(x, y, x + 1, y + rand() * 7, 0x837234);
  }
  for (const x of [54, 80, 101, 119]) {
    p.rect(x, 62, 4, 10, 0x372b37);
    p.rect(x, 62, 4, 1, 0xb48250);
    p.dot(x + 1, 65, 0xe59446);
  }
  for (const d of [-1, 1]) {
    const x = 86 + d * 19;
    p.rect(x - 2, 73, 4, 30, 0x402834);
    p.rect(x, 73, 1, 29, 0x77402a);
    p.line(x, 82, x - d * 10, 72, 0x673b2b);
    p.line(x, 83, x - d * 10, 73, 0x3a2330);
    p.rect(x - d * 3, 82, 2, 3, 0xbe4523);
    p.dot(x - d * 3, 83, 0xffba56);
  }
  // 原石沿裂面露出蓝铜矿脉，近处的铆钉与轨道压住矿堆底边。
  for (const [a, y] of [[30, 103], [119, 108], [158, 111]]) {
    p.oval(a, y, 13, 3, outline);
    for (let n = 0; n < 13; n++) {
      const x = a + rand() * 20 - 10, v = y - (13 - n) * 0.46;
      p.poly([[x - 4, v], [x - 1, v - 4], [x + 3, v - 2], [x + 4, v + 1], [x, v + 2]], 0x32314c);
      p.poly([[x - 4, v], [x - 1, v - 4], [x + 2, v - 3], [x, v - 1]], 0x61708d);
      if (n % 2) {
        p.line(x - 2, v, x, v - 3, 0x48d1bf);
        p.rect(x - 1, v - 2.5, 1, 0.5, 0xd4ffc0);
      }
    }
  }
  return p;
}

export function mine(scene: Scene) {
  const p = mineHead();
  const base = scene.land.ground(302, 362);
  for (const u of [53, 116]) scene.lamps.push({ x: 302 + u - 86, y: base - 21, size: 27 });
  // 枕木从洞内暗部逐渐露出，地上的碎石不参与井架投影。
  scene.shade(304, 362, 84, 16, 0.65);
  scene.place(p, 302, 379, 86, 102, false, base);
  const yard = mineRail();
  lantern(yard, 159, 135, 10);
  scene.lamps.push({ x: 375, y: base + 20, size: 17 });
  scene.place(yard, 302, 435, 86, 0, false, base - 102);
}

// 沿平面弧长布置枕木，再把纵深压缩到地面。正偏距指向弯道外侧。
function mineRail() {
  const p = new FineInk(204, 174), rand = seed(522), radius = 74;
  const end = radius * Math.PI / 2;
  function track(s: number, offset: number, lift = 0): [number, number] {
    const angle = Math.min(end, Math.max(0, s)) / radius;
    return [86 + radius - (radius + offset) * Math.cos(angle) + Math.max(0, s - end),
      102 + 0.61 * ((radius + offset) * Math.sin(angle) + Math.min(0, s)) - lift];
  }
  // 碎石路基的两侧渗入泥土、草籽和枫叶。
  for (let s = -16; s <= 141; s += 0.55) {
    for (let d = -16; d <= 16; d += 0.65) {
      if (Math.abs(d) > 9 + rand() * 8 || s + rand() * 5 > 143) continue;
      const [x, y] = track(s, d);
      const tint = mix(0x51404a, 0xbd935e, 0.1 + rand() * 0.72);
      p.dot(x, y, mix(0x101322, tint, (s + 12) / 26));
      if (s > 7 && rand() < 0.072) p.rect(x, y, rand() * 2, 1, rand() < 0.4 ? 0xdbb16f : 0x605256);
    }
  }
  for (let s = -10; s < 139; s += 7.6) {
    const length = 9.6 + rand() * 1.6;
    for (let j = 2; j >= -1; j--) {
      const a = track(s + j, -length), b = track(s + j, length);
      const c = [0xcb8b53, 0x815035, 0x563335, 0x493540][j + 1];
      p.line(...a, ...b, mix(0x171423, c, (s + 8) / 31));
    }
    for (const d of [-8, 8]) p.dot(...track(s, d), 0x443540);
  }
  for (const d of [-6, 6]) {
    for (let s = -16; s < 137; s += 0.45) {
      const shine = 0.4 + 0.3 * Math.sin(s * 0.22) + 0.22 * rand();
      const light = (s + 15) / 32;
      p.dot(...track(s, d + 1.2, -1), mix(0x181222, 0x603b35, light));
      p.dot(...track(s, d, 0), mix(0x181222, 0x382b35, light));
      p.dot(...track(s, d, 1), mix(0x1e1c2d, 0x775156, light));
      p.dot(...track(s, d, 2), mix(0x30283b, mix(0x96857b, 0xffdc97, shine), light));
    }
  }
  for (let k = 0; k < 75; k++) {
    const [x, y] = track(21 + rand() * 112, (rand() < 0.5 ? 1 : -1) * (10 + rand() * 8));
    p.rect(x, y, rand() * 2, 1, rand() < 0.5 ? 0xec9432 : 0x80732d);
  }
  // 终端止轮木与斜撑。
  for (const d of [-7, 7]) {
    const [x, y] = track(135, d);
    p.rect(x - 2, y - 9, 5, 10, 0x4b3033);
    p.rect(x - 1, y - 9, 2, 8, 0xb66633);
    p.line(x, y - 8, x + 8, y, 0x4f3332);
    p.line(x + 1, y - 9, x + 9, y - 1, 0xd38440);
  }
  p.rect(173, 134, 3, 12, 0x472c38);
  p.rect(173, 134, 1, 10, 0xe3a955);

  // 两节矿斗停在缓弯上。前脸随切线转向，轮缘贴着近侧钢轨。
  for (const s of [55, 97]) {
    const pt = (a: number, b: number, h: number) => track(s + a, b, h);
    for (let d = -5; d <= 7; d++) p.line(...pt(-9, d, 0), ...pt(11, d, 0), 0x4c3539);
    for (const a of [-6, 6]) {
      const [x, y] = pt(a, 6, 5);
      p.oval(x, y, 3, 3, 0x302738);
      p.oval(x, y, 2, 2, 0x796168);
      p.oval(x, y, 1, 1, 0x362b39);
      p.dot(x, y - 1, 0xe29748);
    }
    const a = pt(-11, 7, 16), b = pt(11, 7, 16), c = pt(11, -7, 16), d = pt(-11, -7, 16);
    p.poly([a, d, c, b], 0x362c39);
    p.poly([a, b, pt(8, 6, 6), pt(-8, 6, 6)], 0x754537);
    p.poly([b, c, pt(8, -6, 6), pt(8, 6, 6)], 0x432e38);
    for (let j = 0; j < 28; j++) {
      const [x, y] = pt(rand() * 17 - 8, rand() * 9 - 4, 16 + rand() * 3);
      p.oval(x, y, 2, 2, rand() < 0.48 ? 0x403446 : 0x262636);
      p.rect(x - 1, y - 1, 2, 1, rand() < 0.22 ? 0xb7af9d : 0x635f70);
    }
    for (const h of [7, 11, 15]) p.line(...pt(-8, 7, h), ...pt(8, 7, h), h === 11 ? 0xb76a36 : 0x362634);
    for (const dir of [-1, 1]) {
      p.line(...pt(10 * dir, 7, 16), ...pt(7 * dir, 6, 6), 0x362739);
      p.dot(...pt(8 * dir, 7, 13), 0xf6b762);
    }
    p.line(...a, ...b, 0xe2a964);
    p.line(...b, ...c, 0x96745d);
    for (const d of [-4, 3]) {
      p.line(...pt(d, 7, 15), ...pt(d, 7, 7), 0x48313a);
      p.dot(...pt(d, 7, 14), 0xf1a354);
    }
    for (let j = 0; j < 7; j++) {
      const [x, y] = pt(rand() * 15 - 7, rand() * 6 - 4, 19);
      p.rect(x, y, 2, 1, rand() > 0.57 ? 0xb8b4b3 : 0x71687a);
    }
  }
  return p;
}

// 村道围栏顺着地面的高低走，留出田埂、台阶和出入口。
export const villageFences = [
  [873, 592, 952, 604], [1014, 553, 1074, 555], [803, 554, 811, 588],
  [148, 613, 179, 618], [110, 590, 163, 601], [450, 463, 496, 448],
  [911, 683, 986, 684], [998, 685, 1070, 671], [924, 756, 1010, 772],
  [90, 526, 161, 501], [174, 499, 237, 508], [172, 586, 232, 576],
  [309, 441, 376, 467], [711, 602, 751, 635], [1136, 557, 1174, 552],
] as const;

export function fences(scene: Scene) {
  const { land } = scene;
  for (const [x1, v1, x2, v2] of villageFences) {
    const segments = Math.ceil(Math.hypot(x2 - x1, v2 - v1) / 13);
    for (let j = 0; j < segments; j++) {
      const dx = Math.round((x2 - x1) / segments), dv = Math.round((v2 - v1) / segments);
      const x = x1 + dx * j, v = v1 + dv * j;
      const dy = land.ground(x + dx, v + dv) - land.ground(x, v);
      if (Math.abs(dy) > 10 || land.road[land.index(x, v)] < 13) continue;
      const p = new FineInk(dx + 6, 34);
      for (const k of [15, 19]) {
        p.line(2, k + 1, dx + 2, k + dy + 1, outline);
        p.line(2, k, dx + 2, k + dy, 0xac6737);
      }
      for (const [u, y] of [[2, 22], [2 + dx, 22 + dy]]) {
        p.rect(u - 1, y - 10, 3, 11, outline);
        p.rect(u - 1, y - 10, 1, 10, 0x934a28);
        p.rect(u - 1, y - 10, 3, 1, 0xffc35b);
      }
      scene.place(p, x, Math.max(v, v + dv), 2, 22, false, land.ground(x, v));
    }
  }
}
