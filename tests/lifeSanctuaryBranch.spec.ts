import { describe, expect, it } from 'vitest';
import { chooseTacticalAiCommand } from '@ai/tacticalAi';
import { createReimuVsMarisaBattle, TOUHOU_CATALOG as catalog } from '@data/battlePresets';
import { HEX_DIRECTIONS, getFootprintHexes, hexDistance, hexKey, minHexSetDistance } from '@core/hex';
import { cannonAimHexes, cannonBlastScale, cannonMagicBonus, hundredRendHexes } from '@core/spells/sanctuary';
import { dispatchCombatCommand, performAttackResolution } from '@core/combat/commands';
import { previewAreaRangedAttack, previewAttack } from '@core/combat/attackPreview';
import { checkAreaRangedCapability, evaluateRangedRetaliation } from '@core/combat/terrainAndTrajectory';
import { calculateDamageRange, dealDamageToUnit } from '@core/combat/damage';
import { traceKnockback } from '@core/combat/spatial';
import { traceChainPull, getThrowLandings } from '@core/combat/displacement';
import { cleanseOneDebuff } from '@core/statusCap';
import { computeUnitStats } from '@core/modifiers';
import { validateSpellUnitTarget } from '@core/spells/helpers';
import type { CombatEvent } from '@core/types';
import { castSpellAsUnit, clearMapObstacles, runAiBattleToFinish } from './helpers/testUtils';

const at = (q: number, r = 9) => ({ q, r });
function battle() {
  const { state } = createReimuVsMarisaBattle({ mode: 'hotseat', leftFaction: 'life', rightFaction: 'death', lineupVariant: 'C', seed: 321 });
  clearMapObstacles(state.tiles, { flattenAllElevation: 1 });
  const find = (id: string) => Object.values(state.units).find(u => u.defId === id)!;
  const child = find('shide_child'), guard = find('omamori_samurai'), dancer = find('kagura_dancer'), cannon = find('exorcism_cannon');
  const enemy = find('zombie'), hero = find('hero_reimu');
  for (const u of Object.values(state.units)) u.status = 'dead';
  for (const u of [child, guard, dancer, cannon, enemy, hero]) u.status = 'alive';
  child.pos = at(1,5); guard.pos = at(2,7); dancer.pos = at(2,5); cannon.pos = at(0); enemy.pos = at(9); hero.pos = at(3,3);
  state.turnQueue = [hero.id, enemy.id];
  state.waitQueue = [];
  return { state, child, guard, dancer, cannon, enemy, hero };
}

describe('生命破魔神阵', () => {
  it('双方编队占地不重叠，神乐舞者以 67 生命和抗死结界入场', () => {
    const { state } = createReimuVsMarisaBattle({ mode: 'hotseat', leftFaction: 'life', rightFaction: 'life', lineupVariant: 'C' });
    const occupied = new Set<string>();
    for (const side of ['left', 'right']) {
      const troops = Object.values(state.units).filter(unit => unit.side === side);
      expect(troops.find(u => u.defId === 'exorcist_blade')?.count).toBe(5);
      expect(troops.some(u => u.defId === 'shrine_komainu')).toBe(false);
    }
    for (const unit of Object.values(state.units)) for (const h of getFootprintHexes(unit.pos, unit.footprint)) {
      expect(state.tiles[hexKey(h)]).toBeDefined();
      expect(occupied.has(hexKey(h))).toBe(false);
      occupied.add(hexKey(h));
    }
    const base = catalog.creatures.prayer_maiden.baseStats;
    expect(catalog.creatures.kagura_dancer.baseStats).toEqual({ ...base, attack: base.attack - 1, minDamage: base.minDamage - 1,
      maxDamage: base.maxDamage - 1, range: base.range - 1, maxHp: 67 });
    const dancers = Object.values(state.units).filter(u => u.defId === 'kagura_dancer');
    expect(dancers).toHaveLength(2);
    for (const dancer of dancers) {
      expect(dancer).toMatchObject({ currentHp: 67, abilities: { deathWard: true } });
    }
    expect(Object.values(state.units).filter(u => u.defId === 'exorcism_cannon')).toHaveLength(2);
  });

  it('纸垂只驱散一项，毒伤不耗御符，御符在盾前抵消一次攻击', () => {
    const { state, child, dancer, enemy } = battle();
    dancer.statusEffects.blindRounds = 2;
    dancer.statusEffects.curse = true;
    expect(castSpellAsUnit(state, child, { spellId: 'shide_ward', targetUnitId: dancer.id }, { mana: 9 }).ok).toBe(true);
    expect(child.mana).toBe(6);
    expect([dancer.statusEffects.blindRounds, dancer.statusEffects.curse].filter(Boolean)).toHaveLength(1);
    dealDamageToUnit(state, dancer, 5, catalog, [], true, 'magic', enemy);
    expect(dancer.statusEffects.shideWardRounds).toBe(2);
    dancer.statusEffects.tempShieldHp = 100;
    expect(dealDamageToUnit(state, dancer, 50, catalog, [], true, 'physical', enemy, enemy.count, true).damage).toBe(40);
    expect(dancer.statusEffects.tempShieldHp).toBe(60);
    expect(dealDamageToUnit(state, dancer, 50, catalog, [], true, 'physical', enemy, enemy.count, true).damage).toBe(50);
  });

  it('单驱按整项效果清除，连带撤销衰老属性或催眠阵营', () => {
    const { state, child } = battle();
    child.statusEffects.agedRounds = 2;
    for (const stat of ['speed','defense'] as const) child.modifiers.push({
      id: '衰老' + stat, spellId: 'ability:aging', sourceName: '衰老', stat, mode: 'flat', value: -2, remainingRounds: 2, spellPolarity: 'negative',
    });
    cleanseOneDebuff(state,child);
    expect(child.statusEffects.agedRounds).toBeFalsy();
    expect(child.modifiers).toHaveLength(0);
    child.statusEffects.hypnotizedOriginalSide = 'left';
    child.statusEffects.hypnotizedRounds = 2;
    child.side = 'right';
    cleanseOneDebuff(state,child);
    expect(child.side).toBe('left');
    expect(child.statusEffects.hypnotizedRounds).toBeFalsy();
  });

  it('六面百裂斩均为六格，对跨格敌人只结算七次，保护友军', () => {
    const { state, guard, child, enemy } = battle();
    guard.pos = at(4);
    for (const dir of HEX_DIRECTIONS) {
      const cells = hundredRendHexes(state, guard.pos, at(guard.pos.q + dir.q,guard.pos.r + dir.r));
      expect(new Set(cells.map(hexKey)).size).toBe(6);
    }
    const aim = at(5);
    child.pos = at(5,8);
    enemy.footprint = '2x2'; enemy.pos = aim; enemy.count = enemy.maxCount = 200;
    enemy.abilities = {}; enemy.baseStats.grazeChance = enemy.baseStats.luck = guard.baseStats.luck = 0;
    guard.baseStats.minDamage = guard.baseStats.maxDamage = 20;
    const basic = calculateDamageRange(state, guard, enemy, guard.pos, false, 1, 1, catalog);
    expect(basic.minDamage).toBe(basic.maxDamage);
    const result = castSpellAsUnit(state, guard, { spellId: 'hundred_rend_slash', targetHex: aim }, { mana: 6 });
    const cast = result.events.find(e => e.type === 'SPELL_CAST');
    expect(cast?.affectedUnitIds).toEqual([enemy.id]);
    const damage = cast!.damageMap![enemy.id].damage;
    expect(damage).toBeGreaterThan(0);
    expect(damage).toBe(7 * Math.max(1, Math.round(basic.minDamage * 0.15)));
    expect(guard.mana).toBe(3);
  });

  it('护主反斩每轮一次，独立于普通反击，武士免疫强制位移', () => {
    const { state, child, guard, enemy } = battle();
    child.pos = at(4); guard.pos = at(2); enemy.pos = at(5);
    child.count = child.maxCount = enemy.count = enemy.maxCount = 100;
    enemy.abilities = { noRetaliation: true }; guard.abilities.omamoriIntercept = true;
    guard.baseStats.minDamage = guard.baseStats.maxDamage = 12;
    guard.baseStats.luck = enemy.baseStats.luck = 0;
    const normal = calculateDamageRange(state,guard,enemy,guard.pos,false,1,1,catalog);
    const attack = () => {
      const events: CombatEvent[] = [];
      performAttackResolution(state, enemy, child, previewAttack(state, enemy.id, child.id, catalog), catalog, events);
      return events.filter(e => e.type === 'COMBAT_EXCHANGE' && e.attackerId === guard.id);
    };
    const first = attack();
    expect(first).toHaveLength(1);
    expect(first[0].type === 'COMBAT_EXCHANGE' && first[0].attackerStrike?.damage).toBe(Math.round(normal.maxDamage * 0.6));
    expect(attack()).toHaveLength(0);
    expect(guard.lastInterceptRound).toBe(state.round);
    expect(traceKnockback(state, guard, enemy.pos).path).toEqual([guard.pos]);
    expect(traceChainPull(state, enemy, guard).path).toEqual([guard.pos]);
    expect(getThrowLandings(state, enemy, guard)).toEqual([]);
  });

  it.each(['casual', 'standard', 'master'] as const)('%s 敌方武士放弃追敌、回护巨炮，再从护卫范围内迎击突入的敌人', difficulty => {
    const { state, guard, cannon, enemy, hero, child, dancer } = battle();
    for (const ally of [hero, child, dancer]) ally.status = 'dead';
    guard.side = cannon.side = 'right';
    enemy.side = 'left';
    guard.pos = at(11); cannon.pos = at(3); enemy.pos = at(13);
    guard.mana = 0;
    enemy.count = enemy.maxCount = enemy.currentHp = 1;
    state.activeUnitId = guard.id;
    const decide = () => chooseTacticalAiCommand(state, catalog, { difficulty });
    const distanceToCannon = () => minHexSetDistance(getFootprintHexes(cannon.pos, cannon.footprint), [guard.pos]);
    expect(guard.baseStats.speed).toBe(7);
    expect(previewAttack(state, guard.id, enemy.id, catalog).valid).toBe(true);
    const retreat = decide();
    expect(retreat?.type).toBe('MOVE');
    expect(dispatchCombatCommand(state, retreat!, catalog).ok).toBe(true);
    expect(distanceToCannon()).toBeLessThanOrEqual(2);
    state.activeUnitId = guard.id;
    guard.hasActedThisRound = false;
    expect(decide()?.type).toBe('DEFEND');
    enemy.pos = at(5);
    const intercept = decide();
    expect(intercept).toMatchObject({ type: 'ATTACK', targetId: enemy.id });
    expect(dispatchCombatCommand(state, intercept!, catalog).ok).toBe(true);
    expect(distanceToCannon()).toBeLessThanOrEqual(2);
  });

  it('武士失去最后一名后排后恢复主动接敌', () => {
    const { state, guard, enemy, cannon, child, hero, dancer } = battle();
    for (const ally of [cannon, child, hero, dancer]) ally.status = 'dead';
    guard.pos = at(3); enemy.pos = at(8);
    enemy.count = enemy.maxCount = enemy.currentHp = 1;
    guard.mana = 0;
    state.activeUnitId = guard.id;
    expect(chooseTacticalAiCommand(state, catalog)).toMatchObject({ type: 'ATTACK', targetId: enemy.id });
  });

  it('武士守阵时优先反攻已贴住巨炮的敌人', () => {
    const { state, guard, cannon, enemy, child, hero, dancer } = battle();
    for (const ally of [child, hero, dancer]) ally.status = 'dead';
    cannon.pos = at(3); guard.pos = at(3, 8); enemy.pos = at(2);
    guard.mana = 0;
    enemy.count = enemy.maxCount = 3;
    const decoy = { ...structuredClone(enemy), id: 'decoy', pos: at(3, 7) };
    state.units[decoy.id] = decoy;
    state.activeUnitId = guard.id;
    expect(chooseTacticalAiCommand(state, catalog)).toMatchObject({ type: 'ATTACK', targetId: enemy.id });
  });

  it('疾风鼓舞两格内友军两轮，同源增益刷新', () => {
    const { state, dancer, child, cannon } = battle();
    const before = computeUnitStats(child, state, catalog);
    const cast = () => castSpellAsUnit(state, dancer, { spellId: 'kagura_wind_dance' });
    expect(cast().ok).toBe(true); expect(cast().ok).toBe(true);
    const after = computeUnitStats(child, state, catalog);
    expect([after.speed-before.speed, after.initiative-before.initiative, after.morale-before.morale]).toEqual([2,3,3]);
    expect(child.modifiers.filter(m => m.remainingRounds === 2 && m.spellId === 'kagura_wind_dance')).toHaveLength(3);
    expect(cannon.modifiers.some(m => m.spellId === 'kagura_wind_dance')).toBe(false);
  });

  it('再起禁互舞、机械、硬控与重复受益，等待后仍禁施法', () => {
    const { state, dancer, child, cannon, hero, enemy } = battle();
    const spell = catalog.spells.kagura_encore_dance;
    const valid = (u: typeof child) => validateSpellUnitTarget(spell, dancer, u, state, catalog).ok;
    expect(valid(child)).toBe(false);
    dancer.hasActedThisRound = cannon.hasActedThisRound = child.hasActedThisRound = true;
    expect(valid(dancer)).toBe(false); expect(valid(cannon)).toBe(false);
    child.statusEffects.frozenRounds = 1; expect(valid(child)).toBe(false); delete child.statusEffects.frozenRounds;
    expect(castSpellAsUnit(state, dancer, { spellId: spell.id, targetUnitId: child.id }, { mana: 18 }).ok).toBe(true);
    expect(dancer.mana).toBe(12); expect(state.activeUnitId).toBe(child.id);
    const castAgain = () => dispatchCombatCommand(state, { type: 'CAST_SPELL', unitId: child.id, spellId: 'shide_ward', targetUnitId: child.id }, catalog);
    expect(castAgain().ok).toBe(false);
    expect(dispatchCombatCommand(state, { type: 'WAIT', unitId: child.id }, catalog).ok).toBe(true);
    for (const u of [hero, enemy]) if (state.activeUnitId === u.id) dispatchCombatCommand(state, { type: 'DEFEND', unitId: u.id }, catalog);
    expect(state.activeUnitId).toBe(child.id); expect(castAgain().ok).toBe(false);
    state.turnQueue = [enemy.id]; enemy.hasActedThisRound = false;
    expect(dispatchCombatCommand(state, { type: 'DEFEND', unitId: child.id }, catalog).ok).toBe(true);
    expect(valid(child)).toBe(false); expect(child.encoreNoCast).toBeFalsy();
  });

  it('巨炮无法主动近战或近战反击，被贴身时仍能远程回击盲区外的射手', () => {
    const { state, cannon, dancer, enemy } = battle();
    dancer.side = enemy.side;
    dancer.pos = at(7);
    enemy.pos = at(2);
    const incoming = previewAttack(state, enemy.id, cannon.id, catalog);
    expect(incoming).toMatchObject({ valid: true, isRanged: false, willRetaliate: false,
      exchangeMode: 'one_way', retaliationMinDamage: 0, retaliationMaxDamage: 0 });
    state.activeUnitId = cannon.id;
    expect(previewAttack(state, cannon.id, enemy.id, catalog).valid).toBe(false);
    expect(dispatchCombatCommand(state, { type: 'ATTACK', unitId: cannon.id, targetId: enemy.id, forceMelee: true }, catalog).ok).toBe(false);
    state.activeUnitId = enemy.id;
    const result = dispatchCombatCommand(state, { type: 'ATTACK', unitId: enemy.id, targetId: cannon.id }, catalog);
    expect(result.ok).toBe(true);
    expect(result.events).toContainEqual(expect.objectContaining({
      type: 'COMBAT_EXCHANGE', attackerId: enemy.id, defenderId: cannon.id, mode: 'one_way', defenderStrike: null,
    }));
    expect(cannon.hasRetaliatedThisRound).toBe(false);
    enemy.pos = at(-1);
    dancer.pos = at(4);
    expect(evaluateRangedRetaliation(state, cannon, dancer, catalog).canRetaliate).toBe(false);
    dancer.pos = at(7);
    expect(previewAttack(state, dancer.id, cannon.id, catalog)).toMatchObject({
      valid: true, isRanged: true, willRetaliate: true,
    });
  });

  it('炮击必须指定敌军迎炮侧相邻三格，盲区、敌后和直接点人不可开火', () => {
    const { state, cannon, enemy, child } = battle();
    child.side = enemy.side;
    child.pos = at(-1);
    const centers = cannonAimHexes(state, cannon, enemy);
    expect(cannonAimHexes(state, cannon, child)).toHaveLength(0);
    expect(centers).toHaveLength(3);
    const body = getFootprintHexes(cannon.pos, cannon.footprint);
    for (const center of centers) {
      expect(hexDistance(center, enemy.pos)).toBe(1);
      expect(minHexSetDistance([center],body)).toBeGreaterThan(3);
    }
    expect(checkAreaRangedCapability(state, cannon, at(4), catalog).canRanged).toBe(false);
    expect(checkAreaRangedCapability(state, cannon, at(5), catalog).canRanged).toBe(true);
    const aim = at(8);
    expect(centers).toContainEqual(aim);
    state.activeUnitId = cannon.id;
    const fire = (cell: typeof aim, id?: string) => dispatchCombatCommand(state, { type: 'ATTACK_HEX', unitId: cannon.id, targetHex: cell, targetUnitId: id }, catalog);
    expect(fire(aim).ok).toBe(false);
    expect(fire(at(10),enemy.id).ok).toBe(false);
    expect(fire(enemy.pos,enemy.id).ok).toBe(false);
    expect(cannon.ammo).toBe(10);
    expect(previewAreaRangedAttack(state,cannon.id,aim,catalog,enemy.id).valid).toBe(true);
    expect(fire(aim,enemy.id).ok).toBe(true);
    expect(cannon.ammo).toBe(9);
    enemy.pos=at(2);
    expect(cannonAimHexes(state,cannon,enemy)).toHaveLength(0);
  });

  it('巨炮实弹对大体型与友军各命中一次，内外环与魔法追伤和预估一致', () => {
    const { state, cannon, dancer, enemy } = battle();
    cannon.baseStats.luck = enemy.baseStats.luck = dancer.baseStats.luck = 0;
    enemy.baseStats.grazeChance = dancer.baseStats.grazeChance = 0;
    cannon.baseStats.minDamage = cannon.baseStats.maxDamage = 36;
    enemy.footprint = '2x2';
    enemy.abilities.darkNature = true;
    enemy.count = enemy.maxCount = 100;
    dancer.pos = at(8, 11);
    dancer.count = dancer.maxCount = 100;
    const center = at(8);
    const forecast = previewAreaRangedAttack(state, cannon.id, center, catalog, enemy.id);
    expect(forecast.valid).toBe(true);
    state.activeUnitId = cannon.id;
    const result = dispatchCombatCommand(state, { type: 'ATTACK_HEX', unitId: cannon.id, targetUnitId: enemy.id, targetHex: center }, catalog);
    const shot = result.events.find(e => e.type === 'AREA_RANGED_ATTACK')!;
    expect(shot.hits.map(h => h.targetId).sort()).toEqual([enemy.id, dancer.id].sort());
    for (const h of shot.hits) {
      const estimated = forecast.targets.find(t => t.unitId === h.targetId)!;
      const echoes = h.strike.secondaryHits?.filter(hit => hit.kind === 'exorcism') ?? [];
      expect(echoes).toHaveLength(h.isFriendly ? 0 : 1);
      expect(h.strike.damage + (echoes[0]?.damage ?? 0)).toBe(estimated.maxDamage);
    }
  });

  it('巨炮内外环取占地最近距离，重复暗系标签只追伤一次并受魔抗', () => {
    const { cannon, enemy } = battle();
    enemy.pos=at(5); enemy.abilities.darkNature=true;
    expect(cannonBlastScale(cannon, enemy, at(4))).toBe(1);
    expect(cannonBlastScale(cannon, enemy, at(3))).toBe(0.6);
    expect(cannonMagicBonus(cannon,enemy,200,0.4)).toBe(18);
    enemy.abilities.magicImmune=true;
    expect(cannonMagicBonus(cannon,enemy,200,0)).toBe(0);
  });

  it('双方 AI 可以按合法指令打完生命 C 阵对局', () => {
    const { state } = createReimuVsMarisaBattle({ mode: 'hotseat', leftFaction: 'life', rightFaction: 'life', lineupVariant: 'C', seed: 212 });
    state.controllers.left = state.controllers.right = 'ai';
    // 双方灵梦可能在残局反复护命和控场，留足长对局的推演步数。
    runAiBattleToFinish(state, 3000);
    expect(state.phase, state.actionLog.slice(-5).join('\n')).toBe('finished');
  },120000);
});
