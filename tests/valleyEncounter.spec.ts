import { describe, expect, it } from 'vitest';
import { computeReachableHexes, getFootprintHexes, getHexNeighbors, getStepMoveCost, hexKey, hexToPixel, pixelToHex } from '../src/core/hex';
import { extractDeploymentPlacementsFromState, getDeploymentZoneHexKeys } from '../src/core/combat/deployment';
import { createEncounterBattle } from '../src/data/encounterBattle';
import { encounterMap } from '../src/data/maps/valleyEncounter';
import { SHRINE_FIELD_PROJECTION as projection } from '../src/data/maps/shrineField';
import { own } from '../src/strategy/expedition';
import { surveyGround } from '../src/strategy/encounterSurvey';
import { fieldStudy, localEncounter, locations, type Battlefield } from '../src/strategy/rehearsal';
import { Valley } from '../src/strategy/relief';
import { createExpedition } from '../src/strategy/valley';
import { Reconnaissance } from '../src/strategy/visibility';
import { runAiBattleToFinish } from './helpers/testUtils';

const world = createExpedition(new Valley());
const fields = (Object.keys(locations) as Battlefield[]).map(key => ({ key, name: locations[key].name }));

function site(key: string, from?: string) {
  const army = { ...world.armies[0], tile: key };
  const sight = new Reconnaissance({ ...world, armies: [army] });
  return localEncounter(army, 'day', sight, key, from)!;
}

describe('实地遭遇地形', () => {
  it('双方绕行后同一段矿轨、道路与山坡在接敌轴上反向，昼夜不改战术地形', () => {
    const a = site('-1,-7', '-2,-7');
    const b = site('-1,-7', '0,-7');
    expect(a.seed).toBe(b.seed);
    const left = a.survey!, right = b.survey!;
    expect(left.rail.length).toBeGreaterThan(5);
    expect(left.road.length).toBeGreaterThan(5);
    expect(left.cells).toHaveLength(19);
    for (const key of ['rail', 'road'] as const) {
      for (const [i, point] of left[key].entries()) {
        expect(point[0]).toBeCloseTo(-right[key][i][0], 4);
        expect(point[1]).toBeCloseTo(-right[key][i][1], 4);
      }
    }
    expect(left.cells.map(c => c.rise)).toEqual(right.cells.map(c => c.rise));
    expect(left.buildings[0].kind).toBe('mine');
    expect(left.buildings[0].v).toBeCloseTo(-right.buildings[0].v, 4);
    expect(encounterMap(a, 4)).toEqual(encounterMap({ ...structuredClone(a), phase: 'night' }, 4));
  });

  it('勘明的地格以外不采样轨道、矿井、院墙和道路，也不凭空生成林丛', () => {
    const tile = world.tiles.get('-1,-7')!;
    const known = new Map([[tile.key, tile]]);
    const { survey } = surveyGround(known, tile, tile);
    expect(survey.buildings).toHaveLength(0);
    expect(survey.cells).toHaveLength(1);
    expect(survey.road).toHaveLength(tile.path?.length ?? 0);
    expect(survey.rail).toHaveLength(tile.rail?.length ?? 0);
    expect(survey.wagon).toBeUndefined();
    const scene = { ...site(tile.key), survey };
    const tiles = Object.values(encounterMap(scene, 4).tiles);
    expect(tiles.some(t => t.terrain === 'forest' || t.terrain === 'rock')).toBe(false);
  });

  it('矿区、农田和聚落保留实地特征，矿车阻挡射界，田间掩体可供地面部队穿行', () => {
    const sight = new Reconnaissance(world);
    const features = (army: typeof world.armies[number]) => {
      const scene = localEncounter(army, 'day', sight, army.tile)!;
      return Object.values(createEncounterBattle(scene).tiles);
    };
    const pit = features(world.armies[4]), farm = features(world.armies[3]);
    expect(pit.some(t => t.feature === 'rail' && !t.blocksGround)).toBe(true);
    expect(pit.filter(t => t.feature === 'oreWagon')).toMatchObject([{ blocksGround: true, losObstruction: 'full' }]);
    expect(pit.some(t => t.feature === 'road' && t.moveCost === 1)).toBe(true);
    expect(farm.some(t => t.feature === 'field')).toBe(true);
    expect(farm.some(t => t.feature === 'stoneFence' && t.blocksGround && t.losObstruction === 'full')).toBe(true);
    expect(farm.some(t => t.feature === 'rack' && !t.blocksGround && t.moveCost === 2 && t.losObstruction === 'partial')).toBe(true);
    expect(site('-9,1').survey!.branchCount).toBeGreaterThanOrEqual(3);
  });

  it('同一规模的部队在旷野展开更宽，密林与夜间接敌更近，夜战保留原地形', () => {
    const center = world.tiles.get('-9,1')!;
    const base = site(center.key);
    const ground = (terrain: 'plain' | 'forest') => {
      const chart = new Map([[center.key, { ...center, terrain, field: false, path: undefined }]]);
      return { ...base, ...surveyGround(chart, chart.get(center.key)!, center) };
    };
    const meadow = ground('plain'), forest = ground('forest');
    const open = createEncounterBattle(meadow);
    const close = createEncounterBattle(forest);
    const dark = createEncounterBattle({ ...meadow, phase: 'night' });
    const distance = (state: typeof open) => Object.values(state.units).reduce((n, t) =>
      n + Math.abs(hexToPixel(t.pos, projection).x - 440), 0);
    expect(Object.keys(open.tiles).length).toBeGreaterThan(Object.keys(close.tiles).length);
    expect(distance(open)).toBeGreaterThan(distance(close));
    expect(distance(open)).toBeGreaterThan(distance(dark));
    expect(open.tiles).toEqual(dark.tiles);
  });

  it.each([
    ['0,0', 'bridge', 1], ['20,-26', 'rope', 1], ['-24,30', 'ford', 2], ['-19,30', 'ford', 2],
  ] as const)('%s 的过河通道按实际类型结算，深水不能绕过，四格兵可以通过', (key, type, cost) => {
    const scene = site(key);
    expect(scene.survey?.crossing?.kind).toBe(type);
    const map = new Map(Object.entries(encounterMap(scene, 4).tiles));
    const deck = [...map.values()].filter(t => t.feature === type);
    expect(deck.length).toBeGreaterThan(0);
    const banks = [...map.values()].filter(t => t.feature === 'road' && !t.blocksGround);
    expect(banks.some(t => hexToPixel(t, projection).x < 440)).toBe(true);
    expect(banks.some(t => hexToPixel(t, projection).x > 440)).toBe(true);
    for (const t of deck) {
      expect(t.blocksGround).toBe(false);
      expect(getStepMoveCost(t, 'ground', false)).toBe(cost);
      expect(getStepMoveCost(t, 'flying', false)).toBe(1);
    }
    const start = pixelToHex(232, 302, projection);
    const through = computeReachableHexes(start, 100, map, new Set(), 'ground', false, '2x2');
    const across = (k: string) => hexToPixel(map.get(k)!, projection).x > 638;
    expect([...through.costs.keys()].some(across)).toBe(true);
    const closed = computeReachableHexes(start, 100, map, new Set(deck.map(hexKey)), 'ground', false);
    expect([...closed.costs.keys()].some(across)).toBe(false);
  });

  it.each(['6,0', '-1,-29', '-2,-28', '0,-6', '-9,1', '-22,30', '6,4'])('%s 附近的可落脚地均可从中路抵达', key => {
    const scene = site(key);
    const map = new Map(Object.entries(encounterMap(scene, 4).tiles));
    const start = pixelToHex(237, 302, projection);
    const reach = computeReachableHexes(start, 300, map, new Set(), 'ground', false);
    for (const [id, tile] of map) {
      if (!tile.blocksGround && id !== hexKey(start)) expect(reach.costs.has(id)).toBe(true);
    }
  });
});

describe('河谷遭遇演练', () => {
  it('普通视野和记忆不透露兵力，侦察后只复制接敌双方的在场部队', () => {
    const trial = structuredClone(world);
    const [army] = trial.armies;
    const guard = trial.armies.find(a => !own(a))!;
    trial.armies = [army, guard];
    army.tile = '-3,0';
    guard.tile = '0,0';
    const sight = new Reconnaissance(trial);
    expect(localEncounter(army, 'day', sight, '99,99')).toBeUndefined();
    expect(localEncounter(army, 'day', sight, guard.tile)?.source).toBe('local');
    army.tile = '-1,0';
    sight.refresh();
    const scene = localEncounter(army, 'day', sight, guard.tile)!;
    expect(scene.source).toBe('scouted');
    expect(scene.field).toBe('bridge');
    expect(scene.right.troops).toEqual(guard.troops.map(({ unit, count }) => ({ unit, count })));
    guard.troops[0].count++;
    expect(scene.right.troops[0].count).not.toBe(guard.troops[0].count);
    army.tile = world.armies[0].tile;
    sight.refresh();
    expect(localEncounter(army, 'day', sight, guard.tile)?.source).not.toBe('scouted');
  });

  it('从对岸进攻必须过桥，绕到同岸后河水位于侧翼，地图时间和路线保持不变', () => {
    const trial = structuredClone(world);
    const [army] = trial.armies;
    trial.armies = [army];
    army.tile = '3,0';
    army.route = ['4,0', '5,0'];
    const sight = new Reconnaissance(trial);
    const revision = sight.revision;
    const before = structuredClone(trial);
    const frontal = localEncounter(army, 'day', sight, army.tile, '2,0')!;
    const flank = localEncounter(army, 'night', sight, army.tile, '4,0')!;
    expect(frontal.field).toBe('bridge');
    expect(flank.field).toBe('marsh');
    expect(flank.bank).not.toBe(0);
    expect(frontal.seed).toBe(flank.seed);
    expect(sight.revision).toBe(revision);
    expect(trial).toEqual(before);
  });

  it('各地驻军接敌时沿用实际兵种和兵力，交战不改变驻军与情报', () => {
    const trial = structuredClone(world);
    const [army] = trial.armies;
    for (const guard of world.armies.filter(a => !own(a))) {
      trial.armies = [army, structuredClone(guard)];
      const tile = trial.tiles.get(guard.tile)!;
      army.tile = getHexNeighbors(tile).map(hexKey).find(key => trial.tiles.get(key)?.terrain === 'plain') ??
        hexKey(getHexNeighbors(tile)[0]);
      const sight = new Reconnaissance(trial);
      const before = structuredClone(sight.inspect(guard.tile));
      const scene = localEncounter(army, trial.phase, sight, guard.tile)!;
      expect(scene.source).toBe('scouted');
      const battle = createEncounterBattle(scene);
      runAiBattleToFinish(battle, 150);
      expect(battle.winner, '驻军 ' + guard.id).toBeTruthy();
      expect(sight.inspect(guard.tile)).toEqual(before);
      expect(trial.armies[1]).toEqual(guard);
    }
  });

  it('河谷所有编队按兵种原样入场，阵位合法且不重叠', () => {
    for (const army of world.armies) {
      const scene = fieldStudy(world.armies[0], 'night', 'ridge');
      scene.right = army;
      const battle = createEncounterBattle(scene);
      const zone = getDeploymentZoneHexKeys(battle.tiles, 'right', projection);
      const troops = Object.values(battle.units).filter(u => u.side === 'right');
      expect(troops.map(u => [u.voxelBlueprintId, u.count])).toEqual(army.troops.map(t => [t.unit, t.count]));
      for (const u of troops) {
        for (const c of getFootprintHexes(u.pos, u.footprint)) expect(zone.delete(hexKey(c))).toBe(true);
      }
    }
  });

  it('空间随独立堆叠和占地改变，同队增员与昼夜切换不会重抽地形', () => {
    const scene = fieldStudy(world.armies[0], 'day', 'grove');
    const initial = createEncounterBattle(scene);
    const heavy = structuredClone(scene);
    heavy.left.troops[0].count *= 3;
    heavy.phase = 'night';
    expect(createEncounterBattle(heavy).tiles).toEqual(initial.tiles);
    heavy.left = { faction: '生命', troops: [heavy.left.troops[0]] };
    expect(Object.keys(createEncounterBattle(heavy).tiles).length).toBeLessThan(Object.keys(initial.tiles).length);
  });

  it.each(fields)('$name 的地面通道可容纳四格兵，开战采用已确认的布阵', field => {
    const scene = fieldStudy(world.armies[0], 'day', field.key);
    const initial = createEncounterBattle(scene);
    const tiles = new Map(Object.entries(initial.tiles));
    const start = Object.values(initial.units)[0].pos;
    const reach = computeReachableHexes(start, 90, tiles, new Set(), 'ground', false, '2x2');
    expect([...reach.costs.keys()].some(k => hexToPixel(tiles.get(k)!, projection).x > 600)).toBe(true);
    const positions = extractDeploymentPlacementsFromState(initial, 'left');
    const swapped = positions.map((entry, i) => ({ ...entry, slotIndex: 1 - i }));
    const battle = createEncounterBattle(scene, swapped);
    expect(extractDeploymentPlacementsFromState(battle, 'left')).toEqual(swapped.reverse());
    expect(() => createEncounterBattle(scene, [positions[0], positions[0]])).toThrow();
  });

  for (const phase of ['day', 'night'] as const) {
    it.each(fields)((phase === 'day' ? '白昼' : '夜晚') + ' · $name 五支军团都能分出胜负，重演不会带入战损或命令', field => {
      const before = structuredClone(world.armies);
      for (const army of world.armies.filter(own)) {
        const scene = fieldStudy(army, phase, field.key);
        const battle = createEncounterBattle(scene);
        runAiBattleToFinish(battle, 150);
        expect(battle.winner, '军团 ' + army.id).toBeTruthy();
        const fresh = createEncounterBattle(scene);
        expect(fresh.commandSeq).toBe(0);
        expect(fresh.winner).toBeNull();
        expect(Object.values(fresh.units).map(u => u.count)).toEqual([...scene.left.troops, ...scene.right.troops].map(t => t.count));
      }
      expect(world.armies).toEqual(before);
    });
  }
});
