import type { LocalBuilding, Survey } from '../../strategy/encounterSurvey';
import { sites } from '../../strategy/regions';
import { cottages } from '../../strategy/valley';
import { Ink, mix, ramp, randomStream, wash, type Point } from '../spring/pixels';
import { castleArt } from '../valley/castle';
import { mineHead } from '../valley/hamlet';
import { landmark } from '../valley/landmarks';
import { waterWheel } from '../valley/mill';
import { houseArt } from '../valley/town';
import { lightPool, stamp } from './ink';

interface Roofline {
  place: LocalBuilding;
  x: number;
  y: number;
  radius: number;
  scale: number;
}

// 天际线只安放已经发现的建筑。房屋前后错落且避开河口，主建筑优先占据真实来向。
export function skyline(survey: Survey, river: boolean) {
  const row: Roofline[] = [];
  for (const place of survey.buildings) {
    const fort = place.kind === 'keep', pit = place.kind === 'mine';
    const scale = (place.name === '东岸城门' ? 0.46 : place.house >= 0 ? 1.02 : 0.91)
      * Math.max(0.70, Math.min(1, 0.93 + place.v * 0.11));
    const radius = (fort ? 88 : pit ? 85 : place.kind === 'academy' ? 91 : 53) * scale + (fort ? 18 : 1);
    const expected = Math.max(94, Math.min(786, 440 + place.u * 147));
    const sign = place.u > 0 ? 1 : -1;
    for (const step of [0, 25, -25, 56, -56, 94, -94, 145, -145]) {
      const x = Math.round(expected + step * sign);
      if (x < radius + 5 || x > 875 - radius || river && Math.abs(x - 451) < radius + 43) continue;
      if (row.some(a => Math.abs(a.x - x) < (a.radius + radius) * 0.95)) continue;
      row.push({ place, x, y: Math.round(Math.max(132, Math.min(151, 146 + place.v * 7))), scale, radius });
      break;
    }
    if (row.length >= 5) break;
  }
  return row.sort((a, b) => a.y - b.y);
}

// 战略图与战术图共用木构、瓦面和井架的原始画稿。缩小后仍以整像素落笔，细线按面积混合。
function miniature(target: Ink, source: Ink, scale: number, at: Point, anchor: Point) {
  const [cx, cy] = anchor;
  const left = Math.round(at[0] - cx * scale), top = Math.round(at[1] - cy * scale);
  for (let j = 0; j < source.height * scale; j++) {
    const y = Math.floor(j / scale), endY = Math.min(source.height, Math.max(y + 1, Math.floor((j + 1) / scale)));
    for (let i = 0; i < source.width * scale; i++) {
      const x = Math.floor(i / scale), endX = Math.min(source.width, Math.max(x + 1, Math.floor((i + 1) / scale)));
      let r = 0, g = 0, b = 0, n = 0;
      for (let v = y; v < endY; v++) for (let u = x; u < endX; u++) {
        const c = source.data[v * source.width + u];
        if (c >>> 24) { r += c >> 16 & 255; g += c >> 8 & 255; b += c & 255; n++; }
      }
      if (n) target.dot(left + i, top + j, (Math.round(r / n) << 16) | (Math.round(g / n) << 8) | Math.round(b / n));
    }
  }
}

export function settlements(p: Ink, buildings: Roofline[], night: boolean) {
  const lights: Point[] = [];
  for (const { x, y, place, scale, radius } of buildings) {
    // 远景台基压住地平线，窗口与灯火留到夜色染完之后再点亮。
    const quarry = place.kind === 'mine' || place.kind === 'cave' || place.kind === 'nest';
    for (let i = -radius - 14; i < radius + 15; i++) {
      const edge = (i / (radius + 14)) ** 2;
      const top = y - 4 + edge * 12 - 4 * wash(i / 12, x);
      const c = mix(0x23243f, quarry ? 0x6e5861 : 0x677241, 0.32 + wash(i / 9, y) * 0.67);
      p.rect(x + i, top, 1, 171 - top, c);
    }
    const mark = (u: number, v: number) => lights.push([x + u * scale, y + v * scale]);
    const site = sites.find(s => s.name === place.name);
    if (site) {
      const sprite = landmark(site);
      miniature(p, sprite.sheet.resolve(), scale, [x, y], [sprite.x, sprite.y]);
      if (place.kind === 'mine') { mark(-33, -14); mark(33, -14); }
      else if (!quarry && place.kind !== 'ruins') { mark(-14, -25); mark(14, -25); }
    } else if (place.kind === 'mine') {
      miniature(p, mineHead().resolve(), scale, [x, y], [86, 102]);
      mark(-33, -21); mark(30, -21);
    } else if (place.kind === 'keep') {
      miniature(p, castleArt().resolve(), scale, [x, y + 12], [157, 292]);
      mark(-23, -53); mark(23, -53);
    } else if (place.house >= 0) {
      const [u, , w, kind, tile] = cottages[place.house];
      const art = houseArt(u, w, kind, tile, (i, j) => mark(i - 68, j - 111));
      miniature(p, art.resolve(), scale, [x, y], [68, 111]);
      if (kind === 'mill') miniature(p, waterWheel(0.21).resolve(), scale, [x - 36 * scale, y - 13 * scale], [32, 32]);
    }
  }
  return (sky: Ink) => {
    for (const [x, y] of lights) {
      lightPool(sky, x, y, 11, 9, 0xf78334, night ? 0.68 : 0.2);
      sky.rect(x - 1, y - 1, 3, 3, night ? 0xffae48 : 0xe68444);
      sky.dot(x, y - 1, 0xffefb0);
    }
  };
}

export function terraces(p: Ink, seed: number) {
  const rand = randomStream(seed + 393);
  const bands = [0x5d5543, 0x976536, 0xc28f46, 0xeab450, 0xffda7c];
  const layer = new Ink(p.width, p.height);
  for (let i = 0; i < 6; i++) {
    for (let x = 0; x < p.width; x++) {
      const ridge = 111 + i * 9 + 12 * Math.sin(x / 135 + i * 0.4) + 3 * wash(x / 23, i);
      const bundle = wash((x + i * 62) / 79, i);
      layer.rect(x, ridge, 1, 19, ramp(bands, 0.32 + bundle * 0.36));
      layer.rect(x, ridge, 1, 2, 0x685035);
      layer.dot(x, ridge - 1, 0xeabd67);
      for (let j = 0; j < 3; j++) {
        const y = ridge + 2 + rand() * 7;
        layer.line(x, y, x + 1, y - 2, ramp(bands, rand() * 0.36 + 0.64));
      }
    }
  }
  stamp(p, layer, 0, 0, 0x985459, 0.19);
}
