import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { extractDeploymentPlacementsFromState } from '@core/combatEngine';
import type { BattleState, SideId } from '@core/types';
import { useBattleStore } from '@ui/battleStore';

function swapTwoSingleHexUnits(state: BattleState, side: SideId) {
  const [first, second] = Object.values(state.units).filter(unit => unit.side === side && unit.footprint === '1x1');
  [first.pos, second.pos] = [second.pos, first.pos];
  return extractDeploymentPlacementsFromState(state, side);
}

describe('本地开局布阵', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    setActivePinia(createPinia());
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  it('人机开局只接收玩家站位，布阵期间暂停战斗指令，确认后电脑使用预设', () => {
    const store = useBattleStore();
    const defaultRight = extractDeploymentPlacementsFromState(store.battleState, 'right');
    store.setManualLocalDeployment(true);
    expect(store.deploymentSide).toBe('left');
    expect(Object.values(store.battleState.units).every(unit => unit.side === 'left')).toBe(true);
    store.defendTurn();
    expect(store.battleState.commandSeq).toBe(0);

    const left = swapTwoSingleHexUnits(store.battleState, 'left');
    store.confirmDeployment();
    expect(store.isDeploying).toBe(false);
    expect(store.battleState.controllers).toEqual({ left: 'human', right: 'ai' });
    expect(extractDeploymentPlacementsFromState(store.battleState, 'left')).toEqual(left);
    expect(extractDeploymentPlacementsFromState(store.battleState, 'right')).toEqual(defaultRight);
  });

  it('热座依次保存两方站位，右方换阵和恢复默认时保留左方已提交的坐标', () => {
    const store = useBattleStore();
    store.restartBattle('hotseat', 'classic_h4', { left: 'B', right: 'C' });
    store.setManualLocalDeployment(true);
    const left = swapTwoSingleHexUnits(store.battleState, 'left');
    store.confirmDeployment();
    expect(store.deploymentSide).toBe('right');
    store.switchLineupVariant('right', 'B');
    expect(store.deploymentSide).toBe('right');
    expect(Object.values(store.battleState.units).every(unit => unit.side === 'right')).toBe(true);
    const defaultRight = extractDeploymentPlacementsFromState(store.battleState, 'right');
    swapTwoSingleHexUnits(store.battleState, 'right');
    store.resetDeployment();
    expect(extractDeploymentPlacementsFromState(store.battleState, 'right')).toEqual(defaultRight);
    const right = swapTwoSingleHexUnits(store.battleState, 'right');
    store.confirmDeployment();

    expect(store.isDeploying).toBe(false);
    expect(store.battleState.controllers).toEqual({ left: 'human', right: 'human' });
    expect(store.battleState.balancePreset).toBe('classic_h4');
    expect(extractDeploymentPlacementsFromState(store.battleState, 'left')).toEqual(left);
    expect(extractDeploymentPlacementsFromState(store.battleState, 'right')).toEqual(right);
  });

  it('热座中途重开清空已提交的站位，切回直接开战后双方使用预设', () => {
    const store = useBattleStore();
    store.restartBattle('hotseat');
    const left = extractDeploymentPlacementsFromState(store.battleState, 'left');
    store.setManualLocalDeployment(true);
    swapTwoSingleHexUnits(store.battleState, 'left');
    store.confirmDeployment();
    store.restartBattle();
    expect(store.deploymentSide).toBe('left');
    expect(extractDeploymentPlacementsFromState(store.battleState, 'left')).toEqual(left);
    store.setManualLocalDeployment(false);
    expect(store.isDeploying).toBe(false);
    expect(Object.values(store.battleState.units)).toHaveLength(14);
  });
});
