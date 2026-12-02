import { getFootprintHexes, hexDistance, hexKey, hexLine, minHexSetDistance, type HexCoord } from '../hex';
import { enforceUnitStatusSlotCap, markStatusEffectOrder } from '../statusCap';
import type { BattleState, BattleUnit } from '../types';

export const FERRY_LINE_LIMIT = 6;
export const FERRY_LINE_MIN = 2;
export const FERRY_BOUNDARY_ROUNDS = 2;

export function canDrawBoundary(state: BattleState, caster: BattleUnit, pos: HexCoord, range: number) {
  return Number.isInteger(pos.q) && Number.isInteger(pos.r) && Boolean(state.tiles[hexKey(pos)]) && minHexSetDistance(getFootprintHexes(caster.pos, caster.footprint), [pos]) <= range;
}

export function validateBoundary(state: BattleState, caster: BattleUnit, path: HexCoord[], range: number) {
  if (path.length < FERRY_LINE_MIN || path.length > FERRY_LINE_LIMIT) return `请按住拖动，连续绘制 ${FERRY_LINE_MIN} 至 ${FERRY_LINE_LIMIT} 格界限`;
  if (new Set(path.map(hexKey)).size !== path.length) return '界限不能经过重复格';
  if (path.some((pos, i) => !canDrawBoundary(state, caster, pos, range) || (i > 0 && hexDistance(path[i-1], pos) !== 1))) {
    return '界限须在射程内逐格相连';
  }
}

function getBoundaryContacts(state: BattleState, unit: BattleUnit, path: HexCoord[]) {
  const lines = state.battleSpellFlags.ferryBoundaries;
  if (unit.alignment === 'death' || unit.abilities.debuffWard || !lines?.length || path.length < 2) return [];
  const contacts: { casterId: string; hex: HexCoord }[] = [];
  for (const line of lines) {
    if (line.expiresRound <= state.round) continue;
    const contactHex = (pos: HexCoord) => getFootprintHexes(pos, unit.footprint).find(h => line.keys.includes(hexKey(h)));
    let inside = Boolean(contactHex(path[0]));
    for (let i = 1; i < path.length; i++) {
      for (const pos of hexLine(path[i-1], path[i]).slice(1)) {
        const contact = contactHex(pos);
        if (!inside && contact) contacts.push({ casterId: line.casterId, hex: contact });
        inside = Boolean(contact);
      }
    }
  }
  return contacts;
}

/** 普通移动的实际越界路径，供攻击预估和 AI 选点复用。 */
export function projectedBoundaryMark(state: BattleState, unit: BattleUnit, path: HexCoord[]) {
  if (path.length < 2 || unit.abilities.teleport || unit.abilities.globalTeleport) return;
  const route = unit.abilities.flying ? [path[0], path[path.length - 1]] : path;
  const contacts = getBoundaryContacts(state, unit, route);
  if (contacts.length) return mergeBoundaryMark(unit, contacts.map(contact => contact.casterId));
}

function mergeBoundaryMark(unit: BattleUnit, crossed: string[]) {
  const previous = unit.statusEffects.boundaryMark?.casterIds ?? [];
  return { casterIds: [...new Set([...previous, ...crossed])], expiresOnTurnEnd: false };
}

export function markBoundaryCrossing(state: BattleState, unit: BattleUnit, from: HexCoord, to: HexCoord) {
  const contacts = getBoundaryContacts(state, unit, [from, to]);
  if (!contacts.length) return [];
  unit.statusEffects.boundaryMark = mergeBoundaryMark(unit, contacts.map(contact => contact.casterId));
  markStatusEffectOrder(unit, state, 'boundaryMark');
  enforceUnitStatusSlotCap(unit, undefined, state);
  state.actionLog.push(unit.name + '越过阴阳界限，防御与魔抗减半。');
  return [...new Map(contacts.map(({ hex }) => [hexKey(hex), hex])).values()];
}
