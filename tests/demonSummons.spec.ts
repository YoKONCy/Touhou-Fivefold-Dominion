import { applyHeroBaseClassTemplate, setHeroPrimarySkillRank, setHeroSecondarySkillRank } from './helpers/heroSkills';
import { describe, expect, it } from 'vitest';
import {
  createBattleState,
  dispatchCombatCommand,
  previewSpellSummonForecast,
} from '@core/combatEngine';
import { offsetToAxial } from '@core/hex';
import { TOUHOU_CATALOG } from '@data/battlePresets';
import { buildShrineNightBattleMap } from '@data/definitions';
import { castSpellAsUnit, flattenAllMapTiles } from './helpers/testUtils';

const summons = [
  ['nature_summon_imp', 'koakuma_imp', 5],
  ['nature_summon_cerberus', 'hell_raven', 8],
  ['nature_summon_ice_demon', 'abyss_ice_demon', 12],
  ['nature_summon_venom_spawn', 'miasma_venom_youkai', 18],
  ['nature_summon_devil', 'abyss_gap_devil', 24],
] as const;

function createDemonSummonBattle() {
  const catalog = {
    ...TOUHOU_CATALOG,
    heroes: {
      ...TOUHOU_CATALOG.heroes,
      hero_kasen: {
        ...TOUHOU_CATALOG.heroes.hero_kasen,
        initialSkills: { nature_magic: 5, death_magic: 5 } as const,
        initialSubSkills: { herbalism: 4, meditation: 4, occultism: 4, demonology: 5 } as const,
      },
    },
  };
  const map = buildShrineNightBattleMap();
  flattenAllMapTiles(map.tiles);
  const { state } = createBattleState({
    mapWidth: map.width, mapHeight: map.height, tiles: map.tiles,
    leftSlots: [{ kind: 'hero', defId: 'hero_kasen', col: 6, row: 8 }],
    rightSlots: [{ kind: 'creature', defId: 'corpse_husk', count: 15, col: 20, row: 8 }],
    controllers: { left: 'human', right: 'human' }, seed: 6392,
  }, catalog);
  const hero = Object.values(state.units).find((unit) => unit.kind === 'hero')!;
  return { state, hero };
}

describe('双修恶魔召唤', () => {
  it('按两项技能的较低阶位习得，重配、级联降阶与重置模板同步收回相应法术', () => {
    const { state, hero } = createDemonSummonBattle();
    const known = () => hero.knownSpellIds.filter((id) => TOUHOU_CATALOG.spells[id]?.isDemonSummon);
    const ids = summons.map(([id]) => id);
    expect(known()).toEqual(ids);
    const primary = (skill: 'death_magic' | 'nature_magic', rank: 0 | 1 | 2 | 3 | 4 | 5) =>
      expect(setHeroPrimarySkillRank(state, hero.id, skill, rank, TOUHOU_CATALOG).ok).toBe(true);
    const secondary = (skill: 'demonology' | 'occultism' | 'meditation', rank: 0 | 1 | 2 | 3 | 4 | 5) =>
      expect(setHeroSecondarySkillRank(state, hero.id, skill, rank, TOUHOU_CATALOG).ok).toBe(true);

    primary('death_magic', 0);
    primary('nature_magic', 5);
    expect(known()).toEqual([]);
    primary('death_magic', 1);
    for (const rank of [1, 2, 3, 4, 5] as const) {
      secondary('demonology', rank);
      expect(known()).toEqual(ids.slice(0, rank));
      secondary('occultism', rank);
      primary('death_magic', rank);
    }
    secondary('meditation', 1);
    expect(hero.skills.nature_magic).toBe(2);
    expect(known()).toEqual(ids.slice(0, 2));
    primary('nature_magic', 0);
    expect(known()).toEqual([]);

    primary('nature_magic', 1);
    expect(known()).toEqual(ids.slice(0, 1));
    expect(applyHeroBaseClassTemplate(state, hero.id, 'base_knight', TOUHOU_CATALOG).ok).toBe(true);
    expect(known()).toEqual([]);
    expect(hero.knownSpellIds).toContain('nature_summon_wolf');
    // 旧配置即使残留已知法术编号，指令也须检查当前两项技能。
    hero.knownSpellIds.push(ids[0]);
    const denied = castSpellAsUnit(state, hero, { spellId: ids[0], targetHex: offsetToAxial(8, 8) });
    expect(denied.ok).toBe(false);
    expect(denied.error).toContain('恶魔学');
    expect(state.hasCombatStarted).toBe(false);
  });

  it.each(summons)('%s 按基础耗蓝召唤正式兵种，再次施放叠加到同一队', (spellId, defId, cost) => {
    const { state, hero } = createDemonSummonBattle();
    const spell = TOUHOU_CATALOG.spells[spellId];
    const template = TOUHOU_CATALOG.creatures[defId];
    const targetHex = offsetToAxial(8, 8);
    const command = { type: 'CAST_SPELL', unitId: hero.id, spellId, targetHex } as const;
    state.activeUnitId = hero.id;
    hero.mana = cost - 1;
    expect(dispatchCombatCommand(state, command, TOUHOU_CATALOG).ok).toBe(false);
    expect(hero.mana).toBe(cost - 1);
    expect(Object.values(state.units).some((unit) => unit.isSummoned)).toBe(false);

    const first = previewSpellSummonForecast(state, hero, spell, TOUHOU_CATALOG)!;
    hero.mana = cost;
    expect(dispatchCombatCommand(state, command, TOUHOU_CATALOG).ok).toBe(true);
    expect(hero.mana).toBe(0);
    const summoned = Object.values(state.units).find((unit) => unit.isSummoned)!;
    expect(summoned).toMatchObject({
      defId, side: hero.side, summonKind: 'summoned', count: first.count, currentHp: first.currentHp, pos: targetHex,
      footprint: template.footprint, abilities: template.abilities,
      knownSpellIds: template.knownSpellIds ?? [],
    });
    expect(castSpellAsUnit(state, hero, { spellId, targetHex }).ok).toBe(true);
    expect(Object.values(state.units).filter((unit) => unit.isSummoned)).toHaveLength(1);
    expect((summoned.count - 1) * first.unitMaxHp + summoned.currentHp).toBe(first.hpPool * 2);
  });

  it('召出的深渊隙间恶魔可用自身的 8 MP 召唤冰魔，与英雄的冰魔合队', () => {
    const { state, hero } = createDemonSummonBattle();
    const targetHex = offsetToAxial(8, 8);
    expect(castSpellAsUnit(state, hero, { spellId: 'nature_summon_ice_demon', targetHex }).ok).toBe(true);
    const ice = Object.values(state.units).find((unit) => unit.defId === 'abyss_ice_demon')!;
    const initialCount = ice.count;
    expect(castSpellAsUnit(state, hero, {
      spellId: 'nature_summon_devil', targetHex: offsetToAxial(10, 8),
    }).ok).toBe(true);
    const devil = Object.values(state.units).find((unit) => unit.defId === 'abyss_gap_devil')!;
    expect(devil.mana).toBe(8);
    state.activeUnitId = devil.id;
    expect(dispatchCombatCommand(state, {
      type: 'CAST_SPELL', unitId: devil.id, spellId: 'death_summon_ice_demon', targetHex,
    }, TOUHOU_CATALOG).ok).toBe(true);
    expect(devil.mana).toBe(0);
    expect(Object.values(state.units).filter((unit) => unit.defId === ice.defId)).toHaveLength(1);
    expect(ice.count).toBeGreaterThan(initialCount);
  });

  it.each([
    { count: 2, frontHp: 215, damage: 66, healedHp: 66, finalCount: 3, finalHp: 66 },
    { count: 5, frontHp: 21, damage: 248, healedHp: 194, finalCount: 5, finalHp: 215 },
  ])('魔王吸魂按 $count 只、首兵 $frontHp 生命结算伤害和补员', (scenario) => {
    const map = buildShrineNightBattleMap();
    const { state } = createBattleState({
      mapWidth: map.width, mapHeight: map.height, tiles: map.tiles,
      leftSlots: [{ kind: 'creature', defId: 'abyss_gap_devil', count: 5, col: 4, row: 8 }],
      rightSlots: [
        { kind: 'creature', defId: 'kedama', count: 100, col: 18, row: 8 },
        { kind: 'creature', defId: 'ofuda_archer', count: 100, col: 18, row: 10 },
      ],
      controllers: { left: 'human', right: 'human' }, seed: 159,
    }, TOUHOU_CATALOG);
    const devil = Object.values(state.units).find((u) => u.side === 'left')!;
    const enemies = Object.values(state.units).filter((u) => u.side === 'right');
    for (const enemy of enemies) {
      enemy.baseStats.magicResistance = 0;
      enemy.baseStats.grazeChance = 0;
    }
    devil.count = scenario.count;
    devil.currentHp = scenario.frontHp;
    state.activeUnitId = devil.id;
    const result = dispatchCombatCommand(state, {
      type: 'CAST_SPELL', unitId: devil.id, spellId: 'death_life_drain',
    }, TOUHOU_CATALOG);
    expect(result.ok, result.error).toBe(true);
    const cast = result.events.find((e) => e.type === 'SPELL_CAST');
    for (const enemy of enemies) expect(cast?.damageMap?.[enemy.id]?.damage).toBe(scenario.damage);
    expect(cast?.healMap?.[devil.id]).toBe(scenario.healedHp);
    expect(cast?.reviveMap?.[devil.id]?.revivedCount ?? 0).toBe(scenario.finalCount - scenario.count);
    expect(devil).toMatchObject({ mana: 0, count: scenario.finalCount, currentHp: scenario.finalHp });
  });
});
