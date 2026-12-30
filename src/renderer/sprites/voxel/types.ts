/**
 * 像素骨骼立绘引擎核心类型与默认画布规格定义
 *
 * 供像素画笔、蓝图绘谱与纹理烘焙器共享使用。
 */

import type * as PIXI from 'pixi.js';
import type { HdPixelPainter } from '../../hdPixelEngine';
import type { AuraFrame } from '../aura/brush';

/** 默认旧版骨骼立绘画布宽度（像素） */
export const SPRITE_WIDTH = 48;
/** 默认旧版骨骼立绘画布高度（像素） */
export const SPRITE_HEIGHT = 54;
/** 默认旧版骨骼立绘脚底锚点 X 坐标 */
export const ORIGIN_X = 24;
/** 默认旧版骨骼立绘脚底锚点 Y 坐标 */
export const ORIGIN_Y = 49;

export type SpriteAnimState = 'idle' | 'move' | 'attack' | 'hit' | 'guard' | 'cast' | 'melee' | 'followup' | 'throw';

export interface ReleasePoint {
  /** 相对脚底的发射位置，单位为原稿像素。 */
  x: number;
  y: number;
}

export interface SpriteFrameTextures {
  /** 从站姿到该支撑脚或展翅姿势的过渡，停下时倒序使用。 */
  approach?: SpriteFrameTextures[];
  release?: ReleasePoint;
  aura?: AuraFrame;
  body: PIXI.Texture;
  glow: PIXI.Texture;
  hasGlow?: boolean;
  flash: PIXI.Texture;
}

export interface BakedVoxelSpriteSet {
  /** 原稿已包含完整彩边，拥挤时不再扩张轮廓。 */
  authoredOutline?: boolean;
  /** 兼容默认静帧（取 idle 第 0 帧） */
  rightBody: PIXI.Texture;
  leftBody: PIXI.Texture;
  rightGlow: PIXI.Texture;
  leftGlow: PIXI.Texture;
  rightFlash: PIXI.Texture;
  leftFlash: PIXI.Texture;
  /** 按朝向与动作状态分组的完整多帧动画表 */
  animations: Record<'right' | 'left', Record<SpriteAnimState, SpriteFrameTextures[]>>;
  width: number;
  height: number;
  anchorX: number;
  anchorY: number;
  /** 战场渲染归一缩放倍率（48×54 旧版为 1.0；64×72 新版为 0.78，确保物理身高统一且细节翻倍） */
  renderScale?: number;
  /** 待机首帧真实非透明像素最顶端距脚底锚点的缩放后高度。 */
  visualHeadHeight: number;
  /** 朝右的待机轮廓。头像权重更高，右、下边界不含在内。 */
  silhouette: { pixels: Uint8Array; weight: number; left: number; top: number; right: number; bottom: number };
}

export interface PixelPainter {
  px: (x: number, y: number, color: string, emissive?: boolean) => void;
  rect: (x: number, y: number, w: number, h: number, color: string, emissive?: boolean) => void;
  hline: (x: number, y: number, len: number, color: string, emissive?: boolean) => void;
  vline: (x: number, y: number, len: number, color: string, emissive?: boolean) => void;
  ellipse: (cx: number, cy: number, rx: number, ry: number, color: string, emissive?: boolean) => void;
  poly: (pts: Array<[number, number]>, color: string, emissive?: boolean) => void;
  /** 像素线段（用于挥动武器柄、飘带与利刃光弧） */
  line: (x0: number, y0: number, x1: number, y1: number, color: string, thickness?: number, emissive?: boolean) => void;
}

/** 驱动全身骨骼解构部件的参数化姿态帧 */
export interface RigPose {
  state: SpriteAnimState;
  /** 本状态内帧序号 0..N-1 */
  frame: number;
  /** 绘谱时间，整数对应原画，半格对应重新落笔的关节补间。 */
  key?: number;
  /** 天生飞行的行进姿态。临时获得飞行不会更换原有肢体。 */
  flight?: import('../flight').Flight['kind'];
  /** 起步和收步时四肢从静止到行进的展开比例。 */
  travelWeight?: number;
  /** 0..1 归一化相位 */
  phase: number;
  /** 躯干呼吸竖直偏移（像素） */
  breathY: number;
  /** 身体前倾/后仰水平偏移（正值朝前、负值后撤） */
  leanX: number;
  /** 左/右腿迈步相位（-1..+1） */
  stride: number;
  /** 走路起伏弹跳 */
  stepLift: number;
  /** 飘带/头发/翅膀/尾焰次级波动相位 */
  flutter: number;
  /** 手臂与武器动作：0=自然垂放，-1=蓄力高举后拉，+1=向前挥击突刺，+0.5=收招 */
  armAction: number;
  /** 是否处于眨眼瞬间 */
  blink: boolean;
  /** 面部神态：normal / focus(攻防专注) / hurt(受击紧闭) */
  expr: 'normal' | 'focus' | 'hurt';
  /** 攻击挥砍光弧强度 0..1 */
  slashAlpha: number;
}

/** 水平视角从正面到背面，每档四十五度。负方向由绘谱引擎翻转。 */
export type RigView = 0 | 1 | 2 | 3 | 4;

/** 部件以原稿像素为单位。正深度朝向观察者，横纵斜率相对于部件中心。 */
export interface RigPart {
  profile: 'rounded' | 'sphere' | 'bore';
  // 柄、轴等长部件的深度以握点或支点为准。未指定时以部件中心为准。
  pivot?: readonly [number, number];
  depth: number;
  radius: number;
  thickness: number;
  gloss: number;
  slopeX: number;
  slopeY: number;
  left: number;
  top: number;
  right: number;
  bottom: number;
  // 高字节标识空白、实体和自发光，其余三字节是未经场景调色的原色。
  colors: Uint32Array;
}

export interface RigVolume {
  aura?: AuraFrame;
  width: number;
  height: number;
  parts: RigPart[];
  // 保留原画笔的覆盖顺序，任何被盖住的底色仍在所属部件中。
  owner: Uint16Array;
}

/** 同一姿势的色段依次记录横坐标、纵坐标、长度和色号，按行从左至右且互不覆盖。 */
export interface InkFrame {
  release?: ReleasePoint;
  aura?: AuraFrame;
  spans: Uint16Array;
  colors: { hex: string; lit: boolean }[];
}

export interface SpriteRigSpec {
  /** 战场可从最终色段一次提取本体、发光与闪白三个图层。 */
  inkFrame?: (pose: RigPose) => InkFrame;
  /** 点绘原稿已逐像素指定内外轮廓，保留其间的透明格。 */
  authoredOutline?: boolean;
  /** 有独立关键帧的绘谱可覆盖默认动作，两种场景共用同一份姿势数据。 */
  poses?: Readonly<Partial<Record<SpriteAnimState, readonly RigPose[]>>>;
  /** 可选自定义画布尺寸与锚点（缺省为旧版 48×54；新一代精雕模型为 64×72） */
  width?: number;
  height?: number;
  originX?: number;
  originY?: number;
  renderScale?: number;
  backdropTop: string;
  backdropBottom: string;
  backdropGlow: string;
  avatarCrop: { x: number; y: number; size: number };
  portraitCrop: { x: number; y: number; w: number; h: number };
  draw: (p: PixelPainter, pose: RigPose) => void;
  /** 新一代零抗锯齿 + 部件分层自动内描边精雕绘谱入口（优先于旧版 draw） */
  hdDraw?: (p: HdPixelPainter, pose: RigPose) => void;
  /** 空间地图的多向绘谱。未指定时继续使用默认战斗视角。 */
  hdViews?: Readonly<Record<RigView, (p: HdPixelPainter, pose: RigPose) => AuraFrame | void>>;
  /** 只在空间地图近景需要独立部件时调用。 */
  volume?: (pose: RigPose, view: RigView, reuse?: RigVolume) => RigVolume;
}
