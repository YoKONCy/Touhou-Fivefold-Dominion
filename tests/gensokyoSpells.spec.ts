import { describe, expect, it } from 'vitest';
import { createBattleState, dispatchCombatCommand, getAvailableCorpseHp, getUnitOccupiedHexes } from '@core/combatEngine';
import { applyDamageToUnit } from '@core/combat/damage';
import { getQuicksandLimit } from '@core/spells/quicksand';
import { createSpellCastPowerContext } from '@core/spells/summonForecast';
import { grantGrazeReward } from '@core/combat/strikeEffects';
import { advanceTurn } from '@core/combat/turnFlow';
import { computeReachableHexes, hexEquals, hexKey, offsetToAxial } from '@core/hex';
import { computeUnitStats } from '@core/modifiers';
import type { BattleState, CombatEvent } from '@core/types';
import { TOUHOU_CATALOG as catalog } from '@data/battlePresets';
import { buildShrineNightBattleMap } from '@data/definitions';
import { castSpellAsUnit, flattenAllMapTiles } from './helpers/testUtils';

function battle() {
  const map = buildShrineNightBattleMap();
  flattenAllMapTiles(map.tiles, 1);
  const { state } = createBattleState({
    mapWidth: map.width, mapHeight: map.height, tiles: map.tiles,
    leftSlots: [
      { kind: 'hero', defId: 'hero_eirin', col: 5, row: 8 },
      { kind: 'hero', defId: 'hero_remilia', col: 4, row: 6 },
      { kind: 'creature', defId: 'shrine_komainu', count: 17, col: 8, row: 8 },
      { kind: 'creature', defId: 'prayer_maiden', count: 4, col: 7, row: 5 },
    ],
    rightSlots: [
      { kind: 'creature', defId: 'ofuda_archer', count: 100, col: 20, row: 8 },
      { kind: 'creature', defId: 'kedama', count: 20, col: 16, row: 7 },
    ],
    controllers: { left: 'human', right: 'human' }, seed: 814,
  }, catalog);
  const get = (id: string) => Object.values(state.units).find((u) => u.defId === id)!;
  return { state, eirin: get('hero_eirin'), remilia: get('hero_remilia'), dog: get('shrine_komainu'),
    maiden: get('prayer_maiden'), archers: get('ofuda_archer'), fur: get('kedama') };
}

function nextRound(state: BattleState) {
  state.turnQueue = [];
  state.waitQueue = [];
  const events: CombatEvent[] = [];
  advanceTurn(state, catalog, events);
  return events;
}

describe('英雄伤害法术平衡', () => {
  it.each([[1, 1], [0.55, 1.25], [0.1, 1.5], [0.05, 1.5]])('吸魂以施法时的 %s 血线结算全场', (ratio, multiplier) => {
    const { state, remilia, archers, fur } = battle();
    const spell = catalog.spells.death_life_drain;
    expect(spell).toMatchObject({ level: 4, manaCost: 8 });
    const { casterStats, calcPower } = createSpellCastPowerContext(state, remilia, spell, catalog);
    const expected = Math.round(calcPower(20, 0.45) * multiplier);
    remilia.currentHp = casterStats.maxHp * ratio;
    for (const enemy of [archers, fur]) {
      enemy.baseStats.magicResistance = 0;
      enemy.baseStats.grazeChance = 0;
    }
    const result = castSpellAsUnit(state, remilia, { spellId: spell.id });
    expect(result.ok, result.error).toBe(true);
    const hit = result.events.find((e) => e.type === 'SPELL_CAST');
    expect(hit?.damageMap?.[archers.id].damage).toBe(expected);
    expect(hit?.damageMap?.[fur.id].damage).toBe(expected);
  });

  it('吸魂扣除护盾与过量伤害', () => {
    const { state, remilia, archers, fur } = battle();
    remilia.currentHp = 10;
    archers.statusEffects.tempShieldHp = 1000;
    fur.count = 1;
    fur.currentHp = 6;
    const result = castSpellAsUnit(state, remilia, { spellId: 'death_life_drain' });
    expect(result.ok, result.error).toBe(true);
    expect(fur.status).toBe('dead');
    expect(remilia.currentHp).toBe(13);
  });

  it('中毒与瘴疫按每轮当前魔抗分别结算，满魔抗免伤', () => {
    const { state, remilia, archers } = battle();
    archers.pos = { q: remilia.pos.q + 1, r: remilia.pos.r };
    archers.baseStats.magicResistance = 0.5;
    for (const spellId of ['death_poison', 'death_plague']) {
      const result = castSpellAsUnit(state, remilia, { spellId, targetUnitId: archers.id });
      expect(result.ok, result.error).toBe(true);
    }
    const { poisonPower, plaguePower } = archers.statusEffects;
    const tick = () => nextRound(state).find((event) => event.type === 'STATUS_DOT_TICK' && event.unitId === archers.id);
    expect(tick()).toMatchObject({ damage: Math.round(poisonPower! * 0.5) + Math.round(plaguePower! * 0.5) });
    archers.baseStats.magicResistance = 1;
    expect(tick()).toBeUndefined();
    archers.baseStats.magicResistance = 0;
    expect(tick()).toMatchObject({ damage: poisonPower! + plaguePower! });
  });

  it.each([
    ['普通死亡兵种', 'death', false, false, undefined, 0.35],
    ['自然召唤物', 'nature', true, false, 'summoned', 3.4],
    ['死亡召唤物', 'death', true, false, 'summoned', 3.8],
    ['原地招魂', 'life', false, false, 'raised', 3.8],
    ['死亡系幻象', 'death', true, true, 'illusion', 3.2],
  ] as const)('放逐正确识别%s', (_, alignment, isSummoned, isIllusion, summonKind, multiplier) => {
    const { state, eirin, archers } = battle();
    Object.assign(archers, { alignment, isSummoned, isIllusion, summonKind, pos: { q: eirin.pos.q + 1, r: eirin.pos.r } });
    archers.baseStats.magicResistance = archers.baseStats.grazeChance = 0;
    const spell = catalog.spells.order_banish;
    const raw = createSpellCastPowerContext(state, eirin, spell, catalog).calcPower(75, 0.9);
    const result = castSpellAsUnit(state, eirin, { spellId: spell.id, targetUnitId: archers.id }, { ensureKnown: true });
    expect(result.ok, result.error).toBe(true);
    expect(result.events.find((e) => e.type === 'SPELL_CAST')?.damageMap?.[archers.id].damage).toBe(Math.round(raw * multiplier));
  });

  it.each([
    ['hero_marisa', 124, 31],
    ['broom_caster', 50, 13],
  ] as const)('魔导星矢由 %s 施放，击破主目标后仍溅射最近的一队敌军', (defId, mainDamage, splashDamage) => {
    const map = buildShrineNightBattleMap();
    flattenAllMapTiles(map.tiles, 1);
    const { state } = createBattleState({
      mapWidth: map.width, mapHeight: map.height, tiles: map.tiles,
      leftSlots: [defId === 'hero_marisa'
        ? { kind: 'hero', defId, col: 5, row: 8 }
        : { kind: 'creature', defId, count: 10, col: 5, row: 8 }],
      rightSlots: [8, 9, 10].map((col) => ({ kind: 'creature', defId: 'ofuda_archer', count: 100, col, row: 8 })),
      controllers: { left: 'human', right: 'human' }, seed: 814,
    }, catalog);
    const [caster, primary, near, far] = Object.values(state.units);
    for (const enemy of [primary, near, far]) {
      enemy.baseStats.grazeChance = enemy.baseStats.magicResistance = 0;
    }
    primary.count = primary.currentHp = 1;
    const result = castSpellAsUnit(state, caster, { spellId: 'chaos_magic_arrow', targetUnitId: primary.id }, { mana: 2 });
    expect(result.ok, result.error).toBe(true);
    const hit = result.events.find((e) => e.type === 'SPELL_CAST')!;
    expect(primary.status).toBe('dead');
    expect(hit.affectedUnitIds).toEqual([primary.id, near.id]);
    expect(hit.bounceTargetId).toBe(near.id);
    expect(hit.damageMap?.[primary.id].damage).toBe(mainDamage);
    expect(hit.damageMap?.[near.id].damage).toBe(splashDamage);
  });

  it('魔导星矢从大型主目标的后缘溅射，按副目标魔抗结算，忽略友军和魔免目标', () => {
    const { state, eirin, archers, fur, maiden } = battle();
    archers.pos = { q: eirin.pos.q + 1, r: eirin.pos.r };
    archers.footprint = '2x1';
    archers.baseStats.magicResistance = 0.75;
    maiden.pos = { q: archers.pos.q + 2, r: archers.pos.r };
    fur.pos = { q: archers.pos.q + 3, r: archers.pos.r };
    fur.baseStats.magicResistance = 0.5;
    fur.baseStats.grazeChance = 0;
    const spell = catalog.spells.chaos_magic_arrow;
    const raw = createSpellCastPowerContext(state, eirin, spell, catalog).calcPower(20, 0.5);
    const hit = () => {
      const result = castSpellAsUnit(state, eirin, { spellId: spell.id, targetUnitId: archers.id }, { ensureKnown: true });
      expect(result.ok, result.error).toBe(true);
      return result.events.find((e) => e.type === 'SPELL_CAST')!;
    };
    const first = hit();
    expect(first.affectedUnitIds).toEqual([archers.id, fur.id]);
    expect(first.damageMap?.[fur.id].damage).toBe(Math.round(raw * 0.25 * 0.5));
    fur.abilities.magicImmune = true;
    expect(hit().affectedUnitIds).toEqual([archers.id]);
  });

  it('魔导星矢借折镜从相反方向命中，溅射区随实际来弹方向旋转', () => {
    const { state, eirin, archers, fur } = battle();
    archers.pos = { q: eirin.pos.q + 5, r: eirin.pos.r };
    fur.pos = { q: archers.pos.q - 1, r: archers.pos.r };
    state.battleSpellFlags.riftMirrors = { left: { pos: { q: archers.pos.q + 3, r: archers.pos.r }, expiresRound: state.round + 2 } };
    const result = castSpellAsUnit(state, eirin, { spellId: 'chaos_magic_arrow', targetUnitId: archers.id }, { ensureKnown: true });
    expect(result.ok, result.error).toBe(true);
    const hit = result.events.find((e) => e.type === 'SPELL_CAST');
    expect(hit?.originHex).toEqual({ q: archers.pos.q + 3, r: archers.pos.r });
    expect(hit?.bounceTargetId).toBe(fur.id);
  });

  it('星火沿来弹方向向后排弹射一次，按新目标火抗结算，空爆不弹射', () => {
    const { state, eirin, archers, fur } = battle();
    const center = { q: eirin.pos.q + 2, r: eirin.pos.r };
    archers.pos = center;
    fur.pos = { q: center.q + 2, r: center.r };
    for (const enemy of [archers, fur]) enemy.baseStats.magicResistance = enemy.baseStats.grazeChance = 0;
    fur.abilities.fireResistant = true;
    const spell = catalog.spells.chaos_meteor_burst;
    const raw = createSpellCastPowerContext(state, eirin, spell, catalog).calcPower(26, 0.5);
    const cast = () => {
      const result = castSpellAsUnit(state, eirin, { spellId: spell.id, targetHex: center }, { ensureKnown: true });
      expect(result.ok, result.error).toBe(true);
      return result.events.find((e) => e.type === 'SPELL_CAST')!;
    };
    const event = cast();
    expect(event.affectedUnitIds).toEqual([archers.id, fur.id]);
    expect(event.bounceTargetId).toBe(fur.id);
    expect(event.damageMap?.[archers.id].damage).toBe(Math.round(raw));
    expect(event.damageMap?.[fur.id].damage).toBe(Math.round(raw * 0.5 * 0.5));
    fur.pos = { q: center.q - 2, r: center.r + 1 };
    expect(cast().bounceTargetId).toBeUndefined();
    archers.pos = { q: center.q + 3, r: center.r };
    expect(cast().affectedUnitIds).toEqual([]);
  });

  it('星火只选择后排一支部队，横跨爆区和后排的大型目标只吃主伤害', () => {
    const { state, eirin, archers, fur, dog } = battle();
    const center = { q: eirin.pos.q + 2, r: eirin.pos.r };
    archers.pos = center;
    dog.side = 'right';
    dog.pos = { q: center.q + 3, r: center.r };
    fur.footprint = '2x1';
    fur.pos = { q: center.q + 2, r: center.r - 1 };
    const cast = () => {
      const result = castSpellAsUnit(state, eirin, { spellId: 'chaos_meteor_burst', targetHex: center }, { ensureKnown: true });
      expect(result.ok, result.error).toBe(true);
      return result.events.find((e) => e.type === 'SPELL_CAST')!;
    };
    const first = cast();
    expect(first.affectedUnitIds).toEqual([archers.id, fur.id]);
    expect(first.bounceTargetId).toBe(fur.id);
    fur.pos = { q: center.q + 1, r: center.r };
    const second = cast();
    expect(second.affectedUnitIds).toEqual([archers.id, fur.id, dog.id]);
    expect(second.bounceTargetId).toBe(dog.id);
  });
});

describe('净域、神降与泥沼的战斗规则', () => {
  it('净域保护移动、施法与符卡宣言，主动攻击时解除并触发昨日坐标', () => {
    const { state, eirin, archers } = battle();
    const start = { ...eirin.pos };
    const cast = (spellId: string, targetUnitId: string) => castSpellAsUnit(state, eirin, { spellId, targetUnitId }, { ensureKnown: true });
    expect(cast('order_yesterday_anchor', eirin.id).ok).toBe(true);
    expect(cast('life_sanctuary', eirin.id).ok).toBe(true);
    const dest = { q: start.q + 1, r: start.r };
    state.activeUnitId = eirin.id;
    expect(dispatchCombatCommand(state, { type: 'MOVE', unitId: eirin.id, to: dest }, catalog).ok).toBe(true);
    archers.pos = { q: dest.q + 1, r: dest.r };
    expect(cast('order_ice_bolt', archers.id).ok).toBe(true);
    eirin.spellCardCharge = 100;
    state.activeUnitId = eirin.id;
    expect(dispatchCombatCommand(state, { type: 'DECLARE_SPELL_CARD', unitId: eirin.id }, catalog).ok).toBe(true);
    expect(eirin.statusEffects.sanctuary).toBe(true);
    expect(eirin.statusEffects.yesterdayAnchor?.pos).toEqual(start);
    expect(eirin.pos).toEqual(dest);
    state.activeUnitId = eirin.id;
    expect(dispatchCombatCommand(state, { type: 'ATTACK', unitId: eirin.id, targetId: archers.id, forceMelee: true }, catalog).ok).toBe(true);
    expect(eirin.statusEffects.sanctuary).toBe(false);
    expect(eirin.statusEffects.yesterdayAnchor).toBeUndefined();
    expect(eirin.pos).toEqual(start);
  });

  it('镇魂神乐即使有心智延时也只持续一轮', () => {
    const { state, eirin, archers } = battle();
    eirin.subSkills.charm = 5;
    archers.pos = { q: eirin.pos.q + 1, r: eirin.pos.r };
    expect(castSpellAsUnit(state, eirin, { spellId: 'life_song_of_peace', targetUnitId: archers.id }, { ensureKnown: true }).ok).toBe(true);
    expect(archers.statusEffects.songOfPeaceRounds).toBe(1);
    nextRound(state);
    expect(archers.statusEffects.songOfPeaceRounds).toBe(0);
  });

  it('神降按四个兵阶逐队满血补兵，支持整队阵亡并尊重尸骸消耗与初始兵力', () => {
    const map = buildShrineNightBattleMap();
    flattenAllMapTiles(map.tiles, 1);
    const ids = ['kedama', 'shrine_komainu', 'prayer_maiden', 'hakurei_seraph'];
    const { state } = createBattleState({
      mapWidth: map.width, mapHeight: map.height, tiles: map.tiles,
      leftSlots: [{ kind: 'hero', defId: 'hero_reimu', col: 3, row: 3 },
        ...ids.map((defId, i) => ({ kind: 'creature' as const, defId, count: 25, col: 5 + i * 3, row: 7 }))],
      rightSlots: [{ kind: 'creature', defId: 'ofuda_archer', count: 100, col: 20, row: 12 }],
      controllers: { left: 'human', right: 'human' }, seed: 102,
    }, catalog);
    const [caster, ...stacks] = Object.values(state.units).filter((u) => u.side === 'left');
    for (const u of stacks) u.count = u.currentHp = 1;
    const first = stacks[0];
    first.count = first.currentHp = 0;
    first.status = 'dead';
    caster.currentHp = 20;
    const cast = () => castSpellAsUnit(state, caster, { spellId: 'life_divine_intervention' });
    const maxHp = computeUnitStats(caster, state, catalog).maxHp;
    expect(cast().ok).toBe(true);
    expect(caster.currentHp).toBe(20 + Math.round(maxHp * 0.7));
    expect(stacks.map((u) => u.count)).toEqual([12, 7, 4, 2]);
    for (const u of stacks) {
      expect(u.status).toBe('alive');
      expect(u.currentHp).toBe(computeUnitStats(u, state, catalog).maxHp);
    }
    first.statusEffects.consumedCorpseHp = 10 * first.currentHp;
    stacks[1].count = 24;
    expect(cast().ok).toBe(true);
    expect(caster.currentHp).toBe(maxHp);
    expect(first.count).toBe(15);
    expect(stacks[1].count).toBe(25);
  });

  it('绘制弯折泥沼只扣一次灵力，超长、断线、重复、越界和障碍路径均不部分铺设', () => {
    const { state, eirin } = battle();
    const spellId = 'nature_quicksand';
    const a = { ...eirin.pos }, b = { q: a.q + 1, r: a.r }, c = { q: b.q, r: b.r + 1 };
    const cast = (targetPath: typeof a[]) => castSpellAsUnit(state, eirin, { spellId, targetPath }, { ensureKnown: true, mana: 20 });
    const limit = getQuicksandLimit(state, eirin, catalog);
    const badPaths = [[a, c], [a, b, a], [a, { q: -999, r: 0 }],
      Array.from({ length: limit + 1 }, (_, i) => ({ q: a.q + i, r: a.r }))];
    for (const path of badPaths) {
      expect(cast(path).ok).toBe(false);
      expect(eirin.mana).toBe(20);
      expect(state.battleSpellFlags.quicksandHexKeys).toEqual([]);
    }
    state.tiles[hexKey(c)].blocksGround = true;
    expect(cast([a, b, c]).ok).toBe(false);
    expect(state.battleSpellFlags.quicksandHexKeys).toEqual([]);
    state.tiles[hexKey(c)].blocksGround = false;
    expect(cast([a, b, c]).ok).toBe(true);
    expect(eirin.mana).toBe(17);
    expect(state.battleSpellFlags.quicksandHexKeys).toEqual([a,b,c].map(hexKey));
    expect(cast([a, b]).ok).toBe(false);
    eirin.baseStats.spellPower += 3;
    expect(getQuicksandLimit(state, eirin, catalog)).toBe(limit + 1);
  });

  it('水元素按现存数量每三名多画一格，十二名可一次画六格', () => {
    const map = buildShrineNightBattleMap();
    flattenAllMapTiles(map.tiles, 1);
    const { state } = createBattleState({
      mapWidth: map.width, mapHeight: map.height, tiles: map.tiles,
      leftSlots: [{ kind: 'creature', defId: 'summon_water_elemental', count: 12, col: 6, row: 8 }],
      rightSlots: [{ kind: 'creature', defId: 'kedama', count: 10, col: 20, row: 10 }],
      controllers: { left: 'human', right: 'human' }, seed: 103,
    }, catalog);
    const water = Object.values(state.units).find((u) => u.side === 'left')!;
    for (const [count, limit] of [[2, 2], [3, 3], [5, 3], [6, 4], [12, 6]]) {
      water.count = count;
      expect(getQuicksandLimit(state, water, catalog)).toBe(limit);
    }
    const path = Array.from({ length: 7 }, (_, i) => ({ q: water.pos.q + i, r: water.pos.r }));
    const cast = (length: number) => castSpellAsUnit(state, water, { spellId: 'nature_quicksand', targetPath: path.slice(0, length) });
    expect(cast(7).ok).toBe(false);
    expect(state.battleSpellFlags.quicksandHexKeys).toEqual([]);
    const result = cast(6);
    expect(result.ok, result.error).toBe(true);
    expect(state.battleSpellFlags.quicksandHexKeys).toEqual(path.slice(0, 6).map(hexKey));
  });

  it.each(['1x1', '2x1'] as const)('陆行单位 %s 整片占地首次入泥停步，泥中通行，离开再入才第二次停步', (footprint) => {
    const { state } = battle();
    const tiles = new Map(Object.values(state.tiles).filter((t) => t.r === 8).map((t) => [hexKey(t), t]));
    const cell = (q: number) => ({ q, r: 8 });
    const mud = new Set([3,4,5,9,10].map((q) => hexKey(cell(q))));
    const reach = (from: number) => computeReachableHexes(cell(from), 9, tiles, new Set(), 'ground', false, footprint, mud).costs;
    const front = footprint === '1x1' ? 0 : 1;
    expect(reach(0).get(hexKey(cell(3 - front)))).toBe(9);
    expect(reach(0).has(hexKey(cell(4 - front)))).toBe(false);
    const inside = reach(3 - front);
    expect(inside.get(hexKey(cell(5)))).toBe(2 + front);
    expect(inside.get(hexKey(cell(7)))).toBe(4 + front);
    expect(inside.get(hexKey(cell(9 - front)))).toBe(9);
    expect(inside.has(hexKey(cell(10 - front)))).toBe(false);
  });
});

describe('幻想乡五种战斗法术', () => {
  it('法术阶位、耗蓝与默认法术书一致', () => {
    const { eirin, remilia } = battle();
    for (const [id, level, cost, holder] of [
      ['life_bell_bond', 2, 3, eirin], ['death_corpse_lantern', 3, 5, remilia],
      ['death_farewell', 3, 5, remilia], ['order_yesterday_anchor', 3, 5, eirin],
      ['order_rift_mirror', 3, 5, eirin],
    ] as const) {
      expect(catalog.spells[id]).toMatchObject({ level, manaCost: cost });
      expect(holder.knownSpellIds).toContain(id);
    }
  });

  it('双铃共享每轮一次治疗，四轮后解铃；重新系铃解除旧连结', () => {
    const { state, eirin, maiden, dog } = battle();
    const link = (secondId: string) => castSpellAsUnit(state, eirin, {
      spellId: 'life_bell_bond', targetUnitId: dog.id, secondTargetUnitId: secondId,
    });
    expect(link(dog.id).ok).toBe(false);
    expect(link(maiden.id).ok).toBe(true);
    const { healing } = dog.statusEffects.bellBond!;
    expect(dog.statusEffects.bellBond?.rounds).toBe(4);
    dog.currentHp = maiden.currentHp = 1;
    grantGrazeReward(state, dog, 3, catalog);
    expect(dog.currentHp).toBe(Math.min(1 + healing, computeUnitStats(dog, state, catalog).maxHp));
    expect(maiden.currentHp).toBe(Math.min(1 + healing, computeUnitStats(maiden, state, catalog).maxHp));
    dog.currentHp = 1;
    grantGrazeReward(state, maiden, 3, catalog);
    expect(dog.currentHp).toBe(1);
    nextRound(state);
    grantGrazeReward(state, maiden, 3, catalog);
    expect(dog.currentHp).toBeGreaterThan(1);
    expect(link(eirin.id).ok).toBe(true);
    expect(maiden.statusEffects.bellBond).toBeUndefined();
    expect(eirin.statusEffects.bellBond?.partnerId).toBe(dog.id);
    for (let round = 0; round < 3; round++) nextRound(state);
    expect(dog.statusEffects.bellBond?.rounds).toBe(1);
    nextRound(state);
    expect(dog.statusEffects.bellBond).toBeUndefined();
    expect(eirin.statusEffects.bellBond).toBeUndefined();
  });

  it('驱散任何一方的双铃，双方同时解铃', () => {
    const { state, eirin, maiden, dog } = battle();
    expect(castSpellAsUnit(state, eirin, { spellId: 'life_bell_bond', targetUnitId: maiden.id, secondTargetUnitId: dog.id }).ok).toBe(true);
    expect(castSpellAsUnit(state, eirin, { spellId: 'order_dispel', targetUnitId: dog.id }, { ensureKnown: true }).ok).toBe(true);
    expect(dog.statusEffects.bellBond).toBeUndefined();
    expect(maiden.statusEffects.bellBond).toBeUndefined();
  });

  it('尸灯耗尽残骸，对两格内敌队各结算一次，并保留周围友军', () => {
    const { state, remilia, dog, maiden, archers, fur } = battle();
    dog.count = 1;
    const cells = getUnitOccupiedHexes(dog);
    const end = cells.reduce((best, c) => c.q > best.q ? c : best);
    archers.pos = { q: end.q + 1, r: end.r };
    fur.pos = { q: end.q + 2, r: end.r };
    maiden.pos = { q: dog.pos.q - 1, r: dog.pos.r };
    const available = getAvailableCorpseHp(state, dog, catalog);
    const cast = () => castSpellAsUnit(state, remilia, { spellId: 'death_corpse_lantern', targetUnitId: dog.id });
    const result = cast();
    expect(result.ok).toBe(true);
    const event = result.events.find((e) => e.type === 'SPELL_CAST');
    expect(event?.affectedUnitIds.sort()).toEqual([archers.id, fur.id].sort());
    expect(event?.damageMap?.[archers.id].damage).toBeGreaterThan(0);
    expect(event?.damageMap?.[archers.id].damage).toBeLessThan(available);
    expect(getAvailableCorpseHp(state, dog, catalog)).toBe(0);
    expect(dog.statusEffects.consumedCorpseHp).toBe(available);
    expect(cast().ok).toBe(false);
    expect(remilia.mana).toBe(200);
  });

  it('谢幕保存施法时的三成兵力，护命后保留，实际被敌方击杀时只打击一次', () => {
    const { state, remilia, dog, archers } = battle();
    expect(castSpellAsUnit(state, remilia, { spellId: 'death_farewell', targetUnitId: dog.id }).ok).toBe(true);
    expect(dog.statusEffects.farewell).toEqual({ count: 6, rounds: 5 });
    dog.count = 1;
    dog.statusEffects.guardianAngelLives = 1;
    const events: CombatEvent[] = [];
    const hit = () => applyDamageToUnit(state, dog, 10000, catalog, events, true, 'physical', archers);
    hit();
    expect(dog.status).toBe('alive');
    expect(dog.statusEffects.farewell?.count).toBe(6);
    expect(events.some((e) => e.type === 'SPELL_CAST')).toBe(false);
    hit();
    hit();
    const counters = events.filter((e) => e.type === 'SPELL_CAST');
    expect(counters).toHaveLength(1);
    expect(counters[0]).toMatchObject({ spellId: 'death_farewell', casterId: dog.id, affectedUnitIds: [archers.id] });
    expect(counters[0].damageMap?.[archers.id].damage).toBeGreaterThan(0);
    expect(dog.status).toBe('dead');
  });

  it('敌方施加的剧毒在换轮时击杀兵队，谢幕追溯到施毒者', () => {
    const { state, remilia, dog, archers } = battle();
    remilia.pos = offsetToAxial(8, 5);
    archers.pos = offsetToAxial(11, 8);
    expect(castSpellAsUnit(state, remilia, { spellId: 'death_farewell', targetUnitId: dog.id }).ok).toBe(true);
    expect(castSpellAsUnit(state, archers, { spellId: 'death_poison', targetUnitId: dog.id }, { ensureKnown: true }).ok).toBe(true);
    dog.count = dog.currentHp = 1;
    state.turnQueue = [];
    state.waitQueue = [];
    const events: CombatEvent[] = [];
    advanceTurn(state, catalog, events);
    expect(events.find((e) => e.type === 'SPELL_CAST')).toMatchObject({ spellId: 'death_farewell', affectedUnitIds: [archers.id] });
  });

  it('谢幕在第五次换轮到期，阵亡后无还击', () => {
    const { state, remilia, dog, archers } = battle();
    expect(castSpellAsUnit(state, remilia, { spellId: 'death_farewell', targetUnitId: dog.id }).ok).toBe(true);
    for (let i = 0; i < 4; i++) nextRound(state);
    expect(dog.statusEffects.farewell?.rounds).toBe(1);
    nextRound(state);
    const events: CombatEvent[] = [];
    applyDamageToUnit(state, dog, 10000, catalog, events, true, 'physical', archers);
    expect(events.some((e) => e.type === 'SPELL_CAST')).toBe(false);
  });

  it('移动、等待、饮药和施法均保留昨日坐标，防御后归位', () => {
    const { state, eirin } = battle();
    const start = { ...eirin.pos };
    expect(castSpellAsUnit(state, eirin, { spellId: 'order_yesterday_anchor', targetUnitId: eirin.id }).ok).toBe(true);
    state.activeUnitId = eirin.id;
    expect(dispatchCombatCommand(state, { type: 'USE_POTION', unitId: eirin.id, potionId: eirin.potions[0].potionId }, catalog).ok).toBe(true);
    expect(eirin.statusEffects.yesterdayAnchor?.pos).toEqual(start);
    expect(dispatchCombatCommand(state, { type: 'WAIT', unitId: eirin.id }, catalog).ok).toBe(true);
    expect(eirin.statusEffects.yesterdayAnchor?.pos).toEqual(start);
    state.activeUnitId = eirin.id;
    const result = dispatchCombatCommand(state, { type: 'MOVE', unitId: eirin.id, to: { q: start.q + 1, r: start.r } }, catalog);
    expect(result.ok).toBe(true);
    expect(result.events.filter((e) => e.type === 'UNIT_MOVED')).toHaveLength(1);
    expect(eirin.pos).toEqual({ q: start.q + 1, r: start.r });
    expect(castSpellAsUnit(state, eirin, { spellId: 'life_sanctuary', targetUnitId: eirin.id }, { ensureKnown: true }).ok).toBe(true);
    expect(eirin.statusEffects.yesterdayAnchor?.pos).toEqual(start);
    state.activeUnitId = eirin.id;
    expect(dispatchCombatCommand(state, { type: 'DEFEND', unitId: eirin.id }, catalog).ok).toBe(true);
    expect(eirin.pos).toEqual(start);
    expect(eirin.statusEffects.yesterdayAnchor).toBeUndefined();
  });

  it('昨日坐标检查整片占地，归位受阻时消耗标记', () => {
    const { state, eirin, dog, maiden } = battle();
    const origin = { ...dog.pos };
    expect(castSpellAsUnit(state, eirin, { spellId: 'order_yesterday_anchor', targetUnitId: dog.id }).ok).toBe(true);
    maiden.pos = getUnitOccupiedHexes(dog).find((h) => !hexEquals(h, origin))!;
    dog.pos = offsetToAxial(12, 8);
    state.activeUnitId = dog.id;
    expect(dispatchCombatCommand(state, { type: 'DEFEND', unitId: dog.id }, catalog).ok).toBe(true);
    expect(dog.pos).toEqual(offsetToAxial(12, 8));
    expect(dog.statusEffects.yesterdayAnchor).toBeUndefined();
  });

  it('折镜以镜面计算射程，友军直射可借用；失败不耗镜，成功只用一次', () => {
    const { state, eirin, maiden, archers } = battle();
    maiden.pos = offsetToAxial(3, 10);
    archers.pos = offsetToAxial(26, 10);
    const pos = offsetToAxial(15, 10);
    const shoot = (targetUnitId: string) => castSpellAsUnit(state, maiden,
      { spellId: 'order_ice_bolt', targetUnitId }, { ensureKnown: true });
    expect(shoot(archers.id).ok).toBe(false);
    expect(castSpellAsUnit(state, eirin, { spellId: 'order_rift_mirror', targetHex: pos }).ok).toBe(true);
    expect(shoot(eirin.id).ok).toBe(false);
    expect(state.battleSpellFlags.riftMirrors?.left?.pos).toEqual(pos);
    const shot = shoot(archers.id);
    expect(shot.ok).toBe(true);
    expect(shot.events.find((e) => e.type === 'SPELL_CAST')).toMatchObject({ casterId: maiden.id, originHex: pos });
    expect(state.battleSpellFlags.riftMirrors?.left).toBeUndefined();
    expect(shoot(archers.id).ok).toBe(false);
  });

  it('折镜受遮挡时保留，原位有视线可直接施法，原位受阻也能借镜绕过', () => {
    const { state, eirin, maiden, archers } = battle();
    maiden.pos = offsetToAxial(8, 11);
    archers.pos = offsetToAxial(16, 11);
    const mirrorHex = offsetToAxial(16, 5);
    const wall = { q: archers.pos.q, r: archers.pos.r - 1 };
    // 将镜面放在目标同一条轴线上，保证这块石墙仅阻挡镜面方向。
    mirrorHex.q = archers.pos.q;
    const place = castSpellAsUnit(state, eirin, { spellId: 'order_rift_mirror', targetHex: mirrorHex });
    expect(place.ok).toBe(true);
    state.tiles[hexKey(wall)].losObstruction = 'full';
    const shoot = () => castSpellAsUnit(state, maiden, { spellId: 'order_ice_bolt', targetUnitId: archers.id }, { ensureKnown: true });
    const first = shoot();
    expect(first.ok).toBe(true);
    expect(first.events.find((e) => e.type === 'SPELL_CAST')?.originHex).toBeUndefined();
    expect(state.battleSpellFlags.riftMirrors?.left).toBeDefined();
    state.tiles[hexKey(wall)].losObstruction = 'none';
    state.tiles[hexKey(offsetToAxial(12, 11))].losObstruction = 'full';
    const second = shoot();
    expect(second.ok).toBe(true);
    expect(second.events.find((e) => e.type === 'SPELL_CAST')?.originHex).toEqual(mirrorHex);
    expect(state.battleSpellFlags.riftMirrors?.left).toBeUndefined();
  });

  it('双方折镜互不覆盖，同方重置位置，两轮后失效', () => {
    const { state, eirin, archers } = battle();
    const place = (unit: typeof eirin, col: number) => castSpellAsUnit(state, unit,
      { spellId: 'order_rift_mirror', targetHex: offsetToAxial(col, 10) }, { ensureKnown: true });
    expect(place(eirin, 9).ok).toBe(true);
    expect(place(archers, 18).ok).toBe(true);
    expect(place(eirin, 11).ok).toBe(true);
    const mirrors = state.battleSpellFlags.riftMirrors!;
    expect(mirrors.left?.pos).toEqual(offsetToAxial(11, 10));
    expect(mirrors.right?.pos).toEqual(offsetToAxial(18, 10));
    nextRound(state);
    expect(mirrors.left).toBeDefined();
    nextRound(state);
    expect(mirrors).toEqual({});
  });
});
