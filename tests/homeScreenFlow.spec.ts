/**
 * 默认游戏首页入口与页面状态流转单元测试
 * - 验证默认进入首页且不触发后台 AI 自动行动
 * - 验证从首页配置并启动单人/热座对局与手动布阵
 * - 验证在首页联机大厅双人就绪后自动切入战场，以及随时安全返回首页
 */

import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LocalLoopbackRoomHub, OnlineSessionClient } from '@net/index';
import { useBattleStore } from '@ui/battleStore';

describe('默认游戏首页与战场切换流转', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    setActivePinia(createPinia());
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  it('应用初始化默认进入首页，可从首页配置阵营与规则开战并随时返回首页', () => {
    const store = useBattleStore();
    expect(store.activeScreen).toBe('home');

    // 从首页启动双人热座 + 手动布阵 + 经典规则
    store.startLocalBattle({
      mode: 'hotseat',
      leftFaction: 'life',
      rightFaction: 'nature',
      lineupVariants: { left: 'C', right: 'B' },
      balancePreset: 'classic_h4',
      manualDeployment: true,
    });

    expect(store.activeScreen).toBe('battle');
    expect(store.mode).toBe('hotseat');
    expect(store.leftFaction).toBe('life');
    expect(store.rightFaction).toBe('nature');
    expect(store.lineupVariants).toEqual({ left: 'C', right: 'B' });
    expect(store.balancePreset).toBe('classic_h4');
    expect(store.deploymentSide).toBe('left');

    // 返回首页后自动清理布阵状态与抽屉
    store.returnToHome();
    expect(store.activeScreen).toBe('home');
    expect(store.deploymentSide).toBeNull();
    expect(store.activeDrawer).toBe('none');
  });

  it('在首页联机大厅进入房间并双方准备就绪时自动切入战场布阵，返回首页自动退房', async () => {
    const hub = new LocalLoopbackRoomHub(20261205);
    const store = useBattleStore();
    store.replaceOnlineClientForTest(() => hub.createTransport());

    const peer = new OnlineSessionClient({
      transportFactory: () => hub.createTransport(),
      enablePersistence: false,
      heartbeatIntervalMs: 0,
      maxAutoReconnectAttempts: 0,
    });

    expect(store.activeScreen).toBe('home');

    // 在首页建房后仍留在首页整备厅
    await store.createOnlineRoom({
      nickname: '灵梦房主',
      faction: 'life',
      lineup: 'A',
      balancePreset: 'equilibris_tuned',
      roomName: '首页联机测试房',
      isPublic: true,
    });
    const roomCode = store.onlineView.room?.roomCode;
    expect(roomCode).toMatch(/^\d{6}$/);
    expect(store.activeScreen).toBe('home');

    // 对手加入且双方准备就绪 → 收到 deployment_started，自动切入战场舞台！
    await peer.joinRoom({
      roomCode: roomCode!,
      nickname: '魔理沙挑战者',
      faction: 'chaos',
      lineup: 'A',
    });
    store.setOnlineReady(true);
    peer.setReady(true);

    expect(store.activeScreen).toBe('battle');
    expect(store.mode).toBe('online');
    expect(store.isOnlineDeploying).toBe(true);

    // 联机途中返回首页应安全离开房间并恢复单机默认模式
    store.returnToHome();
    expect(store.activeScreen).toBe('home');
    expect(store.onlineView.room).toBeNull();
    expect(store.mode).toBe('vs_ai');
  });
});
