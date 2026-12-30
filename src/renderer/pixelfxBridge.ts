import { FxSurface } from './stage/fxSurface';
import { PIXELFX_MODULES, TOUHOU_PALETTES, type PixelFxEffectId, type TouhouPaletteKey } from './vfx/pixelLibrary';
import { PixelRaster, type FxCue, type FxImage, type FxJob } from './vfx/pixelRaster';

export * from './vfx/pixelLibrary';
export { blendSanitizedScratchIntoFrame } from './vfx/pixelRaster';

/** 向后兼容的基础近战/符卡预设键 */
export type VfxKey =
  | 'melee_slash'
  | 'hit_spark'
  | 'crit_hit'
  | 'graze_shield'
  | 'ranged_missile'
  | 'holy_heal'
  | 'holy_ward'
  | 'reimu_orb'
  | 'marisa_bolt'
  | 'star_burst'
  | 'order_slow'
  | 'death_curse'
  | 'nature_haste'
  | 'mana_burst'
  | 'soul_rise'
  | 'spellcard_reimu'
  | 'spellcard_marisa';

interface VfxPreset {
  effect: PixelFxEffectId;
  palette: readonly string[];
  light?: number;
  speedScale?: number;
  maxDuration?: number;
}

const VFX_PRESETS: Record<VfxKey, VfxPreset> = {
  melee_slash: { effect: 'sword_slash', palette: TOUHOU_PALETTES.reimu_crimson, light: 1.25, speedScale: 1.35 },
  hit_spark: { effect: 'hit_spark', palette: TOUHOU_PALETTES.marisa_starlight, light: 1.3, speedScale: 1.3 },
  crit_hit: { effect: 'crit_hit', palette: TOUHOU_PALETTES.marisa_starlight, light: 1.45, speedScale: 1.2 },
  graze_shield: { effect: 'shield_block', palette: TOUHOU_PALETTES.graze_cyan, light: 1.35, speedScale: 1.45 },
  ranged_missile: { effect: 'magic_missile', palette: TOUHOU_PALETTES.order_lunar, light: 1.25, speedScale: 1.8 },
  holy_heal: { effect: 'heal_aoe', palette: TOUHOU_PALETTES.nature_emerald, light: 1.2, speedScale: 1.4, maxDuration: 1.6 },
  holy_ward: { effect: 'divine_shield', palette: TOUHOU_PALETTES.reimu_crimson, light: 1.25, speedScale: 1.3, maxDuration: 1.5 },
  reimu_orb: { effect: 'smite', palette: TOUHOU_PALETTES.reimu_crimson, light: 1.4, speedScale: 1.5, maxDuration: 1.5 },
  marisa_bolt: { effect: 'plasma_explosion', palette: TOUHOU_PALETTES.marisa_starlight, light: 1.45, speedScale: 1.35 },
  star_burst: { effect: 'star_fall', palette: TOUHOU_PALETTES.marisa_starlight, light: 1.4, speedScale: 1.4, maxDuration: 1.8 },
  order_slow: { effect: 'magic_circle_cast', palette: TOUHOU_PALETTES.order_lunar, light: 1.2, speedScale: 1.8, maxDuration: 1.5 },
  death_curse: { effect: 'curse', palette: TOUHOU_PALETTES.death_nether, light: 1.25, speedScale: 1.6, maxDuration: 1.6 },
  nature_haste: { effect: 'healing_bloom', palette: TOUHOU_PALETTES.nature_emerald, light: 1.25, speedScale: 1.7, maxDuration: 1.5 },
  mana_burst: { effect: 'mana_burst', palette: TOUHOU_PALETTES.order_lunar, light: 1.35, speedScale: 1.35 },
  soul_rise: { effect: 'soul_rise', palette: TOUHOU_PALETTES.death_nether, light: 1.2, speedScale: 1.35, maxDuration: 1.6 },
  spellcard_reimu: { effect: 'holy_pillar', palette: TOUHOU_PALETTES.reimu_crimson, light: 1.55, speedScale: 1.25, maxDuration: 2.2 },
  spellcard_marisa: { effect: 'arcane_beam', palette: TOUHOU_PALETTES.marisa_starlight, light: 1.65, speedScale: 1.15, maxDuration: 1.7 },
};

export class PixelFxStageBridge {
  private readonly surface: FxSurface;
  public readonly sprite: FxSurface['sprite'];
  private readonly cues: FxCue[] = [];
  private seedCounter = 1001;
  private time = 0;
  private generation = 0;
  private local?: PixelRaster;
  private worker?: Worker;
  private ready = false;
  private threaded = false;
  private cuesChanged = false;
  private spells = 0;
  private pending = false;
  private pixels?: ArrayBuffer;

  constructor(private readonly width: number, private readonly height: number, canvasOnly = false) {
    this.surface = new FxSurface(height, canvasOnly);
    this.sprite = this.surface.sprite;
    this.pixels = new ArrayBuffer(width * height * 4);
    if (typeof Worker === 'undefined' || globalThis.location?.protocol === 'file:') return;
    try {
      const worker = this.worker = new Worker(new URL('./vfx/pixelWorker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = ({ data }: MessageEvent<FxImage | 'ready'>) => {
        if (worker !== this.worker) return;
        if (data === 'ready') {
          this.ready = true;
          return;
        }
        this.pixels = data.pixels;
        // 新战局、快照替换和结束播放后，只收回缓冲区，旧画面不能盖在新场景上。
        if (data.generation === this.generation) this.surface.show(data);
        if (this.pending) this.render();
      };
      worker.onerror = e => {
        e.preventDefault();
        if (worker === this.worker) this.fallback();
      };
      worker.onmessageerror = () => {
        if (worker === this.worker) this.fallback();
      };
    } catch {
      this.fallback();
    }
  }

  private fallback() {
    this.worker?.terminate();
    this.worker = undefined;
    this.ready = this.threaded = false;
    this.pixels ??= new ArrayBuffer(this.width * this.height * 4);
    if (this.cues.length) this.render();
  }

  /** 按内置基础预设键播放特效（近战/符卡兼容） */
  public spawn(
    key: VfxKey,
    x: number,
    y: number,
    extra: {
      palette?: readonly string[];
      flip?: boolean;
      angle?: number;
      light?: number;
      maxDuration?: number;
    } = {},
  ): void {
    const preset = VFX_PRESETS[key];
    if (!preset) return;
    this.enqueue(preset.effect, x, y, {
      palette: extra.palette ?? preset.palette,
      flip: extra.flip,
      angle: extra.angle,
      light: extra.light ?? preset.light ?? 1.25,
      speedScale: preset.speedScale ?? 1.2,
      maxDuration: extra.maxDuration ?? preset.maxDuration ?? 2.2,
    });
  }

  /** 按特效键与调色板编排法术。 */
  public spawnEffect(
    effectId: PixelFxEffectId,
    x: number,
    y: number,
    opts: {
      paletteKey?: TouhouPaletteKey;
      palette?: readonly string[];
      flip?: boolean;
      angle?: number;
      light?: number;
      speedScale?: number;
      maxDuration?: number;
    } = {},
  ): void {
    if (!PIXELFX_MODULES[effectId]) return;
    const pal = opts.palette ?? (opts.paletteKey ? TOUHOU_PALETTES[opts.paletteKey] : TOUHOU_PALETTES.marisa_starlight);
    this.enqueue(effectId, x, y, {
      palette: pal,
      flip: opts.flip,
      angle: opts.angle,
      light: opts.light ?? 1.35,
      speedScale: opts.speedScale ?? 1.45,
      maxDuration: opts.maxDuration ?? 1.65,
    });
  }

  private enqueue(
    effect: PixelFxEffectId,
    x: number,
    y: number,
    cfg: {
      palette: readonly string[];
      flip?: boolean;
      angle?: number;
      light: number;
      speedScale: number;
      maxDuration: number;
    },
  ): void {
    if (this.cues.length >= 24) this.cues.shift();
    this.seedCounter += 17;
    const meta = PIXELFX_MODULES[effect].meta;
    const duration = meta?.loop ? Infinity : (meta?.duration ?? 1) / cfg.speedScale;
    const fadeEnd = cfg.maxDuration + Math.min(0.65, 0.3 / cfg.speedScale);
    this.cuesChanged = true;
    this.cues.push({
      ...cfg, effect, seed: this.seedCounter, x: Math.round(x), y: Math.round(y),
      start: this.time, expires: this.time + Math.min(duration, fadeEnd),
    });
  }

  /** 从蓄力到命中都可移交绘制线程，中途没有粒子也不丢失施法上下文。 */
  public async duringSpell(play: () => Promise<void>) {
    this.spells++;
    try {
      await play();
    } finally {
      this.spells--;
    }
  }

  public update(dtSeconds: number): void {
    if (!this.cues.length) return;
    this.time += Math.min(0.05, Math.max(0.001, dtSeconds));
    for (let i = this.cues.length - 1; i >= 0; i--) {
      if (this.time < this.cues[i].expires) continue;
      this.cues.splice(i, 1);
      this.cuesChanged = true;
    }
    if (!this.cues.length) {
      this.clear();
      return;
    }
    if (this.ready && !this.threaded && (this.spells || this.cues.length >= 3)) {
      this.threaded = this.cuesChanged = true;
      this.local?.clear();
    }
    this.render();
  }

  private render() {
    // 一个在途缓冲区，忙时只保留最新进度。没有排队的旧帧，也不会因少画一帧漏掉新目标。
    const pixels = this.pixels;
    this.pending = !pixels;
    if (!pixels) return;
    const request: FxJob = {
      generation: this.generation, time: this.time,
      width: this.width, height: this.height, pixels,
    };
    if (this.worker && this.threaded) {
      try {
        if (this.cuesChanged) request.cues = this.cues;
        this.worker.postMessage(request, [pixels]);
        this.cuesChanged = false;
        this.pixels = undefined;
      } catch {
        this.fallback();
      }
      return;
    }
    this.local ??= new PixelRaster(this.width, this.height);
    this.surface.show(this.local.draw({ ...request, cues: this.cues }));
  }

  public clear(): void {
    this.generation++;
    this.pending = false;
    this.cues.length = 0;
    this.sprite.visible = false;
    if (this.threaded) this.worker?.postMessage(null);
    this.threaded = this.cuesChanged = false;
    this.local?.clear();
  }

  public destroy(): void {
    this.worker?.terminate();
    this.worker = undefined;
    this.clear();
    this.surface.destroy();
  }
}
