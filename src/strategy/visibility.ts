import { getHexRange, hexDistance, hexKey, type HexCoord } from '../core/hex';
import {
  advance, flying, forecast, nextPhase, own, pathTo, routesFrom,
  type Army, type Faction, type Phase, type Tile, type Troop, type Turn, type UnitId, type World,
} from './expedition';

export const sightRadius = {
  day: { army: 4, flight: 6, scout: 8, watchtower: 10, radar: 14 },
  night: { army: 3, flight: 4, scout: 5, watchtower: 6, radar: 14 },
} as const;
export const beaconRange = 3;

function observer(army: Army) {
  if (army.troops.some(t => t.unit === 'creature_nature_white_wolf' && t.count > 0)) return 'scout';
  return army.troops.every(t => flying(t) || t.count <= 0) ? 'flight' : 'army';
}

export function armySight(army: Army, phase: Phase) {
  if (!army.troops.some(t => t.count > 0)) return 0;
  return sightRadius[army.torch ? 'day' : phase][observer(army)];
}

// 普通视野只看见阵营和队首。近距离侦察也不应暴露对方行动力、行军命令和内部编号。
interface Contact {
  faction: Faction;
  unit: UnitId;
}
interface Report extends Contact, Turn {
  troops: readonly Pick<Troop, 'unit' | 'count'>[];
}
interface Observation extends Turn {
  contact?: Contact;
  report?: Report;
}
export type Intelligence<T extends Tile> =
  | { level: 'unknown' }
  | { level: 'light' }
  | ({ level: 'remembered' | 'visible' | 'scouted'; tile: T } & Observation);

// 每张地图、每个势力各自持有一份。只有观察发生时才复制情报，查询不接触视野外的真实对象。
export class Reconnaissance<T extends Tile> {
  private readonly chart = new Map<string, T>();
  private readonly memory = new Map<string, Observation>();
  private readonly visible = new Set<string>();
  private readonly close = new Set<string>();
  private readonly lights = new Map<string, HexCoord>();
  private readonly occupied: { tile: string }[] = [];
  revision = 0;

  constructor(private readonly world: World<T>, readonly side: Faction = '生命') {
    this.refresh();
  }

  get tiles(): ReadonlyMap<string, T> { return this.chart; }
  get signals(): ReadonlyMap<string, HexCoord> { return this.lights; }
  canSee(key: string) { return this.visible.has(key); }

  inspect(key: string): Intelligence<T> {
    if (this.lights.has(key)) return { level: 'light' };
    const tile = this.chart.get(key);
    if (!tile) return { level: 'unknown' };
    const level = !this.canSee(key) ? 'remembered' : this.close.has(key) ? 'scouted' : 'visible';
    return { level, tile, ...this.memory.get(key)! };
  }

  private observe(key: string, radius: number, detail: number) {
    const center = this.world.tiles.get(key);
    if (!center) return;
    for (const cell of getHexRange(center, radius)) {
      const k = hexKey(cell);
      if (!this.world.tiles.has(k)) continue;
      this.visible.add(k);
      if (detail >= 0 && hexDistance(center, cell) <= detail) this.close.add(k);
    }
    return { center, radius };
  }

  setTorch(army: Army, lit: boolean) {
    if (army.faction !== this.side || !this.world.armies.includes(army) || !armySight(army, this.world.phase)) return false;
    if (!!army.torch === lit) return true;
    army.torch = lit;
    if (this.world.phase === 'night') this.refresh();
    return true;
  }

  refresh() {
    const { day, phase, armies, tiles, outposts } = this.world;
    const observers: { center: T; radius: number }[] = [];
    this.visible.clear();
    this.close.clear();
    this.lights.clear();
    this.occupied.length = 0;
    for (const army of armies) {
      if (army.faction !== this.side) continue;
      const radius = armySight(army, phase);
      if (!radius) continue;
      const origin = this.observe(army.tile, radius, observer(army) === 'scout' ? 3 : 1);
      if (origin) observers.push(origin);
    }
    for (const post of outposts ?? []) {
      if (post.faction !== this.side) continue;
      const origin = this.observe(post.tile, sightRadius[phase][post.kind], -1);
      if (origin) observers.push(origin);
    }
    const contacts = new Map<string, Army>();
    for (const army of armies) {
      if (!army.troops.some(t => t.count > 0)) continue;
      if (this.canSee(army.tile)) {
        contacts.set(army.tile, army);
      } else {
        if (phase !== 'night' || !army.torch || army.faction === this.side) continue;
        const loc = tiles.get(army.tile);
        if (!loc || !observers.some(o => hexDistance(o.center, loc) <= o.radius + beaconRange)) continue;
        // 雾外只知道有一队兵。灯火不揭地、不写入驻军档案，不能通过路径查询读出兵种。
        this.lights.set(army.tile, { q: loc.q, r: loc.r });
      }
      this.occupied.push({ tile: army.tile });
    }
    for (const key of this.visible) {
      this.chart.set(key, { ...tiles.get(key)! });
      const army = contacts.get(key);
      const record: Observation = { day, phase };
      if (army && army.faction !== this.side) {
        const unit = army.troops.find(t => t.count > 0)!.unit;
        record.contact = { faction: army.faction, unit };
        const prev = this.memory.get(key)?.report;
        if (this.close.has(key)) {
          const troops = army.troops.filter(t => t.count > 0).map(({ unit, count }) => ({ unit, count }));
          record.report = { ...record.contact, day, phase, troops };
        } else if (prev?.faction === army.faction && prev.unit === unit) {
          record.report = prev;
        }
      }
      // 复查空地或发现不同队首时，清掉原驻军报告，不把旧情报附到新军团上。
      this.memory.set(key, record);
    }
    this.revision++;
  }

  // 只使用棋盘轮廓与探索记录。按轴坐标分行，预览不同方位时复用已算好的候选落点。
  private frontier(radius: number, costs: ReadonlyMap<string, number>) {
    const rows = new Map<number, Set<number>>();
    for (const { q, r, key } of this.world.tiles.values()) {
      if (this.chart.has(key)) continue;
      if (!rows.has(r)) rows.set(r, new Set());
      rows.get(r)!.add(q);
    }
    const offsets = getHexRange({ q: 0, r: 0 }, radius);
    const result: { tile: T; bias: number }[] = [];
    for (const [key, cost] of costs) {
      const tile = this.chart.get(key)!;
      let count = 0;
      for (const { q, r } of offsets) if (rows.get(tile.r + r)?.has(tile.q + q)) count++;
      // 揭开约一排新地格与向目标靠近一格同等重要，避免贴着河岸反复只探出一个角。
      if (count) result.push({ tile, bias: cost / 22 - count / (2 * radius + 1) });
    }
    return result;
  }

  // 军团驻留时也可能入夜或点灯。沿用预览函数时，只在情报变化后重建路径。
  planner(army: Army) {
    let revision = -1;
    let paths: ReturnType<typeof routesFrom>;
    let frontier: ReturnType<typeof this.frontier> | undefined;
    return (to: HexCoord) => {
      const key = hexKey(to);
      if (!this.world.tiles.has(key) || this.lights.has(key)) return [];
      if (revision !== this.revision) {
        if (army.faction !== this.side || !this.world.armies.includes(army) || !armySight(army, this.world.phase) || !this.chart.has(army.tile)) return [];
        paths = routesFrom({ tiles: this.chart, armies: this.occupied }, army);
        frontier = undefined;
        revision = this.revision;
      }
      if (this.chart.has(key)) return pathTo(paths, key);
      frontier ??= this.frontier(armySight(army, this.world.phase), paths.costs);
      let end = army.tile, best = Infinity;
      for (const { tile, bias } of frontier) {
        const score = hexDistance(tile, to) + bias;
        if (score >= best) continue;
        best = score;
        end = tile.key;
      }
      return pathTo(paths, end);
    };
  }

  estimate(army: Army, route: string[]) {
    // 旧命令只截到当前能看见的阻挡，不能把真实世界的驻军表交给预估。
    return forecast({ tiles: this.chart, armies: this.occupied, day: this.world.day, phase: this.world.phase }, army, route);
  }

  issue(army: Army, goal: HexCoord) {
    if (!own(army) || army.faction !== this.side || !this.world.armies.includes(army)) return false;
    const route = this.planner(army)(goal);
    if (!route.length) return false;
    army.route = route;
    return true;
  }

  advance(army: Army) {
    if (army.faction !== this.side || !armySight(army, this.world.phase)) return 'idle';
    const result = advance(this.world, army);
    if (result === 'moved') this.refresh();
    return result;
  }

  nextPhase() {
    const queued = nextPhase(this.world);
    this.refresh();
    return queued;
  }
}
