/**
 * 客户端联机通信层、战前暗摆位布阵、确定性状态指纹、定序指令队列与断线重连重演完整单测
 * 通过 LocalLoopbackRoomHub 模拟 Go 服务端协议，双客户端端到端全链路验证。
 */

import { describe, expect, it } from 'vitest';
import {
  canDeployFootprintAt,
  canSwapDeployedUnits,
  dispatchCombatCommand,
  extractDeploymentPlacementsFromState,
  extractHeroBuildFromState,
  getDeploymentZoneHexKeys,
  selectHeroAdvancedClass,
  validateAndApplyDeploymentSlots,
} from '@core/combatEngine';
import { hexKey, offsetToAxial } from '@core/hex';
import { resolveEligibleAdvancedClasses } from '@core/modifiers';
import { battlefieldViewer } from '@core/spells/orderTech';
import type { BattleState, CombatCommand, SideId } from '@core/types';
import {
  buildFactionArmySlots,
  createOnlineDeploymentPreviewBattle,
  createOnlineMatchBattle,
  TOUHOU_CATALOG,
  type LineupVariant,
  type PlayableFactionId,
} from '@data/battlePresets';
import { buildShrineNightBattleMap, SHRINE_FIELD_PROJECTION } from '@data/definitions';
import {
  computeBattleStateHash,
  LocalLoopbackRoomHub,
  normalizeServerUrl,
  OnlineSessionClient,
  OrderedCommandBuffer,
  replayOnlineHistory,
  type DesyncReport,
  type OnlineDeploymentDraft,
  type OnlineMatchConfig,
  type SequencedCommand,
} from '@net/index';

/** 辅助：创建一个带完整本地战局状态、布阵预览状态与指令队列的轻量联机客户端节点 */
function createTestPeer(hub: LocalLoopbackRoomHub) {
  let latestTransport = hub.createTransport();
  const client = new OnlineSessionClient({
    transportFactory: () => {
      latestTransport = hub.createTransport();
      return latestTransport;
    },
    enablePersistence: false,
    heartbeatIntervalMs: 0,
    maxAutoReconnectAttempts: 0,
  });

  const buffer = new OrderedCommandBuffer();
  let deployState: BattleState | null = null;
  let deployDraft: OnlineDeploymentDraft | null = null;
  let state: BattleState | null = null;
  let matchConfig: OnlineMatchConfig | null = null;
  let localSide: SideId | null = null;
  const desyncEvents: DesyncReport[] = [];
  const errors: Array<{ code: string; message: string }> = [];

  function drain(): void {
    if (!state) return;
    while (true) {
      const next = buffer.shiftNext();
      if (!next) break;
      const res = dispatchCombatCommand(state, next.command, TOUHOU_CATALOG);
      expect(res.ok, `第 #${next.seq} 步指令执行应成功: ${res.error ?? ''}`).toBe(true);
      buffer.markApplied(next.seq);
      client.setLastAppliedSeq(next.seq);
      client.reportStateHash(next.seq, computeBattleStateHash(state));
    }
  }

  client.setCallbacks({
    onDeploymentStarted: (draft, side) => {
      deployDraft = draft;
      localSide = side;
      state = null;
      buffer.reset(0);
      deployState = createOnlineDeploymentPreviewBattle(draft, side).state;
    },
    onMatchStarted: (cfg, side) => {
      matchConfig = cfg;
      localSide = side;
      deployDraft = null;
      deployState = null;
      buffer.reset(0);
      state = createOnlineMatchBattle(cfg, side).state;
      client.setLastAppliedSeq(0);
      client.reportStateHash(0, computeBattleStateHash(state));
    },
    onCommandBroadcast: (entry) => {
      if (buffer.push(entry) === 'queued') {
        drain();
      }
    },
    onSyncSnapshot: (cfg, side, history) => {
      matchConfig = cfg;
      localSide = side;
      const replay = replayOnlineHistory(cfg, side, history);
      expect(replay.ok, `断线重演应成功: ${replay.error ?? ''}`).toBe(true);
      state = replay.state;
      buffer.reset(replay.appliedSeq);
      client.setLastAppliedSeq(replay.appliedSeq);
      client.reportStateHash(replay.appliedSeq, replay.stateHash);
      drain();
    },
    onDesyncDetected: (report) => {
      desyncEvents.push(report);
    },
    onServerError: (code, message) => {
      errors.push({ code, message });
    },
  });

  function submitCurrentDeployment(): void {
    if (!deployState || !localSide) {
      throw new Error('当前不处于布阵状态');
    }
    const placements = extractDeploymentPlacementsFromState(deployState, localSide);
    const heroBuild = extractHeroBuildFromState(deployState, localSide);
    client.submitDeployment(placements, heroBuild);
  }

  return {
    client,
    buffer,
    getDeployState: () => deployState,
    getDeployDraft: () => deployDraft,
    getState: () => state,
    getMatchConfig: () => matchConfig,
    getLocalSide: () => localSide,
    getTransport: () => latestTransport,
    submitCurrentDeployment,
    desyncEvents,
    errors,
  };
}

describe('客户端联机协议、战前战术布阵、双端同步与断线重连重演', () => {
  it('全部 6 阵营 × A/B/C × 左右双侧（36 套预设阵型）均 100% 落在对称布阵区内且无重叠', () => {
    const map = buildShrineNightBattleMap();
    const factions: PlayableFactionId[] = ['life', 'order', 'chaos', 'death', 'might', 'nature'];
    const variants: LineupVariant[] = ['A', 'B', 'C'];
    const sides: SideId[] = ['left', 'right'];

    for (const faction of factions) {
      for (const variant of variants) {
        for (const side of sides) {
          const defaultSlots = buildFactionArmySlots(faction, side, variant);
          const placements = defaultSlots.map((slot, slotIndex) => {
            const axial = offsetToAxial(slot.col, slot.row);
            return { slotIndex, q: axial.q, r: axial.r };
          });
          const checked = validateAndApplyDeploymentSlots({
            tiles: map.tiles,
            defaultSlots,
            placements,
            side,
            catalog: TOUHOU_CATALOG,
            projection: SHRINE_FIELD_PROJECTION,
          });
          expect(
            checked.ok,
            `${faction}-${variant}-${side} 默认阵型应全部合法：${checked.reason ?? ''}`,
          ).toBe(true);
        }
      }
    }
  });

  it('单单位落位校验应拦截敌方半场/障碍地形/重叠，并支持双友军原子互换', () => {
    const draft: OnlineDeploymentDraft = {
      roomCode: '123456',
      balancePreset: 'equilibris_tuned',
      left: { faction: 'life', lineup: 'A', nickname: '灵梦' },
      right: { faction: 'chaos', lineup: 'A', nickname: '魔理沙' },
    };
    const preview = createOnlineDeploymentPreviewBattle(draft, 'left').state;
    const zoneKeys = getDeploymentZoneHexKeys(preview.tiles, 'left', SHRINE_FIELD_PROJECTION);
    const units = Object.values(preview.units);

    // 暗摆位预览战场只存在己方 7 支部队，绝不暴露对手
    expect(units).toHaveLength(7);
    expect(units.every((u) => u.side === 'left')).toBe(true);

    const hero = units.find((u) => u.kind === 'hero')!;
    const archer = units.find((u) => u.defId === 'ofuda_archer')!;
    const komainu = units.find((u) => u.footprint === '2x2')!;

    // 1. 合法互换：英雄 (1x1) 与御札弓手 (1x1)
    const swapOk = canSwapDeployedUnits(preview, hero, archer, zoneKeys);
    expect(swapOk.ok).toBe(true);

    // 2. 拒绝部署到敌方半场（如 col=22, row=13）
    const enemyHex = offsetToAxial(22, 13);
    const outOfZone = canDeployFootprintAt(preview, enemyHex, hero.footprint, zoneKeys, new Set([hero.id]));
    expect(outOfZone.ok).toBe(false);

    // 3. 拒绝部署到被友军占据的地格
    const occupied = canDeployFootprintAt(preview, archer.pos, hero.footprint, zoneKeys, new Set([hero.id]));
    expect(occupied.ok).toBe(false);

    // 4. 校验 2x2 单位在合法空地可部署，且在岩石/水域（blocksGround=true）不可部署
    const blockedTile = Object.values(preview.tiles).find((t) => t.blocksGround)!;
    const onRock = canDeployFootprintAt(preview, blockedTile, komainu.footprint, zoneKeys, new Set([komainu.id]));
    expect(onRock.ok).toBe(false);
  });

  it('双端视角隔离但确定性战局指纹严格一致', () => {
    const config: OnlineMatchConfig = {
      roomCode: '482910',
      matchId: 'match_1',
      seed: 20261202,
      balancePreset: 'equilibris_tuned',
      left: { faction: 'order', lineup: 'C' },
      right: { faction: 'death', lineup: 'C' },
    };
    const leftView = createOnlineMatchBattle(config, 'left').state;
    const rightView = createOnlineMatchBattle(config, 'right').state;

    // 阵营A 仅控制 left，阵营B 仅控制 right，双方视角互不泄露隐蔽信息
    expect(leftView.controllers).toEqual({ left: 'human', right: 'remote' });
    expect(rightView.controllers).toEqual({ left: 'remote', right: 'human' });
    expect(battlefieldViewer(leftView)).toBe('left');
    expect(battlefieldViewer(rightView)).toBe('right');

    // 尽管 controllers 与视角相反，状态校验指纹必须逐字节一致
    expect(computeBattleStateHash(leftView)).toBe(computeBattleStateHash(rightView));
  });

  it('有序指令队列应严格按 seq 连续出队并自动去重与识别缺口', () => {
    const buf = new OrderedCommandBuffer();
    const mk = (seq: number): SequencedCommand => ({
      seq,
      side: 'left',
      command: { type: 'WAIT', unitId: 'u_1' },
    });

    expect(buf.push(mk(2))).toBe('queued');
    expect(buf.hasGap()).toBe(true);
    expect(buf.shiftNext()).toBeNull();

    expect(buf.push(mk(1))).toBe('queued');
    expect(buf.push(mk(1))).toBe('duplicate');
    expect(buf.hasGap()).toBe(false);

    const first = buf.shiftNext();
    expect(first?.seq).toBe(1);
    buf.markApplied(1);

    const second = buf.shiftNext();
    expect(second?.seq).toBe(2);
    buf.markApplied(2);

    expect(buf.push(mk(1))).toBe('duplicate');
    expect(buf.getAppliedSeq()).toBe(2);
  });

  it('双客户端完整建房、暗摆位战术布阵（含调位/预设技能/切职/非法驳回/解锁）、同步开战、断线重连重演与重赛流程', async () => {
    const hub = new LocalLoopbackRoomHub(20261202);
    const peerA = createTestPeer(hub);
    const peerB = createTestPeer(hub);

    // 1. 阵营A 建房，阵营B 凭房号加入
    await peerA.client.createRoom({
      nickname: '灵梦指挥官',
      faction: 'life',
      lineup: 'C',
      balancePreset: 'equilibris_tuned',
    });
    const roomCode = peerA.client.getView().room?.roomCode;
    expect(roomCode).toMatch(/^\d{6}$/);
    expect(peerA.client.getView().localSide).toBe('left');

    await peerB.client.joinRoom({
      roomCode: roomCode!,
      nickname: '魔理沙指挥官',
      faction: 'chaos',
      lineup: 'C',
    });
    expect(peerB.client.getView().localSide).toBe('right');
    expect(peerA.client.getView().room?.slots.right?.nickname).toBe('魔理沙指挥官');

    // 2. 房内切换阵营与路线，双方准备 → 进入「战术布阵」阶段（暗摆位）
    peerB.client.updateSetup({ faction: 'nature', lineup: 'C' });
    expect(peerA.client.getView().room?.slots.right?.faction).toBe('nature');

    peerA.client.setReady(true);
    expect(peerA.getDeployState()).toBeNull();
    peerB.client.setReady(true);

    // 验证双方均已进入 deploying，且各自预览棋盘仅包含己方 7 支部队（对手站位完全隐藏）
    expect(peerA.client.getView().room?.status).toBe('deploying');
    expect(peerB.client.getView().room?.status).toBe('deploying');
    expect(peerA.getState()).toBeNull();
    expect(peerB.getState()).toBeNull();

    const deployA = peerA.getDeployState()!;
    const deployB = peerB.getDeployState()!;
    expect(Object.values(deployA.units)).toHaveLength(7);
    expect(Object.values(deployA.units).every((u) => u.side === 'left')).toBe(true);
    expect(Object.values(deployB.units)).toHaveLength(7);
    expect(Object.values(deployB.units).every((u) => u.side === 'right')).toBe(true);

    // 3. 阵营A 在布阵期调整部队站位（互换两支 1x1 部队 + 移动英雄至另一合法空地）并选择进阶职业
    const zoneA = getDeploymentZoneHexKeys(deployA.tiles, 'left', SHRINE_FIELD_PROJECTION);
    const heroA = Object.values(deployA.units).find((u) => u.kind === 'hero')!;
    const leftUnit1 = Object.values(deployA.units).find((u) => u.id.startsWith('left_1_'))!;
    const leftUnit2 = Object.values(deployA.units).find((u) => u.id.startsWith('left_2_'))!;

    // 互换 left_1 与 left_2
    const origPos1 = { ...leftUnit1.pos };
    const origPos2 = { ...leftUnit2.pos };
    expect(canSwapDeployedUnits(deployA, leftUnit1, leftUnit2, zoneA).ok).toBe(true);
    leftUnit1.pos = origPos2;
    leftUnit2.pos = origPos1;

    // 寻找一个非占用的合法布阵格移动英雄A
    const occupiedA = new Set(Object.values(deployA.units).map((u) => hexKey(u.pos)));
    const newHeroPosKey = Array.from(zoneA).find((k) => !occupiedA.has(k))!;
    const newHeroTile = deployA.tiles[newHeroPosKey];
    expect(canDeployFootprintAt(deployA, newHeroTile, heroA.footprint, zoneA, new Set([heroA.id])).ok).toBe(true);
    heroA.pos = { q: newHeroTile.q, r: newHeroTile.r };

    const presetSkills = { ...heroA.skills };
    const presetSubSkills = { ...heroA.subSkills };
    const eligibleA = resolveEligibleAdvancedClasses(heroA.skills, heroA.subSkills, TOUHOU_CATALOG.advancedClasses);
    expect(eligibleA.length).toBeGreaterThan(0);
    const chosenClassA = eligibleA[eligibleA.length - 1].id;
    expect(selectHeroAdvancedClass(deployA, heroA.id, chosenClassA, TOUHOU_CATALOG).ok).toBe(true);

    // 阵营A 锁定后演示一次取消锁定再重新锁定
    peerA.submitCurrentDeployment();
    expect(peerA.client.getView().room?.slots.left?.deploymentLocked).toBe(true);
    expect(peerB.client.getView().room?.slots.left?.deploymentLocked).toBe(true);
    expect(peerA.getState()).toBeNull();

    peerA.client.unlockDeployment();
    expect(peerA.client.getView().room?.slots.left?.deploymentLocked).toBe(false);
    // 旧快照中夹带的技能阶位不能覆盖英雄预设。
    const oldBuild = { selectedAdvancedClassId: chosenClassA, skills: { tactics: 5 }, subSkills: { offense: 5 } };
    peerA.client.submitDeployment(extractDeploymentPlacementsFromState(deployA, 'left'), oldBuild);
    expect(peerA.client.getView().room?.slots.left?.deploymentLocked).toBe(true);

    // 4. 阵营B 先尝试提交一份故意越界到左半场的非法布阵，应被服务端驳回
    const badPlacementsB = extractDeploymentPlacementsFromState(deployB, 'right');
    badPlacementsB[0] = { slotIndex: 0, q: newHeroTile.q, r: newHeroTile.r };
    peerB.client.submitDeployment(badPlacementsB);
    expect(peerB.errors.some((e) => e.code === 'INVALID_DEPLOYMENT')).toBe(true);
    expect(peerB.client.getView().room?.slots.right?.deploymentLocked).toBe(false);

    // 阵营B 合法挪动英雄并提交锁定 → 双方同时亮阵正式开战！
    const zoneB = getDeploymentZoneHexKeys(deployB.tiles, 'right', SHRINE_FIELD_PROJECTION);
    const heroB = Object.values(deployB.units).find((u) => u.kind === 'hero')!;
    const occupiedB = new Set(Object.values(deployB.units).map((u) => hexKey(u.pos)));
    const newHeroBKey = Array.from(zoneB).find((k) => !occupiedB.has(k))!;
    const newHeroBTile = deployB.tiles[newHeroBKey];
    heroB.pos = { q: newHeroBTile.q, r: newHeroBTile.r };

    peerB.submitCurrentDeployment();

    expect(peerA.client.getView().room?.status).toBe('playing');
    expect(peerA.getState()).not.toBeNull();
    expect(peerB.getState()).not.toBeNull();

    // 验证双方正式战局中：双方自定义站位、预设技能与进阶职业全部精准生效，且指纹严格一致！
    expect(peerA.getMatchConfig()?.left.heroBuild).toEqual({ selectedAdvancedClassId: chosenClassA });
    const liveA = peerA.getState()!;
    const liveB = peerB.getState()!;
    expect(liveA.units[heroA.id].pos).toEqual({ q: newHeroTile.q, r: newHeroTile.r });
    expect(liveB.units[heroA.id].pos).toEqual({ q: newHeroTile.q, r: newHeroTile.r });
    expect(liveA.units[heroB.id].pos).toEqual({ q: newHeroBTile.q, r: newHeroBTile.r });
    expect(liveB.units[heroB.id].pos).toEqual({ q: newHeroBTile.q, r: newHeroBTile.r });
    expect(liveA.units[leftUnit1.id].pos).toEqual(origPos2);
    expect(liveA.units[leftUnit2.id].pos).toEqual(origPos1);
    expect(liveA.units[heroA.id].skills).toEqual(presetSkills);
    expect(liveA.units[heroA.id].subSkills).toEqual(presetSubSkills);
    expect(liveB.units[heroA.id].skills).toEqual(presetSkills);
    expect(liveB.units[heroA.id].subSkills).toEqual(presetSubSkills);
    expect(liveA.units[heroA.id].selectedAdvancedClassId).toBe(chosenClassA);
    expect(liveB.units[heroA.id].selectedAdvancedClassId).toBe(chosenClassA);
    expect(computeBattleStateHash(liveA)).toBe(computeBattleStateHash(liveB));

    // 5. 交替执行 6 步真实行动（含防御与等待），每步两端状态指纹完全一致
    for (let step = 1; step <= 6; step += 1) {
      const st = peerA.getState()!;
      const active = st.units[st.activeUnitId!]!;
      const actorPeer = active.side === 'left' ? peerA : peerB;
      const cmd: CombatCommand = active.hasWaitedThisRound
        ? { type: 'DEFEND', unitId: active.id }
        : { type: 'WAIT', unitId: active.id };
      const reqId = actorPeer.client.submitCommand(step, cmd);
      expect(reqId).not.toBeNull();
      expect(peerA.buffer.getAppliedSeq()).toBe(step);
      expect(peerB.buffer.getAppliedSeq()).toBe(step);
      expect(computeBattleStateHash(peerA.getState()!)).toBe(computeBattleStateHash(peerB.getState()!));
    }
    expect(peerA.desyncEvents).toHaveLength(0);
    expect(peerB.desyncEvents).toHaveLength(0);

    // 6. 模拟阵营B 突然掉线，期间阵营A 推进若干步
    peerB.getTransport().simulateNetworkDrop();
    expect(peerA.client.getView().room?.slots.right?.connected).toBe(false);

    let currentSeq = peerA.buffer.getAppliedSeq();
    while (true) {
      const st = peerA.getState()!;
      const active = st.units[st.activeUnitId!]!;
      if (active.side !== 'left') break;
      currentSeq += 1;
      peerA.client.submitCommand(currentSeq, { type: 'DEFEND', unitId: active.id });
    }

    // 阵营B 凭 resumeToken 断线重连并快进重演（必须精确还原自定义布阵与预设技能！）
    await peerB.client.reconnect();
    expect(peerB.client.getView().room?.slots.right?.connected).toBe(true);
    expect(peerB.buffer.getAppliedSeq()).toBe(currentSeq);
    expect(peerB.getState()!.units[heroA.id].skills).toEqual(presetSkills);
    expect(peerB.getState()!.units[heroA.id].subSkills).toEqual(presetSubSkills);
    expect(peerB.getState()!.units[heroA.id].selectedAdvancedClassId).toBe(chosenClassA);
    expect(computeBattleStateHash(peerA.getState()!)).toBe(computeBattleStateHash(peerB.getState()!));

    // 7. 模拟阵营B 上报异常指纹触发双端不同步告警，随后双端重同步恢复一致
    peerB.client.reportStateHash(currentSeq, 'deadbeef');
    expect(peerA.desyncEvents.length).toBeGreaterThan(0);
    expect(peerB.desyncEvents.length).toBeGreaterThan(0);
    expect(peerA.client.getView().desync?.seq).toBe(currentSeq);

    peerB.client.requestResync();
    peerA.client.requestResync();
    expect(peerB.client.getView().desync).toBeNull();
    expect(peerA.client.getView().desync).toBeNull();

    // 8. 双方同意再来一局 → 重新进入战术布阵阶段 → 布阵期允许临时换阵营/路线并自动解除双方锁阵
    const firstMatchId = peerA.getMatchConfig()!.matchId;
    peerA.client.requestRematch();
    expect(peerB.client.getView().rematchRequestedBySide).toBe('left');
    peerB.client.requestRematch();

    expect(peerA.client.getView().room?.status).toBe('deploying');
    expect(peerB.client.getView().room?.status).toBe('deploying');

    // 阵营A 先锁定后，阵营B 临时改换为秩序系 B 阵，自动解除阵营A 锁阵并同步最新明牌草稿
    peerA.submitCurrentDeployment();
    expect(peerA.client.getView().room?.slots.left?.deploymentLocked).toBe(true);
    peerB.client.updateSetup({ faction: 'order', lineup: 'B' });
    expect(peerA.client.getView().room?.slots.left?.deploymentLocked).toBe(false);
    expect(peerA.client.getView().room?.deploymentDraft?.right.faction).toBe('order');
    expect(peerA.client.getView().room?.deploymentDraft?.right.lineup).toBe('B');

    // 双方按最新阵容重新提交布阵（数组置空表示默认经典阵型）并正式开战
    peerA.client.submitDeployment([]);
    peerB.client.submitDeployment([]);

    expect(peerA.getMatchConfig()!.matchId).not.toBe(firstMatchId);
    expect(peerA.getMatchConfig()!.right.faction).toBe('order');
    expect(peerA.getMatchConfig()!.right.lineup).toBe('B');
    expect(peerA.buffer.getAppliedSeq()).toBe(0);
    expect(peerB.buffer.getAppliedSeq()).toBe(0);
    expect(computeBattleStateHash(peerA.getState()!)).toBe(computeBattleStateHash(peerB.getState()!));

    // 9. 测试「申请投降」：先拦截伪造对手投降，再由非当前行动方合法发起投降并验证双端同步与重连重演
    const rematchState = peerA.getState()!;
    const activeSide = rematchState.units[rematchState.activeUnitId!]!.side;
    const offTurnSide: SideId = activeSide === 'left' ? 'right' : 'left';
    const offTurnPeer = offTurnSide === 'left' ? peerA : peerB;
    const offTurnHero = Object.values(rematchState.units).find((u) => u.side === offTurnSide && u.kind === 'hero')!;
    const activeHero = Object.values(rematchState.units).find((u) => u.side === activeSide && u.kind === 'hero')!;

    // 伪造对手阵营投降应被服务端驳回
    const prevErrCount = offTurnPeer.errors.length;
    offTurnPeer.client.submitCommand(1, { type: 'SURRENDER', unitId: activeHero.id, side: activeSide });
    expect(offTurnPeer.errors.length).toBe(prevErrCount + 1);
    expect(offTurnPeer.errors[offTurnPeer.errors.length - 1].code).toBe('INVALID_COMMAND');
    expect(peerA.getState()!.phase).toBe('active');

    // 非己方回合合法发起自身投降 → 双端即时同步终局、状态指纹严格一致，且断线重连可完整重演
    const surrenderReqId = offTurnPeer.client.submitCommand(1, {
      type: 'SURRENDER',
      unitId: offTurnHero.id,
      side: offTurnSide,
    });
    expect(surrenderReqId).not.toBeNull();
    expect(peerA.getState()!.phase).toBe('finished');
    expect(peerB.getState()!.phase).toBe('finished');
    expect(peerA.getState()!.winner).toBe(activeSide);
    expect(peerB.getState()!.winner).toBe(activeSide);
    expect(peerA.getState()!.surrenderedSide).toBe(offTurnSide);
    expect(peerB.getState()!.surrenderedSide).toBe(offTurnSide);
    expect(computeBattleStateHash(peerA.getState()!)).toBe(computeBattleStateHash(peerB.getState()!));

    // 投降终局后请求重同步/重演，仍精确还原投降状态
    peerB.client.requestResync();
    expect(peerB.getState()!.phase).toBe('finished');
    expect(peerB.getState()!.surrenderedSide).toBe(offTurnSide);
    expect(computeBattleStateHash(peerA.getState()!)).toBe(computeBattleStateHash(peerB.getState()!));
  });

  it('联机大厅公开/私密房间列表、一键快速匹配与公屏约战聊天全链路同步', async () => {
    const hub = new LocalLoopbackRoomHub(20261205);
    const peerA = createTestPeer(hub);
    const peerB = createTestPeer(hub);
    const peerC = createTestPeer(hub);

    const matchedCodesA: string[] = [];
    const matchedCodesB: string[] = [];
    peerA.client.setCallbacks({
      onMatchmakingMatched: (code) => matchedCodesA.push(code),
    });
    peerB.client.setCallbacks({
      onMatchmakingMatched: (code) => matchedCodesB.push(code),
    });

    // 1. 订阅大厅并校验在线人数
    peerA.client.setNickname('灵梦');
    peerB.client.setNickname('魔理沙');
    await peerA.client.connectLobby();
    await peerB.client.connectLobby();
    expect(peerA.client.getView().lobby?.onlineCount).toBe(2);
    expect(peerB.client.getView().lobby?.rooms).toHaveLength(0);

    // 2. peerC 创建私密房（不出现在公开列表），peerA 创建公开房（实时推送至大厅）
    await peerC.client.createRoom({
      nickname: '帕秋莉',
      faction: 'order',
      lineup: 'B',
      balancePreset: 'equilibris_tuned',
      roomName: '红魔馆密室',
      isPublic: false,
    });
    expect(peerB.client.getView().lobby?.rooms).toHaveLength(0);

    await peerA.client.createRoom({
      nickname: '灵梦',
      faction: 'life',
      lineup: 'A',
      balancePreset: 'equilibris_tuned',
      roomName: '博丽神社公开局',
      isPublic: true,
    });
    const publicRooms = peerB.client.getView().lobby?.rooms ?? [];
    expect(publicRooms).toHaveLength(1);
    expect(publicRooms[0].roomName).toBe('博丽神社公开局');
    expect(publicRooms[0].hostNickname).toBe('灵梦');

    // peerA 退回大厅以便参与聊天与匹配
    peerA.client.leaveRoom();
    await peerA.client.connectLobby();
    expect(peerB.client.getView().lobby?.rooms).toHaveLength(0);

    // 3. 大厅公屏约战聊天广播与新订阅者历史回放
    await peerB.client.sendLobbyChat('有人来一局吗？');
    expect(peerA.client.getView().lobbyChat).toHaveLength(1);
    expect(peerA.client.getView().lobbyChat[0].text).toBe('有人来一局吗？');

    const peerLate = createTestPeer(hub);
    await peerLate.client.connectLobby();
    expect(peerLate.client.getView().lobbyChat).toHaveLength(1);
    expect(peerLate.client.getView().lobbyChat[0].nickname).toBe('魔理沙');

    // 4. 一键快速匹配：先测试取消匹配，再测试同规则集双端自动撮合建房
    await peerB.client.joinMatchmaking({
      faction: 'chaos',
      lineup: 'A',
      balancePreset: 'classic_h4',
    });
    expect(peerB.client.getView().matchmaking.queued).toBe(true);
    expect(peerB.client.getView().matchmaking.queueCount).toBe(1);

    peerB.client.cancelMatchmaking();
    expect(peerB.client.getView().matchmaking.queued).toBe(false);
    expect(peerA.client.getView().lobby?.queueCount).toBe(0);

    await peerA.client.joinMatchmaking({
      faction: 'life',
      lineup: 'C',
      balancePreset: 'equilibris_tuned',
    });
    expect(peerA.client.getView().matchmaking.queued).toBe(true);

    await peerB.client.joinMatchmaking({
      faction: 'nature',
      lineup: 'C',
      balancePreset: 'equilibris_tuned',
    });

    // 双方自动退出匹配队列并进入同一间匹配房间（分执左右双侧）
    expect(matchedCodesA).toHaveLength(1);
    expect(matchedCodesB).toHaveLength(1);
    expect(matchedCodesA[0]).toBe(matchedCodesB[0]);
    expect(peerA.client.getView().room?.roomCode).toBe(matchedCodesA[0]);
    expect(peerB.client.getView().room?.roomCode).toBe(matchedCodesB[0]);
    expect(peerA.client.getView().localSide).toBe('left');
    expect(peerB.client.getView().localSide).toBe('right');
    expect(peerA.client.getView().matchmaking.queued).toBe(false);
    expect(peerB.client.getView().matchmaking.queued).toBe(false);
  });

  it('服务端地址规范化工具应兼容简写与完整 WebSocket 路径', () => {
    expect(normalizeServerUrl('127.0.0.1:8787')).toBe('ws://127.0.0.1:8787/ws');
    expect(normalizeServerUrl('https://arena.example.com')).toBe('wss://arena.example.com/ws');
    expect(normalizeServerUrl('wss://arena.example.com/custom/ws')).toBe('wss://arena.example.com/custom/ws');
  });
});
