import { isElementalUnit, isIllusionUnit } from '../creatureTypes';
import { getFootprintHexes } from '../hex';
import type { BattleState, BattleUnit, CombatEvent } from '../types';
import type { CombatContentCatalog } from '../combat/types';
import { allocateHpPoolToStack, canPlaceFootprintAt, findNearestOpenAnchor, spawnSummonedStack } from './helpers';

export const PUPPET_CONVERSION_PERCENT = 90;
export const PUPPET_RECYCLE_PERCENT = 66;

export function getPuppetRecycleHp(puppet: BattleUnit, unitMaxHp: number): number {
  const remainingHp = (puppet.count - 1) * unitMaxHp + puppet.currentHp;
  return Math.round(remainingHp * PUPPET_RECYCLE_PERCENT / 100);
}

/** 主动召唤与密偶化共用每位大师 2.7 只人形的生命预算。 */
export function getPuppetSummonHp(masterCount: number, unitMaxHp: number): number {
  return Math.round(masterCount * 27 * unitMaxHp / 10);
}

/** 每位大师可修缮相当于三只半目标人形的生命。 */
export function getPuppetRepairHp(masterCount: number, unitMaxHp: number): number {
  return Math.round(masterCount * 3.5 * unitMaxHp);
}

/** 只在阵亡或英雄倒下后造偶，致命一击按护盾之后实际失去的生命结算。 */
export function convertDefeatedUnitToPuppets(
  state: BattleState, master: BattleUnit, masterCount: number, defeated: BattleUnit, lostHp: number,
  catalog: CombatContentCatalog, events: CombatEvent[],
): void {
  if (isIllusionUnit(master) || master.id === defeated.id || masterCount <= 0 ||
      isElementalUnit(defeated) || isIllusionUnit(defeated)) return;

  const doll = catalog.creatures.hourai_doll;
  const maxHp = doll.baseStats.maxHp;
  const hpPool = Math.min(Math.round(lostHp * PUPPET_CONVERSION_PERCENT / 100), getPuppetSummonHp(masterCount, maxHp));
  const { count, currentHp } = allocateHpPoolToStack(hpPool, maxHp);
  if (count <= 0) return;

  const pos = getFootprintHexes(defeated.pos, defeated.footprint)
    .find(hex => canPlaceFootprintAt(state, hex, doll.footprint))
    ?? findNearestOpenAnchor(state, defeated.pos, doll.footprint, false, 1);
  if (!pos) {
    state.actionLog.push(`「密偶化」未能生效，${defeated.name}倒下处及邻格均无法放置武装人形。`);
    return;
  }

  const raised = spawnSummonedStack(state, master.side, doll, count, pos, {
    isSummoned: true, summonKind: 'summoned', initialCurrentHp: currentHp,
  });
  if (defeated.kind === 'creature') {
    defeated.statusEffects.consumedCorpseHp = (defeated.statusEffects.consumedCorpseHp ?? 0) + hpPool;
  }
  state.actionLog.push(`${master.name}触发「密偶化」，从${defeated.name}倒下处造出 ${count} 只武装人形（共 ${hpPool} 生命，队首 ${currentHp}/${maxHp}）。`);
  events.push({
    type: 'SPELL_CAST', phase: 'impact', casterId: master.id, spellId: 'puppet_conversion', spellName: '密偶化',
    targetHex: pos, vfxKey: 'star_burst', summonedUnitIds: [raised.id], affectedUnitIds: [raised.id],
    noteText: `密偶化 · 武装人形 ×${count}`,
  });
}
