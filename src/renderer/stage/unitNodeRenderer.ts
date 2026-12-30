/**
 * 单位视觉节点构建、脚底状态托盘、图层优先级与逐帧动画更新子系统
 */

import * as PIXI from 'pixi.js';
import { poseIndex, posePeriod } from '../sprites/voxel/poses';
import { drawUnitBadge } from './unitBadge';
import { UnitAuras } from './unitAuras';
import { applyUnitSpacing } from './unitSpacing';
import { computeUnitStats } from '@core/modifiers';
import { isConcealed, unitVisibleTo } from '@core/spells/stealth';
import { battlefieldViewer } from '@core/spells/orderTech';
import { resolveUnitSummonKind, type BattleState, type BattleUnit } from '@core/types';
import { TOUHOU_CATALOG } from '@data/battlePresets';
import {
  getBakedVoxelSpriteSet,
  resolveUnitDisplayBlueprintId,
  type SpriteAnimState,
} from '../voxelSprites';
import {
  getBadgeFootOffsetY,
  getFootprintCenterPixel,
  parseColorNumber,
} from './geometry';
import {
  FOOTPRINT_VISUAL_SCALE,
  type UnitNodeRenderContext,
  type UnitVisualNode,
} from './types';

/** 切换绘谱或变身时一起更换贴图、纵深锚点和选取轮廓。 */
export function bindUnitModel(node: UnitVisualNode, blueprintId: string) {
  node.blueprintId = blueprintId;
  node.baked = getBakedVoxelSpriteSet(blueprintId);
  applyUnitSpacing(node, node.layoutX, node.layoutScale);
}

/** 创建单位的体素精灵、脚底光环、一体化兵力血蓝条与氛围点光源节点 */
export function createUnitVisualNode(
  unit: BattleUnit,
  ctx: UnitNodeRenderContext,
): UnitVisualNode {
  const container = new PIXI.Container();
  const blueprintId = resolveUnitDisplayBlueprintId(unit);
  const baked = getBakedVoxelSpriteSet(blueprintId);
  const spriteScale = FOOTPRINT_VISUAL_SCALE[unit.footprint] ?? 1;

  const shadow = new PIXI.Graphics();
  const shadowRx = (unit.kind === 'hero' ? 11 : 9) * spriteScale;
  const shadowRy = 5 * spriteScale;
  shadow.ellipse(0, 2, shadowRx, shadowRy).fill({ color: 0x04060d, alpha: 0.62 });

  // 光环的几何只构建一次。逐帧更新明暗和微小缩放，避免反复剖分椭圆与菱形。
  const rx = (unit.kind === 'hero' ? 16.5 : 13.5) * spriteScale;
  const ry = (unit.kind === 'hero' ? 8.8 : 7.2) * spriteScale;
  const activeHalo = new PIXI.Graphics();
  activeHalo.ellipse(0, 1, rx, ry).fill({ color: 0xfee78c, alpha: 0.15 })
    .stroke({ width: 2.4, color: 0x291a25, alpha: 0.78 });
  activeHalo.ellipse(0, 1, rx, ry).stroke({ width: 1, color: 0xffecac, alpha: 0.94 });
  for (const side of [-1, 1]) {
    const x = side * (rx + 1.5);
    activeHalo.poly([x - 3, 1, x, -1.5, x + 3, 1, x, 3.5], true)
      .fill(0xffdb81).stroke({ width: 1, color: 0x33202b });
  }
  activeHalo.visible = false;
  const baseRing = new PIXI.Graphics();
  const visualSpriteScale = spriteScale * (baked.renderScale ?? 1);
  const illusionGhostSprite = new PIXI.Sprite(unit.facing === 'right' ? baked.rightBody : baked.leftBody);
  illusionGhostSprite.anchor.set(baked.anchorX, baked.anchorY);
  illusionGhostSprite.scale.set(visualSpriteScale);
  illusionGhostSprite.blendMode = 'add';
  illusionGhostSprite.tint = 0x4deeff;
  illusionGhostSprite.alpha = 0;
  illusionGhostSprite.visible = false;

  const bodySprite = new PIXI.Sprite(unit.facing === 'right' ? baked.rightBody : baked.leftBody);
  bodySprite.anchor.set(baked.anchorX, baked.anchorY);
  bodySprite.scale.set(visualSpriteScale);

  const glowSprite = new PIXI.Sprite(unit.facing === 'right' ? baked.rightGlow : baked.leftGlow);
  glowSprite.anchor.set(baked.anchorX, baked.anchorY);
  glowSprite.scale.set(visualSpriteScale);
  glowSprite.blendMode = 'add';
  glowSprite.alpha = 0.72;

  const flashSprite = new PIXI.Sprite(unit.facing === 'right' ? baked.rightFlash : baked.leftFlash);
  flashSprite.anchor.set(baked.anchorX, baked.anchorY);
  flashSprite.scale.set(visualSpriteScale);
  flashSprite.alpha = 0;

  // 脚底一体化袖珍兵力角标 + 纤细高对比血蓝条（彻底解放角色头顶、帽檐与脸部，绝不遮挡像素立绘！）
  const badgeContainer = new PIXI.Container();
  const badgeBg = new PIXI.Graphics();
  const badgeText = new PIXI.Text({
    text: '',
    style: {
      fontFamily: 'Cambria, Consolas, "Microsoft YaHei", serif',
      fontSize: 7,
      fontWeight: 'bold',
      fill: '#f7efd9',
    },
  });
  badgeText.anchor.set(0.5, 0.5);
  badgeText.resolution = 2;

  const shieldText = new PIXI.Text({ text: '', style: { fontFamily: 'Consolas, monospace', fontSize: 7, fontWeight: 'bold', fill: 0xffecaf, stroke: { color: 0x22182a, width: 2 } } });
  shieldText.anchor.set(0, 0.5);
  shieldText.resolution = 2;
  badgeContainer.addChild(badgeBg, badgeText, shieldText);

  const modelLayer = new PIXI.Container();
  modelLayer.addChild(illusionGhostSprite, bodySprite, glowSprite, flashSprite);
  const focusLayer = new PIXI.Container();
  focusLayer.addChild(shadow, activeHalo, baseRing, modelLayer);
  container.addChild(focusLayer);
  ctx.unitLayer.addChild(container);
  ctx.badgeLayer.addChild(badgeContainer);

  let lightSprite: PIXI.Sprite | undefined;
  if (
    unit.kind === 'hero' ||
    unit.defId === 'grimoire_familiar' ||
    unit.defId === 'hisoutensoku' ||
    unit.defId === 'arcane_colossus' ||
    unit.defId === 'yinyang_turret' ||
    unit.defId === 'hakurei_seraph' ||
    unit.defId === 'starfire_efreet' ||
    unit.defId === 'crimson_star_dragon' ||
    unit.defId === 'miasma_nightmare' ||
    unit.defId === 'wraith_spirit' ||
    unit.defId === 'bone_dragon' ||
    unit.defId === 'abyss_gap_devil' ||
    unit.defId === 'abyss_ice_demon'
  ) {
    lightSprite = new PIXI.Sprite(ctx.lightTex);
    lightSprite.anchor.set(0.5);
    lightSprite.tint = parseColorNumber(unit.themeColor);
    lightSprite.scale.set(unit.kind === 'hero' ? 1.05 : 0.65 * spriteScale);
    lightSprite.blendMode = 'add';
    ctx.lightLayer.addChild(lightSprite);
  }

  return {
    unitId: unit.id,
    blueprintId,
    baked,
    facing: unit.facing,
    footprint: unit.footprint,
    spriteScale,
    layoutX: 0,
    layoutScale: 1,
    visualHeadHeight: baked.visualHeadHeight,
    container,
    focusLayer,
    modelLayer,
    shadow,
    activeHalo,
    baseRing,
    illusionGhostSprite,
    bodySprite,
    glowSprite,
    flashSprite,
    badgeContainer,
    badgeBg,
    badgeText,
    shieldText,
    baseX: 0,
    baseY: 0,
    offsetX: 0,
    offsetY: 0,
    bobPhase: Math.random() * Math.PI * 2,
    flashTimer: 0,
    animState: 'idle',
    animTime: Math.random() * 2,
    animFps: 6.5,
    animLoop: true,
    isFloating: Boolean(unit.abilities.flying),
    isHero: unit.kind === 'hero',
    isIllusion: resolveUnitSummonKind(unit) === 'illusion',
    lightSprite,
  };
}

const animRates: Record<SpriteAnimState, number> = {
  idle: 6.5, move: 11, attack: 10, hit: 9, cast: 9, guard: 13, melee: 10, followup: 12, throw: 4,
};

/** 中途重开或联机快照替换时，清除未走完的位移、收招、显隐和临时特效。 */
export function resetUnitMotion(node: UnitVisualNode) {
  node.wake?.hide();
  node.travelWeight = undefined;
  node.offsetX = node.offsetY = node.flashTimer = 0;
  node.shadow.y = node.activeHalo.y = node.baseRing.y = 0;
  node.modelLayer.rotation = 0;
  node.modelLayer.pivot.set(0);
  node.modelLayer.position.set(0);
  node.modelLayer.scale.set(1);
  node.shadow.scale.set(1);
  node.shadow.alpha = node.isIllusion ? 0.24 : 1;
  node.container.scale.set(1);
  node.container.alpha = node.badgeContainer.alpha = 1;
  node.modelLayer.visible = true;
  if (node.animState !== 'idle') setNodeAnim(node, 'idle');
}

/** 切换单位肢体动作状态并立即刷新第 0 帧。 */
export function setNodeAnim(
  node: UnitVisualNode,
  state: SpriteAnimState,
  fps?: number,
  loop = true,
): void {
  if (state === 'idle' && node.animState === state && loop && node.animLoop &&
      node.animFps === (fps ?? animRates.idle) && node.poseFrame === undefined && node.autoIdleAt === undefined) {
    applyNodeAnimFrame(node);
    return;
  }
  if (node.castGesture) {
    node.castGesture = undefined;
    node.modelLayer.position.set(0);
    node.modelLayer.rotation = 0;
  }
  node.animState = state;
  node.animTime = 0;
  node.autoIdleAt = undefined;
  node.poseFrame = undefined;
  node.travelWeight = undefined;
  node.animLoop = loop;
  node.animFps = fps ?? animRates[state];
  applyNodeAnimFrame(node, 0);
}

// 防御、格挡和溅射不会等待单独的收招事件。被后续招式打断时，旧的复位时刻一并作废。
export function playUnitReaction(node: UnitVisualNode, state: 'guard' | 'hit', fps = animRates[state]) {
  const clips = node.baked.animations[node.facing];
  if (state === 'guard' && clips.guard === clips.idle) return;
  setNodeAnim(node, state, fps, false);
  node.autoIdleAt = posePeriod(state, clips[state].length) / fps;
}

/** 将指定索引的精雕像素动作帧应用至主体/辉光/受击闪白三层精灵 */
export function applyNodeAnimFrame(node: UnitVisualNode, frameIdx?: number): void {
  const holding = node.activeHooks && node.baked.authoredOutline && (node.animState === 'attack' || node.animState === 'idle');
  const frames = node.baked.animations[node.facing][holding ? 'attack' : node.animState];
  if (!frames || frames.length === 0) return;
  const phase = node.poseFrame ?? node.animTime * node.animFps;
  const idx = frameIdx === undefined ? poseIndex(node.animState, frames.length, phase, node.animLoop)
    : Math.max(0, Math.min(frames.length - 1, Math.floor(frameIdx)));
  // 钩头收回前保留出手和牵链姿势，防止武器在手里出现第二次。
  const grip = Math.floor(frames.length / 2);
  const pull = node.animState === 'idle' ? grip : Math.max(Math.floor(grip / 2), Math.min(grip, idx));
  let f = frames[holding ? Math.min(pull, frames.length - 1) : idx];
  if (node.travelWeight !== undefined && f.approach) {
    const weight = node.travelWeight;
    if (weight < 0.15) f = node.baked.animations[node.facing].idle[0];
    else if (weight < 0.85) f = f.approach[weight < 0.5 ? 0 : 1];
  }
  if (node.appliedFrame === f) return;
  node.appliedFrame = f;
  node.release = f.release;
  node.aura = f.aura;
  if (!f.aura) node.auraLayer?.hide();
  if (node.bodySprite.texture !== f.body) node.bodySprite.texture = f.body;
  if (node.isIllusion && node.illusionGhostSprite.texture !== f.body) {
    node.illusionGhostSprite.texture = f.body;
  }
  node.glowSprite.visible = f.hasGlow !== false;
  if (node.glowSprite.visible && node.glowSprite.texture !== f.glow) node.glowSprite.texture = f.glow;
  if ((node.rim || node.flashTimer > 0) && node.flashSprite.texture !== f.flash) {
    node.flashSprite.texture = f.flash;
    if (node.rim) {
      for (const edge of node.rim.children) edge.texture = f.flash;
    }
  }
}

/** 远射、锁链与法术按对应动作的握点出手。旧稿没有标注时沿用原来的发射位置。 */
export function releasePoint(node: UnitVisualNode) {
  if (!node.release) return;
  const { x, y } = node.release;
  const localX = node.layoutX + node.bodySprite.x + x * node.bodySprite.scale.x;
  const localY = node.bodySprite.y + y * node.bodySprite.scale.y;
  node.modelLayer.updateLocalTransform();
  const m = node.modelLayer.localTransform;
  return {
    x: node.baseX + node.offsetX + m.a * localX + m.c * localY + m.tx,
    y: node.baseY + node.offsetY + m.b * localX + m.d * localY + m.ty,
  };
}

/** 临时聚焦优先于悬停和当前行动，其余单位按脚下纵深排序。 */
export function applyNodeLayerPriority(
  node: UnitVisualNode,
  unit: BattleUnit,
  state: BattleState,
  hoveredUnitId: string | null,
  focusedUnitId: string | null = null,
): void {
  const baseZ = Math.round(node.baseY);
  const isActive = state.activeUnitId === unit.id && unit.status === 'alive' && state.phase === 'active';
  const isHovered = hoveredUnitId === unit.id && unit.status !== 'dead';
  const isFocused = focusedUnitId === unit.id;
  const boost = isFocused ? 18000 : isHovered ? 12000 : isActive ? 6000 : 0;
  const opacity = focusedUnitId && !isFocused ? 0.35 : 1;
  node.focusLayer.alpha = opacity;
  if (node.lightSprite) node.lightSprite.alpha = (node.isHero ? 0.3 : 0.16) * opacity;
  if (node.rim) node.rim.tint = isFocused || isHovered ? 0xffe7a5 : 0x201929;
  node.container.zIndex = boost + baseZ;
  node.badgeContainer.zIndex = boost + baseZ;
}

/** 同步单个单位节点的坐标、精灵外观、幻象滤镜、脚环与一体化血蓝条 */
export function updateUnitVisualNode(
  node: UnitVisualNode,
  unit: BattleUnit,
  state: BattleState,
  ctx: UnitNodeRenderContext,
): void {
  const center = getFootprintCenterPixel(unit.pos, unit.footprint, state.tiles);
  node.baseX = center.x;
  node.baseY = center.y + 4;
  node.facing = unit.facing;
  node.footprint = unit.footprint;
  node.spriteScale = FOOTPRINT_VISUAL_SCALE[unit.footprint] ?? 1;
  node.isFloating = Boolean(unit.abilities.flying);
  const blueprintId = resolveUnitDisplayBlueprintId(unit);
  if (blueprintId !== node.blueprintId) bindUnitModel(node, blueprintId);

  if (unit.status === 'dead' || !unitVisibleTo(state, unit, battlefieldViewer(state))) {
    node.container.visible = false;
    node.badgeContainer.visible = false;
    if (node.lightSprite) node.lightSprite.visible = false;
    return;
  }

  node.container.visible = true;
  node.badgeContainer.visible = true;
  if (node.lightSprite) {
    node.lightSprite.visible = unit.status === 'alive';
  }

  // 同步当前动作帧纹理（倒地时定格受击首帧）
  if (unit.status === 'knocked_out') {
    setNodeAnim(node, 'hit', 0, false);
    node.auraLayer?.hide();
    node.autoIdleAt = 0;
  } else {
    applyNodeAnimFrame(node);
  }

  const summonKind = resolveUnitSummonKind(unit);
  const isIllusion = summonKind === 'illusion';
  node.isIllusion = isIllusion;
  // 友方可见潜行轮廓，敌方在显形前看不到棋子、光源和状态条。
  node.modelLayer.alpha = isConcealed(state, unit) ? 0.5 : 1;
  if (node.rim && (isIllusion || unit.status !== 'alive' || node.modelLayer.alpha < 1)) node.rim.visible = false;
  if (unit.status === 'alive') applyUnitSpacing(node, node.layoutX, node.layoutScale);
  else applyUnitSpacing(node, 0, 1);

  // 英雄倒地低对比压暗处理；幻象分身启用柔焦虚化滤镜 + 半透明冰青闪烁 + 后置漂移残影 + 淡化脚影！
  if (unit.status === 'knocked_out') {
    node.bodySprite.rotation = unit.side === 'left' ? -1.15 : 1.15;
    node.bodySprite.alpha = 0.38;
    node.bodySprite.tint = 0xffffff;
    node.bodySprite.filters = null;
    node.illusionGhostSprite.visible = false;
    node.illusionGhostSprite.filters = null;
    node.glowSprite.tint = 0xffffff;
    node.glowSprite.alpha = 0.06;
    node.shadow.alpha = 0.5;
    node.badgeText.text = '倒地';
  } else if (isIllusion) {
    node.bodySprite.rotation = 0;
    node.bodySprite.alpha = 0.52;
    node.bodySprite.tint = 0x9cf3ff;
    node.bodySprite.filters = [ctx.illusionBodyBlurFilter];
    node.illusionGhostSprite.texture = node.bodySprite.texture;
    node.illusionGhostSprite.visible = true;
    node.illusionGhostSprite.tint = 0x4deeff;
    node.illusionGhostSprite.alpha = 0.3;
    node.illusionGhostSprite.filters = [ctx.illusionGhostBlurFilter];
    node.glowSprite.tint = 0x78f8ff;
    node.glowSprite.alpha = 0.65;
    node.shadow.alpha = 0.24;
  } else {
    node.bodySprite.rotation = 0;
    node.bodySprite.alpha = 1;
    node.bodySprite.tint = 0xffffff;
    node.bodySprite.filters = null;
    node.illusionGhostSprite.visible = false;
    node.illusionGhostSprite.filters = null;
    node.glowSprite.tint = 0xffffff;
    node.glowSprite.alpha = 0.72;
    node.shadow.alpha = 1;
  }

  const isActive = state.activeUnitId === unit.id && unit.status === 'alive';
  const summonRingColor =
    summonKind === 'illusion'
      ? 0x4deeff
      : summonKind === 'summoned'
        ? 0xffb845
        : summonKind === 'raised'
          ? 0xb95eff
          : null;
  const ringColor = summonRingColor ?? (unit.side === 'left' ? 0xf16b77 : 0x6ab6fb);
  node.baseRing.visible = unit.status === 'alive' && !isActive;
  const ringKey = [ringColor, unit.kind, node.spriteScale, summonKind].join('|');
  if (node.baseRing.visible && node.ringKey !== ringKey) {
    node.ringKey = ringKey;
    node.baseRing.clear();
    const rx = (unit.kind === 'hero' ? 13 : 10) * node.spriteScale;
    const ry = (unit.kind === 'hero' ? 7 : 5.5) * node.spriteScale;
    node.baseRing
      .ellipse(0, 1, rx, ry)
      .stroke({
        width: summonKind ? 1.25 : 0.8,
        color: ringColor,
        alpha: summonKind ? 0.68 : 0.32,
      });
    if (isIllusion) {
      // 幻象脚底额外加一圈淡淡的冰青虚影涟漪环，强化镜像分身识别
      node.baseRing
        .ellipse(0, 1, rx + 2.5, ry + 1.4)
        .stroke({ width: 0.8, color: 0xa6f7ff, alpha: 0.35 });
    }
  }

  const footOffsetY = getBadgeFootOffsetY(node, unit.status === 'knocked_out');
  node.badgeContainer.position.set(node.baseX + node.offsetX, node.baseY + node.offsetY + footOffsetY);
  drawUnitBadge(node, unit, computeUnitStats(unit, state, TOUHOU_CATALOG), isActive);

  node.container.position.set(node.baseX + node.offsetX, node.baseY + node.offsetY);
  applyNodeLayerPriority(node, unit, state, ctx.getHoveredUnitId());
  if (node.lightSprite) {
    node.lightSprite.position.set(node.baseX, node.baseY - 12 * node.spriteScale);
  }
}

// 发射后的重心和手势共用剩余的绘谱进度。被受击、位移等动作打断时同步解除。
function settleMagic(node: UnitVisualNode) {
  const t = Math.min(1, Math.max(0, (node.animTime * node.animFps - 1.5) / 2.5));
  const settle = 1 - t * t * (3 - 2 * t);
  const dir = node.facing === 'right' ? 1 : -1;
  const thrust = node.castGesture === 'thrust';
  const step = thrust ? (2.2 - 3.4 * Math.sin(Math.PI * t)) * settle : 0;
  const lift = thrust ? 0 : (node.castGesture === 'raise' ? 3.6 : 1.2) * settle;
  node.modelLayer.position.set(dir * step, -lift);
  node.modelLayer.rotation = dir * (0.018 * step - 0.01 * lift);
}

/** 逐帧驱动全角色骨骼像素动画、脚底选中光环与幻象漂移虚化 */
export function tickUnitVisualNodes(
  unitNodes: Map<string, UnitVisualNode>,
  currentState: BattleState | null,
  globalTime: number,
  dt: number,
  compact = false,
): void {
  for (const node of unitNodes.values()) {
    if (!node.container.visible) continue;
    const unit = currentState?.units[node.unitId];

    if (unit && unit.status === 'alive') {
      if (node.poseFrame === undefined) node.animTime += dt;
      if (node.autoIdleAt !== undefined && node.animTime >= node.autoIdleAt) setNodeAnim(node, 'idle');
      else applyNodeAnimFrame(node);
      if (node.castGesture && node.poseFrame === undefined) settleMagic(node);
    }

    // 陆地单位双脚稳稳扎根大地（动作全由内部骨骼帧驱动），仅飞行单位保留优雅离地悬浮感！
    const hoverY = node.isFloating
      ? -5 + Math.sin(globalTime * 2.8 + node.bobPhase) * 1.4
      : 0;
    node.bodySprite.position.y = hoverY;
    if (node.rim) node.rim.y = hoverY;
    node.glowSprite.position.y = hoverY;
    node.flashSprite.position.y = hoverY;

    const isActiveNode =
      currentState?.phase === 'active' &&
      currentState?.activeUnitId === node.unitId &&
      unit?.status === 'alive';
    // 悬停时已有地格轮廓，只有行动者需要金环。
    node.activeHalo.visible = isActiveNode;
    if (isActiveNode) {
      const pulse = 0.5 + 0.5 * Math.sin(globalTime * 4.6);
      node.activeHalo.alpha = 0.74 + pulse * 0.26;
      node.activeHalo.scale.set(0.98 + pulse * 0.04);
    }

    // 幻象模型动态虚化演出：半透明呼吸闪烁 + 柔焦重影层相位漂移，一眼区分真身与镜像！
    if (node.isIllusion && unit?.status === 'alive') {
      const illusionPhase = globalTime * 3.6 + node.bobPhase;
      const bodyShimmerX = Math.sin(illusionPhase * 0.85) * 0.45;
      node.bodySprite.position.x = bodyShimmerX;
      node.bodySprite.alpha = 0.52 + Math.sin(illusionPhase) * 0.08;
      node.illusionGhostSprite.position.set(
        Math.sin(illusionPhase * 1.15) * 2.4,
        hoverY + Math.cos(illusionPhase * 0.9) * 0.85,
      );
      node.illusionGhostSprite.alpha = 0.25 + Math.abs(Math.sin(illusionPhase * 1.3)) * 0.14;
      node.glowSprite.position.x = bodyShimmerX;
      node.glowSprite.alpha = 0.52 + Math.sin(illusionPhase * 1.5) * 0.24;
    } else {
      node.bodySprite.position.x = 0;
      node.glowSprite.position.x = 0;
      // 保持像素清晰原色，发光核心轻柔脉冲
      node.glowSprite.alpha = 0.58 + Math.sin(globalTime * 4 + node.bobPhase) * 0.22;
    }

    if (node.aura && unit?.status === 'alive') {
      node.auraLayer ??= new UnitAuras(node);
      node.auraLayer.update(node, globalTime, compact && !isActiveNode);
    } else node.auraLayer?.hide();

    if (node.flashTimer > 0) {
      const flash = node.appliedFrame?.flash;
      if (flash && node.flashSprite.texture !== flash) node.flashSprite.texture = flash;
      node.flashTimer -= dt;
      node.flashSprite.alpha = Math.max(0, Math.min(1, node.flashTimer * 5));
    } else {
      node.flashSprite.alpha = 0;
    }

    if (node.lightSprite?.visible) {
      node.lightSprite.position.set(node.baseX + node.layoutX + node.offsetX + node.modelLayer.x,
        node.baseY + node.offsetY + node.modelLayer.y + hoverY - 12 * node.spriteScale);
    }
    const footOffsetY = getBadgeFootOffsetY(node, unit?.status === 'knocked_out');
    node.container.position.set(node.baseX + node.offsetX, node.baseY + node.offsetY);
    node.badgeContainer.position.set(node.baseX + node.offsetX, node.baseY + node.offsetY + footOffsetY);
  }

}
