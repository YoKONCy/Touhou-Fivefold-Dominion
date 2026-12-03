import { getFootprintHexes, hexLine, minHexSetDistance, type HexCoord } from '../hex';
import { computeUnitStats } from '../modifiers';
import { distanceToUnit } from '../spells/orderTech';
import { enforceUnitStatusSlotCap, markStatusEffectOrder } from '../statusCap';
import type { BattleState, BattleUnit, CombatEvent, EmpMineTrap } from '../types';
import { applyMagicDamageToUnit, grantGrazeReward, handlePostKillRewards } from './damage';
import { computeAndApplySpellDamage } from '../spells/helpers';
import { sortUnitIdsByTurnPriority } from './turnQueue';
import type { CombatContentCatalog } from './types';

function explodeMine(state: BattleState, mine: EmpMineTrap, catalog: CombatContentCatalog, events: CombatEvent[]) {
  const source = state.units[mine.casterId];
  const damageMap: Record<string, { damage: number; kills: number; grazed: boolean }> = {};
  for (const target of Object.values(state.units)) {
    if (target.side === mine.side || target.status !== 'alive' || target.statusEffects.sanctuary || target.abilities.magicImmune || distanceToUnit(target, [mine.center]) > 2) continue;
    const resistant = computeUnitStats(target, state, catalog).magicResistance >= 1;
    damageMap[target.id] = computeAndApplySpellDamage(state, source, target, catalog.spells.emp_mine, mine.power, catalog, events,
      { applyDamageToUnit: applyMagicDamageToUnit, grantGrazeReward, handlePostKillRewards }, 0);
    if (target.status === 'alive' && !resistant) {
      target.statusEffects.empDisabled = { expiresOnTurnEnd: false };
      markStatusEffectOrder(target, state, 'empDisabled');
      enforceUnitStatusSlotCap(target, undefined, state);
    }
  }
  const pending = state.turnQueue.filter(id => id !== state.activeUnitId);
  state.turnQueue = [...state.turnQueue.filter(id => id === state.activeUnitId), ...sortUnitIdsByTurnPriority(pending, state, catalog)];
  events.push({ type: 'SPELL_CAST', phase: 'impact', casterId: mine.casterId, spellId: 'emp_mine', spellName: '雷符「磁暴绊雷」',
    vfxKey: 'emp_mine', targetHex: mine.center, affectedUnitIds: Object.keys(damageMap), damageMap });
  state.actionLog.push('磁暴绊雷引爆，电磁脉冲扫过附近的敌军。');
}

/** 地面每一步按整队占地触雷，飞行和瞬移只在落地时引爆。 */
export function crossEmpMines(state: BattleState, unit: BattleUnit, from: HexCoord, to: HexCoord, teleport: boolean, airborne: boolean,
  landing: boolean, catalog: CombatContentCatalog, events: CombatEvent[]) {
  const mines = state.battleSpellFlags.empMines;
  if (!mines?.length) return false;
  const route = teleport ? [to] : hexLine(from, to).slice(1);
  const triggered: EmpMineTrap[] = [];
  for (const mine of mines) {
    if (mine.side === unit.side) continue;
    const distance = (pos: HexCoord) => minHexSetDistance(getFootprintHexes(pos, unit.footprint), [mine.center]);
    if (!mine.revealedToEnemy && route.some(pos => distance(pos) <= 2)) {
      mine.revealedToEnemy = true;
      state.actionLog.push(unit.name + '发现了一枚磁暴绊雷。');
      events.push({ type: 'EMP_REVEALED', hex: mine.center, casterId: mine.casterId });
    }
    if ((!airborne || landing) && distance(to) <= 1) triggered.push(mine);
  }
  if (!triggered.length) return false;
  state.battleSpellFlags.empMines = mines.filter(m => !triggered.includes(m));
  for (const mine of triggered) explodeMine(state, mine, catalog, events);
  return true;
}
