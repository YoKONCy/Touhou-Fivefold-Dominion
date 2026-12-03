/**
 * 战场悬停选位、施法瞄准诊断与 6 态战术指针纯函数计算子系统
 */

import { blocksLinkedBuff, BUFF_SEAL_REASON } from '@core/spells/buffSeal';
import {
  buildSpellTrajectoryPreview,
  canPlaceFootprintAt,
  checkSpellLineOfSight,
  findCorpseTargetAtHex,
  findStackableSummonUnit,
  findVisibleUnitAtHex,
  getMeleeReachAgainst,
  getEffectiveSpellManaCost,
  getEffectiveSpellRange,
  getUnitMinDistance,
  getUnitOccupiedHexes,
  getValidMeleeApproachAnchors,
  previewSpellSummonForecast,
  validateCorpseSpellTarget,
} from '@core/combatEngine';
import { previewWindmill } from '@core/spells/windmill';
import { getPlatformLiftTiles } from '@core/spells/raisePlatform';
import { groundStrokeRules, isGroundStroke } from '@core/spells/quicksand';
import { findRearSplash, getRemountBudget, previewCorpseLantern } from '@core/spells/battlefieldSpells';
import { computeUnitStats } from '@core/modifiers';
import { getSpiritElement, spiritBlastPower } from '@core/spells/forestSpirits';
import { traceRedStarPush } from '@core/spells/redStarRam';
import { inBeaconRange, minePlacementError } from '@core/spells/orderTech';
import { getDirectSpellOrigin } from '@core/combat/terrainAndTrajectory';
import { isImmuneToLivingHeal } from '@core/creatureTypes';
import { getCastingRestriction } from '@core/combat/actionRestrictions';
import { validateSpellUnitTarget } from '@core/h4SpellExecutor';
import {
  getFootprintHexes,
  hexDistance,
  hexEquals,
  hexKey,
  hexToPixel,
  minHexSetDistance,
  type FootprintSize,
  type HexCoord,
} from '@core/hex';
import type { AttackPreview, BattleState, BattleUnit, SpellDef } from '@core/types';
import { TOUHOU_CATALOG } from '@data/battlePresets';
import { STAGE_PROJECTION } from '@renderer/battleStage';
import type { HoverAttackContext, HoverSpellContext, TacticalCursorState } from './types';

function angleDiffAbs(a: number, b: number): number {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return Math.abs(d);
}

/** 计算多格锚点在虚拟舞台中的中心像素 */
export function footprintCenterVirtual(
  state: BattleState,
  anchor: HexCoord,
  footprint: FootprintSize,
): { x: number; y: number } {
  const hexes = getFootprintHexes(anchor, footprint);
  let sx = 0;
  let sy = 0;
  for (const h of hexes) {
    const pt = hexToPixel(h, STAGE_PROJECTION, state.tiles[hexKey(h)]?.elevation ?? 1);
    sx += pt.x;
    sy += pt.y;
  }
  const n = Math.max(1, hexes.length);
  return { x: sx / n, y: sy / n };
}

/**
 * 原版 HoMM4 多格近战方位落脚选位算法
 */
export function pickDirectionalMeleeApproach(
  state: BattleState,
  attacker: BattleUnit,
  defender: BattleUnit,
  virtualPos: { x: number; y: number } | null,
): { chosen: HexCoord | null; candidates: HexCoord[] } {
  const rawCandidates = getValidMeleeApproachAnchors(state, attacker, defender, TOUHOU_CATALOG);
  if (rawCandidates.length === 0) return { chosen: null, candidates: [] };

  // 能隔格压制对手时，优先选择长手突刺位。
  let candidates = rawCandidates;
  if (getMeleeReachAgainst(attacker, defender) > getMeleeReachAgainst(defender, attacker)) {
    const defHexes = getUnitOccupiedHexes(defender);
    const safeDist2 = rawCandidates.filter(
      (c) => minHexSetDistance(getFootprintHexes(c, attacker.footprint), defHexes) === 2,
    );
    if (safeDist2.length > 0) {
      candidates = safeDist2;
    }
  }

  if (candidates.length === 1 || !virtualPos) {
    return { chosen: candidates[0], candidates };
  }

  const defCenter = footprintCenterVirtual(state, defender.pos, defender.footprint);
  const dx = virtualPos.x - defCenter.x;
  const dy = virtualPos.y - defCenter.y;
  const refPt =
    Math.hypot(dx, dy) >= 3
      ? virtualPos
      : footprintCenterVirtual(state, attacker.pos, attacker.footprint);
  const mouseAngle = Math.atan2(refPt.y - defCenter.y, refPt.x - defCenter.x);

  let best = candidates[0];
  let bestDiff = Infinity;
  for (const cand of candidates) {
    const cPt = footprintCenterVirtual(state, cand, attacker.footprint);
    const candAngle = Math.atan2(cPt.y - defCenter.y, cPt.x - defCenter.x);
    const diff = angleDiffAbs(mouseAngle, candAngle);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = cand;
    }
  }
  return { chosen: best, candidates };
}

/** 施法瞄准状态下的实时悬停诊断（射程、视线、具体阻挡体与飞行路径） */
export function computeHoverSpellContext(params: {
  state: BattleState;
  activeUnit: BattleUnit;
  spell: SpellDef;
  hoveredHex: HexCoord;
  pendingSpellFirstUnitId: string | null;
}): HoverSpellContext {
  const { state: st, activeUnit: act, spell, hoveredHex: hex, pendingSpellFirstUnitId } = params;
  let effRange = getEffectiveSpellRange(st, act, spell);
  const manaCost = getEffectiveSpellManaCost(st, act, spell);
  const casterHexes = getUnitOccupiedHexes(act);
  const restriction = getCastingRestriction(st, act);
  if (restriction) {
    return {
      spell, caster: act, manaCost, effRange, targetHex: hex,
      distance: minHexSetDistance(casterHexes, [hex]), targetUnit: findVisibleUnitAtHex(st, hex, false),
      canCast: false, shortLabel: `${restriction.label} · 无法施法`, reason: restriction.reason, trajectory: null,
    };
  }

  if (isGroundStroke(spell)) {
    const rules = groundStrokeRules(spell, st, act, TOUHOU_CATALOG);
    const distance = minHexSetDistance(casterHexes, [hex]);
    const canCast = rules.canDraw(st, act, hex, effRange);
    return {
      spell, caster: act, manaCost, effRange, distance, targetHex: hex, targetUnit: null, canCast,
      shortLabel: canCast ? rules.label : distance > effRange ? '超出射程' : rules.startHint,
      reason: canCast ? undefined : rules.startHint,
      forecastDetail: `按住拖过 ${rules.minLength} 至 ${rules.limit} 格，松开施放`, trajectory: null,
    };
  }

  if (spell.targetType === 'hex_aoe') {
    const distance = minHexSetDistance(casterHexes, [hex]);
    const outOfRange = effRange > 0 && distance > effRange;
    if (spell.specialEffect === 'raise_platform') {
      const count = getPlatformLiftTiles(st, hex, spell.aoeRadius ?? 1).length;
      const reason = outOfRange ? '超出施法距离' : count === 0 ? '此处没有可升起的地格' : undefined;
      return { spell, caster: act, manaCost, effRange, distance, targetHex: hex, targetUnit: null, canCast: !reason,
        shortLabel: reason ?? '升起高台', reason, forecastDetail: reason ? undefined : `将抬升 ${count} 格`, trajectory: null };
    }
    const targetUnit = findVisibleUnitAtHex(st, hex, false);
    const traj = buildSpellTrajectoryPreview(st, act, spell, hex, null, effRange);
    const losBlocked = !spell.ignoreLos && !checkSpellLineOfSight(st, act, [hex]).canCast;
    if (spell.specialEffect === 'hundred_rend_slash') {
      return { spell, caster: act, manaCost, effRange, distance, targetHex: hex, targetUnit, canCast: distance === 1,
        shortLabel: distance === 1 ? '百裂斩' : '请选择相邻方向', trajectory: null };
    }
    if (spell.specialEffect === 'orbital_laser' && !inBeaconRange(st, act.side, hex)) {
      return { spell, caster: act, manaCost, effRange, distance, targetHex: hex, targetUnit, canCast: false,
        shortLabel: '信标范围外', reason: '落点需要友军机械在两格内提供信标', trajectory: traj };
    }
    if (spell.specialEffect === 'hell_windmill') {
      const clockwise = previewWindmill(st, hex, 'clockwise', spell.aoeRadius ?? 1).length;
      const counterclockwise = previewWindmill(st, hex, 'counterclockwise', spell.aoeRadius ?? 1).length;
      const canCast = !outOfRange && (clockwise > 0 || counterclockwise > 0);
      const reason = outOfRange ? '超出射程' : '周围没有可转动的单位';
      return { spell, caster: act, manaCost, effRange, distance, targetHex: hex, targetUnit, canCast,
        shortLabel: canCast ? '选择风车轴心' : reason, reason: canCast ? undefined : reason,
        forecastDetail: `顺时针可移动 ${clockwise} 支部队，逆时针可移动 ${counterclockwise} 支。`, trajectory: traj };
    }
    const canCast = !outOfRange && !losBlocked;
    const reason = !canCast ? traj?.reason : undefined;
    const splash = canCast && findRearSplash(st, act, spell, hex, TOUHOU_CATALOG);
    const shortLabel = canCast ? spell.name : outOfRange ? '超出射程' : '视线受阻';
    return {
      spell,
      caster: act,
      manaCost,
      effRange,
      distance,
      targetHex: hex,
      targetUnit,
      canCast,
      reason,
      shortLabel,
      forecastDetail: spell.specialEffect === 'starfall' ? spell.description : splash ? `溅射至${splash.target.name} · ${Math.round(splash.factor * 100)}% 威力` : undefined,
      trajectory: traj,
    };
  }

  if (spell.targetType === 'hex_trap') {
    const distance = minHexSetDistance(casterHexes, [hex]);
    const reason = effRange > 0 && distance > effRange ? '超出施法距离' : minePlacementError(st, act.side, hex);
    return { spell, caster: act, manaCost, effRange, distance, targetHex: hex, targetUnit: null, canCast: !reason,
      shortLabel: reason ?? '布设绊雷', reason, trajectory: buildSpellTrajectoryPreview(st, act, spell, hex, null, effRange, reason) };
  }

  if (spell.targetType === 'hex_empty') {
    const tmpl = spell.summonTemplateId ? TOUHOU_CATALOG.creatures[spell.summonTemplateId] : undefined;
    const existingSummon = tmpl ? findStackableSummonUnit(st, act.side, tmpl.id, 'summoned', hex) : null;
    const hoveredExisting = Boolean(
      existingSummon && getUnitOccupiedHexes(existingSummon).some((h) => hexEquals(h, hex)),
    );
    const distance = hoveredExisting && existingSummon
      ? getUnitMinDistance(act, existingSummon)
      : minHexSetDistance(casterHexes, [hex]);
    const outOfRange = effRange > 0 && distance > effRange;
    const canDrop = existingSummon
      ? true
      : canPlaceFootprintAt(st, hex, tmpl?.footprint ?? '1x1', undefined, Boolean(tmpl?.abilities.flying));
    const canCast = !outOfRange && canDrop;
    const forecast = canCast
      ? previewSpellSummonForecast(st, act, spell, TOUHOU_CATALOG, existingSummon ?? undefined)
      : null;
    const reason = outOfRange
      ? `超出施法射程（当前距离 ${distance} 格 / 上限 ${effRange} 格）`
      : !canDrop
        ? '该格存在障碍或已被占用'
        : undefined;
    const traj = buildSpellTrajectoryPreview(
      st,
      act,
      { ...spell, ignoreLos: true },
      existingSummon ? existingSummon.pos : hex,
      existingSummon,
      effRange,
      !canDrop && !outOfRange ? reason : undefined,
    );
    return {
      spell,
      caster: act,
      manaCost,
      effRange,
      distance,
      targetHex: existingSummon ? existingSummon.pos : hex,
      targetUnit: existingSummon,
      canCast,
      reason,
      shortLabel: canCast
        ? (forecast?.shortLabel ??
          (spell.specialEffect === 'rift_mirror' ? '放置折镜' : existingSummon ? `叠加召唤·${existingSummon.name}` : `召唤·${tmpl?.name ?? spell.name}`))
        : outOfRange
          ? '超出射程'
          : '落点受阻',
      forecastDetail: forecast?.hoverDetail,
      trajectory: traj,
    };
  }

  if (spell.targetType === 'corpse_unit') {
    const corpse = findCorpseTargetAtHex(st, hex, TOUHOU_CATALOG, {
      spell,
      caster: act,
      includeInvalidFallback: true,
    });
    const distance = corpse ? getUnitMinDistance(act, corpse) : minHexSetDistance(casterHexes, [hex]);
    if (st.battleSpellFlags?.necromancyWardActive) {
      return {
        spell,
        caster: act,
        manaCost,
        effRange,
        distance,
        targetHex: hex,
        targetUnit: corpse,
        canCast: false,
        reason: '战场处于「净土封冥」结界下，无法招魂复生',
        shortLabel: '净土封冥封印',
        trajectory: corpse
          ? buildSpellTrajectoryPreview(st, act, { ...spell, ignoreLos: true }, hex, corpse, effRange, '净土封冥结界封印')
          : null,
      };
    }
    if (!corpse) {
      return {
        spell,
        caster: act,
        manaCost,
        effRange,
        distance,
        targetHex: hex,
        targetUnit: null,
        canCast: false,
        reason: '请选择可招魂的阵亡或减员兵种残骸（机械、亡灵、元素与幻象不可招魂）',
        shortLabel: '请选择有效残骸',
        trajectory: null,
      };
    }
    const corpseCheck = validateCorpseSpellTarget(spell, act, corpse, st, TOUHOU_CATALOG);
    if (!corpseCheck.ok) {
      return {
        spell,
        caster: act,
        manaCost,
        effRange,
        distance,
        targetHex: hex,
        targetUnit: corpse,
        canCast: false,
        reason: corpseCheck.reason,
        shortLabel: corpseCheck.shortLabel,
        trajectory: buildSpellTrajectoryPreview(
          st,
          act,
          { ...spell, ignoreLos: true },
          hex,
          corpse,
          effRange,
          corpseCheck.reason,
        ),
      };
    }
    const outOfRange = effRange > 0 && distance > effRange;
    const reason = outOfRange ? `超出施法射程（当前距离 ${distance} 格 / 上限 ${effRange} 格）` : undefined;
    let lanternDetail: string | undefined;
    if (!outOfRange && spell.specialEffect === 'raise_steeds') {
      lanternDetail = '消耗残骸生命 ' + getRemountBudget(st, act, corpse, TOUHOU_CATALOG) + '，等量恢复马血，重新获得骑乘移速与冲锋。';
    }
    if (!outOfRange && spell.specialEffect === 'corpse_lantern') {
      const plan = previewCorpseLantern(st, act, corpse, TOUHOU_CATALOG);
      lanternDetail = `消耗残骸生命 ${plan.available} · 波及敌军 ${plan.targets.length} 队 · 每队基础伤害 ${Math.round(plan.damage)}（上限 ${Math.round(plan.damageCap)}）`;
    }
    const forecast = !outOfRange
      ? previewSpellSummonForecast(st, act, spell, TOUHOU_CATALOG, corpse)
      : null;
    return {
      spell,
      caster: act,
      manaCost,
      effRange,
      distance,
      targetHex: hex,
      targetUnit: corpse,
      canCast: !outOfRange,
      reason,
      shortLabel: outOfRange ? '超出射程' : (forecast?.shortLabel ?? `${spell.specialEffect === 'corpse_lantern' ? '引燃残骸' : spell.specialEffect === 'raise_steeds' ? spell.name : '招魂'}·${corpse.name}`),
      forecastDetail: lanternDetail ?? forecast?.hoverDetail,
      trajectory: buildSpellTrajectoryPreview(st, act, { ...spell, ignoreLos: true }, hex, corpse, effRange),
    };
  }

  if (spell.targetType === 'unit_to_hex') {
    if (!pendingSpellFirstUnitId) {
      const t = findVisibleUnitAtHex(st, hex, false);
      const distance = t ? getUnitMinDistance(act, t) : minHexSetDistance(casterHexes, [hex]);
      if (!t || t.side !== act.side) {
        return {
          spell,
          caster: act,
          manaCost,
          effRange,
          distance,
          targetHex: hex,
          targetUnit: t,
          canCast: false,
          reason: '【第1步】请选择一名己方友军作为传送对象',
          shortLabel: '请选择己方友军',
          trajectory: null,
        };
      }
      if (t.abilities.magicImmune || t.statusEffects?.sanctuary) {
        const reason = t.abilities.magicImmune ? `【${t.name}】魔法免疫，无法作为传送目标` : `【${t.name}】处于常世净域中`;
        return {
          spell,
          caster: act,
          manaCost,
          effRange,
          distance,
          targetHex: hex,
          targetUnit: t,
          canCast: false,
          reason,
          shortLabel: '目标免疫',
          trajectory: buildSpellTrajectoryPreview(st, act, { ...spell, ignoreLos: true }, hex, t, effRange, reason),
        };
      }
      const outOfRange = effRange > 0 && distance > effRange;
      return {
        spell,
        caster: act,
        manaCost,
        effRange,
        distance,
        targetHex: hex,
        targetUnit: t,
        canCast: !outOfRange,
        reason: outOfRange ? `超出施法射程（当前距离 ${distance} 格 / 上限 ${effRange} 格）` : undefined,
        shortLabel: outOfRange ? '超出射程' : '① 选择传送友军',
        trajectory: buildSpellTrajectoryPreview(st, act, { ...spell, ignoreLos: true }, hex, t, effRange),
      };
    }
    const firstUnit = st.units[pendingSpellFirstUnitId];
    const distance = firstUnit ? minHexSetDistance(getUnitOccupiedHexes(firstUnit), [hex]) : minHexSetDistance(casterHexes, [hex]);
    const canDrop = Boolean(
      firstUnit && canPlaceFootprintAt(st, hex, firstUnit.footprint, firstUnit.id, Boolean(firstUnit.abilities.flying)),
    );
    return {
      spell,
      caster: act,
      manaCost,
      effRange: 0,
      distance,
      targetHex: hex,
      targetUnit: firstUnit ?? null,
      canCast: canDrop,
      reason: canDrop ? undefined : '目标空地不可通行或空间不足以容纳该单位体积',
      shortLabel: canDrop ? '② 传送至此' : '落点不可通行',
      trajectory: firstUnit
        ? buildSpellTrajectoryPreview(
            st,
            firstUnit,
            { ...spell, ignoreLos: true },
            hex,
            null,
            0,
            canDrop ? undefined : '落点不可通行',
          )
        : null,
    };
  }

  if (spell.targetType === 'ally_to_ally') {
    const t = findVisibleUnitAtHex(st, hex, false);
    const distance = t ? getUnitMinDistance(act, t) : minHexSetDistance(casterHexes, [hex]);
    if (t && t.side === act.side && blocksLinkedBuff(spell.specialEffect, t, !pendingSpellFirstUnitId)) {
      return { spell, caster: act, manaCost, effRange, distance, targetHex: hex, targetUnit: t,
        canCast: false, reason: BUFF_SEAL_REASON, shortLabel: '破万法', trajectory: null };
    }
    if (!pendingSpellFirstUnitId) {
      const validFirst = Boolean(
        t &&
          t.side === act.side &&
          !t.abilities.magicImmune &&
          !t.statusEffects?.sanctuary &&
          !(spell.specialEffect === 'bell_bond' && isImmuneToLivingHeal(t)) &&
          !(spell.specialEffect === 'sacrifice' && t.kind === 'hero'),
      );
      if (!validFirst || !t) {
        return {
          spell,
          caster: act,
          manaCost,
          effRange,
          distance,
          targetHex: hex,
          targetUnit: t,
          canCast: false,
          reason:
            t && spell.specialEffect === 'sacrifice' && t.kind === 'hero'
              ? '不可献祭英雄单位，请选择己方兵种'
              : '【第1步】请选择符合条件的己方友军',
          shortLabel: '请选择己方友军',
          trajectory: null,
        };
      }
      const outOfRange = effRange > 0 && distance > effRange;
      return {
        spell,
        caster: act,
        manaCost,
        effRange,
        distance,
        targetHex: hex,
        targetUnit: t,
        canCast: !outOfRange,
        reason: outOfRange ? `超出施法射程（当前距离 ${distance} 格 / 上限 ${effRange} 格）` : undefined,
        shortLabel: outOfRange
          ? '超出射程'
          : spell.specialEffect === 'sacrifice'
            ? '① 选择献祭友兵'
            : spell.specialEffect === 'bell_bond' ? '① 选择第一位系铃友军' : '① 选择替身友军',
        trajectory: buildSpellTrajectoryPreview(st, act, { ...spell, ignoreLos: true }, hex, t, effRange),
      };
    }
    const validSecond = Boolean(
      t &&
        t.side === act.side &&
        t.id !== pendingSpellFirstUnitId &&
        !(spell.specialEffect === 'bell_bond' && isImmuneToLivingHeal(t)) &&
        !t.abilities.magicImmune &&
        !t.statusEffects?.sanctuary,
    );
    if (!validSecond || !t) {
      return {
        spell,
        caster: act,
        manaCost,
        effRange,
        distance,
        targetHex: hex,
        targetUnit: t,
        canCast: false,
        reason: '【第2步】请选择另一名不同的己方友军',
        shortLabel: '请选择另一友军',
        trajectory: null,
      };
    }
    const outOfRange = effRange > 0 && distance > effRange;
    return {
      spell,
      caster: act,
      manaCost,
      effRange,
      distance,
      targetHex: hex,
      targetUnit: t,
      canCast: !outOfRange,
      reason: outOfRange ? `超出施法射程（当前距离 ${distance} 格 / 上限 ${effRange} 格）` : undefined,
      shortLabel: outOfRange
        ? '超出射程'
        : spell.specialEffect === 'sacrifice'
          ? '② 选择复生友军'
          : spell.specialEffect === 'bell_bond' ? '② 选择另一位系铃友军' : '② 选择被庇护者',
      trajectory: buildSpellTrajectoryPreview(st, act, { ...spell, ignoreLos: true }, hex, t, effRange),
    };
  }

  // 常规单体法术（enemy_unit / ally_unit / any_unit）
  const targetUnit = findVisibleUnitAtHex(st, hex, false);
  if (!targetUnit) {
    return {
      spell,
      caster: act,
      manaCost,
      effRange,
      distance: minHexSetDistance(casterHexes, [hex]),
      targetHex: hex,
      targetUnit: null,
      canCast: false,
      reason:
        spell.targetType === 'enemy_unit'
          ? '请将光标移至敌方单位上以选择施法目标'
          : spell.targetType === 'ally_unit'
            ? '请将光标移至己方友军上以选择施法目标'
            : '请将光标移至单位上以选择施法目标',
      shortLabel: '请选择目标',
      trajectory: null,
    };
  }

  const origin = getDirectSpellOrigin(st, act, spell, targetUnit);
  effRange = getEffectiveSpellRange(st, origin, spell);
  const distance = getUnitMinDistance(origin, targetUnit);
  const validCheck = validateSpellUnitTarget(spell, act, targetUnit, st, TOUHOU_CATALOG, false);
  const outOfRange = effRange > 0 && distance > effRange;
  const losBlocked =
    !spell.ignoreLos && !checkSpellLineOfSight(st, origin, getUnitOccupiedHexes(targetUnit), targetUnit).canCast;

  // 即使目标不合法（如魔免）、超射程或视线被阻挡，只要符合阵营意图就绘制诊断飞行路径，让玩家秒懂原因！
  const matchesSideIntent =
    spell.targetType === 'any_unit' ||
    (spell.targetType === 'enemy_unit' && targetUnit.side !== act.side) ||
    (spell.targetType === 'ally_unit' && targetUnit.side === act.side);

  let overrideReason: string | undefined;
  if (!validCheck.ok) {
    overrideReason = validCheck.reason || validCheck.shortLabel;
  }

  const traj = matchesSideIntent
    ? buildSpellTrajectoryPreview(st, origin, spell, hex, targetUnit, effRange, overrideReason)
    : null;

  const canCast = validCheck.ok && !outOfRange && !losBlocked;
  const splash = canCast && findRearSplash(st, origin, spell, targetUnit, TOUHOU_CATALOG);
  let blastDetail: string | undefined;
  if (canCast && spell.specialEffect === 'spirit_detonation') {
    const base = spiritBlastPower(act, targetUnit, computeUnitStats(targetUnit, st, TOUHOU_CATALOG).maxHp);
    const power = getSpiritElement(targetUnit) === 'fire' ? Math.round(base * 1.25) : base;
    blastDetail = targetUnit.name + '全队归灵 · 爆裂威力 ' + power;
  }
  let ramDetail: string | undefined;
  if (canCast && spell.specialEffect === 'red_star_ram') {
    const { destination, collision, bystander } = traceRedStarPush(st, origin, targetUnit);
    ramDetail = `击退 ${hexDistance(targetUnit.pos, destination)} 格`;
    if (collision) ramDetail += ` · ${collision === 'unit' ? '撞击部队' : collision === 'edge' ? '撞到场边' : '撞墙'}，主目标追加 50% 火伤`;
    if (bystander) ramDetail += ` · ${bystander.side === act.side ? '友军' : '敌军'}${bystander.name}承受 120% 火伤`;
  }
  const forecast = canCast
    ? previewSpellSummonForecast(st, act, spell, TOUHOU_CATALOG, targetUnit)
    : null;
  const reason = !canCast ? overrideReason ?? traj?.reason : undefined;
  const shortLabel = !validCheck.ok
    ? validCheck.shortLabel
    : outOfRange
      ? '超出射程'
      : losBlocked
        ? '视线受阻'
        : (origin !== act ? `折镜直射·${spell.name}` : forecast?.shortLabel ?? spell.name);

  return {
    spell,
    caster: act,
    manaCost,
    effRange,
    distance,
    targetHex: hex,
    targetUnit,
    canCast,
    reason,
    shortLabel,
    forecastDetail: blastDetail ?? ramDetail ?? (splash ? `溅射至${splash.target.name} · ${Math.round(splash.factor * 100)}% 威力` : forecast?.hoverDetail),
    trajectory: traj,
  };
}

/** 光标与浮签共用战斗预览的受阻原因。 */
export function getBlockedAttackLabel(preview: Pick<AttackPreview, 'blockedLabel' | 'trajectory' | 'reason'>): string {
  if (preview.blockedLabel) return `${preview.blockedLabel} · 无法攻击`;
  const trajectory = preview.trajectory;
  if (trajectory?.blocked && trajectory.blockers.length) {
    const blocker = trajectory.blockers.find((item) => item.kind !== 'partial_obstacle') ?? trajectory.blockers[0];
    return `被${blocker.label}阻挡`;
  }
  return preview.reason ?? '无法攻击';
}

/** 计算当前悬停位置对应的 6 态像素战术指针类型、近战指向角度与提示标签 */
export function computeTacticalCursor(params: {
  state: BattleState;
  activeUnit: BattleUnit | null;
  isHumanTurn: boolean;
  hoveredHex: HexCoord | null;
  pointerPos: { x: number; y: number } | null;
  isAnimating: boolean;
  detailModalOpen: boolean;
  spellsDrawerOpen: boolean;
  declaringSpellCard: boolean;
  areaRangedAimMode?: boolean;
  hoverAreaRangedPreview?: import('@core/types').AreaRangedPreview | null;
  selectedSpellId: string | null;
  hoverSpellContext: HoverSpellContext | null;
  hoverAttackContext: HoverAttackContext | null;
  activeReachableHexKeys: ReadonlySet<string>;
}): TacticalCursorState {
  const {
    state: st,
    activeUnit: act,
    isHumanTurn,
    hoveredHex: hex,
    pointerPos,
    isAnimating,
    detailModalOpen,
    spellsDrawerOpen,
    declaringSpellCard,
    areaRangedAimMode,
    hoverAreaRangedPreview,
    selectedSpellId,
    hoverSpellContext,
    hoverAttackContext,
    activeReachableHexKeys,
  } = params;

  if (
    !pointerPos ||
    !hex ||
    isAnimating ||
    st.phase !== 'active' ||
    detailModalOpen ||
    spellsDrawerOpen
  ) {
    return { kind: 'default', angleDeg: 0 };
  }

  if (declaringSpellCard && act && isHumanTurn) {
    const restriction = getCastingRestriction(st, act);
    if (restriction) return { kind: 'blocked', angleDeg: 0, label: `${restriction.label} · 无法宣言` };
    if (getUnitOccupiedHexes(act).some((h) => hexEquals(h, hex))) {
      return { kind: 'blocked', angleDeg: 0 };
    }
    return { kind: 'spell', angleDeg: 0, label: '符卡宣言' };
  }

  if ((areaRangedAimMode || hoverAreaRangedPreview) && act && isHumanTurn) {
    if (!hoverAreaRangedPreview) return { kind: 'ranged', angleDeg: 0, label: act.abilities.cannonMinRange ? '选择炮击目标' : '飞石瞄空' };
    if (!hoverAreaRangedPreview.valid) {
      return { kind: 'blocked', angleDeg: 0, label: getBlockedAttackLabel(hoverAreaRangedPreview) };
    }
    const tier = hoverAreaRangedPreview.rangedPenaltyTier;
    const tierTag = tier === 'full' ? '' : tier === 'half' ? '1/2·' : '1/4·';
    const hitLabel =
      hoverAreaRangedPreview.targets.length > 0
        ? `${act.abilities.cannonMinRange ? '炮击' : '投岩'} ${tierTag}${hoverAreaRangedPreview.targets.length}队`
        : tier === 'full'
          ? '砸向空地'
          : `砸空 ${tierTag.replace('·', '')}`;
    return {
      kind: tier === 'full' ? 'ranged' : 'ranged_penalty',
      angleDeg: 0,
      rangedPenaltyTier: tier,
      label: hitLabel,
    };
  }

  if (selectedSpellId && act && isHumanTurn) {
    if (!hoverSpellContext) return { kind: 'default', angleDeg: 0 };
    return hoverSpellContext.canCast
      ? { kind: 'spell', angleDeg: 0, label: hoverSpellContext.shortLabel }
      : { kind: 'blocked', angleDeg: 0, label: hoverSpellContext.shortLabel };
  }

  const hoveredUnit = findVisibleUnitAtHex(st, hex, false);
  if (hoveredUnit && act && isHumanTurn) {
    if (hoveredUnit.side === act.side) {
      return { kind: 'inspect', angleDeg: 0, label: '查看友军' };
    }
    if (hoverAttackContext && hoverAttackContext.isCurrentTurnAttacker) {
      if (!hoverAttackContext.preview.valid) {
        return { kind: 'blocked', angleDeg: 0, label: getBlockedAttackLabel(hoverAttackContext.preview) };
      }
      if (hoverAttackContext.preview.isRanged) {
        const tier = hoverAttackContext.preview.rangedPenaltyTier;
        const label =
          tier === 'full'
            ? '远程射击'
            : tier === 'half'
              ? '远程 1/2'
              : '远程 1/4';
        return {
          kind: tier === 'full' ? 'ranged' : 'ranged_penalty',
          angleDeg: 0,
          rangedPenaltyTier: tier,
          label,
        };
      }
      const fromAnchor = hoverAttackContext.chosenApproachHex ?? act.pos;
      const pFrom = footprintCenterVirtual(st, fromAnchor, act.footprint);
      const pTo = footprintCenterVirtual(st, hoveredUnit.pos, hoveredUnit.footprint);
      const angleDeg = (Math.atan2(pTo.y - pFrom.y, pTo.x - pFrom.x) * 180) / Math.PI;
      return {
        kind: 'melee',
        angleDeg,
        label: hoverAttackContext.preview.isLongWeaponPoke ? '长手隔格' : '近战突击',
      };
    }
  }

  if (act && isHumanTurn && !hoveredUnit) {
    if (activeReachableHexKeys.has(hexKey(hex)) && !hexEquals(hex, act.pos)) {
      return {
        kind: act.abilities.flying ? 'fly_move' : 'move',
        angleDeg: 0,
        label: act.abilities.flying ? '漂浮移动' : '移动',
      };
    }
    return { kind: 'blocked', angleDeg: 0, label: '不可通行' };
  }

  if (hoveredUnit) {
    return { kind: 'inspect', angleDeg: 0, label: '查看单位' };
  }
  return { kind: 'default', angleDeg: 0 };
}
