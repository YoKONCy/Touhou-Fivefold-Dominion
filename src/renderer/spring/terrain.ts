import { getHexNeighbors, getProjectedHexPolygon, hexKey, hexToPixel, type HexProjectionConfig, type HexTile } from '@core/hex';
import { Ink, mix, randomStream, wash } from './pixels';

type Tiles = Record<string, HexTile>;
type Highland = readonly [shadow: number, light: number, rim: number, verge: number, grass: number];
const springHill: Highland = [0x709047, 0xcfbe65, 0xefce76, 0x596333, 0xdeda7d];

/** 先把相邻地格合到同一块像素蒙版上，只沿外缘画水岸与崖壁，内部保留连续材质。 */
function landform(p: Ink, cells: HexTile[], proj: HexProjectionConfig, water: boolean, hill = springHill) {
  if (!cells.length) return;
  const mask = new Uint8Array(p.width * p.height);
  const area: number[] = [];
  const r = proj.radius;
  for (const tile of cells) {
    const pt = hexToPixel(tile, proj, tile.elevation);
    for (let j = -Math.ceil(r * proj.ySquash); j <= r * proj.ySquash; j++) {
      for (let i = -Math.ceil(r); i <= r; i++) {
        const x = pt.x + i, y = pt.y + j;
        const k = y * p.width + x;
        if (mask[k] || x < 0 || x >= p.width || y < 0 || y >= p.height) continue;
        const radius = r * (0.88 + 0.17 * wash(x / 4, y / 3));
        if (i * i + (j / proj.ySquash) ** 2 > radius * radius) continue;
        mask[k] = 1;
        area.push(k);
      }
    }
  }
  const w = p.width, height = Math.round(proj.elevationHeight);
  const rand = randomStream(water ? 31 : 17);
  for (const k of area) {
    if (mask[k + w]) continue;
    const x = k % w, y = Math.floor(k / w);
    const depth = water ? 0 : height;
    for (let j = 1; j <= 4; j++) {
      const left = x - (water ? 1 : 4);
      p.dot(left, y + depth + j, mix(p.at(left, y + depth + j), 0x182734, (5 - j) * 0.115));
    }
    if (water) continue;
    const face = wash(x / 6, 8);
    for (let j = height; j > 0; j--) {
      const crack = j === 1 || j === height || (j === 5 + Math.round(face * 2) && face < 0.67);
      const c = mix(0x3c3742, 0xb48a67, face * 0.8 + rand() * 0.12);
      const rock = crack ? 0x39333a : j === 2 ? mix(c, 0x423138, 0.65) : c;
      const moss = j < 2 + 4 * wash(x / 3, y / 11) && face < 0.47;
      p.dot(x, y + j, moss ? (j === 1 ? 0x789343 : 0x42533b) : rock);
    }
    if (rand() < 0.24) p.rect(x, y + height, 2, 1, 0xaa966d);
  }
  for (const k of area) {
    const x = k % w, y = Math.floor(k / w);
    const top = !mask[k - w], bottom = !mask[k + w];
    const side = !mask[k + 1] || !mask[k - 1];
    if (water) {
      const sparkle = wash(x / 8, y * 1.3);
      let c = mix(0x24556a, 0x65bec4, sparkle * 0.77 + rand() * 0.12);
      if (!mask[k - 3 * w]) c = mix(c, 0x1e344c, 0.5);
      if (top || side) c = rand() > 0.7 ? 0x71834c : 0x394837;
      else if (bottom) c = rand() > 0.45 ? 0xe6c47e : 0x859d57;
      else if (!mask[k + 2 * w]) c = 0x8ce2cf;
      else if (sparkle > 0.85) c = 0xbcebdc;
      p.dot(x, y, c);
    } else {
      const patch = wash(x / 8, y / 4) * 0.7 + rand() * 0.3;
      const c = mix(hill[0], hill[1], patch);
      p.dot(x, y, bottom ? hill[3] : top || side ? hill[2] : !mask[k + 2 * w] ? hill[4] : c);
    }
  }
  for (const k of area) {
    const x = k % w, y = Math.floor(k / w);
    if (!mask[k - w] && rand() < 0.17) {
      p.line(x, y, x - 1, y - 3, 0x496744);
      p.line(x + 1, y, x + 2, y - 4, 0x85993e);
      p.dot(x + 2, y - 4, 0xffdf7b);
    }
    if (water && mask[k - 2] && mask[k + 2] && mask[k - 2 * w] && mask[k + 2 * w] && rand() < 0.025) {
      p.rect(x - 1, y, 3, 1, 0xd5f3de);
    }
  }
}

/** 枝叶勾出真实棋盘边缘，保留地面底色。 */
function fieldEdges(p: Ink, tile: HexTile, tiles: Tiles, proj: HexProjectionConfig) {
  const neighbors = getHexNeighbors(tile);
  if (neighbors.every(h => tiles[hexKey(h)])) return;
  const points = getProjectedHexPolygon(tile, proj, 1);
  const rand = randomStream(tile.decorSeed);
  for (const [d, nb] of neighbors.entries()) {
    if (tiles[hexKey(nb)]) continue;
    const a = points[(6 - d) % 6], b = points[(7 - d) % 6];
    for (let i = 0; i < 9; i++) {
      const x = Math.round(a.x + (b.x - a.x) * i / 9);
      const y = Math.round(a.y + (b.y - a.y) * i / 9);
      if (rand() < 0.65) p.rect(x, y, 2, 1, mix(p.at(x,y), 0xffdd90, 0.34));
      if (rand() < 0.26) {
        p.line(x, y, x - 1, y - 2, 0x536f41);
        p.line(x, y, x + 2, y - 3, 0xa9b552);
        p.dot(x + 2, y - 3, rand() < 0.5 ? 0xffc5ab : 0xffea99);
      }
    }
  }
}

export function paintTerrain(base: Ink, tiles: Tiles, proj: HexProjectionConfig,
  options: { paintedWater?: boolean; highland?: Highland } = {}) {
  const p = new Ink(base.width, base.height);
  p.data.set(base.data);
  const all = Object.values(tiles);
  for (const tile of all) if (!options.paintedWater || tile.terrain !== 'water') fieldEdges(p, tile, tiles, proj);
  if (!options.paintedWater) landform(p, all.filter(t => t.terrain === 'water'), proj, true);
  landform(p, all.filter(t => t.terrain === 'highland' || t.raisedPlatform), proj, false, options.highland);
  for (const tile of all) {
    if (tile.terrain === 'shrine_tile') {
      const { x, y } = hexToPixel(tile, proj, tile.elevation);
      const rand = randomStream(tile.decorSeed);
      for (let j = -1; j <= 1; j++) {
        for (let i = -1; i <= 1; i++) {
          const u = x + i * 6 - 3 + (j === 0 ? 1 : 0), v = y + 3 * j;
          p.rect(u, v - 1, 6, 3, 0x625849);
          p.rect(u, v - 1, 5, 2, mix(0x8c7975, 0xc5ad8d, rand()));
          p.rect(u + 2, v - 1, 3, 1, 0xdcc696);
        }
      }
      p.line(x - 3, y, x, y - 2, 0xa24632);
      p.line(x, y - 2, x + 3, y, 0xa24632);
      p.line(x - 3, y, x, y + 2, 0xa24632);
      p.line(x, y + 2, x + 3, y, 0xa24632);
    }
    if (tile.terrain === 'forest' || tile.terrain === 'rock') {
      const { x, y } = hexToPixel(tile, proj, tile.raisedPlatform ? tile.elevation : 1);
      for (let j = -4; j <= 6; j++) {
        for (let i = -18; i < 10; i++) {
          const strength = 1 - ((i + 4) / 14) ** 2 - ((j - 1) / 5.5) ** 2;
          if (strength > 0) p.dot(x + i, y + j, mix(p.at(x + i, y + j), 0x151a2a, strength * 0.67));
        }
      }
    }
  }
  return p;
}

/** 独立障碍物以 (15,29) 为根，和棋子一起按地面纵深排序。 */
export function paintProp(kind: 'forest' | 'rock', variant: number) {
  const p = new Ink(30, 34);
  const rand = randomStream(1331 + variant * 989);
  if (kind === 'forest') {
    for (const [x, y, bend] of [[8, 10, -2], [18, 5, 3], [12, 4, 1], [21, 13, 2], [16, 11, -1]]) {
      const top = y + Math.floor(rand() * 5) - 2;
      for (let j = 28; j >= top; j--) {
        const u = x + bend * (28 - j) / (28 - top);
        p.rect(u - 1, j, 3, 1, 0x193737);
        p.dot(u, j, 0x41805a);
        p.dot(u + 1, j, 0x9ab45d);
        if ((j - top) % 7 === 0) {
          p.rect(u - 1, j, 4, 1, 0x244336);
          p.rect(u, j - 1, 3, 1, 0xdac87b);
        }
      }
      for (let j = 0; j < 3; j++) {
        const dir = j % 2 ? -1 : 1;
        const u = x + bend, v = top + j * 5;
        p.line(u, v + 3, u + dir * 7, v - 1, 0x294635);
        for (let k = 0; k < 7; k++) {
          const a = u + k * dir, b = v + 2 - k * 0.45;
          const c = [0x29513a, 0x477945, 0x749f49, 0xbecb63][Math.floor(rand() * 4)];
          const dx = dir * (2 + Math.floor(rand() * 3)), dy = (k % 2 ? 1 : -1) * (1 + Math.floor(rand() * 4));
          p.poly([[a,b],[a + dx,b + dy],[a + dx / 2,b + dy / 2 + 2]], c);
        }
      }
    }
  } else {
    // 玄石削面、苔衣与一根连缀纸垂的注连绳。
    const x = 12 + variant * 2, top = 3 + variant;
    p.poly([[3,28],[5,17],[8,15],[x-4,top+2],[x+3,top],[21,8],[23,17],[26,26],[21,30],[9,30]], 0x302941);
    p.poly([[5,26],[8,17],[x-3,top+3],[x+1,top+2],[14,24],[10,28]], 0x47445c);
    p.poly([[x+2,top+1],[19,8],[21,20],[17,26],[13,24]], 0x756779);
    p.poly([[19,8],[22,18],[24,24],[20,21]], 0xb7998d);
    p.poly([[x-3,top+3],[x+3,top],[20,8],[15,10],[9,9]], 0x85834c);
    p.line(x-2,top+2,x+3,top,0xd4c86e);
    p.line(14, 11, 16, 13, 0x413951);
    p.line(16, 13, 14, 17, 0x413951);
    for (let i = 6; i <= 22; i++) {
      const y = 16 - Math.round((i - 14) ** 2 / 23);
      p.rect(i, y, 1, 2, 0x492e30);
      p.dot(i, y, i % 2 ? 0xffc675 : 0xb27445);
      if (i === 9 || i === 15 || i === 20) {
        p.rect(i, y + 1, 2, 3, 0xffeed1);
        p.rect(i-1, y + 4, 2, 2, 0xe2d8ca);
      }
    }
    p.poly([[2,28],[6,21],[11,20],[14,28],[7,30]], 0x393c46);
    p.poly([[4,25],[6,21],[11,20],[9,23]], 0x949951);
  }
  for (let i = 0; i < 22; i++) {
    const x = 5 + rand() * 20, y = 27 + rand() * 3;
    p.line(x,y,x + rand() * 4 - 2,y - rand() * 4, i % 2 ? 0x40603d : 0x809446);
    if (i % 6 === 0) p.dot(x, y - 2, 0xf6c374);
  }
  return p;
}
