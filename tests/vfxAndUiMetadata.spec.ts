/**
 * 《Touhou-H4》视觉特效 (PixelFX)、图标弹道与 HUD 元数据核心安全网测试
 * 仅校验动态引用完整性、防崩溃/防死循环守卫与语义分词核心行为，
 * 不再硬编码法术总数、特效复用率、图标哈希或文案标点格式，避免阻塞日常迭代。
 */

import { describe, expect, it } from 'vitest';
import { clearFrame, createFrame, createFx, painterFor } from 'pixelfx';
import { ALIGNMENT_META } from '@core/alignment';
import { TOUHOU_CATALOG } from '@data/battlePresets';
import { SPELL_CARD_COPY_CATALOG, SPELL_COPY_CATALOG } from '@data/spellCopy';
import {
  installPixelFxPainterSafetyGuards,
  PIXELFX_MODULES,
  SILENT_PIXELFX_ACTOR,
  TOUHOU_PALETTES,
} from '@renderer/pixelfxBridge';
import { resolveUnitRangedProjectile } from '@renderer/rangedProjectileFx';
import { getSpellIconPixels, SPELL_ICON_DRAWERS } from '@renderer/spellIcons';
import { SPELL_VFX_CATALOG } from '@renderer/spellVfxCatalog';
import { TOUHOU_WEATHER_FX_SET } from '@renderer/touhouCustomFx';
import { buildSpellCardTooltipPayload, buildSpellTooltipPayload } from '@ui/hudMetadata';
import {
  ALL_SPELL_POLARITIES,
  classifySpellPolarity,
  getUnitHeaderCreatureTags,
  tokenizeSemanticText,
} from '@ui/semanticFormat';

describe('PixelFX 视觉特效、图标与弹道完整性守卫', () => {
  it('所有已注册法术均应具备可用图标、合法 VFX 模块/调色板引用，且局域槽位不误用全屏天象', () => {
    const allSpellIds = Object.keys(TOUHOU_CATALOG.spells);
    expect(allSpellIds.length).toBeGreaterThan(0);

    const moduleKeys = new Set(Object.keys(PIXELFX_MODULES));
    const paletteKeys = new Set(Object.keys(TOUHOU_PALETTES));

    for (const id of allSpellIds) {
      expect(SPELL_ICON_DRAWERS[id], `缺少法术图标绘制函数: ${id}`).toBeDefined();
      const pixels = getSpellIconPixels(id);
      expect(pixels, `法术图标光栅化失败: ${id}`).not.toBeNull();
      expect(pixels!.length).toBe(24 * 24 * 4);

      const choreo = SPELL_VFX_CATALOG[id];
      expect(choreo, `缺少法术 VFX 编排: ${id}`).toBeDefined();
      expect(moduleKeys.has(choreo.impactFx), `${id} 引用了未知主特效模块 ${choreo.impactFx}`).toBe(true);
      expect(paletteKeys.has(choreo.impactPalette), `${id} 引用了未知主调色板 ${choreo.impactPalette}`).toBe(true);

      for (const slotKey of ['casterFx', 'impactFx', 'secondaryFx', 'perTargetFx'] as const) {
        const fxId = choreo[slotKey];
        if (!fxId) continue;
        expect(moduleKeys.has(fxId), `${id}.${slotKey} 引用了未知模块 ${fxId}`).toBe(true);
        expect(
          TOUHOU_WEATHER_FX_SET.has(fxId),
          `法术 ${id} 的局域槽位 ${slotKey} 误引用了全屏天象 ${fxId}`,
        ).toBe(false);
      }
      if (choreo.weatherFx) {
        expect(moduleKeys.has(choreo.weatherFx), `${id} 引用了未知天象模块 ${choreo.weatherFx}`).toBe(true);
      }
      for (const palKey of [
        choreo.casterPalette,
        choreo.secondaryPalette,
        choreo.perTargetPalette,
        choreo.weatherPalette,
      ]) {
        if (palKey) {
          expect(paletteKeys.has(palKey), `${id} 引用了未知调色板 ${palKey}`).toBe(true);
        }
      }
    }
  });

  it('所有英雄与远程兵种的弹道配置均应指向已注册的特效模块与调色板', () => {
    const rangedUnits = [
      ...Object.values(TOUHOU_CATALOG.heroes),
      ...Object.values(TOUHOU_CATALOG.creatures).filter((c) => c.abilities.ranged),
    ];
    expect(rangedUnits.length).toBeGreaterThan(0);

    const validModules = new Set(Object.keys(PIXELFX_MODULES));
    const validPalettes = new Set(Object.keys(TOUHOU_PALETTES));

    for (const u of rangedUnits) {
      const prof = resolveUnitRangedProjectile(u.id, u.voxelBlueprintId);
      expect(validModules.has(prof.impactFx), `${u.id} 的远程命中特效 ${prof.impactFx} 未注册`).toBe(true);
      expect(validPalettes.has(prof.impactPalette), `${u.id} 的远程调色板 ${prof.impactPalette} 未注册`).toBe(true);
    }
  });

  it('Painter 应安全拦截 NaN/Infinity 坐标，且群体与天象特效可正常绘制与退出零死循环', () => {
    installPixelFxPainterSafetyGuards();
    const guardFrame = createFrame(64, 64, 0, 0);
    const guardPainter = painterFor(guardFrame);
    expect(() => {
      guardPainter.line(NaN, 2.5, NaN, 2.5, 0xffffffff, 1);
      guardPainter.line(-Infinity, 0, Infinity, 10, 0xffffffff, 1);
      guardPainter.beam(NaN, 0, 10, 10, 4, 0xffffffff, 1);
      guardPainter.glow(NaN, NaN, 20, 0xffffffff, 0.5);
    }).not.toThrow();

    const fxFrame = createFrame(320, 180, 0, 0);
    const aoeSpellEntries = Object.entries(SPELL_VFX_CATALOG).filter(
      ([, spec]) =>
        Boolean(
          spec.perTargetFx ||
            spec.weatherFx ||
            spec.travel === 'screen_weather' ||
            spec.travel === 'meteor_rain' ||
            spec.travel === 'ring_burst',
        ),
    );
    expect(aoeSpellEntries.length).toBeGreaterThan(0);

    for (const [spellId, spec] of aoeSpellEntries) {
      const keys = [spec.casterFx, spec.impactFx, spec.secondaryFx, spec.perTargetFx, spec.weatherFx].filter(
        Boolean,
      ) as Array<keyof typeof PIXELFX_MODULES>;
      for (const k of keys) {
        const inst = createFx(PIXELFX_MODULES[k], {
          x: 160,
          y: 90,
          seed: 1103,
          palette: [...TOUHOU_PALETTES[spec.impactPalette]],
          light: 1.3,
          actor: SILENT_PIXELFX_ACTOR,
        } as Record<string, unknown>);
        expect(() => {
          for (let step = 0; step < 6; step++) {
            clearFrame(fxFrame);
            inst.update(0.22);
            if (!inst.done()) inst.draw(fxFrame);
          }
          inst.stop();
          inst.update(0.4);
        }, `群体法术 ${spellId} 的模块 ${k} 渲染异常`).not.toThrow();
        expect(inst.done(), `群体法术 ${spellId} 的模块 ${k} stop 后未正常退出`).toBe(true);
      }
    }
  });
});

describe('HUD 法术文案覆盖与语义着色分词器', () => {
  it('所有已注册法术与专属符卡应具备非空文案条目与合法极性归类', () => {
    const counts: Record<string, number> = {};
    for (const pol of ALL_SPELL_POLARITIES) counts[pol] = 0;

    for (const sp of Object.values(TOUHOU_CATALOG.spells)) {
      const copy = SPELL_COPY_CATALOG[sp.id];
      expect(copy, `法术 ${sp.id} 缺少文案条目`).toBeDefined();
      expect(copy.summary.trim().length, `法术 ${sp.id} 简介为空`).toBeGreaterThan(0);
      expect(copy.effect.trim().length, `法术 ${sp.id} 效果描述为空`).toBeGreaterThan(0);

      const pol = classifySpellPolarity(sp);
      counts[pol] += 1;
      const tip = buildSpellTooltipPayload(sp, { effectiveManaCost: Math.max(1, sp.manaCost - 2), currentMana: 20 });
      expect(tip.summary).toBe(copy.summary);
      expect(tip.lines).toEqual([copy.effect]);
    }

    for (const pol of ALL_SPELL_POLARITIES) {
      expect(counts[pol], `极性 ${pol} 应至少覆盖一个法术`).toBeGreaterThan(0);
    }

    for (const card of Object.values(TOUHOU_CATALOG.spellCards)) {
      const cardCopy = SPELL_CARD_COPY_CATALOG[card.id];
      expect(cardCopy, `专属符卡 ${card.id} 缺少文案条目`).toBeDefined();
      const tip = buildSpellCardTooltipPayload(card, { currentMana: 20, currentCharge: 100 });
      expect(tip.summary).toBe(cardCopy.summary);
      expect(tip.lines).toEqual([cardCopy.effect]);
    }
  });

  it('语义着色分词器与抬头生物类型微标应准确识别阵营、特殊生物与数值增减', () => {
    const tokens = tokenizeSemanticText('对死亡系、不死、暗系与混沌系目标伤害 +35%，对机械/元素/幻象生效，减防 -20%');
    expect(tokens.some((t) => t.kind === 'alignment' && t.text === '死亡系' && t.color === ALIGNMENT_META.death.textColor)).toBe(true);
    expect(tokens.some((t) => t.kind === 'alignment' && t.text === '混沌系' && t.color === ALIGNMENT_META.chaos.textColor)).toBe(true);
    expect(tokens.some((t) => t.kind === 'creatureType' && t.text === '不死' && t.icon === 'undead')).toBe(true);
    expect(tokens.some((t) => t.kind === 'creatureType' && t.text === '暗系' && t.icon === 'darkNature')).toBe(true);
    expect(tokens.some((t) => t.kind === 'creatureType' && t.text === '机械' && t.icon === 'mechanical')).toBe(true);
    expect(tokens.some((t) => t.kind === 'creatureType' && t.text === '元素' && t.icon === 'elemental')).toBe(true);
    expect(tokens.some((t) => t.kind === 'creatureType' && t.text === '幻象' && t.icon === 'illusion')).toBe(true);
    expect(tokens.some((t) => t.kind === 'deltaPos' && t.text === '+35%')).toBe(true);
    expect(tokens.some((t) => t.kind === 'deltaNeg' && t.text === '-20%')).toBe(true);

    // 不误伤「蓬莱不死鸟」「不死炽焰」
    const phoenixTokens = tokenizeSemanticText('召请蓬莱不死鸟，附着不死炽焰');
    expect(phoenixTokens.some((t) => t.kind === 'creatureType')).toBe(false);

    expect(getUnitHeaderCreatureTags({ abilities: {} })).toEqual([]);
    expect(getUnitHeaderCreatureTags({ abilities: { darkNature: true } }).map((t) => t.icon)).toEqual(['darkNature']);
    expect(getUnitHeaderCreatureTags({ abilities: { undead: true } }).map((t) => t.icon)).toEqual(['undead']);
    expect(getUnitHeaderCreatureTags({ abilities: { elemental: true } }).map((t) => t.icon)).toEqual(['elemental']);
    expect(getUnitHeaderCreatureTags({ abilities: {}, isIllusion: true }).map((t) => t.icon)).toEqual(['illusion']);
  });
});
