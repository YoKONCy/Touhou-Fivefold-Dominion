/**
 * 翠岚灵境 · 自然派系（茨木华扇与 16 种可召请生物）全机制与编队单元测试
 */
import { describe, expect, it } from 'vitest';
import { chooseTacticalAiCommand } from '@ai/tacticalAi';
import {
  checkRangedCapability,
  createBattleState,
  dispatchCombatCommand,
  getUnitOccupiedHexes,
  getUnitReachableMap,
  previewAttack,
} from '@core/combatEngine';
import { hexKey, offsetToAxial } from '@core/hex';
import { computeUnitStats } from '@core/modifiers';
import {
  createReimuVsMarisaBattle,
  PLAYABLE_FACTION_META,
  TOUHOU_CATALOG,
} from '@data/battlePresets';
import { buildShrineNightBattleMap } from '@data/definitions';
import { H4_SUMMON_TEMPLATES } from '@data/h4Spells';
import { getVoxelSpriteSpecForAudit } from '@renderer/sprites/voxel/baker';
import { castSpellAsUnit, flattenAllMapTiles } from './helpers/testUtils';

const townSummons = [
  ['nature_sprite', 'summon_sprite'],
  ['nature_white_wolf', 'summon_wolf'],
  ['nature_wind_ranger', 'summon_elf'],
  ['nature_tiger_spirit', 'summon_white_tiger'],
  ['nature_sky_eagle', 'summon_griffin'],
  ['nature_bai_ze', 'summon_unicorn'],
  ['nature_faerie_spirit', 'summon_faerie_dragon'],
  ['nature_phoenix', 'summon_phoenix'],
] as const;

describe('翠岚灵境 · 自然派系（8 城镇兵种 + 茨木华扇 + 16 召唤生物）', () => {
  it.each(townSummons)('%s 的旧编队与召请应使用同一兵种，再次召请应补充召唤队', (townId, oldId) => {
    const { creatures, spells } = TOUHOU_CATALOG;
    const spell = spells[`nature_${oldId}`];
    expect(spell.summonTemplateId).toBe(townId);
    expect(creatures[oldId]).toBeUndefined();
    expect(H4_SUMMON_TEMPLATES[oldId]).toBe(creatures[townId]);

    const map = buildShrineNightBattleMap();
    flattenAllMapTiles(map.tiles, 1);
    const { state } = createBattleState({
      mapWidth: map.width, mapHeight: map.height, tiles: map.tiles,
      leftSlots: [
        { kind: 'hero', defId: 'hero_kasen', col: 4, row: 10 },
        { kind: 'creature', defId: oldId, count: 3, col: 3, row: 7 },
      ],
      rightSlots: [{ kind: 'creature', defId: 'kedama', count: 20, col: 16, row: 10 }],
      controllers: { left: 'human', right: 'human' },
    }, TOUHOU_CATALOG);
    const caster = Object.values(state.units).find(u => u.kind === 'hero')!;
    const townUnit = Object.values(state.units).find(u => u.defId === townId)!;
    const cast = () => castSpellAsUnit(state, caster, {
      spellId: spell.id, targetHex: offsetToAxial(7, 10),
    }, { ensureKnown: true });
    const summoned = () => Object.values(state.units).filter(u => u.summonKind === 'summoned');

    const first = cast();
    expect(first.ok, first.error).toBe(true);
    expect(summoned()).toHaveLength(1);
    const stack = summoned()[0];
    expect(stack.defId).toBe(townId);
    expect(stack.baseStats).toEqual(townUnit.baseStats);
    expect(stack.abilities).toEqual(townUnit.abilities);
    expect(stack.knownSpellIds).toEqual(townUnit.knownSpellIds);

    const count = stack.count;
    const second = cast();
    expect(second.ok, second.error).toBe(true);
    expect(summoned().map(unit => unit.id)).toEqual([stack.id]);
    expect(stack.count).toBe(count * 2);
    expect(townUnit.count).toBe(3);
  });

  it('应完整注册阵营元数据、茨木华扇、16 种可召请生物及全部 17 款 HD 像素精灵蓝图', () => {
    expect(PLAYABLE_FACTION_META.nature.name).toBe('翠岚灵境');
    expect(PLAYABLE_FACTION_META.nature.heroName).toBe('茨木华扇');

    const kasen = TOUHOU_CATALOG.heroes.hero_kasen;
    expect(kasen).toBeDefined();
    expect(kasen.alignment).toBe('nature');
    expect(kasen.initialSkills.nature_magic).toBe(5);
    expect(kasen.initialSelectedClassId).toBe('beastmaster');
    expect(kasen.signatureSpellCardId).toBe('kasen_dragon_roar');
    expect(TOUHOU_CATALOG.spellCards.kasen_dragon_roar).toBeDefined();

    for (const [id] of townSummons) {
      const def = TOUHOU_CATALOG.creatures[id];
      expect(def, `缺少自然城镇兵种 ${id}`).toBeDefined();
      expect(def.alignment).toBe('nature');
      expect(getVoxelSpriteSpecForAudit(def.voxelBlueprintId), `缺少精灵 ${def.voxelBlueprintId}`).toBeDefined();
    }

    // 校验关键数值与特技规格
    expect(TOUHOU_CATALOG.creatures.nature_bai_ze.baseStats.magicResistance).toBeCloseTo(0.25, 4);
    expect(TOUHOU_CATALOG.creatures.nature_bai_ze.abilities.blindOnHit).toBe(true);
    expect(TOUHOU_CATALOG.creatures.nature_wind_ranger.abilities.ranged).toBe(true);
    expect(TOUHOU_CATALOG.creatures.nature_wind_ranger.abilities.doubleStrike).toBe(true);
    expect(TOUHOU_CATALOG.creatures.nature_wind_ranger.abilities.noObstaclePenalty).toBe(true);
    expect(Boolean(TOUHOU_CATALOG.creatures.nature_wind_ranger.abilities.longRange)).toBe(false);
    expect(TOUHOU_CATALOG.creatures.nature_phoenix.abilities.fireResistant).toBe(true);
    expect(TOUHOU_CATALOG.creatures.nature_phoenix.abilities.flameBreath3).toBe(true);
    expect(TOUHOU_CATALOG.creatures.nature_phoenix.abilities.rebirth).toBe(true);
    expect(Boolean(TOUHOU_CATALOG.creatures.nature_phoenix.abilities.firstStrike)).toBe(false);
    expect(TOUHOU_CATALOG.creatures.nature_faerie_spirit.abilities.magicMirror).toBe(true);

    expect(TOUHOU_CATALOG.creatures.nature_white_wolf.baseStats.attack).toBe(10);
    expect(TOUHOU_CATALOG.creatures.nature_sprite.baseStats).toMatchObject({
      maxHp: 13,
      minDamage: 3,
      maxDamage: 4,
      speed: 11,
      grazeChance: 0.3,
    });
    expect(TOUHOU_CATALOG.creatures.nature_wind_ranger.baseStats).toMatchObject({ maxHp: 29, range: 15 });
    expect(TOUHOU_CATALOG.creatures.nature_tiger_spirit.baseStats).toMatchObject({
      maxHp: 41,
      defense: 14,
      grazeChance: 0.15,
    });
    expect(TOUHOU_CATALOG.creatures.nature_bai_ze.baseStats).toMatchObject({
      defense: 19,
      minDamage: 15,
      maxDamage: 21,
    });
    expect(TOUHOU_CATALOG.creatures.nature_sky_eagle.baseStats).toMatchObject({
      attack: 21,
      defense: 18,
      minDamage: 16,
      maxDamage: 22,
      speed: 10,
    });
    expect(TOUHOU_CATALOG.creatures.nature_phoenix.baseStats).toMatchObject({
      attack: 26,
      minDamage: 34,
      maxDamage: 48,
    });
    expect(TOUHOU_CATALOG.creatures.nature_faerie_spirit.baseStats).toMatchObject({
      attack: 18,
      minDamage: 14,
      maxDamage: 19,
      magicResistance: 0.2,
      speed: 10,
      maxMana: 38,
    });
    expect(TOUHOU_CATALOG.creatures.nature_faerie_spirit.knownSpellIds).toEqual([
      'chaos_confusion',
      'chaos_lightning',
      'chaos_fireball',
      'chaos_fire_ring',
      'chaos_chain_lightning',
    ]);

    // 校验专属召唤生物的命名、属性与蓝图
    expect(TOUHOU_CATALOG.creatures.summon_leprechaun.name).toBe('座敷童子');
    expect(TOUHOU_CATALOG.creatures.summon_satyr.name).toBe('溪谷河童');
    expect(TOUHOU_CATALOG.creatures.summon_waspwort.name).toBe('荆棘妖花');
    expect(TOUHOU_CATALOG.creatures.summon_waspwort.baseStats).toMatchObject({
      defense: 17,
      minDamage: 17,
      maxDamage: 23,
      range: 15,
      maxHp: 65,
      speed: 1,
    });
    expect(TOUHOU_CATALOG.creatures.summon_waspwort.abilities.weaknessOnHit).toBe(true);
    expect(Boolean(TOUHOU_CATALOG.creatures.summon_waspwort.abilities.poisonAttack)).toBe(false);
    expect(TOUHOU_CATALOG.creatures.summon_mantis.name).toBe('大天狗');
    expect(TOUHOU_CATALOG.creatures.summon_mantis.footprint).toBe('1x2');
    expect(TOUHOU_CATALOG.creatures.summon_mantis.baseStats).toMatchObject({
      minDamage: 34,
      maxDamage: 55,
      speed: 12,
    });
    expect(TOUHOU_CATALOG.creatures.summon_mantis.abilities.flying).toBe(true);
    expect(TOUHOU_CATALOG.creatures.summon_mantis.abilities.firstStrike).toBe(true);
    expect(TOUHOU_CATALOG.creatures.summon_mantis.abilities.bindOnHit).toBe(true);
    expect(TOUHOU_CATALOG.creatures.summon_air_elemental.name).toBe('青岚风灵');
    expect(TOUHOU_CATALOG.creatures.summon_air_elemental.abilities.insubstantial).toBe(true);
    expect(TOUHOU_CATALOG.creatures.summon_air_elemental.baseStats).toMatchObject({
      attack: 16,
      defense: 20,
      minDamage: 15,
      maxDamage: 20,
      maxHp: 70,
      speed: 10,
    });
    expect(TOUHOU_CATALOG.creatures.summon_fire_elemental.name).toBe('业火炎灵');
    expect(TOUHOU_CATALOG.creatures.summon_fire_elemental.abilities).toMatchObject({
      ranged: true,
      unlimitedShots: true,
      fireResistant: true,
    });
    expect(Boolean(TOUHOU_CATALOG.creatures.summon_fire_elemental.abilities.fireShield)).toBe(false);
    expect(TOUHOU_CATALOG.creatures.summon_fire_elemental.baseStats).toMatchObject({
      attack: 17,
      minDamage: 14,
      maxDamage: 19,
      speed: 5,
    });
    expect(TOUHOU_CATALOG.creatures.summon_water_elemental.name).toBe('沧澜水灵');
    expect(Boolean(TOUHOU_CATALOG.creatures.summon_water_elemental.abilities.ranged)).toBe(false);
    expect(TOUHOU_CATALOG.creatures.summon_water_elemental.baseStats).toMatchObject({
      attack: 11,
      defense: 15,
      minDamage: 9,
      maxDamage: 11,
      maxHp: 55,
      speed: 6,
      spellPower: 7,
      maxMana: 26,
    });
    expect(TOUHOU_CATALOG.creatures.summon_water_elemental.knownSpellIds).toEqual([
      'order_ice_bolt',
      'order_slow',
      'death_weakness',
      'nature_quicksand',
    ]);
    expect(TOUHOU_CATALOG.creatures.summon_earth_elemental.name).toBe('磐岳岩灵');
    expect(TOUHOU_CATALOG.creatures.summon_earth_elemental.baseStats).toMatchObject({
      attack: 20,
      defense: 23,
      minDamage: 16,
      maxDamage: 22,
      maxHp: 105,
      speed: 3,
      magicResistance: 0.5,
    });

    const expectedBlueprints = [
      'hero_kasen',
      'creature_nature_sprite',
      'creature_nature_white_wolf',
      'creature_nature_tiger_spirit',
      'creature_nature_wind_ranger',
      'creature_nature_sky_eagle',
      'creature_nature_bai_ze',
      'creature_nature_phoenix',
      'creature_nature_faerie_spirit',
      'creature_nature_leprechaun',
      'creature_nature_satyr',
      'creature_nature_waspwort',
      'creature_nature_tengu',
      'creature_nature_air_elem',
      'creature_nature_fire_elem',
      'creature_nature_water_elem',
      'creature_nature_earth_elem',
    ];
    for (const bp of expectedBlueprints) {
      expect(getVoxelSpriteSpecForAudit(bp), `缺少 HD 精灵 ${bp}`).toBeDefined();
    }
  });

  it('炽焰不死鸟应实现直线三格全额穿透火焰吐息与每战一次浴火重生', () => {
    const map = buildShrineNightBattleMap();
    const { state } = createBattleState(
      {
        battleId: 'test_phoenix_breath_and_rebirth',
        seed: 20261128,
        mapWidth: map.width,
        mapHeight: map.height,
        tiles: map.tiles,
        leftSlots: [{ kind: 'creature', defId: 'nature_phoenix', count: 3, col: 4, row: 10 }],
        rightSlots: [
          // 主目标位于 (6, 10)，其身后两格直线依次为 (7, 10) 与 (8, 10)
          { kind: 'creature', defId: 'kedama', count: 30, col: 6, row: 10 },
          { kind: 'creature', defId: 'kedama', count: 30, col: 7, row: 10 },
          { kind: 'creature', defId: 'kedama', count: 30, col: 8, row: 10 },
          // 第 4 格 (9, 10) 不应被三格吐息波及
          { kind: 'creature', defId: 'kedama', count: 30, col: 9, row: 10 },
        ],
        controllers: { left: 'human', right: 'human' },
      },
      TOUHOU_CATALOG,
    );

    const phoenix = Object.values(state.units).find((u) => u.defId === 'nature_phoenix')!;
    const enemies = Object.values(state.units)
      .filter((u) => u.side === 'right')
      .sort((a, b) => a.pos.q - b.pos.q);
    expect(enemies).toHaveLength(4);
    const [e1, e2, e3, e4] = enemies;

    state.activeUnitId = phoenix.id;
    state.turnQueue = [phoenix.id];
    const res = dispatchCombatCommand(
      state,
      { type: 'ATTACK', unitId: phoenix.id, targetId: e1.id },
      TOUHOU_CATALOG,
    );
    expect(res.ok).toBe(true);

    const atkEv = res.events.find((e) => e.type === 'COMBAT_EXCHANGE');
    expect(atkEv && atkEv.type === 'COMBAT_EXCHANGE').toBe(true);
    if (atkEv && atkEv.type === 'COMBAT_EXCHANGE' && atkEv.attackerStrike) {
      const breathHits = (atkEv.attackerStrike.secondaryHits ?? []).filter((h) => h.kind === 'breath');
      expect(breathHits.map((h) => h.targetId)).toEqual([e2.id, e3.id]);
      // 全额穿透火焰吐息：后两格伤害应与主目标处于同等量级（非减半残伤）
      for (const bh of breathHits) {
        expect(bh.damage).toBeGreaterThan(70);
      }
      // 第 4 格单位完全不受影响
      expect(e4.count).toBe(30);
    }

    // 校验每战一次的浴火重生（3 只不死鸟全灭 -> 复活 ceil(3 * 0.5) = 2 只满血；再次全灭则彻底阵亡）
    const { state: s2 } = createBattleState(
      {
        battleId: 'test_phoenix_rebirth',
        seed: 20261129,
        mapWidth: map.width,
        mapHeight: map.height,
        tiles: map.tiles,
        leftSlots: [{ kind: 'creature', defId: 'nature_phoenix', count: 3, col: 4, row: 10 }],
        rightSlots: [{ kind: 'creature', defId: 'crimson_star_dragon', count: 40, col: 7, row: 10 }],
        controllers: { left: 'human', right: 'human' },
      },
      TOUHOU_CATALOG,
    );
    const phx2 = Object.values(s2.units).find((u) => u.defId === 'nature_phoenix')!;
    const dragon = Object.values(s2.units).find((u) => u.defId === 'crimson_star_dragon')!;
    phx2.statusEffects.poisonPower = 25;

    s2.activeUnitId = dragon.id;
    s2.turnQueue = [dragon.id];
    const firstKill = dispatchCombatCommand(
      s2,
      { type: 'ATTACK', unitId: dragon.id, targetId: phx2.id },
      TOUHOU_CATALOG,
    );
    expect(firstKill.ok).toBe(true);
    expect(firstKill.events.some((e) => e.type === 'UNIT_REBORN' && e.unitId === phx2.id && e.rebornCount === 2)).toBe(true);
    expect(phx2.status).toBe('alive');
    expect(phx2.count).toBe(2);
    expect(phx2.currentHp).toBe(computeUnitStats(phx2, s2, TOUHOU_CATALOG).maxHp);
    expect(phx2.statusEffects.rebirthUsed).toBe(true);
    expect(phx2.statusEffects.poisonPower).toBe(0);

    // 第二次全灭不再触发重生
    dragon.hasActedThisRound = false;
    s2.activeUnitId = dragon.id;
    s2.turnQueue = [dragon.id];
    const secondKill = dispatchCombatCommand(
      s2,
      { type: 'ATTACK', unitId: dragon.id, targetId: phx2.id },
      TOUHOU_CATALOG,
    );
    expect(secondKill.ok).toBe(true);
    expect(secondKill.events.some((e) => e.type === 'UNIT_REBORN')).toBe(false);
    expect(phx2.status).toBe('dead');
    expect(phx2.count).toBe(0);
  });

  it('道法灵仙天生折光魔镜应反弹 50% 敌方单体法术，大天狗应触发螳螂风缚定身，圣林白泽应触发致盲且具备 25% 魔抗，风神游侠穿障但不带精准', () => {
    const map = buildShrineNightBattleMap();

    // 1. 道法灵仙天生折光魔镜反射敌方绯想落雷
    const { state: sMirror } = createBattleState(
      {
        battleId: 'test_faerie_mirror',
        seed: 20261130,
        mapWidth: map.width,
        mapHeight: map.height,
        tiles: map.tiles,
        leftSlots: [{ kind: 'hero', defId: 'hero_marisa', col: 3, row: 10 }],
        rightSlots: [{ kind: 'creature', defId: 'nature_faerie_spirit', count: 3, col: 8, row: 10 }],
        controllers: { left: 'human', right: 'human' },
      },
      TOUHOU_CATALOG,
    );
    const marisa = Object.values(sMirror.units).find((u) => u.defId === 'hero_marisa')!;
    const faerie = Object.values(sMirror.units).find((u) => u.defId === 'nature_faerie_spirit')!;
    const marisaHpBefore = marisa.currentHp;
    sMirror.activeUnitId = marisa.id;
    sMirror.turnQueue = [marisa.id];
    const castRes = dispatchCombatCommand(
      sMirror,
      { type: 'CAST_SPELL', unitId: marisa.id, spellId: 'chaos_lightning', targetUnitId: faerie.id },
      TOUHOU_CATALOG,
    );
    expect(castRes.ok).toBe(true);
    expect(marisa.currentHp).toBeLessThan(marisaHpBefore);

    // 2. 大天狗近战命中触发天狗风缚：目标 2 回合内无法移动（仅可留在原地），且攻防下降 20%，大天狗离开后自动解缚
    const { state: sBind } = createBattleState(
      {
        battleId: 'test_tengu_bind',
        seed: 20261131,
        mapWidth: map.width,
        mapHeight: map.height,
        tiles: map.tiles,
        leftSlots: [{ kind: 'creature', defId: 'summon_mantis', count: 2, col: 5, row: 10 }],
        rightSlots: [{ kind: 'creature', defId: 'might_lava_behemoth', count: 5, col: 7, row: 10 }],
        controllers: { left: 'human', right: 'human' },
      },
      TOUHOU_CATALOG,
    );
    const tengu = Object.values(sBind.units).find((u) => u.defId === 'summon_mantis')!;
    const behemoth = Object.values(sBind.units).find((u) => u.defId === 'might_lava_behemoth')!;
    const atkBeforeBind = computeUnitStats(behemoth, sBind, TOUHOU_CATALOG).attack;
    sBind.activeUnitId = tengu.id;
    sBind.turnQueue = [tengu.id, behemoth.id];
    const bindAtk = dispatchCombatCommand(
      sBind,
      { type: 'ATTACK', unitId: tengu.id, targetId: behemoth.id },
      TOUHOU_CATALOG,
    );
    expect(bindAtk.ok).toBe(true);
    expect(behemoth.statusEffects.boundRounds).toBe(2);
    expect(behemoth.statusEffects.boundByUnitId).toBe(tengu.id);
    expect(computeUnitStats(behemoth, sBind, TOUHOU_CATALOG).attack).toBeLessThan(atkBeforeBind);

    // 被风缚时可达表仅含自身锚点，无法移动一步
    const boundReach = getUnitReachableMap(sBind, behemoth, TOUHOU_CATALOG);
    expect(boundReach.costs.size).toBe(1);
    expect(boundReach.costs.has(hexKey(behemoth.pos))).toBe(true);

    // 大天狗主动飞走后，目标立刻解缚恢复移动力
    tengu.hasActedThisRound = false;
    sBind.activeUnitId = tengu.id;
    sBind.turnQueue = [tengu.id, behemoth.id];
    const tenguReach = getUnitReachableMap(sBind, tengu, TOUHOU_CATALOG);
    const farHex = Array.from(tenguReach.costs.keys())
      .map((k) => {
        const [q, r] = k.split(',').map(Number);
        return { q, r };
      })
      .find((h) => Math.abs(h.q - behemoth.pos.q) + Math.abs(h.r - behemoth.pos.r) >= 4)!;
    expect(farHex).toBeDefined();
    const moveAway = dispatchCombatCommand(
      sBind,
      { type: 'MOVE', unitId: tengu.id, to: farHex },
      TOUHOU_CATALOG,
    );
    expect(moveAway.ok, `大天狗脱离移动失败: ${moveAway.error}`).toBe(true);
    expect(behemoth.statusEffects.boundRounds).toBe(0);
    expect(getUnitReachableMap(sBind, behemoth, TOUHOU_CATALOG).costs.size).toBeGreaterThan(1);

    // 3. 圣林白泽近战命中可触发圣光致盲（多次种子采样确保稳定触发）
    let blindedTriggered = false;
    for (let seed = 1; seed <= 20; seed++) {
      const { state: sBlind } = createBattleState(
        {
          battleId: `test_baize_blind_${seed}`,
          seed: 7000 + seed,
          mapWidth: map.width,
          mapHeight: map.height,
          tiles: map.tiles,
          leftSlots: [{ kind: 'creature', defId: 'nature_bai_ze', count: 4, col: 5, row: 10 }],
          rightSlots: [{ kind: 'creature', defId: 'might_lava_behemoth', count: 5, col: 7, row: 10 }],
          controllers: { left: 'human', right: 'human' },
        },
        TOUHOU_CATALOG,
      );
      const baize = Object.values(sBlind.units).find((u) => u.defId === 'nature_bai_ze')!;
      const tgt = Object.values(sBlind.units).find((u) => u.defId === 'might_lava_behemoth')!;
      sBlind.activeUnitId = baize.id;
      sBlind.turnQueue = [baize.id];
      dispatchCombatCommand(sBlind, { type: 'ATTACK', unitId: baize.id, targetId: tgt.id }, TOUHOU_CATALOG);
      if ((tgt.statusEffects.blindRounds ?? 0) > 0) {
        blindedTriggered = true;
        break;
      }
    }
    expect(blindedTriggered).toBe(true);

    // 4. 风神游侠穿障射击在 15 格内为全伤，16 格开始减半。
    const { state: sRanger } = createBattleState(
      {
        battleId: 'test_wind_ranger_range',
        seed: 20261132,
        mapWidth: map.width,
        mapHeight: map.height,
        tiles: map.tiles,
        leftSlots: [{ kind: 'creature', defId: 'nature_wind_ranger', count: 10, col: 2, row: 10 }],
        rightSlots: [{ kind: 'creature', defId: 'kedama', count: 20, col: 17, row: 10 }],
        controllers: { left: 'human', right: 'human' },
      },
      TOUHOU_CATALOG,
    );
    const ranger = Object.values(sRanger.units).find((u) => u.defId === 'nature_wind_ranger')!;
    const farKedama = Object.values(sRanger.units).find((u) => u.defId === 'kedama')!;
    expect(checkRangedCapability(sRanger, ranger, farKedama, TOUHOU_CATALOG)).toMatchObject({
      canRanged: true, distance: 15, penaltyTier: 'full', rangePenalty: 1,
    });
    farKedama.pos = offsetToAxial(18, 10);
    const rangedCap = checkRangedCapability(sRanger, ranger, farKedama, TOUHOU_CATALOG);
    expect(rangedCap.canRanged).toBe(true);
    expect(rangedCap.penaltyTier).toBe('half');
    expect(rangedCap.rangePenalty).toBeCloseTo(0.5, 4);
  });

  it('翠岚灵境 A/B 双阵左右满编落位零重叠、覆盖全部 8 城镇兵种，且 AI 完整对局收敛', () => {
    const seenNatureIds = new Set<string>();
    for (const variant of ['A', 'B'] as const) {
      for (const [leftFaction, rightFaction] of [
        ['nature', 'might'],
        ['life', 'nature'],
      ] as const) {
        const { state } = createReimuVsMarisaBattle({
          mode: 'vs_ai',
          leftFaction,
          rightFaction,
          lineupVariant: variant,
          seed: 20261201 + (variant === 'A' ? 1 : 2),
        });

        const occ = new Set<string>();
        const units = Object.values(state.units);
        expect(units.length).toBe(14);
        for (const u of units) {
          if (u.alignment === 'nature' && u.kind === 'creature') {
            seenNatureIds.add(u.defId);
          }
          for (const h of getUnitOccupiedHexes(u)) {
            const k = hexKey(h);
            expect(state.tiles[k], `${u.name} 越界`).toBeDefined();
            expect(occ.has(k), `${u.name} 落位重叠 ${k}`).toBe(false);
            occ.add(k);
          }
        }
      }
    }

    expect(seenNatureIds.size).toBe(8);

    // 自然 A/B 阵各自运行完整 AI 对局，应干净分出胜负
    for (const [variant, opp] of [
      ['A', 'might'],
      ['B', 'death'],
    ] as const) {
      const { state } = createReimuVsMarisaBattle({
        mode: 'vs_ai',
        leftFaction: 'nature',
        rightFaction: opp,
        lineupVariant: variant,
        seed: 20261210 + (variant === 'A' ? 1 : 2),
      });
      state.controllers.left = 'ai';
      state.controllers.right = 'ai';

      let steps = 0;
      while (state.phase === 'active' && steps < 420) {
        const cmd = chooseTacticalAiCommand(state, TOUHOU_CATALOG, { difficulty: 'master' });
        expect(cmd, `自然${variant} vs ${opp} 第 ${steps} 步 AI 无可执行指令`).not.toBeNull();
        if (!cmd) break;
        const res = dispatchCombatCommand(state, cmd, TOUHOU_CATALOG);
        expect(res.ok, `自然${variant} vs ${opp} 第 ${steps} 步 AI 指令失败：${res.error}`).toBe(true);
        steps += 1;
      }
      expect(state.phase, `自然${variant} vs ${opp} 对局未收敛`).toBe('finished');
    }
  });

  it('翠岚灵境 C 阵应完整上阵茨木华扇与全部八大式神召唤物（左右两翼均零重叠合法落地且 AI 收敛）', () => {
    const expectedSummonIds = [
      'summon_leprechaun',
      'summon_satyr',
      'summon_air_elemental',
      'summon_fire_elemental',
      'summon_earth_elemental',
      'summon_water_elemental',
      'summon_waspwort',
      'summon_mantis',
    ];

    for (const [leftFaction, rightFaction] of [
      ['nature', 'might'],
      ['life', 'nature'],
    ] as const) {
      const { state } = createReimuVsMarisaBattle({
        mode: 'vs_ai',
        leftFaction,
        rightFaction,
        lineupVariant: 'C',
        seed: 20261230 + (leftFaction === 'nature' ? 1 : 2),
      });

      const occ = new Set<string>();
      const units = Object.values(state.units);
      // 自然方为「茨木华扇 + 8 大召唤物」共 9 支单位，非自然方沿用 B 阵 7 支单位，合计 16 支
      expect(units).toHaveLength(16);

      const natureSide = leftFaction === 'nature' ? 'left' : 'right';
      const natureCreatures = units.filter((u) => u.side === natureSide && u.kind === 'creature');
      expect(natureCreatures.map((u) => u.defId).sort()).toEqual([...expectedSummonIds].sort());

      for (const u of units) {
        for (const h of getUnitOccupiedHexes(u)) {
          const k = hexKey(h);
          const tile = state.tiles[k];
          expect(tile, `${u.name} 占位 ${k} 越界`).toBeDefined();
          if (!u.abilities.flying) {
            expect(tile.blocksGround, `地面单位 ${u.name} 落在不可通行地块 ${k}`).toBe(false);
          }
          expect(occ.has(k), `${u.name} 占位重叠 ${k}`).toBe(false);
          occ.add(k);
        }
      }
    }

    const { state: aiBattle } = createReimuVsMarisaBattle({
      mode: 'vs_ai',
      leftFaction: 'nature',
      rightFaction: 'death',
      lineupVariant: 'C',
      seed: 20261239,
    });
    aiBattle.controllers.left = 'ai';
    aiBattle.controllers.right = 'ai';
    let steps = 0;
    while (aiBattle.phase === 'active' && steps < 480) {
      const cmd = chooseTacticalAiCommand(aiBattle, TOUHOU_CATALOG, { difficulty: 'master' });
      expect(cmd, `自然C阵 第 ${steps} 步 AI 无可执行指令`).not.toBeNull();
      if (!cmd) break;
      const res = dispatchCombatCommand(aiBattle, cmd, TOUHOU_CATALOG);
      expect(res.ok, `自然C阵 第 ${steps} 步 AI 失败：${res.error}`).toBe(true);
      steps += 1;
    }
    expect(aiBattle.phase).toBe('finished');
  });

  it('四大元素、荆棘妖花虚弱攻击与大天狗 1x2 占位实战机制应全部精准生效', () => {
    const map = buildShrineNightBattleMap();
    const { state } = createBattleState(
      {
        battleId: 'test_summon_balance_rework',
        seed: 20261301,
        mapWidth: map.width,
        mapHeight: map.height,
        tiles: map.tiles,
        leftSlots: [
          { kind: 'creature', defId: 'summon_fire_elemental', count: 5, col: 3, row: 10 },
          { kind: 'creature', defId: 'summon_waspwort', count: 5, col: 4, row: 8 },
          { kind: 'creature', defId: 'summon_water_elemental', count: 5, col: 5, row: 11 },
          { kind: 'creature', defId: 'summon_mantis', count: 2, col: 2, row: 7 },
        ],
        rightSlots: [
          { kind: 'creature', defId: 'summon_air_elemental', count: 5, col: 8, row: 10 },
          { kind: 'creature', defId: 'might_berserker', count: 10, col: 8, row: 8 },
          { kind: 'creature', defId: 'exorcist_blade', count: 10, col: 9, row: 11 },
        ],
        controllers: { left: 'human', right: 'human' },
      },
      TOUHOU_CATALOG,
    );

    const fireElem = Object.values(state.units).find((u) => u.defId === 'summon_fire_elemental')!;
    const waspwort = Object.values(state.units).find((u) => u.defId === 'summon_waspwort')!;
    const waterElem = Object.values(state.units).find((u) => u.defId === 'summon_water_elemental')!;
    const tengu = Object.values(state.units).find((u) => u.defId === 'summon_mantis')!;
    const airElem = Object.values(state.units).find((u) => u.defId === 'summon_air_elemental')!;
    const berserker = Object.values(state.units).find((u) => u.defId === 'might_berserker')!;
    const blade = Object.values(state.units).find((u) => u.defId === 'exorcist_blade')!;

    // 1. 大天狗为 1×2 仅占 2 格
    expect(getUnitOccupiedHexes(tengu)).toHaveLength(2);

    // 2. 火元素：可远程攻击且无限弹药，近战不再触发烈焰护盾反伤
    expect(checkRangedCapability(state, fireElem, blade, TOUHOU_CATALOG).canRanged).toBe(true);
    const fireAtkPrev = previewAttack(state, fireElem.id, blade.id, TOUHOU_CATALOG);
    expect(fireAtkPrev.valid).toBe(true);
    expect(fireAtkPrev.isRanged).toBe(true);
    state.activeUnitId = fireElem.id;
    state.turnQueue = [fireElem.id];
    const fireShot = dispatchCombatCommand(
      state,
      { type: 'ATTACK', unitId: fireElem.id, targetId: blade.id },
      TOUHOU_CATALOG,
    );
    expect(fireShot.ok).toBe(true);
    expect(fireElem.ammo).toBe(0); // 无限弹药保持不耗尽状态
    const bladeVsFire = previewAttack(state, blade.id, fireElem.id, TOUHOU_CATALOG, undefined, true);
    expect(bladeVsFire.notes).not.toContain('敌方烈焰反伤!');

    // 3. 风元素：自带虚无体质，承受物理攻击时提示双防 +100%
    const fireVsAir = previewAttack(state, fireElem.id, airElem.id, TOUHOU_CATALOG);
    expect(fireVsAir.notes).toContain('敌方虚无体质(双防+100%)');

    // 4. 水元素：无远程能力、26 MP、7 法强，冰瀑单发威力高于旧版且具备迟缓/虚弱法术
    expect(checkRangedCapability(state, waterElem, blade, TOUHOU_CATALOG).canRanged).toBe(false);
    expect(waterElem.mana).toBe(26);
    blade.baseStats.magicResistance = 0;
    blade.baseStats.grazeChance = 0;
    const hpBeforeIce = (blade.count - 1) * blade.baseStats.maxHp + blade.currentHp;
    state.activeUnitId = waterElem.id;
    state.turnQueue = [waterElem.id];
    const iceRes = dispatchCombatCommand(
      state,
      { type: 'CAST_SPELL', unitId: waterElem.id, spellId: 'order_ice_bolt', targetUnitId: blade.id },
      TOUHOU_CATALOG,
    );
    expect(iceRes.ok).toBe(true);
    const hpAfterIce = (blade.count - 1) * blade.baseStats.maxHp + blade.currentHp;
    // T3(0.38) + 7*0.03 = 0.59 * 30 = 17.7/只，5只 ≈ 88~89 伤（明显高于旧版 spellPower=2 的 ~66）
    expect(hpBeforeIce - hpAfterIce).toBeGreaterThanOrEqual(80);
    state.activeUnitId = waterElem.id;
    waterElem.hasActedThisRound = false;
    expect(
      dispatchCombatCommand(
        state,
        { type: 'CAST_SPELL', unitId: waterElem.id, spellId: 'order_slow', targetUnitId: blade.id },
        TOUHOU_CATALOG,
      ).ok,
    ).toBe(true);
    state.activeUnitId = waterElem.id;
    waterElem.hasActedThisRound = false;
    expect(
      dispatchCombatCommand(
        state,
        { type: 'CAST_SPELL', unitId: waterElem.id, spellId: 'death_weakness', targetUnitId: blade.id },
        TOUHOU_CATALOG,
      ).ok,
    ).toBe(true);

    // 5. 荆棘妖花：远程攻击不再触发毒伤，改为必定附加 4 回合「虚弱」使活体敌军伤害 -25%（元素不受影响）
    const berserkerBeforeMin = computeUnitStats(berserker, state, TOUHOU_CATALOG).minDamage;
    const waspPrev = previewAttack(state, waspwort.id, berserker.id, TOUHOU_CATALOG);
    expect(waspPrev.notes).toContain('虚弱攻击(4回伤害-25%)');
    state.activeUnitId = waspwort.id;
    state.turnQueue = [waspwort.id, airElem.id];
    const waspAtk = dispatchCombatCommand(
      state,
      { type: 'ATTACK', unitId: waspwort.id, targetId: berserker.id },
      TOUHOU_CATALOG,
    );
    expect(waspAtk.ok).toBe(true);
    expect(berserker.statusEffects.poisonPower ?? 0).toBe(0);
    const weakMod = berserker.modifiers.find((m) => m.spellId === 'ability:weakness');
    expect(weakMod).toBeDefined();
    expect(weakMod!.remainingRounds).toBe(4);
    expect(computeUnitStats(berserker, state, TOUHOU_CATALOG).minDamage).toBeLessThan(berserkerBeforeMin);

    // 非活体元素免疫虚弱攻击
    state.activeUnitId = waspwort.id;
    waspwort.hasActedThisRound = false;
    expect(
      dispatchCombatCommand(
        state,
        { type: 'ATTACK', unitId: waspwort.id, targetId: airElem.id },
        TOUHOU_CATALOG,
      ).ok,
    ).toBe(true);
    expect(airElem.modifiers.some((m) => m.spellId === 'ability:weakness')).toBe(false);
  });
});
