import { Container, Sprite } from 'pixi.js';
import type { BattleState } from '@core/types';
import type { UnitVisualNode } from './types';

/** 使用稳定的待机轮廓，避免悬浮、呼吸或鼠标移入时邻兵来回挪动。 */
function project(node: UnitVisualNode, dx: number, size: number) {
  const { baked } = node;
  const scale = node.spriteScale * (baked.renderScale ?? 1) * size;
  const w = baked.width * scale, h = baked.height * scale;
  const left = node.baseX + dx - baked.anchorX * w;
  const top = node.baseY - (node.isFloating ? 5 : 0) - baked.anchorY * h;
  // 待机时，长武器和翅膀给出招留出的空白不必逐点参与重叠计算。
  const bounds = baked.silhouette, flipped = node.facing === 'left';
  return {
    node, baked, dx, size, left, top, flipped, footprint: node.footprint,
    opaqueLeft: left + (flipped ? baked.width - bounds.right : bounds.left) * scale,
    opaqueTop: top + bounds.top * scale,
    right: left + (flipped ? baked.width - bounds.left : bounds.right) * scale,
    bottom: top + bounds.bottom * scale,
    inv: 1 / scale, mass: Math.max(1, bounds.weight * scale * scale),
  };
}

type Pose = ReturnType<typeof project>;

function sample(p: Pose, x: number, y: number) {
  const { width, height, silhouette } = p.baked;
  const col = Math.floor((x - p.left) * p.inv);
  const row = Math.floor((y - p.top) * p.inv);
  if (col < 0 || col >= width || row < 0 || row >= height) return 0;
  return silhouette.pixels[row * width + (p.flipped ? width - 1 - col : col)];
}

/** 以被遮住比例更高的一方为准，小体型的脸被大翅膀盖住也要让位。 */
function overlap(a: Pose, b: Pose, cutoff = Infinity) {
  const x0 = Math.ceil(Math.max(a.opaqueLeft, b.opaqueLeft)), x1 = Math.min(a.right, b.right);
  const y0 = Math.ceil(Math.max(a.opaqueTop, b.opaqueTop)), y1 = Math.min(a.bottom, b.bottom);
  if (x0 >= x1 || y0 >= y1) return 0;
  const aw = a.baked.width, bw = b.baked.width;
  const ap = a.baked.silhouette.pixels, bp = b.baked.silhouette.pixels;
  const limitA = cutoff * a.mass, limitB = cutoff * b.mass;
  let wa = 0, wb = 0;
  for (let y = y0; y < y1; y++) {
    // 交集已限制在两张轮廓内。行偏移只算一次，超过候选代价后不再扫描余下各行。
    const ay = Math.floor((y - a.top) * a.inv) * aw;
    const by = Math.floor((y - b.top) * b.inv) * bw;
    for (let x = x0; x < x1; x++) {
      const ax = Math.floor((x - a.left) * a.inv);
      const first = ap[ay + (a.flipped ? aw - 1 - ax : ax)];
      if (!first) continue;
      const bx = Math.floor((x - b.left) * b.inv);
      const second = bp[by + (b.flipped ? bw - 1 - bx : bx)];
      if (!second) continue;
      wa += first;
      wb += second;
    }
    if (wa > limitA || wb > limitB) return Infinity;
  }
  return Math.max(wa / a.mass, wb / b.mass);
}

const standardCost = (dx: number, size: number) =>
  (dx ? 0.008 + dx * dx * 0.0015 : 0) + (1 - size) * 0.65;
const small = { shifts: [0, -3, 3], sizes: [1], cost: standardCost };
const wide = { shifts: [0, -4, 4], sizes: [1, 0.92], cost: standardCost };
const large = { shifts: [0, -3, 3, -6, 6], sizes: [1, 0.93, 0.86], cost: standardCost };
// 点绘的扇、铃、弓梢都伸到身体两侧，用少量横移保留这些窄轮廓之间的空隙。
const painted = {
  shifts: [0, -3, 3, -6, 6, -8, 8],
  sizes: [1, 0.94, 0.9],
  cost: (dx: number, size: number) => (dx ? 0.001 + dx * dx * 0.00013 : 0) + (1 - size) * 0.12,
};

function bestPose(node: UnitVisualNode, others: Pose[]) {
  const neutral = project(node, 0, 1);
  const options = neutral.baked.authoredOutline ? painted
    : node.footprint === '2x2' ? large : node.footprint === '1x1' ? small : wide;
  let best = neutral;
  let lowest = Infinity;
  for (const size of options.sizes) {
    for (const dx of options.shifts) {
      // 微小相交保留原位，明显挤压时优先横向错开，最后才收小大体型。
      let cost = options.cost(dx, size);
      if (cost >= lowest) continue;
      const pose = cost ? project(node, dx, size) : neutral;
      for (const other of others) {
        if (other.node === node) continue;
        cost += overlap(pose, other, lowest - cost);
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
  if (node.appliedFrame) node.flashSprite.texture = node.appliedFrame.flash;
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
  const { baked } = node;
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

const arrangements = new WeakMap<Map<string, UnitVisualNode>, { input: Pose[]; output: Pose[] }>();

function samePlacement(a: Pose, b: Pose) {
  return a.node === b.node && a.baked === b.baked && a.left === b.left && a.top === b.top &&
    a.flipped === b.flipped && a.inv === b.inv && a.footprint === b.footprint;
}

/** 站位、朝向和绘谱不变时复用上次排布。幻象、隐身和焦点引起的描边变化仍按当前战况处理。 */
export function arrangeUnits(nodes: Map<string, UnitVisualNode>, state: BattleState) {
  const input: Pose[] = [];
  for (const node of nodes.values()) {
    if (!node.container.visible || state.units[node.unitId]?.status !== 'alive') continue;
    input.push(project(node, 0, 1));
  }
  input.sort((a, b) => a.node.baseY - b.node.baseY);
  const previous = arrangements.get(nodes);
  let poses = previous?.output;
  if (!previous || !poses || input.length !== previous.input.length || !input.every((p, i) => samePlacement(p, previous.input[i]))) {
    poses = input.slice();
    // 第二次调整允许后排利用前排让出的空间。
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < poses.length; i++) {
        poses[i] = bestPose(poses[i].node, poses);
      }
    }
    arrangements.set(nodes, { input, output: poses });
  }
  for (const pose of poses) {
    const { node, dx, size } = pose;
    const crowded = !pose.baked.authoredOutline && !node.isIllusion && node.modelLayer.alpha === 1 &&
      poses.some(other => other !== pose && overlap(pose, other, 0.01) > 0.01);
    if (crowded) ensureRim(node);
    if (node.rim) node.rim.visible = crowded;
    if (node.layoutX !== dx || node.layoutScale !== size || crowded) applyUnitSpacing(node, dx, size);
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
