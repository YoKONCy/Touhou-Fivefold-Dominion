import { describe, expect, it } from 'vitest';
import { getHexNeighbors, hexDistance, hexKey } from '../src/core/hex';
import { Valley } from '../src/strategy/relief';
import { passages, REGIONS, sites, WORLD } from '../src/strategy/regions';
import { createExpedition } from '../src/strategy/valley';
import {
  advance, cancelOrder, daily, forecast, issueOrder, nextPhase, nextStep, own, pathTo, routesFrom, sameTurn, stepCost,
  type Army, type Tile, type World,
} from '../src/strategy/expedition';

// 共用只读河谷地形。每次独立建立军团和地格，断桥、行军等改动只在本局生效。
const land = new Valley();

function field() {
  const tiles = new Map<string, Tile>();
  for (let q = 0; q < 6; q++) {
    for (const r of [0, 1]) {
      const key = hexKey({ q, r });
      tiles.set(key, { q, r, key, terrain: r ? 'road' : 'forest', elevation: 0, bank: -1 });
    }
  }
  const army: Army = {
    id: 0, tile: '0,0', faction: '生命', route: [], left: false,
    troops: [{ unit: 'creature_exorcist_blade', count: 5, ap: 8 }, { unit: 'creature_hakurei_seraph', count: 1, ap: 15 }],
  };
  const world: World = { tiles, armies: [army], day: 1, phase: 'day', stock: {} };
  return { tiles, army, world };
}

describe('战略行军', () => {
  it('选低耗道路，混编分别付费，无力再走时整队停下，入夜沿原路线继续', () => {
    const { world, army } = field();
    const route = pathTo(routesFrom(world, army), '5,0');
    expect(route.length).toBe(6);
    const day = { day: 1, phase: 'day' }, night = { day: 1, phase: 'night' };
    expect(forecast(world, army, route)).toEqual({
      turns: [day, day, night, night, night, night], totals: [29, 36], remaining: [29, 64], arrival: night, blocked: false,
    });
    expect(issueOrder(world, army, '5,0')).toBe(true);
    expect(advance(world, army)).toBe('moved');
    expect(advance(world, army)).toBe('moved');
    expect(advance(world, army)).toBe('rest');
    expect(army.troops.map(t => t.ap)).toEqual([0, 3]);
    expect(nextPhase(world)).toEqual([army]);
    for (let i = 0; i < 4; i++) expect(advance(world, army)).toBe('moved');
    expect(army.tile).toBe('5,0');
    expect(army.troops.map(t => t.ap)).toEqual([29, 64]);
    expect(world).toMatchObject(night);
    expect(nextPhase(world)).toEqual([]);
    expect(world).toMatchObject({ day: 2, phase: 'day' });
    expect(army.troops.map(t => t.ap)).toEqual([79, 149]);
    expect(army.route).toEqual([]);
  });

  it('首日半额开局，余量跨昼夜累加并封顶，每次只推进半日', () => {
    const { army, world } = field();
    const [foot, wing] = army.troops;
    foot.ap = 50;
    wing.ap = 85;
    foot.ap -= 20;
    wing.ap -= 20;
    nextPhase(world);
    expect(world).toMatchObject({ day: 1, phase: 'night' });
    expect([foot.ap, wing.ap]).toEqual([80, 150]);
    foot.ap -= 10;
    wing.ap -= 10;
    nextPhase(world);
    expect(world).toMatchObject({ day: 2, phase: 'day' });
    expect([foot.ap, wing.ap]).toEqual([100, 170]);
    foot.ap = 0;
    wing.ap = 0;
    nextPhase(world);
    expect(world).toMatchObject({ day: 2, phase: 'night' });
    expect([foot.ap, wing.ap]).toEqual([50, 85]);
  });

  it('旧路查明阻断后只预估可达段，不能为不可通行的格子无限等待', () => {
    const { army, tiles, world } = field();
    tiles.get('2,1')!.terrain = 'cliff';
    const estimate = forecast(world, army, ['1,0', '1,1', '2,1']);
    expect(estimate.blocked).toBe(true);
    expect(estimate.turns).toEqual([{ day: 1, phase: 'night' }, { day: 1, phase: 'night' }]);
    expect(estimate.remaining).toEqual([45, 88]);
    expect(army.troops.map(t => t.ap)).toEqual([8, 15]);
    expect(world).toMatchObject({ day: 1, phase: 'day' });
  });

  it('目的地在行军期间被占据时，不会重叠或扣费，取消保留已走路程', () => {
    const { world, army } = field();
    const other: Army = { ...army, id: 1, tile: '2,1', troops: [{ ...army.troops[0] }] };
    world.armies.push(other);
    expect(issueOrder(world, army, '1,1')).toBe(true);
    expect(issueOrder(world, other, '1,1')).toBe(true);
    advance(world, army);
    expect(advance(world, other)).toBe('moved');
    expect(advance(world, army)).toBe('blocked');
    expect(army.tile).toBe('0,1');
    expect(army.troops[0].ap).toBe(4);
    cancelOrder(army);
    expect(nextPhase(world)).toEqual([]);
  });

  it('没有通路、越格命令和非己方命令均无效', () => {
    const { tiles, army, world } = field();
    tiles.get('0,1')!.terrain = 'building';
    tiles.get('1,0')!.terrain = 'cliff';
    expect(issueOrder(world, army, '3,0')).toBe(false);
    army.route = ['3,0'];
    expect(nextStep(world, army).state).toBe('blocked');
    expect(army.troops[0].ap).toBe(8);
    army.faction = '秩序';
    expect(issueOrder(world, army, '1,0')).toBe(false);
    expect(advance(world, army)).toBe('idle');
  });

  it('拒绝新目标时保留已有命令，进入下一阶段只唤醒有未完成命令的友军', () => {
    const { army, world } = field();
    const reserve: Army = { ...army, id: 1, tile: '4,1', troops: [{ ...army.troops[0] }] };
    world.armies.push(reserve);
    expect(issueOrder(world, army, '1,1')).toBe(true);
    const original = [...army.route];
    expect(issueOrder(world, army, reserve.tile)).toBe(false);
    expect(army.route).toEqual(original);
    expect(nextPhase(world)).toEqual([army]);
    expect(reserve.troops[0].ap).toBe(58);
    expect(nextPhase(world)).toEqual([army]);
    expect(reserve.troops[0].ap).toBe(100);
  });

  it('上坡加耗，落差过大时地面不可走，飞行保持固定费用', () => {
    const { army, tiles } = field();
    const from = tiles.get('0,0')!, to = tiles.get('1,0')!;
    to.terrain = 'slope';
    to.elevation = 10;
    expect(stepCost(army.troops[0], from, to)).toBe(12);
    expect(stepCost(army.troops[1], from, to)).toBe(6);
    to.elevation = 30;
    expect(stepCost(army.troops[0], from, to)).toBe(Infinity);
  });

  it('河谷驻军不重叠，主桥断开后轻装队可转走索桥或浅滩，携炮队无法通过', () => {
    const world = createExpedition(land);
    const friends = world.armies.filter(own);
    expect(world.armies.length).toBe(15);
    expect(world).toMatchObject({ day: 1, phase: 'day' });
    for (const army of world.armies) {
      for (const t of army.troops) expect(t.ap).toBe(daily(t) / 2);
    }
    expect(friends).toHaveLength(5);
    expect(new Set(world.armies.map(a => a.tile)).size).toBe(15);
    for (const army of friends) {
      const path = pathTo(routesFrom(world, army), '4,0');
      expect(path.length).toBeGreaterThan(0);
      let from = world.tiles.get(army.tile)!;
      for (const step of path) {
        const to = world.tiles.get(step)!;
        expect(hexDistance(from, to)).toBe(1);
        from = to;
      }
      if (army !== friends[4]) expect(path).toContain('0,0');
    }
    const expected = [
      { day: 1, phase: 'day' }, { day: 1, phase: 'day' }, { day: 1, phase: 'night' },
      { day: 2, phase: 'day' }, { day: 1, phase: 'day' },
    ];
    for (const [i, army] of friends.entries()) {
      const path = pathTo(routesFrom(world, army), '3,0');
      expect(forecast(world, army, path).arrival).toEqual(expected[i]);
    }
    const bridge = world.tiles.get('0,0')!;
    const entrances = getHexNeighbors(bridge).map(c => world.tiles.get(hexKey(c))!)
      .filter(tile => Number.isFinite(stepCost(friends[0].troops[0], bridge, tile)));
    expect(entrances).toHaveLength(2);
    bridge.terrain = 'water';
    const foot = friends[0], heavy = friends[3];
    expect(issueOrder(world, heavy, '4,0')).toBe(false);
    const mixed = { ...foot, troops: [...foot.troops, heavy.troops[0]] };
    expect(pathTo(routesFrom(world, mixed), '4,0')).toEqual([]);
    for (const pass of passages) {
      const key = hexKey({ q: pass.q - pass.half + 1, r: pass.r });
      const center = world.tiles.get(key)!;
      expect(center.terrain).toBe(pass.kind);
      expect(issueOrder(world, foot, '4,0')).toBe(true);
      expect(foot.route).toContain(key);
      if (pass.kind === 'ford') {
        const island = [...world.tiles.values()].filter(t => t.bank === 2);
        expect(island.length).toBeGreaterThan(3);
        const routes = routesFrom(world, foot);
        expect(island.every(t => routes.costs.has(t.key))).toBe(true);
        expect(foot.route.some(k => world.tiles.get(k)!.bank === 2)).toBe(true);
      }
      for (const neighbor of getHexNeighbors(center)) {
        const from = world.tiles.get(hexKey(neighbor))!;
        const cost = pass.kind === 'rope' ? 8 : 12;
        expect(stepCost(foot.troops[0], from, center)).toBe(from.r === pass.r ? cost : Infinity);
        expect(stepCost(heavy.troops[0], from, center)).toBe(Infinity);
      }
      center.terrain = 'water';
    }
    expect(issueOrder(world, foot, '4,0')).toBe(false);
    expect(issueOrder(world, friends[4], '4,0')).toBe(true);
  });

  it('四个外区均有地面通路，所有新增据点可抵近，长途跨区行军与预估一致', () => {
    const world = createExpedition(land);
    const army = world.armies[0], paths = routesFrom(world, army);
    const accessible = [...paths.costs.keys()].map(k => world.tiles.get(k)!);
    expect(new Set(accessible.map(t => t.region))).toEqual(new Set(Object.keys(REGIONS)));
    for (const t of world.tiles.values()) {
      expect(t.key).toBe(hexKey(t));
      expect(t.x > WORLD.west && t.x < WORLD.east && t.y > WORLD.north && t.y < WORLD.south).toBe(true);
    }
    for (const site of sites) {
      expect([...world.tiles.values()].some(t => t.landmark === site.name && t.terrain === 'building')).toBe(true);
      expect(accessible.some(t => Math.abs(site.x - t.x) < site.w + 42 &&
        Math.abs(site.v - t.v) < site.h + 24), site.name).toBe(true);
    }
    const goal = accessible.filter(t => t.region === 'lake')
      .sort((a, b) => paths.costs.get(b.key)! - paths.costs.get(a.key)!)[0];
    expect(issueOrder(world, army, goal.key)).toBe(true);
    const plan = forecast(world, army, army.route);
    expect(plan.arrival.day).toBeGreaterThan(2);
    expect(plan.blocked).toBe(false);
    for (const turn of plan.turns) {
      if (!sameTurn(world, turn)) {
        expect(advance(world, army)).toBe('rest');
        expect(nextPhase(world)).toEqual([army]);
      }
      expect(world).toMatchObject(turn);
      expect(advance(world, army)).toBe('moved');
    }
    expect(army.tile).toBe(goal.key);
    expect(army.troops.map(t => t.ap)).toEqual(plan.remaining);
  });

  it('实地图上重炮向东岸行军，逐格扣费、停驻与次日白天到达均与预估一致', () => {
    const world = createExpedition(land);
    const cannon = world.armies.find(a => a.troops[0].unit === 'creature_exorcism_cannon')!;
    const stock = { ...world.stock };
    const paths = routesFrom(world, cannon);
    const accessible = new Set([...paths.costs.keys()].map(key => world.tiles.get(key)!.terrain));
    expect(accessible).toEqual(new Set(['road', 'plain', 'bridge', 'slope', 'forest']));
    expect(issueOrder(world, cannon, '5,0')).toBe(true);
    const estimate = forecast(world, cannon, cannon.route);
    expect(estimate.arrival).toEqual({ day: 2, phase: 'day' });
    expect(estimate.turns.some(t => t.phase === 'night')).toBe(true);
    for (const turn of estimate.turns) {
      if (!sameTurn(world, turn)) {
        expect(advance(world, cannon)).toBe('rest');
        expect(nextPhase(world)).toEqual([cannon]);
      }
      expect(world).toMatchObject(turn);
      expect(advance(world, cannon)).toBe('moved');
      expect(cannon.troops.every(t => t.ap >= 0)).toBe(true);
    }
    expect(cannon.tile).toBe('5,0');
    expect(cannon.troops.map(t => t.ap)).toEqual(estimate.remaining);
    expect(nextPhase(world)).toEqual([]);
    expect(world.stock).toEqual(stock);
  });
});
