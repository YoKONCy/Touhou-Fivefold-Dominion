import { describe, expect, it } from 'vitest';
import { createReimuVsMarisaBattle, TOUHOU_CATALOG as catalog } from '@data/battlePresets';
import { buildBattlefieldIntel } from '@ai/threatMap';
import { evaluateBestSpellAction } from '@ai/spellEvaluator';
import { AI_DIFFICULTY_PROFILES } from '@ai/types';
import { previewAttack } from '@core/combat/attackPreview';
import { applyDamageToUnit, calculateDamageRange, simulateKills } from '@core/combat/damage';
import { moveThroughEmbers } from '@core/combat/creatureTactics';
import { getMountHp } from '@core/combat/shields';
import { getUnitReachableMap } from '@core/combat/spatial';
import { getRevivalCountLimit } from '@core/combat/stackHealth';
import { consumeActiveUnitTurn } from '@core/combat/turnQueue';
import { advanceTurn } from '@core/combat/turnFlow';
import { computeUnitStats, getUnitEffectiveMagicResistance } from '@core/modifiers';
import { getAvailableCorpseHp, validateSpellUnitTarget } from '@core/spells/helpers';
import { hexKey } from '@core/hex';
import type { CombatEvent } from '@core/types';
import { castSpellAsUnit, clearMapObstacles } from './helpers/testUtils';

function battle() {
  const { state } = createReimuVsMarisaBattle({ mode:'hotseat', leftFaction:'death', rightFaction:'life', lineupVariant:'C', seed:121 });
  clearMapObstacles(state.tiles,{flattenAllElevation:1});
  const find = (id: string) => Object.values(state.units).find(u => u.defId === id)!;
  const knight = find('headless_knight'), ferryman = find('ferryman'), yama = find('yama');
  const zombie = find('zombie'), victim = find('kedama'), hero = find('hero_reimu');
  victim.pos = {q:3,r:9};
  knight.pos = {q:0,r:9};
  ferryman.pos = {q:1,r:7};
  return { state, knight, ferryman, yama, zombie, victim, hero };
}

describe('死亡城镇彼岸行军', () => {
  it('两翼的死亡 C 阵均能部署一至四阶新兵种', () => {
    const {state} = createReimuVsMarisaBattle({mode:'hotseat',leftFaction:'death',rightFaction:'death',lineupVariant:'C'});
    for (const side of ['left','right']) {
      const ids = Object.values(state.units).filter(u => u.side === side).map(u => u.defId);
      expect(ids).toEqual(expect.arrayContaining(['zombie','ferryman','yama','headless_knight']));
    }
  });

  it('所有骑士共用马血，余一点仍能冲锋，击穿后先扣法术盾再扣骑士', () => {
    const {state, knight, victim} = battle();
    const hp = knight.currentHp;
    expect(knight.mountHp).toBe(60 * knight.count);
    const speed = () => computeUnitStats(knight, state, catalog).speed;
    const movementBudget = () => Math.max(...getUnitReachableMap(state, knight, catalog).costs.values());
    const mountedSpeed = speed();
    expect(movementBudget()).toBe(mountedSpeed);
    knight.statusEffects.tempShieldHp = 7;
    const hit = (n: number) => applyDamageToUnit(state,knight,n,catalog,[]);
    hit(knight.mountHp! - 1);
    expect(knight).toMatchObject({mountHp:1,currentHp:hp,statusEffects:{tempShieldHp:7}});
    expect(speed()).toBe(mountedSpeed);
    const range = (steps: number) => calculateDamageRange(state,knight,victim,knight.pos,false,1,1,catalog,steps).maxDamage;
    expect(range(4)).toBeGreaterThan(range(0));
    expect(simulateKills(knight,hp+7,hp)).toBe(0);
    hit(10);
    expect(knight).toMatchObject({mountHp:0,currentHp:hp-2,statusEffects:{tempShieldHp:0}});
    expect(speed()).toBe(mountedSpeed - 3);
    expect(movementBudget()).toBe(mountedSpeed - 3);
    expect(range(4)).toBe(range(0));
  });

  it('召马以占地边缘量两格，拒绝骑乘或超距，成功只耗实际马血且消耗十二灵力', () => {
    const {state, knight, victim} = battle();
    victim.count = 1;
    const cast = () => castSpellAsUnit(state,knight,{spellId:'raise_steeds',targetUnitId:victim.id},{mana:16});
    expect(cast().ok).toBe(false);
    knight.mountHp=0;
    victim.pos={q:5,r:9};
    expect(cast().ok).toBe(false);
    expect(victim.statusEffects.consumedCorpseHp ?? 0).toBe(0);
    victim.pos={q:3,r:9};
    const available=getAvailableCorpseHp(state,victim,catalog);
    const result=cast();
    expect(result.ok,result.error).toBe(true);
    expect(knight.mana).toBe(4);
    expect(getMountHp(knight)).toBe(knight.count * 60);
    expect(getAvailableCorpseHp(state,victim,catalog)).toBe(available-knight.mountHp!);
  });

  it('残骸不足一匹的生命也能恢复骑乘', () => {
    const {state,knight,victim} = battle();
    knight.mountHp=0;
    const footSpeed = computeUnitStats(knight, state, catalog).speed;
    victim.count--;
    victim.statusEffects.consumedCorpseHp=getAvailableCorpseHp(state,victim,catalog)-1;
    const result=castSpellAsUnit(state,knight,{spellId:'raise_steeds',targetUnitId:victim.id},{mana:16});
    expect(result.ok,result.error).toBe(true);
    expect(getMountHp(knight)).toBe(1);
    expect(computeUnitStats(knight, state, catalog).speed).toBe(footSpeed + 3);
    expect(getAvailableCorpseHp(state,victim,catalog)).toBe(0);
  });

  it('反禁手可反击近战禁手，已耗尽反击次数时仍无法反击', () => {
    const {state,knight,victim} = battle();
    victim.pos={q:2,r:9};
    victim.abilities.noRetaliation=true;
    const preview=() => previewAttack(state,victim.id,knight.id,catalog,undefined,true);
    expect(preview().willRetaliate).toBe(true);
    knight.hasRetaliatedThisRound=true;
    expect(preview().willRetaliate).toBe(false);
  });

  it('阎魔对召唤、招魂与幻象只乘一次，亲手判死的兵数独立于招魂残骸', () => {
    const {state,yama,victim} = battle();
    const damage = () => calculateDamageRange(state,yama,victim,yama.pos,false,1,1,catalog).maxDamage;
    const normal=damage();
    for (const kind of ['summoned','illusion','raised'] as const) {
      victim.summonKind=kind;
      expect(Math.abs(damage()-normal*2.5)).toBeLessThanOrEqual(2);
    }
    delete victim.summonKind;
    const hp=computeUnitStats(victim,state,catalog).maxHp;
    applyDamageToUnit(state,victim,hp*2,catalog,[],true,'physical',yama);
    applyDamageToUnit(state,victim,hp,catalog,[]);
    expect(victim.soulReapedCount).toBe(2);
    expect(getRevivalCountLimit(victim)).toBe(victim.maxCount-2);
    expect(getAvailableCorpseHp(state,victim,catalog)).toBe(3*hp);
  });

  it('AI 会给落马骑士选用有效残骸，也会用界线拦截高威胁飞兵', () => {
    const {state,knight,victim,ferryman} = battle();
    const choose = (unit: typeof knight) => evaluateBestSpellAction(state,unit,
      buildBattlefieldIntel(state,unit,catalog,AI_DIFFICULTY_PROFILES.master),catalog)?.command;
    knight.mountHp=0;
    victim.count-=6;
    expect(choose(knight)).toMatchObject({type:'CAST_SPELL',spellId:'raise_steeds',targetUnitId:victim.id});
    victim.abilities.flying=true;
    victim.baseStats.minDamage=60;
    victim.baseStats.maxDamage=70;
    const command=choose(ferryman);
    expect(command).toMatchObject({type:'CAST_SPELL',spellId:'ferry_boundary'});
    if (command?.type === 'CAST_SPELL') {
      expect(command.targetPath?.length).toBeGreaterThan(1);
      expect(castSpellAsUnit(state,ferryman,command,{mana:8}).ok).toBe(true);
    }
  });

  it('僵尸抵御纯减益，受到伤害型法术，驱散和位移仍可生效', () => {
    const {state,hero,zombie} = battle();
    const valid=(id:string) => validateSpellUnitTarget(catalog.spells[id],hero,zombie,state,catalog);
    expect(valid('death_curse').ok).toBe(false);
    expect(valid('spider_web').ok).toBe(false);
    expect(valid('chaos_magic_arrow').ok).toBe(true);
    expect(valid('order_displacement').ok).toBe(true);
    expect(valid('death_cancellation').ok).toBe(true);
  });

  it('重叠界线只减半一次，只有布界的摆渡人获得额外伤害', () => {
    const {state, ferryman, victim} = battle();
    const other = { ...ferryman, id: '另一队摆渡人' };
    state.units[other.id] = other;
    victim.baseStats.magicResistance = 0.6;
    const keys = [hexKey({q:3,r:9})];
    state.battleSpellFlags.ferryBoundaries = [ferryman, other].map(unit => ({casterId:unit.id,keys,expiresRound:state.round+2}));
    moveThroughEmbers(state,victim,[{q:2,r:9},{q:4,r:9}],catalog,[]);
    expect(victim.statusEffects.boundaryMark?.casterIds).toEqual([ferryman.id, other.id]);
    expect(getUnitEffectiveMagicResistance(victim,state,catalog)).toBe(0.3);
    const roll = (id:string) => calculateDamageRange(state,{...ferryman,id},victim,ferryman.pos,false,1,1,catalog).maxDamage;
    expect(Math.abs(roll(ferryman.id) - roll('未布界的摆渡人') * 1.5)).toBeLessThanOrEqual(2);
  });

  it('单点不能布界，连续折线只结算一次并保留完整笔顺', () => {
    const {state, ferryman} = battle();
    const spellId = 'ferry_boundary';
    const path = [{q:2,r:8}, {q:3,r:8}, {q:3,r:9}, {q:2,r:10}, {q:3,r:10}];
    const cast = (targetPath?: typeof path) =>
      castSpellAsUnit(state, ferryman, {spellId, targetHex:path[0], targetPath}, {mana:8});
    for (const invalid of [undefined, [], [path[0]], [path[0], path[1], path[0]], [...path, {q:4,r:10}]]) {
      expect(cast(invalid).ok).toBe(false);
      expect(ferryman.mana).toBe(8);
      expect(ferryman.hasActedThisRound).toBe(false);
      expect(state.battleSpellFlags.ferryBoundaries ?? []).toHaveLength(0);
    }
    const round = state.round;
    const result = cast(path);
    expect(result.ok, result.error).toBe(true);
    expect(ferryman.mana).toBe(4);
    expect(state.battleSpellFlags.ferryBoundaries).toEqual([{casterId:ferryman.id, keys:path.map(hexKey), expiresRound:round + 2}]);
    expect(result.events.filter(e => e.type === 'SPELL_CAST')).toMatchObject([{spellId, targetPath:path}]);
  });

  it('绘线取连续格，飞越及击退触发；瞬移、死亡阵营与界线过期不触发', () => {
    const {state,ferryman,victim,zombie} = battle();
    const line=[{q:3,r:9},{q:3,r:10}];
    const cast=(path:typeof line) => castSpellAsUnit(state,ferryman,{spellId:'ferry_boundary',targetPath:path,targetHex:path[0]},{mana:8});
    expect(cast([line[0],{q:5,r:10}]).ok).toBe(false);
    const result=cast(line);
    expect(result.ok,result.error).toBe(true);
    expect(state.battleSpellFlags.ferryBoundaries![0].keys).toEqual(line.map(hexKey));
    const path=[{q:1,r:9},{q:5,r:9}];
    victim.baseStats.magicResistance=0.4;
    const def=computeUnitStats(victim,state,catalog).defense;
    victim.abilities.flying=true;
    const events: CombatEvent[] = [];
    moveThroughEmbers(state,victim,path,catalog,events);
    expect(events.filter(e => e.type === 'BOUNDARY_CROSSED')).toEqual([{type:'BOUNDARY_CROSSED',unitId:victim.id,hex:line[0]}]);
    expect(victim.statusEffects.boundaryMark).toMatchObject({ casterIds: [ferryman.id] });
    expect(getUnitEffectiveMagicResistance(victim,state,catalog)).toBe(0.2);
    expect(computeUnitStats(victim,state,catalog).defense).toBe(Math.round(def/2));
    delete victim.statusEffects.boundaryMark;
    victim.abilities.teleport=true;
    events.length = 0;
    moveThroughEmbers(state,victim,path,catalog,events);
    expect(events.some(e => e.type === 'BOUNDARY_CROSSED')).toBe(false);
    expect(victim.statusEffects.boundaryMark).toBeUndefined();
    moveThroughEmbers(state,victim,path,catalog,[],{forced:true});
    expect(victim.statusEffects.boundaryMark).toMatchObject({ casterIds: [ferryman.id] });
    consumeActiveUnitTurn(state,victim,[],catalog);
    expect(victim.statusEffects.boundaryMark).toBeDefined();
    victim.hasActedThisRound=false;
    state.turnQueue=[victim.id];
    advanceTurn(state,catalog,[]);
    consumeActiveUnitTurn(state,victim,[],catalog);
    expect(victim.statusEffects.boundaryMark).toBeUndefined();
    moveThroughEmbers(state,zombie,path,catalog,[]);
    expect(zombie.statusEffects.boundaryMark).toBeUndefined();
    state.round+=2;
    moveThroughEmbers(state,victim,path,catalog,[],{forced:true});
    expect(victim.statusEffects.boundaryMark).toBeUndefined();
  });
});
