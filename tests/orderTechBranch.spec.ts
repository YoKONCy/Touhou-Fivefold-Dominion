import { describe, expect, it } from 'vitest';
import { createReimuVsMarisaBattle, TOUHOU_CATALOG as catalog } from '@data/battlePresets';
import { buildBattlefieldIntel } from '@ai/threatMap';
import { evaluateBestSpellAction } from '@ai/spellEvaluator';
import { AI_DIFFICULTY_PROFILES } from '@ai/types';
import { consumeActiveUnitTurn } from '@core/combat/turnQueue';
import { advanceTurn } from '@core/combat/turnFlow';
import { previewAttack } from '@core/combat/attackPreview';
import { performAttackResolution } from '@core/combat/commands';
import { getOccupiedHexKeys, getUnitOccupiedHexes } from '@core/combat/spatial';
import { applyDamageToUnit, calculateDamageRange, canUnitRetaliateThisRound } from '@core/combat/damage';
import { moveThroughEmbers } from '@core/combat/creatureTactics';
import { getUnitShield } from '@core/combat/shields';
import { checkRangedCapability, evaluateRangedRetaliation } from '@core/combat/terrainAndTrajectory';
import { fireLinkedDrones } from '@core/combat/droneFire';
import { applyPhysicalStrike, rollStrikeDamage } from '@core/combat/strikeEffects';
import { computeUnitStats, getUnitEffectiveMagicResistance } from '@core/modifiers';
import { hasActiveStealth, mineVisibleTo } from '@core/spells/orderTech';
import { cleanseNegativeEffects, cleansePositiveEffects } from '@core/spells/helpers';
import { createSpellCastPowerContext } from '@core/spells/summonForecast';
import { hexKey, hexLine } from '@core/hex';
import type { BattleUnit, CombatEvent } from '@core/types';
import { castSpellAsUnit, clearMapObstacles, runAiBattleToFinish } from './helpers/testUtils';

function battle() {
  const { state } = createReimuVsMarisaBattle({ mode: 'hotseat', leftFaction: 'order', rightFaction: 'life', lineupVariant: 'C', seed: 121 });
  clearMapObstacles(state.tiles, { flattenAllElevation: 1 });
  const find = (id: string) => Object.values(state.units).find(u => u.defId === id)!;
  const sentry = find('recon_sentry'), drone = find('autonomous_drone'), engineer = find('artificer'), master = find('mecha_artificer_master');
  const enemy = find('ofuda_archer'), second = find('shide_child');
  const at = (q: number, r = 8) => ({ q, r });
  sentry.pos = at(0); drone.pos = at(-1, 6); engineer.pos = at(-1, 5); master.pos = at(0, 4);
  enemy.pos = at(4); second.pos = at(8);
  const cast = (unit: BattleUnit, cmd: Parameters<typeof castSpellAsUnit>[2]) => {
    const idle = find('hero_eirin');
    state.turnQueue = [idle.id]; idle.hasActedThisRound = false;
    return castSpellAsUnit(state, unit, cmd);
  };
  return { state, sentry, drone, engineer, master, enemy, second, at, cast };
}

describe('秩序天工机阵', () => {
  it('两方均能部署七队，哨兵、无人机和战斗 II 型均为机械信标', () => {
    const { state } = createReimuVsMarisaBattle({ mode: 'hotseat', leftFaction: 'order', rightFaction: 'order', lineupVariant: 'C' });
    for (const side of ['left', 'right']) {
      const units = Object.values(state.units).filter(u => u.side === side);
      expect(units).toHaveLength(7);
      expect(units.filter(u => u.abilities.mechanical).map(u => u.defId).sort()).toEqual(['autonomous_drone', 'combat_mk2', 'recon_sentry']);
      const mech = units.find(u => u.defId === 'combat_mk2')!;
      expect(mech.count).toBe(4);
      const occupied = getOccupiedHexKeys(state, mech.id);
      for (const cell of getUnitOccupiedHexes(mech).map(hexKey)) {
        expect(state.tiles[cell]?.blocksGround).toBe(false);
        expect(occupied.has(cell)).toBe(false);
      }
    }
  });

  it('哨兵能在六格内穿过高墙射击与回击，超过六格失效，贴身开火直至六发耗尽', () => {
    const { state, sentry, enemy, engineer, master, at } = battle();
    expect(sentry.baseStats).toMatchObject({ range: 6, minDamage: 4, maxDamage: 7, magicResistance: 0.5 });
    expect(engineer.mana).toBe(32);
    expect(master.mana).toBe(40);
    enemy.count = enemy.maxCount = 1000;
    enemy.pos = at(6);
    state.tiles[hexKey(at(2))].losObstruction = 'full';
    state.tiles[hexKey(at(2))].elevation = 3;
    const shot = () => checkRangedCapability(state, sentry, enemy, catalog);
    const reply = () => evaluateRangedRetaliation(state, sentry, enemy, catalog);
    expect(shot()).toMatchObject({ canRanged: true, rangePenalty: 1 });
    expect(reply().canRetaliate).toBe(true);
    enemy.pos = at(7);
    expect(shot().canRanged).toBe(false);
    expect(reply().canRetaliate).toBe(false);
    enemy.pos = at(1);
    expect(sentry.abilities.ranged).toBeFalsy();
    for (let i = 0; i < 6; i++) {
      const preview = previewAttack(state, sentry.id, enemy.id, catalog);
      expect(preview.isRanged).toBe(true);
      performAttackResolution(state, sentry, enemy, preview, catalog, []);
    }
    expect(sentry.ammo).toBe(0);
    expect(previewAttack(state, sentry.id, enemy.id, catalog)).toMatchObject({ valid: true, isRanged: false });
  });

  it('哨兵受到的远程物理主攻和回击减半，近战全额结算', () => {
    const { state, sentry, enemy } = battle();
    state.units = { [sentry.id]: sentry, [enemy.id]: enemy };
    sentry.count = sentry.maxCount = 100;
    for (const [ranged, retaliation] of [[true, false], [true, true], [false, false]]) {
      const raw = calculateDamageRange(state, enemy, sentry, enemy.pos, ranged, 1, 1, catalog, 0, false);
      const expected = (damage: number) => ranged ? Math.round(damage / 2) : damage;
      const forecast = calculateDamageRange(state, enemy, sentry, enemy.pos, ranged, 1, 1, catalog);
      expect(forecast.minDamage).toBe(expected(raw.minDamage));
      expect(forecast.maxDamage).toBe(expected(raw.maxDamage));
      const strike = rollStrikeDamage(state, enemy, sentry, ranged, retaliation, 1, 'clear', 1, catalog);
      const damage = expected(strike.damage);
      const totalHp = () => (sentry.count - 1) * sentry.baseStats.maxHp + sentry.currentHp;
      const before = totalHp();
      applyPhysicalStrike(state, enemy, sentry, strike, catalog, []);
      expect(before - totalHp()).toBe(damage);
    }
  });

  it('十二格反隐随覆盖变化，两部雷达只压制一次擦弹', () => {
    const { state, sentry, drone, enemy, at } = battle();
    enemy.abilities.stealth = true;
    enemy.baseStats.grazeChance = 0.2;
    enemy.pos = at(12);
    expect(hasActiveStealth(state, enemy)).toBe(false);
    const graze = () => computeUnitStats(enemy, state, catalog).grazeChance;
    const suppressed = graze();
    drone.abilities.radarReveal = true;
    drone.pos = at(1);
    expect(graze()).toBe(suppressed);
    enemy.baseStats.grazeChance = 1;
    expect(graze()).toBe(0.8);
    enemy.baseStats.grazeChance = 0.2;
    drone.status = 'dead'; sentry.status = 'dead';
    expect(hasActiveStealth(state, enemy)).toBe(true);
    expect(graze()).toBeGreaterThanOrEqual(suppressed + 0.20);
  });

  it('无人机主动导弹与动能弹分距，反击只发单体弹，溅射只伤敌军', () => {
    const { state, drone, master, enemy, second, sentry, at } = battle();
    state.units = { [drone.id]: drone, [enemy.id]: enemy, [second.id]: second, [master.id]: master, [sentry.id]: sentry };
    sentry.side = enemy.side;
    sentry.pos = at(8, 7);
    enemy.ammo = 0;
    drone.pos = at(0); enemy.pos = at(7); second.pos = at(7,9); master.pos = at(6,9);
    enemy.count = enemy.maxCount = 100;
    const preview = () => previewAttack(state, drone.id, enemy.id, catalog);
    const normal = () => calculateDamageRange(state, drone, enemy, drone.pos, true, 1, 1, catalog).maxDamage;
    expect(Math.abs(preview().expectedMaxDamage - normal() * 1.2)).toBeLessThanOrEqual(1);
    const events: CombatEvent[] = [];
    performAttackResolution(state, drone, enemy, preview(), catalog, events);
    const exchange = events.find(e => e.type === 'COMBAT_EXCHANGE')!;
    expect(exchange.attackerStrike?.secondaryHits).toContainEqual(expect.objectContaining({ targetId: second.id, kind: 'missile', damage: Math.round(exchange.attackerStrike!.damage / 2) }));
    const splashDamage = Math.round(exchange.attackerStrike!.damage / 2);
    expect(exchange.attackerStrike?.secondaryHits).toContainEqual(expect.objectContaining({ targetId: sentry.id, kind: 'missile', damage: Math.round(splashDamage / 2) }));
    expect(exchange.attackerStrike?.secondaryHits?.some(h => h.targetId === master.id)).toBe(false);
    enemy.pos = at(8);
    expect(preview().expectedMaxDamage).toBe(normal());
    enemy.pos = at(6); enemy.ammo = enemy.maxAmmo; master.pos = at(0,2);
    const counter = previewAttack(state, enemy.id, drone.id, catalog);
    expect(counter.retaliationMaxDamage).toBe(normal());
  });

  it('连携不耗弹不反击，每队每轮两次，受控时不追射', () => {
    const { state, drone, sentry, enemy } = battle();
    enemy.count = enemy.maxCount = 200;
    const events: CombatEvent[] = [], ammo = drone.ammo;
    const fire = () => fireLinkedDrones(state, sentry, enemy, catalog, events);
    const initialRng = { ...state.rng };
    const expected = rollStrikeDamage(state, drone, enemy, true, false, 1, 'clear', 1, catalog, 0, 0.45);
    state.rng = initialRng;
    fire(); fire(); fire();
    const assists = events.filter(e => e.type === 'SPELL_CAST').filter(e => e.spellId === 'fire_control_link');
    expect(assists).toHaveLength(2);
    expect(assists[0].damageMap?.[enemy.id]?.damage).toBe(expected.damage);
    expect(drone.ammo).toBe(ammo);
    expect(enemy.hasRetaliatedThisRound).toBe(false);
    state.round++;
    drone.statusEffects.blindRounds = 1; fire();
    expect(drone.droneLinkShots?.round).toBe(state.round - 1);
    drone.statusEffects.blindRounds = 0; fire();
    expect(drone.droneLinkShots).toEqual({ round: state.round, used: 1 });
  });

  it('整备恢复机械兵力、负面状态与弹药，联网、超频均能刷新及驱散', () => {
    const { state, sentry, engineer, master, cast, at } = battle();
    engineer.pos = at(0,7); master.pos = at(0,6);
    const target = (spellId: string, caster = master, unit = sentry) => cast(caster, { spellId, targetUnitId: unit.id });
    expect(target('field_repair', engineer, master).ok).toBe(false);
    sentry.count -= 2; sentry.ammo = 0; sentry.statusEffects.agedRounds = 2; sentry.statusEffects.empDisabled = { expiresOnTurnEnd: true };
    expect(target('field_repair', engineer).ok).toBe(true);
    expect(sentry.count).toBe(sentry.maxCount); expect(sentry.ammo).toBe(6);
    expect(sentry.statusEffects.agedRounds).toBeFalsy(); expect(sentry.statusEffects.empDisabled).toBeFalsy();
    const stats = () => computeUnitStats(sentry, state, catalog);
    const before = stats();
    for (let i = 0; i < 2; i++) expect(cast(master, { spellId: 'heavy_industry_link' }).ok).toBe(true);
    expect(stats().attack).toBe(before.attack + 2);
    expect(stats().defense).toBe(before.defense + 3);
    expect(getUnitEffectiveMagicResistance(sentry, state, catalog)).toBeCloseTo(before.magicResistance + 0.2);
    expect(target('module_overclock', master, master).ok).toBe(false);
    master.pos = at(15);
    state.tiles[hexKey(at(7))].losObstruction = 'full';
    state.tiles[hexKey(at(7))].elevation = 3;
    expect(target('module_overclock').ok).toBe(true);
    expect(getUnitShield(sentry).hp).toBe(master.count * 75);
    expect(stats().speed).toBe(before.speed + 3);
    applyDamageToUnit(state, sentry, 17, catalog, []);
    expect(getUnitShield(sentry).hp).toBe(master.count * 75 - 17);
    cleansePositiveEffects(sentry);
    expect(stats().attack).toBe(before.attack); expect(getUnitShield(sentry).hp).toBe(0);
  });

  it('力场只接受连续四格，对敌射击减半并与点防御乘算，重复跨墙只计一次', () => {
    const { state, sentry, drone, master, enemy, cast, at } = battle();
    drone.pos = at(0, 12); enemy.pos = at(6);
    const damage = (target = sentry) => calculateDamageRange(state, enemy, target, enemy.pos, true, 1, 1, catalog).maxDamage;
    const original = damage();
    const wall = (path: ReturnType<typeof at>[]) => cast(master, { spellId: 'deflector_wall', targetPath: path });
    const path = [at(2,7), at(2), at(2,9), at(3,9)];
    expect(wall(path.slice(0, 3)).ok).toBe(false);
    expect(wall([...path, at(4,9)]).ok).toBe(false);
    expect(wall([at(2), at(3), at(2), at(1)]).ok).toBe(false);
    expect(wall([at(2), at(3), at(5), at(6)]).ok).toBe(false);
    expect(master.mana).toBe(200);
    expect(state.battleSpellFlags.deflectorWalls ?? []).toHaveLength(0);
    expect(wall(path).ok).toBe(true); expect(wall(path).ok).toBe(true);
    expect(state.battleSpellFlags.deflectorWalls![0].keys).toEqual(path.map(hexKey));
    expect(Math.abs(damage() - original * 0.5)).toBeLessThanOrEqual(1);
    drone.pos = at(0,9);
    expect(Math.abs(damage() - original * 0.425)).toBeLessThanOrEqual(1);
    expect(state.battleSpellFlags.deflectorWalls![0].expiresRound).toBe(state.round + 4);
  });

  it('轨道炮只接受存活机械两格内的信标，对范围内敌军结算一次', () => {
    const { state, sentry, drone, master, enemy, second, at, cast } = battle();
    sentry.pos = at(0); drone.pos = at(9); enemy.pos = at(11); second.pos = at(11,9);
    const fire = (q: number) => cast(master, { spellId: 'orbital_laser', targetHex: at(q) });
    enemy.baseStats.grazeChance = 0;
    const previousPower = createSpellCastPowerContext(state, master, catalog.spells.orbital_laser, catalog).calcPower(60, 1);
    const expectedDamage = Math.round(previousPower * 1.6 * (1 - computeUnitStats(enemy, state, catalog).magicResistance));
    expect(fire(12).ok).toBe(false);
    const result = fire(11);
    expect(result.ok).toBe(true);
    const ev = result.events.find(e => e.type === 'SPELL_CAST' && e.spellId === 'orbital_laser')!;
    if (ev.type !== 'SPELL_CAST') throw new Error('缺少轨道炮结算事件');
    expect(Object.keys(ev.damageMap!).sort()).toEqual([enemy.id,second.id].sort());
    expect(ev.damageMap![enemy.id].damage).toBe(expectedDamage);
    drone.status = 'dead'; expect(fire(11).ok).toBe(false);
  });

  it('绊雷入两格永久显形，地面与强制位移在一圈边缘截停，雷伤仅波及两格敌军', () => {
    for (const forced of [false, true]) {
      const { state, engineer, enemy, second, at, cast } = battle();
      const center = at(2); engineer.pos = at(0,7); enemy.pos = at(7); second.pos = at(8);
      const oldPower = engineer.count * 16 + computeUnitStats(engineer, state, catalog).spellPower * 5;
      expect(cast(engineer, { spellId: 'emp_mine', targetHex: center }).ok).toBe(true);
      const mine = state.battleSpellFlags.empMines![0];
      expect(mine.power).toBe(Math.round(oldPower * 1.6));
      expect(mineVisibleTo(mine, 'right')).toBe(false);
      const events: CombatEvent[] = [];
      const walk = (q: number) => moveThroughEmbers(state, enemy, forced ? [enemy.pos, at(q)] : hexLine(enemy.pos, at(q)), catalog, events, { forced });
      walk(4); expect(mineVisibleTo(mine, 'right')).toBe(true);
      walk(6); expect(mine.revealedToEnemy).toBe(true);
      second.pos = at(2,10);
      const friendlyHp = engineer.currentHp;
      walk(1);
      expect(enemy.pos).toEqual(at(3));
      expect(state.battleSpellFlags.empMines).toHaveLength(0);
      const impact = events.find(e => e.type === 'SPELL_CAST');
      expect(impact?.damageMap?.[enemy.id]?.damage).toBe(Math.round(mine.power * (1 - computeUnitStats(enemy, state, catalog).magicResistance)));
      expect(canUnitRetaliateThisRound(enemy)).toBe(false);
      expect(second.statusEffects.empDisabled).toBeTruthy();
      expect(engineer.currentHp).toBe(friendlyHp);
      cleanseNegativeEffects(enemy); expect(enemy.statusEffects.empDisabled).toBeFalsy();
    }
  });

  it('布雷时附近已有敌人只显形，飞越和瞬移跳过不引爆，落地才触发', () => {
    for (const teleport of [true, false]) {
      const { state, enemy, engineer, at, cast } = battle();
      engineer.pos = at(0,7); enemy.pos = at(3);
      expect(cast(engineer, { spellId: 'emp_mine', targetHex: at(2) }).ok).toBe(true);
      expect(state.battleSpellFlags.empMines![0].revealedToEnemy).toBe(true);
      enemy.abilities.flying = !teleport;
      enemy.pos = at(-1);
      moveThroughEmbers(state, enemy, hexLine(enemy.pos, at(5)), catalog, [], { teleport });
      expect(state.battleSpellFlags.empMines).toHaveLength(1);
      moveThroughEmbers(state, enemy, hexLine(enemy.pos, at(3)), catalog, [], { teleport });
      expect(state.battleSpellFlags.empMines).toHaveLength(0);
    }
  });

  it('同侧最多六枚，重复布雷和超过上限都不扣费', () => {
    const { state, engineer, at, cast } = battle();
    engineer.pos = at(2,6);
    const place = (q: number) => cast(engineer, { spellId: 'emp_mine', targetHex: at(q, 7) });
    expect(place(1).ok).toBe(true); expect(place(1).ok).toBe(false);
    for (let q = 2; q <= 6; q++) { const result = place(q); expect(result.ok, result.error).toBe(true); }
    expect(place(0).ok).toBe(false); expect(engineer.mana).toBe(200);
    expect(state.battleSpellFlags.empMines).toHaveLength(6);
  });

  it('行动中触雷保留失能，下一次常规行动结束才恢复反击', () => {
    const { state, enemy, engineer, master, at, cast } = battle();
    enemy.pos = at(6); engineer.pos = at(0,7);
    expect(cast(engineer, { spellId: 'emp_mine', targetHex: at(2) }).ok).toBe(true);
    const initiative = () => computeUnitStats(enemy, state, catalog).initiative;
    const baseline = initiative();
    state.activeUnitId = enemy.id;
    moveThroughEmbers(state, enemy, hexLine(enemy.pos, at(2)), catalog, []);
    consumeActiveUnitTurn(state, enemy, [], catalog, 'MOVE');
    expect(initiative()).toBe(baseline - 3);
    expect(canUnitRetaliateThisRound(enemy)).toBe(false);
    enemy.hasActedThisRound = false;
    state.turnQueue = [enemy.id, master.id];
    advanceTurn(state, catalog, []);
    consumeActiveUnitTurn(state, enemy, [], catalog, 'DEFEND');
    expect(initiative()).toBe(baseline);
    expect(canUnitRetaliateThisRound(enemy)).toBe(true);
  });

  it.each(['field_repair', 'emp_mine', 'deflector_wall', 'heavy_industry_link', 'module_overclock', 'orbital_laser'])('AI 能识别 %s 的战机并提交合法目标', spellId => {
    const { state, engineer, master, drone, sentry, enemy, second, at, cast } = battle();
    const caster = engineer.knownSpellIds.includes(spellId) ? engineer : master;
    caster.knownSpellIds = [spellId]; caster.mana = 26;
    sentry.count -= 8; sentry.ammo = 0;
    drone.pos = at(3,7); enemy.pos = at(5,7); second.pos = at(5,8);
    enemy.count = 80;
    const intel = buildBattlefieldIntel(state, caster, catalog, AI_DIFFICULTY_PROFILES.master);
    const action = evaluateBestSpellAction(state, caster, intel, catalog)?.command;
    expect(action).toMatchObject({ type: 'CAST_SPELL', spellId });
    if (action?.type !== 'CAST_SPELL') throw new Error('缺少施法指令');
    if (spellId === 'deflector_wall') expect(action.targetPath).toHaveLength(4);
    const result = cast(caster, action);
    expect(result.ok, result.error).toBe(true);
  });

  it('双方 AI 操作秩序 C 阵的指令可合法推进至胜负', () => {
    const { state } = createReimuVsMarisaBattle({ mode: 'hotseat', leftFaction: 'order', rightFaction: 'order', lineupVariant: 'C', seed: 212 });
    state.controllers.left = state.controllers.right = 'ai';
    runAiBattleToFinish(state, 420);
    expect(state.phase).toBe('finished');
  }, 120000);
});
