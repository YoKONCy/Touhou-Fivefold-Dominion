import { clamp, Ink, mix, wash } from '../spring/pixels';
import type { Stamp } from './landmarks';
import { outdoorColor, SURFACE } from './sunlight';
import { wind, type Sky } from './weather';
import { shadowRun } from './paint';
import type { BlockArea } from './terrainBlock';
import type { Valley } from './relief';

export type ObjectKind = 'pine' | 'maple' | 'reed' | 'bamboo' | 'building' | 'pass' | 'stone' | 'flower' | 'prop' | 'pond';
export interface Feature {
  x: number; v: number; y: number; size: number;
  type: ObjectKind; key: string; make: () => Stamp;
  lamps?: [number, number, number][];
}

function image(sheet: Ink) {
  const canvas = document.createElement('canvas');
  canvas.width = sheet.width;
  canvas.height = sheet.height;
  canvas.getContext('2d')!.putImageData(new ImageData(sheet.rgba(), sheet.width, sheet.height), 0, 0);
  return canvas;
}

// 先把真实屋脊、斗拱、枝条和针叶的覆盖率缩到地表密度。投影与昼夜着色分开保存。
function silhouette(stamp: Stamp) {
  const { data, width } = stamp.sheet.paper;
  const p = new Ink(stamp.sheet.width, stamp.sheet.height);
  let height = 0;
  for (let j = 0; j < Math.min(p.height, stamp.y); j++) {
    for (let u = 0; u < p.width; u++) {
      const k = 2 * (j * width + u);
      const n = +!!data[k] + +!!data[k + 1] + +!!data[k + width] + +!!data[k + width + 1];
      if (!n) continue;
      if (!height) height = stamp.y - j;
      p.veil(u, j, 0x182043, Math.min(1, 0.34 * n));
    }
  }
  return { mask: image(p), height };
}

function treeBase(size: number, maple: boolean, snow: boolean, night: boolean) {
  const r = Math.ceil(size * 1.76), p = new Ink(r * 2 + 1, 2 * size + 1);
  for (let j = 0; j < p.height; j++) {
    for (let u = 0; u < p.width; u++) {
      const a = (u - r) / r, b = (j - size) / (size * 0.78);
      const d = a * a + b * b + a * b * 0.28;
      const moss = wash(u / 5, j / 2.5), fleck = wash(u, j);
      const falloff = clamp(1 - d + 0.43 * (moss - 0.5));
      if (!falloff) continue;
      const shade = falloff * (0.32 + fleck * 0.08) + 0.43 * clamp(1 - 7 * d);
      p.veil(u, j, night ? 0x09122a : snow ? 0x49567e : 0x1d263f, shade);
      if (fleck > 0.87 && moss > 0.36 && d > 0.049) {
        const c = maple ? mix(0x9e3b2e, 0xf9aa45, wash(j, u)) : snow ? 0xabc6dc : 0x8fa04c;
        p.veil(u, j, night ? mix(c, 0x122f5c, 0.79) : c, falloff * (maple ? 0.91 : 0.41));
      }
    }
  }
  return image(p);
}

// 树干和主枝固定。下层叶团和树梢各有完整的背面，错开时不会在树冠间撕开透明缝隙。
function colorStamp(f: Feature, stamp: Stamp, night: boolean, tree: boolean) {
  const { data, width, height } = stamp.sheet.paper;
  const sheets = [new Ink(width, height)];
  const leaves = tree || f.type === 'reed' || f.type === 'flower' || f.type === 'bamboo';
  const material = leaves ? SURFACE.foliage : SURFACE.solid;
  const palette = new Map<number, number>();
  const tint = (color: number, i: number) => {
    const row = Math.floor(i / width), col = i % width;
    const u = col / 2 - stamp.x, v = row / 2 - stamp.y;
    // 树梢吃光，靠近林床的暗部转冷。瓦面、门洞、窗纸按各自坐标受光。
    if (leaves || !f.lamps?.length && f.size < 22) {
      const band = Math.floor(row * 5 / height);
      const k = (color & 0xffffff) + band * 0x1000000;
      const saved = palette.get(k);
      if (saved !== undefined) return saved;
      const y = f.y - stamp.y + (band + 0.5) * height / 10;
      const c = leaves ? mix(color & 0xffffff, 0x253553, 0.036 + band * 0.027) : color;
      const result = outdoorColor(f.x, y, c & 0xffffff, material, night) | 0xff000000;
      palette.set(k, result);
      return result;
    }
    let light = 0;
    if (f.lamps) for (const [x, y, r] of f.lamps) {
      const d = ((u - x) / r) ** 2 + ((v - y) / r) ** 2;
      light += 1.12 * clamp(1 - d) ** 3 + 0.26 * clamp(1 - d / 6) ** 3;
    }
    return outdoorColor(f.x + u, f.y + v, color & 0xffffff, material, night, light) | 0xff000000;
  };
  if (stamp.branches?.length) {
    const branches = stamp.branches;
    sheets.push(new Ink(width, height), new Ink(width, height));
    for (let i = 0; i < branches.length; i++) {
      const { offsets, colors } = branches[i];
      const layer = sheets[i === 0 ? 0 : i < branches.length * 0.62 ? 1 : 2];
      for (let j = 0; j < offsets.length; j++) {
        const k = offsets[j];
        layer.data[k] = tint(colors[j], k);
      }
    }
  } else {
    for (let i = 0; i < data.length; i++) if (data[i]) sheets[0].data[i] = tint(data[i], i);
  }
  return sheets;
}

const waterOffset = 17;
// 从船舷和栈桥各自的吃水线反向取色，桩脚倒影随纵深变短，遇到浅滩、河心岛就收住。
function reflection(f: Feature, stamp: Stamp, source: Ink, land: Valley, night: boolean) {
  if (!stamp.waterline) return;
  const sheet = new Ink(stamp.sheet.width, 53);
  const top = stamp.y - waterOffset;
  for (let u = 0; u < sheet.width; u++) {
    const line = stamp.waterline(u);
    if (line == null) continue;
    const x = f.x + u - stamp.x;
    for (let j = 0; j < 26; j++) {
      const y = Math.round(line - top) + j;
      if (y < 0 || y >= sheet.height) continue;
      if (land.sample(x, f.v + y - waterOffset).bank >= 0) continue;
      const crest = wash(x / 6, j / 1.7);
      const a = Math.round(2 * u + (crest - 0.5) * (j * 0.46 + 3));
      const b = Math.round(2 * (line - 1 - j * 1.29));
      if (a < 0 || a >= source.width || b < 0 || b >= source.height) continue;
      const sample = source.data[a + b * source.width];
      const shade = (1 - j / 26) * (0.35 + 0.45 * crest);
      if (sample) sheet.veil(u, y, mix(sample & 0xffffff, 0x102745, 0.42), shade);
      if (j < 2 && crest > 0.46) sheet.veil(u, y, night ? 0x67d6ff : 0xc6ffdf, crest * 0.75);
      if (!night || !f.lamps) continue;
      for (const [dx] of f.lamps) {
        const d = Math.abs(x - f.x - dx + (crest - 0.5) * 7);
        if (d < 1 + j * 0.26 && crest > 0.39) {
          sheet.veil(u, y, crest > 0.69 ? 0xffde82 : 0xff822f, shade * 1.51);
        }
      }
    }
  }
  return image(sheet);
}

function prepare(f: Feature, night: boolean, land: Valley) {
  const stamp = f.make();
  const tree = f.type === 'maple' || f.type === 'pine';
  const upright = f.type !== 'pond' && f.type !== 'flower';
  const sheets = colorStamp(f, stamp, night, tree);
  return {
    x: stamp.x, y: stamp.y, w: stamp.sheet.width, h: stamp.sheet.height,
    layers: sheets.map(image),
    mirror: reflection(f, stamp, sheets[0], land, night),
    shadow: upright ? silhouette(stamp) : undefined,
    base: tree ? treeBase(f.size, f.type === 'maple', f.y < -135 && f.x < 420, night) : undefined,
  };
}

type Art = ReturnType<typeof prepare>;
type LitFeature = Feature & { art: Art; dx: number; dy: number };

function project(f: Feature, art: Art, land: Valley): LitFeature {
  // 以物体高度和落点高差修正日照长度，避免山坡上出现与树根分离的影子。
  const height = art.shadow?.height ?? 0, run = height * shadowRun;
  if (!height) return { ...f, art, dx: 0, dy: 0 };
  const end = land.sample(f.x + run, f.v + run / 3);
  const drop = Math.max(-0.26, Math.min(0.31, (f.v - f.y - end.height) / height));
  const dx = shadowRun + drop * 0.82;
  const dy = Math.max(0.14, dx / 3 + drop);
  return { ...f, art, dx, dy };
}

// 前景蒙版与实景复用各层的位移和透明度，保证风吹动枝叶时露出的缝隙一致。
export function drawFeature(ctx: CanvasRenderingContext2D, { x, y, v, type, art }: LitFeature,
                            area: BlockArea, t: number, distant: boolean) {
  const { layers, w, h } = art;
  const u = x - art.x, j = y - art.y;
  if (u + w + 5 < area.x || u - 5 > area.x + area.w || j + h + 1 < area.y || j > area.y + area.h) return false;
  if (layers.length > 1) {
    const gust = distant ? 0 : wind(x, v, t) * h * 0.028;
    ctx.drawImage(layers[0], u, j, w, h);
    ctx.drawImage(layers[1], u + Math.round(gust) / 2, j, w, h);
    ctx.drawImage(layers[2], u + Math.round(gust * 2) / 2, j + Math.round(gust * gust * 0.18) / 2, w, h);
  } else if (!distant && (type === 'bamboo' || type === 'reed')) {
    const bend = Math.round(wind(x, v, t) * h * 0.031 * 2) / 2;
    ctx.save();
    ctx.transform(1, 0, -bend / h, 1, u + bend, j);
    ctx.drawImage(layers[0], 0, 0, w, h);
    ctx.restore();
  } else ctx.drawImage(layers[0], u, j, w, h);
  return true;
}

export function objectLayer(land: Valley, objects: Feature[]) {
  // 切换昼夜和跳转区域都使用同一处代表光色，同一棵树不会随镜头进入顺序改变颜色。
  const originals = new Map<string, Feature>();
  for (const f of objects) {
    if (f.type === 'maple' || f.type === 'pine' || f.type === 'bamboo' || f.type === 'reed') {
      const tone = outdoorColor(f.x, f.y - f.size * 2, 0x929292, SURFACE.foliage, false);
      f.key += (tone >> 16) < 134 ? '.shade' : '.sun';
    }
    if (!originals.has(f.key)) originals.set(f.key, f);
  }
  const projected = new Map<Feature, LitFeature>();
  const cache = new Map<string, Art>();
  const shadows = document.createElement('canvas'), shadow = shadows.getContext('2d')!;
  let last: BlockArea | undefined, lastTick = -1, dark = false;
  let visible: LitFeature[] = [];
  function collect(area: BlockArea, night: boolean) {
    if (dark !== night) {
      projected.clear();
      cache.clear();
      dark = night;
      lastTick = -1;
    }
    const list: LitFeature[] = [];
    for (const a of objects) {
      const span = a.type === 'building' ? 130 : a.size * 1.9 + 14;
      if (a.x - span > area.x + area.w || a.x + span + 164 < area.x
        || a.y - 180 > area.y + area.h || a.y + 126 < area.y) continue;
      let f = projected.get(a);
      if (!f) {
        let shape = cache.get(a.key);
        if (!shape) {
          shape = prepare(originals.get(a.key)!, night, land);
          cache.set(a.key, shape);
        }
        f = project(a, shape, land);
        projected.set(a, f);
      }
      const { art } = f;
      const height = art.shadow?.height ?? 0;
      const right = a.x + art.w - art.x + height * (f.dx + 0.15);
      const bottom = Math.max(art.h - art.y, height * (f.dy + 0.04), (art.mirror?.height ?? 0) - waterOffset);
      if (right < area.x - 8 || a.y + bottom < area.y - 8) continue;
      list.push(f);
    }
    visible = list;
  }

  function projectShadows(ctx: CanvasRenderingContext2D, area: BlockArea, t: number, night: boolean,
    distant: boolean, sky: Sky) {
    if (!visible.length) return;
    const tick = Math.floor(t * (distant ? 2 : 6));
    if (area !== last || lastTick !== tick) {
      const ratio = Math.min(1, 1600 / area.w, 960 / area.h);
      const w = Math.ceil(area.w * ratio), h = Math.ceil(area.h * ratio);
      if (shadows.width !== w || shadows.height !== h) {
        shadows.width = w;
        shadows.height = h;
      }
      shadow.resetTransform();
      shadow.clearRect(0, 0, w, h);
      shadow.imageSmoothingEnabled = false;
      const sx = w / area.w, sy = h / area.h;
      const east = Math.sin(t * 0.106) * 0.074, south = Math.sin(t * 0.083) * 0.039;
      for (const f of visible) {
        const { art, x, y } = f;
        if (!art.shadow) continue;
        const breeze = art.base && !distant ? wind(x, f.v, t) * 0.04 : 0;
        const dx = f.dx + east + breeze, dy = f.dy + south;
        shadow.setTransform(sx, 0, -dx * sx, -dy * sy, (x - area.x) * sx, (y - area.y) * sy);
        shadow.globalAlpha = 0.51 + 0.49 * sky.lightAt(x, y);
        shadow.drawImage(art.shadow.mask, -art.x, -art.y);
      }
      lastTick = tick;
    }
    // 遮挡只叠一次，连片树林不会因多张半透明影子相交而发黑。
    ctx.globalAlpha = night ? 0.24 : 0.49;
    ctx.drawImage(shadows, area.x, area.y, area.w, area.h);
    ctx.globalAlpha = 1;
  }

  function drawObjects(ctx: CanvasRenderingContext2D, area: BlockArea, t: number, distant: boolean) {
    for (const { x, y, art } of visible) {
      if (art.base) ctx.drawImage(art.base, x - (art.base.width >> 1), y - (art.base.height >> 1));
      if (art.mirror) {
        const m = art.mirror;
        if (distant) ctx.drawImage(m, x - art.x, y - waterOffset);
        else for (let j = 0; j < m.height; j += 2) {
          const bend = Math.sin(t * 3.6 + j * 0.86) + Math.sin(t * 2.2 + j * 0.39) * 0.7;
          const h = Math.min(2, m.height - j);
          ctx.drawImage(m, 0, j, m.width, h, x - art.x + Math.round(bend), y - waterOffset + j, m.width, h);
        }
      }
    }
    for (const f of visible) drawFeature(ctx, f, area, t, distant);
  }

  // 拉远镜头时无需逐帧重画静止的远景，水面、投影和云影继续独立更新。
  const far = document.createElement('canvas');
  const scenery = far.getContext('2d')!;
  return (ctx: CanvasRenderingContext2D, area: BlockArea, t: number, night: boolean,
    distant: boolean, sky: Sky) => {
    const changed = area !== last || night !== dark;
    if (changed) collect(area, night);
    projectShadows(ctx, area, t, night, distant, sky);
    if (distant && visible.length) {
      if (changed) {
        if (far.width !== ctx.canvas.width || far.height !== ctx.canvas.height) {
          far.width = ctx.canvas.width;
          far.height = ctx.canvas.height;
        }
        scenery.resetTransform();
        scenery.clearRect(0, 0, far.width, far.height);
        scenery.setTransform(ctx.getTransform());
        scenery.imageSmoothingEnabled = true;
        drawObjects(scenery, area, t, distant);
      }
      ctx.save();
      ctx.resetTransform();
      ctx.drawImage(far, 0, 0);
      ctx.restore();
    } else if (visible.length) drawObjects(ctx, area, t, distant);
    last = area;
    return visible;
  };
}
