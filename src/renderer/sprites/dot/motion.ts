import type { RigPose, RigView, SpriteAnimState } from '../voxel/types';
import { sampleKeys } from '../motionCurves';

// 待机首帧同时供头像与静态展示使用。步伐在第 0、4 帧落地，攻击在第 2 帧出手。
// 步幅、提膝、头发和手臂各有自己的重心转移，不把整张画上下平移。
function keyframes(state: SpriteAnimState, count: number): RigPose[] {
  return Array.from({ length: count }, (_, frame) => {
    const phase = frame / count;
    const base = {
      state, frame, phase, leanX: 0, breathY: 0, stepLift: 0, stride: 0, flutter: 0,
      armAction: 0, slashAlpha: 0, blink: false, expr: 'normal' as const,
    };
    if (state === 'idle') {
      const angle = phase * Math.PI * 2;
      return {
        ...base, blink: frame === 9,
        breathY: -Math.sin(angle) * 1.35, flutter: Math.sin(angle),
        armAction: (Math.cos(angle) - 1) * 0.06,
      };
    }
    if (state === 'move') return {
      ...base, expr: 'focus',
      leanX: [3, 4, 4, 3, 3, 4, 4, 3][frame],
      breathY: [0, 1, -1, -3, 0, 1, -1, -3][frame],
      stride: [1, 0.72, 0.07, -0.67, -1, -0.72, -0.07, 0.67][frame],
      stepLift: [0, 5, 10, 6, 0, 5, 10, 6][frame],
      armAction: [-0.8, -1, -0.35, 0.3, 0.8, 1, 0.35, -0.3][frame],
      flutter: [0.9, 0.6, 0.2, 0.4, 1, 0.7, 0.25, 0.35][frame],
    };
    if (state === 'guard') return {
      ...base, expr: frame < 5 ? 'focus' : 'normal',
      leanX: [0, -2, -3, -2, -1, 0][frame],
      breathY: [1, 2, 4, 4, 2, 0][frame],
      armAction: [0.15, 0.65, 1, 0.92, 0.4, 0.05][frame],
      flutter: [0.2, 0.75, 0.5, -0.36, -0.58, -0.14][frame],
    };
    if (state === 'melee') return {
      ...base, expr: frame < 6 ? 'focus' : 'normal',
      leanX: [-1, -3, 2, 7, 8, 5, 2, 0][frame],
      breathY: [1, 3, 1, 0, 1, 2, 1, 0][frame],
      armAction: [-0.4, -0.8, 0.42, 0.98, 1, 0.55, 0.23, 0.1][frame],
      flutter: [-0.2, -0.6, 0.8, 1.25, 1, 0.52, -0.1, -0.3][frame],
    };
    if (state === 'followup') return {
      ...base, expr: frame < 6 ? 'focus' : 'normal',
      leanX: [-1, -3, 2, 6, 5, 4, 1, 0][frame],
      breathY: [2, 4, 3, 0, -2, -2, -1, 0][frame],
      armAction: [0.5, 0.76, 1, 0.57, 0.17, -0.32, -0.15, 0][frame],
      flutter: [-0.27, -0.4, 0.7, 1.2, 1.5, 1.05, 0.42, -0.26][frame],
    };
    if (state === 'throw') return {
      ...base, expr: frame < 7 ? 'focus' : 'normal',
      leanX: [2, 8, 6, 2, -1, 4, 9, 2][frame],
      breathY: [2, 7, 4, -1, -4, -1, 6, 2][frame],
      armAction: [0.1, 0.38, 0.52, -0.3, -0.9, 0.8, 1, 0.2][frame],
      flutter: [0.1, 0.45, -0.75, -1, -0.1, 1.2, 0.6, -0.25][frame],
    };
    if (state === 'cast') return {
      ...base, expr: frame < 6 ? 'focus' : 'normal',
      leanX: [0, -3, -2, 4, 5, 2, 0, 0][frame],
      breathY: [0, 2, 0, -4, -3, -1, 1, 0][frame],
      armAction: [0, 0.25, 0.72, 1, 0.92, 0.55, 0.18, 0][frame],
      flutter: [0, -0.45, 0.2, 1.08, 1.5, 1.1, 0.42, 0][frame],
    };
    if (state === 'attack') return {
      ...base, expr: frame < 6 ? 'focus' : 'normal',
      leanX: [-2, -4, 5, 8, 7, 5, 2, 1][frame],
      breathY: [1, 2, -1, 1, 2, 1, 0, 0][frame],
      armAction: [-0.5, -1, 0.65, 1, 0.9, 0.56, 0.24, 0.1][frame],
      slashAlpha: [0, 0, 1, 1, 0.7, 0.35, 0, 0][frame],
      flutter: [-0.35, -0.7, 0.55, 1.2, 1.4, 0.9, 0.15, -0.2][frame],
    };
    return {
      ...base, expr: frame < 3 ? 'hurt' : 'normal', blink: frame < 3,
      leanX: [-6, -7, -3, -1][frame], breathY: [0, 3, 2, 1][frame],
      armAction: [-0.86, -0.6, -0.24, 0.12][frame], flutter: [-1.1, -0.35, 0.6, 0.38][frame],
    };
  });
}

// 在绘谱的坐标和角度上补间，再交给像素画笔。原画索引仍负责箭矢离手、睁眼等离散事件。
function poses(state: SpriteAnimState, count: number): RigPose[] {
  const keys = keyframes(state, count);
  if (state === 'idle' || state === 'guard') return keys;
  const cyclic = state === 'move';
  const result: RigPose[] = [];
  for (let i = 0; i < count; i++) {
    result.push({ ...keys[i], frame: i * 2, key: i });
    const next = { ...keys[i], frame: i * 2 + 1, key: i + 0.5, phase: (i + 0.5) / count };
    for (const name of ['leanX', 'breathY', 'stride', 'stepLift', 'flutter', 'armAction', 'slashAlpha'] as const) {
      next[name] = sampleKeys(keys.map(k => k[name]), next.key, cyclic);
    }
    result.push(next);
  }
  return result;
}

export const basePoses = {
  idle: poses('idle', 12),
  move: poses('move', 8),
  attack: poses('attack', 8),
  hit: poses('hit', 4),
  guard: poses('guard', 6),
};

export const casterPoses = { ...basePoses, cast: poses('cast', 8) };
export const archerPoses = { ...basePoses, melee: poses('melee', 8) };
export const hybridPoses = { ...casterPoses, melee: archerPoses.melee };
export const throwPoses = { ...basePoses, throw: poses('throw', 8) };
export const bladePoses = { ...basePoses, followup: poses('followup', 8) };

type Eight = [number, number, number, number, number, number, number, number];

export class Motion {
  constructor(readonly pose: RigPose, readonly view: RigView = 1) { }
  get axial() { return this.view === 0 || this.view === 4; }
  get rear() { return this.view >= 3; }
  get key() { return this.pose.key ?? this.pose.frame; }
  get frame() { return Math.floor(this.key); }
  get flight() { return this.pose.flight; }
  get travel() { return this.moving ? (this.pose.travelWeight ?? 1) : 0; }
  get idle() { return this.pose.state === 'idle'; }
  get moving() { return this.pose.state === 'move'; }
  get striking() { return this.pose.state === 'attack'; }
  get guarding() { return this.pose.state === 'guard'; }
  get close() { return this.pose.state === 'melee'; }
  get following() { return this.pose.state === 'followup'; }
  get throwing() { return this.pose.state === 'throw'; }
  get casting() { return this.pose.state === 'cast'; }
  get hurt() { return this.pose.state === 'hit'; }
  get x() { return this.pose.leanX; }
  get y() { return Math.round(this.pose.breathY); }
  get wind() { return this.pose.flutter; }
  get swing() { return this.pose.armAction; }
  get breath() { return this.idle ? this.pose.flutter : 0; }
  get gait() { return this.pose.stride; }
  get phase() { return this.pose.phase * 2 * Math.PI; }
  guard(...keys: [number, number, number, number, number, number]) { return this.guarding ? keys[this.frame] : 0; }
  melee(...keys: Eight) { return this.close ? sampleKeys(keys, this.key) : 0; }
  follow(...keys: Eight) { return this.following ? sampleKeys(keys, this.key) : 0; }
  attack(...keys: Eight) { return this.striking ? sampleKeys(keys, this.key) : 0; }
  cast(...keys: Eight) { return this.casting ? sampleKeys(keys, this.key) : 0; }
  cycle(keys: Eight, shift = 0) { return sampleKeys(keys, this.key + shift, true) * this.travel; }
  run(...keys: Eight) { return this.moving ? this.cycle(keys) : 0; }
  hit(...keys: [number, number, number, number]) { return this.hurt ? sampleKeys(keys, this.key) : 0; }
}
