import { consumeBattleStack } from '../combat/damage';
import { moveThroughEmbers } from '../combat/creatureTactics';
import { EMBER_LIFETIME_ROUNDS } from '../combat/emberTrail';
import { traceKnockback } from '../combat/spatial';
import { isLivingUnit } from '../creatureTypes';
import { getHexRange, hexKey, minHexSetDistance } from '../hex';
import { computeUnitStats } from '../modifiers';
import type { SpellBranchOutcome, SpellCastContext } from './context';
import { getSpiritElement, spiritBlastPower } from './forestSpirits';
import { computeAndApplySpellDamage } from './helpers';

export function executeSpiritDetonation(ctx: SpellCastContext): SpellBranchOutcome {
  const { state, unit, spell, catalog, events, deps } = ctx;
  const spirit = ctx.requireSingleUnit();
  if (typeof spirit === 'string') return { ok: false, error: spirit, events: [] };
  const center = { ...spirit.pos };
  const element = getSpiritElement(spirit);
  const base = spiritBlastPower(unit, spirit, computeUnitStats(spirit, state, catalog).maxHp);
  const nearby = Object.values(state.units).filter(u => u.id !== spirit.id && u.status === 'alive' &&
    minHexSetDistance([center], deps.getUnitOccupiedHexes(u)) <= (spell.aoeRadius ?? 2));

  consumeBattleStack(state, spirit, catalog, events);
  ctx.targetHex = center;
  const fire = element === 'fire';
  const blast = fire ? { ...spell, isFireSpell: true } : spell;
  for (const target of nearby) {
    if (target.status !== 'alive' || target.statusEffects.sanctuary) continue;
    const stats = computeUnitStats(target, state, catalog);
    if (target.side === unit.side) {
      if (element === 'water' && isLivingUnit(target)) {
        const restored = Math.max(0, Math.min(stats.maxHp - target.currentHp, Math.round(base * 0.4)));
        if (restored) {
          target.currentHp += restored;
          ctx.healMap[target.id] = restored;
          ctx.affectedUnitIds.push(target.id);
        }
      }
      continue;
    }
    const immune = target.abilities.magicImmune || stats.magicResistance >= 1;
    if (immune && element !== 'air') continue;
    ctx.affectedUnitIds.push(target.id);
    if (!immune && base > 0) ctx.damageMap[target.id] = computeAndApplySpellDamage(state, unit, target, blast,
      base * (fire ? 1.25 : 1), catalog, events, deps);
    if (target.status !== 'alive') continue;
    if (element === 'air') {
      const { path } = traceKnockback(state, target, center);
      if (path.length > 1) {
        moveThroughEmbers(state, target, path, catalog, events, { forced: true, spellMovement: true });
        ctx.displacedUnits.push({ unitId: target.id, to: target.pos });
      }
    } else if (element === 'earth') {
      target.statusEffects.rockBind = true;
      ctx.touchStatusFlag(target, 'rockBind');
    } else if (element === 'water') {
      ctx.pushSpellModifier(target, { id: 'spirit:water:slow', sourceName: '水灵迟缓', spellPolarity: 'negative',
        stat: 'speed', mode: 'flat', value: -2, remainingRounds: 2 });
    }
  }
  if (fire) {
    const marks = state.battleSpellFlags.embers ??= [];
    for (const h of getHexRange(center, 1)) {
      const key = hexKey(h);
      if (state.tiles[key]) marks.push({ key, sourceId: spirit.id, side: unit.side, power: 5 * unit.count,
        expiresRound: state.round + EMBER_LIFETIME_ROUNDS });
    }
  }
  ctx.noteText = spirit.name + '归灵';
  state.actionLog.push(unit.name + '令' + spirit.name + '归灵，在原地引发爆裂。');
  return null;
}
