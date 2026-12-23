/**
 * 单位视觉节点构建、脚底状态托盘、图层优先级与逐帧动画更新子系统
 */

import * as PIXI from 'pixi.js';
import { drawUnitBadge } from './unitBadge';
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

function battleBlueprint(unit: BattleUnit) {
  return resolveUnitDisplayBlueprintId(unit);
}

/** 创建单位的体素精灵、脚底光环、一体化兵力血蓝条与氛围点光源节点 */
export function createUnitVisualNode(
  unit: BattleUnit,
  ctx: UnitNodeRenderContext,
): UnitVisualNode {
  const container = new PIXI.Container();
  const baked = getBakedVoxelSpriteSet(battleBlueprint(unit));
  const spriteScale = FOOTPRINT_VISUAL_SCALE[unit.footprint] ?? 1;

  const shadow = new PIXI.Graphics();
  const shadowRx = (unit.kind === 'hero' ? 11 : 9) * spriteScale;
  const shadowRy = 5 * spriteScale;
  shadow.ellipse(0, 2, shadowRx, shadowRy).fill({ color: 0x04060d, alpha: 0.62 });

  const activeHalo = new PIXI.Graphics();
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
    blueprintId: battleBlueprint(unit),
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

/** 切换单位肢体动作状态并立即刷新第 0 帧（支持 idle / move / attack / hit） */
export function setNodeAnim(
  node: UnitVisualNode,
  state: SpriteAnimState,
  fps?: number,
  loop = true,
): void {
  node.animState = state;
  node.animTime = 0;
  node.poseFrame = undefined;
  node.animLoop = loop;
  node.animFps = fps ?? (state === 'move' ? 11 : state === 'attack' ? 10 : state === 'hit' ? 9 : 6.5);
  applyNodeAnimFrame(node, 0);
}

/** 将指定索引的精雕像素动作帧应用至主体/辉光/受击闪白三层精灵 */
export function applyNodeAnimFrame(node: UnitVisualNode, frameIdx?: number): void {
  const baked = getBakedVoxelSpriteSet(node.blueprintId);
  const frames = baked.animations[node.facing][node.animState];
  if (!frames || frames.length === 0) return;
  const rawIdx = Math.floor(node.animTime * node.animFps);
  const desired = frameIdx ?? node.poseFrame ?? (node.animLoop ? rawIdx % frames.length : rawIdx);
  const idx = Math.max(0, Math.min(frames.length - 1, desired));
  const f = frames[idx];
  if (node.bodySprite.texture !== f.body) node.bodySprite.texture = f.body;
  if (node.isIllusion && node.illusionGhostSprite.texture !== f.body) {
    node.illusionGhostSprite.texture = f.body;
  }
  if (node.glowSprite.texture !== f.glow) node.glowSprite.texture = f.glow;
  if (node.flashSprite.texture !== f.flash) {
    node.flashSprite.texture = f.flash;
    if (node.rim) {
      for (const edge of node.rim.children) edge.texture = f.flash;
    }
  }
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
  node.blueprintId = battleBlueprint(unit);
  node.footprint = unit.footprint;
  node.spriteScale = FOOTPRINT_VISUAL_SCALE[unit.footprint] ?? 1;
  node.isFloating = Boolean(unit.abilities.flying);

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
    node.animState = 'hit';
    applyNodeAnimFrame(node, 0);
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
  node.baseRing.clear();
  if (unit.status === 'alive' && !isActive) {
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

/** 逐帧驱动全角色骨骼像素动画、脚底选中光环与幻象漂移虚化 */
export function tickUnitVisualNodes(
  unitNodes: Map<string, UnitVisualNode>,
  currentState: BattleState | null,
  globalTime: number,
  dt: number,
): void {
  for (const node of unitNodes.values()) {
    if (!node.container.visible) continue;
    const unit = currentState?.units[node.unitId];

    if (unit && unit.status === 'alive') {
      node.animTime += dt;
      applyNodeAnimFrame(node);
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
      node.activeHalo.clear();
      const pulse = 0.5 + 0.5 * Math.sin(globalTime * 4.6);
      const rx = (node.isHero ? 16.5 : 13.5) * node.spriteScale;
      const ry = (node.isHero ? 8.8 : 7.2) * node.spriteScale;

      // 暗边托住浅金色的环，左右两枚菱形随光晕明暗起伏。
      node.activeHalo.ellipse(0, 1, rx, ry).fill({ color: 0xfee78c, alpha: 0.08 + pulse * 0.1 })
        .stroke({ width: 2.4, color: 0x291a25, alpha: 0.72 });
      node.activeHalo.ellipse(0, 1, rx, ry).stroke({ width: 1, color: 0xffecac, alpha: 0.86 });
      for (const side of [-1, 1]) {
        const x = side * (rx + 1 + pulse);
        node.activeHalo.poly([x - 3, 1, x, -1.5, x + 3, 1, x, 3.5], true)
          .fill(0xffdb81).stroke({ width: 1, color: 0x33202b });
      }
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

    if (node.flashTimer > 0) {
      node.flashTimer -= dt;
      node.flashSprite.alpha = Math.min(1, node.flashTimer * 5);
    } else {
      node.flashSprite.alpha = 0;
    }

    const footOffsetY = getBadgeFootOffsetY(node, unit?.status === 'knocked_out');
    node.container.position.set(node.baseX + node.offsetX, node.baseY + node.offsetY);
    node.badgeContainer.position.set(node.baseX + node.offsetX, node.baseY + node.offsetY + footOffsetY);
  }

}
