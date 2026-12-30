import type { RehearsalFrame, RehearsalPort } from '../../ui/rehearsalPort';
import type { ValleyTile } from '../../strategy/valley';
import { fieldStudy, localEncounter, locations, type Battlefield, type Detachment, type Encounter } from '../../strategy/rehearsal';
import { units } from '../../strategy/expedition';
import { paintVista } from '../encounter/vista';
import type { createCampaign } from './campaign';
import { autumnFlag } from './campaignArt';
import { figurine } from './campaignHud';
import './rehearsal.css';

const fields = Object.keys(locations) as Battlefield[];

function groundBrief(scene: Encounter) {
  const s = scene.survey;
  if (!s) return locations[scene.field].feature;
  if (s.crossing?.kind === 'ford') return '浅滩可涉水，每格消耗 2 点移动力';
  if (s.crossing?.kind === 'rope') return '索桥狭窄，抢占两端桥头';
  if (s.crossing) return '隔河列阵，争夺桥面';
  const parts = [];
  if (s.shore) parts.push(scene.bank < 0 ? '上翼临水' : '下翼临水');
  if (s.rail.length) parts.push('矿轨穿场');
  if (s.buildings.length && !s.rail.length) parts.push('街巷掩体');
  if (s.fields) parts.push('稻田交错');
  if (s.branchCount > 2) parts.push('道路交汇');
  if (scene.woods > 0.4) parts.push('林丛密集');
  if (scene.crags > 0.25) parts.push('山势起伏');
  if (!parts.length) parts.push(s.road.length ? '沿路展开' : '旷野列阵');
  return parts.slice(0, 3).join(' · ');
}

export function encounterTheatre(stage: HTMLElement, campaign: ReturnType<typeof createCampaign>) {
  const { world, view } = campaign;
  const box = document.createElement('dialog');
  box.id = 'sortie';
  box.setAttribute('aria-label', '河谷遭遇演练');
  box.innerHTML = `
    <section class="dispatch">
      <div class="scroll">
        <div class="vista"><canvas></canvas><em>遭遇演练</em><strong></strong><small></small></div>
        <div class="itinerary" role="group" aria-label="选择地点"></div>
        <div class="forces"><div class="army"></div><i>战</i><div class="army"></div></div>
        <div class="terms">
          <div class="hours" role="group" aria-label="战场时段">
            <button data-phase="day">白昼</button><button data-phase="night">夜晚</button>
          </div>
          <small>不计战损 · 不消耗行动力</small>
          <button class="cancel">收起</button><button class="deploy">入阵</button>
        </div>
        <div class="issue" role="alert" hidden>战场载入失败，可重新入阵或返回河谷。</div>
      </div>
    </section>
    <div class="curtain" hidden>
      <div class="panel west"><canvas></canvas></div><div class="panel east"><canvas></canvas></div>
      <div class="chapter">${autumnFlag}<span></span><b></b><small></small></div>
      <button class="abort">返回河谷</button>
    </div>`;
  document.body.append(box);
  const find = <T extends HTMLElement = HTMLElement>(selector: string) => box.querySelector<T>(selector)!;
  const dispatch = find('.dispatch'), curtain = find('.curtain'), chapter = find('.chapter');
  const canvas = find<HTMLCanvasElement>('.vista canvas'), itinerary = find('.itinerary');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const launch = find<HTMLButtonElement>('.deploy');
  const vistas = new Map<string, ImageData>();
  let scene: Encounter, local: Encounter | undefined, choice: Battlefield | 'local';
  let frame: RehearsalFrame | undefined;
  let paused = false, changing = false;
  let magnify: Animation | undefined;
  let initial = true;

  function army(el: Element, side: Detachment, label: string) {
    const text = document.createElement('div');
    const head = document.createElement('b');
    head.textContent = side.faction + ' · ' + label;
    text.append(head);
    for (const troop of side.troops) {
      const row = document.createElement('div');
      row.textContent = units[troop.unit][0] + ' ×' + troop.count;
      text.append(row);
    }
    el.replaceChildren(figurine(side), text);
  }

  function select(key: typeof choice, phase = world.phase) {
    choice = key;
    scene = key === 'local' ? { ...local!, phase } : fieldStudy(view.active, phase, key);
    const moon = phase === 'night';
    box.dataset.phase = phase;
    for (const b of box.querySelectorAll<HTMLButtonElement>('[data-field],[data-phase]')) {
      b.setAttribute('aria-pressed', String(b.dataset.field === key || b.dataset.phase === phase));
    }
    const id = key + '/' + phase;
    const ctx = canvas.getContext('2d')!;
    let pixels = vistas.get(id);
    if (!pixels) {
      const vista = paintVista(scene);
      pixels = ctx.createImageData(vista.width, vista.height);
      pixels.data.set(vista.rgba());
      vistas.set(id, pixels);
    }
    canvas.width = pixels.width;
    canvas.height = pixels.height;
    ctx.putImageData(pixels, 0, 0);
    // 屏风归拢时左右半幅合成战书中的同一座山。返回时沿原路展开。
    for (const panel of curtain.querySelectorAll('canvas')) {
      panel.width = pixels.width;
      panel.height = pixels.height;
      panel.getContext('2d')!.putImageData(pixels, 0, 0);
    }
    find('.vista strong').textContent = find('.chapter b').textContent = scene.title;
    find('.vista small').textContent = groundBrief(scene);
    find('.vista em').textContent = scene.source === 'study' ? '样景演练' : scene.source === 'scouted' ? '驻军接敌' : '实地演练';
    find('.chapter span').textContent = '冬前的桥　·　' + (moon ? '夜晚' : '白昼');
    find('.chapter small').textContent = scene.left.faction + '　对　' + scene.right.faction;
    army(find('.army:first-child'), scene.left, '我军');
    army(find('.army:last-child'), scene.right, scene.source === 'scouted' ? '驻军' : '陪练');
  }

  function openAt(tile: ValleyTile, u: number, v: number, contact: boolean) {
    // 预演行军终点时沿最后一段路接敌，避免把绕山、绕桥的来向算成穿山直线。
    const from = tile.key === view.active.tile ? view.arrivedFrom.get(view.active)?.key
      : view.route.at(-1) === tile.key ? view.route.at(-2) : undefined;
    local = localEncounter(view.active, world.phase, view.sight, tile.key, from);
    const keys: (typeof choice)[] = local ? ['local', ...fields] : fields;
    const query = new URLSearchParams(location.search);
    const preset = initial ? fields.find(f => f === query.get('encounter')) : undefined;
    const phase = initial && query.has('encounter') ? query.get('phase') : null;
    initial = false;
    itinerary.replaceChildren(...keys.map(key => {
      const button = document.createElement('button');
      button.textContent = key === 'local' ? local?.source === 'scouted' ? '接敌' : '此地' : locations[key].name;
      button.dataset.field = key;
      button.onclick = () => select(key, scene.phase);
      return button;
    }));
    select(contact && local ? 'local' : preset ?? (local ? 'local' : 'bridge'),
      !contact && (phase === 'day' || phase === 'night') ? phase : world.phase);
    const valid = u >= 0 && u <= innerWidth && v >= 0 && v <= innerHeight;
    stage.style.transformOrigin = valid ? u + 'px ' + v + 'px' : '50% 50%';
    find('.issue').hidden = true;
    box.showModal();
    launch.focus({ preventScroll: true });
  }

  function close() {
    if (changing) return;
    if (frame) { void leave(false); return; }
    box.close();
    vistas.clear();
    stage.style.transformOrigin = '';
  }

  // 屏风合拢后才切换场景。幕后的准备以战斗舞台就绪信号为准。
  function screens(shut: boolean) {
    curtain.hidden = false;
    const duration = reduced.matches ? 0 : shut ? 390 : 480;
    const panels = [...curtain.querySelectorAll<HTMLElement>('.panel')];
    const motion = panels.map(panel => {
      // 右屏沿中心旋转了半圈，局部负向对应屏幕的右侧。
      const open = 'translateX(-101%)';
      const closed = 'translateX(0)';
      return panel.animate({ transform: shut ? [open, closed] : [closed, open] },
        { duration, easing: 'cubic-bezier(.55,.02,.21,1)' }).finished;
    });
    motion.push(chapter.animate({ opacity: shut ? [0, 0, 1] : [1, 0, 0] }, { duration }).finished);
    return Promise.all(motion);
  }

  function release() {
    const old = frame;
    frame = undefined;
    try { old?.rehearsal?.dispose?.(); }
    catch (err) { console.warn('演练舞台清理失败，已退出战场', err); }
    finally {
      if (old) {
        old.rehearsal = undefined;
        old.onerror = old.onload = null;
        old.remove();
      }
    }
  }

  async function leave(choose: boolean, failed = false) {
    if (!frame || changing) return;
    changing = true;
    frame.inert = true;
    if (curtain.hidden) await screens(true);
    release();
    paused = false;
    magnify?.reverse();
    find('.issue').hidden = !failed;
    dispatch.hidden = !choose;
    box.dataset.mode = 'return';
    await screens(false);
    magnify?.cancel();
    magnify = undefined;
    curtain.hidden = true;
    changing = false;
    delete box.dataset.mode;
    dispatch.hidden = false;
    if (choose) launch.focus({ preventScroll: true });
    else close();
  }

  async function enter() {
    if (changing || frame) return;
    changing = true;
    box.dataset.mode = 'enter';
    dispatch.hidden = true;
    find('.issue').hidden = true;
    if (!reduced.matches) magnify = stage.animate({ transform: ['scale(1)', 'scale(1.24)'] },
      { duration: 475, fill: 'forwards', easing: 'ease-in' });
    await screens(true);
    paused = true;
    const child: RehearsalFrame = document.createElement('iframe');
    frame = child;
    child.title = scene.title + ' · 遭遇演练';
    child.inert = true;
    const port: RehearsalPort = {
      scene,
      ready: () => {
        if (frame !== child || changing) return;
        changing = true;
        box.dataset.mode = 'battle';
        void screens(false).then(() => {
          curtain.hidden = true;
          changing = false;
          child.inert = false;
          child.focus();
        });
      },
      leave: choose => { if (frame === child) void leave(choose); },
      fail: () => { if (frame === child) void leave(true, true); },
    };
    child.rehearsal = port;
    child.onerror = port.fail;
    child.onload = () => {
      // 静态托管缺失入口时，部分浏览器仍然发送载入事件。
      if (frame === child && !port.dispose) port.fail();
    };
    child.src = new URL('./index.html?rehearsal', location.href).href;
    changing = false;
    box.dataset.mode = 'loading';
    box.insertBefore(child, curtain);
  }

  for (const b of box.querySelectorAll<HTMLButtonElement>('.hours button')) {
    b.onclick = () => select(choice, b.dataset.phase === 'day' ? 'day' : 'night');
  }
  launch.onclick = enter;
  find('.cancel').onclick = close;
  find('.abort').onclick = close;
  box.oncancel = event => { event.preventDefault(); close(); };
  box.onclick = event => { if (event.target === dispatch) close(); };
  return { openAt, get open() { return box.open; }, get paused() { return paused; } };
}
