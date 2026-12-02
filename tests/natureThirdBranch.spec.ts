import { describe, expect, it } from 'vitest';
import { createBattleState, checkRangedCapability, checkSpellLineOfSight, dispatchCombatCommand, getUnitReachableMap, previewAttack } from '@core/combatEngine';
import { dealDamageToUnit } from '@core/combat/damage';
import { moveThroughEmbers } from '@core/combat/creatureTactics';
import { traceKnockback } from '@core/combat/spatial';
import { advanceTurn } from '@core/combat/turnFlow';
import { applyPhysicalStrike, rollStrikeDamage } from '@core/combat/strikeEffects';
import { hexDistance } from '@core/hex';
import { computeUnitStats, getUnitEffectiveMagicResistance } from '@core/modifiers';
import { nextRandom } from '@core/rng';
import { getAvailableCorpseHp, validateSpellUnitTarget } from '@core/spells/helpers';
import { hasResonance, isNatureSpirit, spiritBlastPower } from '@core/spells/forestSpirits';
import type { BattleState, BattleUnit } from '@core/types';
import { TOUHOU_CATALOG as catalog } from '@data/battlePresets';
import { buildShrineNightBattleMap } from '@data/definitions';
import { castSpellAsUnit, flattenAllMapTiles } from './helpers/testUtils';

function battlefield(left: string[], right = ['kedama']) {
  const map = buildShrineNightBattleMap();
  flattenAllMapTiles(map.tiles, 1);
  const slots = (ids: string[], col: number) => ids.map((defId, i) => ({
    kind: 'creature' as const, defId, col, row: 3 + 2*i, count: 4,
  }));
  const { state } = createBattleState({
    mapWidth: map.width, mapHeight: map.height, tiles: map.tiles,
    leftSlots: slots(left, 3), rightSlots: slots(right, 15), controllers: { left: 'human', right: 'human' },
  }, catalog);
  return { state, find: (id: string) => Object.values(state.units).find(u => u.defId === id)! };
}

function activate(state: BattleState, unit: BattleUnit) {
  state.turnQueue = [unit.id];
  state.waitQueue = [];
  unit.hasActedThisRound = false;
  advanceTurn(state, catalog, []);
}

function strike(state: BattleState, source: BattleUnit, victim: BattleUnit, retaliation = false) {
  const hit = rollStrikeDamage(state, source, victim, false, retaliation, 1, 'clear', 1, catalog);
  hit.damage = 1;
  hit.blocked = false;
  hit.grazed = false;
  return hit;
}

describe('万灵森阵', () => {
  it('业火炎灵可连续远程反击，近战反击次数独立且每轮只有一次', () => {
    const { state, find } = battlefield(['summon_fire_elemental'], ['spirit_caller', 'summon_waspwort', 'kudzu_treant']);
    const fire = find('summon_fire_elemental');
    const caller = find('spirit_caller');
    const flower = find('summon_waspwort');
    const tree = find('kudzu_treant');
    expect(fire.baseStats).toMatchObject({ minDamage: 16, maxDamage: 21, range: 11 });
    expect(tree.baseStats).toMatchObject({ defense: 17, maxHp: 61 });
    fire.pos = { q: 3, r: 7 };
    caller.pos = { q: 9, r: 7 };
    flower.pos = { q: 6, r: 4 };
    tree.pos = { q: 12, r: 9 };
    state.activeUnitId = caller.id;
    state.turnQueue = [caller.id, flower.id, tree.id, fire.id];
    const round = state.round;

    const attack = (unit: BattleUnit, ranged: boolean) => {
      expect(previewAttack(state, unit.id, fire.id, catalog)).toMatchObject({ valid: true, isRanged: ranged, willRetaliate: true });
      const result = dispatchCombatCommand(state, { type: 'ATTACK', unitId: unit.id, targetId: fire.id }, catalog);
      expect(result.ok, result.error).toBe(true);
      expect(result.events.find(event => event.type === 'COMBAT_EXCHANGE')?.defenderStrike).toMatchObject({ isRanged: ranged });
      expect(state.round).toBe(round);
    };

    attack(caller, true);
    attack(flower, true);
    expect(fire.hasRetaliatedThisRound).toBe(false);
    tree.pos = { q: 4, r: 7 };
    attack(tree, false);
    expect(previewAttack(state, tree.id, fire.id, catalog).willRetaliate).toBe(false);
    tree.pos = { q: 12, r: 9 };
    expect(previewAttack(state, caller.id, fire.id, catalog).willRetaliate).toBe(true);
    caller.abilities.preventReturnFire = true;
    expect(previewAttack(state, caller.id, fire.id, catalog).willRetaliate).toBe(false);
  });

  it('镰鼬按确定性概率割伤，重复割伤保留较高威力，反击不会施加流血', () => {
    const { state, find } = battlefield(['kamaitachi'], ['spirit_caller']);
    const weasel = find('kamaitachi'), enemy = find('spirit_caller');
    weasel.pos = { q: 3, r: 5 };
    enemy.pos = { q: 4, r: 5 };
    for (let seed = 0; seed < 32; seed++) {
      delete enemy.statusEffects.galeBleed;
      const hit = strike(state, weasel, enemy);
      state.rng.seed = seed;
      applyPhysicalStrike(state, weasel, enemy, hit, catalog, []);
      expect(Boolean(enemy.statusEffects.galeBleed)).toBe(nextRandom({ seed }) < 0.45);
    }
    enemy.statusEffects.galeBleed = { rounds: 1, power: 17, sourceId: weasel.id };
    const hit = strike(state, weasel, enemy);
    state.rng.seed = 0;
    applyPhysicalStrike(state, weasel, enemy, hit, catalog, []);
    expect(enemy.statusEffects.galeBleed).toMatchObject({ power: 17, rounds: 3 });
    delete enemy.statusEffects.galeBleed;
    const reply = strike(state, weasel, enemy, true);
    state.rng.seed = 0;
    applyPhysicalStrike(state, weasel, enemy, reply, catalog, []);
    expect(enemy.statusEffects.galeBleed).toBeUndefined();
    expect(previewAttack(state, weasel.id, enemy.id, catalog).willRetaliate).toBe(true);
    enemy.statusEffects.rockBind = true;
    expect(previewAttack(state, weasel.id, enemy.id, catalog).willRetaliate).toBe(false);
    delete enemy.statusEffects.rockBind;
    enemy.statusEffects.hookSlow = true;
    expect(previewAttack(state, weasel.id, enemy.id, catalog).willRetaliate).toBe(false);
  });

  it('流血在常规行动及实际主动移动结算，等待与强制移动不会重复扣血', () => {
    const { state, find } = battlefield(['kamaitachi'], ['spirit_caller']);
    const enemy = find('spirit_caller');
    enemy.statusEffects.galeBleed = { power: 10, rounds: 3, sourceId: find('kamaitachi').id };
    enemy.pos = { q: 3, r: 5 };
    delete enemy.lastForestTurnRound;
    activate(state, enemy);
    activate(state, enemy);
    expect(enemy.currentHp).toBe(175);
    expect(enemy.statusEffects.galeBleed.rounds).toBe(2);
    moveThroughEmbers(state, enemy, [enemy.pos, {q:4,r:5}, {q:5,r:5}, {q:6,r:5}], catalog, []);
    expect(enemy.currentHp).toBe(161);
    moveThroughEmbers(state, enemy, [enemy.pos, {q:7,r:5}], catalog, [], { forced: true });
    expect(enemy.currentHp).toBe(161);
  });

  it('树精扎根时仅向友军开放视线，免疫击退；下次行动可翻倍补员', () => {
    const { state, find } = battlefield(['spirit_caller', 'kudzu_treant'], ['summon_fire_elemental']);
    const caller = find('spirit_caller'), tree = find('kudzu_treant'), foe = find('summon_fire_elemental');
    caller.pos = {q:0,r:7}; tree.pos = {q:3,r:7}; foe.pos = {q:7,r:7};
    const canCast = (a: BattleUnit, b: BattleUnit) => checkSpellLineOfSight(state, a, [b.pos], b).canCast;
    expect(canCast(caller, foe)).toBe(false);
    expect(checkRangedCapability(state, caller, foe, catalog).canRanged).toBe(false);
    state.activeUnitId = tree.id;
    state.turnQueue = [tree.id, foe.id, caller.id];
    expect(dispatchCombatCommand(state, {type:'DEFEND',unitId:tree.id},catalog).ok).toBe(true);
    expect(tree.statusEffects.rootedGuard).toBe(true);
    expect(canCast(caller, foe)).toBe(true);
    expect(canCast(foe, caller)).toBe(false);
    expect(checkRangedCapability(state, caller, foe, catalog).canRanged).toBe(true);
    expect(checkRangedCapability(state, foe, caller, catalog).canRanged).toBe(false);
    expect(traceKnockback(state, tree, caller.pos).path).toHaveLength(1);
    tree.count = 2; tree.currentHp = 50;
    state.round++;
    activate(state, tree);
    expect([tree.count, tree.currentHp, tree.statusEffects.rootedGuard]).toEqual([3,32,undefined]);
    expect(canCast(caller, foe)).toBe(false);
    state.round++;
    activate(state, tree);
    expect(tree.currentHp).toBe(53);
  });

  it('树精反击缠绕，离开相邻格立即解缚', () => {
    const { state, find } = battlefield(['kudzu_treant'], ['spirit_caller']);
    const tree = find('kudzu_treant'), foe = find('spirit_caller');
    tree.pos = {q:1,r:5}; foe.pos = {q:3,r:5};
    applyPhysicalStrike(state, tree, foe, strike(state, tree, foe, true), catalog, []);
    expect(getUnitReachableMap(state, foe, catalog).costs.size).toBe(1);
    moveThroughEmbers(state, tree, [tree.pos, {q:0,r:5}], catalog, []);
    expect(foe.statusEffects.boundRounds).toBe(0);
  });

  it('四象共鸣只惠及本方唤灵者、真正的元素与自然召唤物', () => {
    const { state, find } = battlefield(['spirit_caller', 'summon_air_elemental', 'summon_earth_elemental', 'summon_water_elemental', 'summon_fire_elemental', 'kudzu_treant']);
    const caller = find('spirit_caller'), tree = find('kudzu_treant');
    for (const element of ['air','earth','water','fire'] as const) expect(hasResonance(state, caller, element)).toBe(true);
    const stats = computeUnitStats(caller, state, catalog);
    expect(stats.speed).toBe(8);
    expect(stats.grazeChance).toBeCloseTo(0.18);
    expect(stats.magicResistance).toBeCloseTo(0.40);
    expect(getUnitEffectiveMagicResistance(caller, state, catalog)).toBeCloseTo(0.4);
    expect(stats.defense).toBe(Math.round(22 * 1.15));
    expect(hasResonance(state, tree, 'air')).toBe(false);
    tree.isSummoned = true;
    expect(hasResonance(state, tree, 'air')).toBe(true);
    tree.isIllusion = true;
    expect(isNatureSpirit(tree)).toBe(false);
    caller.count = 2; caller.currentHp = 70; caller.statusEffects.hookSlow = true;
    delete caller.lastForestTurnRound;
    activate(state,caller);
    expect([caller.count,caller.currentHp,caller.statusEffects.hookSlow]).toEqual([2,98,undefined]);
    const enemy = find('kedama');
    enemy.count = enemy.maxCount = 100;
    const hit = strike(state,caller,enemy,true);
    hit.damage = 20;
    applyPhysicalStrike(state,caller,enemy,hit,catalog,[]);
    expect(hit.secondaryHits?.some(h => h.kind === 'resonance_fire' && h.damage > 0)).toBe(true);
  });

  it('护主按占地边缘六格与剩余生命分摊，末队全灭后重召须等待两轮', () => {
    const { state, find } = battlefield(['spirit_caller','summon_earth_elemental']);
    const caller = find('spirit_caller'), rock = find('summon_earth_elemental');
    caller.pos = {q:0,r:7}; rock.pos = {q:7,r:7};
    expect(dealDamageToUnit(state,caller,100,catalog,[],true,'physical').damage).toBe(100);
    rock.pos = {q:6,r:7};
    expect(dealDamageToUnit(state,caller,100,catalog,[],true,'magic').damage).toBe(65);
    rock.count = 1; rock.currentHp = 5;
    expect(dealDamageToUnit(state,caller,100,catalog,[],true,'physical').damage).toBe(95);
    expect(rock.status).toBe('dead');
    const round = state.round;
    expect(castSpellAsUnit(state,caller,{spellId:'caller_summon_earth',targetHex:{q:2,r:7}}).ok).toBe(true);
    expect(hasResonance(state, caller, 'earth')).toBe(false);
    state.round = round + 2;
    expect(hasResonance(state, caller, 'earth')).toBe(false);
    state.round++;
    expect(hasResonance(state, caller, 'earth')).toBe(true);
  });

  it('风灵爆裂可以吹动抵御法伤的目标，扎根单位留在原位', () => {
    const { state, find } = battlefield(['spirit_caller', 'summon_air_elemental'], ['kedama', 'kudzu_treant']);
    const caller = find('spirit_caller'), air = find('summon_air_elemental'), foe = find('kedama'), tree = find('kudzu_treant');
    caller.pos = {q:0,r:7}; air.pos = {q:4,r:7}; foe.pos = {q:5,r:7}; tree.pos = {q:4,r:8};
    tree.statusEffects.rootedGuard = true;
    state.turnQueue = [caller.id, foe.id];
    foe.abilities.magicImmune = true;
    const hp = foe.currentHp;
    expect(castSpellAsUnit(state, caller, {spellId:'spirit_detonation', targetUnitId:air.id}).ok).toBe(true);
    expect(foe.pos).toEqual({q:7,r:7});
    expect(foe.currentHp).toBe(hp);
    expect(tree.pos).toEqual({q:4,r:8});
  });

  it('同系仍有第二队时，损失第一队真元素也会断链；幻象退场不触发', () => {
    const { state, find } = battlefield(['spirit_caller', 'summon_air_elemental', 'summon_air_elemental']);
    const caller = find('spirit_caller');
    const stacks = Object.values(state.units).filter(u => u.defId === 'summon_air_elemental');
    const fake = { ...stacks[0], id: '风灵幻象', isIllusion: true, statusEffects: { ...stacks[0].statusEffects } };
    state.units[fake.id] = fake;
    dealDamageToUnit(state, fake, 9999, catalog, [], true, 'physical');
    expect(hasResonance(state, caller, 'air')).toBe(true);
    state.round = 3;
    dealDamageToUnit(state, stacks[0], 9999, catalog, [], true, 'physical');
    expect(stacks[1].status).toBe('alive');
    expect(hasResonance(state, caller, 'air')).toBe(false);
    for (const round of [4, 5, 6]) {
      state.round = round;
      expect(hasResonance(state, caller, 'air')).toBe(round === 6);
    }
  });

  it.each(['air','fire','water','earth','treant','waspwort'])('唤灵池 %s 按生命预算合队，归灵时仅四象产生附效', key => {
    const { state, find } = battlefield(['spirit_caller','nature_white_wolf'], ['kedama','nature_sprite']);
    const caller = find('spirit_caller'), wolf = find('nature_white_wolf'), foe = find('kedama'), spare = find('nature_sprite');
    caller.pos = {q:0,r:7}; wolf.pos = {q:3,r:8}; foe.pos = {q:5,r:7}; spare.pos = {q:12,r:7};
    caller.count = 1;
    wolf.currentHp = 1;
    foe.count = foe.maxCount = 100;
    foe.baseStats.magicResistance = foe.baseStats.grazeChance = 0;
    const spell = catalog.spells['caller_summon_' + key];
    expect(spell.manaCost).toBe(key === 'earth' ? 7 : 6);
    expect(caller.knownSpellIds).toContain(spell.id);
    expect(castSpellAsUnit(state,caller,{spellId:spell.id,targetHex:{q:4,r:7}}).ok).toBe(true);
    const spirit = Object.values(state.units).find(u => u.summonedByNature)!;
    const hp = (u: BattleUnit) => (u.count-1)*u.baseStats.maxHp+u.currentHp;
    expect(hp(spirit)).toBe(140);
    expect(castSpellAsUnit(state,caller,{spellId:spell.id,targetHex:spirit.pos}).ok).toBe(true);
    expect(hp(spirit)).toBe(280);
    expect(validateSpellUnitTarget(catalog.spells.spirit_detonation,caller,wolf,state,catalog).ok).toBe(false);
    expect(spiritBlastPower(caller,spirit,spirit.baseStats.maxHp)).toBe(125);
    const previous = hp(foe), before = {...foe.pos};
    const result = castSpellAsUnit(state,caller,{spellId:'spirit_detonation',targetUnitId:spirit.id});
    expect(result.ok,result.error).toBe(true);
    expect(spirit.status).toBe('dead');
    expect(getAvailableCorpseHp(state,spirit,catalog)).toBe(0);
    expect(previous-hp(foe)).toBe(key==='fire'?156:125);
    expect(hexDistance(before,foe.pos)).toBe(key==='air'?2:0);
    expect(Boolean(foe.statusEffects.rockBind)).toBe(key==='earth');
    expect(foe.statusEffects.stunnedRounds).toBe(0);
    expect(foe.modifiers.some(m => m.value === -2 && m.stat==='speed')).toBe(key==='water');
    expect(wolf.currentHp).toBe(key==='water'?wolf.baseStats.maxHp:1);
    expect(state.battleSpellFlags.embers?.length ?? 0).toBe(key==='fire'?7:0);
  });
});
