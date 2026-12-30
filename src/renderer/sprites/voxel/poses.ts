import type { RigPose, SpriteAnimState, SpriteRigSpec } from './types';

// 特殊招式由各绘谱按需提供，旧绘谱继续使用已有动作。
export const poseFallback = {
  guard: 'idle',
  cast: 'attack',
  melee: 'attack',
  followup: 'attack',
  throw: 'attack',
} as const;
export const optionalStates = Object.keys(poseFallback) as (keyof typeof poseFallback)[];

function baseAction(state: SpriteAnimState) {
  return state === 'idle' || state === 'move' || state === 'attack' || state === 'hit' ? state : poseFallback[state];
}

/** 构建通用骨骼动作。 */
export function buildPoseSequence(state: SpriteAnimState): RigPose[] {
  const fallback = baseAction(state);
  if (fallback !== state) return buildPoseSequence(fallback);
  if (state === 'idle') {
    // 6 帧循环：轻柔胸腔呼吸 + 飘带羽翼次级律动 + 第 4 帧自然眨眼！
    return [
      { state, frame: 0, phase: 0 / 6, breathY: 0, leanX: 0, stride: 0, stepLift: 0, flutter: 0, armAction: 0, blink: false, expr: 'normal', slashAlpha: 0 },
      { state, frame: 1, phase: 1 / 6, breathY: -0.6, leanX: 0, stride: 0, stepLift: 0, flutter: 0.7, armAction: 0.08, blink: false, expr: 'normal', slashAlpha: 0 },
      { state, frame: 2, phase: 2 / 6, breathY: -1.1, leanX: 0.4, stride: 0, stepLift: 0, flutter: 1.0, armAction: 0.14, blink: false, expr: 'normal', slashAlpha: 0 },
      { state, frame: 3, phase: 3 / 6, breathY: -0.8, leanX: 0.2, stride: 0, stepLift: 0, flutter: 0.3, armAction: 0.08, blink: false, expr: 'normal', slashAlpha: 0 },
      { state, frame: 4, phase: 4 / 6, breathY: -0.2, leanX: 0, stride: 0, stepLift: 0, flutter: -0.6, armAction: -0.05, blink: true, expr: 'normal', slashAlpha: 0 },
      { state, frame: 5, phase: 5 / 6, breathY: 0.2, leanX: -0.2, stride: 0, stepLift: 0, flutter: -0.9, armAction: -0.08, blink: false, expr: 'normal', slashAlpha: 0 },
    ];
  }
  if (state === 'move') {
    // 4 帧完整迈步/振翅冲刺循环：左脚前跨 → 过渡腾空 → 右脚前跨 → 过渡腾空
    return [
      { state, frame: 0, phase: 0.0, breathY: -0.5, leanX: 2.2, stride: 1.0, stepLift: 0, flutter: 1.0, armAction: 0.35, blink: false, expr: 'focus', slashAlpha: 0 },
      { state, frame: 1, phase: 0.25, breathY: -1.6, leanX: 2.6, stride: 0.2, stepLift: 1.8, flutter: 0.2, armAction: 0.1, blink: false, expr: 'focus', slashAlpha: 0 },
      { state, frame: 2, phase: 0.5, breathY: -0.5, leanX: 2.2, stride: -1.0, stepLift: 0, flutter: -1.0, armAction: -0.35, blink: false, expr: 'focus', slashAlpha: 0 },
      { state, frame: 3, phase: 0.75, breathY: -1.6, leanX: 2.6, stride: -0.2, stepLift: 1.8, flutter: -0.2, armAction: -0.1, blink: false, expr: 'focus', slashAlpha: 0 },
    ];
  }
  if (state === 'attack') {
    // 4 帧打击感经典四段：蓄力抬手后拉 → 猛然前倾挥击+像素剑气 → 满力释放定格 → 优雅收招
    return [
      { state, frame: 0, phase: 0.0, breathY: -1.2, leanX: -2.4, stride: -0.7, stepLift: 0.5, flutter: -1.0, armAction: -1.0, blink: false, expr: 'focus', slashAlpha: 0 },
      { state, frame: 1, phase: 0.35, breathY: 0.6, leanX: 4.0, stride: 1.1, stepLift: 0, flutter: 1.2, armAction: 1.0, blink: false, expr: 'focus', slashAlpha: 1.0 },
      { state, frame: 2, phase: 0.7, breathY: 0.3, leanX: 3.0, stride: 0.9, stepLift: 0, flutter: 0.8, armAction: 0.85, blink: false, expr: 'focus', slashAlpha: 0.6 },
      { state, frame: 3, phase: 1.0, breathY: -0.3, leanX: 0.8, stride: 0.3, stepLift: 0, flutter: 0.2, armAction: 0.25, blink: false, expr: 'normal', slashAlpha: 0 },
    ];
  }
  // hit：2 帧受击后仰皱眉
  return [
    { state, frame: 0, phase: 0.0, breathY: 1.0, leanX: -3.2, stride: -0.5, stepLift: 0, flutter: -1.1, armAction: -0.65, blink: true, expr: 'hurt', slashAlpha: 0 },
    { state, frame: 1, phase: 0.6, breathY: 0.5, leanX: -1.6, stride: -0.2, stepLift: 0, flutter: -0.4, armAction: -0.3, blink: true, expr: 'hurt', slashAlpha: 0 },
  ];
}

const standardPoses = {
  idle: buildPoseSequence('idle'),
  move: buildPoseSequence('move'),
  attack: buildPoseSequence('attack'),
  hit: buildPoseSequence('hit'),
};

export function rigPoses(spec: SpriteRigSpec, state: SpriteAnimState) {
  const fallback = baseAction(state);
  return spec.poses?.[state] ?? spec.poses?.[fallback] ?? standardPoses[fallback];
}

// 行走按路程、出手和受击按战斗时钟采样。补间帧不改变迈步距离、弹道发射和命中时机。
// 待机沿用原帧率，让呼吸及眨眼的间隔随绘谱的长度自然延长。
export function posePeriod(state: SpriteAnimState, count: number) {
  const base = baseAction(state);
  return base === 'idle' ? count : standardPoses[base].length;
}

export function poseIndex(state: SpriteAnimState, count: number, phase: number, loop = true) {
  const index = Math.floor(Math.max(0, phase) * (count / posePeriod(state, count)));
  return loop ? index % count : Math.min(count - 1, index);
}
