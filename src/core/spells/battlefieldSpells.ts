import { getMountCapacity } from '../combat/shields';
import { getUnitMinDistance, getUnitOccupiedHexes } from '../combat/spatial';
import { HEX_DIRECTIONS, hexKey, hexLine, getHexRange, minHexSetDistance, type HexCoord } from '../hex';
import { resolveActiveHeroClass } from '../h4Skills';
import type { SpellBranchOutcome, SpellCastContext } from './context';
import { createSpellCastPowerContext } from './summonForecast';
import { formatSpellCardTitle } from './titles';
import { MANA_OVERLOAD_MULTIPLIER, usesManaOverload, canPlaceFootprintAt, computeAndApplySpellDamage, getAvailableCorpseHp, isTargetResistingHostileSpell, validateCorpseSpellTarget } from './helpers';

import type { BattleState, BattleUnit, SpellDef } from '../types';
import type { CombatContentCatalog } from '../combat/types';

export function previewCorpseLantern(state: BattleState, caster: BattleUnit, corpse: BattleUnit, catalog: CombatContentCatalog) {
  const lantern = catalog.spells.death_corpse_lantern;
  const disintegrate = catalog.spells.chaos_disintegrate;
  const { calcPower } = createSpellCastPowerContext(state, caster, disintegrate, catalog);
  const damageCap = calcPower(disintegrate.damageBase!, disintegrate.damageSpellPowerFactor ?? 1);
  const available = getAvailableCorpseHp(state, corpse, catalog);
  const targets = Object.values(state.units).filter((enemy) => enemy.id !== corpse.id && enemy.status === 'alive' &&
    enemy.side !== caster.side && getUnitMinDistance(corpse, enemy) <= lantern.aoeRadius!);
  // 威力上限已含过载；残骸较小时，同样放大其实际能释放的伤害。
  const multiplier = usesManaOverload(caster, lantern) ? MANA_OVERLOAD_MULTIPLIER : 1;
  return { available, targets, damageCap, damage: Math.min(available * multiplier, damageCap) };
}

/** 从主目标占地或爆区边缘沿来弹方向，在后方两排两列中选择一支额外敌军。 */
export function findRearSplash(
  state: BattleState, origin: BattleUnit, spell: SpellDef, impact: BattleUnit | HexCoord, catalog: CombatContentCatalog,
) {
  const factor = spell.rearSplashFactor;
  if (!factor) return;
  const center = 'pos' in impact ? impact.pos : impact;
  const primaryHexes = 'pos' in impact ? getUnitOccupiedHexes(impact) : getHexRange(center, spell.aoeRadius ?? 0);
  const blast = new Set(primaryHexes.map(hexKey));
  const next = hexLine(origin.pos, center)[1];
  const facing = next ? HEX_DIRECTIONS.findIndex((d) => origin.pos.q + d.q === next.q && origin.pos.r + d.r === next.r)
    : origin.facing === 'right' ? 0 : 3;
  const forward = HEX_DIRECTIONS[facing];
  const diagonal = HEX_DIRECTIONS[(facing + 1) % 6];
  let edge = center;
  for (;;) {
    const step = { q: edge.q + forward.q, r: edge.r + forward.r };
    if (!blast.has(hexKey(step))) break;
    edge = step;
  }
  const cells = [0, 1].flatMap((depth) => [forward, diagonal].map((offset) =>
    hexKey({ q: edge.q + depth * forward.q + offset.q, r: edge.r + depth * forward.r + offset.r })));
  const rear = new Map<string, BattleUnit>();
  let primaryHit = false;
  for (const enemy of Object.values(state.units)) {
    if (enemy.status !== 'alive' || enemy.side === origin.side || enemy.abilities.magicImmune || enemy.statusEffects.sanctuary) continue;
    const footprint = getUnitOccupiedHexes(enemy).map(hexKey);
    const inPrimaryArea = footprint.some((key) => blast.has(key));
    if (!inPrimaryArea && !footprint.some((key) => cells.includes(key))) continue;
    if (isTargetResistingHostileSpell(state, origin, enemy, catalog)) continue;
    if (spell.isFireSpell && enemy.kind === 'hero' && resolveActiveHeroClass(enemy.skills, enemy.subSkills, catalog.advancedClasses, enemy.selectedAdvancedClassId)?.passive?.grantFireSpellImmune) continue;
    if (inPrimaryArea) primaryHit = true;
    else for (const key of footprint) rear.set(key, enemy);
  }
  if (primaryHit) {
    for (const key of cells) {
      const enemy = rear.get(key);
      if (enemy) return { target: enemy, factor };
    }
  }
}

export function applyRearSplash(ctx: SpellCastContext, splash: ReturnType<typeof findRearSplash>, rawPower: number, grazeFactor: number): void {
  if (!splash || splash.target.status !== 'alive') return;
  const { target, factor } = splash;
  const hit = computeAndApplySpellDamage(ctx.state, ctx.unit, target, ctx.spell, rawPower * factor, ctx.catalog, ctx.events, ctx.deps, grazeFactor);
  ctx.bounceTargetId = target.id;
  ctx.affectedUnitIds.push(target.id);
  ctx.damageMap[target.id] = hit;
  ctx.state.actionLog.push(`「${ctx.spell.name}」溅射至后方的${target.name}，造成 ${hit.damage} 点伤害。`);
}

export function getRemountBudget(state: BattleState, caster: BattleUnit, corpse: BattleUnit, catalog: CombatContentCatalog): number {
  return Math.min(getMountCapacity(caster), getAvailableCorpseHp(state, corpse, catalog));
}

export function executeRaiseSteeds(ctx: SpellCastContext): SpellBranchOutcome {
  const { state, unit, spell, command, catalog, effectiveRange } = ctx;
  const corpse = command.targetUnitId && state.units[command.targetUnitId];
  if (!corpse) return { ok: false, error: '请选择附近的残骸', events: [] };
  const check = validateCorpseSpellTarget(spell, unit, corpse, state, catalog);
  if (!check.ok) return { ok: false, error: check.reason, events: [] };
  if (getUnitMinDistance(unit, corpse) > effectiveRange) return { ok: false, error: '残骸超出召马距离', events: [] };
  const hp = getRemountBudget(state, unit, corpse, catalog);
  corpse.statusEffects.consumedCorpseHp = (corpse.statusEffects.consumedCorpseHp ?? 0) + hp;
  unit.mountHp = hp;
  ctx.targetHex = corpse.pos;
  ctx.affectedUnitIds.push(unit.id);
  ctx.noteText = '重新上马';
  state.actionLog.push(`${unit.name}施放${formatSpellCardTitle(spell)}，从${corpse.name}的残骸中唤回冥驹，获得 ${hp} 点马血。`);
  return null;
}

export function executeCorpseLantern(ctx: SpellCastContext): SpellBranchOutcome {
  const { state, unit, spell, command, catalog, effectiveRange } = ctx;
  const corpse = command.targetUnitId && state.units[command.targetUnitId];
  if (!corpse) return { ok: false, error: '请选择可招魂的残骸', events: [] };
  const check = validateCorpseSpellTarget(spell, unit, corpse, state, catalog);
  if (!check.ok) return { ok: false, error: check.reason, events: [] };
  if (getUnitMinDistance(unit, corpse) > effectiveRange) return { ok: false, error: '残骸超出施法距离', events: [] };
  const { available, damage, targets } = previewCorpseLantern(state, unit, corpse, catalog);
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
