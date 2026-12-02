import { moveThroughEmbers } from '../combat/creatureTactics';
import { traceKnockback } from '../combat/spatial';
import { hexEquals } from '../hex';
import type { BattleState, BattleUnit } from '../types';
import type { SpellCastContext } from './context';
import { computeAndApplySpellDamage } from './helpers';

export const RED_STAR_POWER = { impact: 0.8, collision: 0.5, bystander: 1.2 } as const;

export function traceRedStarPush(state: BattleState, origin: BattleUnit, target: BattleUnit) {
  return traceKnockback(state, target, origin.pos);
}

export function applyRedStarRam(ctx: SpellCastContext, target: BattleUnit, boltPower: number): number {
  const { state, unit, spell, catalog, events, deps } = ctx;
  const hit = (victim: BattleUnit, factor: number) =>
    computeAndApplySpellDamage(state, unit, victim, spell, boltPower * factor, catalog, events, deps);
  const primary = hit(target, RED_STAR_POWER.impact);
  ctx.damageMap[target.id] = primary;
  let reflectedBase = boltPower * RED_STAR_POWER.impact;
  if (target.status === 'alive') {
    const { path, destination, collision, bystander } = traceRedStarPush(state, ctx.castOrigin, target);
    if (!hexEquals(target.pos, destination)) {
      moveThroughEmbers(state, target, path, catalog, events, { forced: true, spellMovement: true });
      ctx.displacedUnits.push({ unitId: target.id, to: target.pos });
    }
    if (collision && hexEquals(target.pos, destination) && target.status === 'alive') {
      const extra = hit(target, RED_STAR_POWER.collision);
      primary.damage += extra.damage;
      primary.kills += extra.kills;
      primary.grazed ||= extra.grazed;
      reflectedBase += boltPower * RED_STAR_POWER.collision;
      ctx.noteText = bystander ? `撞上${bystander.name}` : collision === 'edge' ? '撞到场边' : '撞墙';
      if (bystander?.status === 'alive') {
        const splash = hit(bystander, RED_STAR_POWER.bystander);
        ctx.affectedUnitIds.push(bystander.id);
        ctx.damageMap[bystander.id] = splash;
        state.actionLog.push(`${bystander.name}被撞，承受 ${splash.damage} 点火伤。`);
      }
    }
  }
  state.actionLog.push(`${unit.name}施放「赤星叩关」，${target.name}${ctx.noteText ?? '受到炮击'}，共承受 ${primary.damage} 点火伤。`);
  return reflectedBase;
}
