import { CanvasSource, groupD8, Rectangle, Texture } from 'pixi.js';
import { parseHexRgba } from '../../pixelEngine/rasterizer';
import { idleSilhouette } from './painter';
import { optionalStates, poseFallback } from './poses';
import type { InkFrame, RigPose, SpriteAnimState, SpriteFrameTextures, SpriteRigSpec } from './types';

type Tile = { trim: Rectangle; frame: Rectangle };
type Clip = { state: SpriteAnimState; poses: readonly RigPose[] };
type Sequences = Record<SpriteAnimState, SpriteFrameTextures[]>;

// 每个区块留一圈透明像素。高的先放，同一行共用上边线，避免小面积的刀光占用一整张空白帧。
function arrange(tiles: Tile[]) {
  tiles.sort((a, b) => b.frame.height - a.frame.height || b.frame.width - a.frame.width);
  const area = tiles.reduce((sum, { frame }) => sum + (frame.width + 2) * (frame.height + 2), 0);
  const pack = (limit: number) => {
    let x = 0, y = 0, width = 0, height = 0;
    for (const { frame } of tiles) {
      if (x + frame.width + 2 > limit) {
        x = 0;
        y = height;
      }
      frame.x = x + 1;
      frame.y = y + 1;
      x += frame.width + 2;
      width = Math.max(width, x);
      height = Math.max(height, frame.bottom + 1);
    }
    return { width, height };
  };
  const square = pack(Math.min(2048, Math.ceil(Math.sqrt(area))));
  return square.height <= 2048 ? square : pack(2048);
}

function bounds({ spans, colors }: InkFrame, litOnly: boolean) {
  let left = Infinity, top = Infinity, right = 0, bottom = 0;
  for (let i = 0; i < spans.length; i += 4) {
    if (litOnly && !colors[spans[i + 3]].lit) continue;
    left = Math.min(left, spans[i]);
    top = Math.min(top, spans[i + 1]);
    right = Math.max(right, spans[i] + spans[i + 2]);
    bottom = Math.max(bottom, spans[i + 1] + 1);
  }
  return right > left ? new Rectangle(left, top, right - left, bottom - top) : undefined;
}

// 彩边已在原稿里。每个姿势绘制一次，三层取同一份最终色段，双朝向只各存一个纹理视图。
export function bakeInkAtlas(paint: (pose: RigPose) => InkFrame, clips: Clip[], width: number, height: number,
  crop: SpriteRigSpec['avatarCrop']) {
  const tiles: Tile[] = [];
  const tile = (trim: Rectangle) => {
    const part = { trim, frame: new Rectangle(0, 0, trim.width, trim.height) };
    tiles.push(part);
    return part;
  };
  const empty = tile(new Rectangle(0, 0, 1, 1));
  const prepare = (pose: RigPose) => {
    const ink = paint(pose);
    const body = bounds(ink, false);
    const glow = bounds(ink, true);
    return { ink, body: body ? tile(body) : empty, flash: body ? tile(body) : empty, glow: glow ? tile(glow) : empty };
  };
  const records = clips.map(({ state, poses }) => {
    const frames = poses.map(prepare);
    const contacts: number[] = [];
    // 先绘完整循环，再为左右落脚和展翼补两档过渡。变身飞行的两种形态没有共同关节。
    if (state === 'move' && poses.length && poses[0].flight !== 'bat' && poses[0].flight !== 'wisp') {
      contacts.push(0);
      if (!poses[0].flight && poses.length % 2 === 0) contacts.push(poses.length / 2);
      for (const i of contacts) {
        const p = poses[i];
        for (const weight of [0.3, 0.7]) {
          frames.push(prepare({
            ...p, travelWeight: weight,
            leanX: p.leanX * weight, breathY: p.breathY * weight + Math.sin(weight * Math.PI) * 1.4,
            stride: p.stride * weight, stepLift: p.stepLift * weight,
            armAction: p.armAction * weight, flutter: p.flutter * weight,
          }));
        }
      }
    }
    return { state, frames, contacts, period: poses.length };
  });
  const canvas = document.createElement('canvas');
  const layout = arrange(tiles);
  canvas.width = layout.width;
  canvas.height = layout.height;
  const ctx = canvas.getContext('2d')!;
  const image = ctx.createImageData(layout.width, layout.height);
  // 使用同一块缓冲区的两个视图，把色板转为本机字序。每条色段只需一次整段写入。
  const pixels = new Uint32Array(image.data.buffer);
  const entry = new Uint8Array(4), word = new Uint32Array(entry.buffer);
  const words = new Map<string, number>();
  const idle = new Uint8Array(width * height);
  const offset = ({ frame, trim }: Tile) => frame.x - trim.x + (frame.y - trim.y) * layout.width;
  for (const { state, frames } of records) {
    for (const frame of frames) {
      const { spans, colors } = frame.ink;
      const palette = colors.map(({ hex }) => {
        let value = words.get(hex);
        if (value === undefined) {
          entry.set(parseHexRgba(hex));
          value = word[0];
          words.set(hex, value);
        }
        return value;
      });
      const body = offset(frame.body), flash = offset(frame.flash), glow = offset(frame.glow);
      const solid = state === 'idle' && frame === frames[0] ? colors.map(({ hex }) => parseHexRgba(hex)[3] > 20) : undefined;
      for (let j = 0; j < spans.length; j += 4) {
        const x = spans[j], y = spans[j + 1], length = spans[j + 2], id = spans[j + 3];
        const start = x + y * layout.width;
        const lit = colors[id].lit;
        const rgba = palette[id];
        if (solid?.[id]) idle.fill(1, x + y * width, x + y * width + length);
        pixels.fill(0xffffffff, start + flash, start + flash + length);
        pixels.fill(rgba, start + body, start + body + length);
        if (lit) pixels.fill(rgba, start + glow, start + glow + length);
      }
    }
  }
  ctx.putImageData(image, 0, 0);
  const source = new CanvasSource({ resource: canvas, scaleMode: 'nearest' });
  const orig = new Rectangle(0, 0, width, height);
  const side = (flip: boolean) => {
    const result = {} as Sequences;
    const view = ({ frame, trim }: Tile) => new Texture({
      source, frame, orig,
      // 左向同时翻转留白。兵器伸出一侧时，脚底的锚点仍在同一位置。
      trim: flip ? new Rectangle(width - trim.right, trim.y, trim.width, trim.height) : trim,
      rotate: flip ? groupD8.MIRROR_HORIZONTAL : 0,
    });
    const clear = view(empty);
    for (const { state, frames, contacts, period } of records) {
      const sequence: SpriteFrameTextures[] = frames.map(({ body, glow, flash, ink: { release, aura } }) => ({
        aura,
        release: flip && release ? { x: -release.x, y: release.y } : release,
        body: view(body), flash: view(flash), glow: glow === empty ? clear : view(glow), hasGlow: glow !== empty,
      }));
      for (const i of contacts) sequence[i].approach = sequence.splice(period, 2);
      result[state] = sequence;
    }
    for (const state of optionalStates) result[state] ??= result[poseFallback[state]];
    return result;
  };
  return {
    animations: { right: side(false), left: side(true) },
    silhouette: idleSilhouette(width, height, crop, i => !!idle[i]),
  };
}
