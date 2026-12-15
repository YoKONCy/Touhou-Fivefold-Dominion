import { describe, expect, it } from 'vitest';
import { chooseTacticalAiCommand } from '@ai/tacticalAi';
import { evaluateBestSpellAction, evaluateSpellCardAction } from '@ai/spellEvaluator';
import { buildBattlefieldIntel } from '@ai/threatMap';
import { AI_DIFFICULTY_PROFILES } from '@ai/types';
import { canPlaceFootprintAt, checkSpellLineOfSight, createBattleState, dispatchCombatCommand, getAvailableCorpseHp, getEffectiveSpellRange, getUnitOccupiedHexes, isUnitOnHighlandPlatform } from '@core/combatEngine';
import { computeBattleStateHash } from '../src/net/stateHash';
import { applyDamageToUnit, rollStrikeDamage } from '@core/combat/damage';
import { getSilenceRounds } from '@core/combat/actionRestrictions';
import { listActiveUnitStatusSlots } from '@core/statusCap';
import { cleanseNegativeEffects, reviveAndHealUnit } from '@core/spells/helpers';
import { getUnitShield } from '@core/combat/shields';
import { getQuicksandLimit } from '@core/spells/quicksand';
import { createSpellCastPowerContext } from '@core/spells/summonForecast';
import { grantGrazeReward } from '@core/combat/strikeEffects';
import { advanceTurn } from '@core/combat/turnFlow';
import { getHexNeighbors, getHexRange, spellCardRay, computeReachableHexes, hexDistance, hexEquals, hexKey, hexLine, offsetToAxial } from '@core/hex';
import { computeUnitStats } from '@core/modifiers';
import type { BattleState, CombatEvent } from '@core/types';
import { TOUHOU_CATALOG as catalog } from '@data/battlePresets';
import { LONG_SPELL_RANGE } from '@data/spells/ranges';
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

describe('寂符「万法归一」', () => {
  const spell = catalog.spells.death_universal_silence;

  it('一次清除敌我状态、毒疫、临时特技及领域；解除催眠，保留固有特技和阵亡记录', () => {
    const { state, remilia, archers, dog, maiden, fur } = battle();
    expect(remilia.knownSpellIds).toContain(spell.id);
    expect(spell).toMatchObject({ alignment: 'death', level: 5, manaCost: 12, targetType: 'self' });
    const aura = catalog.spellCards[remilia.signatureSpellCardId!];
    state.activeFieldAura = { id: 'test', spellCardId: aura.id, name: aura.name, casterUnitId: remilia.id, casterSide: 'left',
      remainingRounds: 3, themeColor: '', accentColor: '', pattern: 'scarlet_moon', allyModifiers: [], enemyModifiers: [], captured: false };
    state.battleSpellFlags.manaFlareSides = { right: true };
    state.battleSpellFlags.necromancyWardActive = true;
    state.battleSpellFlags.quicksandHexKeys = [hexKey(fur.pos)];
    for (const unit of [remilia, archers]) {
      Object.assign(unit.statusEffects, { buffSeal: { sinceCommand: 0, rounds: 2 }, bless: true, sanctuary: true,
        tempShieldHp: 35, plaguePower: 5, poisonPower: 4, arcanePoisons: [{ power: 12, rounds: 5, sourceId: fur.id }] });
      unit.modifiers.push({ id: 'test', stat: 'attack', value: 5, mode: 'flat', remainingRounds: 3, sourceName: '药水' });
    }
    archers.abilities.magicImmune = true;
    archers.abilities.flying = true;
    archers.statusEffects.grantedAbilities = ['flying'];
    archers.baseStats.magicResistance = 1;
    const maxHp = computeUnitStats(archers, state, catalog).maxHp;
    archers.modifiers.push({ id: 'strength', stat: 'maxHp', value: 1, mode: 'percent', remainingRounds: 3,
      sourceName: '古龙神力', spellPolarity: 'positive' });
    archers.currentHp = maxHp * 2;
    dog.statusEffects.bellBond = { partnerId: maiden.id, rounds: 3, healing: 1, lastRound: 0 };
    maiden.statusEffects.bellBond = { ...dog.statusEffects.bellBond, partnerId: dog.id };
    fur.statusEffects.hypnotizedOriginalSide = 'right';
    fur.statusEffects.hypnotizedRounds = 3;
    fur.side = 'left';
    dog.statusEffects.rebirthUsed = true;
    dog.statusEffects.consumedCorpseHp = 87;
    dog.isDefending = true;
    state.turnQueue = [archers.id];
    const cast = castSpellAsUnit(state, remilia, { spellId: spell.id }, { mana: 30 });
    expect(cast.ok, cast.error).toBe(true);
    expect(remilia.mana).toBe(18);
    expect(cast.events.find(e => e.type === 'SPELL_CAST')?.affectedUnitIds.sort()).toEqual(Object.keys(state.units).sort());
    for (const unit of Object.values(state.units)) expect(listActiveUnitStatusSlots(unit)).toHaveLength(0);
    expect(archers.abilities).toMatchObject({ magicImmune: true, flying: false });
    expect(archers.currentHp).toBe(maxHp);
    expect(dog.isDefending).toBe(false);
    expect(dog.statusEffects).toMatchObject({ rebirthUsed: true, consumedCorpseHp: 87 });
    expect(fur.side).toBe('right');
    expect(state.activeFieldAura).toBeNull();
    expect(state.battleSpellFlags.manaFlareSides?.right).toBeFalsy();
    expect(state.battleSpellFlags.necromancyWardActive).toBe(false);
    expect(state.battleSpellFlags.quicksandHexKeys).toEqual([hexKey(fur.pos)]);
  });

  it('本轮与下一轮无论阵营都封锁主动施法与符卡，拒绝时保留行动、灵力和充能', () => {
    const { state, remilia, eirin, archers, maiden } = battle();
    const start = state.round;
    state.turnQueue = [archers.id];
    expect(castSpellAsUnit(state, remilia, { spellId: spell.id }).ok).toBe(true);
    const checkLock = () => {
      for (const actor of [remilia, archers, eirin]) {
        state.activeUnitId = actor.id;
        actor.hasActedThisRound = false;
        actor.spellCardCharge = 100;
        actor.mana = 50;
        const seq = state.commandSeq;
        const command = { type: 'CAST_SPELL', unitId: actor.id, spellId: actor.knownSpellIds[0] } as const;
        const result = dispatchCombatCommand(state, command, catalog);
        expect(result.ok).toBe(false);
        expect(result.error).toContain('禁法');
        if (actor.kind === 'hero') expect(dispatchCombatCommand(state, { type: 'DECLARE_SPELL_CARD', unitId: actor.id }, catalog).error).toContain('禁法');
        expect([actor.mana, actor.spellCardCharge, actor.hasActedThisRound, state.commandSeq, state.activeUnitId]).toEqual([50, 100, false, seq, actor.id]);
        const intel = buildBattlefieldIntel(state, actor, catalog, AI_DIFFICULTY_PROFILES.master);
        expect(intel.activeProfile.isSpellcaster).toBe(false);
        expect(evaluateBestSpellAction(state, actor, intel, catalog)).toBeNull();
        expect(evaluateSpellCardAction(state, actor, intel, catalog)).toBeNull();
      }
    };
    archers.knownSpellIds = ['order_mass_precision'];
    expect(getSilenceRounds(state)).toBe(2);
    checkLock();
    state.turnQueue = [maiden.id];
    const potion = eirin.potions.find(p => p.charges > 0)!;
    expect(dispatchCombatCommand(state, { type: 'USE_POTION', unitId: eirin.id, potionId: potion.potionId }, catalog).ok).toBe(true);
    expect(dispatchCombatCommand(state, { type: 'DEFEND', unitId: eirin.id }, catalog).ok).toBe(true);
    nextRound(state);
    expect(getSilenceRounds(state)).toBe(1);
    checkLock();
    nextRound(state);
    expect(state.round).toBe(start + 2);
    expect(getSilenceRounds(state)).toBe(0);
    expect(castSpellAsUnit(state, eirin, { spellId: 'order_mass_precision' }).ok).toBe(true);
  });

  it('末手施放后只封锁下一整轮；期间入场的施法兵同样受限', () => {
    const { state, remilia, maiden } = battle();
    const start = state.round;
    state.turnQueue = [remilia.id];
    state.waitQueue = [];
    expect(castSpellAsUnit(state, remilia, { spellId: spell.id }).ok).toBe(true);
    expect(state.round).toBe(start + 1);
    const summoned = structuredClone(maiden);
    summoned.id = 'new_summon';
    summoned.side = 'right';
    summoned.isSummoned = true;
    summoned.pos = getHexNeighbors(maiden.pos)[0];
    state.units[summoned.id] = summoned;
    const cast = () => castSpellAsUnit(state, summoned, { spellId: 'order_mass_precision' }, { ensureKnown: true });
    expect(cast().error).toContain('禁法');
    nextRound(state);
    expect(state.round).toBe(start + 2);
    expect(cast().ok).toBe(true);
  });
});

describe('筑符「高台平起」', () => {
  const spell = catalog.spells.order_raise_platform;

  it('隔着石碑从十格外抬升敌我脚下七格，边缘可以越过施法距离', () => {
    const { state, eirin, archers, maiden } = battle();
    expect(eirin.knownSpellIds).toContain(spell.id);
    expect(spell).toMatchObject({ alignment: 'order', level: 2, manaCost: 3, range: 10, aoeRadius: 1 });
    const ahead = (n: number) => ({ q: eirin.pos.q + n, r: eirin.pos.r });
    const center = ahead(10);
    archers.pos = center;
    archers.abilities.magicImmune = true;
    maiden.pos = ahead(11);
    const hp = [archers.currentHp, maiden.currentHp];
    Object.assign(state.tiles[hexKey(ahead(5))], { terrain: 'rock', elevation: 3, blocksGround: true, losObstruction: 'full' });
    expect(checkSpellLineOfSight(state, eirin, [center], archers).canCast).toBe(false);
    state.turnQueue = [archers.id];
    const cast = (n: number) => castSpellAsUnit(state, eirin, { spellId: spell.id, targetHex: ahead(n) }, { mana: 20 });
    expect(cast(11).ok).toBe(false);
    expect(eirin.mana).toBe(20);
    const result = cast(10);
    expect(result.ok, result.error).toBe(true);
    expect(eirin.mana).toBe(17);
    expect(Object.values(state.tiles).filter(t => t.raisedPlatform).map(hexKey).sort()).toEqual(getHexRange(center, 1).map(hexKey).sort());
    expect([archers.pos, maiden.pos]).toEqual([center, ahead(11)]);
    expect([archers.currentHp, maiden.currentHp]).toEqual(hp);
    expect(isUnitOnHighlandPlatform(state, archers)).toBe(true);
  });

  it('可从自身脚下起台，跨轮保留；提升普通法术射程，重叠区域不叠高', () => {
    const { state, eirin, archers } = battle();
    const bolt = catalog.spells.order_ice_bolt;
    const range = getEffectiveSpellRange(state, eirin, bolt);
    state.turnQueue = [archers.id];
    const cast = (center = eirin.pos) => castSpellAsUnit(state, eirin, { spellId: spell.id, targetHex: center }, { mana: 20 });
    expect(cast().ok).toBe(true);
    nextRound(state);
    expect(getEffectiveSpellRange(state, eirin, bolt)).toBe(Math.round(range * 1.5));
    expect(getEffectiveSpellRange(state, eirin, spell)).toBe(10);
    const before = state.tiles;
    expect(cast().ok).toBe(false);
    expect(eirin.mana).toBe(20);
    expect(state.tiles).toBe(before);
    expect(cast(getHexNeighbors(eirin.pos)[0]).ok).toBe(true);
    expect(state.tiles[hexKey(eirin.pos)].elevation).toBe(2);
    expect(Object.values(state.tiles).filter(tile => tile.raisedPlatform)).toHaveLength(10);
    expect(computeBattleStateHash(state)).not.toBe(computeBattleStateHash({ ...state, tiles: before }));
  });

  it('战场边缘只抬升在图内的地格，水面成路，保留林地掩护与石碑', () => {
    const { state, eirin, archers } = battle();
    const edge = Object.values(state.tiles).find(t => {
      const adjacent = getHexNeighbors(t).filter(h => state.tiles[hexKey(h)]);
      return adjacent.length >= 3 && adjacent.length < 6 &&
        getHexRange(t, 1).every(h => !Object.values(state.units).some(u => getUnitOccupiedHexes(u).some(p => hexEquals(h, p))));
    })!;
    eirin.pos = { q: edge.q, r: edge.r };
    const neighbors = getHexNeighbors(edge).filter(h => state.tiles[hexKey(h)]);
    const [water, forest, stone] = neighbors.map(h => state.tiles[hexKey(h)]);
    Object.assign(water, { terrain: 'water', elevation: 0, moveCost: 99, blocksGround: true });
    Object.assign(forest, { terrain: 'forest', elevation: 1, moveCost: 2, losObstruction: 'partial' });
    Object.assign(stone, { terrain: 'rock', elevation: 3, blocksGround: true, losObstruction: 'full' });
    expect(canPlaceFootprintAt(state, water, '1x1')).toBe(false);
    const tileCount = Object.keys(state.tiles).length;
    state.turnQueue = [archers.id];
    expect(castSpellAsUnit(state, eirin, { spellId: spell.id, targetHex: edge }).ok).toBe(true);
    expect(Object.keys(state.tiles)).toHaveLength(tileCount);
    expect(Object.values(state.tiles).filter(t => t.raisedPlatform)).toHaveLength(neighbors.length);
    expect(canPlaceFootprintAt(state, water, '1x1')).toBe(true);
    expect(state.tiles[hexKey(forest)]).toMatchObject({ terrain: 'forest', elevation: 2, moveCost: 2, losObstruction: 'partial' });
    expect(state.tiles[hexKey(stone)]).toBe(stone);
  });

  it('AI 会为己方法师和射手起台，抬升后的部队不再吸引重复施法', () => {
    const { state, eirin, remilia, maiden, archers } = battle();
    eirin.knownSpellIds = [spell.id];
    eirin.mana = 20;
    state.activeUnitId = eirin.id;
    remilia.pos = getHexNeighbors(eirin.pos)[0];
    maiden.pos = getHexNeighbors(eirin.pos)[1];
    const choose = () => evaluateBestSpellAction(state, eirin,
      buildBattlefieldIntel(state, eirin, catalog, AI_DIFFICULTY_PROFILES.master), catalog)?.command;
    const cmd = choose();
    expect(cmd).toMatchObject({ type: 'CAST_SPELL', spellId: spell.id });
    if (cmd?.type !== 'CAST_SPELL' || !cmd.targetHex) throw new Error('缺少起台落点');
    expect(hexDistance(cmd.targetHex, archers.pos)).toBeGreaterThan(1);
    state.turnQueue = [archers.id];
    expect(dispatchCombatCommand(state, cmd, catalog).ok).toBe(true);
    expect([eirin, remilia, maiden].every(u => isUnitOnHighlandPlatform(state, u))).toBe(true);
    state.activeUnitId = eirin.id;
    eirin.hasActedThisRound = false;
    expect(choose()).toBeUndefined();
  });
});

describe('冻符「绝对零度」', () => {
  function setup() {
    const fixture = battle();
    const { state, eirin, archers, fur, maiden } = fixture;
    eirin.pos = offsetToAxial(5, 12);
    const center = { q: eirin.pos.q + 3, r: eirin.pos.r };
    archers.pos = center;
    archers.footprint = '2x2';
    fur.pos = { q: center.q, r: center.r + 2 };
    for (const enemy of [archers, fur]) {
      enemy.count = enemy.maxCount = 100;
      enemy.baseStats.grazeChance = enemy.baseStats.magicResistance = 0;
    }
    maiden.pos = { q: center.q, r: center.r - 1 };
    state.turnQueue = [maiden.id];
    maiden.hasActedThisRound = false;
    const cast = () => {
      const result = castSpellAsUnit(state, eirin, { spellId: 'order_absolute_zero', targetHex: center });
      expect(result.ok, result.error).toBe(true);
      return result.events.find(e => e.type === 'SPELL_CAST')!;
    };
    return { ...fixture, center, cast };
  }

  it.each([[702, true], [9493, false]] as const)('每队独立判定 45%% 冰冻，大型部队只判一次（种子 %i）', (seed, firstFrozen) => {
    const { state, archers, fur, maiden, cast } = setup();
    // 两个种子的首抽分别约为 44.91% 和 45.003%，次抽各落在阈值另一侧。
    state.rng.seed = seed;
    const ev = cast();
    expect(ev.affectedUnitIds).toEqual([archers.id, fur.id]);
    expect(ev.damageMap?.[maiden.id]).toBeUndefined();
    expect(ev.damageMap?.[fur.id].damage).toBeGreaterThan(0);
    expect(archers.statusEffects.frozenRounds ?? 0).toBe(Number(firstFrozen));
    expect(fur.statusEffects.frozenRounds ?? 0).toBe(Number(!firstFrozen));
    const frozen = firstFrozen ? archers : fur;
    const other = firstFrozen ? fur : archers;
    state.turnQueue = [frozen.id, other.id];
    const events: CombatEvent[] = [];
    advanceTurn(state, catalog, events);
    expect(events).toContainEqual({ type: 'UNIT_SKIPPED_TURN', unitId: frozen.id, reason: 'frozen' });
    expect(frozen.statusEffects.frozenRounds).toBe(0);
  });

  it('沿用焦热地狱的范围和费用，等加成威力约为其 95%，已有较长冰冻保留', () => {
    const { state, eirin, archers, fur, center, cast } = setup();
    const ice = catalog.spells.order_absolute_zero;
    const fire = catalog.spells.chaos_inferno;
    expect(eirin.knownSpellIds).toContain(ice.id);
    expect(ice).toMatchObject({ alignment: 'order', level: 4, isColdSpell: true, aoeRadius: fire.aoeRadius, range: fire.range, manaCost: fire.manaCost });
    const { calcPower } = createSpellCastPowerContext(state, eirin, ice, catalog);
    const reference = calcPower(fire.damageBase!, 0.6);
    archers.statusEffects.frozenRounds = 2;
    fur.pos = { q: center.q, r: center.r + 3 };
    state.rng.seed = 702;
    const ev = cast();
    expect(ev.affectedUnitIds).toEqual([archers.id]);
    expect(Math.abs(ev.damageMap![archers.id].damage - reference * 0.95)).toBeLessThan(1);
    expect(archers.statusEffects.frozenRounds).toBe(2);
  });

  it.each(['寒冰抗性', '全魔免', '满魔抗', '圣域'])('%s 同时挡住冰伤与冰冻，阵亡部队也不附加冰冻', immunity => {
    const { state, archers, fur, cast } = setup();
    if (immunity === '寒冰抗性') archers.abilities.coldResistant = true;
    if (immunity === '全魔免') archers.abilities.magicImmune = true;
    if (immunity === '满魔抗') archers.baseStats.magicResistance = 1;
    if (immunity === '圣域') archers.statusEffects.sanctuary = true;
    fur.count = fur.currentHp = 1;
    state.rng.seed = 702;
    const ev = cast();
    expect(ev.damageMap?.[archers.id].damage).toBe(0);
    expect(archers.statusEffects.frozenRounds ?? 0).toBe(0);
    expect(fur.status).toBe('dead');
    expect(fur.statusEffects.frozenRounds ?? 0).toBe(0);
  });
});

describe('断符「破万法」', () => {
  function setup() {
    const { state, remilia, eirin, archers, fur, maiden } = battle();
    remilia.pos = offsetToAxial(3, 12);
    archers.pos = offsetToAxial(11, 12);
    eirin.side = archers.side;
    eirin.pos = offsetToAxial(11, 10);
    const cast = (caster: typeof remilia, spellId: string, target?: typeof archers) => {
      state.turnQueue = [maiden.id];
      maiden.hasActedThisRound = false;
      return castSpellAsUnit(state, caster, { spellId, targetUnitId: target?.id }, { ensureKnown: caster !== remilia });
    };
    return { state, remilia, eirin, archers, fur, cast };
  }

  it('蕾米莉亚可在八格内命中敌军，伤害使用三阶落雷的基伤和法强系数', () => {
    const { remilia, archers, eirin, cast } = setup();
    const spell = catalog.spells.death_break_enchantment;
    expect(remilia.knownSpellIds).toContain(spell.id);
    expect(spell).toMatchObject({ level: 4, manaCost: 8, range: 8, fixedRange: true,
      damageBase: catalog.spells.chaos_lightning.damageBase, damageSpellPowerFactor: 0.6 });
    expect(cast(remilia, spell.id, remilia).ok).toBe(false);
    archers.pos = offsetToAxial(12, 12);
    expect(cast(remilia, spell.id, archers).error).toContain('距离');
    archers.pos = offsetToAxial(11, 12);
    archers.abilities.magicImmune = true;
    expect(cast(remilia, spell.id, archers).ok).toBe(false);
    delete archers.abilities.magicImmune;
    const result = cast(remilia, spell.id, archers);
    expect(result.ok, result.error).toBe(true);
    const hit = result.events.find(e => e.type === 'SPELL_CAST')!;
    expect(hit.affectedUnitIds).toEqual([archers.id]);
    expect(hit.damageMap?.[archers.id].damage).toBeGreaterThan(0);
    expect(eirin.statusEffects.buffSeal).toBeUndefined();
  });

  it('保留旧增益，两轮间拦截新附魔、直接治疗、群体治疗与补员，群法仍影响其他友军', () => {
    const { state, remilia, archers, eirin, fur, cast } = setup();
    archers.statusEffects.bless = true;
    expect(cast(remilia, 'death_break_enchantment', archers).ok).toBe(true);
    expect(archers.statusEffects.bless).toBe(true);
    expect(cast(eirin, 'chaos_haste', archers).error).toContain('破万法');
    expect(cast(eirin, 'life_heal', archers).error).toContain('破万法');
    expect(cast(eirin, 'life_resurrection', archers).error).toContain('破万法');
    const before = [archers.count, archers.currentHp];
    fur.currentHp = 1;
    expect(cast(eirin, 'life_divine_intervention').ok).toBe(true);
    expect([archers.count, archers.currentHp]).toEqual(before);
    expect(fur.currentHp).toBeGreaterThan(1);
    expect(cast(eirin, 'chaos_bloodfrenzy').ok).toBe(true);
    expect(archers.statusEffects.bloodlustRounds).toBeFalsy();
    expect(fur.statusEffects.bloodlustRounds).toBeGreaterThan(0);
    nextRound(state);
    expect(archers.statusEffects.buffSeal?.rounds).toBe(1);
    expect(reviveAndHealUnit(state, archers, 100, catalog).healedHp).toBe(0);
    nextRound(state);
    expect(archers.statusEffects.buffSeal).toBeUndefined();
    expect(cast(eirin, 'chaos_haste', archers).ok).toBe(true);
    expect(reviveAndHealUnit(state, archers, 100, catalog).healedHp).toBeGreaterThan(0);
  });

  it('致命一击同时封住护命、重生及后续尸体复活，下一轮过后可再次复活', () => {
    const { state, remilia, archers, eirin, cast } = setup();
    archers.maxCount = archers.count = archers.currentHp = 1;
    archers.statusEffects.guardianAngelLives = 1;
    archers.abilities.rebirth = true;
    expect(cast(remilia, 'death_break_enchantment', archers).ok).toBe(true);
    expect(archers.status).toBe('dead');
    expect(cast(eirin, 'death_animate_dead', archers).error).toContain('破万法');
    nextRound(state);
    expect(cast(eirin, 'death_death_call', archers).error).toContain('破万法');
    nextRound(state);
    expect(cast(eirin, 'death_animate_dead', archers).ok).toBe(true);
    expect(archers.status).toBe('alive');
  });

  it('刷新封印后，双铃和献祭无法绕过禁益，驱散封印后可恢复施法', () => {
    const { state, remilia, eirin, archers, fur, cast } = setup();
    expect(cast(remilia, 'death_break_enchantment', archers).ok).toBe(true);
    const since = archers.statusEffects.buffSeal!.sinceCommand;
    nextRound(state);
    expect(cast(remilia, 'death_break_enchantment', archers).ok).toBe(true);
    expect(archers.statusEffects.buffSeal).toEqual({ rounds: 2, sinceCommand: since });
    for (const spellId of ['life_bell_bond', 'death_sacrifice']) {
      const result = castSpellAsUnit(state, eirin, {
        spellId, targetUnitId: fur.id, secondTargetUnitId: archers.id,
      }, { mana: 20, ensureKnown: true });
      expect(result.error).toContain('破万法');
      expect(eirin.mana).toBe(20);
      expect(fur.status).toBe('alive');
      expect(fur.statusEffects.bellBond).toBeUndefined();
    }
    expect(cast(eirin, 'life_exorcism', archers).ok).toBe(true);
    expect(archers.statusEffects.buffSeal).toBeUndefined();
    expect(cast(eirin, 'life_heal', archers).ok).toBe(true);
  });
});

describe('冥府勾魂的阵亡兵力与月狂赤瞳的射程', () => {
  function reapingBattle() {
    const { state, remilia, eirin, archers, maiden } = battle();
    eirin.side = archers.side;
    remilia.pos = offsetToAxial(3, 12);
    archers.pos = offsetToAxial(9, 12);
    eirin.pos = offsetToAxial(12, 12);
    const cast = (caster: typeof remilia, spellId: string) => {
      state.turnQueue = [maiden.id];
      maiden.hasActedThisRound = false;
      return castSpellAsUnit(state, caster, { spellId, targetUnitId: archers.id }, { ensureKnown: true });
    };
    return { state, remilia, eirin, archers, cast };
  }

  it('反复勾魂只封住实际抹杀的兵数，神降仍能补回普通阵亡，苏生仍能治疗伤兵', () => {
    const { state, remilia, eirin, archers, cast } = reapingBattle();
    let reaped = 0;
    for (let i = 0; i < 2; i++) {
      const result = cast(remilia, 'death_hand_of_death');
      expect(result.ok, result.error).toBe(true);
      const killed = result.events.find(e => e.type === 'SPELL_CAST')!.damageMap![archers.id].kills;
      expect(killed).toBeGreaterThan(0);
      reaped += killed;
    }
    const limit = archers.maxCount - reaped;
    expect(archers).toMatchObject({ count: limit, soulReapedCount: reaped });
    const hp = computeUnitStats(archers, state, catalog).maxHp;
    applyDamageToUnit(state, archers, 2 * hp + 1, catalog, []);
    expect(archers.count).toBe(limit - 2);
    const divine = cast(eirin, 'life_divine_intervention');
    expect(divine.ok, divine.error).toBe(true);
    expect(archers).toMatchObject({ count: limit, currentHp: Math.round(hp * 0.7) });
    expect(cast(eirin, 'life_resurrection').ok).toBe(true);
    expect(archers).toMatchObject({ count: limit, currentHp: hp });
    expect(cast(eirin, 'life_resurrection').error).toContain('勾魂');
    expect(getAvailableCorpseHp(state, archers, catalog)).toBe(reaped * hp);
  });

  it.each([
    ['death_raise_skeletons', 'corpse_husk'],
    ['death_animate_dead', 'zombie'],
  ])('勾魂全灭阻止浴火重生和原地复生，%s 仍可将残骸转为 %s', (spellId, creatureId) => {
    const { state, remilia, eirin, archers, cast } = reapingBattle();
    archers.count = archers.maxCount = 1;
    archers.abilities.rebirth = true;
    const result = cast(remilia, 'death_hand_of_death');
    expect(result.ok, result.error).toBe(true);
    expect(result.events.some(e => e.type === 'UNIT_REBORN')).toBe(false);
    expect(archers).toMatchObject({ status: 'dead', count: 0, soulReapedCount: 1 });
    for (const revival of ['death_animate_dead', 'death_death_call']) {
      expect(cast(eirin, revival).error).toContain('勾魂');
      expect(eirin.mana).toBe(200);
    }
    expect(getAvailableCorpseHp(state, archers, catalog)).toBe(computeUnitStats(archers, state, catalog).maxHp);
    const raised = cast(remilia, spellId);
    expect(raised.ok, raised.error).toBe(true);
    expect(Object.values(state.units).find(u => u.summonKind === 'raised')).toMatchObject({
      side: remilia.side, defId: creatureId, status: 'alive',
    });
    expect(archers.status).toBe('dead');
    expect(getAvailableCorpseHp(state, archers, catalog)).toBe(0);
  });

  it('先以普通伤害击杀两名、再勾魂全灭时，原地复生只能救回前两名', () => {
    const { state, remilia, eirin, archers, cast } = reapingBattle();
    archers.count = archers.maxCount = 3;
    const hp = computeUnitStats(archers, state, catalog).maxHp;
    applyDamageToUnit(state, archers, 2 * hp, catalog, []);
    expect(cast(remilia, 'death_hand_of_death').ok).toBe(true);
    expect(archers).toMatchObject({ status: 'dead', soulReapedCount: 1 });
    const result = cast(eirin, 'death_animate_dead');
    expect(result.ok, result.error).toBe(true);
    expect(archers).toMatchObject({ status: 'alive', count: 2, currentHp: hp });
    expect(cast(eirin, 'death_death_call').error).toContain('勾魂');
  });

  it.each([12, 13])('平地相距 %i 格时按月狂赤瞳的新射程结算', distance => {
    const { state, remilia, fur, maiden } = battle();
    remilia.pos = offsetToAxial(2, 12);
    fur.pos = offsetToAxial(2 + distance, 12);
    state.turnQueue = [maiden.id];
    const cast = castSpellAsUnit(state, remilia, { spellId: 'order_berserk', targetUnitId: fur.id }, { ensureKnown: true });
    if (distance === 12) {
      expect(cast.ok, cast.error).toBe(true);
      expect(fur.statusEffects.berserkRounds).toBeGreaterThan(0);
    } else {
      expect(cast.ok).toBe(false);
      expect(cast.error).toMatch(/距离|射程|范围/);
      expect(fur.statusEffects.berserkRounds).toBeUndefined();
      expect(remilia.mana).toBe(200);
    }
  });
});

describe('封魔斩魂与赤星叩关', () => {
  it('封魔斩魂覆盖友军，重施刷新到五轮，并可被驱散', () => {
    const { state, eirin, dog, maiden, fur } = battle();
    maiden.abilities.magicImmune = true;
    const cast = () => {
      fur.hasActedThisRound = false;
      state.turnQueue = [fur.id];
      return castSpellAsUnit(state, eirin, { spellId: 'life_soul_slash' }, { ensureKnown: true });
    };
    expect(cast().ok).toBe(true);
    expect([eirin, dog].map(u => u.statusEffects.soulSlashRounds)).toEqual([5, 5]);
    expect([maiden, fur].map(u => u.statusEffects.soulSlashRounds)).toEqual([undefined, undefined]);
    nextRound(state);
    expect(dog.statusEffects.soulSlashRounds).toBe(4);
    expect(cast().ok).toBe(true);
    expect(dog.statusEffects.soulSlashRounds).toBe(5);
    state.turnQueue = [dog.id];
    dog.hasActedThisRound = false;
    expect(castSpellAsUnit(state, eirin, { spellId: 'order_dispel', targetUnitId: dog.id }, { ensureKnown: true }).ok).toBe(true);
    expect(dog.statusEffects.soulSlashRounds).toBeUndefined();
    for (let round = 0; round < 4; round++) nextRound(state);
    expect(eirin.statusEffects.soulSlashRounds).toBe(1);
    nextRound(state);
    expect(eirin.statusEffects.soulSlashRounds).toBeUndefined();
  });

  it.each([
    { undead: false, dark: false, ratio: 0.15 },
    { undead: true, dark: false, ratio: 0.30 },
    { undead: false, dark: true, ratio: 0.30 },
    { undead: true, dark: true, ratio: 0.30 },
  ])('近战双击与反击分别结算斩魂，亡灵 $undead、暗系 $dark', ({ undead, dark, ratio }) => {
    const { state, dog, fur } = battle();
    dog.pos = { q: fur.pos.q - 1, r: fur.pos.r };
    dog.abilities = { doubleStrike: true };
    fur.abilities = { undead, darkNature: dark };
    for (const unit of [dog, fur]) {
      unit.statusEffects.soulSlashRounds = 5;
      unit.count = 1;
      unit.currentHp = unit.baseStats.maxHp = 2000;
      unit.baseStats.minDamage = unit.baseStats.maxDamage = 100;
      unit.baseStats.grazeChance = 0;
      unit.baseStats.magicResistance = 0.2;
    }
    fur.statusEffects.tempShieldHp = 10;
    state.activeUnitId = dog.id;
    const result = dispatchCombatCommand(state, { type: 'ATTACK', unitId: dog.id, targetId: fur.id }, catalog);
    expect(result.ok, result.error).toBe(true);
    const exchange = result.events.find(e => e.type === 'COMBAT_EXCHANGE')!;
    const attack = exchange.attackerStrike!, counter = exchange.defenderStrike!;
    const magic = (damage: number) => Math.round(damage * ratio * (dark ? 1.1 : 1) * 0.8);
    expect(attack.secondaryHits?.map(h => h.damage)).toEqual([magic(attack.damage - 10), magic(attack.followUpStrike!.damage)]);
    expect(counter.secondaryHits).toMatchObject([{ kind: 'soul_slash', damage: Math.round(counter.damage * 0.15 * 0.8) }]);
  });

  it.each(['远程', '全额护盾', '魔免'] as const)('封魔斩魂在%s情形不会造成附伤', (scenario) => {
    const { state, archers, dog } = battle();
    const ranged = scenario === '远程';
    archers.pos = { q: dog.pos.q + (ranged ? 4 : 1), r: dog.pos.r };
    archers.statusEffects.soulSlashRounds = 5;
    dog.currentHp = dog.baseStats.maxHp = 5000;
    if (scenario === '全额护盾') dog.statusEffects.tempShieldHp = 100000;
    if (scenario === '魔免') dog.abilities.magicImmune = true;
    state.activeUnitId = archers.id;
    const result = dispatchCombatCommand(state, { type: 'ATTACK', unitId: archers.id, targetId: dog.id, forceMelee: !ranged }, catalog);
    expect(result.ok, result.error).toBe(true);
    const strike = result.events.find(e => e.type === 'COMBAT_EXCHANGE')!.attackerStrike!;
    expect(strike.isRanged).toBe(ranged);
    expect(strike.damage).toBeGreaterThan(0);
    expect(strike.secondaryHits?.some(hit => hit.kind === 'soul_slash') ?? false).toBe(false);
  });

  it.each(['空地', '城墙', '三级高耸障碍', '场边', '友军', '敌军'] as const)('赤星叩关击退多格飞行单位，逐段结算%s碰撞', (scenario) => {
    const { state, eirin, archers, dog, fur } = battle();
    archers.footprint = '2x1';
    archers.abilities = { flying: true };
    archers.pos = offsetToAxial(14, 8);
    eirin.pos = { q: archers.pos.q - 3, r: archers.pos.r };
    const frontQ = Math.max(...getUnitOccupiedHexes(archers).map(h => h.q));
    const second = { q: frontQ + 2, r: archers.pos.r };
    const tile = state.tiles[hexKey(second)];
    const bystander = scenario === '友军' ? dog : scenario === '敌军' ? fur : undefined;
    if (bystander) bystander.pos = second;
    if (scenario === '场边') delete state.tiles[hexKey(second)];
    if (scenario === '城墙') tile.terrain = 'wall';
    if (scenario === '三级高耸障碍') Object.assign(tile, { elevation: 3, blocksGround: true, losObstruction: 'full' });
    for (const u of [archers, dog, fur]) {
      u.currentHp = u.baseStats.maxHp = 2000;
      u.baseStats.grazeChance = u.baseStats.magicResistance = 0;
    }
    if (bystander) bystander.abilities = { fireResistant: scenario === '敌军' };
    const bolt = catalog.spells.chaos_fire_bolt;
    const power = createSpellCastPowerContext(state, eirin, bolt, catalog).calcPower(bolt.damageBase!, 0.5);
    const start = { ...archers.pos };
    const result = castSpellAsUnit(state, eirin, { spellId: 'chaos_red_star_ram', targetUnitId: archers.id }, { ensureKnown: true });
    expect(result.ok, result.error).toBe(true);
    const impact = result.events.find(e => e.type === 'SPELL_CAST')!;
    const crash = scenario !== '空地';
    expect(archers.pos).toEqual({ q: start.q + (crash ? 1 : 2), r: start.r });
    expect(impact.damageMap?.[archers.id].damage).toBe(Math.round(power * 0.8) + (crash ? Math.round(power * 0.5) : 0));
    if (bystander) {
      const damage = Math.round(power * 1.2 * (bystander.abilities.fireResistant ? 0.5 : 1));
      expect(impact.damageMap?.[bystander.id].damage).toBe(damage);
      expect(bystander.currentHp).toBe(2000 - damage);
    }
  });
});

describe('魔理沙的星陨终末决策', () => {
  it.each([
    [0, 1, false], [0, 2, true], [1, 2, false], [1, 3, true],
    [3, 5, false], [3, 6, true],
  ] as const)('己方另有 %i 队，敌方 %i 队时，AI 考虑施放为 %s', (allyCount, enemyCount, allowed) => {
    const map = buildShrineNightBattleMap();
    const { state } = createBattleState({
      mapWidth: map.width, mapHeight: map.height, tiles: map.tiles,
      leftSlots: [
        { kind: 'hero', defId: 'hero_marisa', col: 4, row: 8 },
        { kind: 'creature', defId: 'crimson_star_dragon', count: 10, col: 5, row: 12 },
        ...Array.from({ length: allyCount }, (_, i) => ({
          kind: 'creature' as const, defId: 'kedama', count: 1, col: 6, row: 5 + i,
        })),
      ],
      rightSlots: Array.from({ length: 6 }, (_, i) => ({
        kind: 'creature', defId: 'ofuda_archer', count: 30, col: 18, row: 5 + i,
      })),
      controllers: { left: 'human', right: 'human' }, seed: 814,
    }, catalog);
    const units = Object.values(state.units);
    const marisa = units.find(u => u.defId === 'hero_marisa')!;
    for (const enemy of units.filter(u => u.side !== marisa.side).slice(enemyCount)) {
      enemy.status = 'dead';
      enemy.count = 0;
      enemy.currentHp = 0;
    }
    const spellId = 'chaos_armageddon';
    marisa.knownSpellIds = [spellId];
    const intel = buildBattlefieldIntel(state, marisa, catalog, AI_DIFFICULTY_PROFILES.master);
    const action = evaluateBestSpellAction(state, marisa, intel, catalog);
    if (allowed) expect(action?.command).toMatchObject({ type: 'CAST_SPELL', spellId });
    else expect(action).toBeNull();
    if (allyCount === 0 && enemyCount === 1) {
      expect(castSpellAsUnit(state, marisa, { spellId }).ok).toBe(true);
    }
  });
});

describe('灭世天罚与吸收护盾', () => {
  const spell = catalog.spells.chaos_starfall;

  it('各档 AI 都跳过灭世天罚，玩家仍可对同一片敌阵施放', () => {
    const { state, eirin, archers, fur } = battle();
    eirin.knownSpellIds = [spell.id];
    eirin.mana = 200;
    state.activeUnitId = eirin.id;
    fur.pos = getHexNeighbors(archers.pos)[0];
    state.turnQueue = [archers.id];
    for (const profile of Object.values(AI_DIFFICULTY_PROFILES)) {
      const intel = buildBattlefieldIntel(state, eirin, catalog, profile);
      expect(evaluateBestSpellAction(state, eirin, intel, catalog)).toBeNull();
    }
    const result = castSpellAsUnit(state, eirin, { spellId: spell.id, targetHex: archers.pos });
    expect(result.ok, result.error).toBe(true);
    expect(eirin.pendingStarfall?.center).toEqual(archers.pos);
  });

  it.each(['casual', 'standard', 'master'] as const)('%s 档射手整队避开敌我双方的落星，再由施法者实际引爆', (difficulty) => {
    const { state, archers, eirin, fur } = battle();
    archers.footprint = '2x1';
    archers.abilities.noMelee = true;
    archers.baseStats.speed = 8;
    const center = { q: archers.pos.q + 5, r: archers.pos.r };
    const other = { q: archers.pos.q - 2, r: archers.pos.r };
    eirin.pos = { q: archers.pos.q - 6, r: archers.pos.r };
    const radius = spell.aoeRadius!;
    eirin.pendingStarfall = { center, radius, power: 300 };
    fur.pendingStarfall = { center: other, radius, power: 220 };
    expect(hexDistance(center, archers.pos)).toBe(radius + 1);
    expect(getUnitOccupiedHexes(archers).some((h) => hexDistance(center, h) === radius)).toBe(true);
    state.activeUnitId = archers.id;
    state.turnQueue = [eirin.id, fur.id];
    eirin.hasActedThisRound = false;
    const rng = { ...state.rng };
    const cmd = chooseTacticalAiCommand(state, catalog, { difficulty });
    expect(state.rng).toEqual(rng);
    expect(cmd?.type).toBe('MOVE');
    const result = dispatchCombatCommand(state, cmd!, catalog);
    expect(result.ok, result.error).toBe(true);
    expect(getUnitOccupiedHexes(archers).every((h) => hexDistance(center, h) > radius + 2 && hexDistance(other, h) > radius + 2)).toBe(true);
    const impact = result.events.find((e) => e.type === 'SPELL_CAST' && e.phase === 'impact');
    expect(impact).toBeDefined();
    if (impact?.type === 'SPELL_CAST') expect(impact.affectedUnitIds).not.toContain(archers.id);
  });

  it('施法者本轮已行动，慢速射手无法一步出圈时先向边缘移动', () => {
    const { state, archers, eirin, fur } = battle();
    const center = { ...archers.pos };
    archers.baseStats.speed = 1;
    archers.abilities.noMelee = true;
    eirin.pos = { q: center.q - 4, r: center.r };
    eirin.pendingStarfall = { center, radius: 3, power: 300 };
    eirin.hasActedThisRound = true;
    state.activeUnitId = archers.id;
    state.turnQueue = [fur.id];
    const cmd = chooseTacticalAiCommand(state, catalog);
    expect(cmd?.type).toBe('MOVE');
    expect(dispatchCombatCommand(state, cmd!, catalog).ok).toBe(true);
    expect(hexDistance(center, archers.pos)).toBe(1);
  });

  it('圈外近战部队不会为了追击走进落点', () => {
    const { state, fur, eirin, remilia, maiden, dog } = battle();
    const center = { q: fur.pos.q - 6, r: fur.pos.r };
    eirin.pos = center;
    remilia.pos = { q: center.q - 1, r: center.r };
    maiden.pos = { q: center.q, r: center.r - 1 };
    dog.pos = { q: center.q - 2, r: center.r };
    eirin.pendingStarfall = { center, radius: 3, power: 300 };
    state.activeUnitId = fur.id;
    state.turnQueue = [eirin.id];
    const cmd = chooseTacticalAiCommand(state, catalog, { difficulty: 'casual' });
    expect(dispatchCombatCommand(state, cmd!, catalog).ok).toBe(true);
    expect(getUnitOccupiedHexes(fur).every((h) => hexDistance(center, h) > 5)).toBe(true);
  });

  it('落星前走不出六圈时，射手优先从全伤区撤到两成伤害的外圈', () => {
    const { state, archers, eirin } = battle();
    const center = { q: archers.pos.q - 4, r: archers.pos.r };
    archers.baseStats.speed = 1;
    eirin.pendingStarfall = { center, radius: 4, power: 200 };
    state.activeUnitId = archers.id;
    state.turnQueue = [eirin.id];
    eirin.hasActedThisRound = false;
    const cmd = chooseTacticalAiCommand(state, catalog);
    expect(cmd?.type).toBe('MOVE');
    expect(dispatchCombatCommand(state, cmd!, catalog).ok).toBe(true);
    expect(hexDistance(center, archers.pos)).toBe(5);
  });

  it.each([
    { anchor: -5, ally: false, factor: 1 },
    { anchor: 5, ally: false, factor: 0.2 },
    { anchor: -7, ally: true, factor: 0.2 },
    { anchor: 7, ally: true, factor: 0 },
  ])('双格单位按最近占地格受伤一次（锚点偏移 $anchor，友军 $ally）', ({ anchor, ally, factor }) => {
    const { state, eirin, dog, archers } = battle();
    const target = ally ? dog : archers;
    const center = offsetToAxial(12, 10);
    target.pos = { q: center.q + anchor, r: center.r };
    target.footprint = '2x1';
    target.baseStats.grazeChance = 0;
    target.baseStats.magicResistance = 0.25;
    const resistance = computeUnitStats(target, state, catalog).magicResistance;
    eirin.pendingStarfall = { center, radius: spell.aoeRadius!, power: 200 };
    eirin.hasActedThisRound = false;
    state.turnQueue = [eirin.id];
    const events: CombatEvent[] = [];
    advanceTurn(state, catalog, events);
    const impact = events.find(e => e.type === 'SPELL_CAST' && e.phase === 'impact');
    if (impact?.type !== 'SPELL_CAST') throw new Error('缺少落星事件');
    expect(impact.affectedUnitIds.filter(id => id === target.id)).toHaveLength(factor ? 1 : 0);
    expect(impact.damageMap?.[target.id]?.damage ?? 0).toBe(Math.round(200 * factor * (1 - resistance)));
  });

  it('无法移动与完全魔免的射手仍能在预警区开火', () => {
    for (const immune of [false, true]) {
      const { state, archers, eirin } = battle();
      eirin.pos = { q: archers.pos.q - 4, r: archers.pos.r };
      eirin.pendingStarfall = { center: { ...archers.pos }, radius: 3, power: 300 };
      state.activeUnitId = archers.id;
      archers.abilities.magicImmune = immune;
      if (!immune) archers.statusEffects.boundRounds = 2;
      const cmd = chooseTacticalAiCommand(state, catalog, { difficulty: 'casual' });
      expect(cmd?.type).toBe('ATTACK');
      expect(dispatchCombatCommand(state, cmd!, catalog).ok).toBe(true);
    }
  });

  it('可在 22 格落印，越界不扣费，施法威力略高于星穹湮灭', () => {
    const { state, eirin, archers } = battle();
    expect(catalog.heroes.hero_marisa.knownSpellIds).toContain(spell.id);
    expect(spell).toMatchObject({ level: 5, alignment: 'chaos', spellCardPrefix: '终符', aoeRadius: 4 });
    const atDistance = (distance: number) => Object.values(state.tiles).find((tile) => hexDistance(eirin.pos, tile) === distance)!;
    const cast = (distance: number) => castSpellAsUnit(state, eirin, { spellId: spell.id, targetHex: atDistance(distance) }, { ensureKnown: true, mana: 20 });
    expect(atDistance(23)).toBeDefined();
    expect(cast(23).ok).toBe(false);
    expect(eirin.mana).toBe(20);
    expect(eirin.pendingStarfall).toBeUndefined();
    state.turnQueue = [archers.id];
    const baseline = createSpellCastPowerContext(state, eirin, catalog.spells.chaos_disintegrate, catalog).calcPower(85, 1);
    const result = cast(22);
    expect(result.ok, result.error).toBe(true);
    expect(eirin.mana).toBe(8);
    expect(eirin.pendingStarfall!.power / baseline).toBeGreaterThan(1.09);
    expect(eirin.pendingStarfall!.power / baseline).toBeLessThan(1.12);
  });

  it('他人行动与施法者跳过行动均保留落印，落星按当时占地波及敌我且只结算一次', () => {
    const { state, eirin, remilia, dog, maiden, archers, fur } = battle();
    const center = { q: eirin.pos.q + 7, r: eirin.pos.r };
    archers.pos = { ...center };
    state.turnQueue = [remilia.id];
    const cast = castSpellAsUnit(state, eirin, { spellId: spell.id, targetHex: center }, { ensureKnown: true });
    expect(cast.ok, cast.error).toBe(true);
    expect(cast.events.find((e) => e.type === 'SPELL_CAST')).toMatchObject({ phase: 'mark', affectedUnitIds: [] });
    expect(state.activeUnitId).toBe(remilia.id);
    const startCasterTurn = () => {
      state.turnQueue = [eirin.id, remilia.id];
      eirin.hasActedThisRound = remilia.hasActedThisRound = false;
      const events: CombatEvent[] = [];
      advanceTurn(state, catalog, events);
      return events;
    };
    eirin.statusEffects.stunnedRounds = 1;
    expect(startCasterTurn().some((e) => e.type === 'UNIT_SKIPPED_TURN' && e.unitId === eirin.id)).toBe(true);
    expect(eirin.pendingStarfall?.center).toEqual(center);
    archers.pos = { q: center.q + 7, r: center.r };
    dog.footprint = '2x1';
    dog.pos = { q: center.q - 5, r: center.r };
    maiden.pos = { ...center };
    fur.pos = { q: center.q + 1, r: center.r };
    const events = startCasterTurn();
    const impact = events.find((e) => e.type === 'SPELL_CAST' && e.phase === 'impact');
    expect(impact?.type).toBe('SPELL_CAST');
    if (impact?.type !== 'SPELL_CAST') throw new Error('缺少落星事件');
    expect(events.findIndex((e) => e.type === 'TURN_STARTED' && e.unitId === eirin.id)).toBe(0);
    expect(events.indexOf(impact)).toBeGreaterThan(0);
    expect(impact.affectedUnitIds.sort()).toEqual([maiden.id, dog.id, fur.id].sort());
    for (const id of [maiden.id, dog.id, fur.id]) expect(impact.damageMap![id].damage).toBeGreaterThan(0);
    expect(state.activeUnitId).toBe(eirin.id);
    expect(eirin.pendingStarfall).toBeUndefined();
    expect(startCasterTurn().some((e) => e.type === 'SPELL_CAST')).toBe(false);
  });

  it('两名施法者的标记独立，落星击倒施法者后继续结算并交给下一单位', () => {
    const { state, eirin, remilia, dog, archers } = battle();
    const center = { ...eirin.pos };
    eirin.currentHp = 1;
    dog.pos = { q: center.q + 1, r: center.r };
    remilia.pos = { q: center.q + 6, r: center.r };
    for (const caster of [eirin, remilia]) {
      state.turnQueue = [archers.id];
      const targetHex = caster === eirin ? center : archers.pos;
      expect(castSpellAsUnit(state, caster, { spellId: spell.id, targetHex }, { ensureKnown: true }).ok).toBe(true);
    }
    eirin.hasActedThisRound = false;
    state.turnQueue = [eirin.id, archers.id];
    const events: CombatEvent[] = [];
    advanceTurn(state, catalog, events);
    const hit = events.find((e) => e.type === 'SPELL_CAST' && e.phase === 'impact');
    expect(hit).toMatchObject({ casterId: eirin.id, damageMap: { [dog.id]: { damage: expect.any(Number) } } });
    expect(eirin.status).toBe('knocked_out');
    expect(state.activeUnitId).toBe(archers.id);
    expect(remilia.pendingStarfall?.center).toEqual(archers.pos);
  });

  it('施法者提前倒下会撤除标记', () => {
    const { state, eirin, archers } = battle();
    state.turnQueue = [archers.id];
    expect(castSpellAsUnit(state, eirin, { spellId: spell.id, targetHex: archers.pos }, { ensureKnown: true }).ok).toBe(true);
    applyDamageToUnit(state, eirin, 99999, catalog, [], true, 'magic', archers);
    expect(eirin.status).toBe('knocked_out');
    expect(eirin.pendingStarfall).toBeUndefined();
  });

  it('双盾叠加后先消耗血祭，剩余结界继续吸收，耗尽时总盾量归零', () => {
    const { state, eirin, archers } = battle();
    const cast = (spellId: string) => {
      state.turnQueue = [archers.id];
      return castSpellAsUnit(state, eirin, { spellId }, { ensureKnown: true });
    };
    expect(cast('life_heavenly_shield').ok).toBe(true);
    const barrier = getUnitShield(eirin).hp;
    expect(barrier).toBeGreaterThan(0);
    state.physicalDamageTakenLastRound = { left: 0, right: 100 };
    expect(cast('chaos_war_blood_sacrifice').ok).toBe(true);
    expect(getUnitShield(eirin)).toEqual({ hp: barrier + 35, fraction: 1 });
    applyDamageToUnit(state, eirin, 15, catalog, []);
    expect(getUnitShield(eirin)).toEqual({ hp: barrier + 20, fraction: (barrier + 20) / (barrier + 35) });
    applyDamageToUnit(state, eirin, 21, catalog, []);
    expect(getUnitShield(eirin)).toEqual({ hp: barrier - 1, fraction: (barrier - 1) / (barrier + 35) });
    applyDamageToUnit(state, eirin, barrier - 1, catalog, []);
    expect(getUnitShield(eirin)).toEqual({ hp: 0, fraction: 0 });
  });
});

describe('混沌新法术、禁忌之书与极限火花', () => {
  it('地狱风车能同时转动满圈敌我部队，反转一格回到原位', () => {
    const { state, eirin, archers } = battle();
    const center = offsetToAxial(12, 8);
    const ring = getHexNeighbors(center);
    const units = Object.values(state.units);
    units.forEach((u, i) => { u.pos = ring[i]; u.footprint = '1x1'; });
    for (const rotation of ['clockwise', 'counterclockwise'] as const) {
      state.turnQueue = [archers.id];
      const res = castSpellAsUnit(state, eirin, { spellId: 'chaos_hell_windmill', targetHex: center, rotation }, { ensureKnown: true });
      expect(res.ok, res.error).toBe(true);
      expect(res.events.find((ev) => ev.type === 'SPELL_CAST')?.displacedUnits).toHaveLength(6);
      units.forEach((u, i) => expect(u.pos).toEqual(ring[(i + (rotation === 'clockwise' ? 5 : 0)) % 6]));
    }
  });

  it('风车可从远处越过障碍转动两圈，魔免与满魔抗单位沿各自的环移动', () => {
    const { state, eirin, archers, fur } = battle();
    const center = offsetToAxial(21, 9);
    eirin.pos = offsetToAxial(1, 9);
    expect(hexDistance(eirin.pos, center)).toBe(20);
    const cell = (q: number, r: number) => ({ q: center.q + q, r: center.r + r });
    archers.pos = cell(2, 0);
    archers.abilities.magicImmune = true;
    fur.pos = cell(1, 0);
    fur.baseStats.magicResistance = 1;
    for (const pos of [offsetToAxial(12, 9), cell(1, 1)]) {
      Object.assign(state.tiles[hexKey(pos)], { terrain: 'wall', blocksGround: true, losObstruction: 'full' });
    }
    const cast = (rotation: 'clockwise' | 'counterclockwise') => castSpellAsUnit(state, eirin,
      { spellId: 'chaos_hell_windmill', targetHex: center, rotation }, { ensureKnown: true });
    expect(cast('clockwise').ok).toBe(true);
    expect([archers.pos, fur.pos]).toEqual([cell(0, 2), cell(0, 1)]);
    expect(cast('counterclockwise').ok).toBe(true);
    expect([archers.pos, fur.pos]).toEqual([cell(2, 0), cell(1, 0)]);
  });

  it('风车受固定单位阻挡时保留堵塞队列，完全受阻不耗灵力', () => {
    const { state, eirin, archers, dog, fur, maiden } = battle();
    const center = offsetToAxial(13, 8);
    const ring = getHexNeighbors(center);
    eirin.pos = center;
    archers.pos = ring[0];
    dog.pos = ring[1];
    fur.pos = ring[4];
    maiden.pos = ring[5];
    maiden.statusEffects.sanctuary = true;
    const cast = () => castSpellAsUnit(state, eirin, { spellId: 'chaos_hell_windmill', targetHex: center, rotation: 'clockwise' }, { ensureKnown: true, mana: 10 });
    expect(cast().ok).toBe(true);
    expect([archers.pos, dog.pos, fur.pos, eirin.pos]).toEqual([ring[0], ring[1], ring[3], center]);
    fur.statusEffects.sanctuary = true;
    expect(cast().ok).toBe(false);
    expect(eirin.mana).toBe(10);
  });

  it('过载只给两次成功的伤害法术加价与增伤，延迟落星在落印时锁定威力', () => {
    const { state, eirin, remilia, dog, archers, fur } = battle();
    const bolt = catalog.spells.chaos_fire_bolt;
    const starfall = catalog.spells.chaos_starfall;
    archers.pos = { q: eirin.pos.q + 1, r: eirin.pos.r };
    archers.baseStats.grazeChance = archers.baseStats.magicResistance = 0;
    const boltBase = createSpellCastPowerContext(state, eirin, bolt, catalog).calcPower(bolt.damageBase!, 0.5);
    const starBase = createSpellCastPowerContext(state, eirin, starfall, catalog).calcPower(starfall.damageBase!, starfall.damageSpellPowerFactor!);
    const cast = (cmd: Parameters<typeof castSpellAsUnit>[2], mana = 30) => {
      fur.hasActedThisRound = false;
      state.turnQueue = [fur.id];
      return castSpellAsUnit(state, eirin, cmd, { ensureKnown: true, mana });
    };
    expect(cast({ spellId: 'chaos_mana_overload', targetUnitId: dog.id }).ok).toBe(false);
    expect(cast({ spellId: 'chaos_mana_overload', targetUnitId: eirin.id }).ok).toBe(true);
    expect(cast({ spellId: 'chaos_graze_ember', targetUnitId: remilia.id }).ok).toBe(true);
    expect(eirin.mana).toBe(27);
    expect(cast({ spellId: bolt.id, targetUnitId: archers.id }, 5).ok).toBe(false);
    expect(eirin.mana).toBe(5);
    expect(eirin.statusEffects.manaOverload?.charges).toBe(2);
    const hit = cast({ spellId: bolt.id, targetUnitId: archers.id });
    expect(hit.ok, hit.error).toBe(true);
    expect(hit.events.find((e) => e.type === 'SPELL_CAST')?.damageMap?.[archers.id].damage).toBe(Math.round(boltBase * 1.4));
    expect(eirin.mana).toBe(24);
    expect(eirin.statusEffects.manaOverload?.charges).toBe(1);
    expect(cast({ spellId: starfall.id, targetHex: archers.pos }).ok).toBe(true);
    expect(eirin.pendingStarfall?.power).toBeCloseTo(starBase * 1.4);
    expect(eirin.mana).toBe(15);
    expect(eirin.statusEffects.manaOverload).toBeUndefined();
    expect(cast({ spellId: bolt.id, targetUnitId: archers.id }).ok).toBe(true);
    expect(eirin.mana).toBe(27);
  });

  it('友军擦过敌方法术时回敬原施法者的完整火矢，每轮一次，按火抗和魔抗减伤', () => {
    const { state, eirin, dog, fur, archers } = battle();
    const bolt = catalog.spells.chaos_fire_bolt;
    const base = createSpellCastPowerContext(state, eirin, bolt, catalog).calcPower(bolt.damageBase!, 0.5);
    fur.pos = { q: dog.pos.q + 1, r: dog.pos.r };
    fur.count = 1;
    fur.currentHp = fur.baseStats.maxHp = 1000;
    fur.baseStats.grazeChance = 0;
    fur.baseStats.magicResistance = 0.5;
    fur.abilities.fireResist25 = true;
    dog.baseStats.grazeChance = 1;
    dog.baseStats.maxHp = dog.currentHp = 1000;
    state.turnQueue = [archers.id];
    expect(castSpellAsUnit(state, eirin, { spellId: 'chaos_graze_ember', targetUnitId: dog.id }, { ensureKnown: true }).ok).toBe(true);
    expect(dog.statusEffects.grazeEmber?.power).toBeCloseTo(base);
    const attack = () => {
      archers.hasActedThisRound = false;
      state.turnQueue = [archers.id];
      state.rng.seed = 7;
      const res = castSpellAsUnit(state, fur, { spellId: bolt.id, targetUnitId: dog.id }, { ensureKnown: true });
      expect(res.ok, res.error).toBe(true);
      expect(res.events.find((e) => e.type === 'SPELL_CAST' && e.spellId === bolt.id)).toMatchObject({ damageMap: { [dog.id]: { grazed: true } } });
      return res.events.filter((e) => e.type === 'SPELL_CAST' && e.spellId === 'chaos_graze_ember');
    };
    const returned = { casterId: dog.id, damageMap: { [fur.id]: { damage: Math.round(base * 0.5 * 0.75) } } };
    expect(attack()).toMatchObject([returned]);
    expect(attack()).toHaveLength(0);
    nextRound(state);
    expect(attack()).toMatchObject([returned]);
    nextRound(state);
    archers.count = 1;
    archers.pos = { q: dog.pos.q + 4, r: dog.pos.r };
    fur.pos = { q: dog.pos.q + 1, r: dog.pos.r - 2 };
    state.activeUnitId = archers.id;
    state.turnQueue = [fur.id];
    state.rng.seed = 7;
    const arrow = dispatchCombatCommand(state, { type: 'ATTACK', unitId: archers.id, targetId: dog.id }, catalog);
    expect(arrow.ok, arrow.error).toBe(true);
    expect(arrow.events.find((e) => e.type === 'SPELL_CAST' && e.spellId === 'chaos_graze_ember')).toMatchObject({
      casterId: dog.id, affectedUnitIds: [archers.id],
    });
    nextRound(state);
    expect(dog.statusEffects.grazeEmber).toBeUndefined();
  });

  it('魔法使可用初始灵力为自身施放擦火还礼，还击威力取自施印时的兵力', () => {
    const map = buildShrineNightBattleMap();
    flattenAllMapTiles(map.tiles, 1);
    const { state } = createBattleState({
      mapWidth: map.width, mapHeight: map.height, tiles: map.tiles,
      leftSlots: [{ kind: 'creature', defId: 'broom_caster', count: 10, col: 5, row: 8 }],
      rightSlots: [{ kind: 'creature', defId: 'ofuda_archer', count: 100, col: 10, row: 8 }],
      controllers: { left: 'human', right: 'human' }, seed: 814,
    }, catalog);
    const caster = Object.values(state.units).find((u) => u.defId === 'broom_caster')!;
    const enemy = Object.values(state.units).find((u) => u.side === 'right')!;
    const bolt = catalog.spells.chaos_fire_bolt;
    const power = createSpellCastPowerContext(state, caster, bolt, catalog).calcPower(bolt.damageBase!, 0.5);
    state.activeUnitId = caster.id;
    state.turnQueue = [enemy.id];
    const cast = dispatchCombatCommand(state, {
      type: 'CAST_SPELL', unitId: caster.id, spellId: 'chaos_graze_ember', targetUnitId: caster.id,
    }, catalog);
    expect(cast.ok, cast.error).toBe(true);
    expect(caster.mana).toBe(2);
    expect(caster.statusEffects.grazeEmber).toMatchObject({ casterId: caster.id, rounds: 3, power });
    caster.count = 1;
    enemy.baseStats.magicResistance = enemy.baseStats.grazeChance = 0;
    const events: CombatEvent[] = [];
    grantGrazeReward(state, caster, 3, catalog, enemy, events);
    expect(events.find((e) => e.type === 'SPELL_CAST')?.damageMap?.[enemy.id].damage).toBe(Math.round(power));
    const arrow = castSpellAsUnit(state, caster, { spellId: 'chaos_magic_arrow', targetUnitId: enemy.id }, { mana: caster.mana });
    expect(arrow.ok, arrow.error).toBe(true);
    expect(caster.mana).toBe(0);
  });

  it('禁忌之书以自身兵力计算过载威力，释放非伤害法术保留次数', () => {
    const map = buildShrineNightBattleMap();
    flattenAllMapTiles(map.tiles, 1);
    const { state } = createBattleState({
      mapWidth: map.width, mapHeight: map.height, tiles: map.tiles,
      leftSlots: [
        { kind: 'hero', defId: 'hero_marisa', col: 5, row: 8 },
        { kind: 'creature', defId: 'grimoire_familiar', count: 7, col: 8, row: 8 },
      ],
      rightSlots: [{ kind: 'creature', defId: 'ofuda_archer', count: 100, col: 12, row: 8 }],
      controllers: { left: 'human', right: 'human' }, seed: 19,
    }, catalog);
    const all = Object.values(state.units);
    const hero = all.find((u) => u.kind === 'hero')!;
    const book = all.find((u) => u.defId === 'grimoire_familiar')!;
    const enemy = all.find((u) => u.side === 'right')!;
    enemy.baseStats.grazeChance = enemy.baseStats.magicResistance = 0;
    const spell = catalog.spells.chaos_star_bolt;
    const raw = createSpellCastPowerContext(state, book, spell, catalog).calcPower(spell.damageBase!, 0.5);
    expect(book.mana).toBe(28);
    state.turnQueue = [book.id];
    expect(castSpellAsUnit(state, hero, { spellId: 'chaos_mana_overload', targetUnitId: book.id }).ok).toBe(true);
    state.turnQueue = [enemy.id];
    expect(castSpellAsUnit(state, book, { spellId: 'death_sorrow', targetUnitId: enemy.id }, { mana: book.mana }).ok).toBe(true);
    expect(book.statusEffects.manaOverload?.charges).toBe(2);
    const before = book.mana!;
    state.turnQueue = [enemy.id];
    const shot = castSpellAsUnit(state, book, { spellId: spell.id, targetUnitId: enemy.id }, { mana: before });
    expect(shot.ok, shot.error).toBe(true);
    expect(book.mana).toBe(before - spell.manaCost - 3);
    expect(shot.events.find((e) => e.type === 'SPELL_CAST')?.damageMap?.[enemy.id].damage).toBe(Math.round(raw * 1.4));
  });

  it('禁忌之书拥有五道术式和 28 灵力，新混沌法术可由魔理沙使用', () => {
    const book = catalog.creatures.grimoire_familiar;
    expect(book.baseStats.maxMana).toBe(28);
    expect(book.knownSpellIds).toEqual(['death_curse', 'chaos_star_bolt', 'chaos_misfortune', 'death_sorrow', 'death_raise_skeletons']);
    for (const id of ['chaos_hell_windmill', 'chaos_mana_overload', 'chaos_graze_ember']) {
      expect(catalog.heroes.hero_marisa.knownSpellIds).toContain(id);
      expect(catalog.spells[id].alignment).toBe('chaos');
    }
  });

  it('极限火花向各方发射两列共 42 格，第二列与跨列的大型敌军各受击一次', () => {
    const card = catalog.spellCards.marisa_master_spark;
    const origin = { q: 0, r: 0 };
    for (const direction of [...getHexNeighbors(origin), { q: 3, r: -2 }, { q: -2, r: -3 }]) {
      const ray = spellCardRay(origin, direction, card.lineLength!, () => true, card.lineWidth);
      const cells = new Set(ray.map(hexKey));
      expect(cells.size).toBe(42);
      expect(cells.has(hexKey(origin))).toBe(false);
      for (let i = 0; i < ray.length; i += 2) expect(hexDistance(ray[i], ray[i + 1])).toBe(1);
    }
    const { state, eirin, archers, fur } = battle();
    const { q, r } = eirin.pos;
    archers.pos = { q: q + 3, r: r + 1 };
    fur.pos = { q: q + 5, r };
    fur.footprint = '2x2';
    eirin.signatureSpellCardId = card.id;
    eirin.spellCardCharge = 100;
    eirin.mana = 30;
    state.activeUnitId = eirin.id;
    const res = dispatchCombatCommand(state, { type: 'DECLARE_SPELL_CARD', unitId: eirin.id, targetHex: { q: q + 1, r } }, catalog);
    expect(res.ok, res.error).toBe(true);
    const declaration = res.events.find((e) => e.type === 'SPELL_CARD_DECLARED');
    expect(Object.keys(declaration?.damageMap ?? {}).sort()).toEqual([archers.id, fur.id].sort());
  });
});

describe('英雄伤害法术平衡', () => {
  it.each([[1, 1], [0.55, 1.25], [0.1, 1.5], [0.05, 1.5]])('吸魂以施法时的 %s 血线结算全场', (ratio, multiplier) => {
    const { state, remilia, archers, fur } = battle();
    const spell = catalog.spells.death_life_drain;
    expect(spell).toMatchObject({ level: 4, manaCost: 8, damageBase: 25.5 });
    const { casterStats, calcPower } = createSpellCastPowerContext(state, remilia, spell, catalog);
    const expected = Math.round(calcPower(25.5, 0.45) * multiplier);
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

  it('放逐虚境在长手射程边缘可穿过石碑与部队，再远一格则拒绝施法', () => {
    const { state, eirin, archers, dog } = battle();
    const spellId = 'order_banish';
    const far = Object.values(state.tiles).find(t => hexDistance(eirin.pos, t) === LONG_SPELL_RANGE + 1)!;
    const ray = hexLine(eirin.pos, far);
    Object.assign(state.tiles[hexKey(ray[4])], { terrain: 'rock', elevation: 3, blocksGround: true, losObstruction: 'full' });
    dog.pos = ray[8];
    archers.pos = ray[LONG_SPELL_RANGE + 1];
    state.turnQueue = [archers.id];
    const cast = () => castSpellAsUnit(state, eirin, { spellId, targetUnitId: archers.id }, { mana: 20 });
    expect(cast().error).toContain('超出施法距离');
    expect(eirin.mana).toBe(20);
    archers.pos = ray[LONG_SPELL_RANGE];
    expect(checkSpellLineOfSight(state, eirin, [archers.pos], archers).canCast).toBe(false);
    const result = cast();
    expect(result.ok, result.error).toBe(true);
    expect(result.events.find(e => e.type === 'SPELL_CAST')?.damageMap?.[archers.id].damage).toBeGreaterThan(0);
  });

  it.each([
    ['普通死亡兵种', 'death', false, false, undefined, 0.35],
    ['自然召唤物', 'nature', true, false, 'summoned', 3.4],
    ['死亡召唤物', 'death', true, false, 'summoned', 3.8],
    ['原地招魂', 'life', false, false, 'raised', 3.8],
    ['死亡系幻象', 'death', true, true, 'illusion', 9.8],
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
  it('常世净域含施放轮最多保护三轮，第四轮开始可再次受到敌方法术', () => {
    const { state, eirin, archers } = battle();
    eirin.subSkills.spirituality = 5;
    archers.pos = getHexNeighbors(eirin.pos)[0];
    state.turnQueue = [archers.id];
    const start = state.round;
    const hit = () => castSpellAsUnit(state, archers, { spellId: 'order_ice_bolt', targetUnitId: eirin.id }, { ensureKnown: true });
    expect(castSpellAsUnit(state, eirin, { spellId: 'life_sanctuary', targetUnitId: eirin.id }).ok).toBe(true);
    for (const remaining of [3, 2, 1]) {
      expect(eirin.statusEffects.sanctuaryRounds).toBe(remaining);
      expect(hit().error).toContain('常世净域');
      nextRound(state);
    }
    expect(state.round).toBe(start + 3);
    expect(eirin.statusEffects.sanctuaryRounds).toBeUndefined();
    expect(hit().ok).toBe(true);
  });

  it('更换净域目标时新目标获得独立的三轮，驱散一并清除倒计时', () => {
    const { state, eirin, dog, archers } = battle();
    dog.pos = getHexNeighbors(eirin.pos)[0];
    const cast = (spellId: string, targetUnitId: string) => {
      state.turnQueue = [archers.id];
      archers.hasActedThisRound = false;
      return castSpellAsUnit(state, eirin, { spellId, targetUnitId });
    };
    expect(cast('life_sanctuary', eirin.id).ok).toBe(true);
    nextRound(state);
    expect(cast('life_sanctuary', dog.id).ok).toBe(true);
    expect(eirin.statusEffects.sanctuary).toBe(false);
    expect(eirin.statusEffects.sanctuaryRounds).toBeUndefined();
    expect(dog.statusEffects.sanctuaryRounds).toBe(3);
    expect(cast('order_dispel', dog.id).ok).toBe(true);
    expect(dog.statusEffects.sanctuary).toBe(false);
    expect(dog.statusEffects.sanctuaryRounds).toBeUndefined();
  });

  it('移动、减益法术与增益符卡保留净域，主动攻击时解除并触发昨日坐标', () => {
    const { state, eirin, archers } = battle();
    const start = { ...eirin.pos };
    const cast = (spellId: string, targetUnitId: string) => castSpellAsUnit(state, eirin, { spellId, targetUnitId }, { ensureKnown: true });
    expect(cast('order_yesterday_anchor', eirin.id).ok).toBe(true);
    expect(cast('life_sanctuary', eirin.id).ok).toBe(true);
    const dest = { q: start.q + 1, r: start.r };
    state.activeUnitId = eirin.id;
    expect(dispatchCombatCommand(state, { type: 'MOVE', unitId: eirin.id, to: dest }, catalog).ok).toBe(true);
    archers.pos = { q: dest.q + 1, r: dest.r };
    expect(cast('order_slow', archers.id).ok).toBe(true);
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

  it.each(['life_heal', 'order_precision'])('受护者施放 %s 后保留净域及剩余轮数', (spellId) => {
    const { state, eirin, archers } = battle();
    eirin.currentHp -= 10;
    Object.assign(eirin.statusEffects, { sanctuary: true, sanctuaryRounds: 2 });
    state.turnQueue = [archers.id];
    const result = castSpellAsUnit(state, eirin, { spellId, targetUnitId: eirin.id }, { ensureKnown: true });
    expect(result.ok, result.error).toBe(true);
    expect(eirin.statusEffects).toMatchObject({ sanctuary: true, sanctuaryRounds: 2 });
  });

  it('伤害法术选错目标保留净域，成功时在魔镜反射前解除', () => {
    const { state, eirin, archers } = battle();
    Object.assign(eirin.statusEffects, { sanctuary: true, sanctuaryRounds: 2 });
    archers.pos = getHexNeighbors(eirin.pos)[0];
    archers.statusEffects.magicMirror = true;
    const cast = (targetUnitId: string) => castSpellAsUnit(state, eirin, { spellId: 'order_ice_bolt', targetUnitId }, { ensureKnown: true });
    expect(cast(eirin.id).ok).toBe(false);
    expect(eirin.statusEffects).toMatchObject({ sanctuary: true, sanctuaryRounds: 2 });
    const result = cast(archers.id);
    expect(result.ok, result.error).toBe(true);
    expect(result.events.find(e => e.type === 'SPELL_CAST')?.damageMap?.[eirin.id]?.damage).toBeGreaterThan(0);
    expect(eirin.statusEffects.sanctuary).toBe(false);
    expect(eirin.statusEffects.sanctuaryRounds).toBeUndefined();
  });

  it('战术法术选格失败保留净域，成功升起高台即解除', () => {
    const { state, eirin } = battle();
    Object.assign(eirin.statusEffects, { sanctuary: true, sanctuaryRounds: 1 });
    const cast = (targetHex: typeof eirin.pos) => castSpellAsUnit(state, eirin, { spellId: 'order_raise_platform', targetHex }, { ensureKnown: true });
    expect(cast({ q: -999, r: -999 }).ok).toBe(false);
    expect(eirin.statusEffects).toMatchObject({ sanctuary: true, sanctuaryRounds: 1 });
    const result = cast(eirin.pos);
    expect(result.ok, result.error).toBe(true);
    expect(isUnitOnHighlandPlatform(state, eirin)).toBe(true);
    expect(eirin.statusEffects.sanctuary).toBe(false);
    expect(eirin.statusEffects.sanctuaryRounds).toBeUndefined();
  });

  it('伤害符卡仅在宣言成功时解除净域', () => {
    const { state, remilia, archers } = battle();
    Object.assign(remilia.statusEffects, { sanctuary: true, sanctuaryRounds: 2 });
    state.activeUnitId = remilia.id;
    remilia.spellCardCharge = 100;
    const command = { type: 'DECLARE_SPELL_CARD', unitId: remilia.id } as const;
    expect(dispatchCombatCommand(state, command, catalog).ok).toBe(false);
    expect(remilia.statusEffects).toMatchObject({ sanctuary: true, sanctuaryRounds: 2 });
    const result = dispatchCombatCommand(state, { ...command, targetHex: archers.pos }, catalog);
    expect(result.ok, result.error).toBe(true);
    expect(remilia.statusEffects.sanctuary).toBe(false);
    expect(remilia.statusEffects.sanctuaryRounds).toBeUndefined();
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

  it('神降按阶补回十、四、二、一名且首兵七成血，已消耗的尸骸、全灭兵队和红莲魔龙无法补员', () => {
    const map = buildShrineNightBattleMap();
    flattenAllMapTiles(map.tiles, 1);
    const ids = ['kedama', 'shrine_komainu', 'prayer_maiden', 'hakurei_seraph'];
    const { state } = createBattleState({
      mapWidth: map.width, mapHeight: map.height, tiles: map.tiles,
      leftSlots: [{ kind: 'hero', defId: 'hero_reimu', col: 3, row: 3 },
        ...ids.map((defId, i) => ({ kind: 'creature' as const, defId, count: 25, col: 5 + i * 3, row: 7 })),
        { kind: 'creature', defId: 'crimson_star_dragon', count: 5, col: 4, row: 12 }],
      rightSlots: [{ kind: 'creature', defId: 'ofuda_archer', count: 100, col: 20, row: 12 }],
      controllers: { left: 'human', right: 'human' }, seed: 102,
    }, catalog);
    const allies = Object.values(state.units).filter((u) => u.side === 'left');
    const caster = allies.find((u) => u.kind === 'hero')!;
    const stacks = ids.map((id) => allies.find((u) => u.defId === id)!);
    const dragon = allies.find((u) => u.defId === 'crimson_star_dragon')!;
    dragon.count = dragon.currentHp = 1;
    for (const u of stacks) u.count = u.currentHp = 1;
    const first = stacks[0];
    caster.currentHp = 20;
    const cast = () => castSpellAsUnit(state, caster, { spellId: 'life_divine_intervention' });
    const maxHp = computeUnitStats(caster, state, catalog).maxHp;
    const firstCast = cast();
    expect(firstCast.ok).toBe(true);
    expect(firstCast.events.find((e) => e.type === 'SPELL_CAST')?.affectedUnitIds).not.toContain(dragon.id);
    expect(dragon).toMatchObject({ count: 1, currentHp: 1 });
    expect(caster.currentHp).toBe(20 + Math.round(maxHp * 0.7));
    expect(stacks.map((u) => u.count)).toEqual([11, 5, 3, 2]);
    for (const u of stacks) {
      expect(u.status).toBe('alive');
      expect(u.currentHp).toBe(Math.round(computeUnitStats(u, state, catalog).maxHp * 0.7));
    }
    first.statusEffects.consumedCorpseHp = 10 * computeUnitStats(first, state, catalog).maxHp;
    stacks[1].count = 24;
    const wiped = stacks[3];
    applyDamageToUnit(state, wiped, 99999, catalog, []);
    expect(wiped.status).toBe('dead');
    expect(getAvailableCorpseHp(state, wiped, catalog)).toBeGreaterThan(0);
    const result = cast();
    expect(result.ok).toBe(true);
    expect(wiped).toMatchObject({ status: 'dead', count: 0, currentHp: 0 });
    expect(result.events.find((e) => e.type === 'SPELL_CAST')?.affectedUnitIds).not.toContain(wiped.id);
    expect(caster.currentHp).toBe(maxHp);
    expect(first.count).toBe(15);
    expect(stacks[1].count).toBe(25);
  });

  it('神降能补回上一轮和本轮的减员，连续施法也无法追回上上轮的折损', () => {
    const { state, eirin, dog } = battle();
    const hp = computeUnitStats(dog, state, catalog).maxHp;
    applyDamageToUnit(state, dog, (dog.count - 4) * hp, catalog, []);
    nextRound(state);
    applyDamageToUnit(state, dog, 2 * hp, catalog, []);
    nextRound(state);
    applyDamageToUnit(state, dog, hp, catalog, []);
    expect(dog.count).toBe(1);

    const cast = () => castSpellAsUnit(state, eirin, { spellId: 'life_divine_intervention' }, { ensureKnown: true });
    const result = cast();
    expect(result.ok, result.error).toBe(true);
    const frontHp = Math.round(hp * 0.7);
    expect(result.events.find((e) => e.type === 'SPELL_CAST')?.reviveMap?.[dog.id]).toEqual({
      revivedCount: 3, healedHp: 2 * hp + frontHp,
    });
    expect(dog).toMatchObject({ count: 4, currentHp: frontHp });
    expect(cast().ok).toBe(true);
    expect(dog).toMatchObject({ count: 4, currentHp: hp });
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

  it.each([false, true])('残骸充足时尸灯与同一英雄的星穹湮灭等伤，残骸不足时按剩余生命结算（过载 %s）', (overloaded) => {
    const { state, remilia, dog, archers, fur } = battle();
    dog.count = 1;
    dog.maxCount = 500;
    dog.pos = { q: remilia.pos.q + 2, r: remilia.pos.r };
    archers.pos = { q: remilia.pos.q + 1, r: remilia.pos.r };
    archers.baseStats.magicResistance = 0;
    archers.baseStats.grazeChance = 0;
    remilia.subSkills = { ...remilia.subSkills, demonology: 5, pyromancy: 1 };
    if (overloaded) remilia.statusEffects.manaOverload = { rounds: 3, charges: 2 };
    state.turnQueue = [fur.id];
    const castDamage = (s: BattleState, spellId: string, targetUnitId: string) => {
      const cast = castSpellAsUnit(s, s.units[remilia.id], { spellId, targetUnitId }, { ensureKnown: true });
      expect(cast.ok, cast.error).toBe(true);
      return cast.events.find((e) => e.type === 'SPELL_CAST')?.damageMap?.[archers.id].damage;
    };
    const full = structuredClone(state);
    const reference = castDamage(structuredClone(state), 'chaos_disintegrate', archers.id);
    expect(reference).toBeGreaterThan(17);
    expect(castDamage(full, 'death_corpse_lantern', dog.id)).toBe(reference);
    dog.statusEffects.consumedCorpseHp = getAvailableCorpseHp(state, dog, catalog) - 17;
    expect(castDamage(state, 'death_corpse_lantern', dog.id)).toBe(Math.round(17 * (overloaded ? 1.4 : 1)));
    expect(getAvailableCorpseHp(state, dog, catalog)).toBe(0);
  });

  it('反魂幽曲对敌方生命系减疗五轮，重复施加不叠加，净化可提前恢复治疗', () => {
    const { state, remilia, archers, dog, maiden } = battle();
    const sing = () => {
      state.turnQueue = [maiden.id];
      maiden.hasActedThisRound = false;
      expect(castSpellAsUnit(state, remilia, { spellId: 'death_unholy_song' }).ok).toBe(true);
    };
    expect(catalog.spells.death_unholy_song).toMatchObject({ level: 3, manaCost: 5 });
    sing();
    sing();
    const heal = () => {
      archers.count = 10;
      return reviveAndHealUnit(state, archers, 100, catalog).healedHp;
    };
    expect(heal()).toBe(65);
    expect(dog.modifiers.some(m => m.spellId === 'death_unholy_song')).toBe(false);
    cleanseNegativeEffects(archers);
    expect(heal()).toBe(100);
    sing();
    for (let round = 0; round < 4; round++) nextRound(state);
    expect(heal()).toBe(65);
    nextRound(state);
    expect(heal()).toBe(100);
  });

  it('彼岸献祭以祭品剩余总生命的 150% 治疗友军并补员', () => {
    const { state, remilia, dog, maiden, eirin } = battle();
    dog.count = 1;
    maiden.count = 2;
    maiden.currentHp = 9;
    const donorHp = computeUnitStats(maiden, state, catalog).maxHp + maiden.currentHp;
    state.turnQueue = [eirin.id];
    const result = castSpellAsUnit(state, remilia, {
      spellId: 'death_sacrifice', targetUnitId: maiden.id, secondTargetUnitId: dog.id,
    });
    expect(result.ok, result.error).toBe(true);
    expect(maiden.status).toBe('dead');
    const cast = result.events.find(event => event.type === 'SPELL_CAST');
    expect(cast?.healMap?.[dog.id]).toBe(Math.round(donorHp * 1.5));
    expect(dog.count).toBeGreaterThan(1);
  });

  it('毒瘴妖免疫单体毒法术，瘴疫越过施法者，同时波及敌我其他活体', () => {
    const map = buildShrineNightBattleMap();
    flattenAllMapTiles(map.tiles, 1);
    const { state } = createBattleState({
      mapWidth: map.width, mapHeight: map.height, tiles: map.tiles,
      leftSlots: [
        { kind: 'hero', defId: 'hero_remilia', col: 3, row: 8 },
        { kind: 'creature', defId: 'miasma_venom_youkai', count: 4, col: 5, row: 8 },
        { kind: 'creature', defId: 'ofuda_archer', count: 40, col: 3, row: 5 },
      ],
      rightSlots: [
        { kind: 'creature', defId: 'miasma_venom_youkai', count: 3, col: 8, row: 6 },
        { kind: 'creature', defId: 'kedama', count: 100, col: 9, row: 8 },
      ],
      controllers: { left: 'human', right: 'human' }, seed: 814,
    }, catalog);
    const units = Object.values(state.units);
    const caster = units.find((u) => u.kind === 'hero')!;
    const venom = units.filter((u) => u.defId === 'miasma_venom_youkai');
    const enemy = venom.find((u) => u.side !== caster.side)!;
    const living = units.find((u) => u.defId === 'kedama')!;
    const ally = units.find((u) => u.defId === 'ofuda_archer')!;
    const before = venom.map((u) => [u.currentHp, u.count]);
    const poison = castSpellAsUnit(state, caster, { spellId: 'death_poison', targetUnitId: enemy.id }, { ensureKnown: true, mana: 20 });
    expect(poison.ok).toBe(false);
    expect(poison.error).toContain('毒免');
    expect(caster.mana).toBe(20);
    state.turnQueue = [living.id];
    const plague = castSpellAsUnit(state, caster, { spellId: 'death_plague' }, { ensureKnown: true });
    expect(plague.ok, plague.error).toBe(true);
    const event = plague.events.find((e) => e.type === 'SPELL_CAST');
    expect(event?.affectedUnitIds).toContain(living.id);
    expect(event?.affectedUnitIds).toContain(ally.id);
    expect(event?.affectedUnitIds).not.toContain(caster.id);
    expect(event?.damageMap?.[caster.id]).toBeUndefined();
    expect(caster.statusEffects.plaguePower ?? 0).toBe(0);
    expect(living.statusEffects.plaguePower).toBeGreaterThan(0);
    expect(venom.map((u) => [u.currentHp, u.count])).toEqual(before);
    for (const u of venom) {
      expect(event?.affectedUnitIds).not.toContain(u.id);
      expect(event?.damageMap?.[u.id]).toBeUndefined();
      expect(u.statusEffects.poisonPower).toBeUndefined();
      expect(u.statusEffects.plaguePower).toBeUndefined();
    }
  });

  it('谢幕按施法时整队的普攻造成 150% 伤害，护命后保留，被敌方击杀只还击一次', () => {
    const { state, remilia, dog, archers } = battle();
    expect(castSpellAsUnit(state, remilia, { spellId: 'death_farewell', targetUnitId: dog.id }).ok).toBe(true);
    const castCount = dog.count;
    expect(dog.statusEffects.farewell).toMatchObject({ count: castCount, rounds: 5 });
    dog.count = 1;
    dog.statusEffects.guardianAngelLives = 1;
    const events: CombatEvent[] = [];
    const hit = () => applyDamageToUnit(state, dog, 10000, catalog, events, true, 'physical', archers);
    hit();
    expect(dog.status).toBe('alive');
    expect(dog.statusEffects.farewell?.count).toBe(castCount);
    expect(events.some((e) => e.type === 'SPELL_CAST')).toBe(false);
    const expected = rollStrikeDamage({ ...state, rng: { ...state.rng } }, { ...dog, count: castCount },
      archers, false, true, 1, 'clear', 1, catalog, 0, 1.5).damage;
    dog.baseStats = { ...dog.baseStats, attack: 1, minDamage: 1, maxDamage: 1 };
    hit();
    hit();
    const counters = events.filter((e) => e.type === 'SPELL_CAST');
    expect(counters).toHaveLength(1);
    expect(counters[0]).toMatchObject({ spellId: 'death_farewell', casterId: dog.id, affectedUnitIds: [archers.id] });
    expect(counters[0].damageMap?.[archers.id].damage).toBe(expected);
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

  it('两轮内全队可反复借镜，成功与失败均不消耗镜面或续期', () => {
    const { state, eirin, maiden, archers, dog } = battle();
    maiden.pos = offsetToAxial(3, 10);
    archers.pos = offsetToAxial(26, 10);
    const pos = offsetToAxial(15, 10);
    const shoot = (targetUnitId: string, caster = maiden) => {
      state.turnQueue = [dog.id];
      dog.hasActedThisRound = false;
      return castSpellAsUnit(state, caster, { spellId: 'order_ice_bolt', targetUnitId }, { ensureKnown: true });
    };
    expect(shoot(archers.id).ok).toBe(false);
    expect(castSpellAsUnit(state, eirin, { spellId: 'order_rift_mirror', targetHex: pos }).ok).toBe(true);
    expect(shoot(eirin.id).ok).toBe(false);
    expect(state.battleSpellFlags.riftMirrors?.left?.pos).toEqual(pos);
    const expiry = state.round + 2;
    const expectMirrorShot = (caster: typeof maiden) => {
      const shot = shoot(archers.id, caster);
      expect(shot.ok, shot.error).toBe(true);
      expect(shot.events.find(e => e.type === 'SPELL_CAST')).toMatchObject({ casterId: caster.id, originHex: pos });
      expect(state.battleSpellFlags.riftMirrors?.left).toEqual({ pos, expiresRound: expiry });
    };
    expectMirrorShot(maiden);
    expectMirrorShot(eirin);
    nextRound(state);
    expectMirrorShot(maiden);
    nextRound(state);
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
    expect(state.battleSpellFlags.riftMirrors?.left?.pos).toEqual(mirrorHex);
  });

  it('双方各有一面折镜，重新布镜只刷新己方的两轮期限', () => {
    const { state, eirin, archers, dog } = battle();
    const place = (unit: typeof eirin, col: number) => {
      state.turnQueue = [dog.id];
      dog.hasActedThisRound = false;
      return castSpellAsUnit(state, unit,
        { spellId: 'order_rift_mirror', targetHex: offsetToAxial(col, 10) }, { ensureKnown: true });
    };
    expect(place(eirin, 9).ok).toBe(true);
    expect(place(archers, 18).ok).toBe(true);
    nextRound(state);
    expect(place(eirin, 11).ok).toBe(true);
    const mirrors = state.battleSpellFlags.riftMirrors!;
    expect(mirrors.left?.pos).toEqual(offsetToAxial(11, 10));
    expect(mirrors.right?.pos).toEqual(offsetToAxial(18, 10));
    nextRound(state);
    expect(mirrors.left).toBeDefined();
    expect(mirrors.right).toBeUndefined();
    nextRound(state);
    expect(mirrors).toEqual({});
  });
});
