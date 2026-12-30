import { wash } from '../spring/pixels';
import { forestAt, passages, regionAt, sites, WORLD } from '../../strategy/regions';
import { crossing } from './landmarks';
import { crafts } from './provinceCraft';
import { estate } from './provinceYards';
import { approachAt } from './approaches';
import { HEIGHT, WIDTH, seed, type Valley } from './relief';
import { borderTree, rock } from './woods';
import { flowers } from './understory';
import { bamboo, bramble, canopy, lilies, rushes } from './provincePlants';
import { drawFeature, objectLayer, type Feature } from './provinceShade';
import { wind, type Sky } from './weather';
import type { BlockArea } from './terrainBlock';

export function grove(land: Valley) {
  const items: Feature[] = crafts(land), rand = seed(72761);
  const groups = new Map<number, Feature[]>();
  const group = (x: number, y: number) => Math.floor(x / 40) + 128 * Math.floor(y / 40);
  function reserve(f: Feature) {
    const k = group(f.x, f.y);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(f);
    items.push(f);
  }
  function crowded(x: number, y: number, size: number) {
    const k = group(x, y);
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        const neighbours = groups.get(k + i + j * 128);
        if (neighbours?.some(a => (a.x - x) ** 2 + ((a.y - y) * 1.4) ** 2 < ((a.size + size) * 0.72) ** 2)) return true;
      }
    }
    return false;
  }
  function plant(x: number, v: number, y: number, size: number, hue: number, variant: number, tall: boolean) {
    // 松树与阔叶的冠幅不同，检查树根与树冠两个位置，给转弯和院门留出视线。
    const radius = size * (tall ? 0.72 : 1.18);
    const crown = v - size * (tall ? 1.84 : 1.33);
    if (land.sample(x, v).road < 11 + radius * 0.73 || land.sample(x, crown).road < 6 + radius * 0.58 ||
        approachAt(x, v, radius) || approachAt(x, crown, radius)) return;
    const snow = tall && v - y > 262 && x < 374 && y < 36;
    const type = tall ? 'pine' : 'maple';
    const key = [type, size, hue, variant, snow].join('.');
    reserve({ x, v, y, size, type, key, make: () => canopy(size, hue, variant, tall, snow) });
  }
  for (const item of items) {
    if (item.key === 'awning' || item.key === 'ferry' || item.key === 'jetty') continue;
    const k = group(item.x, item.y);
    groups.set(k, [...(groups.get(k) ?? []), { ...item, size: 16 }]);
  }
  // 旧河谷的边缘林木也用完整树形。沿溪保留开口，外侧新林带与这些树错落生长。
  for (const tree of land.forest.sites) {
    const { x, v, size, hue, index, tall } = tree, y = land.ground(x, v);
    if (!borderTree(x, y, size, tall) || y > HEIGHT + 40) continue;
    const r = Math.min(28, Math.max(8, Math.round(size / 4) * 4));
    if (!crowded(x, y, r)) plant(x, v, y, r, hue, index % 3, tall);
  }

  // 按远近不同的林团取样，同一片林地里混生常绿木、红枫和矮灌丛，空旷处留出视线。
  for (let row = -242; row < 1410; row += 12) {
    for (let col = WORLD.west; col < WORLD.east; col += 14) {
      const x = Math.round(col + rand() * 14), v = Math.round(row + rand() * 12);
      if (x > 50 && x < WIDTH - 50 && v > 310 && v < 750) continue;
      const tile = land.sample(x, v), y = Math.round(v - tile.height);
      if (y < WORLD.north || y > WORLD.south + 102 || tile.field || tile.road < 17 ||
        (x > 26 && x < WIDTH - 26 && y > 24 && y < HEIGHT - 24)) continue;
      if (sites.some(a => Math.abs(x - a.x) < a.w + 24 && Math.abs(v - a.v) < a.h + 32) ||
          approachAt(x, v, 9)) continue;
      if (Math.abs(x - 1167) < 76 && Math.abs(v - 145) < 23) continue;
      if (passages.some(p => Math.abs(x - p.x) < p.half * 41 + 13 && Math.abs(v - p.v + 0.18 * (x - p.x)) < 23)) continue;
      const region = regionAt(x, v), rim = tile.bank, variant = Math.floor(rand() * 4);
      const cluster = wash(x / 74, v / 49), dense = forestAt(x, v);
      const wet = rim <= 4;
      if (rim < -5) {
        if (region === 'marsh' && x > 1000 && rim > -48 && cluster > 0.54 && rand() < 0.29) {
          items.push({ x, v, y, type: 'pond', key: 'lily.' + variant, size: 16, make: () => lilies(variant) });
        }
        if (rim < -18 || rand() > 0.29) continue;
      }
      if (rim >= -5 && rim < 15 && rand() < (region === 'marsh' ? 0.68 : 0.34)) {
        if (!crowded(x, y, 9)) reserve({ x, v, y, type: 'reed', size: 9, key: 'reed.' + variant + wet,
          make: () => rushes(variant, wet) });
        continue;
      }
      if (rim < 2 || tile.height > 325 || (rand() < 0.075 && !dense)) {
        if (rim < 1 || rand() < (region === 'summit' ? 0.31 : 0.12)) {
          const r = (variant + 1) * 2 + (rim > 1 && region === 'summit' ? 5 : 0);
          if (crowded(x, y, r)) continue;
          const moss = !wet && tile.height < 244;
          reserve({ x, v, y, type: 'stone', key: 'rock.' + r + moss, size: r,
            make: () => ({ sheet: rock(r, variant * 211, moss), x: r + 1, y: Math.round(r * 1.86) }) });
        }
        continue;
      }
      // 陡壁保留岩层与冲刷纹。湿地芦苇只在低洼积水处成片。
      if (Math.abs(land.sample(x, v - 4).height - tile.height) > 5 || crowded(x, y, 7)) continue;
      if (rand() < (dense ? 0.57 : 0.011 + 0.15 * cluster ** 3)) {
        const size = dense ? 12 + 4 * Math.floor(rand() * 4) : 8 + 4 * Math.floor(rand() * 3);
        if (crowded(x, y, size)) continue;
        if (region === 'lake' && cluster + rand() > 0.74) {
          if (tile.road < 32 || approachAt(x, v, 24)) continue;
          reserve({ x, v, y, type: 'bamboo', size: 14, key: 'bamboo.' + variant, make: () => bamboo(variant) });
        } else {
          const tall = region === 'summit' ? tile.height > 195 || rand() < 0.58
            : rand() < (region === 'farm' ? 0.26 : 0.56);
          const color = wash(x / 109 + 19, v / 79) + (rand() - 0.5) * 0.33;
          const hue = tall ? 4 + +(color < 0.53) : color < 0.41 ? 0 : color < 0.63 ? 1 : color < 0.81 ? 2 : 3;
          plant(x, v, y, size, hue, variant % 3, tall);
        }
      } else if (rand() < (dense ? 0.19 : 0.035 + 0.14 * cluster ** 3)) {
        if (tile.road < 28 || approachAt(x, v, 16)) continue;
        const gold = region === 'farm' && cluster > 0.49;
        reserve({ x, v, y, type: 'prop', size: 9, key: 'shrub.' + variant + gold, make: () => bramble(variant, gold) });
      } else if (tile.height < 235 && cluster > 0.64 && rand() < 0.18) {
        const kind = region === 'marsh' ? 1 : variant % 3;
        items.push({ x, v, y, type: 'flower', size: 8, key: 'flower.' + variant + '.' + kind,
          make: () => ({ sheet: flowers(seed(37 * variant), kind), x: 9, y: 10 }) });
      }
    }
  }
  for (const s of sites) {
    const { x, v, kind } = s;
    const outside = kind === 'cave' || kind === 'nest' || kind === 'ruins';
    const lamps: Feature['lamps'] = [];
    if (s.name === '山口驿') lamps.push([-15, -21, 17], [15, -21, 17]);
    else if (s.name === '枫谷粮仓') lamps.push([-14, -22, 17]);
    else if (kind === 'farm' || kind === 'lodge') lamps.push([0, -17, 18]);
    else if (kind === 'mine') lamps.push([-33, -13, 17], [33, -13, 17]);
    else if (!outside) lamps.push([-14, -25, 15], [14, -25, 15]);
    if (kind === 'keep') {
      for (const sign of [-1, 1]) lamps.push([sign * 103, -15, 13], [sign * 22, 1, 13]);
    }
    if (kind === 'shrine' || kind === 'academy') lamps.push([-25, -8, 13], [25, -8, 13]);
    if (kind === 'tower' || s.name === '苇洲渡口') lamps.push([-18, -15, 13]);
    items.push({ x, v, y: Math.round(v - land.sample(x, v).height), size: s.w, type: 'building', lamps,
      key: s.name, make: () => estate(s, land) });
  }
  for (const p of passages) {
    items.push({ x: p.x, v: p.v, y: p.v - (p.kind === 'rope' ? 190 : 0), size: p.half * 41,
      lamps: p.kind === 'rope' ? [[-78, -34, 15], [78, -62, 15]] : [],
      type: p.kind === 'rope' ? 'pass' : 'pond', key: p.name, make: () => crossing(p, land) });
  }
  return items.sort((a, b) => a.v - b.v);
}

function lanternLight() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!, halo = ctx.createRadialGradient(32, 32, 1, 32, 32, 32);
  halo.addColorStop(0, '#fff4a2c0');
  halo.addColorStop(0.29, '#ff92447d');
  halo.addColorStop(1, '#fa4c1600');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, 64, 64);
  return c;
}

export function provinces(land: Valley) {
  const objects = objectLayer(land, grove(land)), glow = lanternLight();
  let area: BlockArea, visible: ReturnType<typeof objects> = [];
  let time = 0, far = false;
  // 只取队伍前方相交的地物。沿用最近一次实际绘制的风相位，阴影、水面与桥板不挡人。
  function foreground(ctx: CanvasRenderingContext2D, box: BlockArea, v: number) {
    let found = false;
    for (const a of visible) {
      if (a.v <= v || a.type === 'pond' || a.type === 'flower' || a.type === 'pass') continue;
      if (drawFeature(ctx, a, box, time, far)) found = true;
    }
    return found;
  }
  function view(rect: BlockArea) { area = rect; }
  function draw(ctx: CanvasRenderingContext2D, t: number, night: boolean, distant: boolean, sky: Sky) {
    time = t;
    far = distant;
    visible = objects(ctx, area, t, night, distant, sky);
    for (const a of visible) {
      if (night && a.lamps) {
        for (const [x, y, r] of a.lamps) {
          ctx.globalAlpha = 0.53 + 0.08 * Math.sin(t * 4.3 + a.x + x);
          ctx.drawImage(glow, a.x + x - r, a.y + y - r, 2 * r, 2 * r);
          ctx.globalAlpha = 0.27;
          ctx.drawImage(glow, a.x + x - 2 * r, a.y - r * 0.65, 4 * r, 1.3 * r);
        }
      }
      if (distant || a.type !== 'maple' || a.size < 12) continue;
      const phase = (t * 0.14 + Math.abs(a.x * 0.031 + a.v * 0.485)) % 1;
      if (phase > 0.56) continue;
      const gust = wind(a.x, a.v, t);
      const x = Math.round(a.x - a.size * 0.44 + 62 * phase + 5 * Math.sin(t * 4 + a.v) + 4 * gust);
      const y = Math.round(a.y - a.size * (2.1 - 3.6 * phase) + Math.sin(phase * 26) * 3);
      ctx.globalAlpha = Math.sin(phase * 5.6) * (night ? 0.36 : 0.9);
      ctx.fillStyle = night ? '#8b92cc' : a.x % 2 ? '#fd9747' : '#ffc957';
      ctx.fillRect(x, y, Math.sin(t * 4 + a.x) > 0 ? 3 : 1, 1);
      ctx.fillRect(x + 1, y + 1, 1, 1);
    }
    ctx.globalAlpha = 1;
  }
  return { view, draw, foreground };
}
