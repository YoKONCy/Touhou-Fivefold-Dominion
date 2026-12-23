import { Container, Sprite } from 'pixi.js';
import type { BattleState } from '@core/types';
import { getBakedVoxelSpriteSet } from '../voxelSprites';
import type { UnitVisualNode } from './types';

/** 使用稳定的待机轮廓，避免悬浮、呼吸或鼠标移入时邻兵来回挪动。 */
function project(node: UnitVisualNode, dx: number, size: number) {
  const baked = getBakedVoxelSpriteSet(node.blueprintId);
  const scale = node.spriteScale * (baked.renderScale ?? 1) * size;
  const w = baked.width * scale, h = baked.height * scale;
  const left = node.baseX + dx - baked.anchorX * w;
  const top = node.baseY - (node.isFloating ? 5 : 0) - baked.anchorY * h;
  return {
    node, baked, dx, size, left, top, right: left + w, bottom: top + h,
    inv: 1 / scale, mass: Math.max(1, baked.silhouette.weight * scale * scale),
  };
}

type Pose = ReturnType<typeof project>;

function sample(p: Pose, x: number, y: number) {
  const { width, height, silhouette } = p.baked;
  const col = Math.floor((x - p.left) * p.inv);
  const row = Math.floor((y - p.top) * p.inv);
  if (col < 0 || col >= width || row < 0 || row >= height) return 0;
  return silhouette.pixels[row * width + (p.node.facing === 'left' ? width - 1 - col : col)];
}

/** 以被遮住比例更高的一方为准，小体型的脸被大翅膀盖住也要让位。 */
function overlap(a: Pose, b: Pose) {
  const x0 = Math.ceil(Math.max(a.left, b.left)), x1 = Math.min(a.right, b.right);
  const y0 = Math.ceil(Math.max(a.top, b.top)), y1 = Math.min(a.bottom, b.bottom);
  if (x0 >= x1 || y0 >= y1) return 0;
  let wa = 0, wb = 0;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const first = sample(a, x, y);
      if (!first) continue;
      const second = sample(b, x, y);
      if (!second) continue;
      wa += first;
      wb += second;
    }
  }
  return Math.max(wa / a.mass, wb / b.mass);
}

const small = { shifts: [0, -3, 3], sizes: [1] };
const wide = { shifts: [0, -4, 4], sizes: [1, 0.92] };
const large = { shifts: [0, -3, 3, -6, 6], sizes: [1, 0.93, 0.86] };

function bestPose(node: UnitVisualNode, others: Pose[]) {
  const options = node.footprint === '2x2' ? large : node.footprint === '1x1' ? small : wide;
  const neutral = project(node, 0, 1);
  let best = neutral;
  let lowest = Infinity;
  for (const size of options.sizes) {
    for (const dx of options.shifts) {
      // 微小相交保留原位，明显挤压时优先横向错开，最后才收小大体型。
      let cost = (dx ? 0.008 + dx * dx * 0.0015 : 0) + (1 - size) * 0.65;
      if (cost >= lowest) continue;
      const pose = cost ? project(node, dx, size) : neutral;
      for (const other of others) {
        if (other.node === node) continue;
        cost += overlap(pose, other);
        if (cost >= lowest) break;
      }
      if (cost < lowest) {
        lowest = cost;
        best = pose;
      }
    }
  }
  return best;
}

/** 复用受击闪白贴图描一圈像素边，避免为每个棋子开滤镜和离屏缓冲。 */
function ensureRim(node: UnitVisualNode) {
  if (node.rim) return;
  const rim = new Container<Sprite>();
  for (const [x, y] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    const edge = new Sprite(node.flashSprite.texture);
    edge.position.set(x, y);
    rim.addChild(edge);
  }
  rim.y = node.bodySprite.y;
  rim.tint = 0x201929;
  node.modelLayer.addChildAt(rim, 0);
  node.rim = rim;
}

export function applyUnitSpacing(node: UnitVisualNode, dx: number, size: number) {
  const baked = getBakedVoxelSpriteSet(node.blueprintId);
  const scale = node.spriteScale * (baked.renderScale ?? 1) * size;
  node.layoutX = dx;
  node.layoutScale = size;
  node.visualHeadHeight = baked.visualHeadHeight * size;
  // 改贴图锚点，保留脚环、移动动画及投掷动作的原始坐标系。
  const anchorX = baked.anchorX - dx / (baked.width * scale);
  const sprites = [node.bodySprite, node.glowSprite, node.flashSprite, node.illusionGhostSprite];
  if (node.rim) sprites.push(...node.rim.children);
  for (const sprite of sprites) {
    sprite.anchor.set(anchorX, baked.anchorY);
    sprite.scale.set(scale);
  }
  node.shadow.x = dx;
  node.badgeContainer.pivot.x = -dx;
}

/** 仅在战局同步时排布。两次局部调整，第二次允许后排利用前排让出的空间。 */
export function arrangeUnits(nodes: Map<string, UnitVisualNode>, state: BattleState) {
  const poses: Pose[] = [];
  for (const node of nodes.values()) {
    if (!node.container.visible || state.units[node.unitId]?.status !== 'alive') continue;
    poses.push(project(node, 0, 1));
  }
  poses.sort((a, b) => a.node.baseY - b.node.baseY);
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < poses.length; i++) {
      poses[i] = bestPose(poses[i].node, poses);
    }
  }
  for (const pose of poses) {
    const { node, dx, size } = pose;
    const crowded = !node.isIllusion && node.modelLayer.alpha === 1 &&
      poses.some(other => other !== pose && overlap(pose, other) > 0.01);
    if (crowded) ensureRim(node);
    if (node.rim) node.rim.visible = crowded;
    applyUnitSpacing(node, dx, size);
  }
}

/** 优先选中实体轮廓，保留躯干容错区，但不让透明空隙抢走后方目标。 */
export function torsoHit(node: UnitVisualNode, x: number, y: number): number {
  if (y > node.baseY + 2) return 0;
  const pose = project(node, node.layoutX, node.layoutScale);
  const pixel = sample(pose, x, y);
  const halfWidth = 10 * node.spriteScale * node.layoutScale;
  const height = Math.max(29, node.visualHeadHeight) * node.spriteScale + (node.isFloating ? 5 : 0);
  if (pixel === 4) return 2;
  if (Math.abs(x - node.baseX - node.layoutX) > halfWidth || y < node.baseY - height) return 0;
  return pixel ? 2 : 1;
}

/** 聚焦时连翅膀、武器也可选中，轮廓内的透明空隙仍可指向后方。 */
export function hitsUnitSilhouette(node: UnitVisualNode, x: number, y: number): boolean {
  const pose = project(node, node.layoutX, node.layoutScale);
  const dy = node.bodySprite.y + (node.isFloating ? 5 : 0);
  return sample(pose, x - node.bodySprite.x, y - dy) > 0;
}

/** 兵牌跟随所属棋子淡出，压住焦点模型的外来兵牌再额外淡化。 */
export function revealFocusedUnit(nodes: Map<string, UnitVisualNode>, focused?: UnitVisualNode) {
  const target = focused?.container.visible ? project(focused, focused.layoutX, focused.layoutScale) : null;
  for (const node of nodes.values()) {
    let alpha = 1;
    if (target && node !== focused && node.badgeContainer.visible) {
      const badge = node.badgeContainer;
      const bounds = badge.getLocalBounds();
      const x0 = badge.x + node.layoutX + bounds.minX;
      for (let x = x0; x < x0 + bounds.width; x += 2) {
        if (sample(target, x, badge.y) || sample(target, x, badge.y - 2) || sample(target, x, badge.y + 2)) {
          alpha = 0.22;
          break;
        }
      }
    }
    node.badgeBg.alpha = node.badgeText.alpha = node.shieldText.alpha = alpha * node.focusLayer.alpha;
  }
}
