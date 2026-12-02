import { getFootprintHexes, hexKey } from '../hex';
import { getUnitMinDistance } from '../combat/spatial';
import { applyPhysicalStrike, grantGrazeReward, handlePostKillRewards, rollStrikeDamage } from '../combat/strikeEffects';
import { cleanseOneDebuff } from '../statusCap';
import type { SpellBranchOutcome, SpellCastContext } from './context';
import { hundredRendHexes } from './sanctuary';

export function executeSanctuarySpell(ctx: SpellCastContext): SpellBranchOutcome {
  const { state, unit, command, spell, catalog, events } = ctx;
  if (spell.id === 'hundred_rend_slash') {
    const aim = command.targetHex;
    const cells = aim && hundredRendHexes(state, unit.pos, aim);
    if (!aim || !cells?.length) return { ok: false, error: '请选择相邻一格确定出刀方向', events: [] };
    ctx.targetHex = aim;
    const keys = new Set(cells.map(hexKey));
    const victims = Object.values(state.units).filter(t => t.side !== unit.side && t.status === 'alive' && !t.statusEffects.sanctuary &&
      getFootprintHexes(t.pos, t.footprint).some(h => keys.has(hexKey(h))));
    ctx.affectedUnitIds.push(...victims.map(t => t.id));
    for (let wave = 0; wave < 7 && unit.status === 'alive'; wave++) {
      for (const victim of victims) {
        if (victim.status !== 'alive' || unit.status !== 'alive') continue;
        const strike = rollStrikeDamage(state, unit, victim, false, false, 1, 'clear', 1, catalog, 0, 0.15, undefined, true);
        const hit = ctx.damageMap[victim.id] ??= { damage: 0, kills: 0, grazed: false };
        if (strike.blocked) continue;
        const kills = applyPhysicalStrike(state, unit, victim, strike, catalog, events);
        hit.damage += strike.damage;
        hit.kills += kills;
        hit.grazed ||= strike.grazed;
        if (strike.grazed) grantGrazeReward(state, victim, strike.grazeManaGain, catalog, unit, events);
        handlePostKillRewards(state, unit, victim, kills);
      }
    }
  } else if (spell.id === 'kagura_wind_dance') {
    for (const ally of Object.values(state.units)) {
      if (ally.side !== unit.side || ally.status !== 'alive' || ally.statusEffects.buffSeal || getUnitMinDistance(unit, ally) > 2) continue;
      for (const [stat, value] of [['speed', 2], ['initiative', 3], ['morale', 3]] as const) {
        ctx.pushSpellModifier(ally, { id: spell.id + ':' + stat, stat, value, mode: 'flat', sourceName: '神乐鼓舞',
          remainingRounds: 2, spellPolarity: 'positive' });
      }
      ctx.affectedUnitIds.push(ally.id);
    }
  } else {
    const target = ctx.requireSingleUnit();
    if (typeof target === 'string') return { ok: false, error: target, events: [] };
    ctx.targetHex = target.pos;
    ctx.affectedUnitIds.push(target.id);
    if (spell.id === 'shide_ward') {
      cleanseOneDebuff(state, target);
      target.statusEffects.shideWardRounds = 2;
      ctx.touchStatusFlag(target, 'shideWardRounds');
    }
  }
  const names = ctx.affectedUnitIds.map(id => state.units[id].name);
  const detail = names.length ? '，作用于' + names.join('、') : '';
  state.actionLog.push(unit.name + '施放「' + spell.name + '」' + detail + '。');
  return null;
}
