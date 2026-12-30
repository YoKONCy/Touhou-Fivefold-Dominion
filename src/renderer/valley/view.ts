import { WORLD } from '../../strategy/regions';
import { atlas } from './atlas';
import { createCampaign } from './campaign';
import { encounterTheatre } from './rehearsal';
import type { ValleyTile } from '../../strategy/valley';
import './view.css';
import { dotModels } from '../sprites/dot';
import { setModelEdition } from '../sprites/modelEdition';
import { marchFactions, marchRoster } from './marchRoster';
import { actionSeconds, bridgeActions, demonstrate, type Demonstration } from './marchSprites';
import { bridgeTime, marchFocus } from './march';
import { valleyPlayer } from './motion';
import { WIDTH, HEIGHT, bridge } from './relief';
import { spatialPlayer } from './spatial/player';
import { DEGREE, wrapAngle, type Vec } from './spatial/camera';
import { compass } from './spatial/compass';
import { SOUTH_UNIT } from './spatial/terrain';

const stage = document.querySelector('main')!;
const scene = document.getElementById('scene')!;
const canvas = document.querySelector<HTMLCanvasElement>('#landscape')!;
const time = document.getElementById('time')!;
let zoom = 1.09, x = 639, y = 391, scale = 1;
let night = false;
const march = document.getElementById('march')!;
const pause = document.getElementById('pause')!;
const unitButton = document.getElementById('unit')!;
const params = new URLSearchParams(location.search);
const strategic = !params.has('scenery') && (stage.hasAttribute('data-strategy') || params.has('strategy'));
const compareModels = strategic && params.has('art') && import.meta.env?.DEV;
// 建军团面板前先选绘谱，首帧与地图上的领队保持一致。
let originalModels = params.get('art') === 'old';
let volume = params.get('volume') !== '0';
setModelEdition(originalModels ? undefined : dotModels);
let marching = !strategic && (stage.hasAttribute('data-march') || params.has('march'));
const roster = document.querySelector<HTMLSelectElement>('#march-roster')!;
const factions = Object.keys(marchFactions) as (keyof typeof marchFactions)[];
// 演武链接可按顺序列出几名角色，方便在同一角度逐个翻看。手动选到名单之外就回到完整名册。
const selection = (params.get('march') ?? '').split(',').map(key => marchRoster.findIndex(unit =>
  unit.key === key || unit.id === key || unit.faction === key)).filter(i => i >= 0);
const groupOrder = [...new Set(selection)];
let unitIndex = groupOrder[0] ?? 0;
function adjacentUnit(step: 1 | -1) {
  const i = groupOrder.indexOf(unitIndex);
  if (i >= 0 && groupOrder.length > 1) return groupOrder[(i + step + groupOrder.length) % groupOrder.length];
  return (unitIndex + step + marchRoster.length) % marchRoster.length;
}
if (!strategic) {
  for (const [i, faction] of factions.entries()) {
    const group = document.createElement('optgroup');
    group.label = (i + 1) + ' · ' + marchFactions[faction];
    for (const unit of marchRoster) {
      if (unit.faction === faction) group.append(new Option(marchFactions[faction] + ' · ' + unit.name, unit.key));
    }
    roster.append(group);
  }
  roster.onchange = () => {
    selectUnit(marchRoster.findIndex(unit => unit.key === roster.value));
    roster.blur();
  };
}
let showcase = marching && params.has('actions');
let paused = showcase || (marching && params.has('idle')), follow = false;
let marchTime = paused ? bridgeTime : 0;
let demoTime = 0;
let demoAction: Demonstration | undefined;

function supports(action: Demonstration) {
  return !originalModels && !!dotModels.get(marchRoster[unitIndex].id)?.poses?.[action];
}

function secondGesture() {
  if (supports('throw')) return 'throw';
  return supports('melee') ? 'melee' : 'followup';
}

function playGesture(state: Demonstration) {
  if (!marching || (state !== 'attack' && state !== 'hit' && !supports(state))) return;
  demoAction = state;
  demoTime = 0;
}

function bridgeActor() {
  const id = marchRoster[unitIndex].id;
  if (demoAction) return demonstrate(id, demoAction, demoTime);
  if (showcase) {
    // 一轮呼吸后再出招，剑士的追击紧跟首刀，其余动作之间留出还原站姿的时间。
    let t = demoTime;
    if (t < actionSeconds.idle) return demonstrate(id, 'idle', t);
    t -= actionSeconds.idle;
    for (const action of bridgeActions) {
      if (action !== 'attack' && action !== 'hit' && !supports(action)) continue;
      if (t < actionSeconds[action]) return demonstrate(id, action, t);
      t -= actionSeconds[action];
      const gap = action === 'attack' && supports('followup') ? 0.08 : 0.65;
      if (t < gap) return demonstrate(id, 'idle', t);
      t -= gap;
    }
    demoTime = 0;
  }
  return paused ? demonstrate(id, 'idle', demoTime) : id;
}

function followCompany() {
  const target = marchFocus(marchTime);
  x = target.x;
  y = space ? bridge.axis(target.x) : target.y;
  camera();
}

function marchControls() {
  march.hidden = strategic;
  document.getElementById('hexes')!.hidden = !strategic || !!campaign?.view.gallery;
  document.getElementById('gallery')!.hidden = !strategic;
  document.getElementById('depart')!.hidden = strategic || marching;
  document.getElementById('return')!.hidden = !strategic;
  march.setAttribute('aria-pressed', String(marching));
  pause.hidden = !marching;
  unitButton.hidden = !marching;
  const current = marchRoster[unitIndex], next = marchRoster[adjacentUnit(1)];
  roster.hidden = !marching;
  document.querySelector('header h1')!.toggleAttribute('hidden', marching);
  if (marching) roster.value = current.key;
  const moves = ['攻击 (J)', supports('throw') ? '投掷 (O)' : supports('melee') ? '近身 (O)' : supports('followup') ? '追击 (O)' : '',
    supports('cast') ? '施法 (K)' : '', supports('guard') ? '防御 (I)' : '', '受击 (L)'];
  const depth = space && !originalModels ? (volume ? '切换平面绘制 (P)' : '启用微立体 (P)') : '';
  unitButton.title = [current.name, `切换为${next.name} (U)`, '上一个 (Shift+U)', '阵营 (1 – 6)', '新旧模型 (B)', depth, ...moves].filter(Boolean).join(' · ');
  unitButton.setAttribute('aria-label', `切换为${next.name}`);
  const reset = document.getElementById('home')!;
  const label = strategic ? '定位军团' : marching ? '跟随队伍' : '回到桥心';
  reset.title = label + ' (Home)' + (space ? ' · Q / E 转动镜头' : '');
  reset.setAttribute('aria-label', label);
  pause.setAttribute('aria-pressed', String(paused));
  pause.setAttribute('aria-label', paused ? '继续行军' : '暂停行军');
}

function savePreview() {
  const url = new URL(location.href);
  for (const key of ['march', 'idle', 'actions']) url.searchParams.delete(key);
  if (marching) {
    const list = groupOrder.length ? groupOrder : [unitIndex];
    url.searchParams.set('march', list.map(i => marchRoster[i].key).join(','));
    if (paused) url.searchParams.set(showcase ? 'actions' : 'idle', '');
  }
  history.replaceState(history.state, '', url);
}

function toggleMarch() {
  if (strategic) return;
  marching = !marching;
  showcase = false;
  demoAction = undefined;
  paused = false;
  marchTime = 0;
  savePreview();
  marchControls();
  home();
}

function selectUnit(index: number) {
  if (!marching || index < 0) return;
  unitIndex = index % marchRoster.length;
  const indexInGroup = groupOrder.indexOf(unitIndex);
  if (indexInGroup < 0) groupOrder.length = 0;
  else if (indexInGroup > 0) groupOrder.push(...groupOrder.splice(0, indexInGroup));
  savePreview();
  demoAction = undefined;
  demoTime = 0;
  marchControls();
  render();
}

function refreshModels() {
  campaign?.refreshModels();
  render();
}

function togglePause() {
  if (!marching) return;
  paused = !paused;
  showcase = false;
  savePreview();
  demoAction = undefined;
  demoTime = 0;
  marchControls();
}

function initialZoom() {
  return Math.min(1.87, Math.max(1.5, 1690 / innerWidth));
}

function minZoom() {
  if (space) return space.camera.minimum;
  if (!strategic) return 1;
  const w = stage.clientWidth, h = stage.clientHeight;
  return Math.min(w / (WORLD.east - WORLD.west), h / (WORLD.south - WORLD.north)) /
    Math.max(w / WIDTH, h / HEIGHT);
}

function syncCamera() {
  if (!space) return;
  x = space.camera.x;
  y = space.camera.v;
  scale = space.camera.scale;
  zoom = space.camera.zoom;
}

function camera(resizing = false) {
  const w = stage.clientWidth, h = stage.clientHeight;
  if (!w || !h) return;
  if (space) {
    try {
      space.resize(w, h);
      if (!resizing) space.camera.set(x, y, zoom);
      syncCamera();
    } catch (error) {
      fallback(error);
    }
    return;
  }
  zoom = Math.max(minZoom(), zoom);
  scale = Math.max(w / WIDTH, h / HEIGHT) * zoom;
  const rx = w / (2 * scale), ry = h / (2 * scale);
  const bounds = strategic ? WORLD : { west: 0, east: WIDTH, north: 0, south: HEIGHT };
  const limit = (n: number, low: number, high: number, radius: number, pad: number) =>
    radius * 2 >= high - low ? (low + high) / 2 :
      Math.max(low + radius - pad, Math.min(high - radius + pad, n));
  // 让最外圈的军团也能从指令栏后方移出。
  x = limit(x, bounds.west, bounds.east, rx, strategic ? 35 / scale : 0);
  y = limit(y, bounds.north, bounds.south, ry, strategic ? 66 / scale : 0);
  world?.view(x, y, rx, ry, scale);
  if (!world || world.coreVisible()) player?.view(x, y, rx, ry, scale * window.devicePixelRatio);
  scene.style.transform = `translate(${Math.round(w / 2 - x * scale)}px,${Math.round(h / 2 - y * scale)}px) scale(${scale})`;
}

function locate(tile: ValleyTile, soft = false) {
  if (space) {
    const c = space.camera, p = c.at(tile.x, tile.v);
    if (soft && p.depth > c.near && Math.abs(p.u - c.width / 2) < c.width * 0.33 &&
        Math.abs(p.v - c.height / 2) < c.height * 0.25) return;
    space.stopZoom();
    if (!soft && zoom < 0.85) zoom = initialZoom();
    // 始终把部队放到屏幕中心略偏上的位置，不能沿地图正南偏移。
    const distance = (innerWidth <= 700 ? 55 : 26) / (zoom * c.baseScale);
    x = tile.x - c.right[2] * distance;
    y = tile.v + c.right[0] * distance / SOUTH_UNIT;
    camera();
    return;
  }
  if (soft && Math.abs(tile.x - x) * scale < innerWidth * 0.33 &&
      Math.abs(tile.y - y) * scale < innerHeight * 0.25) return;
  if (!soft && zoom < 0.85) zoom = initialZoom();
  x = tile.x;
  y = tile.y + (innerWidth <= 700 ? 50 : 24) / scale;
  camera();
}

function home() {
  space?.stopZoom();
  if (space) {
    space.orbit.stop();
    space.camera.resetOrientation();
    if (strategic) zoom = initialZoom();
  }
  if (strategic) {
    campaign?.locate();
    return;
  }
  follow = marching;
  if (follow) {
    zoom = paused ? (space ? 4.35 : 3.45) : 2.06;
    followCompany();
    return;
  }
  x = 639;
  y = space ? 478 : 391;
  zoom = 1.09;
  camera();
}
function overview() {
  if (!strategic) return;
  x = (WORLD.west + WORLD.east) / 2;
  space?.stopZoom();
  space?.orbit.stop();
  y = space ? 528 : (WORLD.north + WORLD.south) / 2;
  zoom = minZoom();
  camera();
}
function magnify(factor: number, u = innerWidth / 2, v = innerHeight / 2, direct = false) {
  if (space) {
    space.zoom(factor, u, v, direct);
    syncCamera();
    return;
  }
  const next = Math.max(minZoom(), Math.min(3.7, zoom * factor));
  x += (u - innerWidth / 2) * (1 - zoom / next) / scale;
  y += (v - innerHeight / 2) * (1 - zoom / next) / scale;
  zoom = next;
  camera();
}
function setNight(dark: boolean) {
  if (night === dark) return;
  night = dark;
  time.setAttribute('aria-pressed', String(night));
  player?.setNight(night);
}
function toggleTime() {
  if (campaign && !campaign.view.gallery) return;
  setNight(!night);
  render();
}
function toggleClean() {
  document.body.classList.toggle('clean');
}

const pointers = new Map<number, PointerEvent>();
let mouse: { u: number; v: number } | undefined;
function terrainPoint(u: number, v: number): [number, number] {
  if (space) return [u, v];
  return [x + (u - stage.clientWidth / 2) / scale, y + (v - stage.clientHeight / 2) / scale];
}

function pan(du: number, dv: number) {
  if (space) {
    space.stopZoom();
    space.camera.pan(du, dv);
    syncCamera();
    return;
  }
  x += du / scale;
  y += dv / scale;
  camera();
}

function clearHover() {
  mouse = undefined;
  campaign?.hover();
}
function edgeScroll(dt: number) {
  if (!mouse || !campaign || pointers.size || space?.orbit.active || !document.hasFocus()) return;
  const edge = (n: number, limit: number) => Math.max(0, 1 - (limit - n) / 24) - Math.max(0, 1 - n / 24);
  const dx = edge(mouse.u, innerWidth), dy = edge(mouse.v, innerHeight);
  if (!dx && !dy) return;
  pan(dx * dt * 540, dy * dt * 540);
  campaign.hover(...terrainPoint(mouse.u, mouse.v));
}
stage.addEventListener('pointerleave', clearHover);
stage.addEventListener('contextmenu', e => {
  if (!campaign) return;
  e.preventDefault();
  campaign.cancel();
});
let traveled = 0;
let middle: number | undefined;
let pivot: Vec | undefined;
let twist = 0, rotating = false;
function stopInput() {
  pointers.clear();
  middle = undefined;
  pivot = undefined;
  rotating = false;
  space?.orbit.stop();
  clearHover();
}
window.addEventListener('blur', stopInput);
document.addEventListener('visibilitychange', () => { if (document.hidden) stopInput(); });

function gesture() {
  const [a, b] = pointers.values();
  if (!b) return { u: a.clientX, v: a.clientY, span: 0, angle: 0 };
  const dx = b.clientX - a.clientX, dy = b.clientY - a.clientY;
  return {
    u: (a.clientX + b.clientX) / 2,
    v: (a.clientY + b.clientY) / 2,
    span: Math.hypot(dx, dy),
    angle: Math.atan2(dy, dx),
  };
}

function startGesture() {
  twist = 0;
  rotating = false;
  pivot = undefined;
  if (space && pointers.size && middle === undefined) {
    const c = space.camera, g = gesture();
    pivot = c.hit(g.u, g.v) ?? c.onPlane(g.u, g.v, c.focus[1]);
  }
}

stage.addEventListener('pointerdown', e => {
  const orbiting = e.button === 1 && !!space;
  if (pointers.size >= 2 || middle !== undefined || (orbiting ? pointers.size : e.button !== 0)) return;
  if (orbiting) {
    e.preventDefault();
    middle = e.pointerId;
  }
  clearHover();
  space?.stopZoom();
  space?.orbit.stop();
  stage.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, e);
  traveled = pointers.size > 1 || orbiting ? Infinity : 0;
  startGesture();
});
stage.addEventListener('auxclick', e => { if (e.button === 1 && space) e.preventDefault(); });
stage.addEventListener('pointermove', e => {
  if (!pointers.has(e.pointerId)) {
    if (!pointers.size && campaign && e.pointerType === 'mouse') {
      mouse = { u: e.clientX, v: e.clientY };
      campaign.hover(...terrainPoint(mouse.u, mouse.v));
    }
    return;
  }
  const from = gesture();
  pointers.set(e.pointerId, e);
  const to = gesture();
  if (middle === e.pointerId) {
    space?.orbit.drag(to.u - from.u, to.v - from.v);
    rotating = !!space?.orbit.draggedYaw;
    syncCamera();
    return;
  }
  traveled += Math.hypot(to.u - from.u, to.v - from.v);
  if (traveled < 5) return;
  follow = false;
  if (space) {
    space.orbit.stop();
    const c = space.camera;
    // 双指共用同一个地面锚点。跨过正负半圈时取最短角差，手指靠拢交错时丢弃不可靠方向。
    const pair = from.span >= 16 && to.span >= 16;
    const factor = pair ? to.span / from.span : 1;
    if (pair) {
      twist += wrapAngle(to.angle - from.angle);
      if (rotating || Math.abs(twist) > 2.5 * DEGREE) {
        if (!rotating) twist -= Math.sign(twist) * 2.5 * DEGREE;
        rotating = true;
        c.orient(c.yaw + twist);
        twist = 0;
      }
    } else twist = 0;
    c.anchor(pivot, to.u, to.v, c.zoom * factor);
    syncCamera();
  } else {
    pan(from.u - to.u, from.v - to.v);
    if (from.span && to.span) magnify(to.span / from.span, to.u, to.v, true);
  }
});

function finishPointer(e: PointerEvent, canceled: boolean) {
  if (!pointers.has(e.pointerId)) return;
  if (!canceled && rotating && space) {
    const { u, v } = gesture();
    space.orbit.snap(pivot && { point: pivot, u, v });
  }
  pointers.delete(e.pointerId);
  const tap = !canceled && traveled < 5;
  if (middle === e.pointerId) middle = undefined;
  startGesture();
  if (!tap) return;
  if (document.body.classList.contains('clean')) toggleClean();
  else campaign?.tap(...terrainPoint(e.clientX, e.clientY));
}
stage.addEventListener('pointerup', e => finishPointer(e, false));
stage.addEventListener('pointercancel', e => finishPointer(e, true));
stage.addEventListener('lostpointercapture', e => finishPointer(e, true));
stage.addEventListener('wheel', e => {
  e.preventDefault();
  magnify(Math.exp(-Math.sign(e.deltaY) * Math.min(0.21, Math.abs(e.deltaY) * (e.deltaMode ? 0.06 : 0.0016))), e.clientX, e.clientY);
  campaign?.hover(...terrainPoint(e.clientX, e.clientY));
}, { passive: false });
if (!strategic) stage.addEventListener('dblclick', home);
window.addEventListener('resize', () => {
  // 全图适配的倍率取决于窗口比例与当前方位，尺寸变化后保留新倍率。
  camera(true);
  startGesture();
  orbitMoved = true;
});
window.addEventListener('keydown', e => {
  if (theatre?.open || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
  if (theatre && (e.key.toLowerCase() === 'x' || (e.target === document.getElementById('rehearse') && (e.key === 'Enter' || e.key === ' ')))) {
    e.preventDefault();
    if (!e.repeat) openEncounter();
    return;
  }
  if (e.target === roster) return;
  if (marching && /^[1-6]$/.test(e.key)) {
    if (!e.repeat) selectUnit(marchRoster.findIndex(unit => unit.faction === factions[Number(e.key) - 1]));
    return;
  }
  if (e.target === document.getElementById('compass') && (e.key === 'Enter' || e.key === ' ')) return;
  if (e.key === 'Home') {
    e.preventDefault();
    if (!e.repeat) home();
    return;
  }
  if (campaign && !e.repeat && campaign.key(e.key.toLowerCase())) {
    e.preventDefault();
    return;
  }
  switch (e.key.toLowerCase()) {
    case 'b':
      // 详细对照页由版本面板接管快捷键，普通地图直接在两稿之间切换。
      if (!compareModels && !e.repeat && !e.isComposing && (campaign || marching)) {
        originalModels = !originalModels;
        setModelEdition(originalModels ? undefined : dotModels);
        demoAction = undefined;
        demoTime = 0;
        marchControls();
        refreshModels();
      }
      return;
    case 'p':
      if (space && !originalModels && !e.repeat && (marching || campaign)) {
        volume = !volume;
        space.setVolume(volume);
        marchControls();
        render();
        if (mouse) campaign?.hover(mouse.u, mouse.v);
      }
      return;
    case 'u': if (!e.repeat) selectUnit(adjacentUnit(e.shiftKey ? -1 : 1)); return;
    case 'j': if (!e.repeat && !e.isComposing) playGesture('attack'); return;
    case 'i': if (!e.repeat && !e.isComposing) playGesture('guard'); return;
    case 'o': if (!e.repeat && !e.isComposing) playGesture(secondGesture()); return;
    case 'k': if (!e.repeat && !e.isComposing) playGesture('cast'); return;
    case 'l': if (!e.repeat && !e.isComposing) playGesture('hit'); return;
    case 'm': if (!e.repeat) toggleMarch(); return;
    case ' ':
      if (!marching) return;
      e.preventDefault();
      if (!e.repeat) togglePause();
      return;
    case 'h': if (!e.repeat) toggleClean(); return;
    case 't': if (!e.repeat) toggleTime(); return;
    case '0': return overview();
    case '=': case '+': return magnify(1.22);
    case '-': return magnify(1 / 1.22);
    case 'q': case 'e': case 'r': case 'f':
      if (space && !pointers.size) {
        e.preventDefault();
        if (!e.repeat) {
          space.stopZoom();
          space.orbit.press(e.key.toLowerCase());
          orbitMoved = true;
        }
      }
      return;
    case 'arrowleft': case 'a': pan(-36, 0); break;
    case 'arrowright': case 'd': pan(36, 0); break;
    case 'arrowup': case 'w': pan(0, -36); break;
    case 'arrowdown': case 's': pan(0, 36); break;
    default: return;
  }
  follow = false;
  if (mouse) campaign?.hover(...terrainPoint(mouse.u, mouse.v));
});
window.addEventListener('keyup', e => space?.orbit.release(e.key.toLowerCase()));
document.getElementById('depart')!.onclick = () => { location.search = 'strategy'; };
document.getElementById('return')!.onclick = () => {
  if (location.protocol === 'file:') { location.search = 'scenery'; return; }
  location.assign('./');
};
march.onclick = toggleMarch;
pause.onclick = togglePause;
unitButton.onclick = () => selectUnit(adjacentUnit(1));
time.onclick = toggleTime;
document.getElementById('home')!.onclick = home;
document.getElementById('out')!.onclick = () => magnify(1 / 1.25);
document.getElementById('in')!.onclick = () => magnify(1.25);
document.getElementById('hide')!.onclick = toggleClean;

// 两种绘制路径共享同一局战役。设备丢失时只切换绘制与拾取，保留指令、队伍和剩余行动力。
let space = params.has('flat') ? undefined : spatialPlayer(scene, canvas, strategic, fallback);
space?.setVolume(volume);
const dial = space ? compass(space.camera, space.orbit, () => {
  space?.stopZoom();
  clearHover();
}) : undefined;
let player = space ? undefined : valleyPlayer(canvas, strategic);
const destinations = [
  ['summit', -280, -200], ['lake', 1300, -120], ['farm', -246, 732], ['marsh', 1500, 910],
  ['rope', 577, -218], ['ford', 733, 1052],
  ['mine', 305, 261, 319], ['silver', -370, -261, 333],
  ['gate', -302, 675, 312], ['watch', 149, 818, 248], ['ridge', 1210, 736, 558],
] as const;
const destination = destinations.find(([key]) => params.has(key));
const gallery = !!destination || ['gallery', 'bridge', 'village', 'spring'].some(k => params.has(k));
const firstArmy = params.has('encounter') ? Number(params.get('army') ?? 1) : 1;
const campaign = strategic ? createCampaign(space?.land ?? player!.land, locate, gallery, openEncounter, firstArmy) : undefined;
const theatre = campaign ? encounterTheatre(stage, campaign) : undefined;
function openEncounter(contact?: ValleyTile) {
  if (!campaign || !theatre || theatre.open || campaign.view.travel || campaign.view.gallery) return;
  stopInput();
  space?.stopZoom();
  const { goal, sight, active } = campaign.view;
  const tile = contact ?? (goal && sight.tiles.get(goal.key)) ?? campaign.world.tiles.get(active.tile)!;
  const focus = space?.camera.at(tile.x, tile.v);
  const u = focus ? focus.u : innerWidth * 0.5 + (tile.x - x) * scale;
  const v = focus ? focus.v : innerHeight * 0.5 + (tile.y - y) * scale;
  theatre.openAt(tile, u, v, !!contact);
}
document.getElementById('rehearse')!.onclick = () => openEncounter();
let world = campaign && player ? atlas(scene, player.land, player.sky) : undefined;
if (space) {
  y = 478;
  campaign?.setPicker((u, v) => space?.pick(campaign, u, v));
}
function fallback(reason: unknown) {
  if (!space) return;
  console.warn('河谷已切回平面绘制，保留当前战局。', reason);
  y = space.camera.v - space.camera.land.walk(space.camera.x, space.camera.v);
  stopInput();
  dial?.dispose();
  space.dispose();
  space = undefined;
  campaign?.setPicker();
  marchControls();
  player = valleyPlayer(canvas, strategic);
  player.setNight(night);
  world = campaign ? atlas(scene, player.land, player.sky) : undefined;
  camera();
}
window.addEventListener('pagehide', e => {
  stopInput();
  if (!e.persisted) { dial?.dispose(); space?.dispose(); }
});
if (campaign) {
  zoom = gallery ? 1.09 : initialZoom();
  if (!gallery) { x = 403; y = space ? 519 : 444; }
  stage.setAttribute('aria-label', '河谷出征，拖动平移，双指或滚轮缩放，按 0 俯瞰战局，N 结束当前昼夜回合，T 举火或熄灯，V 全图观赏，Home 定位军团');
  document.title = '河谷出征 · 冬前的桥';
}
if (space) {
  stage.setAttribute('aria-label', stage.getAttribute('aria-label') +
    '，Q、E 或中键横拖旋转，R、F 或中键竖拖调俯仰，双指旋转，点击罗盘复北，P 切换人物微立体');
}
let last = 0, seconds = 0, next = 0, lastPan = 0;
function render() {
  const unit = marching ? bridgeActor() : undefined;
  if (campaign && !campaign.view.gallery) setNight(campaign.world.phase === 'night');
  if (space) {
    try {
      const changed = space.draw(seconds, night, marchTime, campaign, unit);
      syncCamera();
      dial?.refresh(middle !== undefined || rotating);
      if ((changed || orbitMoved) && mouse) campaign?.hover(mouse.u, mouse.v);
      orbitMoved = false;
      return;
    } catch (error) {
      fallback(error);
    }
  }
  // 桥头先记录本帧的前景深度，指令层再沿用它裁切路线和提灯。
  if (!world || world.coreVisible()) player?.draw(seconds, marchTime, unit, campaign?.draw);
  if (world && campaign) world.draw(seconds, night, campaign);
}
let orbitMoved = false;
function play(now: number) {
  // 切入战斗后不再向地图提交绘制或推进行军。返回时沿用原来的相机与地图时钟。
  if (theatre?.paused) {
    lastPan = last = now;
    requestAnimationFrame(play);
    return;
  }
  // 转动按实际按住的时间累计，不依赖键盘的重复输入频率。
  const dt = Math.min(0.05, (now - lastPan) / 1000);
  if (space?.orbit.tick(dt)) {
    syncCamera();
    // 双指松开一指后，仍按住的那一指应从吸附后的新位置继续平移。
    if (pointers.size === 1 && middle === undefined) startGesture();
    orbitMoved = true;
  } else edgeScroll(dt);
  lastPan = now;
  if (now >= next) {
    // 保留显示器刷新间隔带来的余量，避免舍入误差让每两帧一绘变成每三帧一绘。
    next = (now - next > 1000 / 30 ? now : next) + 1000 / 30;
    const elapsed = Math.min(0.1, (now - last) / 1000);
    seconds += elapsed;
    campaign?.tick(elapsed);
    if (marching) {
      demoTime += elapsed;
      if (demoAction && demoTime >= actionSeconds[demoAction]) {
        demoAction = undefined;
        demoTime = 0;
      }
    }
    if (marching && !paused && !demoAction) {
      marchTime += elapsed;
      if (follow) followCompany();
    }
    last = now;
    render();
  } else if (world?.needsPaint() || ((!world || world.coreVisible()) && player?.needsPaint())) {
    render();
  }
  requestAnimationFrame(play);
}
marchControls();
if (campaign && compareModels) {
  x = 390;
  y = space ? 474 : 397;
  zoom = Math.min(3.3, Math.min(innerWidth / 218, innerHeight / 175) / Math.max(innerWidth / WIDTH, innerHeight / HEIGHT));
  camera();
  void import('../sprites/life/study/compare').then(({ mountComparison }) => {
    const dispose = mountComparison('valley', original => {
      originalModels = original;
      refreshModels();
    });
    window.addEventListener('pagehide', e => { if (!e.persisted) dispose(); });
  });
} else if (campaign && params.has('whole')) overview();
else if (campaign && destination) {
  [, x, y] = destination;
  if (space) y = { mine: 373, silver: 94, summit: 113, lake: 71, farm: 863, marsh: 956, rope: -26, ford: 1052, gate: 801, watch: 902, ridge: 812 }[destination[0]];
  zoom = 1.55;
  if (destination[3]) {
    const fit = innerWidth / destination[3] / Math.max(innerWidth / WIDTH, innerHeight / HEIGHT);
    const quarry = destination[0] === 'mine' || destination[0] === 'silver';
    zoom = Math.min(destination[0] === 'ridge' ? 1.65 : space && quarry ? 4.1 : 2.8, fit);
  }
  // 横屏定位丰穰原时，把城门、三片稻田和稻荷社一起纳入镜头。
  if (destination[0] === 'farm' && innerWidth >= innerHeight * 1.38) {
    x = -94;
    y = space ? 890 : 790;
    zoom = 1.12;
  }
  camera();
} else if (campaign && (params.has('village') || params.has('spring'))) {
  // 从客栈街口或瀑布进入，同一局仍可用定位键回到己方军团。
  x = params.has('spring') ? 580 : 931;
  y = space ? (params.has('spring') ? 296 : 517) : params.has('spring') ? 195 : 451;
  zoom = Math.min(3.7, Math.max(1, Math.min(innerWidth / 370, innerHeight / 216)
    / Math.max(innerWidth / WIDTH, innerHeight / HEIGHT)));
  camera();
} else if (space && params.has('bridge')) {
  x = 629; y = 478; zoom = 2.48;
  camera();
} else if (campaign && !gallery && params.has('encounter')) home();
else if (campaign && (gallery || innerWidth >= 1000)) camera();
else home();
if (space && (params.has('yaw') || params.has('pitch'))) {
  const yaw = Number(params.get('yaw')), pitch = Number(params.get('pitch'));
  space.camera.orient(Number.isFinite(yaw) ? (yaw % 360) * DEGREE : 0,
    params.has('pitch') && Number.isFinite(pitch) ? pitch * DEGREE : undefined);
  syncCamera();
}
render();
requestAnimationFrame(play);
if (params.has('encounter')) openEncounter();
