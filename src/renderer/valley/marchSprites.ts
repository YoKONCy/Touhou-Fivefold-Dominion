import { mix } from '../spring/pixels';
import { activeModel } from '../sprites/modelEdition';
import type { AuraFrame } from '../sprites/aura/brush';
import type { RigPose, RigView, SpriteAnimState, SpriteRigSpec } from '../sprites/voxel/types';
import { smooth } from './relief';
import { models, type MarchUnit } from './marchRoster';
import { HD_ORIGIN_X, HD_ORIGIN_Y, HD_SPRITE_HEIGHT, HD_SPRITE_WIDTH, renderHdRigFrameToRgba } from '../hdPixelEngine';
import { poseIndex, rigPoses } from '../sprites/voxel/poses';

export type { MarchUnit } from './marchRoster';

// 只有整段行程的首尾加减速。相邻两格衔接时，离开上一格和踏入下一格的速度相同。
export function stepFraction(t: number, start: boolean, end: boolean) {
  if (start && end) return t * t * (3 - 2 * t);
  if (start) return t * t * (2 - t);
  if (end) return t * (1 + t * (1 - t));
  return t;
}

// 只有桥上演武可以指定姿势。战役中的军团始终由真实行军状态驱动。
export type MarchActor = MarchUnit | { id: MarchUnit; pose: RigPose };
export type Demonstration = Exclude<SpriteAnimState, 'move'>;
export const bridgeActions = ['attack', 'followup', 'throw', 'melee', 'guard', 'hit', 'cast'] as const;
export const actionSeconds: Record<Demonstration, number> = {
  idle: 2.4, attack: 0.68, followup: 0.56, throw: 1.05, melee: 0.68, guard: 0.6, hit: 0.36, cast: 0.85,
};
export function demonstrate(id: MarchUnit, state: Demonstration, seconds: number): MarchActor {
  const spec = activeModel(id, models[id].spec);
  const sequence = rigPoses(spec, state);
  const frame = state === 'idle' ? poseIndex(state, sequence.length, seconds * 5)
    : Math.min(sequence.length - 1, Math.floor(seconds / actionSeconds[state] * sequence.length));
  return { id, pose: sequence[frame] };
}
export const footSoldier: MarchUnit = 'creature_exorcist_blade';
export const cavalry: MarchUnit = 'creature_onbashira_steed';

// 以脚底为格点，按每个源像素覆盖的实际面积缩绘。透明区不参与取色，细剑和发梢也能留下轮廓。
function reduceFrame(colors: Uint8ClampedArray, w: number, h: number, ox: number, oy: number, scale: number, density: number) {
  // 只缓存不透明的色点。坐标和颜色连续存放，高清近景不再为每一帧的每个像素保留对象。
  const xs: number[] = [], ys: number[] = [], colorsOut: number[] = [], opacity: number[] = [];
  let x0 = -2, y0 = -2, x1 = 2, y1 = 2;
  const step = 1 / scale;
  for (let dy = Math.floor(-oy * scale); dy < (h - oy) * scale; dy++) {
    const top = oy + dy * step, bottom = top + step;
    for (let dx = Math.floor(-ox * scale); dx < (w - ox) * scale; dx++) {
      const left = ox + dx * step, right = left + step;
      let r = 0, g = 0, b = 0, area = 0, weight = 0;
      for (let y = Math.max(0, Math.floor(top)); y < Math.min(h, bottom); y++) {
        const sy = Math.min(bottom, y + 1) - Math.max(top, y);
        for (let x = Math.max(0, Math.floor(left)); x < Math.min(w, right); x++) {
          const i = (y * w + x) * 4;
          if (!colors[i + 3]) continue;
          const sx = Math.min(right, x + 1) - Math.max(left, x);
          const mass = sx * sy * colors[i + 3] / 255;
          // 中心取色权重更高，保留五官和饰品的明暗差。
          const u = (x + 0.5 - left) * scale - 0.5, v = (y + 0.5 - top) * scale - 0.5;
          const contribution = mass / (1 + 14 * (u * u + v * v));
          area += mass;
          weight += contribution;
          r += colors[i] * contribution;
          g += colors[i + 1] * contribution;
          b += colors[i + 2] * contribution;
        }
      }
      const coverage = area * scale * scale;
      if (coverage < 0.12) continue;
      const color = (Math.round(r / weight) << 16) | (Math.round(g / weight) << 8) | Math.round(b / weight);
      const value = (r * 0.26 + g * 0.58 + b * 0.16) / weight;
      // 暗线向瓦片的紫褐阴影靠拢，衣饰的白光收进暖象牙色。
      const dark = smooth(104, 26, value), bright = smooth(165, 244, value);
      const ink = mix(color, 0x493348, dark * (coverage < 0.85 ? 0.53 : 0.32));
      const rgb = mix(ink, 0xffdfaa, bright * 0.28);
      const x = dx / density, y = dy / density;
      xs.push(x);
      ys.push(y);
      colorsOut.push(rgb);
      opacity.push(smooth(0.07, 0.61, coverage));
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
    }
  }
  const pixels = {
    length: xs.length, dx: Float32Array.from(xs), dy: Float32Array.from(ys),
    rgb: Uint32Array.from(colorsOut), alpha: Float32Array.from(opacity),
  };
  return { pixels, x0: Math.floor(x0), y0: Math.floor(y0), x1: Math.ceil(x1), y1: Math.ceil(y1) };
}

function bake(id: MarchUnit, spec: SpriteRigSpec, left: boolean, density: number, pose: RigPose, view: RigView) {
  const { spec: original, scale } = models[id];
  const angle = spec.hdViews?.[view];
  const draw = angle ?? spec.hdDraw;
  if (!draw) throw new Error(`行军单位缺少战斗绘谱 ${id}`);
  const w = spec.width ?? HD_SPRITE_WIDTH, h = spec.height ?? HD_SPRITE_HEIGHT;
  const anchor = spec.originX ?? HD_ORIGIN_X, oy = spec.originY ?? HD_ORIGIN_Y;
  const ox = left ? w - anchor : anchor;
  let aura: AuraFrame | undefined;
  const colors = renderHdRigFrameToRgba((pen, current) => {
    if (angle) aura = angle(pen, current) || undefined;
    else draw(pen, current);
  }, pose, left, 'body', w, h, spec.authoredOutline);
  // 随战斗绘谱的像素密度调整采样步长，脚下阴影、提灯和地图占地仍按兵种比例计算。
  const ratio = (spec.renderScale ?? 1) / (original.renderScale ?? 1);
  const spacing = scale * ratio;
  return { ...reduceFrame(colors, w, h, ox, oy, spacing * density, density), scale, density, spacing, aura, left };
}

// 军团面板仍然取战斗原画，避免把地图上的小人二次放大。
export function marchPortrait(id: MarchUnit) {
  const spec = activeModel(id, models[id].spec);
  const width = spec.width ?? HD_SPRITE_WIDTH, height = spec.height ?? HD_SPRITE_HEIGHT;
  const pixels = renderHdRigFrameToRgba(spec.hdDraw!, rigPoses(spec, 'idle')[0], false, 'body', width, height, spec.authoredOutline);
  // 只裁掉出招用的外沿，保持军团小像沿用原稿尺寸。
  if (spec.poses) {
    const { x, y, w, h } = spec.portraitCrop;
    const out = new Uint8ClampedArray(w * h * 4);
    for (let row = 0; row < h; row++) {
      const offset = ((row + y) * width + x) * 4;
      out.set(pixels.subarray(offset, offset + w * 4), row * w * 4);
    }
    return { pixels: out, width: w, height: h };
  }
  return { pixels, width, height };
}

// 高清原画只在近景增加采样密度。旧绘谱、远景及平面地图都沿用原来的缓存。
export function marchDensity(actor: MarchActor, screenScale: number) {
  if (screenScale < 2.9) return 2;
  const id = typeof actor === 'string' ? actor : actor.id;
  const original = models[id].spec;
  const spec = activeModel(id, original);
  return (spec.renderScale ?? 1) < (original.renderScale ?? 1) ? 4 : 2;
}

// 行军只表现巡航和悬停，脚下的格心与投影始终留在地面。
export function marchLift(actor: MarchActor, time: number, moving: boolean) {
  const flight = models[typeof actor === 'string' ? actor : actor.id].flight;
  if (!flight) return 0;
  return moving ? 3.2 + Math.sin((time * flight.frequency - 0.24) * Math.PI * 2) * 0.34 * flight.stroke
    : 2.7 + Math.sin(time * 2.8) * 0.42;
}

// 网格、影子和远景图块从同一姿势取样，换视角和切换远近时不重启动作。
export function marchPose(actor: MarchActor, t: number, moving: boolean, left: boolean, view: RigView) {
  const id = typeof actor === 'string' ? actor : actor.id;
  const spec = activeModel(id, models[id].spec);
  const state = moving ? 'move' : 'idle';
  const sequence = rigPoses(spec, state);
  const rate = moving ? (models[id].flight?.frequency ?? 3) * 4 : 5;
  const pose = typeof actor === 'string' ? sequence[poseIndex(state, sequence.length, t * rate)] : actor.pose;
  const angle = spec.hdViews ? view : 1;
  const flip = left && angle !== 0 && angle !== 4;
  const original = models[id];
  const spacing = original.scale * (spec.renderScale ?? 1) / (original.spec.renderScale ?? 1);
  return { id, pose, spec, angle, flip, spacing, scale: original.scale };
}

export type MarchSample = ReturnType<typeof marchPose>;
// 六系共用最近访问的缩绘。轮看整本名册时，空间按实际色点数量回收，不给每一位都常驻几十帧。
const versions = new WeakMap<SpriteRigSpec, number>();
let nextVersion = 0;
const frames = new Map<string, ReturnType<typeof bake>>();
const pixelLimit = 1024 * 1024;
let cachedPixels = 0;

export function marchFrame(actor: MarchActor, t: number, moving: boolean, left = false, density = 1, view: RigView = 1) {
  return flatFrame(marchPose(actor, t, moving, left, view), density);
}

export function flatFrame({ id, spec, flip, pose, angle }: MarchSample, density: number) {
  let version = versions.get(spec);
  if (version === undefined) {
    version = nextVersion++;
    versions.set(spec, version);
  }
  const key = [id, version, flip, angle, density, pose.state, pose.frame].join('.');
  let frame = frames.get(key);
  if (frame) {
    frames.delete(key);
  } else {
    frame = bake(id, spec, flip, density, pose, angle);
    cachedPixels += frame.pixels.length;
    for (const [oldKey, old] of frames) {
      if (cachedPixels <= pixelLimit && frames.size < 384) break;
      frames.delete(oldKey);
      cachedPixels -= old.pixels.length;
    }
  }
  frames.set(key, frame);
  return frame;
}
