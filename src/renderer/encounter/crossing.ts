import { channel, deck, deckHalfWidth, margin, spanRadius } from '@data/maps/valleyEncounter';
import type { Encounter } from '../../strategy/rehearsal';
import { Ink, clamp, mix, ramp, randomStream, wash, type Point } from '../spring/pixels';
import { paperLamp } from '../valley/architecture';
import { lightPool } from './ink';

export type Embellishments = { glints: Point[]; lamps: Point[] };

function reeds(p: Ink, x: number, y: number, rand: () => number) {
  for (let i = 0; i < 10; i++) {
    const a = x + rand() * 10 - 5, dx = rand() * 8 - 2, h = 3 + rand() * 13;
    p.line(a, y + 1, a + dx, y - h, i % 2 ? 0x47472d : 0xb28940);
    if (i % 3 === 0) {
      p.line(a + dx, y - h + 3, a + dx + 2, y - h - 1, 0xdda053);
      p.line(a + dx + 1, y - h + 2, a + dx + 3, y - h - 2, 0xffe3a6);
    }
  }
}

function basin(scene: Encounter, y: number) {
  const river = channel(y, scene);
  const t = clamp((y - 145) / 48);
  // 上游收拢到瀑口，到达可走区域后与战术河道重合。
  return scene.field === 'bridge' ? { x: 451 * (1 - t) + river.x * t, half: 37 * (1 - t) + river.half * t } : undefined;
}

function water(p: Ink, scene: Encounter, details: Embellishments) {
  const { bank, seed } = scene, rand = randomStream(seed);
  const river = scene.field === 'bridge';
  const ford = scene.survey?.crossing?.kind === 'ford', half = deckHalfWidth(scene);
  const colors = river ? [0x1a3654, 0x205978, 0x398c94, 0x70c4b8, 0xc5edda]
    : [0x233950, 0x32576a, 0x527885, 0x92a797, 0xffd899];
  const shore: Point[] = [];
  for (let y = river ? 151 : 154; y < p.height; y++) {
    const span = basin(scene, y);
    const left = span ? Math.floor(span.x - span.half - 9) : 0;
    const right = span ? Math.ceil(span.x + span.half + 9) : p.width - 1;
    for (let x = left; x <= right; x++) {
      const edge = span ? span.half - Math.abs(x - span.x) : bank * (y - 302) - margin(x, scene);
      if (edge < -8) continue;
      const dist = edge + (wash(x / 9, y / 5) - 0.5) * 6 + (rand() - 0.5) * 1.4;
      if (dist < -3) continue;
      if (dist < 1) {
        const turf = wash(x / 4, y / 3);
        p.dot(x, y, mix(0x353241, 0xab925a, turf));
        if (dist < -1.3) p.dot(x, y, mix(0x708242, 0xffce74, rand()));
        if (dist < -2 && rand() < (span ? 0.026 : 0.018)) shore.push([x, y]);
        continue;
      }
      const eddy = wash((x + y * 0.25) / 42, y / 6.5 + seed);
      const streak = wash(x / 11, y * 1.5);
      const gleam = Math.max(0, 1 - Math.abs(x - (span ? span.x + 19 : 630)) / (span ? 38 : 140));
      const light = eddy * 0.38 + streak * 0.34 + gleam * 0.23 + 0.18 * clamp(1 - dist / 16);
      let c = ramp(colors, Math.round(light * 16) / 16);
      if (dist < 5) c = mix(c, 0x1a2540, 0.72 - dist / 9);
      if (dist < 2.5 && rand() < 0.42 || dist > 6 && dist < 8 && streak > 0.6) c = 0xafe6ce;
      if (river) {
        if (y < 168) c = mix(c, 0xe5f6d8, (168 - y) / 20 * (0.4 + rand() * 0.6));
        const bed = y - deck(x, scene);
        if (ford) {
          const shallow = clamp((half + 4 - Math.abs(bed)) / 8);
          c = mix(c, ramp([0x416570, 0x589e99, 0xb7c291, 0xe7d4a0], eddy * 0.65 + streak * 0.35), shallow);
          if (Math.abs(Math.abs(bed) - half) < 2 && streak > 0.48) c = 0xcde7c1;
        } else {
          const shade = clamp((half + 33 - bed) / 29) * clamp((bed + 6) / 28);
          c = mix(c, 0x141934, shade * 0.84);
        }
      }
      p.dot(x, y, c);
      if (streak > 0.63 && dist > 9 && rand() < 0.006 &&
        (!river || Math.abs(y - deck(x, scene)) > half + 32)) details.glints.push([x, y]);
    }
  }
  for (const [x, y] of shore) {
    if (river && Math.abs(y - deck(x, scene)) < 55) continue;
    if (rand() < 0.62) reeds(p, x, y, rand);
    else {
      p.oval(x, y, 5, 3, 0x293344);
      p.oval(x + 1, y - 2, 4, 2, 0x625d63);
      p.line(x - 1, y - 4, x + 2, y - 4, 0xc0966f);
    }
  }
}

function post(p: Ink, x: number, y: number, h: number) {
  p.rect(x - 2, y - h, 5, h + 2, 0x411e35);
  p.rect(x - 1, y - h + 2, 3, h - 2, 0xb7312c);
  p.rect(x + 1, y - h + 2, 1, h - 2, 0xff9c49);
  p.rect(x - 3, y - h - 1, 7, 3, 0x241d37);
  p.rect(x - 2, y - h - 2, 5, 2, 0xd18035);
  p.rect(x - 1, y - h - 3, 3, 2, 0xffdb85);
  p.rect(x - 2, y - 2, 5, 2, 0x4b2130);
  p.dot(x, y - 2, 0xffbc51);
}

function spanBridge(p: Ink, details: Embellishments, scene: Encounter) {
  const rand = randomStream(949), radius = spanRadius(scene), half = deckHalfWidth(scene);
  const start = 440 - radius, end = 440 + radius;
  // 梁架和桥墩落在水中，栏杆和灯笼退到桥缘，留出中央五至六排落脚格。
  for (const side of [-1, 1]) {
    const x = 440 + Math.round(radius * 0.48) * side, y = Math.round(deck(x)) + half;
    p.oval(x, y + 31, 28, 4, 0x182d44);
    for (let i = 0; i < 3; i++) {
      const r = 11 + i * 2, base = y + 19 + i * 5;
      p.rect(x - r, base, r * 2, 5, 0x262436);
      p.rect(x - r + 1, base, r * 2 - 2, 4, 0x635662);
      p.rect(x + 4, base, r - 5, 4, 0x90726a);
      p.rect(x + i * 7 - 10, base, 1, 4, 0x332c3e);
    }
    for (let d = -1; d <= 1; d += 2) {
      p.rect(x + d * 7 - 3, y, 6, 21, 0x692433);
      p.rect(x + d * 7 + 1, y, 2, 20, 0xb4402f);
      for (let i = 0; i < 4; i++) p.line(x + d * 7, y + 17 + i, x + d * 41, y + 2 + i, i === 0 ? 0xca5a2b : 0x602131);
    }
    p.rect(x - 19, y + 18, 39, 4, 0x412338);
    p.rect(x - 17, y + 19, 35, 2, 0xb5422b);
    p.line(x - 22, y + 34, x - 10, y + 34, 0x86c6b1);
  }
  for (let x = start; x <= end; x++) {
    const mid = Math.round(deck(x));
    const edge = mid + half;
    p.rect(x, edge, 1, 11, 0x331931);
    p.rect(x, edge + 3, 1, 4, 0x962537);
    p.dot(x, edge + 8, 0xd55932);
    for (let j = -half; j <= half; j++) {
      const y = mid + j;
      const u = x - start - j * (x - 440) / 600;
      const plank = Math.floor(u / 8);
      const seam = Math.floor(u) - plank * 8;
      const grain = wash(u * 0.7, y / 18) * 0.34 + wash(plank, 12) * 0.48 + rand() * 0.11;
      let c = mix(0x875037, 0xf5c982, grain);
      if (seam === 0) c = mix(c, 0x462630, 0.66);
      if (seam === 1) c = mix(c, 0xffda92, 0.39);
      if (seam === 4 && Math.abs(j) === half - 5) c = 0x623237;
      if (j < -half + 7 || j > half - 4) c = mix(c, 0x602735, 0.44);
      p.dot(x, y, c);
    }
    if ((x - start) % 11 < 4) p.rect(x, edge + 4, 1, 7, 0x602331);
    for (const sign of [-1, 1]) {
      const y = mid + sign * (half + (sign > 0 ? 4 : 0));
      const h = sign > 0 ? 8 : 13;
      for (const row of [y - 2, y - h]) {
        p.rect(x, row - 1, 1, 4, 0x4b192e);
        p.rect(x, row, 1, 2, 0xa32228);
        p.dot(x, row - 1, 0xfc974a);
      }
      if ((x - start) % 6 < 2) p.rect(x, y - h + 2, 1, h - 5, 0x762034);
    }
  }
  for (let x = start; x <= end; x += 22) {
    const y = Math.round(deck(x));
    post(p, x, y - half, 17);
    post(p, x, y + half + 4, 10);
    if (x === start || x === end) {
      for (const sign of [-1, 1]) {
        const v = y + sign * (half + 4);
        post(p, x, v, 24);
        details.lamps.push([x, v - 26]);
      }
    }
  }
}

function suspension(p: Ink, scene: Encounter, details: Embellishments) {
  const r = spanRadius(scene), half = deckHalfWidth(scene), rand = randomStream(scene.seed + 37);
  const pole = 0x372136;
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      const x = 440 + end * r, y = deck(x, scene) + half * side;
      p.oval(x, y + 2, 14, 4, 0x2e2a39);
      p.rect(x - 8, y - 5, 16, 7, 0x534953);
      p.line(x - 7, y - 6, x + 6, y - 6, 0xc6c3cc);
      p.line(x, y - 34, x + end * 19, y + 1, pole);
      p.line(x + 1, y - 34, x + end * 19 + 1, y, 0xce9c69);
    }
  }
  // 木板逐块错开，承重索垂度大于桥板，背侧与前侧吊绳分开落笔。
  for (let dx = -r; dx <= r; dx++) {
    const x = dx + 440, y = Math.round(deck(x, scene)), n = dx + r;
    const board = Math.floor(n / 8), seam = n % 8;
    const cut = half + Math.round(wash(board, 42) * 3);
    p.rect(x, y - cut, 1, cut * 2 + 6, pole);
    if (!seam) continue;
    for (let j = -cut; j <= cut; j++) {
      const grain = 0.5 * wash(board * 8, j / 19) + rand() * 0.13 + wash(x, j / 25) * 0.23;
      const c = mix(0x68423c, 0xe5bf88, grain + (seam === 1 ? 0.18 : 0));
      p.dot(x, y + j, Math.abs(j) > cut - 3 ? mix(c, pole, 0.52) : c);
    }
    if (seam === 4) for (const s of [-1, 1]) p.rect(x, y + s * (half - 3), 2, 1, pole);
  }
  for (const side of [-1, 1]) {
    for (let dx = -r; dx <= r; dx++) {
      const x = 440 + dx, y = Math.round(deck(x, scene)) + half * side;
      const sag = Math.round(11 + (dx / r) ** 2 * 23);
      if ((dx + r) % 11 === 0) p.rect(x, y - sag, 2, sag + 3, 0x472b36);
      p.rect(x, y - sag, 1, 4, 0x352039);
      p.dot(x, y - sag, (dx + r) % 3 ? 0xdaa161 : 0x845240);
      p.dot(x, y - sag + 1, 0x996a45);
      p.dot(x, y + 1, pole);
      if ((dx + r) % 22 === 0) {
        p.rect(x - 1, y - sag - 1, 4, 6, pole);
        p.rect(x - 1, y - sag, 3, 3, 0xedd4a2);
      }
    }
    for (const end of [-1, 1]) {
      const x = 440 + end * r, y = Math.round(deck(x, scene)) + half * side;
      p.rect(x - 4, y - 44, 9, 43, pole);
      p.rect(x - 2, y - 43, 5, 42, 0x8c4531);
      p.rect(x + 2, y - 44, 1, 38, 0xd98b49);
      p.rect(x - 6, y - 46, 13, 4, pole);
      p.rect(x - 5, y - 46, 10, 2, 0xb9d4e9);
      for (const offset of [9, 12, 31, 34, 37]) p.rect(x - 4, y - offset, 9, 2, 0xc49c6a);
      if (side < 0) {
        p.rect(x - 11, y - 42, 23, 2, pole);
        details.lamps.push([x - end * 10, y - 35]);
      }
    }
  }
}

function steppingStones(p: Ink, scene: Encounter) {
  const rand = randomStream(scene.seed + 71), r = spanRadius(scene);
  // 浅滩底部能看见沙脊，成列露出水面的踏石勾出可徒涉的边缘。
  for (let i = 0; i < 185; i++) {
    const x = Math.round(440 + (rand() * 2 - 1) * r);
    const edge = i < 52;
    const y = Math.round(deck(x, scene) + (edge ? i % 2 ? 1 : -1 : rand() * 1.64 - 0.82) * (24 + rand() * 5));
    const river = channel(y, scene);
    if (Math.abs(x - river.x) > river.half + 2) continue;
    const w = Math.round(edge ? 3 + rand() * 5 : 1 + rand() * 3);
    const h = Math.max(1, Math.floor(w * 0.48));
    p.oval(x - 1, y + 2, w + 2, h, 0x416266);
    p.oval(x, y, w, h, 0x51545c);
    p.oval(x, y - 1, w - 1, h, mix(0x7c776a, 0xe0c497, rand()));
    p.rect(x, y - h - 1, w, 1, 0xffedc4);
    p.rect(x - w - 3, y + h + 1, w + 1, 1, 0xa6e3dc);
  }
}

export function paintCrossing(p: Ink, scene: Encounter): Embellishments {
  const details: Embellishments = { glints: [], lamps: [] };
  if (scene.field === 'bridge' || scene.field === 'marsh') water(p, scene, details);
  if (scene.field === 'bridge') {
    if (scene.survey?.crossing?.kind === 'rope') suspension(p, scene, details);
    else if (scene.survey?.crossing?.kind === 'ford') steppingStones(p, scene);
    else spanBridge(p, details, scene);
  }
  return details;
}

export function illuminate(p: Ink, lamps: Point[], night: boolean) {
  for (const [x, y] of lamps) {
    lightPool(p, x, y + 22, 34, 12, 0xff913b, night ? 0.49 : 0.14);
    lightPool(p, x, y, 21, 21, 0xf87728, night ? 0.49 : 0.16);
    paperLamp(p, x, y);
  }
}
