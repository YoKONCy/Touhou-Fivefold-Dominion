/**
 * PixiJS v8 六边形战斗舞台总控
 *
 * 架构职责：
 * - 全局锁定虚拟像素分辨率 + 最近邻采样，彻底杜绝混合像素（Mixels）
 * - 管理分层远景、地表、实时投影、战术高亮、棋子、氛围粒子与战报文字
 * - 委托 src/renderer/stage/* 子模块负责战术高亮、单位节点、移动/交锋/施法与符卡演出
 * - 完全不修改任何战斗逻辑状态，仅将用户的六边形点击与悬停透传给状态桥
 */

import * as PIXI from 'pixi.js';
import { StageTimeline } from './stage/timeline';
import { FloatingText } from './stage/floatingText';
import { soundEngine } from '@audio/index';
import { findVisibleUnitAtHex } from '@core/combatEngine';
import { formatBattleSpellTitle } from '@core/spells/titles';
import { hexKey, hexToPixel, pixelToHex, type HexCoord, type HexTile } from '@core/hex';
import { getRaisedPlatformKeys } from '@core/spells/raisePlatform';
import type { BattleState, BattleUnit, CombatEvent } from '@core/types';
import {
  bakeLayeredEnvironmentTexture,
  bakeSubtleHexGridTexture,
  createSoftPointLightTexture,
  createTerrainPropTexture,
  SpellCardMagicCircleLayer,
} from './hexTerrainRenderer';
import { PixelFxStageBridge, TOUHOU_PALETTES } from './pixelfxBridge';
import { SpringScene } from './spring/scene';
import type { Encounter } from '../strategy/rehearsal';
import type { EncounterScene } from './encounter/scene';
import { paintProp } from './spring/terrain';
import { pixelTexture } from './spring/textures';
import {
  buildRangedProjectileGraphic,
  resolveRangedShotSound,
  resolveUnitRangedProjectile,
  type RangedProjectileKind,
} from './rangedProjectileFx';
import { animateAreaRangedAttack, animateCombatExchange } from './stage/combatAnimations';
import { FieldBorder } from './stage/fieldBorder';
import { animateForcedSlide, animateUnitMove } from './stage/moveAnimations';
import { ChainHookShot } from './stage/chainHookShot';
import { animateKnightMount } from './stage/knightMount';
import { EmberTrailLayer } from './stage/emberTrail';
import { deployDeflectorWall, drawOrderTechField } from './stage/orderTechField';
import { EmpMineLayer } from './stage/empMineFx';
import { FerryBoundaryLayer } from './stage/ferryBoundary';
import { RiftMirrorLayer } from './stage/riftMirror';
import {
  computeHoverOverlaySignature,
  computeStaticOverlaySignature,
  renderHoverOverlay,
  renderStaticOverlay,
} from './stage/overlayRenderer';
import { animateSpellCardDeclared, animateSpellCast } from './stage/spellAnimations';
import {
  STAGE_PROJECTION,
  VIRTUAL_HEIGHT,
  VIRTUAL_WIDTH,
  type AmbientMote,
  type BattleStageCallbacks,
  type FloatingLabel,
  type GridVisibilityMode,
  type ProjectileTrail,
  type StageAnimationContext,
  type StageOverlayHints,
  type UnitNodeRenderContext,
  type UnitVisualNode,
} from './stage/types';
import {
  applyNodeAnimFrame,
  applyNodeLayerPriority,
  bindUnitModel,
  createUnitVisualNode,
  playUnitReaction,
  releasePoint,
  setNodeAnim,
  resetUnitMotion,
  tickUnitVisualNodes,
  updateUnitVisualNode,
} from './stage/unitNodeRenderer';
import { arrangeUnits, hitsUnitSilhouette, revealFocusedUnit, torsoHit } from './stage/unitSpacing';

export {
  STAGE_PROJECTION,
  VIRTUAL_HEIGHT,
  VIRTUAL_WIDTH,
  type BattleStageCallbacks,
  type GridVisibilityMode,
  type StageOverlayHints,
};

export class BattleStage {
  private readonly hostEl: HTMLElement;
  private readonly callbacks: BattleStageCallbacks;
  private app: PIXI.Application | null = null;
  private readonly border = new FieldBorder();
  private worldRoot = new PIXI.Container();
  private environmentLayer = new PIXI.Container();
  private gridLayer = new PIXI.Container();
  private magicCircle!: SpellCardMagicCircleLayer;
  /** 静态战术高亮层（仅在回合/状态/施法态变更时重绘，鼠标移动期间零重绘！） */
  private staticOverlayGraphics = new PIXI.Graphics();
  /** 轻量悬停动态层（贴地层：悬停格、路径线、近战落脚箭头与阻挡地格框） */
  private hoverOverlayGraphics = new PIXI.Graphics();
  /** 前景弹道与视线阻挡标记层（置于棋子与玄石碑之上，确保飞行轨迹与红色「✕」拦截点永不被遮挡！） */
  private trajectoryOverlayGraphics = new PIXI.Graphics();
  private lastStaticOverlaySig = '';
  private lastHoverOverlaySig = '';
  private unitLayer = new PIXI.Container();
  private lightLayer = new PIXI.Container();
  private nightLights = new PIXI.Container();
  private springScene = true;
  private spring?: SpringScene | EncounterScene;
  /** 独立前景兵力角标层：棋子身体参与 2.5D 障碍遮挡，而兵力数字与血条永远清晰不遮挡 */
  private badgeLayer = new PIXI.Container();
  /** 幻象单位专用轻度柔焦虚化滤镜（边缘羽化如水月镜花，同时保持辨识度） */
  private readonly illusionBodyBlurFilter = new PIXI.BlurFilter({
    strength: 1.45,
    quality: 2,
    padding: 6,
  });
  /** 幻象后置残像重影层柔光虚化滤镜 */
  private readonly illusionGhostBlurFilter = new PIXI.BlurFilter({
    strength: 2.6,
    quality: 2,
    padding: 8,
  });
  private ambientLayer = new PIXI.Container();
  private projectileLayer = new PIXI.Container();
  private fxBridge!: PixelFxStageBridge;
  private floatingLayer = new PIXI.Container();

  private lightTex!: PIXI.Texture;
  private environmentSprite: PIXI.Sprite | null = null;
  private gridSprite: PIXI.Sprite | null = null;
  private terrainPropNodes: PIXI.Sprite[] = [];
  private readonly terrainPropTextures = new Map<string, PIXI.Texture>();
  private platformKey = '';
  private gridMode: GridVisibilityMode = 'hidden';
  private unitNodes = new Map<string, UnitVisualNode>();
  /** 触控长按蓄力环（420ms 触发详情/取消时的即时视觉反馈） */
  private touchHoldRing = new PIXI.Graphics();
  private ambientMotes: AmbientMote[] = [];
  private floatingLabels: FloatingLabel[] = [];
  private floatingText!: FloatingText;
  private projectiles: ProjectileTrail[] = [];
  private readonly chains = new Set<ChainHookShot>();
  private readonly emberTrail = new EmberTrailLayer();
  private readonly orderTechField = new PIXI.Graphics();
  private readonly empMines = new EmpMineLayer();
  private readonly ferryBoundary = new FerryBoundaryLayer();
  private readonly riftMirrors = new RiftMirrorLayer();

  private currentState: BattleState | null = null;
  private currentTilesMap = new Map<string, HexTile>();
  private currentHints: StageOverlayHints | null = null;
  private drawingPointer: number | null = null;
  /** 当前悬停单位 ID（触发临时层级浮起与防遮挡光环） */
  private hoveredUnitId: string | null = null;
  private focusedUnitId: string | null = null;

  /** 画面缩放与居中偏移，用于精准反算鼠标六边形坐标 */
  private viewScale = 1;
  private viewOffsetX = 0;
  private viewOffsetY = 0;
  private lastViewportW = 0;
  private lastViewportH = 0;

  /** 高刷新率鼠标 pointermove 帧合并缓冲（每帧至多响应一次，彻底消除画面抖动抽搐） */
  private pendingPointerClient: { x: number; y: number } | null = null;
  private pendingTouchScrub = false;
  private pendingPointerRaf: number | null = null;
  /** 容器尺寸变化合并定时器（使用 0ms 宏任务而非 rAF，确保后台节流环境与真实转屏均能立即重算并重绘） */
  private pendingResizeTimer: number | null = null;

  /** 触控手势状态机（区分轻触二段确认、滑动实时预览、420ms 长按等效右键） */
  private activeTouchPointerId: number | null = null;
  private touchStartClient: { x: number; y: number } | null = null;
  private touchStartVirtual: { x: number; y: number } | null = null;
  private touchStartTime = 0;
  private touchMoved = false;
  private touchLongPressFired = false;
  private touchLongPressTimer: number | null = null;
  private lastTouchTimestamp = 0;
  private lastScrubHex: HexCoord | null = null;

  /** 打击感控制：震屏与顿帧 */
  private shakeTimer = 0;
  private shakeIntensity = 0;
  private hitStopTimer = 0;
  private pendingHitStop = 0;
  private timeline = new StageTimeline();
  private playing?: StageTimeline;
  private deferredHover = false;
  private globalTime = 0;
  private destroyed = false;
  private resizeObserver: ResizeObserver | null = null;

  constructor(hostEl: HTMLElement, callbacks: BattleStageCallbacks, private readonly encounter?: Encounter) {
    this.hostEl = hostEl;
    this.callbacks = callbacks;
  }

  /** 构建单位节点渲染子系统依赖上下文 */
  private getUnitRenderContext(): UnitNodeRenderContext {
    return {
      unitLayer: this.unitLayer,
      badgeLayer: this.badgeLayer,
      lightLayer: this.lightLayer,
      lightTex: this.lightTex,
      illusionBodyBlurFilter: this.illusionBodyBlurFilter,
      illusionGhostBlurFilter: this.illusionGhostBlurFilter,
      getHoveredUnitId: () => this.hoveredUnitId,
    };
  }

  /** 构建事件演出动画子系统共享上下文 */
  private getAnimationContext(): StageAnimationContext {
    const timeline = this.timeline;
    return {
      timeline,
      unitNodes: this.unitNodes,
      unitLayer: this.unitLayer,
      projectileLayer: this.projectileLayer,
      floatingLayer: this.floatingLayer,
      fxBridge: this.fxBridge,
      callbacks: this.callbacks,
      getCurrentState: () => !this.destroyed && this.timeline === timeline ? this.currentState : null,
      inscribeBoundary: (state, path) => this.ferryBoundary.inscribe(state, path),
      deployDeflectorWall: (state, path) => deployDeflectorWall(this.orderTechField, state, path, timeline),
      empMines: this.empMines,
      riftMirrors: this.riftMirrors,
      getUnitRangedShotSound: (node, closeMissile) => this.getUnitRangedShotSound(node, closeMissile),
      spawnUnitRangedShot: (fromNode, toNode, hold, missile) => this.spawnUnitRangedShot(fromNode, toNode, hold, missile),
      spawnProjectile: (fromX, fromY, toX, toY, color, opts) =>
        this.spawnProjectile(fromX, fromY, toX, toY, color, opts),
      spawnFloatingText: (x, y, message, color) => this.spawnFloatingText(x, y, message, color),
      triggerImpactJuice: (intensity, hitStopSeconds) => this.triggerImpactJuice(intensity, hitStopSeconds),
      syncUnitNode: (node, unit, state) => updateUnitVisualNode(node, unit, state, this.getUnitRenderContext()),
      ensureAndSyncUnitNode: (unit, state) => {
        const ctx = this.getUnitRenderContext();
        let node = this.unitNodes.get(unit.id);
        if (!node) {
          node = createUnitVisualNode(unit, ctx);
          this.unitNodes.set(unit.id, node);
        }
        updateUnitVisualNode(node, unit, state, ctx);
        return node;
      },
    };
  }

  public async init(initialState: BattleState): Promise<void> {
    const scenery = this.encounter ? await import('./encounter/scene') : undefined;
    if (this.destroyed) return;
    const app = new PIXI.Application();
    const initW = Math.max(1, this.hostEl.clientWidth || window.innerWidth);
    const initH = Math.max(1, this.hostEl.clientHeight || window.innerHeight);
    await app.init({
      width: initW,
      height: initH,
      backgroundColor: 0x070912,
      antialias: false,
      roundPixels: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      autoDensity: true,
    });
    if (this.destroyed) {
      app.destroy(true);
      return;
    }

    this.app = app;
    app.canvas.style.display = 'block';
    app.canvas.style.width = '100%';
    app.canvas.style.height = '100%';
    // 禁用浏览器默认滚动与双击缩放，交由战场触控手势状态机精准接管
    app.canvas.style.touchAction = 'none';
    this.hostEl.innerHTML = '';
    this.hostEl.appendChild(app.canvas);

    // 布景和光影位于战术提示下方，近景花瓣避开血条与弹道。
    // 战场输入统一在画布上按六边格和单位位置判定，无需逐个检查显示对象。
    this.worldRoot.eventMode = 'none';
    app.stage.addChild(this.border.layer, this.worldRoot);

    this.magicCircle = new SpellCardMagicCircleLayer(STAGE_PROJECTION.originX, STAGE_PROJECTION.originY);
    this.unitLayer.sortableChildren = true;
    this.badgeLayer.sortableChildren = true;
    this.fxBridge = new PixelFxStageBridge(VIRTUAL_WIDTH, VIRTUAL_HEIGHT, app.renderer.type === PIXI.RendererType.CANVAS);
    this.floatingText = new FloatingText();
    this.lightTex = createSoftPointLightTexture(110);
    if (scenery && this.encounter) {
      this.spring = new scenery.EncounterScene(this.encounter, this.lightTex);
      this.environmentLayer.addChild(this.spring.background);
      this.lightLayer.addChild(this.spring.foreground);
    }

    this.worldRoot.addChild(
      this.environmentLayer,
      this.gridLayer,
      this.magicCircle.container,
      this.staticOverlayGraphics,
      this.emberTrail.container,
      this.orderTechField,
      this.empMines.graphic,
      this.ferryBoundary.graphic,
      this.riftMirrors.container,
      this.hoverOverlayGraphics,
      this.unitLayer,
      this.lightLayer,
      this.badgeLayer,
      this.trajectoryOverlayGraphics,
      this.ambientLayer,
      this.projectileLayer,
      this.fxBridge.sprite,
      this.floatingLayer,
    );

    this.touchHoldRing.zIndex = 25000;
    this.badgeLayer.addChild(this.touchHoldRing);
    this.setupStaticLights();
    this.setupAmbientMotes();
    this.syncState(initialState);
    this.updateViewportTransform();

    // 绑定自适应缩放监听与指针交互（同时兼容键鼠悬停与触屏轻触/滑览/长按）
    this.resizeObserver = new ResizeObserver(() => this.scheduleViewportTransform());
    this.resizeObserver.observe(this.hostEl);
    window.addEventListener('resize', this.handleWindowResize, { passive: true });
    window.addEventListener('orientationchange', this.handleWindowResize, { passive: true });

    app.canvas.addEventListener('pointermove', this.handlePointerMove);
    app.canvas.addEventListener('pointerleave', this.handlePointerLeave);
    app.canvas.addEventListener('pointerdown', this.handlePointerDown);
    app.canvas.addEventListener('pointerup', this.handlePointerUp);
    app.canvas.addEventListener('pointercancel', this.handlePointerCancel);
    app.canvas.addEventListener('contextmenu', this.handleContextMenu);
    app.canvas.addEventListener('webglcontextrestored', this.handleWebglContextRestored);

    // 按当前显示刷新节奏推进，避免切回页面时一次跨过整段动作。
    app.ticker.add((ticker) => {
      const dt = Math.min(0.05, ticker.deltaMS / 1000);
      this.tick(dt);
    });
  }

  /** 布置暗夜幻想乡场景固定氛围点光源（贴合中景石灯笼、魔法屋、满月与中央灵泉位置） */
  private setupStaticLights(): void {
    this.lightLayer.addChild(this.nightLights);
    this.nightLights.visible = !this.springScene;
    const addLight = (x: number, y: number, color: number, scale: number, alpha: number) => {
      const sp = new PIXI.Sprite(this.lightTex);
      sp.anchor.set(0.5);
      sp.position.set(x, y);
      sp.tint = color;
      sp.scale.set(scale);
      sp.alpha = alpha;
      sp.blendMode = 'add';
      this.nightLights.addChild(sp);
    };

    // 场边石灯笼与魔法屋暖橙点光源（贴合不规则林湾灯笼坐标）
    addLight(26, Math.round(VIRTUAL_HEIGHT * 0.31), 0xff9a4d, 1.15, 0.26);
    addLight(24, Math.round(VIRTUAL_HEIGHT * 0.75), 0xff9a4d, 1.1, 0.24);
    addLight(Math.round(VIRTUAL_WIDTH * 0.86), Math.round(VIRTUAL_HEIGHT * 0.21), 0xf6c945, 1.4, 0.22);
    addLight(VIRTUAL_WIDTH - 26, Math.round(VIRTUAL_HEIGHT * 0.31), 0xffb85c, 1.15, 0.24);
    addLight(VIRTUAL_WIDTH - 24, Math.round(VIRTUAL_HEIGHT * 0.75), 0xffb85c, 1.1, 0.22);
    // 中央灵泉幽青水光
    addLight(STAGE_PROJECTION.originX - 42, STAGE_PROJECTION.originY + 4, 0x4fc8ff, 1.3, 0.18);
    addLight(STAGE_PROJECTION.originX + 42, STAGE_PROJECTION.originY - 4, 0x4fc8ff, 1.3, 0.18);
    // 天顶满月洒下的银蓝月晕
    addLight(VIRTUAL_WIDTH * 0.56, Math.round(VIRTUAL_HEIGHT * 0.09), 0x99bdff, 2.9, 0.14);
  }

  /** 夜景的流萤只创建一次，切换到暮春时暂停。 */
  private setupAmbientMotes(): void {
    this.ambientLayer.visible = !this.springScene;
    const colors = [0xffe7a8, 0x7ae8ff, 0xff8ea3, 0xb89cff];
    for (let i = 0; i < 28; i++) {
      const g = new PIXI.Graphics();
      const col = colors[i % colors.length];
      g.rect(0, 0, i % 4 === 0 ? 2 : 1, i % 4 === 0 ? 2 : 1).fill({ color: col, alpha: 0.85 });
      const mote: AmbientMote = {
        sprite: g,
        x: (i * 53) % VIRTUAL_WIDTH,
        y: 38 + ((i * 37) % (VIRTUAL_HEIGHT - 60)),
        vx: (i % 2 === 0 ? 1 : -1) * (3 + (i % 5) * 1.4),
        vy: -2 - (i % 4) * 1.1,
        phase: i * 0.7,
      };
      g.position.set(mote.x, mote.y);
      this.ambientLayer.addChild(g);
      this.ambientMotes.push(mote);
    }
  }

  private handleWindowResize = (): void => {
    this.scheduleViewportTransform();
  };

  private scheduleViewportTransform(): void {
    if (this.destroyed || this.pendingResizeTimer !== null) return;
    this.pendingResizeTimer = window.setTimeout(() => {
      this.pendingResizeTimer = null;
      if (this.destroyed) return;
      this.updateViewportTransform();
    }, 0);
  }

  private handleWebglContextRestored = (): void => {
    if (this.destroyed || !this.app) return;
    this.app.renderer.resetState?.();
    this.app.render();
  };

  private updateViewportTransform(): void {
    if (!this.app) return;
    const w = Math.max(1, Math.round(this.hostEl.clientWidth || window.innerWidth));
    const h = Math.max(1, Math.round(this.hostEl.clientHeight || window.innerHeight));
    // 严格判重：容器尺寸未真正变化时不调用 renderer.resize，彻底杜绝 DPI 小数缩放引发的整屏闪动抽搐！
    if (w === this.lastViewportW && h === this.lastViewportH) return;
    this.lastViewportW = w;
    this.lastViewportH = h;

    this.app.renderer.resize(w, h);
    // 保持画布 CSS 随父容器自适应，避免 autoDensity 写入固定像素宽干扰移动端侧栏折展
    this.app.canvas.style.width = '100%';
    this.app.canvas.style.height = '100%';

    const scale = Math.min(w / VIRTUAL_WIDTH, h / VIRTUAL_HEIGHT);
    this.viewScale = Math.max(0.2, scale);
    this.viewOffsetX = Math.floor((w - VIRTUAL_WIDTH * this.viewScale) / 2);
    this.viewOffsetY = Math.floor((h - VIRTUAL_HEIGHT * this.viewScale) / 2);

    this.worldRoot.scale.set(this.viewScale);
    this.worldRoot.position.set(this.viewOffsetX, this.viewOffsetY);
    this.border.fit(w, h, this.viewScale, this.springScene);

    // 强制重置 GPU 视口缓存并立即提交一帧渲染，防止容器折展或转屏后画布残留黑帧或旧纵横比
    this.app.renderer.resetState?.();
    this.app.render();
  }

  private clientToVirtual(clientX: number, clientY: number): { x: number; y: number } | null {
    if (!this.app) return null;
    const rect = this.app.canvas.getBoundingClientRect();
    const x = (clientX - rect.left - this.viewOffsetX) / this.viewScale;
    const y = (clientY - rect.top - this.viewOffsetY) / this.viewScale;
    if (x < 0 || y < 0 || x > VIRTUAL_WIDTH || y > VIRTUAL_HEIGHT) return null;
    return { x, y };
  }

  /**
   * 精准解析鼠标命中格（彻底解决高大棋子遮挡与贴身混战选敌难题）：
   * 悬停/左键（!includeKnockedOut）按：地面敌方 → 前景敌方躯干 → 地面友方 → 友方躯干 → 空地；
   * 右键查详情（includeKnockedOut = true）按：地面存活 → 任意前景躯干 → 地面倒地英雄。
   */
  private resolvePointerHex(vx: number, vy: number, includeKnockedOut = false): HexCoord | null {
    const state = this.currentState;
    const groundHex = pixelToHex(vx, vy, STAGE_PROJECTION, this.currentTilesMap);
    const groundValid = this.currentTilesMap.has(hexKey(groundHex));

    if (this.currentHints?.quicksandPath || (!includeKnockedOut && this.currentHints?.platformCells)) {
      return groundValid ? groundHex : null;
    }
    if (state) {
      const groundUnit = groundValid ? findVisibleUnitAtHex(state, groundHex, includeKnockedOut) : null;
      const focus = this.focusedUnitId ? this.unitNodes.get(this.focusedUnitId) : null;
      const mode = this.currentHints?.targetingMode;
      // 先认聚焦棋子的占地和实体轮廓。地面选点、投掷和不能选自己的法术保留原来的瞄准方式。
      if (focus?.container.visible && !state.pendingOniThrow &&
          (mode === 'normal' || mode === 'deploy' ||
           (mode === 'spell_unit' && this.currentHints?.validSpellUnitIds.has(focus.unitId)))) {
        if (groundUnit?.id === focus.unitId) return groundHex;
        if (hitsUnitSilhouette(focus, vx, vy)) return { ...state.units[focus.unitId].pos };
      }
      const activeUnit = state.activeUnitId ? state.units[state.activeUnitId] : null;
      const activeSide = activeUnit && activeUnit.status === 'alive' ? activeUnit.side : null;

      const hitTestTorso = (filter: (u: BattleUnit) => boolean): HexCoord | null => {
        let front: BattleUnit | undefined;
        let frontY = -Infinity;
        let bestHit = 0;
        for (const node of this.unitNodes.values()) {
          if (!node.container.visible) continue;
          const unit = state.units[node.unitId];
          if (!unit || unit.status === 'dead') continue;
          if (!includeKnockedOut && unit.status !== 'alive') continue;
          if (!filter(unit)) continue;

          const hit = torsoHit(node, vx, vy);
          if (hit && (hit > bestHit || (hit === bestHit && node.baseY > frontY))) {
            front = unit;
            frontY = node.baseY;
            bestHit = hit;
          }
        }
        return front ? { q: front.pos.q, r: front.pos.r } : null;
      };

      if (!includeKnockedOut && activeSide) {
        if (groundUnit && groundUnit.side !== activeSide) return groundHex;
        const enemyTorso = hitTestTorso((u) => u.side !== activeSide);
        if (enemyTorso) return enemyTorso;
        if (groundUnit) return groundHex;
        const allyTorso = hitTestTorso((u) => u.side === activeSide);
        if (allyTorso) return allyTorso;
      } else {
        if (groundUnit && groundUnit.status === 'alive') return groundHex;
        const anyTorso = hitTestTorso(() => true);
        if (anyTorso) return anyTorso;
        if (groundUnit) return groundHex;
      }
    }

    return groundValid ? groundHex : null;
  }

  private clearTouchHoldTimer(): void {
    if (this.touchLongPressTimer !== null) {
      window.clearTimeout(this.touchLongPressTimer);
      this.touchLongPressTimer = null;
    }
    this.touchHoldRing.clear();
  }

  private renderTouchHoldRing(): void {
    if (
      this.activeTouchPointerId === null ||
      this.touchMoved ||
      this.touchLongPressFired ||
      !this.touchStartVirtual
    ) {
      return;
    }
    const elapsed = performance.now() - this.touchStartTime;
    if (elapsed < 110) return;
    const progress = Math.min(1, (elapsed - 110) / 310);
    const { x, y } = this.touchStartVirtual;
    const radius = 11 + progress * 3;
    const startAngle = -Math.PI / 2;
    const endAngle = startAngle + Math.PI * 2 * progress;

    this.touchHoldRing.clear();
    this.touchHoldRing.circle(x, y, radius).stroke({ color: 0x0b0810, alpha: 0.65, width: 3.2 });
    this.touchHoldRing
      .moveTo(x + Math.cos(startAngle) * radius, y + Math.sin(startAngle) * radius)
      .arc(x, y, radius, startAngle, endAngle)
      .stroke({ color: 0xf5df9e, alpha: 0.95, width: 2 });
  }

  private scheduleHoverFromClient(client: { x: number; y: number }, isTouchScrub: boolean): void {
    this.pendingPointerClient = client;
    this.pendingTouchScrub = isTouchScrub;
    if (this.playing && !isTouchScrub) {
      this.deferredHover = true;
      return;
    }
    if (this.pendingPointerRaf !== null) return;
    this.pendingPointerRaf = window.requestAnimationFrame(() => {
      this.pendingPointerRaf = null;
      if (this.destroyed || !this.pendingPointerClient) return;
      if (this.playing && !this.pendingTouchScrub) {
        this.deferredHover = true;
        return;
      }
      const curClient = this.pendingPointerClient;
      const pt = this.clientToVirtual(curClient.x, curClient.y);
      if (!pt) {
        if (!this.pendingTouchScrub) {
          this.callbacks.onHoverHex(null, null, null);
        }
        return;
      }
      const resolvedHex = this.resolvePointerHex(pt.x, pt.y, false);
      if (this.pendingTouchScrub) {
        this.lastScrubHex = resolvedHex;
      }
      this.callbacks.onHoverHex(resolvedHex, curClient, pt);
    });
  }

  private strokeHex(e: PointerEvent): HexCoord | null {
    const pt = this.clientToVirtual(e.clientX, e.clientY);
    if (!pt) return null;
    const h = pixelToHex(pt.x, pt.y, STAGE_PROJECTION, this.currentTilesMap);
    return this.currentTilesMap.has(hexKey(h)) ? h : null;
  }

  private handlePointerMove = (e: PointerEvent): void => {
    if (this.drawingPointer !== null) {
      if (e.pointerId === this.drawingPointer) this.callbacks.onQuicksandStroke?.('move', this.strokeHex(e));
      return;
    }
    if (e.pointerType === 'touch') {
      if (e.pointerId !== this.activeTouchPointerId || !this.touchStartClient) return;
      const dist = Math.hypot(e.clientX - this.touchStartClient.x, e.clientY - this.touchStartClient.y);
      if (!this.touchMoved && dist > 10) {
        this.touchMoved = true;
        this.clearTouchHoldTimer();
      }
      if (this.touchMoved && !this.touchLongPressFired) {
        this.scheduleHoverFromClient({ x: e.clientX, y: e.clientY }, true);
      }
      return;
    }

    this.scheduleHoverFromClient({ x: e.clientX, y: e.clientY }, false);
  };

  private handlePointerLeave = (e: PointerEvent): void => {
    // 移动端抬手后会紧跟触发 touch pointerleave，绝不可借此清空刚锁定的触控预览态
    if (e.pointerType === 'touch') return;
    this.pendingPointerClient = null;
    if (this.pendingPointerRaf !== null) {
      window.cancelAnimationFrame(this.pendingPointerRaf);
      this.pendingPointerRaf = null;
    }
    this.callbacks.onHoverHex(null, null, null);
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.drawingPointer !== null) return;
    if (e.button === 0 && this.currentHints?.quicksandPath && this.callbacks.onQuicksandStroke) {
      this.drawingPointer = e.pointerId;
      this.app?.canvas.setPointerCapture(e.pointerId);
      this.callbacks.onQuicksandStroke('start', this.strokeHex(e));
      return;
    }
    const pt = this.clientToVirtual(e.clientX, e.clientY);
    if (e.pointerType === 'touch') {
      this.lastTouchTimestamp = performance.now();
      // 若第二根手指介入则取消长按蓄力，避免双指误触
      if (this.activeTouchPointerId !== null && this.activeTouchPointerId !== e.pointerId) {
        this.clearTouchHoldTimer();
        this.touchMoved = true;
        return;
      }
      this.activeTouchPointerId = e.pointerId;
      this.touchStartClient = { x: e.clientX, y: e.clientY };
      this.touchStartVirtual = pt;
      this.touchStartTime = performance.now();
      this.touchMoved = false;
      this.touchLongPressFired = false;
      this.lastScrubHex = null;
      try {
        this.app?.canvas.setPointerCapture?.(e.pointerId);
      } catch {
        // 部分模拟环境不支持 pointer capture，静默忽略
      }

      this.clearTouchHoldTimer();
      const downClient = { x: e.clientX, y: e.clientY };
      this.touchLongPressTimer = window.setTimeout(() => {
        this.touchLongPressTimer = null;
        if (this.destroyed || this.touchMoved || this.activeTouchPointerId !== e.pointerId) return;
        this.touchLongPressFired = true;
        this.touchHoldRing.clear();
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          const userActivation = (
            navigator as Navigator & { userActivation?: { hasBeenActive?: boolean } }
          ).userActivation;
          if (!userActivation || userActivation.hasBeenActive) {
            try {
              navigator.vibrate(18);
            } catch {
              // 忽略无震动权限设备
            }
          }
        }
        const resolved = pt ? this.resolvePointerHex(pt.x, pt.y, true) : null;
        if (this.callbacks.onLongPressHex) {
          this.callbacks.onLongPressHex(resolved, downClient);
        } else if (resolved) {
          this.callbacks.onRightClickHex(resolved, downClient);
        }
      }, 420);
      return;
    }

    if (!pt) return;
    if (e.button === 0) {
      const resolved = this.resolvePointerHex(pt.x, pt.y, false);
      if (resolved) this.callbacks.onClickHex(resolved);
    }
  };

  private finishTouchGesture(e: PointerEvent, cancelled: boolean): void {
    if (e.pointerType !== 'touch' || e.pointerId !== this.activeTouchPointerId) return;
    this.lastTouchTimestamp = performance.now();
    this.clearTouchHoldTimer();
    try {
      this.app?.canvas.releasePointerCapture?.(e.pointerId);
    } catch {
      // 静默忽略
    }

    const wasLongPress = this.touchLongPressFired;
    const wasMoved = this.touchMoved;
    const startClient = this.touchStartClient;
    const fallbackScrubHex = this.lastScrubHex;

    this.activeTouchPointerId = null;
    this.touchStartClient = null;
    this.touchStartVirtual = null;
    this.touchMoved = false;
    this.touchLongPressFired = false;
    this.lastScrubHex = null;

    if (cancelled || wasLongPress) return;

    const upClient = { x: e.clientX, y: e.clientY };
    const pt =
      this.clientToVirtual(upClient.x, upClient.y) ??
      (startClient ? this.clientToVirtual(startClient.x, startClient.y) : null);

    if (!wasMoved) {
      const resolved = pt ? this.resolvePointerHex(pt.x, pt.y, false) : null;
      if (this.callbacks.onTouchTapHex) {
        this.callbacks.onTouchTapHex(resolved, upClient, pt);
      } else if (resolved) {
        this.callbacks.onClickHex(resolved);
      }
    } else {
      const resolved = pt ? this.resolvePointerHex(pt.x, pt.y, false) : fallbackScrubHex;
      this.callbacks.onTouchScrubEnd?.(resolved, upClient, pt);
    }
  }

  private handlePointerUp = (e: PointerEvent): void => {
    if (e.pointerId === this.drawingPointer) {
      this.drawingPointer = null;
      this.callbacks.onQuicksandStroke?.('end', this.strokeHex(e));
      return;
    }
    this.finishTouchGesture(e, false);
  };

  private handlePointerCancel = (e: PointerEvent): void => {
    if (e.pointerId === this.drawingPointer) {
      this.drawingPointer = null;
      this.callbacks.onQuicksandStroke?.('cancel', null);
      return;
    }
    this.finishTouchGesture(e, true);
  };

  /** 在 contextmenu 阶段触发右键单位详情，彻底避免 Windows 下弹窗瞬关竞态 Bug，同时屏蔽触控长按触发的重复菜单 */
  private handleContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
    if (performance.now() - this.lastTouchTimestamp < 650) return;
    const pt = this.clientToVirtual(e.clientX, e.clientY);
    if (!pt) return;
    const resolved = this.resolvePointerHex(pt.x, pt.y, true);
    if (resolved) this.callbacks.onRightClickHex(resolved, { x: e.clientX, y: e.clientY });
  };

  /** 切换时即使鼠标静止也重算命中，避免沿用上一层棋子的预览。 */
  public setUnitFocus(unitId: string | null, refreshHover = true): void {
    if (this.focusedUnitId === unitId) return;
    this.focusedUnitId = unitId;
    this.refreshAllNodeLayerPriorities();
    if (refreshHover && this.pendingPointerClient && !this.pendingTouchScrub &&
        this.activeTouchPointerId === null && this.drawingPointer === null) {
      this.scheduleHoverFromClient(this.pendingPointerClient, false);
    }
  }

  /** 布阵观景只暂时关掉战术标记，保留选中的队伍和格线偏好。 */
  public setSceneryOnly(enabled: boolean): void {
    if (!this.encounter) return;
    const layers = [this.gridLayer, this.staticOverlayGraphics, this.hoverOverlayGraphics,
      this.trajectoryOverlayGraphics, this.badgeLayer];
    for (const layer of layers) layer.renderable = !enabled;
    for (const node of this.unitNodes.values()) {
      node.activeHalo.renderable = node.baseRing.renderable = !enabled;
    }
  }

  /** 切换贴地六边形网格的视觉显隐档位 */
  public setGridMode(mode: GridVisibilityMode): void {
    this.gridMode = mode;
    if (this.gridSprite) {
      this.gridSprite.alpha = mode === 'subtle' ? 0.085 : mode === 'clear' ? 0.28 : 0;
    }
  }

  /** 只切换本地布景，不改动对局、行动队列或联机状态。 */
  public setSpringScene(enabled: boolean): void {
    if (this.encounter) return;
    if (this.springScene === enabled) return;
    this.springScene = enabled;
    this.border.fit(this.lastViewportW, this.lastViewportH, this.viewScale, enabled);
    this.nightLights.visible = !enabled;
    this.ambientLayer.visible = !enabled;
    this.spring?.setVisible(enabled);
    if (this.currentState) this.syncTerrain(this.currentState);
    this.spring?.tick(this.globalTime, 0, this.unitNodes);
  }

  private syncTerrain(state: BattleState): void {
    const platformKey = (this.springScene ? 'spring:' : 'night:') + getRaisedPlatformKeys(state).join('|');
    if (!this.environmentSprite || this.platformKey !== platformKey) {
      this.platformKey = platformKey;
      this.environmentSprite?.destroy({ texture: true, textureSource: true });
      this.gridSprite?.destroy({ texture: true, textureSource: true });
      this.spring?.shadows.clearProps();
      for (const prop of this.terrainPropNodes) prop.destroy();
      this.terrainPropNodes = [];
      if (this.springScene) {
        if (!this.spring) {
          this.spring = new SpringScene(this.lightTex);
          this.environmentLayer.addChild(this.spring.background);
          this.lightLayer.addChild(this.spring.foreground);
        }
        this.environmentSprite = this.spring.layTerrain(state.tiles);
      } else {
        const envTex = bakeLayeredEnvironmentTexture(VIRTUAL_WIDTH, VIRTUAL_HEIGHT, state.tiles, STAGE_PROJECTION);
        this.environmentSprite = new PIXI.Sprite(envTex);
        this.environmentLayer.addChild(this.environmentSprite);
      }

      const gridTex = bakeSubtleHexGridTexture(VIRTUAL_WIDTH, VIRTUAL_HEIGHT, state.tiles, STAGE_PROJECTION);
      this.gridSprite = new PIXI.Sprite(gridTex);
      this.setGridMode(this.gridMode);
      this.gridLayer.addChild(this.gridSprite);

      // 将扎根大地的竹林与玄石碑放入 unitLayer 参与实时 Y 深度排序，形成真实 2.5D 遮挡！
      for (const tile of Object.values(state.tiles)) {
        if (tile.terrain !== 'forest' && tile.terrain !== 'rock') continue;
        const variant = tile.decorSeed % 3;
        const key = this.springScene ? (tile.feature ?? tile.terrain) + variant : tile.terrain;
        let texture = this.terrainPropTextures.get(key);
        if (!texture) {
          texture = this.springScene
            ? pixelTexture(this.spring && 'paintProp' in this.spring
              ? this.spring.paintProp(tile.terrain, variant, tile.feature) : paintProp(tile.terrain, variant))
            : createTerrainPropTexture(tile.terrain);
          this.terrainPropTextures.set(key, texture);
        }
        const prop = new PIXI.Sprite(texture);
        prop.anchor.set(0.5, 29 / 34);
        const pt = hexToPixel(tile, STAGE_PROJECTION, tile.raisedPlatform ? tile.elevation : 1);
        prop.position.set(pt.x, pt.y + 3);
        prop.zIndex = Math.round(pt.y + 3);
        this.unitLayer.addChild(prop);
        if (this.springScene) this.spring?.shadows.addProp(prop, tile.terrain === 'forest');
        this.terrainPropNodes.push(prop);
      }
    }
  }

  // 只有被外部快照、重开或异常打断时才丢弃残留演出。正常轮转保留自然消散的尾迹。
  private interruptAction() {
    this.timeline.close();
    for (const chain of this.chains) chain.destroy();
    this.chains.clear();
    for (const shot of this.projectiles) shot.graphic.destroy();
    this.projectiles.length = 0;
    for (const label of this.floatingLabels) this.floatingText.release(label.text);
    this.floatingLabels.length = 0;
    this.fxBridge.clear();
    this.pendingHitStop = this.hitStopTimer = this.shakeTimer = this.shakeIntensity = 0;
    this.worldRoot.position.set(this.viewOffsetX, this.viewOffsetY);
    for (const node of this.unitNodes.values()) resetUnitMotion(node);
  }

  /** 外部快照可能在动作结束、余光尚未消散时抵达。 */
  public syncState(state: BattleState): void {
    this.applyState(state, false);
  }

  private applyState(state: BattleState, finishAction: boolean): void {
    if (this.currentState !== state) {
      if (this.currentState && !finishAction) {
        this.interruptAction();
        this.playing = undefined;
        this.deferredHover = false;
      } else this.timeline.close();
      this.timeline = new StageTimeline();
    }
    this.currentState = state;
    this.currentTilesMap = new Map(Object.entries(state.tiles));
    this.emberTrail.sync(state);
    drawOrderTechField(this.orderTechField, state);
    this.empMines.sync(state);
    this.ferryBoundary.sync(state);
    this.riftMirrors.sync(state);
    for (const chain of this.chains) chain.release();
    this.syncTerrain(state);

    // 同步符卡结界旋转大阵
    if (state.activeFieldAura) {
      this.magicCircle.setAura({
        pattern: state.activeFieldAura.pattern,
        themeColor: state.activeFieldAura.themeColor,
        accentColor: state.activeFieldAura.accentColor,
      });
    } else {
      this.magicCircle.setAura(null);
    }

    // 同步所有单位体素棋子
    const renderCtx = this.getUnitRenderContext();
    const seen = new Set<string>();
    for (const unit of Object.values(state.units)) {
      seen.add(unit.id);
      let node = this.unitNodes.get(unit.id);
      if (!node) {
        node = createUnitVisualNode(unit, renderCtx);
        this.unitNodes.set(unit.id, node);
      }
      updateUnitVisualNode(node, unit, state, renderCtx);
    }

    for (const [id, node] of this.unitNodes.entries()) {
      if (!seen.has(id)) {
        // 销毁节点前先解绑共享滤镜引用，防止误毁全局共享 BlurFilter
        node.bodySprite.filters = null;
        node.illusionGhostSprite.filters = null;
        node.container.destroy({ children: true });
        node.badgeContainer.destroy({ children: true });
        node.lightSprite?.destroy();
        this.unitNodes.delete(id);
      }
    }

    arrangeUnits(this.unitNodes, state);
    this.spring?.tick(this.globalTime, 0, this.unitNodes);
    if (this.currentHints) {
      this.updateOverlay(this.currentHints, true);
    }
  }

  /** 换绘谱时沿用当前动作与进度，只重算精灵和占位轮廓。 */
  public refreshUnitModels(): void {
    if (!this.currentState) return;
    for (const node of this.unitNodes.values()) {
      bindUnitModel(node, node.blueprintId);
      applyNodeAnimFrame(node);
    }
    arrangeUnits(this.unitNodes, this.currentState);
    this.refreshAllNodeLayerPriorities();
  }

  /** 批量刷新全部单位的图层置顶顺序 */
  private refreshAllNodeLayerPriorities(): void {
    const state = this.currentState;
    if (!state) return;
    const focused = this.focusedUnitId ? this.unitNodes.get(this.focusedUnitId) : undefined;
    if (!focused?.container.visible || state.units[focused.unitId]?.status !== 'alive') this.focusedUnitId = null;
    for (const node of this.unitNodes.values()) {
      const u = state.units[node.unitId];
      if (!u) continue;
      applyNodeLayerPriority(node, u, state, this.hoveredUnitId, this.focusedUnitId);
    }
    const topId = this.focusedUnitId ?? this.hoveredUnitId;
    revealFocusedUnit(this.unitNodes, topId ? this.unitNodes.get(topId) : undefined);
  }

  /** 静/动分离重绘战术高亮层 */
  public updateOverlay(hints: StageOverlayHints, forceStatic = false): void {
    const prevHoveredId = this.hoveredUnitId;
    this.currentHints = hints;
    this.hoveredUnitId = hints.hoveredUnitId;
    const state = this.currentState;
    if (!state) return;

    if (prevHoveredId !== this.hoveredUnitId || forceStatic) {
      this.refreshAllNodeLayerPriorities();
    }

    // 1. 静态层签名判重：鼠标在棋盘内移动时完全跳过静态大面积六边形重绘！
    const staticSig = computeStaticOverlaySignature(state, hints);
    if (forceStatic || staticSig !== this.lastStaticOverlaySig) {
      this.lastStaticOverlaySig = staticSig;
      renderStaticOverlay(this.staticOverlayGraphics, state, hints);
    }

    // 2. 轻量悬停层签名判重
    const hoverSig = computeHoverOverlaySignature(staticSig, hints);
    if (!forceStatic && hoverSig === this.lastHoverOverlaySig) {
      return;
    }
    this.lastHoverOverlaySig = hoverSig;
    renderHoverOverlay(this.hoverOverlayGraphics, this.trajectoryOverlayGraphics, state, hints);
  }

  /** 顺序消费引擎产出的演出事件流，同步播放打击感动画、pixelfx 双缓冲辉光与立体声空间音效！ */
  public async playEvents(events: CombatEvent[], finalState: BattleState): Promise<void> {
    const timeline = this.playing = this.timeline;
    try {
      await this.consumeEvents(events, finalState);
    } catch (error) {
      if (!this.destroyed && this.playing === timeline) {
        this.interruptAction();
        this.timeline = new StageTimeline();
      }
      throw error;
    } finally {
      if (this.playing === timeline) {
        this.playing = undefined;
        if (!this.destroyed && this.deferredHover && this.pendingPointerClient && !this.pendingTouchScrub) {
          this.scheduleHoverFromClient(this.pendingPointerClient, false);
        }
        this.deferredHover = false;
      }
    }
    if (!this.destroyed && this.timeline === timeline) this.applyState(finalState, true);
  }

  private async consumeEvents(events: CombatEvent[], finalState: BattleState) {
    const animCtx = this.getAnimationContext();
    const state = this.currentState;
    const dismounted = new Set<string>();
    const showDismounts = async () => {
      await Promise.all(Array.from(dismounted, id => {
        const node = this.unitNodes.get(id);
        if (state && node && finalState.units[id]?.status === 'alive') return animateKnightMount(animCtx, state, node);
      }));
      dismounted.clear();
    };

    let round = this.currentState?.round ?? finalState.round;
    for (const [index, ev] of events.entries()) {
      if (this.destroyed || this.currentState !== state) return;
      if (ev.type === 'UNIT_DISMOUNTED') {
        // 伤害结算先记录马血耗尽，再发出交锋或法术事件；等这一击演完才落马。
        dismounted.add(ev.unitId);
        continue;
      }
      if (dismounted.size && (ev.type === 'TURN_STARTED' || ev.type === 'ROUND_STARTED' || ev.type === 'BATTLE_ENDED')) {
        await showDismounts();
        if (this.destroyed || this.currentState !== state) return;
      }
      if ('unitId' in ev && ev.type !== 'UNIT_REVEALED' && ev.type !== 'UNIT_MOVED' &&
          this.unitNodes.get(ev.unitId)?.container.visible === false) continue;

      if (ev.type === 'ROUND_STARTED') {
        round = ev.round;
        this.emberTrail.expire(finalState, round);
        this.ferryBoundary.expire(round);
        this.riftMirrors.expire(round);
        if (ev.round > 1) {
          soundEngine.play('ui_round_bell');
        }
      } else if (ev.type === 'UNIT_REVEALED' && state) {
        const unit = state.units[ev.unitId];
        const node = this.unitNodes.get(ev.unitId);
        if (node && unit) {
          animCtx.syncUnitNode(node, { ...unit, pos: ev.pos, statusEffects: {
            ...unit.statusEffects, shadowVeilRounds: undefined, shadowAmbushRevealed: true,
          } }, state);
          this.fxBridge.spawnEffect('blink_in', node.baseX, node.baseY - 8, { paletteKey: 'dusk_eclipse', maxDuration: 0.36 });
        }
      } else if (ev.type === 'STATUS_DOT_TICK') {
        const node = this.unitNodes.get(ev.unitId);
        if (node) {
          soundEngine.playAtStageX('spell_debuff', node.baseX, VIRTUAL_WIDTH, { volume: 0.65 });
          node.flashTimer = 0.22;
          setNodeAnim(node, 'hit', 8, false);
          this.fxBridge.spawnEffect(ev.kind === 'bleeding' ? 'thorns' : 'status_poisoned', node.baseX, node.baseY - 12, {
            paletteKey: ev.kind === 'bleeding' ? 'reimu_crimson' : ev.kind === 'plague' ? 'yomi_plague' : 'suzuran_venom',
            light: 1.42,
            speedScale: 1.4,
            maxDuration: 0.95,
          });
          const label = ev.kind === 'bleeding' ? '流血' : ev.kind === 'plague' ? '瘟疫' : '剧毒';
          const dotLabel = label + ' -' + ev.damage + ' ♥';
          this.spawnFloatingText(
            node.baseX,
            node.baseY - 34 * node.spriteScale,
            dotLabel,
            ev.kind === 'plague' ? '#c98aff' : '#7dff70',
          );
          if (!node.isHero && ev.kills > 0) {
            this.spawnFloatingText(node.baseX, node.baseY - 20 * node.spriteScale, `-${ev.kills} ☠`, '#a8ff80');
          }
          if (!await animCtx.timeline.play(165)) return;
          setNodeAnim(node, 'idle', 6.5, true);
        }
      } else if (ev.type === 'TURN_STARTED') {
        const nextUnit = finalState.units[ev.unitId];
        if (nextUnit && finalState.controllers[nextUnit.side] === 'human') {
          const node = this.unitNodes.get(ev.unitId);
          soundEngine.playAtStageX('ui_turn_ready', node?.baseX ?? VIRTUAL_WIDTH * 0.5, VIRTUAL_WIDTH);
        }
      } else if (ev.type === 'UNIT_DEFENDING') {
        const node = this.unitNodes.get(ev.unitId);
        if (node) playUnitReaction(node, 'guard');
        soundEngine.playAtStageX('stance_defend', node?.baseX ?? VIRTUAL_WIDTH * 0.5, VIRTUAL_WIDTH);
      } else if (ev.type === 'UNIT_WAITING') {
        const node = this.unitNodes.get(ev.unitId);
        soundEngine.playAtStageX('stance_wait', node?.baseX ?? VIRTUAL_WIDTH * 0.5, VIRTUAL_WIDTH);
      } else if (ev.type === 'MORALE_TRIGGERED') {
        const node = this.unitNodes.get(ev.unitId);
        if (node) {
          if (ev.kind === 'good') {
            soundEngine.playAtStageX('spell_buff', node.baseX, VIRTUAL_WIDTH, { volume: 0.85 });
            this.fxBridge.spawnEffect('sunburst', node.baseX, node.baseY - 14, {
              paletteKey: 'shrine_gold',
              light: 1.4,
              speedScale: 1.45,
              maxDuration: 0.85,
            });
            this.spawnFloatingText(node.baseX, node.baseY - 34 * node.spriteScale, '士气高涨! 先手+25%', '#ffe466');
            if (!await animCtx.timeline.play(150, t => {
              node.modelLayer.y = -5 * Math.sin(Math.PI * t);
            })) return;
          } else {
            soundEngine.playAtStageX('spell_debuff', node.baseX, VIRTUAL_WIDTH, { volume: 0.8 });
            this.fxBridge.spawnEffect('status_slowed', node.baseX, node.baseY - 16, {
              paletteKey: 'dusk_eclipse',
              light: 1.25,
              speedScale: 1.4,
              maxDuration: 0.85,
            });
            this.spawnFloatingText(node.baseX, node.baseY - 32 * node.spriteScale, '士气低落! 后手-20%', '#b89ce6');
            if (!await animCtx.timeline.play(110)) return;
          }
        }
      } else if (ev.type === 'MANA_LEECH') {
        const enemyNode = this.unitNodes.get(ev.enemyUnitId);
        const allyNode = ev.allyUnitId ? this.unitNodes.get(ev.allyUnitId) : null;
        if (enemyNode) {
          soundEngine.playAtStageX('spell_debuff', enemyNode.baseX, VIRTUAL_WIDTH, { volume: 0.68 });
          this.fxBridge.spawnEffect('mana_siphon_vortex', enemyNode.baseX, enemyNode.baseY - 12, {
            paletteKey: 'death_nether',
            light: 1.45,
            speedScale: 1.5,
            maxDuration: 0.95,
          });
          this.spawnFloatingText(enemyNode.baseX, enemyNode.baseY - 30 * enemyNode.spriteScale, `吸蓝 -${ev.amount}MP`, '#d08aff');
        }
        if (allyNode) {
          if (enemyNode) {
            this.spawnProjectile(enemyNode.baseX, enemyNode.baseY - 14, allyNode.baseX, allyNode.baseY - 14, 0x85e8ff);
          }
          this.fxBridge.spawnEffect('mana_burst', allyNode.baseX, allyNode.baseY - 12, {
            paletteKey: 'abyss_frost',
            light: 1.3,
            speedScale: 1.55,
            maxDuration: 0.75,
          });
          this.spawnFloatingText(allyNode.baseX, allyNode.baseY - 30 * allyNode.spriteScale, `+${ev.amount}MP`, '#85e8ff');
        }
        if (!await animCtx.timeline.play(220)) return;
      } else if (ev.type === 'UNIT_SKIPPED_TURN') {
        const node = this.unitNodes.get(ev.unitId);
        if (node) {
          soundEngine.playAtStageX('spell_debuff', node.baseX, VIRTUAL_WIDTH, { volume: 0.75 });
          const skipLabel =
            ev.reason === 'terrified'
              ? '震慑跳过!'
              : ev.reason === 'frozen'
                ? '寒霜冰封!'
                : ev.reason === 'blind'
                  ? '宵暗跳过!'
                  : ev.reason === 'confusion'
                    ? '迷雾跳过!'
                    : ev.reason === 'berserk'
                      ? '月狂失控!'
                      : ev.reason === 'song_of_peace'
                        ? '镇魂跳过!'
                        : '定身跳过!';
          this.spawnFloatingText(
            node.baseX,
            node.baseY - 30 * node.spriteScale,
            skipLabel,
            ev.reason === 'frozen'
              ? '#80ebff'
              : ev.reason === 'terrified' || ev.reason === 'berserk'
                ? '#ff6699'
                : '#ffe073',
          );
          if (!await animCtx.timeline.play(300)) return;
        }
      } else if (ev.type === 'UNIT_MOVED') {
        if (ev.chainPullSourceId) {
          try {
            await animateForcedSlide(animCtx, ev.unitId, ev.path[ev.path.length - 1]);
          } finally {
            if (this.timeline === animCtx.timeline) {
              for (const chain of this.chains) {
                if (chain.wielder.unitId === ev.chainPullSourceId && chain.target.unitId === ev.unitId) chain.release();
              }
            }
          }
        } else {
          const leave = ev.leavesEmbers ? (hex: HexCoord) => this.emberTrail.leave(finalState, ev.unitId, hex, round) : undefined;
          await animateUnitMove(animCtx, ev.unitId, ev.path, leave, ev.forcedMovement);
        }
      } else if (ev.type === 'EMP_REVEALED' && state) {
        const mine = state.battleSpellFlags.empMines?.find(m => m.casterId === ev.casterId && hexKey(m.center) === hexKey(ev.hex));
        if (mine) this.empMines.show(state, mine);
        const p = hexToPixel(ev.hex, STAGE_PROJECTION, finalState.tiles[hexKey(ev.hex)]?.elevation ?? 1);
        this.fxBridge.spawnEffect('lunar_sight_reticle', p.x, p.y, { paletteKey: 'frost_cyan', maxDuration: 0.6 });
        this.spawnFloatingText(p.x, p.y - 16, '发现绊雷', '#96efed');
      } else if (ev.type === 'BOUNDARY_CROSSED') {
        const tile = finalState.tiles[hexKey(ev.hex)];
        const p = hexToPixel(ev.hex, STAGE_PROJECTION, tile?.elevation ?? 1);
        soundEngine.playAtStageX('spell_debuff', p.x, VIRTUAL_WIDTH, { volume: 0.55 });
        this.fxBridge.spawnEffect('shrine_bell_ripple', p.x, p.y, { paletteKey: 'abyss_frost', light: 1.35, maxDuration: 0.65 });
        this.fxBridge.spawnEffect('soul_rise', p.x, p.y - 5, { paletteKey: 'bone_pale', light: 1.1, maxDuration: 0.65 });
        this.spawnFloatingText(p.x, p.y - 20, '越界', '#a1ffe7');
      } else if (ev.type === 'COMBAT_EXCHANGE') {
        const next = events[index + 1];
        const pullsTarget = next?.type === 'UNIT_MOVED' && next.chainPullSourceId === ev.attackerId && next.unitId === ev.defenderId;
        await animateCombatExchange(animCtx, ev, pullsTarget);
      } else if (ev.type === 'AREA_RANGED_ATTACK') {
        await animateAreaRangedAttack(animCtx, ev);
      } else if (ev.type === 'DUEL_LOCKED') {
        const node = this.unitNodes.get(ev.unitId);
        if (node) {
          this.fxBridge.spawnEffect('fire_ring', node.baseX, node.baseY - 10, {
            paletteKey: 'hell_inferno',
            light: 1.5,
            speedScale: 1.5,
            maxDuration: 0.85,
          });
          this.spawnFloatingText(node.baseX, node.baseY - 38 * node.spriteScale, '🔥 死斗锁定!', '#ff7052');
          if (!await animCtx.timeline.play(160)) return;
        }
      } else if (ev.type === 'DUEL_CLEARED') {
        const node = this.unitNodes.get(ev.unitId);
        if (node) {
          this.spawnFloatingText(node.baseX, node.baseY - 36 * node.spriteScale, '死斗解除', '#ffe082');
        }
      } else if (ev.type === 'SPELL_CAST') {
        await this.fxBridge.duringSpell(() => animateSpellCast(animCtx, ev, finalState));
      } else if (ev.type === 'SPELL_CARD_DECLARED') {
        await this.fxBridge.duringSpell(() => animateSpellCardDeclared(animCtx, ev));
      } else if (ev.type === 'POTION_USED') {
        const node = this.unitNodes.get(ev.unitId);
        if (node) {
          soundEngine.playAtStageX('potion_drink', node.baseX, VIRTUAL_WIDTH);
          this.fxBridge.spawn('mana_burst', node.baseX, node.baseY - 12, {
            palette: TOUHOU_PALETTES.nature_emerald,
          });
          this.spawnFloatingText(node.baseX, node.baseY - 26, ev.summary, ev.color);
          if (!await animCtx.timeline.play(360)) return;
        }
      } else if (ev.type === 'UNIT_REBORN') {
        const node = this.unitNodes.get(ev.unitId);
        if (node) {
          soundEngine.playAtStageX('spell_aoe', node.baseX, VIRTUAL_WIDTH, { volume: 0.95 });
          this.fxBridge.spawnEffect('spirit_flame', node.baseX, node.baseY - 14, {
            paletteKey: 'hell_inferno',
            light: 1.75,
            speedScale: 1.3,
            maxDuration: 1.15,
          });
          this.spawnFloatingText(
            node.baseX,
            node.baseY - 40 * node.spriteScale,
            `🔥 浴火重生 ×${ev.rebornCount}!`,
            '#ffcf66',
          );
          if (!await animCtx.timeline.play(360)) return;
        }
      } else if (ev.type === 'UNIT_KNOCKED_OUT' || ev.type === 'UNIT_DIED') {
        const node = this.unitNodes.get(ev.unitId);
        if (node) {
          soundEngine.playAtStageX(
            ev.type === 'UNIT_KNOCKED_OUT' ? 'unit_ko' : 'unit_death',
            node.baseX,
            VIRTUAL_WIDTH,
          );
          this.fxBridge.spawn('soul_rise', node.baseX, node.baseY - 8);
          this.spawnFloatingText(
            node.baseX,
            node.baseY - 30,
            ev.type === 'UNIT_KNOCKED_OUT' ? '满身疮痍!' : '全灭!',
            '#ff7b8a',
          );
        }
      } else if (ev.type === 'SPELL_CARD_CAPTURED') {
        soundEngine.play('spellcard_capture');
        this.spawnFloatingText(VIRTUAL_WIDTH / 2, 72, `★ 符卡收取: ${formatBattleSpellTitle(ev.spellCardName)}`, '#ffe484');
        if (!await animCtx.timeline.play(500)) return;
      } else if (ev.type === 'BATTLE_ENDED') {
        soundEngine.play(ev.winner === 'left' ? 'battle_victory' : 'battle_defeat');
      }
    }

    if (dismounted.size && !this.destroyed && this.currentState === state) await showDismounts();
  }

  /** 按攻击者远程弹道原型解析对应的物理建模发射音效 ID */
  private getUnitRangedShotSound(node: UnitVisualNode, closeMissile = false) {
    const unit = this.currentState?.units[node.unitId];
    const proj = resolveUnitRangedProjectile(unit?.defId, node.blueprintId, closeMissile);
    return resolveRangedShotSound(proj.kind);
  }

  /** 按兵种发射对应的弹道，返回到达目标所需的秒数。 */
  private spawnUnitRangedShot(fromNode: UnitVisualNode, toNode: UnitVisualNode, holdForPull = false, closeMissile = false): number {
    if (this.destroyed) return 0;
    const unit = this.currentState?.units[fromNode.unitId];
    const proj = resolveUnitRangedProjectile(unit?.defId, fromNode.blueprintId, closeMissile);
    if (proj.kind === 'chain_hook') {
      const chain = new ChainHookShot(fromNode, toNode, proj, holdForPull);
      this.projectileLayer.addChild(chain.container);
      this.chains.add(chain);
      return chain.flightSeconds;
    }
    const origin = releasePoint(fromNode);
    this.spawnProjectile(
      origin?.x ?? fromNode.baseX + fromNode.layoutX,
      origin?.y ?? fromNode.baseY - 16,
      toNode.baseX + toNode.layoutX,
      toNode.baseY - 16,
      proj.primaryColor,
      {
        kind: proj.kind,
        accentColor: proj.accentColor,
        arcHeight: proj.arcHeight,
        duration: proj.duration,
      },
    );
    return proj.duration;
  }

  private spawnProjectile(
    fromX: number,
    fromY: number,
    toX: number,
    toY: number,
    color: number,
    opts?: {
      kind?: RangedProjectileKind;
      accentColor?: number;
      arcHeight?: number;
      duration?: number;
    },
  ): void {
    const kind = opts?.kind ?? 'light_orb';
    const arcHeight = opts?.arcHeight ?? 10;
    const duration = opts?.duration ?? 0.2;
    const g = buildRangedProjectileGraphic(kind, color, opts?.accentColor ?? 0xffffff);
    g.position.set(fromX, fromY);
    g.rotation = Math.atan2(toY - fromY - arcHeight * Math.PI * 0.5, toX - fromX);
    this.projectileLayer.addChild(g);
    this.projectiles.push({
      graphic: g,
      kind,
      fromX,
      fromY,
      toX,
      toY,
      arcHeight,
      elapsed: 0,
      duration,
    });
  }

  private spawnFloatingText(x: number, y: number, message: string, color: string): void {
    const text = this.floatingText.acquire(message, color);
    text.position.set(x, y);
    this.floatingLayer.addChild(text);
    this.floatingLabels.push({
      text,
      vx: (Math.random() - 0.5) * 12,
      vy: -24,
      life: 0,
      maxLife: 1.05,
    });
  }

  private triggerImpactJuice(intensity: number, hitStopSeconds: number): void {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTimer = Math.max(this.shakeTimer, 0.24);
    this.pendingHitStop = Math.max(this.pendingHitStop, hitStopSeconds);
  }

  private tick(dt: number): void {
    if (this.hitStopTimer > 0) {
      const pause = Math.min(dt, this.hitStopTimer);
      this.hitStopTimer -= pause;
      dt -= pause;
      if (dt <= 0) return;
    }

    this.globalTime += dt;
    this.timeline.tick(dt);

    // 1. 震屏偏移更新
    if (this.shakeTimer > 0) {
      this.shakeTimer -= dt;
      const power = this.shakeIntensity * (this.shakeTimer / 0.24);
      const sx = (Math.random() - 0.5) * power * 2;
      const sy = (Math.random() - 0.5) * power * 2;
      this.worldRoot.position.set(this.viewOffsetX + sx, this.viewOffsetY + sy);
      if (this.shakeTimer <= 0) {
        this.shakeIntensity = 0;
        this.worldRoot.position.set(this.viewOffsetX, this.viewOffsetY);
      }
    }

    // 2. 更新盘面符卡结界旋转大阵
    this.magicCircle.update(dt);
    this.emberTrail.update(this.globalTime);
    this.empMines.update(this.globalTime);
    this.ferryBoundary.update(this.globalTime);
    this.riftMirrors.update(this.globalTime);

    // 3. 驱动全角色多状态骨骼像素帧动画、脚底光环与幻象虚化
    tickUnitVisualNodes(this.unitNodes, this.currentState, this.globalTime, dt, this.viewScale < 1);

    // 4. 在棋子的动作帧就绪后投射本帧的影子。
    if (this.springScene) {
      this.spring?.tick(this.globalTime, dt, this.unitNodes);
    } else for (const m of this.ambientMotes) {
      m.x += m.vx * dt;
      m.y += m.vy * dt + Math.sin(this.globalTime * 2 + m.phase) * 3 * dt;
      if (m.x < -4) m.x = VIRTUAL_WIDTH + 4;
      if (m.x > VIRTUAL_WIDTH + 4) m.x = -4;
      if (m.y < 24) m.y = VIRTUAL_HEIGHT - 16;
      m.sprite.position.set(Math.round(m.x), Math.round(m.y));
      m.sprite.alpha = 0.3 + Math.abs(Math.sin(this.globalTime * 1.8 + m.phase)) * 0.65;
    }

    for (const chain of this.chains) {
      if (chain.update(dt)) continue;
      chain.destroy();
      this.chains.delete(chain);
    }

    // 5. 更新五类远程弹道轨迹（按抛物线切线精确旋转朝向 + 能量核脉冲呼吸）
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.elapsed += dt;
      const t = Math.min(1, p.elapsed / p.duration);
      const px = p.fromX + (p.toX - p.fromX) * t;
      const py = p.fromY + (p.toY - p.fromY) * t - Math.sin(t * Math.PI) * p.arcHeight;
      const vx = p.toX - p.fromX;
      const vy = p.toY - p.fromY - Math.cos(t * Math.PI) * Math.PI * p.arcHeight;
      p.graphic.position.set(px, py);
      p.graphic.rotation = Math.atan2(vy, vx);
      if (p.kind === 'light_orb' || p.kind === 'dark_orb' || p.kind === 'explosive_shell') {
        const pulse = 0.92 + 0.16 * Math.sin(p.elapsed * 38);
        p.graphic.scale.set(pulse);
      } else if (p.kind === 'magic_wave') {
        const stretch = 0.95 + 0.25 * Math.sin(t * Math.PI);
        p.graphic.scale.set(stretch, 1 + 0.18 * t);
      }
      if (t >= 1) {
        p.graphic.destroy();
        this.projectiles.splice(i, 1);
      }
    }

    // 6. 更新飘浮战报文字
    for (let i = this.floatingLabels.length - 1; i >= 0; i--) {
      const f = this.floatingLabels[i];
      f.life += dt;
      f.text.x += f.vx * dt;
      f.text.y += f.vy * dt;
      f.vy += 28 * dt;
      f.text.alpha = Math.max(0, 1 - Math.pow(f.life / f.maxLife, 1.8));
      if (f.life >= f.maxLife) {
        this.floatingText.release(f.text);
        this.floatingLabels.splice(i, 1);
      }
    }

    // 7. 渲染触控长按蓄力光环并更新 pixelfx 双缓冲辉光层
    this.renderTouchHoldRing();
    this.fxBridge.update(dt);
    // 先让受击白闪、接触火花和后仰进入同一画面，再定格。命中前一帧不能把打击反馈一起冻住。
    if (this.pendingHitStop > 0) {
      this.hitStopTimer = this.pendingHitStop;
      this.pendingHitStop = 0;
    }
  }

  public destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.timeline.close();
    for (const chain of this.chains) chain.destroy();
    this.chains.clear();
    this.border.destroy();
    this.emberTrail.destroy();
    this.orderTechField.destroy();
    this.empMines.graphic.destroy({ context: true });
    this.ferryBoundary.graphic.destroy();
    this.riftMirrors.container.destroy({ children: true, context: true });
    this.clearTouchHoldTimer();
    if (this.pendingResizeTimer !== null) {
      window.clearTimeout(this.pendingResizeTimer);
      this.pendingResizeTimer = null;
    }
    if (this.pendingPointerRaf !== null) {
      window.cancelAnimationFrame(this.pendingPointerRaf);
      this.pendingPointerRaf = null;
    }
    window.removeEventListener('resize', this.handleWindowResize);
    window.removeEventListener('orientationchange', this.handleWindowResize);
    this.resizeObserver?.disconnect();
    if (this.app) {
      this.app.canvas.removeEventListener('pointermove', this.handlePointerMove);
      this.app.canvas.removeEventListener('pointerleave', this.handlePointerLeave);
      this.app.canvas.removeEventListener('pointerdown', this.handlePointerDown);
      this.app.canvas.removeEventListener('pointerup', this.handlePointerUp);
      this.app.canvas.removeEventListener('pointercancel', this.handlePointerCancel);
      this.app.canvas.removeEventListener('contextmenu', this.handleContextMenu);
      this.app.canvas.removeEventListener('webglcontextrestored', this.handleWebglContextRestored);
      for (const node of this.unitNodes.values()) {
        node.bodySprite.filters = null;
        node.illusionGhostSprite.filters = null;
      }
      this.illusionBodyBlurFilter.destroy();
      this.illusionGhostBlurFilter.destroy();
      this.fxBridge?.destroy();
      this.environmentSprite?.destroy({ texture: true, textureSource: true });
      this.spring?.destroy();
      this.gridSprite?.destroy({ texture: true, textureSource: true });
      this.app.destroy(true, { children: true });
      this.floatingText?.destroy();
      this.floatingLabels.length = 0;
      this.unitNodes.clear();
      for (const texture of this.terrainPropTextures.values()) texture.destroy(true);
      this.app = null;
    }
  }
}
