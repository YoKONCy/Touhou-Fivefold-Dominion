/**
 * 五系魔法施放编排与四大英雄终极符卡宣言演出子系统
 */

import { soundEngine } from '@audio/index';
import { hundredRendHexes } from '@core/spells/sanctuary';
import { battlefieldViewer, mineVisibleTo } from '@core/spells/orderTech';
import { unitVisibleTo } from '@core/spells/stealth';
import { CREATURE_SPELL_NAMES, formatBattleSpellTitle } from '@core/spells/titles';
import { getHexRange, hexDistance, hexEquals, hexKey, hexToPixel } from '@core/hex';
import type { BattleState, CombatEvent } from '@core/types';
import { SPELLS } from '@data/definitions';
import { TOUHOU_PALETTES } from '../pixelfxBridge';
import type { RangedProjectileKind } from '../rangedProjectileFx';
import { getSpellVfxChoreography, type SpellVfxChoreography } from '../spellVfxCatalog';
import { TOUHOU_WEATHER_FX_SET } from '../touhouCustomFx';
import { getFootprintCenterPixel } from './geometry';
import { animateOniThrow } from './oniThrow';
import { animateKnightMount } from './knightMount';
import { animateEmpDischarge } from './empMineFx';
import { MIRROR_HEIGHT } from './riftMirror';
import { animateStarfall } from './starfallAnimation';
import { animateDisintegration, animateMasterSpark } from './stellarSpellFx';
import {
  STAGE_PROJECTION,
  VIRTUAL_HEIGHT,
  VIRTUAL_WIDTH,
  type StageAnimationContext,
} from './types';
import { gatherMagic, releaseMagic } from './actionMotion';
import { playUnitReaction, releasePoint, setNodeAnim } from './unitNodeRenderer';

function areaCast(ev: Extract<CombatEvent, { type: 'SPELL_CAST' }>, { travel }: SpellVfxChoreography) {
  const spell = SPELLS[ev.spellId];
  return ev.affectedUnitIds.length > 1 || !!spell?.massScope || !!spell?.aoeRadius || spell?.targetType === 'hex_aoe'
    || travel === 'screen_weather' || travel === 'meteor_rain' || travel === 'starfall'
    || travel === 'chain_arcs' || travel === 'ring_burst';
}

/** 播放常规五系魔法四段式施放演出（起手阵 → 弹道/射线/连锁/天降 → 目标爆发与全屏天象 → 召唤/位移/伤害与治疗飘字） */
export async function animateSpellCast(
  ctx: StageAnimationContext,
  ev: Extract<CombatEvent, { type: 'SPELL_CAST' }>,
  finalState: BattleState,
): Promise<void> {
  const state = ctx.getCurrentState();
  if (!state) return;
  // 阵亡单位的节点也会隐藏，只有存活的潜行目标才需要隐藏单体施法。
  const target = ev.affectedUnitIds.length === 1 ? state.units[ev.affectedUnitIds[0]] : undefined;
  if (target?.status === 'alive' && hexEquals(target.pos, ev.targetHex) &&
      ctx.unitNodes.get(target.id)?.container.visible === false &&
      !ev.displacedUnits?.length && !ev.damageMap && !ev.summonedUnitIds?.length) return;
  if (ev.spellId === 'oni_throw') {
    const casterX = ctx.unitNodes.get(ev.casterId)?.baseX ?? 0;
    await animateOniThrow(ctx, state, ev, () => showSpellDamage(ctx, ev, casterX));
    if (ctx.getCurrentState() === state && !ctx.projectileLayer.destroyed) resetHitPoses(ctx, ev);
    return;
  }
  const layingMine = ev.spellId === 'emp_mine' && ev.phase !== 'impact';
  const placedMine = layingMine && finalState.battleSpellFlags.empMines?.find(m => m.casterId === ev.casterId && hexKey(m.center) === hexKey(ev.targetHex));
  if (layingMine && (!placedMine || !mineVisibleTo(placedMine, battlefieldViewer(state)))) return;
  const tile = state.tiles[hexKey(ev.targetHex)];
  const corpseSpell = ev.spellId === 'death_death_call' || ev.spellId === 'death_animate_dead';
  const targetPx = corpseSpell && target && ev.reviveMap?.[target.id]
    ? getFootprintCenterPixel(ev.targetHex, target.footprint, state.tiles)
    : hexToPixel(ev.targetHex, STAGE_PROJECTION, tile?.elevation ?? 1);
  const choreo = getSpellVfxChoreography(
    ev.spellId === 'chaos_graze_ember' && ev.phase === 'impact' ? 'chaos_fire_bolt' : ev.spellId === 'emp_mine' && ev.phase === 'impact' ? 'emp_detonation' : ev.spellId,
  );
  const sourceNode = ctx.unitNodes.get(ev.casterId);
  const casterNode = sourceNode?.container.visible ? sourceNode : undefined;
  const remounting = ev.spellId === 'raise_steeds' && casterNode !== undefined;
  const casterUnit = state.units[ev.casterId];
  const mirror = casterUnit && state.battleSpellFlags.riftMirrors?.[casterUnit.side];
  const viaMirror = ev.phase !== 'impact' && ev.originHex && mirror && hexEquals(mirror.pos, ev.originHex);
  const origin = (casterNode || viaMirror) && ev.originHex
    ? hexToPixel(ev.originHex, STAGE_PROJECTION, state.tiles[hexKey(ev.originHex)]?.elevation ?? 1) : undefined;
  const casterX = origin?.x ?? casterNode?.baseX ?? targetPx.x;
  const casterY = (origin?.y ?? casterNode?.baseY ?? targetPx.y) - (viaMirror ? MIRROR_HEIGHT : 14);
  const disintegrating = choreo.travel === 'disintegration';

  // 阶段 1：施法者转向抬手 + 专属起手阵/蓄力灵光
  if (casterNode && ev.phase !== 'impact' && !remounting) {
    if (Object.hasOwn(CREATURE_SPELL_NAMES, ev.spellId)) {
      ctx.spawnFloatingText(casterX, casterY - 25, formatBattleSpellTitle(ev.spellName), '#ffe885');
    }
    const aimX = viaMirror ? casterX : targetPx.x;
    if (Math.abs(aimX - casterNode.baseX) > 2) {
      casterNode.facing = aimX >= casterNode.baseX ? 'right' : 'left';
    }
    if (choreo.casterFx) {
      ctx.fxBridge.spawnEffect(choreo.casterFx, casterNode.baseX, casterNode.baseY - 10, {
        paletteKey: choreo.casterPalette ?? choreo.impactPalette,
        light: (choreo.light ?? 1.35) * 0.9,
        speedScale: 1.55,
        maxDuration: 0.95,
      });
    }
    const style = choreo.travel;
    const gesture = style === 'starfall' || style === 'meteor_rain' || style === 'screen_weather' || ev.summonedUnitIds?.length
      ? 'raise' : style === 'bolt' || style === 'beam' || style === 'chain_arcs' || style === 'ofuda_arc' ||
        style === 'drain_return' || style === 'disintegration' || layingMine ? 'thrust' : 'seal';
    if (!await gatherMagic(ctx, casterNode, { gesture })) return;
  }

  if (ctx.projectileLayer.destroyed || ctx.getCurrentState() !== state) return;
  if (ev.spellId === 'order_rift_mirror' && casterUnit) {
    const placed = finalState.battleSpellFlags.riftMirrors?.[casterUnit.side];
    if (placed && hexEquals(placed.pos, ev.targetHex)) ctx.riftMirrors.place(state, casterUnit.side, placed);
  }
  // 投射物从施法时的手势或法器出发。折镜、陷阱和延迟命中保留事件给出的实际起点。
  const hand = casterNode?.animState === 'cast' && ev.phase !== 'impact' && !remounting
    ? releasePoint(casterNode) : undefined;
  const source = (!origin && hand) || { x: casterX, y: casterY };
  if (viaMirror) {
    // 只从可见施法者引出入射光；镜面本身和出射弹道对双方可见。
    if (casterNode) {
      const handY = casterNode.baseY - casterNode.visualHeadHeight * casterNode.spriteScale * 0.5 + casterNode.bodySprite.y;
      ctx.spawnProjectile(hand?.x ?? casterNode.baseX, hand?.y ?? handY, casterX, casterY, 0xbda9ed,
        { kind: 'light_orb', arcHeight: 0, duration: 0.15, accentColor: 0xe8f6ff });
      if (!await ctx.timeline.play(150)) return;
      if (ctx.projectileLayer.destroyed || ctx.getCurrentState() !== state) return;
    }
    ctx.riftMirrors.refract(casterUnit.side, { x: targetPx.x, y: targetPx.y - 12 });
    if (!choreo.travel || choreo.travel === 'none') {
      ctx.spawnProjectile(casterX, casterY, targetPx.x, targetPx.y - 12, 0xd2c4fb,
        { kind: 'magic_wave', arcHeight: 0, duration: 0.14 });
      if (!await ctx.timeline.play(140)) return;
      if (ctx.projectileLayer.destroyed || ctx.getCurrentState() !== state) return;
    }
  }

  if (placedMine) {
    if (casterNode || viaMirror) {
      ctx.spawnProjectile(source.x, source.y, targetPx.x, targetPx.y - 2, 0x9bb8cb,
        { kind: 'explosive_shell', accentColor: 0x80eee4, arcHeight: 16, duration: 0.2 });
      if (!await ctx.timeline.play(200)) return;
      if (ctx.projectileLayer.destroyed || ctx.getCurrentState() !== state) return;
    }
    ctx.empMines.show(state, placedMine);
    soundEngine.playAtStageX(choreo.sound, targetPx.x, VIRTUAL_WIDTH);
    ctx.fxBridge.spawnEffect('spark_arc', targetPx.x, targetPx.y - 4, { paletteKey: 'frost_cyan', light: 0.9, maxDuration: 0.36 });
  } else if (ev.spellId === 'emp_mine' && ev.phase === 'impact') {
    ctx.empMines.remove(ev.casterId, ev.targetHex);
    soundEngine.playAtStageX(choreo.sound, targetPx.x, VIRTUAL_WIDTH);
    ctx.triggerImpactJuice(choreo.shake, 0);
    ctx.fxBridge.spawnEffect(choreo.impactFx, targetPx.x, targetPx.y - 4, { paletteKey: choreo.impactPalette, light: 1.4, maxDuration: 0.65 });
    const targets = ev.affectedUnitIds.flatMap(id => {
      const node = ctx.unitNodes.get(id);
      return node?.container.visible ? [{ x: node.baseX, y: node.baseY - 11 }] : [];
    });
    await animateEmpDischarge(ctx, state, targetPx, targets);
    if (ctx.projectileLayer.destroyed || ctx.getCurrentState() !== state) return;
  } else if (remounting) {
    ctx.spawnFloatingText(casterX, casterY - 25, formatBattleSpellTitle(ev.spellName), '#9de1da');
    await animateKnightMount(ctx, state, casterNode, ev.targetHex);
    if (ctx.projectileLayer.destroyed || ctx.getCurrentState() !== state) return;
  } else if (ev.spellId === 'hundred_rend_slash' && state.units[ev.casterId]) {
    const area = hundredRendHexes(state, state.units[ev.casterId].pos, ev.targetHex);
    const points = area.map(cell => hexToPixel(cell, STAGE_PROJECTION, state.tiles[hexKey(cell)].elevation));
    soundEngine.playAtStageX(choreo.sound, targetPx.x, VIRTUAL_WIDTH);
    for (let wave = 0; wave < 7; wave++) {
      if (ctx.projectileLayer.destroyed || ctx.getCurrentState() !== state) return;
      for (const [i, pt] of points.entries()) {
        if ((i + wave) % 2 === 0) ctx.fxBridge.spawnEffect('sword_slash', pt.x + (wave % 3 - 1) * 4, pt.y - 9,
          { paletteKey: wave % 2 ? 'shrine_gold' : 'reimu_crimson', light: 1.1, speedScale: 2, maxDuration: 0.25 });
      }
      if (!await ctx.timeline.play(48)) return;
    }
  } else if (ev.spellId === 'deflector_wall' && ev.targetPath?.length) {
    soundEngine.playAtStageX(choreo.sound, targetPx.x, VIRTUAL_WIDTH);
    await ctx.deployDeflectorWall(state, ev.targetPath);
    if (ctx.projectileLayer.destroyed || ctx.getCurrentState() !== state) return;
  } else if (ev.spellId === 'ferry_boundary' && ev.targetPath?.length) {
    if (ctx.projectileLayer.destroyed || ctx.getCurrentState() !== state) return;
    soundEngine.playAtStageX(choreo.sound, targetPx.x, VIRTUAL_WIDTH);
    ctx.fxBridge.spawnEffect(choreo.impactFx, targetPx.x, targetPx.y, { paletteKey: choreo.impactPalette, light: 1.15, maxDuration: 0.65 });
    if (!await ctx.timeline.play(ctx.inscribeBoundary(state, ev.targetPath))) return;
    if (ctx.projectileLayer.destroyed || ctx.getCurrentState() !== state) return;
  } else if (disintegrating) {
    const targetId = ev.affectedUnitIds[0];
    const node = ctx.unitNodes.get(targetId);
    const height = node?.container.visible ? node.visualHeadHeight * node.spriteScale : 24;
    const center = node?.container.visible
      ? { x: node.baseX, y: node.baseY - height * 0.5 + node.bodySprite.y }
      : { x: targetPx.x, y: targetPx.y - height * 0.5 };
    const victim = finalState.units[targetId];
    const erased = victim?.status === 'dead' && Boolean(victim.statusEffects.disintegrated && ev.damageMap?.[targetId]?.kills);
    const completed = await animateDisintegration(ctx, state, source, center,
      Math.max(13, Math.min(29, height * 0.68)), erased, choreo, () => showSpellDamage(ctx, ev, casterX, choreo));
    if (!completed) return;
  } else if (choreo.travel === 'starfall') {
    const completed = await animateStarfall(ctx, state, ev.targetHex, ev.casterId, ev.phase === 'mark', choreo);
    if (!completed) return;
  } else {
    await animateSpellTravelAndImpact(ctx, ev, state, targetPx, source.x, source.y, choreo);
  }
  if (ctx.projectileLayer.destroyed || ctx.getCurrentState() !== state) return;

  // 阶段 4：同步召唤/幻象/隙间瞬移与变身法术（如「兔化」）后的单位视觉节点并绽放登场灵光！
  if (casterNode && !remounting) {
    const updatedCaster = finalState.units[ev.casterId];
    if (updatedCaster && updatedCaster.voxelBlueprintId !== casterNode.blueprintId) {
      ctx.syncUnitNode(casterNode, updatedCaster, finalState);
    }
  }
  let notePx = targetPx;
  for (const sid of ev.summonedUnitIds ?? []) {
    const sUnit = finalState.units[sid];
    if (!sUnit) continue;
    // 尸堆先开门，异地合队或邻格落位时再将魂火引向接收部队。
    if (corpseSpell && !hexEquals(ev.targetHex, sUnit.pos)) {
      if (!unitVisibleTo(finalState, sUnit, battlefieldViewer(state))) continue;
      notePx = getFootprintCenterPixel(sUnit.pos, sUnit.footprint, finalState.tiles);
      const duration = Math.min(0.42, 0.16 + 0.015 * hexDistance(ev.targetHex, sUnit.pos));
      ctx.spawnProjectile(targetPx.x, targetPx.y - 22, notePx.x, notePx.y - 10, 0x93ffe4, {
        kind: 'light_orb', accentColor: 0x9863f4, arcHeight: 24, duration,
      });
      if (!await ctx.timeline.play(duration * 1000)) return;
      if (ctx.projectileLayer.destroyed || ctx.getCurrentState() !== state) return;
    }
    const sNode = ctx.ensureAndSyncUnitNode(sUnit, finalState);
    if (!sNode.container.visible) continue;
    ctx.fxBridge.spawnEffect(corpseSpell ? 'wisp' : choreo.impactFx, sNode.baseX, sNode.baseY - 12, {
      paletteKey: choreo.impactPalette,
      light: 1.5,
      maxDuration: 1.3,
    });
  }
  if (ev.displacedUnits && ev.displacedUnits.length > 0) {
    for (const disp of ev.displacedUnits) {
      const dUnit = finalState.units[disp.unitId];
      const dNode = ctx.unitNodes.get(disp.unitId);
      if (dUnit && dNode) {
        ctx.syncUnitNode(dNode, dUnit, finalState);
        ctx.fxBridge.spawnEffect(choreo.secondaryFx ?? 'blink_in', dNode.baseX, dNode.baseY - 12, {
          paletteKey: choreo.impactPalette,
          light: 1.5,
          maxDuration: 1.1,
        });
      }
    }
  }
  if (ev.noteText && !remounting) {
    ctx.spawnFloatingText(notePx.x, notePx.y - 38, ev.noteText, '#ffe885');
  }

  if (!disintegrating) showSpellDamage(ctx, ev, casterX, choreo);
  if (ev.reviveMap) {
    for (const [uid, info] of Object.entries(ev.reviveMap)) {
      const revived = finalState.units[uid];
      const node = state.units[uid]?.status === 'dead' && revived?.status === 'alive' && info.revivedCount > 0
        ? ctx.ensureAndSyncUnitNode(revived, finalState)
        : ctx.unitNodes.get(uid);
      if (!node?.container.visible) continue;
      if (info.revivedCount > 0) {
        ctx.spawnFloatingText(node.baseX, node.baseY - 34 * node.spriteScale, `苏生 +${info.revivedCount} 兵!`, '#ffe680');
      } else if (info.healedHp > 0) {
        ctx.spawnFloatingText(node.baseX, node.baseY - 26 * node.spriteScale, `+${info.healedHp} HP`, '#6effa8');
      }
    }
  }
  if (ev.healMap) {
    for (const [uid, amount] of Object.entries(ev.healMap)) {
      if (amount <= 0 || ev.reviveMap?.[uid]) continue;
      const node = ctx.unitNodes.get(uid);
      if (!node?.container.visible) continue;
      ctx.spawnFloatingText(node.baseX, node.baseY - 24, `+${amount} HP`, '#6effa8');
    }
  }
  if (!disintegrating && (!remounting || ev.damageMap) && !await ctx.timeline.play(285)) return;
  if (ctx.projectileLayer.destroyed || ctx.getCurrentState() !== state) return;
  if (casterNode?.animState === 'cast' && ev.phase !== 'impact') setNodeAnim(casterNode, 'idle');
  resetHitPoses(ctx, ev);
}

function showSpellDamage(ctx: StageAnimationContext, ev: Extract<CombatEvent, { type: 'SPELL_CAST' }>,
  casterX: number, choreo = getSpellVfxChoreography(ev.spellId)) {
  const hold = areaCast(ev, choreo) ? Math.min(0.04, (choreo.hitStop ?? 0.05) * 0.5) : 0;
  for (const [uid, info] of Object.entries(ev.damageMap ?? {})) {
    const node = ctx.unitNodes.get(uid);
    if (!node?.container.visible) continue;
    node.flashTimer = 0.22;
    playUnitReaction(node, 'hit');
    // 范围打击只在受击者的后仰首帧停留，场景、法术和其余单位继续推进。
    node.animTime = -hold;
    if (info.grazed) {
      const flip = casterX !== node.baseX ? casterX < node.baseX : node.facing === 'left';
      soundEngine.playAtStageX('graze_tick', node.baseX, VIRTUAL_WIDTH);
      ctx.fxBridge.spawn('graze_shield', node.baseX, node.baseY - 12, { flip });
      ctx.spawnFloatingText(node.baseX, node.baseY - 34, 'GRAZE!', '#7ae8ff');
    }
    ctx.spawnFloatingText(node.baseX, node.baseY - 30 * node.spriteScale,
      `${info.grazed ? '擦弹 ' : ''}-${info.damage} ♥`, '#ff8f6b');
    if (!node.isHero) {
      ctx.spawnFloatingText(node.baseX, node.baseY - 18 * node.spriteScale,
        `-${info.kills} ☠`, info.kills > 0 ? '#ffd875' : '#9fb0d4');
    }
  }
}

function resetHitPoses(ctx: StageAnimationContext, ev: Extract<CombatEvent, { type: 'SPELL_CAST' }>) {
  for (const uid of Object.keys(ev.damageMap ?? {})) {
    const node = ctx.unitNodes.get(uid);
    if (node?.animState === 'hit' && !node.container.destroyed) setNodeAnim(node, 'idle');
  }
}

async function animateSpellTravelAndImpact(
  ctx: StageAnimationContext, ev: Extract<CombatEvent, { type: 'SPELL_CAST' }>, state: BattleState,
  targetPx: { x: number; y: number }, casterX: number, casterY: number, choreo: SpellVfxChoreography,
): Promise<void> {
  // 阶段 2：专属弹道 / 贯穿射线 / 连锁锯齿雷弧 / 业火六格环爆 / 双端隙间传送 / 吸魂回流 / 全屏天象
  const travel = choreo.travel ?? 'none';
  const travelCol = choreo.travelColor ?? 0xffe484;
  const castAngle = Math.atan2(targetPx.y - 10 - casterY, targetPx.x - casterX);
  let rainTargets: string[] | undefined;
  let centerStruck = false;

  if (ev.spellId === 'orbital_laser') {
    ctx.fxBridge.spawnEffect('lunar_sight_reticle', targetPx.x, targetPx.y, { paletteKey: 'order_lunar' });
    if (!await ctx.timeline.play(160)) return;
    ctx.spawnProjectile(targetPx.x, targetPx.y - 210, targetPx.x, targetPx.y, 0xc8ffff, { arcHeight: 0, duration: 0.1 });
    soundEngine.playAtStageX(choreo.sound, targetPx.x, VIRTUAL_WIDTH);
    if (!await ctx.timeline.play(100)) return;
  } else if (travel === 'bolt' || travel === 'ofuda_arc') {
    soundEngine.playAtStageX(choreo.sound, casterX, VIRTUAL_WIDTH, { volume: 0.95 });
    const spellKind: RangedProjectileKind =
      travel === 'ofuda_arc'
        ? 'light_orb'
        : ev.spellId.startsWith('death_')
          ? 'dark_orb'
          : ev.spellId.includes('fire') || ev.spellId.includes('meteor')
            ? 'explosive_shell'
            : 'magic_wave';
    ctx.spawnProjectile(casterX, casterY, targetPx.x, targetPx.y - 12, travelCol, {
      kind: spellKind, duration: 0.19,
      arcHeight: spellKind === 'explosive_shell' ? 22 : spellKind === 'magic_wave' ? 5 : 11,
    });
    if (travel === 'ofuda_arc') {
      ctx.spawnProjectile(casterX, casterY - 5, targetPx.x, targetPx.y - 16, 0xffffff, {
        kind: 'light_orb',
        arcHeight: 15, duration: 0.19,
      });
    }
    if (!await ctx.timeline.play(190)) return;
  } else if (travel === 'beam') {
    soundEngine.playAtStageX(choreo.sound, targetPx.x, VIRTUAL_WIDTH);
    ctx.fxBridge.spawnEffect(choreo.impactFx, casterX, casterY, {
      paletteKey: choreo.impactPalette,
      angle: castAngle,
      light: choreo.light ?? 1.6,
      speedScale: choreo.speedScale ?? 1.35,
      maxDuration: 1.15,
    });
    ctx.spawnProjectile(casterX, casterY, targetPx.x, targetPx.y - 12, travelCol, { duration: 0.14 });
    if (!await ctx.timeline.play(140)) return;
  } else if (travel === 'teleport_rift') {
    soundEngine.playAtStageX(choreo.sound, targetPx.x, VIRTUAL_WIDTH);
    // 先在被传送单位原位置撕开隙间消隐
    const disp = ev.displacedUnits?.[0];
    const oldNode = disp ? ctx.unitNodes.get(disp.unitId) : null;
    if (oldNode?.container.visible) {
      ctx.fxBridge.spawnEffect('blink_out', oldNode.baseX, oldNode.baseY - 12, {
        paletteKey: choreo.casterPalette ?? 'gap_violet',
        light: 1.5,
        maxDuration: 0.9,
      });
      ctx.fxBridge.spawnEffect('portal', oldNode.baseX, oldNode.baseY - 12, {
        paletteKey: choreo.impactPalette,
        light: 1.45,
        maxDuration: 1.0,
      });
      if (!await ctx.timeline.play(160)) return;
    }
  } else if (travel === 'chain_arcs') {
    soundEngine.playAtStageX(choreo.sound, targetPx.x, VIRTUAL_WIDTH);
    let prevX = casterX;
    let prevY = casterY;
    for (const uid of ev.affectedUnitIds) {
      const hopNode = ctx.unitNodes.get(uid);
      if (!hopNode?.container.visible) continue;
      ctx.spawnProjectile(prevX, prevY, hopNode.baseX, hopNode.baseY - 14, travelCol);
      const hopAngle = Math.atan2(hopNode.baseY - 14 - prevY, hopNode.baseX - prevX);
      ctx.fxBridge.spawnEffect('chain_lightning', (prevX + hopNode.baseX) / 2, (prevY + hopNode.baseY - 14) / 2, {
        paletteKey: choreo.impactPalette,
        angle: hopAngle,
        light: 1.65,
        speedScale: 1.6,
        maxDuration: 0.9,
      });
      prevX = hopNode.baseX;
      prevY = hopNode.baseY - 14;
      if (!await ctx.timeline.play(80)) return;
    }
  } else if (travel === 'ring_burst') {
    soundEngine.playAtStageX(choreo.sound, targetPx.x, VIRTUAL_WIDTH);
    // 业火红环：围绕中心格的 6 个外环六边形逐格喷发火柱（保留中心格安全）
    const ringHexes = getHexRange(ev.targetHex, 1).filter((h) => hexDistance(ev.targetHex, h) === 1);
    for (const rh of ringHexes) {
      const rTile = state.tiles[hexKey(rh)];
      if (!rTile) continue;
      const rPx = hexToPixel(rh, STAGE_PROJECTION, rTile.elevation);
      ctx.fxBridge.spawnEffect(choreo.secondaryFx ?? 'flame_pillar', rPx.x, rPx.y - 8, {
        paletteKey: choreo.secondaryPalette ?? choreo.impactPalette,
        light: 1.5,
        speedScale: 1.55,
        maxDuration: 1.1,
      });
    }
  } else if (travel === 'meteor_rain') {
    soundEngine.playAtStageX(choreo.sound, VIRTUAL_WIDTH / 2, VIRTUAL_WIDTH);
    // 落陨已经自带撞击和烟尘。记录落点，保留不同的副特效，避免再在原处模拟一整颗陨星。
    rainTargets = ev.affectedUnitIds
      .filter(uid => uid !== ev.bounceTargetId && ctx.unitNodes.get(uid)?.container.visible).slice(0, 6);
    const points = ev.affectedUnitIds.length ? rainTargets.map(uid => {
      const n = ctx.unitNodes.get(uid)!;
      return { x: n.baseX, y: n.baseY - 10 };
    }) : [
      { x: targetPx.x - 28, y: targetPx.y - 16 },
      { x: targetPx.x + 26, y: targetPx.y - 8 },
      { x: targetPx.x, y: targetPx.y - 12 },
    ];
    for (const pt of points) {
      centerStruck ||= Math.abs(pt.x - targetPx.x) <= 2 && Math.abs(pt.y + 10 - targetPx.y) <= 2;
      ctx.spawnProjectile(pt.x + 44, pt.y - 96, pt.x, pt.y, travelCol);
      ctx.fxBridge.spawnEffect(choreo.impactFx, pt.x, pt.y, {
        paletteKey: choreo.impactPalette,
        light: choreo.light ?? 1.65,
        speedScale: 1.45,
        maxDuration: 1.25,
      });
      if (!await ctx.timeline.play(55)) return;
    }
  } else if (travel === 'drain_return') {
    soundEngine.playAtStageX(choreo.sound, targetPx.x, VIRTUAL_WIDTH);
    // 冥樱吸魂 / 噬灵魔蛭 / 窃法魔手：灵流从各目标倒灌回施法者！
    const drainSources = ev.affectedUnitIds.slice(0, 6);
    for (const uid of drainSources) {
      const srcNode = ctx.unitNodes.get(uid);
      if (srcNode?.container.visible && uid !== ev.casterId) {
        ctx.spawnProjectile(srcNode.baseX, srcNode.baseY - 12, casterX, casterY, travelCol);
      }
    }
  } else {
    soundEngine.playAtStageX(choreo.sound, targetPx.x, VIRTUAL_WIDTH);
  }

  // 阶段 3：目标主爆发 + 副层叠特效 + 全屏中央天象
  if (travel !== 'beam' && !centerStruck) {
    ctx.fxBridge.spawnEffect(choreo.impactFx, targetPx.x, targetPx.y - 10, {
      paletteKey: choreo.impactPalette,
      angle: castAngle,
      light: choreo.light ?? 1.4,
      speedScale: choreo.speedScale ?? 1.45,
      maxDuration: 1.5,
    });
  }
  if (choreo.secondaryFx && travel !== 'ring_burst') {
    ctx.fxBridge.spawnEffect(choreo.secondaryFx, targetPx.x, targetPx.y - 12, {
      paletteKey: choreo.secondaryPalette ?? choreo.impactPalette,
      light: choreo.light ?? 1.4,
      speedScale: 1.45,
      maxDuration: 1.4,
    });
  }
  const bounce = ev.bounceTargetId && ctx.unitNodes.get(ev.bounceTargetId);
  if (bounce && bounce.container.visible) {
    ctx.spawnProjectile(targetPx.x, targetPx.y - 10, bounce.baseX, bounce.baseY - 12, travelCol);
    if (!await ctx.timeline.play(80)) return;
    ctx.fxBridge.spawnEffect(choreo.impactFx, bounce.baseX, bounce.baseY - 12, { paletteKey: choreo.impactPalette });
  }
  if (choreo.weatherFx) {
    const isFullScreenWeather = TOUHOU_WEATHER_FX_SET.has(choreo.weatherFx);
    ctx.fxBridge.spawnEffect(
      choreo.weatherFx,
      VIRTUAL_WIDTH / 2,
      isFullScreenWeather ? VIRTUAL_HEIGHT / 2 : VIRTUAL_HEIGHT * 0.52,
      {
        paletteKey: choreo.weatherPalette ?? choreo.impactPalette,
        light: isFullScreenWeather ? 1.35 : 1.5,
        speedScale: isFullScreenWeather ? 1.0 : 1.25,
        maxDuration: isFullScreenWeather ? 2.2 : 1.8,
      },
    );
  }
  // 只合并同位置、同效果、同色板的重复绽放。不同光层仍按编排叠加。
  if (choreo.perTargetFx && ev.affectedUnitIds.length > 0) {
    const perTargetCap = travel === 'meteor_rain' ? 4 : 8;
    const paletteKey = choreo.perTargetPalette ?? choreo.impactPalette;
    const sameEffect = choreo.perTargetFx === choreo.impactFx && paletteKey === choreo.impactPalette;
    for (const uid of ev.affectedUnitIds.slice(0, perTargetCap)) {
      const n = ctx.unitNodes.get(uid);
      if (!n?.container.visible) continue;
      if (sameEffect && (rainTargets?.includes(uid) ||
          (travel !== 'beam' && Math.abs(n.baseX - targetPx.x) <= 2 && Math.abs(n.baseY - targetPx.y) <= 2))) continue;
      ctx.fxBridge.spawnEffect(choreo.perTargetFx, n.baseX, n.baseY - 12, {
        paletteKey,
        light: 1.35,
        speedScale: 1.5,
        maxDuration: 1.2,
      });
    }
  }

  ctx.triggerImpactJuice(choreo.shake, areaCast(ev, choreo) ? 0 : choreo.hitStop ?? 0.05);
  if (!await ctx.timeline.play(230)) return;
}

/** 播放四大英雄终极符卡宣言横幅与专属全屏大招天象演出 */
export async function animateSpellCardDeclared(
  ctx: StageAnimationContext,
  ev: Extract<CombatEvent, { type: 'SPELL_CARD_DECLARED' }>,
): Promise<void> {
  const casterNode = ctx.unitNodes.get(ev.casterId);
  const state = ctx.getCurrentState();

  // 1. 通知 Vue 叠层弹出华丽暗夜和风符卡宣言横幅，并同步奏响东方标志性符卡宣言神乐铃与缔太鼓！
  soundEngine.play('spellcard_declare');
  const casterUnit = state?.units[ev.casterId];
  ctx.callbacks.onSpellCardBanner({
    name: formatBattleSpellTitle(ev.spellCardName),
    subtitle: ev.subtitle,
    themeColor: ev.themeColor,
    accentColor: ev.accentColor,
    casterBlueprintId: casterUnit?.voxelBlueprintId,
  });

  const isMasterSpark = ev.spellCardId === 'marisa_master_spark';
  const isRemiliaCard = ev.spellCardId === 'remilia_gungnir';
  const heldPose = casterNode?.baked.authoredOutline && (isMasterSpark || isRemiliaCard);
  if (casterNode) {
    const lastHex = ev.lineHexes?.at(-1);
    if (state && lastHex) {
      const end = hexToPixel(lastHex, STAGE_PROJECTION, state.tiles[hexKey(lastHex)]?.elevation ?? 1);
      if (Math.abs(end.x - casterNode.baseX) > 2) casterNode.facing = end.x > casterNode.baseX ? 'right' : 'left';
    }
    if (!await gatherMagic(ctx, casterNode, {
      gesture: isMasterSpark || isRemiliaCard ? 'thrust' : 'raise',
      card: true, spear: !!heldPose && isRemiliaCard, hold: !!heldPose,
    })) return;
  } else if (!await ctx.timeline.play(320)) return;
  if (!state || ctx.projectileLayer.destroyed || ctx.getCurrentState() !== state) return;

  // 2. 在舞台上触发四位英雄各自独一无二的终极符卡特效与天象演出！
  const damageMap = ev.damageMap ?? {};
  const hitIds = Object.keys(damageMap);
  const showHit = (uid: string) => {
    const node = ctx.unitNodes.get(uid);
    if (!node?.container.visible) return;
    const info = damageMap[uid];
    node.flashTimer = 0.3;
    playUnitReaction(node, 'hit');
    node.animTime = -0.035;
    ctx.spawnFloatingText(node.baseX, node.baseY - 32 * node.spriteScale, `-${info.damage} ♥`, '#ffe45e');
    if (!node.isHero) ctx.spawnFloatingText(node.baseX, node.baseY - 20 * node.spriteScale,
      `-${info.kills} ☠`, info.kills > 0 ? '#ffd875' : '#9fb0d4');
  };
  // 宣言后稳住八卦炉和投枪手，直到射流消退或神枪命中。
  const visibleSpark = isMasterSpark && casterNode?.container.visible;
  if (visibleSpark) {
    const completed = await animateMasterSpark(ctx, state, casterNode, ev.lineHexes ?? [], hitIds, showHit);
    if (!completed) return;
  } else if (ev.lineHexes && ev.lineHexes.length > 0 && casterNode && !isMasterSpark) {
    const endHex = ev.lineHexes[ev.lineHexes.length - 1];
    const endPx = hexToPixel(endHex, STAGE_PROJECTION, state.tiles[hexKey(endHex)]?.elevation ?? 1);
    const start = releasePoint(casterNode) ?? { x: casterNode.baseX, y: casterNode.baseY - 14 };
    const angle = Math.atan2(endPx.y - 14 - start.y, endPx.x - start.x);

    if (isRemiliaCard) {
      // 蕾米莉亚《神枪「冈格尼尔之枪」》：绯红螺旋魔枪贯日 + 红雾异变全屏天象 + 专属哥特雷枪音效！
      soundEngine.playAtStageX('spellcard_gungnir', casterNode.baseX, VIRTUAL_WIDTH);
      ctx.fxBridge.spawnEffect('gungnir_lance', start.x, start.y, {
        paletteKey: 'scarlet_moon',
        angle,
        light: 1.8,
        speedScale: 1.2,
        maxDuration: 1.5,
      });
      ctx.fxBridge.spawnEffect('crimson_mist', VIRTUAL_WIDTH / 2, VIRTUAL_HEIGHT / 2, {
        paletteKey: 'scarlet_moon',
        light: 1.4,
        speedScale: 1.0,
        maxDuration: 2.2,
      });
      ctx.triggerImpactJuice(8.5, 0);

      for (let i = 0; i < ev.lineHexes.length; i += 2) {
        const h = ev.lineHexes[i];
        const px = hexToPixel(h, STAGE_PROJECTION, state.tiles[hexKey(h)]?.elevation ?? 1);
        ctx.fxBridge.spawnEffect('vampiric_claw_burst', px.x, px.y - 10, {
          paletteKey: 'scarlet_moon',
          light: 1.6,
          speedScale: 1.5,
          maxDuration: 0.9,
        });
        if (!await ctx.timeline.play(70)) return;
      }
    } else {
      // 其余直线符卡沿命中路径展开星弹。
      soundEngine.playAtStageX('spellcard_master_spark', casterNode.baseX, VIRTUAL_WIDTH);
      ctx.fxBridge.spawn('spellcard_marisa', start.x, start.y, {
        angle,
        palette: TOUHOU_PALETTES.marisa_starlight,
        light: 1.7,
        maxDuration: 1.5,
      });
      ctx.triggerImpactJuice(8, 0);

      for (let i = 0; i < ev.lineHexes.length; i += 4) {
        for (const h of ev.lineHexes.slice(i, i + 2)) {
          const px = hexToPixel(h, STAGE_PROJECTION, state.tiles[hexKey(h)]?.elevation ?? 1);
          ctx.fxBridge.spawnEffect('star_danmaku_spiral', px.x, px.y - 10, {
            paletteKey: 'marisa_starlight',
            light: 1.55,
            speedScale: 1.45,
            maxDuration: 0.95,
          });
        }
        if (!await ctx.timeline.play(75)) return;
      }
    }
  } else if (casterNode && !isMasterSpark) {
    const isEirinCard = ev.spellCardId === 'eirin_astronomical_entombing';
    if (isEirinCard) {
      // 八意永琳《天文密葬法》：三层浑天星轨秘仪 + 全屏苍蓝流星天幕！
      soundEngine.play('spell_heal', { volume: 1.15 });
      ctx.fxBridge.spawnEffect('lunar_astrolabe_fx', casterNode.baseX, casterNode.baseY - 12, {
        paletteKey: 'order_lunar',
        light: 1.7,
        speedScale: 1.15,
        maxDuration: 1.8,
      });
      ctx.fxBridge.spawnEffect('lunar_astrolabe_fx', VIRTUAL_WIDTH / 2, VIRTUAL_HEIGHT * 0.54, {
        paletteKey: 'frost_cyan',
        light: 1.6,
        speedScale: 1.1,
        maxDuration: 1.8,
      });
      ctx.fxBridge.spawnEffect('shooting_stars', VIRTUAL_WIDTH / 2, VIRTUAL_HEIGHT / 2, {
        paletteKey: 'order_lunar',
        light: 1.4,
        speedScale: 1.0,
        maxDuration: 2.2,
      });
      ctx.triggerImpactJuice(5.8, 0);
    } else {
      // 博丽灵梦《梦想天生》：朱金太极阴阳玉大阵 + 八百万神降全屏圣光！
      soundEngine.play('spell_heal', { volume: 1.15 });
      ctx.fxBridge.spawnEffect('yin_yang_dream', casterNode.baseX, casterNode.baseY - 12, {
        paletteKey: 'reimu_crimson',
        light: 1.72,
        speedScale: 1.15,
        maxDuration: 1.9,
      });
      ctx.fxBridge.spawnEffect('ofuda_seal_ring', VIRTUAL_WIDTH / 2, VIRTUAL_HEIGHT * 0.54, {
        paletteKey: 'shrine_gold',
        light: 1.55,
        speedScale: 1.2,
        maxDuration: 1.7,
      });
      ctx.fxBridge.spawnEffect('god_rays', VIRTUAL_WIDTH / 2, VIRTUAL_HEIGHT / 2, {
        paletteKey: 'reimu_crimson',
        light: 1.4,
        speedScale: 1.0,
        maxDuration: 2.2,
      });
      ctx.triggerImpactJuice(5.5, 0);
    }
  }

  if (heldPose && casterNode) {
    releaseMagic(casterNode);
    if (visibleSpark && !await ctx.timeline.play(245)) return;
  }
  if (!visibleSpark) {
    hitIds.forEach(showHit);
    if (!await ctx.timeline.play(620)) return;
  }
  if (ctx.projectileLayer.destroyed || ctx.getCurrentState() !== state) return;
  if (casterNode?.animState === 'cast' || casterNode?.animState === 'attack') setNodeAnim(casterNode, 'idle');
  for (const uid of hitIds) {
    const n = ctx.unitNodes.get(uid);
    if (n?.animState === 'hit') setNodeAnim(n, 'idle');
  }
}
