import { describe, expect, it } from 'vitest';
import { resolveHeroEquipment } from '@core/equipment';
import { computeUnitStats, getUnitEffectiveMagicResistance, resolveActiveArtifactSets } from '@core/modifiers';
import type { ArtifactDef } from '@core/types';
import { createReimuVsMarisaBattle, TOUHOU_CATALOG } from '@data/battlePresets';

describe('英雄装备占位与属性结算', () => {
  it('十四格可同时佩戴八个独立部位、两枚戒指和四个杂物', () => {
    const artifacts: Record<string, ArtifactDef> = {};
    const singleSlots = ['head', 'neck', 'shoulders', 'armor', 'feet', 'weapon', 'offhand', 'ranged', 'ring', 'accessory'] as const;
    for (const slot of singleSlots) {
      artifacts[slot] = { id: slot, name: slot, slot, description: '', modifiers: [] };
    }
    const { bySlot, equipped } = resolveHeroEquipment([
      ...singleSlots, 'ring', 'ring', 'accessory', 'accessory', 'accessory', 'accessory', 'unknown',
    ], artifacts);
    expect(Object.keys(bySlot)).toHaveLength(14);
    expect(equipped).toHaveLength(14);
    expect(equipped.filter((a) => a.slot === 'ring')).toHaveLength(2);
    expect(equipped.filter((a) => a.slot === 'accessory')).toHaveLength(4);
  });

  it('双手装备需要两手同时空闲，左右手与弓可以并用', () => {
    const { artifacts } = TOUHOU_CATALOG;
    const shield: ArtifactDef = { ...artifacts.hakurei_gohei, id: 'shield', slot: 'offhand' };
    const catalog = { ...artifacts, shield };
    const bow = artifacts.eirin_celestial_bow;
    const chains = artifacts.oni_shackle_chains;
    const weapon = artifacts.hakurei_gohei;
    const full = resolveHeroEquipment([chains.id, weapon.id, shield.id, bow.id], catalog);
    expect(full.bySlot).toEqual({ weapon: chains, offhand: chains, ranged: bow });
    expect(full.equipped).toEqual([chains, bow]);
    for (const first of [weapon, shield]) {
      const other = first === weapon ? shield : weapon;
      expect(resolveHeroEquipment([first.id, chains.id, other.id, bow.id], catalog).bySlot)
        .toEqual({ weapon, offhand: shield, ranged: bow });
    }
  });

  it('只有成功占位的物品提供属性，双手武器和重复套装部件均不会额外触发共鸣', () => {
    const { state } = createReimuVsMarisaBattle({ mode: 'hotseat', seed: 100 });
    const hero = Object.values(state.units).find((u) => u.defId === 'hero_marisa')!;
    const chains = TOUHOU_CATALOG.artifacts.oni_shackle_chains;
    const ring: ArtifactDef = {
      id: 'ring', name: '测试指环', slot: 'ring', setId: 'hakurei_regalia', description: '',
      modifiers: [{ stat: 'magicResistance', mode: 'flat', value: 0.03, sourceName: '测试指环' }],
    };
    const catalog = { ...TOUHOU_CATALOG, artifacts: { ...TOUHOU_CATALOG.artifacts, ring } };
    hero.equippedArtifactIds = [];
    const base = computeUnitStats(hero, state, catalog);
    hero.equippedArtifactIds = [chains.id, 'hakurei_gohei', ring.id, ring.id, ring.id];
    const stats = computeUnitStats(hero, state, catalog);
    expect(stats.attack).toBe(base.attack + 4);
    expect(stats.magicResistance).toBeCloseTo(base.magicResistance + 0.06);
    expect(getUnitEffectiveMagicResistance(hero, state, catalog)).toBeCloseTo(stats.magicResistance);
    expect(resolveActiveArtifactSets(hero.equippedArtifactIds, catalog.artifacts, catalog.artifactSets)).toEqual([]);
    hero.equippedArtifactIds.push('hoshiguma_dish');
    expect(resolveActiveArtifactSets(hero.equippedArtifactIds, catalog.artifacts, catalog.artifactSets))
      .toEqual([catalog.artifactSets.yuugi_oni_regalia]);
  });

  it('所有英雄的原有初始神器与套装都可生效', () => {
    const { heroes, artifacts, artifactSets } = TOUHOU_CATALOG;
    const startingSets = {
      hero_reimu: 'hakurei_regalia', hero_marisa: 'kirisame_arsenal', hero_eirin: 'eirin_lunar_regalia',
      hero_remilia: 'scarlet_manor_regalia', hero_yuugi: 'yuugi_oni_regalia', hero_kasen: 'kasen_hermit_regalia',
    };
    for (const [id, set] of Object.entries(startingSets)) {
      const hero = heroes[id];
      const ids = hero.initialArtifacts ?? [];
      expect(resolveHeroEquipment(ids, artifacts).equipped.map((a) => a.id)).toEqual(ids);
      expect(resolveActiveArtifactSets(ids, artifacts, artifactSets)).toEqual([artifactSets[set]]);
    }
  });
});
