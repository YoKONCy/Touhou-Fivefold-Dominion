import { getHexNeighbors, hexDistance, hexKey, type HexCoord } from '../core/hex';

export const terrainNames = {
  plain: '平原', forest: '森林', road: '道路', bridge: '木桥', slope: '山坡',
  rope: '索桥', ford: '浅滩', water: '河流', cliff: '峭壁', building: '建筑',
};
export type Terrain = keyof typeof terrainNames;
export interface Tile extends HexCoord {
  key: string;
  terrain: Terrain;
  elevation: number;
  // 西岸、渡河通道、东岸和河心岛分开编号，防止在曲流最窄处跨岸抄近路。
  bank: -1 | 0 | 1 | 2;
}

export const units = {
  creature_exorcist_blade: ['退魔剑士', 100],
  creature_ofuda_archer: ['御札弓手', 100],
  creature_omamori_samurai: ['御守武士', 100],
  creature_onbashira_steed: ['御柱天马', 150],
  creature_exorcism_cannon: ['破魔巨炮', 60],
  creature_hakurei_seraph: ['神使', 170],
  creature_nature_white_wolf: ['白狼哨', 100],
  creature_nature_wind_ranger: ['风神游侠', 100],
  creature_might_oni_vanguard: ['鬼族先锋', 100],
  creature_red_chain_warrior: ['赤链武者', 100],
  creature_lunar_slinger: ['玉兔掷弹兵', 100],
  creature_combat_mk2: ['战斗Ⅱ型', 100],
  creature_ferryman: ['摆渡人', 100],
  creature_headless_knight: ['无头骑士', 150],
  creature_puppet_master: ['密偶大师', 100],
  creature_mobile_doll: ['机动人形', 100],
} as const;

export type UnitId = keyof typeof units;
export type Faction = '生命' | '自然' | '力量' | '秩序' | '死亡' | '混沌';
export interface Troop {
  unit: UnitId;
  count: number;
  ap: number;
}
export interface Army {
  id: number;
  faction: Faction;
  tile: string;
  troops: Troop[];
  route: string[];
  left: boolean;
  // 白天可提前决定当晚是否举火，偏好跨回合保留。
  torch?: boolean;
}
export interface Outpost {
  faction: Faction;
  tile: string;
  kind: 'watchtower' | 'radar';
}
export type Phase = 'day' | 'night';
export interface Turn {
  day: number;
  phase: Phase;
}
export interface World<T extends Tile = Tile> extends Turn {
  tiles: ReadonlyMap<string, T>;
  armies: Army[];
  outposts?: Outpost[];
  stock: Record<string, number>;
}

export const own = (army: Army) => army.faction === '生命';
export const flying = (troop: Troop) => troop.unit === 'creature_hakurei_seraph';
export const daily = (troop: Troop) => units[troop.unit][1];
export const available = (army: Army) => Math.min(...army.troops.map(t => t.ap));
export const occupant = (world: World, tile: string) => world.armies.find(a => a.tile === tile);

// 只在夜晚结束时进入新的一日。预估和落格都使用相同的时序与补给上限。
export function followingTurn({ day, phase }: Turn): Turn {
  return phase === 'day' ? { day, phase: 'night' } : { day: day + 1, phase: 'day' };
}

export const sameTurn = (a: Turn, b: Turn) => a.day === b.day && a.phase === b.phase;

export function replenish(unit: UnitId, ap: number, phase: Phase) {
  const limit = units[unit][1];
  // 若未来有奇数额度，昼夜两份合计仍等于每日额度。
  const gain = phase === 'day' ? Math.floor(limit / 2) : Math.ceil(limit / 2);
  return Math.min(limit, ap + gain);
}

const groundCost: Record<Terrain, number> = {
  plain: 6, forest: 9, road: 4, bridge: 4, slope: 9,
  rope: 8, ford: 12, water: Infinity, cliff: Infinity, building: Infinity,
};

export function stepCost(troop: Troop, from: Tile, to: Tile) {
  if (hexDistance(from, to) !== 1 || to.terrain === 'building' || to.terrain === 'cliff') return Infinity;
  if (flying(troop)) return 6;
  // 索桥和浅滩承不住巨炮。三条过河通道都只开放轴线前后两格。
  const light = (t: Tile) => t.terrain === 'rope' || t.terrain === 'ford';
  if (troop.unit === 'creature_exorcism_cannon' && (light(from) || light(to))) return Infinity;
  if (to.terrain === 'water' || from.terrain === 'water') return Infinity;
  if (from.bank === 0 || to.bank === 0) {
    if (from.r !== to.r) return Infinity;
  } else if (from.bank !== to.bank) return Infinity;
  const rise = to.elevation - from.elevation;
  const graded = (t: Tile) => t.terrain === 'road' || t.terrain === 'bridge' || light(t);
  if (!graded(from) || !graded(to)) {
    if (Math.abs(rise) > 22) return Infinity;
  }
  return groundCost[to.terrain] + (!graded(to) && rise > 7 ? 3 : 0);
}

// 规划只需要地形和占格。既可传全局状态，也可传某一方已经掌握的地形和驻军位置。
type Occupation = { armies: readonly Pick<Army, 'tile'>[] };
export function routesFrom(world: Pick<World, 'tiles'> & Occupation, army: Army) {
  const costs = new Map<string, number>([[army.tile, 0]]);
  const previous = new Map<string, string>();
  const occupied = new Set(world.armies.map(a => a.tile));
  // 费用均为正整数。按累计行动力分桶，只遍历有候选格的队列，不重复排序整张开放表。
  const open: string[][] = [[army.tile]];
  const leader = army.troops.find(t => t.unit === 'creature_exorcism_cannon')
    ?? army.troops.find(t => !flying(t)) ?? army.troops[0];
  for (let distance = 0; distance < open.length; distance++) {
    const bucket = open[distance];
    if (!bucket) continue;
    while (bucket.length) {
      const current = bucket.pop()!;
      if (distance !== costs.get(current)) continue;
      const from = world.tiles.get(current)!;
      for (const neighbor of getHexNeighbors(from)) {
        const key = hexKey(neighbor);
        const to = world.tiles.get(key);
        if (!to || occupied.has(key)) continue;
        const cost = distance + stepCost(leader, from, to);
        if (cost >= (costs.get(key) ?? Infinity)) continue;
        costs.set(key, cost);
        previous.set(key, current);
        (open[cost] ??= []).push(key);
      }
    }
  }
  return { costs, previous };
}

export function pathTo(paths: ReturnType<typeof routesFrom>, goal: string) {
  const route: string[] = [];
  for (let key = goal; paths.previous.has(key); key = paths.previous.get(key)!) route.push(key);
  return route.reverse();
}

export function forecast(world: Pick<World, 'tiles' | 'day' | 'phase'> & Partial<Occupation>, army: Army, route: string[]) {
  const remaining = army.troops.map(t => t.ap);
  const totals = remaining.map(() => 0);
  const turns: Turn[] = [];
  let turn: Turn = { day: world.day, phase: world.phase };
  let from = world.tiles.get(army.tile)!;
  for (const key of route) {
    const to = world.tiles.get(key);
    if (!to || world.armies?.some(a => a.tile === key)) break;
    const costs = army.troops.map(t => stepCost(t, from, to));
    // 旧路线可能因为重新侦察而中断。不能把无法通过的路段当成原地等待。
    if (costs.some((c, i) => c > daily(army.troops[i]))) break;
    while (costs.some((c, i) => c > remaining[i])) {
      turn = followingTurn(turn);
      army.troops.forEach((t, i) => { remaining[i] = replenish(t.unit, remaining[i], turn.phase); });
    }
    costs.forEach((c, i) => {
      remaining[i] -= c;
      totals[i] += c;
    });
    turns.push(turn);
    from = to;
  }
  return { turns, totals, remaining, arrival: turn, blocked: turns.length < route.length };
}

export function issueOrder(world: World, army: Army, goal: string) {
  if (!own(army) || !world.armies.includes(army)) return false;
  const route = pathTo(routesFrom(world, army), goal);
  if (!route.length) return false;
  army.route = route;
  return true;
}

export function cancelOrder(army: Army) {
  army.route = [];
}

// 预览与实际到格分开。每步重新检查占格、地形、全队余额，通过后才一起扣费。
export function nextStep(world: World, army: Army) {
  if (!own(army) || !world.armies.includes(army) || !army.route.length) return { state: 'idle' } as const;
  const from = world.tiles.get(army.tile), to = world.tiles.get(army.route[0]);
  if (!from || !to || occupant(world, to.key)) return { state: 'blocked' } as const;
  const costs = army.troops.map(t => stepCost(t, from, to));
  if (costs.some((cost, i) => cost > daily(army.troops[i]))) return { state: 'blocked' } as const;
  if (costs.some((cost, i) => cost > army.troops[i].ap)) return { state: 'rest' } as const;
  return { state: 'ready', from, to, costs } as const;
}

export function advance(world: World, army: Army) {
  const step = nextStep(world, army);
  if (step.state !== 'ready') return step.state;
  army.troops.forEach((troop, i) => { troop.ap -= step.costs[i]; });
  army.left = 2 * step.to.q + step.to.r < 2 * step.from.q + step.from.r;
  army.tile = step.to.key;
  army.route.shift();
  return 'moved';
}

export function nextPhase(world: World) {
  const next = followingTurn(world);
  world.day = next.day;
  world.phase = next.phase;
  const resume: Army[] = [];
  for (const army of world.armies) {
    army.troops.forEach(t => { t.ap = replenish(t.unit, t.ap, world.phase); });
    if (own(army) && army.route.length) resume.push(army);
  }
  return resume;
}
