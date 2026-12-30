import { getHexNeighbors, hexKey, hexToPixel, offsetToAxial, pixelToHex, type HexTile, type LandFeature, type TerrainType } from '@core/hex';
import { wash } from '@core/terrainNoise';
import type { Encounter } from '../../strategy/rehearsal';
import { SHRINE_FIELD_PROJECTION as projection } from './shrineField';
import { depth, fieldPoint, fieldRelief, stride, type FieldRelief } from './fieldRelief';

// 以普通地表的投影坐标描述地形。通行掩码、桥板和水岸共用以下几条曲线。
export function channel(y: number, scene?: Encounter) {
  const u = (y - 302) / 170;
  const river = scene?.survey?.crossing;
  if (scene && river) {
    const shift = 65 * river.skew * u + 23 * river.bend * u * u;
    const ripple = 5 * Math.sin(u * 5 + scene.seed);
    return { x: 440 + shift + ripple, half: river.half + ripple * 0.7 + Math.sin(3 * u) * 5 };
  }
  const x = 440 + 20 * u + 13 * Math.sin(u * 3.7);
  return { x, half: 79 + 14 * u + 7 * Math.sin(u * 5) };
}

export function deck(x: number, scene?: Encounter) {
  const pass = scene?.survey?.crossing;
  if (pass?.kind === 'rope') return 309 - 8 * ((x - 440) / 109) ** 2;
  if (pass?.kind === 'ford') return 302 + Math.sin((x - 440) / 50) * 6;
  return 297 + 11 * ((x - 440) / 134) ** 2;
}

export function deckHalfWidth(scene: Encounter) {
  const kind = scene.survey?.crossing?.kind;
  return kind === 'rope' ? 24 : kind === 'ford' ? 29 : 33;
}

export function spanRadius(scene: Encounter) {
  const river = scene.survey?.crossing;
  return river ? 11 * Math.ceil((river.half + 26 + 17 * Math.abs(river.skew)) / 11) : 132;
}

export function margin(x: number, scene: Encounter) {
  const { seed, survey } = scene;
  if (survey?.shore) {
    const u = Math.max(0, Math.min(11.999, 6 + 2 * (x - 440) / stride));
    const i = Math.floor(u), s = u - i;
    const coast = survey.shore[i] + (survey.shore[i + 1] - survey.shore[i]) * s * s * (3 - 2 * s);
    return coast * depth + (wash(x / 48, seed) - 0.5) * 14;
  }
  return 93 + 20 * Math.sin(x / 63 + seed) + 13 * Math.sin(x / 31 + seed / 2)
    - 25 * Math.exp(-(((x - 406) / 108) ** 2));
}

export function track(x: number, scene: Encounter) {
  if (scene.field === 'bridge') return deck(Math.max(310, Math.min(570, x)), scene) + 4 * Math.sin((x - 440) / 40);
  if (scene.field === 'marsh') return 302 - scene.bank * (9 + 14 * Math.sin(x / 96 + scene.seed));
  return 302 + 18 * Math.sin((x - 440) / 92) + 7 * Math.sin(x / 37 + scene.seed);
}

function surveyedCover(land: FieldRelief, scene: Encounter, x: number, y: number): TerrainType {
  // 道路和轨道穿过林带、田地时保持通畅。保留贯通的中线和双方布阵所需的落脚地。
  if (land.road(x, y) < 20 || land.rail(x, y) < 14 || Math.abs(y - 302) < 25) return 'plain';
  const patch = land.noise(x, y, 54, scene.seed);
  const scatter = land.noise(x, y, 21, scene.seed + 829);
  const forest = land.forest(x, y), cliff = land.cliff(x, y);
  const rise = land.hill(x, y), yard = land.yard(x, y);
  const flank = Math.abs(y - 302);
  const deployment = Math.abs(Math.abs(x - 440) - 212) < 54 && flank < 83;
  if (!deployment && (cliff > 0.4 && patch + scatter * 0.48 > 1 - cliff * 0.46
    || yard > 0.42 && yard < 0.70 && scatter > 0.39)) return 'rock';
  if (land.crop(x, y) > 0.31) return scatter > 0.78 && patch > 0.43 ? 'forest' : 'plain';
  if (forest > 0.16 && patch * 0.55 + scatter * 0.45 > 0.75 - forest * 0.45) return 'forest';
  if (flank > 40 && patch * 0.56 + rise * 0.37 + cliff * 0.24 > 0.51 && yard < 0.38) return 'highland';
  return 'plain';
}

function coverAt(scene: Encounter, x: number, y: number, land?: FieldRelief): TerrainType {
  const { seed, field, woods, crags, heights, bank } = scene;
  const side = Math.sign(y - 302), d = Math.abs(y - 302);
  const center = Math.abs(x - 440);
  if (field === 'bridge') {
    const river = channel(y, scene);
    if (Math.abs(x - river.x) < river.half) {
      return Math.abs(y - deck(x, scene)) < deckHalfWidth(scene) ? 'plain' : 'water';
    }
    if (Math.abs(x - river.x) < river.half + 28 || (center < spanRadius(scene) + 25 && d < 55)) return 'plain';
  }
  if (field === 'marsh' && (y - 302) * bank > margin(x, scene)) return 'water';
  if (land) return surveyedCover(land, scene, x, y);
  // 留足两格宽兵种的过道。高地横跨多格，小片岩柱和林丛只生在路肩以外。
  if (d < 28 || Math.abs(y - track(x, scene)) < 24) return 'plain';
  const patch = wash(x / 58 + seed, y / 33);
  const rough = wash(x / 22, y / 17 + seed);
  const onRise = d > 53 && patch + heights * side * 0.17 > (field === 'ridge' ? 0.49 : 0.71);
  if (onRise) return 'highland';
  if (center < 168 || d > 72 || center > 260) {
    if (rough > 0.89 - crags * (0.16 + scene.cragBias * side * 0.15) && patch < 0.6) return 'rock';
    if (rough < 0.12 + woods * (0.22 + scene.woodBias * side * 0.2) && patch > 0.25) return 'forest';
  }
  return 'plain';
}

function featureAt(scene: Encounter, x: number, y: number, terrain: TerrainType, land?: FieldRelief): LandFeature {
  if (terrain === 'water') return 'river';
  if (terrain === 'highland') return 'ridge';
  if (terrain === 'forest') return land && land.crop(x, y) > 0.31 ? 'rack' : 'wood';
  if (terrain === 'rock') return land && land.yard(x, y) > 0.42 ? 'stoneFence' : 'rockFace';
  if (scene.field === 'bridge' && Math.abs(y - deck(x, scene)) < deckHalfWidth(scene)) {
    const crossing = scene.survey?.crossing?.kind ?? 'bridge';
    const river = channel(y, scene);
    if (crossing === 'ford' ? Math.abs(x - river.x) < river.half : Math.abs(x - 440) <= spanRadius(scene)) return crossing;
  }
  if (!land) return Math.abs(y - track(x, scene)) < 17 ? 'road' : 'meadow';
  if (land.rail(x, y) < 14) return 'rail';
  if (land.road(x, y) < 20) return 'road';
  if (land.crop(x, y) > 0.31) return 'field';
  return land.yard(x, y) > 0.36 ? 'street' : 'meadow';
}

// 从中线沿平地扩散，再按要移开的围墙和岩块数量向外逐层查找出口。
// 每片封闭空地只开一条路。河岸、桥面、浅滩和矿车都不能被修整算法改写。
function connectPockets(tiles: Record<string, HexTile>) {
  const reached = new Set<HexTile>();
  const rim = new Map<HexTile, HexTile>();
  const all = Object.values(tiles);
  const center = tiles[hexKey(offsetToAxial(10, 10))];
  const start = center.blocksGround ? all.find(t => !t.blocksGround)! : center;
  const around = (tile: HexTile) => getHexNeighbors(tile).map(c => tiles[hexKey(c)]).filter(Boolean);
  function barrier(tile: HexTile, prev: HexTile) {
    if ((tile.feature === 'stoneFence' || tile.feature === 'rockFace') && !rim.has(tile)) rim.set(tile, prev);
  }
  function flood(source: HexTile) {
    const pending = [source];
    reached.add(source);
    while (pending.length) {
      const a = pending.pop()!;
      for (const b of around(a)) {
        if (b.blocksGround) barrier(b, a);
        else if (!reached.has(b)) {
          reached.add(b);
          pending.push(b);
        }
      }
    }
  }
  flood(start);
  const groundCount = all.filter(t => !t.blocksGround).length;
  if (reached.size === groundCount) return;
  for (const wall of rim.keys()) {
    if (!wall.blocksGround) continue;
    const across = around(wall);
    if (!across.some(b => !b.blocksGround && !reached.has(b))) {
      for (const tile of across) barrier(tile, wall);
      continue;
    }
    for (let p = wall; p.blocksGround; p = rim.get(p)!) {
      const street = p.feature === 'stoneFence';
      p.terrain = street ? 'plain' : 'highland';
      p.feature = street ? 'street' : 'ridge';
      p.elevation = street ? 1 : 2;
      p.blocksGround = false;
      p.moveCost = 1;
      p.losObstruction = 'none';
    }
    flood(wall);
  }
  // 曲岸在战场边缘偶尔会截出一小块对岸，不将它纳入可落脚范围。
  for (const tile of all) if (!tile.blocksGround && !reached.has(tile)) delete tiles[hexKey(tile)];
}

// 林地和旷野共用一套秋色地表。实地遇敌时，按植被、坡地和院落密度分别调整侧翼空间和接敌距离。
export function openGround(scene: Encounter) {
  if (!scene.survey || scene.field !== 'grove') return 0;
  const yards = scene.survey.cells.filter(t => t.terrain === 'building').length;
  return Math.max(0, 1 - scene.woods - scene.crags - yards / 6);
}

export function encounterMap(scene: Encounter, occupiedCells: number) {
  const tiles: Record<string, HexTile> = {};
  const land = scene.survey && fieldRelief(scene.survey);
  const wagon = scene.survey?.wagon;
  const wagonCell = wagon && hexKey(pixelToHex(...fieldPoint(...wagon), projection));
  // 占地决定两翼和纵深。队内人数和昼夜变化都不重抽地形。
  const scale = Math.min(9, Math.max(0, occupiedCells - 2));
  const radiusX = 295 + scale * 10 + (scene.field === 'ridge' ? 14 : 0);
  const flank = scene.field === 'marsh' ? 13 : openGround(scene) * (18 - 2 * scale);
  const radiusY = 103 + scale * 6 + flank;
  for (let row = -14; row < 34; row++) {
    for (let col = -14; col < 34; col++) {
      const pos = offsetToAxial(col, row);
      const { x, y } = hexToPixel(pos, projection);
      const edge = (Math.abs(x - 440) / radiusX) ** 3 + (Math.abs(y - 302) / radiusY) ** 2.6;
      const contour = land ? land.noise(x, y, 52, scene.seed) : wash(x / 52, y / 52 + scene.seed);
      if (edge > 0.94 + 0.12 * contour) continue;
      const key = hexKey(pos);
      let terrain = coverAt(scene, x, y, land);
      let feature = featureAt(scene, x, y, terrain, land);
      if (key === wagonCell && feature === 'rail') {
        terrain = 'rock';
        feature = 'oreWagon';
      }
      const blocksGround = terrain === 'rock' || terrain === 'water';
      const decorSeed = (Math.imul(col + 31, 73856093) ^ Math.imul(row + 29, 19349663) ^ scene.seed) >>> 0;
      tiles[key] = {
        ...pos, terrain, feature, decorSeed, blocksGround,
        moveCost: blocksGround ? 99 : terrain === 'forest' || feature === 'ford' ? 2 : 1,
        elevation: terrain === 'water' ? 0 : terrain === 'rock' ? 3 : terrain === 'highland' ? 2 : 1,
        losObstruction: terrain === 'rock' ? 'full' : terrain === 'forest' ? 'partial' : 'none',
      };
    }
  }
  if (land) connectPockets(tiles);
  // 尺寸为实际格坐标的包围范围，所有通行和射程计算仍使用六边形坐标。
  const rows = Object.values(tiles).map(t => t.r);
  const cols = Object.values(tiles).map(t => t.q + Math.floor(t.r / 2));
  return { tiles, width: Math.max(...cols) - Math.min(...cols) + 1, height: Math.max(...rows) - Math.min(...rows) + 1 };
}
