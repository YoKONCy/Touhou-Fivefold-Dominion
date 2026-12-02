/**
 * 客户端联机通信层、确定性状态指纹、定序指令队列与断线重连重演完整单测
 * 通过 LocalLoopbackRoomHub 模拟 Go 服务端协议，双客户端端到端全链路验证。
 */

import { describe, expect, it } from 'vitest';
import { dispatchCombatCommand } from '@core/combatEngine';
import { battlefieldViewer } from '@core/spells/orderTech';
import type { BattleState, CombatCommand, SideId } from '@core/types';
import { createOnlineMatchBattle, TOUHOU_CATALOG } from '@data/battlePresets';
import {
  computeBattleStateHash,
  LocalLoopbackRoomHub,
  normalizeServerUrl,
  OnlineSessionClient,
  OrderedCommandBuffer,
  replayOnlineHistory,
  type DesyncReport,
  type OnlineMatchConfig,
  type SequencedCommand,
} from '@net/index';

/** 辅助：创建一个带完整本地战局状态与指令队列的轻量联机客户端节点 */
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
    onMatchStarted: (cfg, side) => {
      matchConfig = cfg;
      localSide = side;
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

  return {
    client,
    buffer,
    getState: () => state,
    getMatchConfig: () => matchConfig,
    getLocalSide: () => localSide,
    getTransport: () => latestTransport,
    desyncEvents,
    errors,
  };
}

describe('客户端联机协议、双端同步与断线重连重演', () => {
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

  it('双客户端完整建房、整备、交替执行多回合指令、断线重连重演与重赛流程', async () => {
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

    // 2. 房内切换阵营与路线，并双方准备开局
    peerB.client.updateSetup({ faction: 'nature', lineup: 'C' });
    expect(peerA.client.getView().room?.slots.right?.faction).toBe('nature');

    peerA.client.setReady(true);
    expect(peerA.getState()).toBeNull();
    peerB.client.setReady(true);

    expect(peerA.getState()).not.toBeNull();
    expect(peerB.getState()).not.toBeNull();
    expect(computeBattleStateHash(peerA.getState()!)).toBe(computeBattleStateHash(peerB.getState()!));

    // 3. 交替执行 6 步真实行动（含防御与等待），每步两端状态指纹完全一致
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

    // 4. 模拟阵营B 突然掉线，期间阵营A 推进 2 步
    peerB.getTransport().simulateNetworkDrop();
    expect(peerA.client.getView().room?.slots.right?.connected).toBe(false);

    // 推进直到轮到阵营A 或直接用在线的阵营A 行动（先找当前行动者，若为 right 则先重连再测，否则直接推进）
    let currentSeq = peerA.buffer.getAppliedSeq();
    while (true) {
      const st = peerA.getState()!;
      const active = st.units[st.activeUnitId!]!;
      if (active.side !== 'left') break;
      currentSeq += 1;
      peerA.client.submitCommand(currentSeq, { type: 'DEFEND', unitId: active.id });
    }

    // 阵营B 凭 resumeToken 断线重连并快进重演全部历史指令
    await peerB.client.reconnect();
    expect(peerB.client.getView().room?.slots.right?.connected).toBe(true);
    expect(peerB.buffer.getAppliedSeq()).toBe(currentSeq);
    expect(computeBattleStateHash(peerA.getState()!)).toBe(computeBattleStateHash(peerB.getState()!));

    // 5. 模拟阵营B 上报异常指纹触发双端不同步告警，随后阵营B 与阵营A 分别重同步恢复一致
    peerB.client.reportStateHash(currentSeq, 'deadbeef');
    expect(peerA.desyncEvents.length).toBeGreaterThan(0);
    expect(peerB.desyncEvents.length).toBeGreaterThan(0);
    expect(peerA.client.getView().desync?.seq).toBe(currentSeq);

    peerB.client.requestResync();
    peerA.client.requestResync();
    expect(peerB.client.getView().desync).toBeNull();
    expect(peerA.client.getView().desync).toBeNull();

    // 6. 双方同意再来一局，开启新 seed 的全新战局并重置 seq
    const firstMatchId = peerA.getMatchConfig()!.matchId;
    peerA.client.requestRematch();
    expect(peerB.client.getView().rematchRequestedBySide).toBe('left');
    peerB.client.requestRematch();

    expect(peerA.getMatchConfig()!.matchId).not.toBe(firstMatchId);
    expect(peerA.buffer.getAppliedSeq()).toBe(0);
    expect(peerB.buffer.getAppliedSeq()).toBe(0);
    expect(computeBattleStateHash(peerA.getState()!)).toBe(computeBattleStateHash(peerB.getState()!));
  });

  it('服务端地址规范化工具应兼容简写与完整 WebSocket 路径', () => {
    expect(normalizeServerUrl('127.0.0.1:8787')).toBe('ws://127.0.0.1:8787/ws');
    expect(normalizeServerUrl('https://arena.example.com')).toBe('wss://arena.example.com/ws');
    expect(normalizeServerUrl('wss://arena.example.com/custom/ws')).toBe('wss://arena.example.com/custom/ws');
  });
});
