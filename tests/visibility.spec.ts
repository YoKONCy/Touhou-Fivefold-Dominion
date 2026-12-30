import { describe, expect, it } from 'vitest';
import { getHexRange, hexKey } from '../src/core/hex';
import { sameTurn, type Army, type Tile, type UnitId, type World } from '../src/strategy/expedition';
import { armySight, Reconnaissance } from '../src/strategy/visibility';
import { createExpedition } from '../src/strategy/valley';
import { Valley } from '../src/strategy/relief';

const land = new Valley();

interface Ground extends Tile { landmark?: string }
function field(radius = 10) {
  const tiles = new Map<string, Ground>();
  for (const cell of getHexRange({ q: 0, r: 0 }, radius)) {
    const key = hexKey(cell);
    tiles.set(key, { ...cell, key, terrain: 'plain', bank: -1, elevation: 0 });
  }
  const troop = (unit: UnitId) => ({ unit, ap: 100, count: 8 });
  const army: Army = {
    id: 1, faction: '生命', tile: '0,0', left: false, route: [], troops: [troop('creature_exorcist_blade')],
  };
  const guard: Army = {
    id: 2, faction: '混沌', tile: '6,0', left: true, route: ['6,1'],
    troops: [troop('creature_mobile_doll'), troop('creature_puppet_master')],
  };
  const world: World<Ground> = { day: 1, phase: 'day', armies: [army, guard], stock: {}, tiles };
  return { world, army, guard, troop, tiles };
}

describe('河谷侦察与战场情报', () => {
  it('按六边形距离合并各队视野，混编、纯飞行、白狼哨各取对应半径', () => {
    const { world, army, troop } = field();
    const sight = new Reconnaissance(world);
    expect(sight.tiles.size).toBe(61);
    expect(sight.canSee('4,-4')).toBe(true);
    expect(sight.canSee('3,2')).toBe(false);
    army.troops.push(troop('creature_hakurei_seraph'));
    expect(armySight(army, world.phase)).toBe(4);
    army.troops.shift();
    sight.refresh();
    expect(sight.tiles.size).toBe(127);
    expect(sight.inspect('6,0').level).toBe('visible');
    army.troops.push(troop('creature_nature_white_wolf'));
    sight.refresh();
    expect(sight.tiles.size).toBe(217);
    expect(sight.inspect('8,0').level).toBe('visible');
    expect(sight.inspect('3,-2').level).toBe('scouted');
    world.armies.push({ ...army, id: 3, tile: '-8,0', troops: [troop('creature_exorcist_blade')] });
    sight.refresh();
    expect(sight.canSee('-10,0')).toBe(true);
    army.troops = [];
    sight.refresh();
    expect(sight.inspect('0,0').level).toBe('remembered');
    expect(sight.canSee('-8,0')).toBe(true);
  });

  it('熄灯后普通、飞行、侦察与混编队分别使用夜间半径，举火恢复白天的范围', () => {
    const { world, army, troop } = field();
    const sight = new Reconnaissance(world);
    sight.nextPhase();
    for (const [roster, dark, lit] of [
      [[troop('creature_exorcist_blade')], 3, 4],
      [[troop('creature_hakurei_seraph')], 4, 6],
      [[troop('creature_nature_white_wolf')], 5, 8],
      [[troop('creature_omamori_samurai'), troop('creature_hakurei_seraph')], 3, 4],
    ] as const) {
      army.troops = [...roster];
      sight.refresh();
      expect(armySight(army, world.phase)).toBe(dark);
      expect(sight.canSee(dark + ',0')).toBe(true);
      expect(sight.canSee((dark + 1) + ',0')).toBe(false);
      expect(sight.setTorch(army, true)).toBe(true);
      expect(armySight(army, world.phase)).toBe(lit);
      expect(sight.canSee(lit + ',0')).toBe(true);
      expect(sight.canSee((lit + 1) + ',0')).toBe(false);
      sight.setTorch(army, false);
      expect(sight.inspect(lit + ',0').level).toBe('remembered');
    }
  });

  it('远处的灯火只给出格位，不揭开地形、驻军与历史档案，熄灯后立即消失', () => {
    const { world, army, guard, tiles } = field();
    const key = guard.tile;
    guard.torch = true;
    tiles.get(key)!.landmark = '隐山';
    const sight = new Reconnaissance(world);
    expect(sight.inspect(key)).toEqual({ level: 'unknown' });
    expect(sight.setTorch(guard, false)).toBe(false);
    sight.nextPhase();
    expect(sight.inspect(key)).toEqual({ level: 'light' });
    expect([...sight.signals]).toEqual([[key, { q: 6, r: 0 }]]);
    expect(sight.canSee(key)).toBe(false);
    expect(sight.tiles.has(key)).toBe(false);
    expect(sight.issue(army, tiles.get(key)!)).toBe(false);
    guard.troops[0].count = 900;
    guard.faction = '秩序';
    sight.refresh();
    expect(sight.inspect(key)).toEqual({ level: 'light' });
    guard.tile = '7,0';
    sight.refresh();
    expect(sight.signals.size).toBe(0);
    expect(sight.inspect(key)).toEqual({ level: 'unknown' });
    sight.setTorch(army, true);
    expect(sight.inspect('7,0')).toEqual({ level: 'light' });
    guard.torch = false;
    sight.refresh();
    expect(sight.inspect('7,0')).toEqual({ level: 'unknown' });
    expect(sight.tiles.has('7,0')).toBe(false);
  });

  it('普通视野优先于火光，远离后旧情报保留真实观察阶段，不能通过灯火更新', () => {
    const { world, guard, army, tiles } = field();
    guard.tile = '4,0';
    guard.torch = true;
    const sight = new Reconnaissance(world);
    const previous = sight.inspect(guard.tile);
    expect(previous).toMatchObject({ level: 'visible', day: 1, phase: 'day' });
    sight.nextPhase();
    expect(sight.inspect(guard.tile)).toEqual({ level: 'light' });
    expect(sight.planner(army)(tiles.get(guard.tile)!)).toEqual([]);
    guard.torch = false;
    sight.refresh();
    expect(sight.inspect(guard.tile)).toEqual({ ...previous, level: 'remembered' });
    expect(sight.planner(army)(tiles.get(guard.tile)!)).toHaveLength(4);
    guard.torch = true;
    sight.setTorch(army, true);
    expect(sight.signals.size).toBe(0);
    expect(sight.inspect(guard.tile)).toMatchObject({ level: 'visible', day: 1, phase: 'night' });
    expect(sight.inspect(guard.tile)).not.toHaveProperty('report');
    sight.nextPhase();
    expect(sight.signals.size).toBe(0);
    expect(sight.inspect(guard.tile)).toMatchObject({ level: 'visible', day: 2, phase: 'day' });
  });

  it('熄灯时可规划旧路，火光显现时预估止于阻挡前，解除后原命令仍有效', () => {
    const { world, army, guard, tiles } = field();
    guard.tile = '4,0';
    const sight = new Reconnaissance(world);
    const plan = sight.planner(army), goal = tiles.get(guard.tile)!;
    expect(plan(goal)).toEqual([]);
    sight.nextPhase();
    expect(plan(goal)).toEqual(['1,0', '2,0', '3,0', '4,0']);
    expect(sight.issue(army, goal)).toBe(true);
    const order = [...army.route], ap = army.troops[0].ap;
    const before = sight.estimate(army, order);
    expect(before.blocked).toBe(false);
    guard.torch = true;
    sight.refresh();
    expect(sight.inspect(goal.key)).toEqual({ level: 'light' });
    expect(plan(goal)).toEqual([]);
    expect(sight.estimate(army, order)).toMatchObject({ blocked: true, totals: [18], remaining: [ap - 18] });
    guard.torch = false;
    sight.refresh();
    expect(plan(goal)).toEqual(order);
    expect(sight.estimate(army, order)).toEqual(before);
    sight.setTorch(army, true);
    expect(plan(goal)).toEqual([]);
    expect(sight.estimate(army, order).blocked).toBe(true);
    expect(army.route).toEqual(order);
    expect(army.troops[0].ap).toBe(ap);
  });

  it('白天预设只对本队生效，夜间切换灯火不改变行程、费用或回合', () => {
    const { world, army, guard, tiles } = field();
    const sight = new Reconnaissance(world);
    const enemy = new Reconnaissance(world, guard.faction);
    const goal = tiles.get('2,0')!;
    expect(sight.issue(army, goal)).toBe(true);
    expect(sight.setTorch(army, true)).toBe(true);
    enemy.refresh();
    expect(enemy.signals.size).toBe(0);
    expect(sight.nextPhase()).toEqual([army]);
    enemy.refresh();
    expect(enemy.inspect(army.tile)).toEqual({ level: 'light' });
    const before = structuredClone(world);
    const plan = sight.estimate(army, army.route);
    expect(sight.setTorch(army, false)).toBe(true);
    enemy.refresh();
    expect(enemy.signals.size).toBe(0);
    expect(sight.estimate(army, army.route)).toEqual(plan);
    sight.setTorch(army, true);
    expect(world).toEqual(before);
    expect(sight.advance(army)).toBe('moved');
    enemy.refresh();
    expect([...enemy.signals.keys()]).toEqual(['1,0']);
    expect(sight.advance(army)).toBe('moved');
    expect(army.troops[0].ap).toBe(88);
    sight.nextPhase();
    enemy.refresh();
    expect(enemy.signals.size).toBe(0);
    expect(army.torch).toBe(true);
  });

  it('各方各自记录，哨塔和雷达只向属主提供普通视野', () => {
    const { world } = field(16);
    world.outposts = [{ faction: '生命', tile: '0,0', kind: 'watchtower' },
      { faction: '秩序', tile: '0,0', kind: 'radar' }];
    const sight = new Reconnaissance(world);
    const order = new Reconnaissance(world, '秩序');
    expect(sight.canSee('10,-10')).toBe(true);
    expect(sight.canSee('11,-10')).toBe(false);
    expect(order.canSee('14,-14')).toBe(true);
    expect(order.inspect('15,-14')).toEqual({ level: 'unknown' });
    expect(order.inspect('0,0')).not.toHaveProperty('report');
    sight.nextPhase();
    order.refresh();
    expect(sight.canSee('6,-6')).toBe(true);
    expect(sight.canSee('7,-7')).toBe(false);
    expect(order.canSee('14,-14')).toBe(true);
    world.outposts.shift();
    sight.nextPhase();
    expect(sight.inspect('10,-10')).toMatchObject({ level: 'remembered', day: 1 });
    expect(order.inspect('10,-10').level).toBe('visible');
  });

  it('接近才查明全员，退远保留侦察日期，离开视野后地标与驻军都不实时更新', () => {
    const { world, army, guard, tiles } = field();
    const key = guard.tile;
    tiles.get(key)!.landmark = '秋灯镇';
    const sight = new Reconnaissance(world);
    expect(sight.inspect(key)).toEqual({ level: 'unknown' });
    army.tile = '2,0';
    sight.refresh();
    expect(sight.inspect(key)).toEqual({
      level: 'visible', tile: tiles.get(key), day: 1, phase: 'day', contact: { faction: '混沌', unit: 'creature_mobile_doll' },
    });
    army.tile = '5,0';
    sight.nextPhase();
    const report = { faction: '混沌', unit: 'creature_mobile_doll', day: 1, phase: 'night',
      troops: [{ unit: 'creature_mobile_doll', count: 8 }, { unit: 'creature_puppet_master', count: 8 }] };
    expect(sight.inspect(key)).toMatchObject({ level: 'scouted', report });
    army.tile = '2,0';
    guard.troops[1].count = 4;
    sight.nextPhase();
    expect(sight.inspect(key)).toMatchObject({ level: 'visible', day: 2, phase: 'day', report });
    army.tile = '0,0';
    guard.tile = '8,0';
    tiles.get(key)!.landmark = '新城';
    sight.nextPhase();
    expect(sight.inspect(key)).toMatchObject({ level: 'remembered', tile: { landmark: '秋灯镇' }, day: 2, phase: 'day', report });
    expect(sight.inspect(guard.tile)).toEqual({ level: 'remembered', tile: tiles.get(guard.tile), day: 1, phase: 'night' });
    army.tile = '5,0';
    sight.refresh();
    expect(sight.inspect(key)).toEqual({ level: 'scouted', tile: tiles.get(key), day: 2, phase: 'night' });
  });

  it('雾中隐藏地形和敌军不影响探路方向、路费或下令，到格才扩展情报', () => {
    const march = (hide: boolean) => {
      const { world, army, guard, tiles } = field();
      const goal = tiles.get('9,0')!;
      if (hide) {
        guard.tile = '9,0';
        tiles.get('5,0')!.terrain = 'cliff';
        goal.terrain = 'building';
      }
      const sight = new Reconnaissance(world);
      const route = sight.planner(army)(goal);
      const cost = sight.estimate(army, route);
      expect(sight.issue(army, goal)).toBe(true);
      expect(army.route).toEqual(['1,0', '2,0', '3,0', '4,0']);
      expect(sight.inspect('5,0')).toEqual({ level: 'unknown' });
      expect(sight.advance(army)).toBe('moved');
      expect(sight.canSee('5,0')).toBe(true);
      expect(sight.canSee('6,0')).toBe(false);
      return { route, cost };
    };
    expect(march(true)).toEqual(march(false));
  });

  it('旧情报不泄漏新驻军，进入视野后才阻路，拒绝落格不扣费也不刷新情报', () => {
    const { world, army, guard, tiles } = field();
    army.tile = '4,0';
    const sight = new Reconnaissance(world);
    army.tile = '0,0';
    guard.tile = '5,0';
    sight.nextPhase();
    sight.nextPhase();
    expect(sight.issue(army, tiles.get('6,0')!)).toBe(true);
    expect(army.route).toContain('5,0');
    expect(sight.advance(army)).toBe('moved');
    expect(sight.planner(army)(tiles.get('6,0')!)).not.toContain('5,0');
    for (let j = 0; j < 3; j++) expect(sight.advance(army)).toBe('moved');
    const revision = sight.revision;
    expect(sight.advance(army)).toBe('blocked');
    expect(sight.revision).toBe(revision);
    expect(army.tile).toBe('4,0');
    expect(army.troops[0].ap).toBe(76);
    expect(sight.issue(guard, tiles.get('4,0')!)).toBe(false);
  });

  it('预估用上次的路况和当前行动力，远处道路改变不会泄漏新费用', () => {
    const { world, army, guard, tiles } = field();
    guard.tile = '-8,0';
    const goal = tiles.get('6,0')!;
    const sight = new Reconnaissance(world);
    army.tile = '3,0';
    sight.refresh();
    army.tile = '0,0';
    goal.terrain = 'forest';
    sight.nextPhase();
    army.troops[0].ap = 6;
    const preview = sight.planner(army)(goal);
    const night = { day: 1, phase: 'night' }, day = { day: 2, phase: 'day' };
    expect(sight.estimate(army, preview)).toMatchObject({ totals: [36], turns: [night, day, day, day, day, day] });
    expect(sight.issue(army, goal)).toBe(true);
    expect(sight.advance(army)).toBe('moved');
    const before = sight.revision;
    expect(sight.advance(army)).toBe('rest');
    expect(sight.revision).toBe(before);
    expect(sight.inspect(goal.key)).toMatchObject({ level: 'remembered', day: 1, tile: { terrain: 'plain' } });
    expect(sight.nextPhase()).toEqual([army]);
    expect(sight.advance(army)).toBe('moved');
    expect(sight.inspect(goal.key)).toMatchObject({ level: 'visible', day: 2, phase: 'day', tile: { terrain: 'forest' } });
    expect(sight.estimate(army, army.route).totals).toEqual([27]);
  });

  it('河谷首夜可发现中立营火，全部举火恢复白天的共享视野，天明不遗留火光', () => {
    const world = createExpedition(land);
    const sight = new Reconnaissance(world);
    const visible = () => new Set([...sight.tiles.keys()].filter(key => sight.canSee(key)));
    const day = visible(), friends = world.armies.filter(a => a.faction === '生命');
    expect(friends.every(a => !a.torch)).toBe(true);
    expect(sight.signals.size).toBe(0);
    expect(sight.nextPhase()).toEqual([]);
    expect(visible().size).toBeLessThan(day.size);
    expect(new Set(sight.tiles.keys())).toEqual(day);
    expect(sight.signals.size).toBeGreaterThan(0);
    for (const key of sight.signals.keys()) expect(sight.inspect(key)).toEqual({ level: 'light' });
    for (const a of friends) sight.setTorch(a, true);
    expect(visible()).toEqual(day);
    sight.nextPhase();
    expect(sight.signals.size).toBe(0);
    expect(visible()).toEqual(day);
    expect(friends.every(a => a.torch)).toBe(true);
  });

  it('河谷开局只能看见桥头的三支中立队，过桥后无需换日就能查明对岸', () => {
    const world = createExpedition(land);
    const sight = new Reconnaissance(world);
    const enemies = () => world.armies.filter(a => a.faction !== '生命' && sight.canSee(a.tile));
    expect(enemies()).toHaveLength(3);
    const army = world.armies[0], goal = world.tiles.get('5,0')!;
    expect(sight.inspect(goal.key)).toEqual({ level: 'unknown' });
    for (let leg = 0; leg < 5 && army.tile !== goal.key; leg++) {
      expect(sight.issue(army, goal)).toBe(true);
      while (army.route.length) expect(sight.advance(army)).toBe('moved');
    }
    expect(army.tile).toBe(goal.key);
    expect(sight.inspect('0,0').level).toBe('remembered');
    expect(enemies().length).toBeGreaterThan(3);
  });

  it('四个外区都能沿已知路线逐段揭雾，即使河岸挡路也不会反复走到原处', () => {
    const original = createExpedition(land);
    for (const key of ['1,-28', '-32,7', '29,-10', '-5,32']) {
      const world = { ...original, armies: structuredClone(original.armies) };
      const sight = new Reconnaissance(world);
      const army = world.armies[0], goal = world.tiles.get(key)!;
      expect(sight.inspect(key).level).toBe('unknown');
      while (army.tile !== goal.key) {
        const size = sight.tiles.size;
        const exploring = !sight.tiles.has(key);
        expect(sight.issue(army, goal)).toBe(true);
        expect(army.route.every(k => sight.tiles.has(k))).toBe(true);
        const estimate = sight.estimate(army, army.route);
        expect(estimate.blocked).toBe(false);
        for (const turn of estimate.turns) {
          if (!sameTurn(world, turn)) expect(sight.nextPhase()).toEqual([army]);
          expect(world).toMatchObject(turn);
          expect(sight.advance(army)).toBe('moved');
        }
        expect(army.troops.map(t => t.ap)).toEqual(estimate.remaining);
        if (exploring) expect(sight.tiles.size).toBeGreaterThan(size);
        else expect(army.tile).toBe(key);
      }
    }
  });
});
