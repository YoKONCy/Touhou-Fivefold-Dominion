/**
 * 像素骨骼立绘总表装配、多状态纹理烘焙与立绘/头像导出缓存层
 */

import { CanvasSource, Rectangle, Texture } from 'pixi.js';
import { bakeInkAtlas } from './inkAtlas';
import { FACTION_RIG_SPECS } from '../../factionSprites';
import { HD_RIG_SPECS } from '../originals';
import { activeModel } from '../modelEdition';
import { RIG_SPECS } from './coreBlueprints';
import { getCustomAvatarUrl } from './customAvatars';
import { optionalStates, poseFallback, rigPoses } from './poses';
import {
  drawSubtlePixelFrameBackdrop,
  readIdleSilhouette,
  renderRigFrameToCanvas,
} from './painter';
import {
  ORIGIN_X,
  ORIGIN_Y,
  SPRITE_HEIGHT,
  SPRITE_WIDTH,
  type BakedVoxelSpriteSet,
  type RigPose,
  type SpriteAnimState,
  type SpriteFrameTextures,
  type SpriteRigSpec,
} from './types';

// 活跃棋子持有图集。阵容替换后，永久登记的绘谱不再阻止旧图集回收。
const spriteCache = new WeakMap<SpriteRigSpec, WeakRef<BakedVoxelSpriteSet>>();
const idleCanvasesCache = new WeakMap<SpriteRigSpec, HTMLCanvasElement[]>();
const portraitFramesCache = new Map<string, string[]>();
const avatarDataCache = new Map<string, string>();

function getRigSpec(blueprintId: string): SpriteRigSpec {
  return (
    HD_RIG_SPECS[blueprintId] ??
    RIG_SPECS[blueprintId] ??
    FACTION_RIG_SPECS[blueprintId] ??
    RIG_SPECS.creature_kedama
  );
}

/** 供离线像素审稿脚本读取任意单位骨骼规格 */
export function getVoxelSpriteSpecForAudit(blueprintId: string): SpriteRigSpec | undefined {
  const spec = HD_RIG_SPECS[blueprintId] ?? RIG_SPECS[blueprintId] ?? FACTION_RIG_SPECS[blueprintId];
  return spec && activeModel(blueprintId, spec);
}

function getIdleBodyCanvases(spec: SpriteRigSpec): HTMLCanvasElement[] {
  const cached = idleCanvasesCache.get(spec);
  if (cached) return cached;
  const poses = rigPoses(spec, 'idle');
  const canvases = poses.map((pose) => renderRigFrameToCanvas(spec, pose, false, 'body'));
  idleCanvasesCache.set(spec, canvases);
  return canvases;
}

/**
 * 导出同一份像素立绘的动态待机立绘序列
 * 支持传入目标输出尺寸（如 96 / 112 / 144），严格采用整数倍像素放大且与 CSS 显示框 1:1 对齐，
 * 彻底杜绝浏览器二次近邻降采样造成的大小眼、断线与像素畸变！
 */
export function getVoxelPortraitFrames(blueprintId: string, outSize = 112): string[] {
  const customUrl = getCustomAvatarUrl(blueprintId);
  if (customUrl) return [customUrl];

  const cacheKey = `${blueprintId}@${outSize}`;
  const cached = portraitFramesCache.get(cacheKey);
  if (cached) return cached;

  const spec = getRigSpec(blueprintId);
  const frames = getIdleBodyCanvases(spec);
  const outW = outSize;
  const outH = outSize;

  // 若目标画布适合完整展示（108~116px 时 2×=96×108），优先完整展示防裁切羽翼/长枪/龙角；
  // 较小圆形魔导书（<=96px）采用头部特写 2×，超大英雄档案（144px）采用 portraitCrop 3×！
  const specW = spec.width ?? SPRITE_WIDTH;
  const specH = spec.height ?? SPRITE_HEIGHT;
  const useAvatar = outSize <= 96;
  const useFullSprite = !useAvatar && outSize <= 116;
  const srcX = useAvatar ? spec.avatarCrop.x : useFullSprite ? 0 : spec.portraitCrop.x;
  const srcY = useAvatar ? spec.avatarCrop.y : useFullSprite ? 0 : spec.portraitCrop.y;
  const srcW = useAvatar ? spec.avatarCrop.size : useFullSprite ? specW : spec.portraitCrop.w;
  const srcH = useAvatar ? spec.avatarCrop.size : useFullSprite ? specH : spec.portraitCrop.h;

  const intScale = Math.max(1, Math.floor(Math.min(outW / srcW, outH / srcH)));
  const dw = srcW * intScale;
  const dh = srcH * intScale;
  const dx = Math.floor((outW - dw) / 2);
  const dy = Math.floor((outH - dh) / 2) + (useAvatar ? 0 : 1);

  const urls = frames.map((src, idx) => {
    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d')!;
    drawSubtlePixelFrameBackdrop(ctx, outW, outH, spec, idx);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(src, srcX, srcY, srcW, srcH, dx, dy, dw, dh);
    return canvas.toDataURL('image/png');
  });

  portraitFramesCache.set(cacheKey, urls);
  return urls;
}

/** 获取单帧清晰立绘（默认取待机第 0 帧） */
export function getVoxelPortraitDataUrl(blueprintId: string, outSize = 144): string {
  return getVoxelPortraitFrames(blueprintId, outSize)[0];
}

/**
 * 直接从同一份精雕像素立绘精准截取头部/核心特写头像
 * 支持指定输出尺寸（32 / 40 / 64 / 80 / 96），确保与 CSS 像素盒 1:1 整数倍完美对齐！
 */
export function getVoxelAvatarDataUrl(blueprintId: string, outSize = 64): string {
  const customUrl = getCustomAvatarUrl(blueprintId);
  if (customUrl) return customUrl;

  const cacheKey = `${blueprintId}@${outSize}`;
  const cached = avatarDataCache.get(cacheKey);
  if (cached) return cached;

  const spec = getRigSpec(blueprintId);
  const src = getIdleBodyCanvases(spec)[0];
  const canvas = document.createElement('canvas');
  canvas.width = outSize;
  canvas.height = outSize;
  const ctx = canvas.getContext('2d')!;
  drawSubtlePixelFrameBackdrop(ctx, outSize, outSize, spec, 0);

  ctx.imageSmoothingEnabled = false;
  const c = spec.avatarCrop;
  const intScale = Math.max(1, Math.floor(outSize / c.size));
  const drawSize = c.size * intScale;
  const offset = Math.floor((outSize - drawSize) / 2);
  ctx.drawImage(src, c.x, c.y, c.size, c.size, offset, offset, drawSize, drawSize);

  const url = canvas.toDataURL('image/png');
  avatarDataCache.set(cacheKey, url);
  return url;
}

/**
 * 获取并缓存指定角色或兵种的完整双向动作图集。
 */
export function getBakedVoxelSpriteSet(blueprintId: string): BakedVoxelSpriteSet {
  const spec = activeModel(blueprintId, getRigSpec(blueprintId));
  const cached = spriteCache.get(spec)?.deref();
  if (cached) return cached;

  const specW = spec.width ?? SPRITE_WIDTH;
  const specH = spec.height ?? SPRITE_HEIGHT;
  const states: SpriteAnimState[] = ['idle', 'move', 'attack', 'hit'];
  for (const state of optionalStates) if (spec.poses?.[state]) states.push(state);
  const clips = states.map((state) => ({ state, poses: rigPoses(spec, state) }));
  const { animations, silhouette } = spec.inkFrame
    ? bakeInkAtlas(spec.inkFrame, clips, specW, specH, spec.avatarCrop)
    : bakeClassicAtlas(spec, clips, specW, specH);

  const specOx = spec.originX ?? ORIGIN_X;
  const specOy = spec.originY ?? ORIGIN_Y;
  const renderScale = spec.renderScale ?? 1;
  const topOpaqueY = silhouette.weight ? silhouette.top : Math.round(specOy * 0.25);
  const visualHeadHeight = Math.max(20, Math.round((specOy - topOpaqueY) * renderScale));

  const set: BakedVoxelSpriteSet = {
    authoredOutline: spec.authoredOutline,
    rightBody: animations.right.idle[0].body,
    leftBody: animations.left.idle[0].body,
    rightGlow: animations.right.idle[0].glow,
    leftGlow: animations.left.idle[0].glow,
    rightFlash: animations.right.idle[0].flash,
    leftFlash: animations.left.idle[0].flash,
    animations,
    width: specW,
    height: specH,
    anchorX: specOx / specW,
    anchorY: specOy / specH,
    renderScale,
    visualHeadHeight,
    silhouette,
  };

  if (typeof WeakRef !== 'undefined') spriteCache.set(spec, new WeakRef(set));
  return set;
}

function bakeClassicAtlas(spec: SpriteRigSpec, clips: { state: SpriteAnimState; poses: readonly RigPose[] }[], specW: number, specH: number) {
  const idleRightBodies = getIdleBodyCanvases(spec);
  const rows = 6;
  const atlas = document.createElement('canvas');
  const frameCount = clips.reduce((count, clip) => count + clip.poses.length, 0);
  const bands = Math.ceil(frameCount / Math.max(1, Math.floor(2048 / specW)));
  const columns = Math.ceil(frameCount / bands);
  atlas.width = specW * columns;
  atlas.height = specH * rows * bands;
  const ctx = atlas.getContext('2d')!;
  const source = new CanvasSource({ resource: atlas, scaleMode: 'nearest' });
  const scratch = document.createElement('canvas');
  const storeFrame = (canvas: HTMLCanvasElement, column: number, row: number): Texture => {
    const frame = new Rectangle(column % columns * specW, (Math.floor(column / columns) * rows + row) * specH, specW, specH);
    ctx.drawImage(canvas, frame.x, frame.y);
    return new Texture({ source, frame });
  };

  const bakeSide = (flipX: boolean) => {
    const result = {} as Record<SpriteAnimState, SpriteFrameTextures[]>;
    const firstRow = flipX ? 3 : 0;
    let nextColumn = 0;
    for (const { state, poses } of clips) {
      result[state] = poses.map((pose, idx) => {
        const column = nextColumn++;
        const bakeLayer = (mode: 'body' | 'glow' | 'flash', row: number) => {
          const canvas = mode === 'body' && !flipX && state === 'idle'
            ? idleRightBodies[idx]
            : renderRigFrameToCanvas(spec, pose, flipX, mode, scratch);
          return storeFrame(canvas, column, firstRow + row);
        };
        return {
          body: bakeLayer('body', 0),
          glow: bakeLayer('glow', 1),
          flash: bakeLayer('flash', 2),
        };
      });
    }
    for (const state of optionalStates) result[state] ??= result[poseFallback[state]];
    return result;
  };

  return {
    animations: { right: bakeSide(false), left: bakeSide(true) },
    silhouette: readIdleSilhouette(idleRightBodies[0], spec.avatarCrop),
  };
}
