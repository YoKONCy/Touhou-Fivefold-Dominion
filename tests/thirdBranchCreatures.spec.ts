import { describe, it, expect, vi } from 'vitest';
import * as rng from '@core/rng';
import { createBattleState, dispatchCombatCommand, getUnitOccupiedHexes, getUnitReachableMap, previewAttack } from '@core/combatEngine';
import { dealDamageToUnit, rollStrikeDamage } from '@core/combat/damage';
import { createSpellCastPowerContext, previewSpellSummonForecast } from '@core/spells/summonForecast';
import { getActivePoison } from '@core/spells/poison';
import { cleanseNegativeEffects, reviveAndHealUnit } from '@core/spells/helpers';
import { getReceivedHealing, healFrontUnit } from '@core/combat/stackHealth';
import { getThrowLandings, recallLanding, traceChainPull } from '@core/combat/displacement';
import { checkSpellLineOfSight } from '@core/combat/terrainAndTrajectory';
import { advanceTurn } from '@core/combat/turnFlow';
import { chooseTacticalAiCommand } from '@ai/tacticalAi';
import { hexKey, offsetToAxial } from '@core/hex';
import { computeUnitStats } from '@core/modifiers';
import { buildFactionArmySlots, TOUHOU_CATALOG as catalog, createReimuVsMarisaBattle } from '@data/battlePresets';
import { buildShrineNightBattleMap } from '@data/definitions';
import type { BattleUnit, CombatCommand, CombatEvent } from '@core/types';
import { flattenAllMapTiles } from './helpers/testUtils';

type Slot = [string, number, number, number?];
const at = offsetToAxial;
function withRoll<T>(roll: number, action: () => T): T {
  const random = vi.spyOn(rng, 'nextRandom').mockReturnValue(roll);
  try { return action(); } finally { random.mockRestore(); }
}

function battle(left: Slot[], right: Slot[]) {
  const map = buildShrineNightBattleMap();
  flattenAllMapTiles(map.tiles, 0);
  const slots = (rows: Slot[]) => rows.map(([defId, col, row, count = 8]) => ({ kind: 'creature' as const, defId, col, row, count }));
  const { state } = createBattleState({
    mapWidth: map.width, mapHeight: map.height, tiles: map.tiles, seed: 42,
    leftSlots: slots(left), rightSlots: slots(right), controllers: { left: 'human', right: 'human' }
  }, catalog);
  const get = (id: string) => Object.values(state.units).find(u => u.defId === id)!;
  const turn = (u: BattleUnit) => { state.activeUnitId = u.id; u.hasActedThisRound = false; };
  const run = (cmd: CombatCommand) => dispatchCombatCommand(state, cmd, catalog);
  const cast = (u: BattleUnit, spellId: string, target: BattleUnit) => run({ type: 'CAST_SPELL', spellId, unitId: u.id, targetUnitId: target.id });
  const stats = (u: BattleUnit) => computeUnitStats(u, state, catalog);
  return { state, get, turn, run, cast, stats };
}

it('妖怪兔施放兔化后，AI 可立即突进先攻，随后轮到下一队行动', () => {
  const { state, get, turn, run, cast } = battle([['youkai_rabbit', 3, 10, 20]], [['kedama', 14, 10, 20]]);
  const rabbit = get('youkai_rabbit'), enemy = get('kedama');
  turn(rabbit);
  state.turnQueue = [enemy.id];
  expect(previewAttack(state, rabbit.id, enemy.id, catalog).valid).toBe(false);
  expect(cast(rabbit, 'order_rabbit_transform', rabbit).ok).toBe(true);
  const action = chooseTacticalAiCommand(state, catalog);
  expect(action).toMatchObject({ type: 'ATTACK', unitId: rabbit.id, targetId: enemy.id });
  const result = run(action!);
  expect(result.ok, result.error).toBe(true);
  expect(result.events.find(e => e.type === 'COMBAT_EXCHANGE')?.mode).toBe('attacker_first');
  expect(state.pendingPostSpellActionUnitId).toBeUndefined();
  expect(state.activeUnitId).toBe(enemy.id);
  expect(run({ type: 'ATTACK', unitId: rabbit.id, targetId: enemy.id }).ok).toBe(false);
});

describe('力量兵种的重伤', () => {
  it.each([false, true])('鬼族先锋命中施加两轮重伤（反击 %s），治疗和补员共用减疗倍率', counter => {
    const { state, get, turn, run, stats } = battle([['might_oni_vanguard', 6, 10, 20]], [['might_lava_behemoth', 7, 10, 2]]);
    const oni = get('might_oni_vanguard'), target = get('might_lava_behemoth');
    const actor = counter ? target : oni;
    turn(actor);
    state.turnQueue = [actor.id, counter ? oni.id : target.id];
    expect(run({ type: 'ATTACK', unitId: actor.id, targetId: counter ? oni.id : target.id }).ok).toBe(true);
    expect(target.statusEffects.woundRounds).toBe(2);
    target.currentHp = 1;
    expect(healFrontUnit(target, stats(target).maxHp, 100, state)).toBe(35);
    target.count = 1;
    target.currentHp = stats(target).maxHp;
    expect(reviveAndHealUnit(state, target, 100, catalog)).toEqual({ revivedCount: 1, healedHp: 35 });
    for (const expected of [35, 100]) {
      const round = state.round;
      state.turnQueue = [];
      state.waitQueue = [];
      advanceTurn(state, catalog, []);
      expect(state.round).toBe(round + 1);
      expect(getReceivedHealing(target, 100, state)).toBe(expected);
    }
  });

  it('近钩重伤不会缩短先锋的两轮重伤，格挡则不会被致伤', () => {
    const { state, get, turn, run } = battle([['red_chain_warrior', 6, 10, 1]], [['ofuda_archer', 12, 10, 30]]);
    const warrior = get('red_chain_warrior'), target = get('ofuda_archer');
    function shoot() {
      turn(warrior);
      state.turnQueue = [warrior.id, target.id];
      return run({ type: 'ATTACK', unitId: warrior.id, targetId: target.id });
    }
    target.abilities.block = true;
    expect(withRoll(0, shoot).events.find(event => event.type === 'COMBAT_EXCHANGE')?.attackerStrike?.blocked).toBe(true);
    expect(target.statusEffects.woundRounds).toBeUndefined();
    target.statusEffects.woundRounds = 2;
    expect(withRoll(0.9, shoot).ok).toBe(true);
    expect(target.statusEffects.woundRounds).toBe(2);
    expect(getReceivedHealing(target, 100, state)).toBe(35);
  });

  it('同一宿敌被多队狂战士锁定只受一次重伤，最后一道锁定解除时恢复', () => {
    const { state, get, turn, run } = battle(
      [['might_berserker', 6, 10, 4], ['might_berserker', 7, 9, 4]], [['might_lava_behemoth', 7, 10, 10]],
    );
    const target = get('might_lava_behemoth');
    const berserkers = Object.values(state.units).filter(u => u.defId === 'might_berserker');
    for (const unit of berserkers) {
      target.hasRetaliatedThisRound = true;
      turn(unit);
      state.turnQueue = [unit.id, target.id];
      expect(run({ type: 'ATTACK', unitId: unit.id, targetId: target.id }).ok).toBe(true);
      expect(unit.statusEffects.duelTargetUnitId).toBe(target.id);
    }
    target.statusEffects.woundRounds = 2;
    expect(getReceivedHealing(target, 100, state)).toBe(35);
    cleanseNegativeEffects(target);
    for (const [i, unit] of berserkers.entries()) {
      expect(getReceivedHealing(target, 100, state)).toBe(35);
      dealDamageToUnit(state, unit, 99999, catalog, []);
      expect(getReceivedHealing(target, 100, state)).toBe(i === 0 ? 35 : 100);
    }
  });
});

describe('近战交战移动力', () => {
  it('按双方占地判定，移动指令使用减速后的步数，脱离后立即恢复', () => {
    const { state, get, stats, turn, run } = battle(
      [['kedama', 9, 10], ['taiko_drummer', 9, 11]], [['might_mountain_thrower', 7, 10]],
    );
    const unit = get('kedama'), enemy = get('might_mountain_thrower');
    unit.baseStats.speed = 10;
    const reach = () => getUnitReachableMap(state, unit, catalog).costs;
    const initiative = unit.baseStats.initiative;
    expect(stats(unit)).toMatchObject({ speed: 6, initiative });
    expect(stats(unit).breakdowns.speed).toContainEqual({ sourceName: '近战交战', deltaText: '-40%' });
    expect(stats(enemy).speed).toBe(Math.round(enemy.baseStats.speed * 0.6));
    expect(reach().get(hexKey(at(15, 10)))).toBe(6);
    expect(reach().has(hexKey(at(16, 10)))).toBe(false);
    turn(unit);
    expect(run({ type: 'MOVE', unitId: unit.id, to: at(16, 10) }).ok).toBe(false);
    expect(run({ type: 'MOVE', unitId: unit.id, to: at(15, 10) }).ok).toBe(true);
    expect(stats(unit).speed).toBe(10);
    unit.pos = at(9, 10);
    enemy.status = 'dead';
    expect(stats(unit).speed).toBe(10);
  });

  it.each([
    ['might_crimson_thunderbird', 6], ['arcane_hexer', 10], ['abyss_gap_devil', 10],
  ] as const)('%s 贴身时按其飞行或瞬移能力结算', (id, expectedSpeed) => {
    const { state, get, stats } = battle([[id, 6, 10]], [['kedama', 5, 10]]);
    const unit = get(id);
    unit.baseStats.speed = 10;
    expect(stats(unit).speed).toBe(expectedSpeed);
    const reach = getUnitReachableMap(state, unit, catalog).costs;
    expect(reach.has(hexKey(at(6 + expectedSpeed, 10)))).toBe(true);
    expect(reach.has(hexKey(at(7 + expectedSpeed, 10)))).toBe(id === 'abyss_gap_devil');
  });
});

describe('混沌与力量第三兵种线', () => {
  it('两翼 C 阵各有四个新阶位，开战后所有占地有效且无重叠', () => {
    for (const faction of ['chaos', 'might'] as const) for (const side of ['left', 'right'] as const) {
      const army = buildFactionArmySlots(faction, side, 'C');
      expect(army).toHaveLength(7);
      const added = army.filter(s => s.kind === 'creature').map(s => catalog.creatures[s.defId])
        .filter(d => d.branchTag === 'c' || d.branchTag === 't1_c');
      expect(added.map(d => d.tier).sort()).toEqual([1, 2, 3, 4]);
      const { state } = createReimuVsMarisaBattle({ mode: 'hotseat', lineupVariant: 'C', leftFaction: faction, rightFaction: faction, seed: 24 });
      const occupied = new Set<string>();
      for (const unit of Object.values(state.units)) for (const h of getUnitOccupiedHexes(unit)) {
        const key = hexKey(h);
        expect(state.tiles[key]).toBeDefined();
        expect(occupied.has(key)).toBe(false);
        occupied.add(key);
      }
    }
  });

  it('操纵保留人形原有行动，近战禁反击，连线独立于额外行动', () => {
    const { state, get, turn, run, cast, stats } = battle([['puppet_master', 4, 10], ['mobile_doll', 7, 10]], [['ofuda_archer', 9, 10, 100]]);
    const master = get('puppet_master'), doll = get('mobile_doll'), enemy = get('ofuda_archer');
    expect(stats(doll)).toMatchObject({ attack: 18, defense: 16, speed: 11, grazeChance: 0.25 });
    turn(master);
    state.turnQueue = [doll.id, enemy.id];
    const mana = master.mana;
    expect(cast(master, 'puppet_control', doll).ok).toBe(true);
    expect(master.mana).toBe(mana);
    expect(state.activeUnitId).toBe(doll.id);
    expect(stats(doll).defense).toBe(Math.round(16 * 1.5));
    expect(run({ type: 'WAIT', unitId: doll.id }).ok).toBe(false);
    expect(previewAttack(state, doll.id, enemy.id, catalog)).toMatchObject({ valid: true, willRetaliate: false });
    expect(run({ type: 'ATTACK', unitId: doll.id, targetId: enemy.id }).ok).toBe(true);
    expect(state.controlledPuppetId).toBeUndefined();
    expect(state.activeUnitId).toBe(doll.id);
    expect(stats(doll).defense).toBe(16);
    turn(master);
    expect(cast(master, 'puppet_control', doll).ok).toBe(false);
    master.status = 'dead';
    expect(stats(doll).speed).toBe(5);
    enemy.status = 'dead';
    expect(stats(doll)).toMatchObject({ attack: 16, defense: 14, speed: 9, grazeChance: 0.15 });
  });

  it('已走过本轮的人形仍可受操纵，操纵结束后不会再进入队列', () => {
    const { state, get, turn, run, cast } = battle([['puppet_master', 4, 10], ['mobile_doll', 7, 10]], [['kedama', 12, 10]]);
    const master = get('puppet_master');
    const doll = get('mobile_doll');
    const enemy = get('kedama');
    doll.hasActedThisRound = true;
    turn(master);
    master.mana = 0;
    state.turnQueue = [enemy.id];
    expect(cast(master, 'puppet_control', doll).ok).toBe(true);
    expect(run({ type: 'DEFEND', unitId: doll.id }).ok).toBe(true);
    expect(doll.hasActedThisRound).toBe(true);
    expect(state.activeUnitId).toBe(enemy.id);
    expect(state.turnQueue).not.toContain(doll.id);
  });

  it('召唤人形可连线，修缮可补员，全图召回绕过墙体并在后方择位', () => {
    const { state, get, turn, run, cast, stats } = battle([['puppet_master', 5, 10], ['hourai_doll', 18, 9]], [['kedama', 20, 12]]);
    const master = get('puppet_master'), doll = get('hourai_doll');
    turn(master);
    expect(run({ type: 'CAST_SPELL', unitId: master.id, spellId: 'puppet_summon', targetHex: at(7, 10) }).ok).toBe(true);
    const summoned = get('mobile_doll');
    expect(summoned.isSummoned).toBe(true);
    expect(stats(summoned).attack).toBe(18);
    doll.pos = at(19, 10);
    Object.assign(state.tiles[hexKey(at(12, 10))], { terrain: 'wall', elevation: 3, losObstruction: 'full' });
    expect(checkSpellLineOfSight(state, master, [doll.pos], doll).canCast).toBe(false);
    doll.count = 3;
    doll.currentHp = 1;
    turn(master);
    const manaBeforeRepair = master.mana ?? 0;
    const repair = cast(master, 'puppet_repair', doll);
    expect(repair.ok, repair.error).toBe(true);
    expect(master.mana).toBe(manaBeforeRepair - 4);
    expect(doll.count).toBeGreaterThan(3);
    expect(doll.count).toBeLessThanOrEqual(doll.maxCount);
    doll.pos = at(18, 9);
    master.facing = 'right';
    state.tiles[hexKey(at(4, 10))].terrain = 'wall';
    state.tiles[hexKey(at(12, 9))].terrain = 'wall';
    const dest = recallLanding(state, master, doll);
    expect(dest).toBeDefined();
    expect(dest).not.toEqual(at(4, 10));
    turn(master);
    expect(cast(master, 'puppet_recall', doll).ok).toBe(true);
    expect(doll.pos).toEqual(dest);
  });

  it.each([
    ['puppet_summon', 'mobile_doll', 92, 24, 6],
    ['puppet_summon_armed', 'hourai_doll', 124, 32, 6],
  ] as const)('单个大师施放 %s，按 2.7 只分配生命，合队保留余血', (spellId, defId, budget, front, cost) => {
    const { state, get, turn, run } = battle([['puppet_master', 4, 10, 1]], [['kedama', 19, 10]]);
    const master = get('puppet_master');
    const spell = catalog.spells[spellId];
    const hp = catalog.creatures[defId].baseStats.maxHp;
    const pos = at(6, 10);
    const summon = () => {
      turn(master);
      return run({ type: 'CAST_SPELL', unitId: master.id, spellId, targetHex: pos });
    };
    expect(previewSpellSummonForecast(state, master, spell, catalog)).toMatchObject({ count: 3, hpPool: budget, currentHp: front });
    master.mana = 5;
    expect(summon().ok).toBe(false);
    expect(master.mana).toBe(5);
    master.mana = 24;
    expect(summon().ok).toBe(true);
    expect(master.mana).toBe(24 - cost);
    const doll = get(defId);
    expect(doll).toMatchObject({ count: 3, currentHp: front, isSummoned: true });
    doll.currentHp -= 3;
    const totalAfterMerge = 2 * budget - 3;
    const nextCount = Math.ceil(totalAfterMerge / hp);
    const nextCurrentHp = totalAfterMerge - (nextCount - 1) * hp;
    expect(previewSpellSummonForecast(state, master, spell, catalog)?.mergedIntoExisting).toMatchObject({ nextCount, nextCurrentHp });
    expect(summon().ok).toBe(true);
    expect(doll).toMatchObject({ count: nextCount, currentHp: nextCurrentHp });
    expect(Object.values(state.units).filter(u => u.defId === defId)).toHaveLength(1);
    master.count = master.maxCount = 10;
    expect(previewSpellSummonForecast(state, master, spell, catalog)).toMatchObject({ count: 27, hpPool: 27 * hp });
  });

  it('一位大师按 3.5 只目标人形的生命修缮，修满后停止补员', () => {
    const { state, get, turn, cast } = battle([['puppet_master', 4, 10, 1], ['hourai_doll', 6, 10, 8]], [['kedama', 18, 10]]);
    const master = get('puppet_master'), doll = get('hourai_doll');
    doll.count = 1;
    doll.currentHp = 1;
    expect(previewSpellSummonForecast(state, master, catalog.spells.puppet_repair, catalog, doll)).toMatchObject({ hpPool: 161, count: 3, currentHp: 24 });
    turn(master);
    expect(cast(master, 'puppet_repair', doll).ok).toBe(true);
    expect(doll).toMatchObject({ count: 4, currentHp: 24 });
    doll.count = 8;
    turn(master);
    expect(cast(master, 'puppet_repair', doll).ok).toBe(true);
    expect(doll).toMatchObject({ count: 8, currentHp: 46 });
  });

  it.each([
    { dollId: 'hourai_doll', puppetCount: 5, headHp: 21, masters: 1, masterHp: 150, healing: 135, nextCount: 2, nextHp: 120 },
    { dollId: 'mobile_doll', puppetCount: 8, headHp: 27, masters: 2, masterHp: 160, healing: 170, nextCount: 3, nextHp: 165 },
  ])('回收 $dollId 按剩余生命治疗大师并补员，施法后可再行动一次', cfg => {
    const { state, get, turn, cast, run } = battle([['puppet_master', 3, 10, 3], [cfg.dollId, 19, 10, 8]], [['kedama', 4, 10, 100]]);
    const master = get('puppet_master'), puppet = get(cfg.dollId), enemy = get('kedama');
    const spell = catalog.spells.puppet_recycle;
    master.count = cfg.masters;
    master.currentHp = cfg.masterHp;
    puppet.count = cfg.puppetCount;
    puppet.currentHp = cfg.headHp;
    puppet.isSummoned = cfg.dollId === 'mobile_doll';
    puppet.statusEffects.tempShieldHp = 50;
    state.waitQueue = [puppet.id];
    state.turnQueue = [enemy.id];
    Object.assign(state.tiles[hexKey(at(12, 10))], { terrain: 'wall', elevation: 3, losObstruction: 'full' });
    turn(master);
    expect(checkSpellLineOfSight(state, master, [puppet.pos], puppet).canCast).toBe(false);
    expect(cast(master, spell.id, master).ok).toBe(false);
    expect(cast(master, spell.id, enemy).ok).toBe(false);
    master.mana = 3;
    expect(cast(master, spell.id, puppet).ok).toBe(false);
    expect(puppet.status).toBe('alive');
    master.mana = 24;
    expect(previewSpellSummonForecast(state, master, spell, catalog, puppet)).toMatchObject({
      hpPool: cfg.healing, unitName: master.name, count: 1, currentHp: cfg.nextHp,
    });
    const result = cast(master, spell.id, puppet);
    expect(result.ok, result.error).toBe(true);
    expect(master).toMatchObject({ mana: 20, count: cfg.nextCount, currentHp: cfg.nextHp });
    expect(puppet).toMatchObject({ status: 'dead', count: 0, currentHp: 0, statusEffects: { disintegrated: true } });
    expect(result.events.find(e => e.type === 'SPELL_CAST')).toMatchObject({
      reviveMap: { [master.id]: { revivedCount: 1, healedHp: cfg.healing } },
    });
    expect(result.events.filter(e => e.type === 'UNIT_DIED')).toEqual([{ type: 'UNIT_DIED', unitId: puppet.id }]);
    expect(result.events.some(e => e.type === 'SPELL_CAST' && e.spellId === 'puppet_conversion')).toBe(false);
    expect(state.waitQueue).not.toContain(puppet.id);
    expect(state.activeUnitId).toBe(master.id);
    expect(master.statusEffects.puppetSwapGuard).toBeUndefined();
    expect(run({ type: 'CAST_SPELL', unitId: master.id, spellId: 'puppet_summon', targetHex: at(3, 9) })).toMatchObject({
      ok: false, error: expect.stringContaining('仅可移动或攻击一次'),
    });
    const followUp = puppet.isSummoned
      ? run({ type: 'ATTACK', unitId: master.id, targetId: enemy.id })
      : run({ type: 'MOVE', unitId: master.id, to: at(2, 10) });
    expect(followUp.ok, followUp.error).toBe(true);
    expect(state.pendingPostSpellActionUnitId).toBeUndefined();
    expect(state.activeUnitId).toBe(enemy.id);
  });

  it('丝偶易位保留一次移动，只有大师减伤 25%，到下次常规行动开始解除', () => {
    const { state, get, turn, cast, run } = battle([['puppet_master', 3, 10, 1], ['hourai_doll', 18, 10]], [['kedama', 12, 5]]);
    const master = get('puppet_master'), doll = get('hourai_doll'), enemy = get('kedama');
    const masterPos = { ...master.pos }, dollPos = { ...doll.pos };
    turn(master);
    state.turnQueue = [enemy.id, doll.id];
    expect(cast(master, 'puppet_swap', enemy).ok).toBe(false);
    expect(cast(master, 'puppet_swap', master).ok).toBe(false);
    state.tiles[hexKey(dollPos)].terrain = 'wall';
    expect(cast(master, 'puppet_swap', doll).ok).toBe(false);
    expect(master.mana).toBe(24);
    expect(state.pendingPostSpellActionUnitId).toBeUndefined();
    expect(master.pos).toEqual(masterPos);
    state.tiles[hexKey(dollPos)].terrain = 'plain';
    state.tiles[hexKey(at(10, 10))].terrain = 'wall';
    const result = cast(master, 'puppet_swap', doll);
    expect(result.ok, result.error).toBe(true);
    expect(state.activeUnitId).toBe(master.id);
    expect(state.pendingPostSpellActionUnitId).toBe(master.id);
    expect(state.turnQueue).toEqual([enemy.id, doll.id]);
    expect(result.events.some(e => e.type === 'TURN_STARTED')).toBe(false);
    expect(cast(master, 'puppet_swap', doll).ok).toBe(false);
    expect(cast(master, 'puppet_recall', doll).ok).toBe(false);
    expect(run({ type: 'WAIT', unitId: master.id }).ok).toBe(false);
    expect(run({ type: 'DEFEND', unitId: master.id }).ok).toBe(false);
    expect(run({ type: 'MOVE', unitId: master.id, to: dollPos }).ok).toBe(false);
    expect(master).toMatchObject({ mana: 20, pos: dollPos, statusEffects: { puppetSwapGuard: true } });
    expect(doll.pos).toEqual(masterPos);
    expect(doll.statusEffects.puppetSwapGuard).toBeUndefined();
    expect(result.events.find(e => e.type === 'SPELL_CAST')).toMatchObject({ displacedUnits: [
      { unitId: master.id, to: dollPos }, { unitId: doll.id, to: masterPos },
    ] });
    expect(run({ type: 'MOVE', unitId: master.id, to: at(17, 10) }).ok).toBe(true);
    expect(master.pos).toEqual(at(17, 10));
    expect(state.pendingPostSpellActionUnitId).toBeUndefined();
    expect(state.activeUnitId).toBe(enemy.id);
    expect(run({ type: 'ATTACK', unitId: master.id, targetId: enemy.id }).ok).toBe(false);
    master.statusEffects.tempShieldHp = 12;
    for (const category of ['physical', 'magic', 'other'] as const) {
      expect(dealDamageToUnit(state, master, 40, catalog, [], true, category).damage).toBe(30);
    }
    expect(master.currentHp).toBe(165 - (3 * 30 - 12));
    expect(dealDamageToUnit(state, doll, 20, catalog, []).damage).toBe(20);
    state.turnQueue = [master.id];
    master.hasActedThisRound = false;
    advanceTurn(state, catalog, []);
    expect(state.activeUnitId).toBe(master.id);
    expect(master.statusEffects.puppetSwapGuard).toBeUndefined();
    expect(dealDamageToUnit(state, master, 20, catalog, []).damage).toBe(20);
    expect(cast(master, 'puppet_swap', doll).ok).toBe(true);
    expect(run({ type: 'END_POST_SPELL_ACTION', unitId: master.id }).ok).toBe(true);
    expect(master.isDefending).toBeFalsy();
    expect(state.pendingPostSpellActionUnitId).toBeUndefined();
  });

  it('大师换位到敌军身旁后，AI 可立即攻击一次，友军人形仍有自己的行动', () => {
    const { state, get, turn, cast, run } = battle([['puppet_master', 2, 10, 3], ['hourai_doll', 16, 10]], [['kedama', 17, 10, 8], ['taiko_drummer', 22, 10]]);
    const master = get('puppet_master'), doll = get('hourai_doll'), enemy = get('kedama');
    turn(master);
    state.turnQueue = [doll.id, enemy.id];
    expect(cast(master, 'puppet_swap', doll).ok).toBe(true);
    const command = chooseTacticalAiCommand(state, catalog);
    expect(command).toMatchObject({ type: 'ATTACK', unitId: master.id });
    const attack = run(command!);
    expect(attack.ok, attack.error).toBe(true);
    expect(attack.events.some(e => e.type === 'COMBAT_EXCHANGE')).toBe(true);
    expect(master.hasActedThisRound).toBe(true);
    expect(master.statusEffects.puppetSwapGuard).toBe(true);
    expect(state.pendingPostSpellActionUnitId).toBeUndefined();
    expect(state.activeUnitId).toBe(doll.id);
  });

  it('大师在换位施法反噬中阵亡时直接推进到下一单位', () => {
    const { state, get, turn, cast } = battle([['puppet_master', 3, 10, 1], ['hourai_doll', 18, 10]], [['kedama', 12, 5]]);
    const master = get('puppet_master'), doll = get('hourai_doll');
    turn(master);
    state.turnQueue = [doll.id];
    master.currentHp = 1;
    master.statusEffects.spellShacklePower = 20;
    expect(cast(master, 'puppet_swap', doll).ok).toBe(true);
    expect(master.status).toBe('dead');
    expect(state.pendingPostSpellActionUnitId).toBeUndefined();
    expect(state.activeUnitId).toBe(doll.id);
  });

  it('易位后主动攻击和反击均按一半防御结算，穿甲在下次常规行动开始时结束', () => {
    const { state, get, cast, run, turn } = battle([['puppet_master', 4, 10, 1], ['mobile_doll', 5, 9, 1]], [['taiko_drummer', 5, 10, 20]]);
    const master = get('puppet_master'), doll = get('mobile_doll'), enemy = get('taiko_drummer');
    master.baseStats = { ...master.baseStats, minDamage: 40, maxDamage: 40 };
    enemy.baseStats = { ...enemy.baseStats, defense: 20, minDamage: 1, maxDamage: 1 };
    turn(master);
    state.turnQueue = [enemy.id, doll.id];
    const preview = () => previewAttack(state, master.id, enemy.id, catalog);
    const halfArmorDamage = preview().expectedMinDamage;
    enemy.baseStats.defense = 40;
    const fullArmorDamage = preview().expectedMinDamage;
    expect(halfArmorDamage).toBeGreaterThan(fullArmorDamage);

    expect(cast(master, 'puppet_swap', doll).ok).toBe(true);
    expect(preview()).toMatchObject({ expectedMinDamage: halfArmorDamage, expectedMaxDamage: halfArmorDamage });
    const attack = withRoll(0.99, () => run({ type: 'ATTACK', unitId: master.id, targetId: enemy.id }));
    expect(attack.events.find(e => e.type === 'COMBAT_EXCHANGE')).toMatchObject({ attackerStrike: { damage: halfArmorDamage } });
    expect(state.activeUnitId).toBe(enemy.id);
    expect(previewAttack(state, enemy.id, master.id, catalog)).toMatchObject({ willRetaliate: true, retaliationMinDamage: halfArmorDamage });
    const reply = withRoll(0.99, () => run({ type: 'ATTACK', unitId: enemy.id, targetId: master.id }));
    expect(reply.events.find(e => e.type === 'COMBAT_EXCHANGE')).toMatchObject({ defenderStrike: { damage: halfArmorDamage } });

    state.turnQueue = [master.id];
    master.hasActedThisRound = false;
    advanceTurn(state, catalog, []);
    expect(state.activeUnitId).toBe(master.id);
    expect(preview().expectedMinDamage).toBe(fullArmorDamage);
  });

  it.each([
    [1, 200, 124, 3, 32],
    [2, 200, 180, 4, 42],
    [2, 400, 248, 6, 18],
    [8, 50, 45, 1, 45],
  ])('%i 位大师击杀剩余 %i 生命的机械单位，按最后一击与召唤上限造偶', (masters, health, pool, count, currentHp) => {
    const { state, get } = battle([['puppet_master', 3, 10, masters]], [['hourai_doll', 8, 10, 10]]);
    const master = get('puppet_master'), victim = get('hourai_doll');
    victim.count = Math.ceil(health / 46);
    victim.currentHp = health - (victim.count - 1) * 46;
    victim.statusEffects.tempShieldHp = 81;
    const events: CombatEvent[] = [];
    dealDamageToUnit(state, victim, 9999, catalog, events, true, 'physical', master);
    const dolls = Object.values(state.units).filter(u => u.side === master.side && u.defId === 'hourai_doll');
    expect(dolls).toHaveLength(1);
    expect(dolls[0]).toMatchObject({ count, currentHp, pos: victim.pos, isSummoned: true, abilities: { puppet: true } });
    expect((count - 1) * dolls[0].baseStats.maxHp + currentHp).toBe(pool);
    expect(state.turnQueue).toContain(dolls[0].id);
    expect(master.mana).toBe(24);
    expect(events.find(e => e.type === 'SPELL_CAST')).toMatchObject({ spellName: '密偶化', summonedUnitIds: [dolls[0].id] });
    dealDamageToUnit(state, victim, 9999, catalog, events, true, 'physical', master);
    expect(events.filter(e => e.type === 'SPELL_CAST')).toHaveLength(1);
  });

  it('元素、幻象、被操纵人形的击杀及护命挡住的致命一击都不触发密偶化', () => {
    const { state, get } = battle([['puppet_master', 3, 10, 1], ['mobile_doll', 5, 10]], [
      ['starfire_efreet', 10, 6], ['kedama', 11, 8], ['wraith_spirit', 14, 10], ['cinder_mouse', 16, 12],
    ]);
    const master = get('puppet_master'), doll = get('mobile_doll'), spirit = get('wraith_spirit');
    const illusion = get('kedama');
    illusion.isIllusion = true;
    const events: CombatEvent[] = [];
    const hit = (unit: BattleUnit, killer: BattleUnit) => dealDamageToUnit(state, unit, 99999, catalog, events, true, 'physical', killer);
    hit(get('starfire_efreet'), master);
    hit(illusion, master);
    state.controlledPuppetId = doll.id;
    hit(get('cinder_mouse'), doll);
    delete state.controlledPuppetId;
    spirit.statusEffects.guardianAngelLives = 1;
    hit(spirit, master);
    expect(spirit.status).toBe('alive');
    expect(events.some(e => e.type === 'SPELL_CAST')).toBe(false);
    hit(spirit, master);
    expect(events.filter(e => e.type === 'SPELL_CAST' && e.spellName === '密偶化')).toHaveLength(1);
  });

  it('大师亲自击倒英雄时在其倒下处造偶，原英雄保留倒下状态', () => {
    const { state } = createReimuVsMarisaBattle({
      mode: 'hotseat', lineupVariant: 'C', leftFaction: 'chaos', rightFaction: 'life', seed: 33,
    });
    const master = Object.values(state.units).find(u => u.defId === 'puppet_master')!;
    const hero = Object.values(state.units).find(u => u.kind === 'hero' && u.side !== master.side)!;
    hero.currentHp = 50;
    const events: CombatEvent[] = [];
    dealDamageToUnit(state, hero, 9999, catalog, events, true, 'physical', master);
    expect(hero.status).toBe('knocked_out');
    const cast = events.find(e => e.type === 'SPELL_CAST');
    expect(cast?.type === 'SPELL_CAST' && state.units[cast.summonedUnitIds![0]]).toMatchObject({
      defId: 'hourai_doll', side: master.side, pos: hero.pos, count: 1, currentHp: 45,
    });
  });

  it('密偶化在两处击杀分别成队，后续主动召唤能补入选中的队伍', () => {
    const { state, get, turn, run } = battle([['puppet_master', 4, 10, 1]], [
      ['kedama', 5, 10, 1], ['taiko_drummer', 8, 10, 1], ['wraith_spirit', 15, 10],
    ]);
    const master = get('puppet_master'), first = get('kedama'), second = get('taiko_drummer');
    first.currentHp = 1;
    turn(master);
    const attack = run({ type: 'ATTACK', unitId: master.id, targetId: first.id });
    expect(attack.ok, attack.error).toBe(true);
    const small = get('hourai_doll');
    expect(small).toMatchObject({ pos: first.pos, currentHp: 1 });
    dealDamageToUnit(state, second, 1000, catalog, [], true, 'magic', master);
    const large = Object.values(state.units).find(u => u.defId === 'hourai_doll' && u.id !== small.id)!;
    expect(large).toMatchObject({ pos: second.pos, count: 1, currentHp: 22 });
    const spell = catalog.spells.puppet_summon_armed;
    expect(previewSpellSummonForecast(state, master, spell, catalog, large)?.mergedIntoExisting?.existingUnitId).toBe(large.id);
    turn(master);
    expect(run({ type: 'CAST_SPELL', unitId: master.id, spellId: spell.id, targetHex: large.pos }).ok).toBe(true);
    expect(small).toMatchObject({ count: 1, currentHp: 1 });
    expect(large).toMatchObject({ count: 4, currentHp: 8 });
    expect(master.mana).toBe(18);
  });

  it.each([false, true])('大师亲自近战，反击为 %s 时抢先命中；最高伤害恰好穿盾灭队时必取上限', defending => {
    const { state, get, stats, turn, run } = battle([['puppet_master', 4, 10, 1]], [['taiko_drummer', 5, 10, 100]]);
    const master = get('puppet_master'), enemy = get('taiko_drummer');
    const actor = defending ? enemy : master, target = defending ? master : enemy;
    turn(actor);
    const initial = previewAttack(state, actor.id, target.id, catalog);
    const max = defending ? initial.retaliationMaxDamage : initial.expectedMaxDamage;
    const min = defending ? initial.retaliationMinDamage : initial.expectedMinDamage;
    expect(max).toBeGreaterThan(min + 1);
    const hp = stats(enemy).maxHp;
    enemy.count = Math.ceil((max - 1) / hp);
    enemy.currentHp = (max - 1) - (enemy.count - 1) * hp;
    enemy.statusEffects.tempShieldHp = 2;
    const shielded = previewAttack(state, actor.id, target.id, catalog);
    expect(defending ? shielded.retaliationMinDamage : shielded.expectedMinDamage).toBe(min);
    enemy.statusEffects.tempShieldHp = 1;
    const mode = defending ? 'defender_first' : 'attacker_first';
    const preview = previewAttack(state, actor.id, target.id, catalog);
    expect(preview.exchangeMode).toBe(mode);
    expect(defending ? preview.retaliationMinDamage : preview.expectedMinDamage).toBe(max);
    const roll = vi.spyOn(rng, 'nextInt').mockImplementation((_rng, low) => low);
    try {
      const result = withRoll(0.99, () => run({ type: 'ATTACK', unitId: actor.id, targetId: target.id }));
      const hit = result.events.find(e => e.type === 'COMBAT_EXCHANGE');
      expect(hit).toMatchObject({ mode, [defending ? 'attackerStrike' : 'defenderStrike']: null,
        [defending ? 'defenderStrike' : 'attackerStrike']: { damage: max, luckyCrit: false } });
      expect(enemy.status).toBe('dead');
      expect(get('hourai_doll').pos).toEqual(enemy.pos);
    } finally { roll.mockRestore(); }
  });

  it('密偶化按实际幸运结果判断伤害上限，格挡与护命仍然有效', () => {
    const { state, get } = battle([['puppet_master', 4, 10, 1]], [['taiko_drummer', 5, 10, 1]]);
    const master = get('puppet_master'), target = get('taiko_drummer');
    target.baseStats = { ...target.baseStats, maxHp: 500, luck: 0 };
    target.currentHp = 500;
    const { expectedMinDamage: min, expectedMaxDamage: max } = previewAttack(state, master.id, target.id, catalog);
    target.currentHp = max + 1;
    const hit = (roll: number) => withRoll(roll, () => rollStrikeDamage(state, master, target, false, false, 1, 'clear', 1, catalog));
    const lowRoll = vi.spyOn(rng, 'nextInt').mockImplementation((_rng, low) => low);
    try {
      expect(hit(0.99)).toMatchObject({ luckyCrit: false, damage: min });
      expect(hit(0)).toMatchObject({ luckyCrit: true, damage: Math.round(max * 1.5) });
      target.statusEffects.guardianAngelLives = 1;
      expect(hit(0)).toMatchObject({ damage: Math.round(min * 1.5) });
      delete target.statusEffects.guardianAngelLives;
      target.abilities = { ...target.abilities, block: true };
      expect(hit(0)).toMatchObject({ blocked: true, damage: 0 });
    } finally { lowRoll.mockRestore(); }
  });

  it('双方都有先攻且同时交锋互相击倒时，密偶大师的反击仍按出手兵力造偶', () => {
    const { state, get, turn, run } = battle([['taiko_drummer', 5, 10, 1]], [['puppet_master', 6, 10, 1]]);
    const enemy = get('taiko_drummer'), master = get('puppet_master');
    enemy.abilities = { ...enemy.abilities, firstStrike: true };
    enemy.currentHp = master.currentHp = 1;
    turn(enemy);
    const result = run({ type: 'ATTACK', unitId: enemy.id, targetId: master.id });
    expect(result.ok, result.error).toBe(true);
    expect(result.events.find(e => e.type === 'COMBAT_EXCHANGE')).toMatchObject({ mode: 'simultaneous' });
    expect(master.status).toBe('dead');
    expect(enemy.status).toBe('dead');
    expect(get('hourai_doll')).toMatchObject({ side: master.side, pos: enemy.pos, count: 1, currentHp: 1 });
    expect(state.winner).toBe(master.side);
  });

  it('秘法师能越过紧邻墙阵瞬移十五格，第十六格超出移动力', () => {
    const { state, get, turn, run } = battle([['arcane_hexer', 2, 10, 1]], [['kedama', 18, 8]]);
    const mage = get('arcane_hexer');
    expect(mage.baseStats).toMatchObject({ maxHp: 57, minDamage: 19, maxDamage: 19, speed: 15, magicResistance: 0.65 });
    expect(mage.ammo).toBe(13);
    for (const tile of Object.values(state.tiles)) {
      if (tile.q === mage.pos.q + 1) {
        tile.terrain = 'wall';
        tile.blocksGround = true;
      }
    }
    turn(mage);
    expect(getUnitReachableMap(state, mage, catalog).costs.has(hexKey(at(18, 10)))).toBe(false);
    expect(run({ type: 'MOVE', unitId: mage.id, to: at(17, 10) }).ok).toBe(true);
    expect(mage.pos).toEqual(at(17, 10));
  });

  it('太鼓光环不叠加，蛛丝只限制移动和射击伤害', () => {
    const { state, get, turn, cast, stats, run } = battle([['mountain_spider', 5, 10], ['taiko_drummer', 3, 8], ['taiko_drummer', 3, 7]], [['ofuda_archer', 10, 10]]);
    const spider = get('mountain_spider'), archer = get('ofuda_archer');
    const drums = Object.values(state.units).filter(u => u.abilities.taiko);
    const morale = stats(spider).morale;
    drums[0].status = 'dead';
    expect(stats(spider).morale).toBe(morale);
    drums[1].status = 'dead';
    expect(stats(spider).morale).toBe(morale - 1);
    const before = previewAttack(state, archer.id, spider.id, catalog);
    turn(spider);
    state.turnQueue = [archer.id];
    expect(cast(spider, 'spider_web', archer).ok).toBe(true);
    expect(spider.mana).toBe(3);
    expect(getUnitReachableMap(state, archer, catalog).costs.size).toBe(1);
    const after = previewAttack(state, archer.id, spider.id, catalog);
    expect(after.isRanged).toBe(true);
    expect(Math.abs(after.expectedMinDamage - before.expectedMinDamage * 0.65)).toBeLessThan(1);
    expect(run({ type: 'DEFEND', unitId: archer.id }).ok).toBe(true);
    expect(archer.statusEffects.spiderWeb).toBeUndefined();
  });

  it.each([7, 8, 9])('赤链射击距离 %i 的射程衰减、回击和拉拽分别结算', distance => {
    const { state, get, turn, run, stats } = battle([['red_chain_warrior', 6, 10, 1]], [['ofuda_archer', 6 + distance, 10, 100]]);
    const warrior = get('red_chain_warrior'), enemy = get('ofuda_archer');
    const speed = stats(enemy).speed;
    turn(warrior);
    state.turnQueue = [enemy.id];
    const withinHookRange = distance <= 8;
    expect(previewAttack(state, warrior.id, enemy.id, catalog)).toMatchObject({
      valid: true, isRanged: true, willRetaliate: false, rangedPenaltyTier: withinHookRange ? 'full' : 'half',
    });
    const attack = run({ type: 'ATTACK', unitId: warrior.id, targetId: enemy.id });
    expect(attack.ok).toBe(true);
    const pulls = attack.events.filter(event => event.type === 'UNIT_MOVED' && event.chainPullSourceId === warrior.id);
    expect(pulls).toHaveLength(1);
    const path = withinHookRange ? [at(6 + distance, 10), at(5, 10)] : [15, 14, 13, 12, 11].map(col => at(col, 10));
    expect(pulls[0]).toMatchObject({ unitId: enemy.id, path });
    expect(enemy.pos).toEqual(path[path.length - 1]);
    expect(enemy.statusEffects.woundRounds).toBe(withinHookRange ? 1 : undefined);
    expect(getReceivedHealing(enemy, 100, state)).toBe(withinHookRange ? 35 : 100);
    expect(stats(enemy).speed).toBe(withinHookRange ? Math.round(speed * 0.5 * 0.6) : speed);
  });

  it('链钩超程最多拖动大型单位四格，前缘任一格受阻即停', () => {
    const { state, get } = battle([['red_chain_warrior', 5, 10]], [['might_mountain_thrower', 15, 10]]);
    const warrior = get('red_chain_warrior'), target = get('might_mountain_thrower');
    const trace = () => traceChainPull(state, warrior, target);
    expect(trace()).toMatchObject({toRear:false, path:[15,14,13,12,11].map(col => at(col,10))});
    state.tiles[hexKey(at(11,11))].terrain = 'wall';
    expect(trace().path).toEqual([15,14,13,12].map(col => at(col,10)));
    state.tiles[hexKey(at(13,11))].terrain = 'wall';
    expect(trace().path).toEqual([15,14].map(col => at(col,10)));
    state.tiles[hexKey(at(14,11))].terrain = 'wall';
    expect(trace().path).toEqual([target.pos]);
  });

  it('链钩后方被友军占据时仍可造成射击伤害，双方保留原位', () => {
    const { state, get, turn, run } = battle([['red_chain_warrior', 6, 10, 1], ['taiko_drummer', 5, 10]], [['ofuda_archer', 11, 10, 100]]);
    const warrior = get('red_chain_warrior');
    const target = get('ofuda_archer');
    turn(warrior);
    const attack = run({ type: 'ATTACK', unitId: warrior.id, targetId: target.id });
    expect(attack.ok).toBe(true);
    expect(attack.events.find(event => event.type === 'COMBAT_EXCHANGE')).toMatchObject({ defenderStrike: null, attackerStrike: { damage: expect.any(Number) } });
    expect(target.pos).toEqual(at(11, 10));
    expect(attack.events.some(e => e.type === 'UNIT_MOVED' && e.chainPullSourceId === warrior.id)).toBe(false);
    expect(target.statusEffects.hookSlow).toBeUndefined();
    expect(target.statusEffects.woundRounds).toBe(1);
    expect(state.units[warrior.id].pos).toEqual(at(6, 10));
  });

  it('秘法师命中魔法免疫单位时只结算物理伤害', () => {
    const { state, get, turn, run } = battle([['arcane_hexer', 4, 10, 1]], [['crimson_star_dragon', 12, 10, 10]]);
    const mage = get('arcane_hexer');
    const dragon = get('crimson_star_dragon');
    turn(mage);
    state.turnQueue = [dragon.id];
    const event = run({ type: 'ATTACK', unitId: mage.id, targetId: dragon.id }).events.find(e => e.type === 'COMBAT_EXCHANGE');
    expect(event).toMatchObject({ attackerStrike: { secondaryHits: [{ kind: 'arcane_shot', damage: 0 }] } });
    expect(dragon.statusEffects.arcaneHex).toBeUndefined();
  });

  it('秘法师主动命中附伤并施加一项可解除的短诅咒', () => {
    const { state, get, turn, run } = battle([['arcane_hexer', 4, 10, 1]], [['ofuda_archer', 15, 10, 100]]);
    const mage = get('arcane_hexer'), enemy = get('ofuda_archer');
    turn(mage);
    state.turnQueue = [enemy.id];
    const hit = withRoll(0.15, () => run({ type: 'ATTACK', unitId: mage.id, targetId: enemy.id })).events.find(e => e.type === 'COMBAT_EXCHANGE');
    expect(hit).toMatchObject({ defenderStrike: null, attackerStrike: { secondaryHits: [{ kind: 'arcane_shot', targetId: enemy.id }] } });
    const debuff = enemy.statusEffects.arcaneHex;
    expect(debuff).toBeTruthy();
    expect(enemy.statusEffects.arcaneHexExpiresRound).toBe(state.round + 3);
    expect(run({ type: 'DEFEND', unitId: enemy.id }).ok).toBe(true);
    expect(enemy.statusEffects.arcaneHex).toBe(debuff);
    const expires = enemy.statusEffects.arcaneHexExpiresRound!;
    while (state.round < expires) {
      expect(enemy.statusEffects.arcaneHex).toBe(debuff);
      expect(run({ type: 'DEFEND', unitId: state.activeUnitId! }).ok).toBe(true);
    }
    expect(enemy.statusEffects.arcaneHex).toBeUndefined();
  });

  it.each(['厄祟缠身', '幽冥蚀力', '厄运流转', '腐骨阴线', '迷乱魔雾', '星尘迸裂', '铃兰剧毒', '冥雾倦怠', '彼岸悲歌'].map((name, slot) => ({ name, slot })))(
    '咒弹第 $slot 个等宽区间只抽中$name', ({ slot, name }) => {
      for (const edge of [0.01, 0.99]) {
        const { state, get, turn, run } = battle([['arcane_hexer', 4, 10]], [['ofuda_archer', 12, 10, 100]]);
        const mage = get('arcane_hexer'), target = get('ofuda_archer');
        turn(mage);
        state.turnQueue = [target.id];
        const result = withRoll((slot + edge) / 9, () => run({ type: 'ATTACK', unitId: mage.id, targetId: target.id }));
        expect(result.ok).toBe(true);
        expect(state.actionLog.some(line => line.includes(`「${name}」`))).toBe(true);
        if (slot === 4) {
          expect(result.events.filter(e => e.type === 'UNIT_SKIPPED_TURN' && e.reason === 'confusion')).toHaveLength(1);
          expect(target.statusEffects.confusionRounds).toBe(0);
        }
        const modifierIds: Record<number, string> = { 3: 'death_disrupting_ray', 7: 'death_fatigue', 8: 'death_sorrow' };
        const id = modifierIds[slot];
        if (id) expect(target.modifiers.filter(m => m.spellId === id)).toMatchObject(
          catalog.spells[id].debuffModifiers!.map(m => ({ stat: m.stat, value: m.value, remainingRounds: id === 'death_fatigue' ? 6 : 3 })));
      }
    });

  it.each([false, true])('星尘以受击者为中心，主目标被射杀为 %s 时仍在两格内按同兵力法术的 115% 各结算一次', lethal => {
    const { state, get, turn, run } = battle([['arcane_hexer', 4, 10, 8], ['taiko_drummer', 12, 9]],
      [['ofuda_archer', 12, 10, lethal ? 1 : 100], ['kedama', 14, 10, 100], ['prayer_maiden', 15, 10, 100]]);
    const mage = get('arcane_hexer'), target = get('ofuda_archer'), near = get('kedama');
    for (const unit of [target, near]) unit.baseStats = { ...unit.baseStats, magicResistance: 0, grazeChance: 0 };
    if (lethal) target.currentHp = 1;
    const spell = catalog.spells.chaos_sparks;
    const expected = Math.round(createSpellCastPowerContext(state, mage, spell, catalog).calcPower(spell.damageBase!, 0.45) * 1.15);
    turn(mage);
    const result = withRoll(5.5 / 9, () => run({ type: 'ATTACK', unitId: mage.id, targetId: target.id }));
    const exchange = result.events.find(e => e.type === 'COMBAT_EXCHANGE');
    const hits = exchange?.attackerStrike?.secondaryHits?.filter(h => h.kind === 'sparks') ?? [];
    expect(hits.map(h => h.targetId).sort()).toEqual((lethal ? [near.id] : [target.id, near.id]).sort());
    expect(hits.every(h => h.damage === expected)).toBe(true);
  });

  it('铃兰剧毒按 115% 立即命中，再按当前魔抗跳五轮，随后恢复原有普通毒伤', () => {
    const { state, get, turn, run } = battle([['arcane_hexer', 4, 10, 8]], [['ofuda_archer', 12, 10, 100]]);
    const mage = get('arcane_hexer'), target = get('ofuda_archer');
    target.baseStats = { ...target.baseStats, magicResistance: 0, grazeChance: 0 };
    target.statusEffects.poisonPower = 4;
    const spell = catalog.spells.death_poison;
    const expected = Math.round(createSpellCastPowerContext(state, mage, spell, catalog).calcPower(spell.damageBase!, 0.4) * 1.15);
    turn(mage);
    state.turnQueue = [target.id];
    const hit = withRoll(6.5 / 9, () => run({ type: 'ATTACK', unitId: mage.id, targetId: target.id })).events.find(e => e.type === 'COMBAT_EXCHANGE');
    expect(hit?.attackerStrike?.secondaryHits).toContainEqual(expect.objectContaining({ kind: 'poison', targetId: target.id, damage: expected }));
    const cleansed = structuredClone(target);
    cleanseNegativeEffects(cleansed);
    expect(getActivePoison(cleansed.statusEffects).power).toBe(0);
    target.baseStats.magicResistance = 0.5;
    for (let i = 0; i < 6; i++) {
      const events: CombatEvent[] = [];
      state.turnQueue = []; state.waitQueue = [];
      advanceTurn(state, catalog, events);
      expect(events.filter(e => e.type === 'STATUS_DOT_TICK' && e.unitId === target.id)).toMatchObject([
        { damage: i < 5 ? Math.round(expected * 0.5) : 2 },
      ]);
    }
  });

  it('抽中铃兰剧毒遇到毒免时只保留固定附伤', () => {
    const { state, get, turn, run } = battle([['arcane_hexer', 4, 10]], [['miasma_venom_youkai', 12, 10, 100]]);
    const mage = get('arcane_hexer'), target = get('miasma_venom_youkai');
    turn(mage);
    const hit = withRoll(6.5 / 9, () => run({ type: 'ATTACK', unitId: mage.id, targetId: target.id })).events.find(e => e.type === 'COMBAT_EXCHANGE');
    expect(hit?.attackerStrike?.secondaryHits).toMatchObject([{ kind: 'arcane_shot' }]);
    expect(state.actionLog.some(line => line.includes('「铃兰剧毒」') && line.includes('毒免'))).toBe(true);
    expect(getActivePoison(target.statusEffects).power).toBe(0);
  });

  it('鬼王可选择落点，投掷命中中心与周围敌我一次且豁免自身', () => {
    const { state, get, turn, run } = battle([['four_arm_oni', 6, 10, 1], ['taiko_drummer', 4, 10, 8]], [['ofuda_archer', 8, 10, 100], ['kedama', 5, 9, 20]]);
    const oni = get('four_arm_oni'), target = get('ofuda_archer'), ally = get('taiko_drummer');
    turn(oni);
    state.turnQueue = [target.id];
    expect(run({ type: 'ATTACK', unitId: oni.id, targetId: target.id }).ok).toBe(true);
    const pending = state.pendingOniThrow!;
    expect(pending.targetId).toBe(target.id);
    expect(run({ type: 'THROW', unitId: oni.id, to: oni.pos }).ok).toBe(false);
    expect(target.statusEffects.woundRounds).toBeUndefined();
    expect(getThrowLandings(state, oni, target)).toContainEqual(at(5, 10));
    const result = run({ type: 'THROW', unitId: oni.id, to: at(5, 10) });
    expect(result.ok).toBe(true);
    expect(target.pos).toEqual(at(5, 10));
    const hit = result.events.find(e => e.type === 'SPELL_CAST');
    expect(hit).toMatchObject({ spellId: 'oni_throw', casterId: oni.id, originHex: at(8, 10),
      targetHex: target.pos, displacedUnits: [{ unitId: target.id, to: target.pos }] });
    expect(hit?.type === 'SPELL_CAST' && hit.damageMap).toEqual({
      [target.id]: { damage: Math.round(pending.damage * 0.45), kills: expect.any(Number), grazed: false },
      [ally.id]: { damage: Math.round(pending.damage * 0.45), kills: expect.any(Number), grazed: false },
      [get('kedama').id]: { damage: Math.round(pending.damage * 0.45), kills: expect.any(Number), grazed: false },
    });
    expect(target.statusEffects.woundRounds).toBe(1);
    expect(getReceivedHealing(target, 100, state)).toBe(35);
    for (const other of [ally, oni, get('kedama')]) expect(other.statusEffects.woundRounds).toBeUndefined();
    expect(state.pendingOniThrow).toBeUndefined();
  });

  it('鬼王原地掼下也结算一次，起点与落点相同', () => {
    const { state, get, turn, run } = battle([['four_arm_oni', 6, 10, 1]], [['kedama', 8, 10, 100]]);
    const oni = get('four_arm_oni'), target = get('kedama');
    turn(oni);
    state.turnQueue = [target.id];
    expect(run({ type: 'ATTACK', unitId: oni.id, targetId: target.id }).ok).toBe(true);
    const result = run({ type: 'THROW', unitId: oni.id, to: target.pos });
    expect(result.ok).toBe(true);
    const impacts = result.events.filter(event => event.type === 'SPELL_CAST' && event.spellId === 'oni_throw');
    expect(impacts).toHaveLength(1);
    expect(target.statusEffects.woundRounds).toBe(1);
    expect(impacts[0]).toMatchObject({ originHex: target.pos, targetHex: target.pos, affectedUnitIds: [target.id],
      displacedUnits: [{ unitId: target.id, to: target.pos }] });
  });

  it('鬼王无法抓取 2×2 目标，也可以主动放弃投掷小目标', () => {
    for (const targetId of ['crimson_star_dragon', 'kedama']) {
      const { state, get, turn, run } = battle([['four_arm_oni', 6, 10, 1]], [[targetId, 8, 10, 100]]);
      const oni = get('four_arm_oni');
      const target = get(targetId);
      target.hasRetaliatedThisRound = true;
      turn(oni);
      state.turnQueue = [target.id];
      expect(run({ type: 'ATTACK', unitId: oni.id, targetId: target.id }).ok).toBe(true);
      if (target.footprint !== '2x2') {
        expect(state.pendingOniThrow?.targetId).toBe(target.id);
        const cancel = run({ type: 'THROW', unitId: oni.id });
        expect(cancel.ok).toBe(true);
        expect(cancel.events.some(e => e.type === 'SPELL_CAST' && e.spellId === 'oni_throw')).toBe(false);
      }
      expect(state.pendingOniThrow).toBeUndefined();
      expect(state.activeUnitId).toBe(target.id);
      expect(target.pos).toEqual(at(8, 10));
      expect(target.statusEffects.woundRounds).toBeUndefined();
    }
  });

  it.each([
    { fireResistant: false, damage: 50 },
    { fireResistant: true, damage: 25 },
  ])('十只火鼠移动七格沿途留火两轮，敌军一次移动只受一次灼伤，火抗为 $fireResistant 时受到 $damage 点火伤', ({ fireResistant, damage }) => {
    const { state, get, turn, run } = battle([['cinder_mouse', 4, 10, 10]], [['ofuda_archer', 6, 9, 50]]);
    const mouse = get('cinder_mouse'), enemy = get('ofuda_archer');
    enemy.baseStats = { ...enemy.baseStats, magicResistance: 0, grazeChance: 0 };
    enemy.abilities = { ...enemy.abilities, fireResistant };
    turn(mouse);
    state.turnQueue = [enemy.id];
    const move = run({ type: 'MOVE', unitId: mouse.id, to: at(11, 10) });
    expect(move.ok).toBe(true);
    expect(move.events.find(e => e.type === 'UNIT_MOVED')).toMatchObject({ unitId: mouse.id, leavesEmbers: true });
    const trail = [4, 5, 6, 7, 8, 9, 10].map(col => ({ key: hexKey(at(col, 10)), power: 50 }));
    expect(state.battleSpellFlags.embers?.map(({ key, power }) => ({ key, power }))).toEqual(trail);
    mouse.count = 1;
    enemy.pos = at(3, 10);
    const result = run({ type: 'MOVE', unitId: enemy.id, to: at(7, 10) });
    expect(result.ok).toBe(true);
    const hits = result.events.filter(e => e.type === 'SPELL_CAST' && e.spellId === 'cinder_embers');
    expect(hits).toHaveLength(1);
    expect(hits[0]).toMatchObject({ casterId: mouse.id, targetHex: at(4, 10), damageMap: { [enemy.id]: { damage } } });
    while (state.round < 3) {
      state.turnQueue = []; state.waitQueue = [];
      const events: CombatEvent[] = [];
      advanceTurn(state, catalog, events);
    }
    expect(state.battleSpellFlags.embers).toEqual([]);
  });

  it('双方 C 阵由 AI 指挥时，特殊行动能持续合法推进', () => {
    const { state } = createReimuVsMarisaBattle({ mode: 'hotseat', lineupVariant: 'C', leftFaction: 'chaos', rightFaction: 'might', seed: 617 });
    for (let i = 0; i < 100 && state.phase === 'active'; i++) {
      const cmd = chooseTacticalAiCommand(state, catalog)!;
      expect(cmd).toBeTruthy();
      const result = dispatchCombatCommand(state, cmd, catalog);
      expect(result.ok, JSON.stringify(cmd) + ' ' + result.error).toBe(true);
    }
    expect(state.round).toBeGreaterThan(1);
  });
});
