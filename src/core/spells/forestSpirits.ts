import { getFootprintHexes, hexKey, minHexSetDistance } from '../hex';
import { hasIgnoreTerrainPenaltyTrait } from '../traits';
import { getUnitMovementDomain, resolveUnitSummonKind, type BattleState, type BattleUnit } from '../types';

const elementalIds = {
  air: 'summon_air_elemental', fire: 'summon_fire_elemental',
  water: 'summon_water_elemental', earth: 'summon_earth_elemental',
} as const;
export type SpiritElement = keyof typeof elementalIds;

export function getSpiritElement(unit: Pick<BattleUnit, 'abilities' | 'defId' | 'summonKind' | 'isIllusion'>): SpiritElement | undefined {
  if (unit.isIllusion || unit.summonKind === 'illusion' || !unit.abilities.elemental) return;
  return (Object.keys(elementalIds) as SpiritElement[]).find(key => elementalIds[key] === unit.defId);
}

export function isNatureSpirit(unit: BattleUnit) {
  if (unit.kind !== 'creature' || unit.isIllusion || unit.summonKind === 'illusion' || unit.abilities.elementalResonance) return false;
  return Boolean(unit.abilities.elemental || (resolveUnitSummonKind(unit) === 'summoned' &&
    (unit.summonedByNature ?? unit.alignment === 'nature')));
}

export function hasResonance(state: BattleState, unit: BattleUnit, element: SpiritElement, allies?: BattleUnit[]) {
  if (unit.isIllusion || (!unit.abilities.elementalResonance && !isNatureSpirit(unit))) return false;
  const until = state.battleSpellFlags.resonanceLockoutUntilRound?.[unit.side]?.[element];
  if (until !== undefined && state.round <= until) return false;
  const army = allies ?? Object.values(state.units).filter(u => u.side === unit.side && u.status === 'alive');
  return army.some(u => u.abilities.elementalResonance && !u.isIllusion) &&
    army.some(u => u.defId === elementalIds[element] && !u.isIllusion && u.summonKind !== 'illusion' && u.abilities.elemental);
}

export function recordSpiritLoss(state: BattleState, lost: BattleUnit) {
  const element = getSpiritElement(lost);
  if (!element) return;
  const locks = state.battleSpellFlags.resonanceLockoutUntilRound ??= {};
  const side = locks[lost.side] ??= {};
  if (side[element] === state.round + 2) return;
  side[element] = state.round + 2;
  if (Object.values(state.units).some(u => u.side === lost.side && u.status === 'alive' && u.abilities.elementalResonance && !u.isIllusion)) {
    const name = { air: '风', fire: '火', water: '水', earth: '岩' }[element];
    state.actionLog.push(lost.name + '退场，' + name + '之灵脉寂灭至第 ' + (state.round + 2) + ' 轮结束。');
  }
}

export function nearestSpiritGuard(state: BattleState, unit: BattleUnit) {
  if (!unit.abilities.spiritLinkGuard || unit.isIllusion) return;
  const footprint = getFootprintHexes(unit.pos, unit.footprint);
  let best: BattleUnit | undefined;
  let distance = 7;
  for (const ally of Object.values(state.units)) {
    if (ally.side !== unit.side || ally.status !== 'alive' || ally.statusEffects.sanctuary || !isNatureSpirit(ally)) continue;
    const d = minHexSetDistance(footprint, getFootprintHexes(ally.pos, ally.footprint));
    if (d <= 6 && (d < distance || (d === distance && best && ally.id < best.id))) {
      distance = d;
      best = ally;
    }
  }
  return best;
}

export function isAnchored(unit: BattleUnit) {
  return Boolean(unit.abilities.immovable || unit.statusEffects.rootedGuard);
}

export function windStrikeExposed(state: BattleState, target: BattleUnit) {
  const s = target.statusEffects;
  const mire = state.battleSpellFlags.quicksandHexKeys;
  const inQuicksand = mire.length > 0 && getUnitMovementDomain(target) === 'ground' && !s.terrainWalk &&
    !hasIgnoreTerrainPenaltyTrait(target) && getFootprintHexes(target.pos, target.footprint).some(h => mire.includes(hexKey(h))) &&
    !Object.values(state.units).some(u => u.status === 'alive' && u.side === target.side && u.kind === 'hero' && (u.subSkills.pathfinding ?? 0) >= 4);
  return Boolean(s.stunnedRounds || s.boundRounds || s.spiderWeb || s.frozenRounds || s.rockBind ||
    s.hookSlow || s.galeBleed || inQuicksand || target.modifiers.some(m => m.stat === 'speed' && m.value < 0));
}

export function spiritBlastPower(caller: BattleUnit, target: BattleUnit, maxHp: number) {
  const remainingHp = (target.count - 1) * maxHp + target.currentHp;
  return Math.min(Math.round(remainingHp * 0.45), caller.count * 125);
}
