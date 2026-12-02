import { describe, expect, it } from 'vitest';
import { chooseTacticalAiCommand } from '@ai/tacticalAi';
import { createBattleState, dispatchCombatCommand, findVisibleUnitAtHex, previewAttack } from '@core/combatEngine';
import { previewAreaRangedAttack } from '@core/combat/attackPreview';
import { calculateDamageRange } from '@core/combat/damage';
import { advanceTurn } from '@core/combat/turnFlow';
import { offsetToAxial } from '@core/hex';
import { computeUnitStats } from '@core/modifiers';
import { cleansePositiveEffects, validateSpellUnitTarget } from '@core/spells/helpers';
import { isConcealed } from '@core/spells/stealth';
import { TOUHOU_CATALOG as catalog } from '@data/battlePresets';
import { buildShrineNightBattleMap } from '@data/definitions';
import { flattenAllMapTiles } from './helpers/testUtils';

const veil = catalog.spells.chaos_shadow_veil;

function battle(allyId = 'forest_shadow_imp') {
  const map = buildShrineNightBattleMap();
  const { state } = createBattleState({
    mapWidth: map.width, mapHeight: map.height, tiles: map.tiles, seed: 5150,
    leftSlots: [{ kind: 'creature', defId: allyId, count: 3, col: 4, row: 10 }],
    rightSlots: [{ kind: 'creature', defId: 'ofuda_archer', count: 40, col: 12, row: 10 }],
    controllers: { left: 'human', right: 'human' },
  }, catalog);
  flattenAllMapTiles(state.tiles, 1);
  const [ally, enemy] = ['left', 'right'].map(side => Object.values(state.units).find(u => u.side === side)!);
  state.activeUnitId = ally.id;
  state.turnQueue = [enemy.id];
  return { state, ally, enemy };
}

describe('潜行视野与破隐伏击', () => {
  it('八格外起步，移动攻击到近身才显形，整次交锋禁手', () => {
    const { state, ally, enemy } = battle();
    expect(ally.baseStats.maxHp).toBe(13);
    expect(findVisibleUnitAtHex(state, ally.pos, false, 'left')).toBe(ally);
    expect(findVisibleUnitAtHex(state, ally.pos, false, 'right')).toBeNull();
    expect(previewAttack(state, enemy.id, ally.id, catalog).valid).toBe(false);
    expect(validateSpellUnitTarget(catalog.spells.chaos_magic_arrow, enemy, ally, state, catalog).ok).toBe(false);
    const preview = previewAttack(state, ally.id, enemy.id, catalog);
    expect(preview).toMatchObject({ valid: true, willRetaliate: false });
    expect(preview.movePath!.length).toBeGreaterThan(1);
    const result = dispatchCombatCommand(state, { type: 'ATTACK', unitId: ally.id, targetId: enemy.id }, catalog);
    expect(result.ok, result.error).toBe(true);
    const events = result.events.map(e => e.type);
    expect(events.indexOf('UNIT_REVEALED')).toBeGreaterThan(events.indexOf('UNIT_MOVED'));
    expect(events.indexOf('COMBAT_EXCHANGE')).toBeGreaterThan(events.indexOf('UNIT_REVEALED'));
    expect(result.events.find(e => e.type === 'COMBAT_EXCHANGE')?.defenderStrike).toBeNull();
    expect(findVisibleUnitAtHex(state, ally.pos, false, 'right')).toBe(ally);
  });

  it.each(['forest_shadow_imp', 'ofuda_archer'])('%s 相距五格时能突袭，单独移动到第四格会被发现', id => {
    const { state, ally, enemy } = battle(id);
    if (id === 'ofuda_archer') ally.statusEffects.shadowVeilRounds = 5;
    ally.pos = offsetToAxial(7, 10);
    expect(findVisibleUnitAtHex(state, ally.pos, false, enemy.side)).toBeNull();
    expect(previewAttack(state, ally.id, enemy.id, catalog, undefined, true)).toMatchObject({ valid: true, willRetaliate: false });
    const result = dispatchCombatCommand(state, { type: 'MOVE', unitId: ally.id, to: offsetToAxial(8, 10) }, catalog);
    expect(result.ok, result.error).toBe(true);
    expect(findVisibleUnitAtHex(state, ally.pos, false, enemy.side)).toBe(ally);
    expect(previewAttack(state, ally.id, enemy.id, catalog, undefined, true)).toMatchObject({ valid: true, willRetaliate: true });
  });

  it('术式能在五格处隐藏射手，射击禁手一次，擦弹与承伤保持原值', () => {
    const { state, ally, enemy } = battle('ofuda_archer');
    enemy.pos = offsetToAxial(9, 10);
    const graze = () => computeUnitStats(ally, state, catalog).grazeChance;
    const damage = () => calculateDamageRange(state, enemy, ally, enemy.pos, true, 1, 1, catalog).maxDamage;
    const before = [graze(), damage()];
    ally.knownSpellIds.push(veil.id);
    ally.mana = 10;
    const cast = dispatchCombatCommand(state, { type: 'CAST_SPELL', unitId: ally.id, spellId: veil.id, targetUnitId: ally.id }, catalog);
    expect(cast.ok, cast.error).toBe(true);
    expect(ally.statusEffects.shadowVeilRounds).toBe(5);
    expect(isConcealed(state, ally)).toBe(true);
    expect([graze(), damage()]).toEqual(before);
    expect(previewAttack(state, ally.id, enemy.id, catalog)).toMatchObject({ valid: true, isRanged: true, willRetaliate: false });
    state.activeUnitId = ally.id;
    const strike = dispatchCombatCommand(state, { type: 'ATTACK', unitId: ally.id, targetId: enemy.id }, catalog);
    expect(strike.ok, strike.error).toBe(true);
    expect(ally.statusEffects.shadowVeilRounds).toBeUndefined();
    expect(isConcealed(state, ally)).toBe(false);
    expect(previewAttack(state, ally.id, enemy.id, catalog).willRetaliate).toBe(true);
  });

  it('雷达能反隐，驱散与五轮到期均解除法术；仅允许非四格友军', () => {
    const { state, ally, enemy } = battle('ofuda_archer');
    expect(veil).toMatchObject({ level: 3, alignment: 'chaos', range: 17, fixedRange: true, buffDuration: 5 });
    for (const footprint of ['1x1', '1x2', '2x1', '2x2'] as const) {
      expect(validateSpellUnitTarget(veil, ally, { ...ally, footprint }, state, catalog).ok).toBe(footprint !== '2x2');
    }
    expect(validateSpellUnitTarget(veil, ally, enemy, state, catalog).ok).toBe(false);
    ally.statusEffects.shadowVeilRounds = 5;
    enemy.abilities.radarReveal = true;
    expect(isConcealed(state, ally)).toBe(false);
    expect(previewAttack(state, ally.id, enemy.id, catalog).notes).not.toContain('破隐禁手');
    enemy.abilities.radarReveal = false;
    expect(isConcealed(state, ally)).toBe(true);
    cleansePositiveEffects(ally, state);
    expect(isConcealed(state, ally)).toBe(false);
    ally.statusEffects.shadowVeilRounds = 5;
    for (let remaining = 4; remaining >= 0; remaining--) {
      state.turnQueue = [];
      state.waitQueue = [];
      advanceTurn(state, catalog, []);
      expect(ally.statusEffects.shadowVeilRounds ?? 0).toBe(remaining);
    }
  });

  it('十七格可以施法，十八格拒绝且不扣灵力', () => {
    const { state, ally, enemy } = battle('ofuda_archer');
    const target = { ...structuredClone(ally), id: 'veil_recipient', pos: offsetToAxial(19, 10) };
    state.units[target.id] = target;
    ally.pos = offsetToAxial(1, 10);
    enemy.pos = offsetToAxial(7, 2);
    ally.knownSpellIds.push(veil.id);
    ally.mana = 20;
    const cast = () => dispatchCombatCommand(state, { type: 'CAST_SPELL', unitId: ally.id, spellId: veil.id, targetUnitId: target.id }, catalog);
    expect(cast().ok).toBe(false);
    expect(ally.mana).toBe(20);
    target.pos = offsetToAxial(18, 10);
    const result = cast();
    expect(result.ok, result.error).toBe(true);
    expect(target.statusEffects.shadowVeilRounds).toBe(5);
  });

  it('反禁手能挡住近战破隐禁手，突袭中进入雷达覆盖也能被回击', () => {
    const { state, ally, enemy } = battle();
    enemy.abilities.counterSuppression = true;
    expect(previewAttack(state, ally.id, enemy.id, catalog).willRetaliate).toBe(true);
    enemy.abilities.counterSuppression = false;
    const sentry = { ...structuredClone(enemy), id: 'radar', pos: offsetToAxial(19, 10) };
    sentry.abilities.radarReveal = true;
    state.units[sentry.id] = sentry;
    expect(isConcealed(state, ally)).toBe(true);
    expect(previewAttack(state, ally.id, enemy.id, catalog).willRetaliate).toBe(true);
  });

  it('仅剩隐形敌军时 AI 可以合法行动，盲射范围伤害照常结算', () => {
    const { state, ally, enemy } = battle();
    state.activeUnitId = enemy.id;
    const command = chooseTacticalAiCommand(state, catalog);
    expect(['MOVE', 'DEFEND']).toContain(command?.type);
    expect(dispatchCombatCommand(structuredClone(state), command!, catalog).ok).toBe(true);
    enemy.abilities.areaRanged = true;
    const preview = previewAreaRangedAttack(state, enemy.id, ally.pos, catalog);
    expect(preview.valid).toBe(true);
    expect(preview.targets.some(t => t.unitId === ally.id)).toBe(false);
    const attack = dispatchCombatCommand(state, { type: 'ATTACK_HEX', unitId: enemy.id, targetHex: ally.pos }, catalog);
    expect(attack.ok, attack.error).toBe(true);
    expect(attack.events.find(e => e.type === 'AREA_RANGED_ATTACK')?.hits.some(h => h.targetId === ally.id)).toBe(true);
  });
});
