import { getUnitMinDistance, getUnitOccupiedHexes } from '../combat/spatial';
import { minHexSetDistance } from '../hex';
import type { SpellBranchOutcome, SpellCastContext } from './context';
import { canPlaceFootprintAt, computeAndApplySpellDamage, getAvailableCorpseHp, validateCorpseSpellTarget } from './helpers';

import type { BattleState, BattleUnit } from '../types';
import type { CombatContentCatalog } from '../combat/types';

export function previewCorpseLantern(state: BattleState, caster: BattleUnit, corpse: BattleUnit, damageCap: number, catalog: CombatContentCatalog) {
  const available = getAvailableCorpseHp(state, corpse, catalog);
  const targets = Object.values(state.units).filter((enemy) => enemy.id !== corpse.id && enemy.status === 'alive' &&
    enemy.side !== caster.side && getUnitMinDistance(corpse, enemy) <= 1);
  return { available, targets, damage: Math.min(available, damageCap) };
}

export function executeCorpseLantern(ctx: SpellCastContext): SpellBranchOutcome {
  const { state, unit, spell, command, catalog, effectiveRange, calcPower } = ctx;
  const corpse = command.targetUnitId && state.units[command.targetUnitId];
  if (!corpse) return { ok: false, error: '请选择可招魂的残骸', events: [] };
  const check = validateCorpseSpellTarget(spell, unit, corpse, state, catalog);
  if (!check.ok) return { ok: false, error: check.reason, events: [] };
  if (getUnitMinDistance(unit, corpse) > effectiveRange) return { ok: false, error: '残骸超出施法距离', events: [] };
  const { available, damage, targets } = previewCorpseLantern(state, unit, corpse, calcPower(spell.damageBase!, 1), catalog);
  corpse.statusEffects.consumedCorpseHp = (corpse.statusEffects.consumedCorpseHp ?? 0) + available;
  ctx.targetHex = corpse.pos;
  for (const enemy of targets) {
    if (enemy.status !== 'alive') continue;
    ctx.affectedUnitIds.push(enemy.id);
    ctx.damageMap[enemy.id] = computeAndApplySpellDamage(state, unit, enemy, spell, damage, catalog, ctx.events, ctx.deps);
  }
  ctx.noteText = '冥蝶散华';
  state.actionLog.push(`「尸灯·蝶葬」引燃${corpse.name}的残骸，消耗 ${available} 点残骸生命。`);
  return null;
}

export function placeRiftMirror(ctx: SpellCastContext): SpellBranchOutcome {
  const { state, unit, spell, command, effectiveRange } = ctx;
  const pos = command.targetHex;
  if (!pos || !canPlaceFootprintAt(state, pos, '1x1')) return { ok: false, error: '折镜需要一格可通行的空地', events: [] };
  if (minHexSetDistance(getUnitOccupiedHexes(unit), [pos]) > effectiveRange) return { ok: false, error: '折镜落点超出施法距离', events: [] };
  const mirrors = state.battleSpellFlags.riftMirrors ??= {};
  mirrors[unit.side] = { pos: { ...pos }, expiresRound: state.round + spell.buffDuration! };
  ctx.targetHex = pos;
  ctx.noteText = '折镜已立';
  state.actionLog.push(`${unit.name}立起「隙间折镜」，持续 ${spell.buffDuration} 轮。`);
  return null;
}
