import { describe, expect, it } from 'vitest';
import { createReimuVsMarisaBattle, TOUHOU_CATALOG as catalog } from '@data/battlePresets';
import { buildBattlefieldIntel } from '@ai/threatMap';
import { evaluateBestAttackAction } from '@ai/combatEvaluator';
import { evaluateBestSpellAction } from '@ai/spellEvaluator';
import { AI_DIFFICULTY_PROFILES } from '@ai/types';
import { previewAttack } from '@core/combat/attackPreview';
import { dispatchCombatCommand } from '@core/combatEngine';
import { applyDamageToUnit, calculateDamageRange, dealDamageToUnit, simulateKills } from '@core/combat/damage';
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
  const zombie = find('zombie'), victim = find('shide_child'), hero = find('hero_reimu');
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
    const events: CombatEvent[] = [];
    const hit = (n: number) => applyDamageToUnit(state,knight,n,catalog,events);
    hit(knight.mountHp! - 1);
    expect(events.some(e => e.type === 'UNIT_DISMOUNTED')).toBe(false);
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
    hit(1);
    expect(events.filter(e => e.type === 'UNIT_DISMOUNTED')).toEqual([{type:'UNIT_DISMOUNTED',unitId:knight.id}]);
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
    expect(result.events.find(e => e.type === 'SPELL_CAST')).toMatchObject({
      spellId:'raise_steeds',targetHex:victim.pos,affectedUnitIds:[knight.id],
    });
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
    const events: CombatEvent[] = [];
    const hp = knight.currentHp;
    applyDamageToUnit(state,knight,1,catalog,events);
    expect(knight.currentHp).toBe(hp);
    expect(events.filter(e => e.type === 'UNIT_DISMOUNTED')).toEqual([{type:'UNIT_DISMOUNTED',unitId:knight.id}]);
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

  it.each(['summoned','raised','illusion'] as const)('阎魔减免来自 %s 的物理与魔法伤害，减免先于护盾', kind => {
    const {state,yama,victim} = battle();
    const physical = () => calculateDamageRange(state,victim,yama,victim.pos,false,1,1,catalog).maxDamage;
    const normal = physical();
    victim.summonKind = kind;
    expect(physical()).toBe(Math.round(normal * 0.6));
    yama.statusEffects.tempShieldHp = 100;
    const hp = yama.currentHp;
    const hit = () => dealDamageToUnit(state,yama,50,catalog,[],true,'magic',victim).damage;
    expect(hit()).toBe(30);
    expect(yama.statusEffects.tempShieldHp).toBe(70);
    delete victim.summonKind;
    expect(hit()).toBe(50);
    expect(yama.statusEffects.tempShieldHp).toBe(20);
    expect(yama.currentHp).toBe(hp);
  });

  it('阎魔可在自身移动力内瞬移越障', () => {
    const {state,yama} = battle();
    yama.pos = {q:2,r:7};
    for (const tile of Object.values(state.tiles)) if (tile.q === 5) tile.terrain = 'wall';
    const reachable = getUnitReachableMap(state,yama,catalog);
    expect(reachable.costs.has(hexKey({q:10,r:7}))).toBe(true);
    expect(reachable.costs.has(hexKey({q:11,r:7}))).toBe(false);
    state.activeUnitId = yama.id;
    const result = dispatchCombatCommand(state,{type:'MOVE',unitId:yama.id,to:{q:10,r:7}},catalog);
    expect(result.ok, result.error).toBe(true);
    expect(yama.pos).toEqual({q:10,r:7});
  });

  it('召唤兵施法命中阎魔时，战报与实际损血只减免一次', () => {
    function cast(summoned: boolean) {
      const {state,yama,victim} = battle();
      victim.pos = {q:3,r:7};
      yama.pos = {q:4,r:7};
      victim.abilities.spellcaster = true;
      victim.isSummoned = summoned;
      const hp = () => (yama.count - 1) * computeUnitStats(yama,state,catalog).maxHp + yama.currentHp;
      const before = hp();
      const result = castSpellAsUnit(state,victim,{spellId:'chaos_magic_arrow', targetUnitId:yama.id},{ensureKnown:true});
      expect(result.ok, result.error).toBe(true);
      const event = result.events.find(e => e.type === 'SPELL_CAST');
      const damage = event?.damageMap?.[yama.id]?.damage;
      expect(damage).toBe(before - hp());
      return before - hp();
    }
    const normal = cast(false);
    expect(normal).toBeGreaterThan(1);
    expect(cast(true)).toBe(Math.round(normal * 0.6));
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

  it('十一格内可以连续布界八格，超距、超长、单点和重复落笔均不耗行动', () => {
    const {state, ferryman} = battle();
    const spellId = 'ferry_boundary';
    const path = [
      {q:5,r:7}, {q:6,r:7}, {q:7,r:7}, {q:8,r:7},
      {q:8,r:8}, {q:9,r:8}, {q:10,r:8}, {q:11,r:8},
    ];
    const cast = (targetPath?: typeof path) =>
      castSpellAsUnit(state, ferryman, {spellId, targetHex:targetPath?.[0] ?? path[0], targetPath}, {mana:8});
    for (const invalid of [undefined, [], [path[0]], [path[0], path[1], path[0]], [...path, {q:10,r:9}], [{q:12,r:7}, {q:13,r:7}]]) {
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

  it('摆渡人只对越界目标获得长手，友方布界也能隔格出击', () => {
    const {state, ferryman, victim} = battle();
    ferryman.statusEffects.spiderWeb = true;
    victim.pos = {q:3,r:7};
    const attack = () => previewAttack(state, ferryman.id, victim.id, catalog);
    expect(attack().valid).toBe(false);
    victim.statusEffects.boundaryMark = {casterIds:['另一队摆渡人'], expiresOnTurnEnd:false};
    victim.pos = {q:4,r:7};
    expect(attack().valid).toBe(false);
    victim.pos = {q:3,r:7};
    expect(attack()).toMatchObject({valid:true, isRanged:false, moveTo:undefined, willRetaliate:false});

    const intel = buildBattlefieldIntel(state, ferryman, catalog, AI_DIFFICULTY_PROFILES.master);
    const command = evaluateBestAttackAction(state, ferryman, intel, catalog)?.command;
    expect(command).toMatchObject({type:'ATTACK', targetId:victim.id, moveTo:undefined});
    state.activeUnitId = ferryman.id;
    const result = dispatchCombatCommand(state, command!, catalog);
    expect(result.ok, result.error).toBe(true);
    expect(result.events.find(e => e.type === 'COMBAT_EXCHANGE')).toMatchObject({defenderId:victim.id, defenderStrike:null});
    expect(ferryman.pos).toEqual({q:1,r:7});
  });

  it('长手敌军突刺摆渡人时，途中新获的越界印记也会使摆渡人能够隔格反击', () => {
    const {state, ferryman, victim} = battle();
    victim.pos = {q:5,r:7};
    victim.abilities.longWeapon = true;
    const landing = {q:3,r:7};
    const preview = () => previewAttack(state, victim.id, ferryman.id, catalog, landing, true);
    expect(preview()).toMatchObject({valid:true, moveTo:landing, willRetaliate:false});
    state.battleSpellFlags.ferryBoundaries = [{casterId:ferryman.id, keys:[hexKey(landing)], expiresRound:state.round+2}];
    expect(preview()).toMatchObject({valid:true, moveTo:landing, willRetaliate:true});
    expect(victim.statusEffects.boundaryMark).toBeUndefined();
    state.activeUnitId = victim.id;
    const result = dispatchCombatCommand(state, {type:'ATTACK', unitId:victim.id, targetId:ferryman.id, moveTo:landing}, catalog);
    expect(result.ok, result.error).toBe(true);
    expect(result.events.some(e => e.type === 'BOUNDARY_CROSSED' && e.unitId === victim.id)).toBe(true);
    expect(result.events.find(e => e.type === 'COMBAT_EXCHANGE')).toMatchObject({defenderStrike:{isRetaliation:true}});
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
