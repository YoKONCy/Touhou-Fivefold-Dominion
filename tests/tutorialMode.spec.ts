/**
 * 独立「新手教程模式」关卡数据合法性、高台/等阶/蓝条目标追踪与三模式隔离性单元测试
 */

import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  extractDeploymentPlacementsFromState,
  getEffectiveSpellRange,
  getUnitOccupiedHexes,
  validateAndApplyDeploymentSlots,
} from '@core/combatEngine';
import { hexKey, offsetToAxial } from '@core/hex';
import { TOUHOU_CATALOG } from '@data/battlePresets';
import { buildShrineNightBattleMap, SHRINE_FIELD_PROJECTION } from '@data/definitions';
import {
  createTutorialBattle,
  TUTORIAL_LESSONS,
} from '@data/tutorialLessons';
import { useBattleStore } from '@ui/battleStore';

describe('独立新手教程模式', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    setActivePinia(createPinia());
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  it('全部 3 堂演武课的敌我初始站位均合法、避开障碍、零重叠，且第叁课覆盖 I~IV 全等阶并空出高台供抢占', () => {
    const map = buildShrineNightBattleMap();

    for (const lesson of TUTORIAL_LESSONS) {
      const created = createTutorialBattle(lesson.id);
      const units = Object.values(created.state.units);
      expect(units.length).toBe(lesson.leftSlots.length + lesson.rightSlots.length);

      const occupied = new Set<string>();
      for (const u of units) {
        const cells = getUnitOccupiedHexes(u);
        for (const c of cells) {
          const k = hexKey(c);
          const tile = created.state.tiles[k];
          expect(tile, `${lesson.id} 单位 ${u.name} 落于地图外 ${k}`).toBeDefined();
          expect(tile.blocksGround, `${lesson.id} 单位 ${u.name} 落于障碍格 ${k}`).toBe(false);
          expect(occupied.has(k), `${lesson.id} 单位 ${u.name} 在 ${k} 发生占位重叠`).toBe(false);
          occupied.add(k);
        }
      }

      if (lesson.manualDeployment) {
        const placements = lesson.leftSlots.map((slot, slotIndex) => {
          const axial = offsetToAxial(slot.col, slot.row);
          return { slotIndex, q: axial.q, r: axial.r };
        });
        const checked = validateAndApplyDeploymentSlots({
          tiles: map.tiles,
          defaultSlots: lesson.leftSlots,
          placements,
          side: 'left',
          catalog: TOUHOU_CATALOG,
          projection: SHRINE_FIELD_PROJECTION,
        });
        expect(checked.ok, `${lesson.id} 红方教学布阵校验失败: ${checked.reason ?? ''}`).toBe(true);

        // 校验第叁课红方包含完整 I / II / III / IV 阶兵种，且前沿高台 (4, 10) 空置可部署
        const tiers = new Set(
          lesson.leftSlots
            .filter((s) => s.kind === 'creature')
            .map((s) => TOUHOU_CATALOG.creatures[s.defId]?.tier),
        );
        expect(tiers).toEqual(new Set([1, 2, 3, 4]));
        const highlandKey = hexKey(offsetToAxial(4, 10));
        expect(map.tiles[highlandKey]?.terrain).toBe('highland');
        expect(occupied.has(highlandKey)).toBe(false);
      }
    }
  });

  it('第壹课实时追踪查看单位等级档案、走位/等待与远程射击，且与常规三模式配置完全隔离', async () => {
    const store = useBattleStore();
    store.leftFaction = 'might';
    store.rightFaction = 'order';
    store.aiDifficulty = 'master';

    store.startTutorialLesson('basics');
    expect(store.activeScreen).toBe('battle');
    expect(store.mode).toBe('tutorial');
    expect(store.isTutorialMode).toBe(true);
    expect(store.isDeploying).toBe(false);

    const anyUnit = Object.values(store.battleState.units)[0];
    store.openUnitDetail(anyUnit.id, { x: 300, y: 200 });
    expect(store.tutorialCompletedObjectives).toContain('inspected_unit');
    store.closeUnitDetail();

    const leftUnit = Object.values(store.battleState.units).find((u) => u.side === 'left' && u.status === 'alive')!;
    store.battleState.activeUnitId = leftUnit.id;
    store.stateVersion += 1;
    store.waitTurn();
    await Promise.resolve();
    expect(store.tutorialCompletedObjectives).toContain('moved_or_waited');

    const archer = Object.values(store.battleState.units).find((u) => u.side === 'left' && u.defId === 'ofuda_archer')!;
    const enemy = Object.values(store.battleState.units).find((u) => u.side === 'right' && u.status === 'alive')!;
    store.battleState.activeUnitId = archer.id;
    store.stateVersion += 1;
    store.handleClickHex(enemy.pos);
    await Promise.resolve();
    expect(store.tutorialCompletedObjectives).toContain('attacked_enemy');

    // 在教程中点击无参 restartBattle 应重修本课而非切回单机
    store.restartBattle();
    expect(store.mode).toBe('tutorial');
    expect(store.tutorialCompletedObjectives).toHaveLength(0);

    // 返回首页后不破坏玩家常规三模式的阵营与难度设置
    store.returnToHome();
    expect(store.activeScreen).toBe('home');
    expect(store.mode).toBe('vs_ai');
    expect(store.leftFaction).toBe('might');
    expect(store.rightFaction).toBe('order');
    expect(store.aiDifficulty).toBe('master');
  });

  it('第贰课精准追踪登上灵脉高台（施法距离 +50%）、耗蓝施法、饮药与宣言符卡【梦想天生】', async () => {
    const store = useBattleStore();
    store.startTutorialLesson('hero_magic');

    const reimu = Object.values(store.battleState.units).find((u) => u.side === 'left' && u.kind === 'hero')!;
    const maiden = Object.values(store.battleState.units).find((u) => u.side === 'left' && u.defId === 'prayer_maiden')!;
    expect(reimu.spellCardCharge).toBe(100);
    // 确认 III 阶净邪巫女也携带蓝条 MP
    expect(maiden.mana).toBeGreaterThan(0);

    const blessSpellId = reimu.knownSpellIds.find(
      (id) => TOUHOU_CATALOG.spells[id]?.targetType === 'ally_unit' && (TOUHOU_CATALOG.spells[id]?.range ?? 0) > 0,
    );
    expect(blessSpellId).toBeDefined();
    const blessSpell = TOUHOU_CATALOG.spells[blessSpellId!];
    const groundSpellRange = getEffectiveSpellRange(store.battleState, reimu, blessSpell);

    // 1. 博丽灵梦从 (3, 10) 一步登上 (4, 10) 灵脉高台 → 勾亮 climbed_highland 且施法距离 +50%
    const highlandHex = offsetToAxial(4, 10);
    store.battleState.activeUnitId = reimu.id;
    store.stateVersion += 1;
    store.handleClickHex(highlandHex);
    await Promise.resolve();
    expect(store.tutorialCompletedObjectives).toContain('climbed_highland');
    const reimuAfterMove = store.battleState.units[reimu.id];
    const highlandSpellRange = getEffectiveSpellRange(store.battleState, reimuAfterMove, blessSpell);
    expect(highlandSpellRange).toBe(Math.round(groundSpellRange * 1.5));

    // 2. 饮用腰带秘药（不消耗行动权）
    store.battleState.activeUnitId = reimu.id;
    store.stateVersion += 1;
    store.usePotion(reimuAfterMove.potions[0].potionId);
    await Promise.resolve();
    expect(store.tutorialCompletedObjectives).toContain('used_potion');

    // 3. 消耗蓝条施放生命系法术
    const manaBeforeCast = store.battleState.units[reimu.id].mana ?? 0;
    store.battleState.activeUnitId = reimu.id;
    store.stateVersion += 1;
    store.selectSpell(blessSpellId!);
    store.handleClickHex(store.battleState.units[reimu.id].pos);
    await Promise.resolve();
    expect(store.tutorialCompletedObjectives).toContain('cast_spell');
    expect(store.battleState.units[reimu.id].mana ?? 0).toBeLessThan(manaBeforeCast);

    // 4. 宣言专属符卡【梦想天生】
    store.battleState.activeUnitId = reimu.id;
    store.battleState.pendingPostSpellActionUnitId = undefined;
    store.stateVersion += 1;
    store.triggerSpellCard();
    await Promise.resolve();
    expect(store.tutorialCompletedObjectives).toContain('declared_spell_card');
  });

  it('第叁课自动进入红方布阵态，追踪将部队部署上灵脉高台与查看英雄技能，并保留自定义阵型开战', () => {
    const store = useBattleStore();
    store.startTutorialLesson('deployment_class');

    expect(store.isTutorialMode).toBe(true);
    expect(store.deploymentSide).toBe('left');
    expect(Object.values(store.battleState.units)).toHaveLength(5);

    // 1. 将御札弓手部署至红方布阵区前沿的 (4, 10) 灵脉高台，触发 deployed_on_highland
    const archer = Object.values(store.battleState.units).find((u) => u.defId === 'ofuda_archer')!;
    const highlandHex = offsetToAxial(4, 10);
    store.handleClickHex(archer.pos);
    store.handleClickHex(highlandHex);
    expect(store.tutorialCompletedObjectives).toContain('deployed_on_highland');

    // 2. 查看英雄档案，记录预设技能
    const hero = Object.values(store.battleState.units).find((u) => u.kind === 'hero')!;
    const initialSkills = { ...hero.skills };
    const initialSubSkills = { ...hero.subSkills };
    store.openDeploymentHeroDetail();
    expect(store.tutorialCompletedObjectives).toContain('inspected_hero');

    const expectedPlacements = extractDeploymentPlacementsFromState(store.battleState, 'left');

    // 3. 确认布阵开战，校验高台站位与预设技能正确带入至实战棋盘
    store.confirmDeployment();
    expect(store.isDeploying).toBe(false);
    expect(store.mode).toBe('tutorial');
    expect(extractDeploymentPlacementsFromState(store.battleState, 'left')).toEqual(expectedPlacements);
    const liveHero = Object.values(store.battleState.units).find((u) => u.side === 'left' && u.kind === 'hero')!;
    expect(liveHero.skills).toEqual(initialSkills);
    expect(liveHero.subSkills).toEqual(initialSubSkills);
  });
});
