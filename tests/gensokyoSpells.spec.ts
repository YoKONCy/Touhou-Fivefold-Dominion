import { describe, expect, it } from 'vitest';
import { createBattleState, dispatchCombatCommand, getAvailableCorpseHp, getUnitOccupiedHexes } from '@core/combatEngine';
import { applyDamageToUnit } from '@core/combat/damage';
import { grantGrazeReward } from '@core/combat/strikeEffects';
import { advanceTurn } from '@core/combat/turnFlow';
import { hexEquals, hexKey, offsetToAxial } from '@core/hex';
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
  advanceTurn(state, catalog, []);
}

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

  it('尸灯耗尽残骸，对相邻敌队各结算一次，并保留周围友军', () => {
    const { state, remilia, dog, maiden, archers, fur } = battle();
    dog.count = 1;
    const cells = getUnitOccupiedHexes(dog);
    const end = cells.reduce((best, c) => c.q > best.q ? c : best);
    archers.pos = { q: end.q + 1, r: end.r };
    fur.pos = { q: end.q + 1, r: end.r - 1 };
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

  it('给自己记录坐标时保留标记，等待不消耗，移动结束后实际回到原位', () => {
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
    expect(result.events.filter((e) => e.type === 'UNIT_MOVED')).toHaveLength(2);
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
