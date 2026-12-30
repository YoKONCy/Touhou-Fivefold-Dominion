import type { Encounter } from '../strategy/rehearsal';

// 同源子页面只接收演练快照。返回通道没有战损、资源或大地图指令。
export interface RehearsalPort {
  scene: Encounter;
  ready: () => void;
  leave: (chooseScene: boolean) => void;
  fail: () => void;
  dispose?: () => void;
}

export type RehearsalFrame = HTMLIFrameElement & { rehearsal?: RehearsalPort };
