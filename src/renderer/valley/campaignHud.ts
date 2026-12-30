import swordsman from '../../assets/avatars/life/creature_exorcist_blade.webp';
import pegasus from '../../assets/avatars/life/creature_onbashira_steed.webp';
import guard from '../../assets/avatars/life/creature_omamori_samurai.webp';
import cannon from '../../assets/avatars/life/creature_exorcism_cannon.webp';
import seraph from '../../assets/avatars/life/creature_hakurei_seraph.webp';
import {
  available, daily, forecast, sameTurn, terrainNames, units, type Army, type Troop, type Turn, type UnitId,
} from '../../strategy/expedition';
import { armySight, beaconRange } from '../../strategy/visibility';
import { REGIONS } from '../../strategy/regions';
import type { ValleyWorld } from '../../strategy/valley';
import { autumnFlag, instructionIcons, resourceIcon, scrollCap, sundial } from './campaignArt';
import type { OrdersView } from './campaignMap';
import { marchPortrait } from './marchSprites';
import './campaign.css';

const portraits: Partial<Record<UnitId, string>> = {
  creature_exorcist_blade: swordsman, creature_onbashira_steed: pegasus,
  creature_omamori_samurai: guard, creature_exorcism_cannon: cannon, creature_hakurei_seraph: seraph,
};

export function nameOf(army: Army) { return units[army.troops[0].unit][0]; }
function phaseName(turn: Turn) { return turn.phase === 'day' ? '白昼' : '夜晚'; }
function dateOf(turn: Turn) { return '第 ' + turn.day + ' 日' + phaseName(turn); }
function describe(army: { troops: readonly Pick<Troop, 'unit' | 'count'>[] }) {
  return army.troops.map(t => units[t.unit][0] + ' ×' + t.count).join('　');
}

export function figurine(army: { troops: readonly Pick<Troop, 'unit'>[] }) {
  const frame = marchPortrait(army.troops[0].unit);
  const canvas = document.createElement('canvas');
  canvas.width = frame.width;
  canvas.height = frame.height;
  const ctx = canvas.getContext('2d')!;
  const body = ctx.createImageData(frame.width, frame.height);
  body.data.set(frame.pixels);
  ctx.putImageData(body, 0, 0);
  return canvas;
}

export function campaignHud(world: ValleyWorld, friends: Army[], select: (army: Army) => void) {
  document.body.classList.add('campaign');
  const hud = document.createElement('section');
  hud.id = 'strategy';
  hud.setAttribute('aria-label', '河谷出征');
  hud.innerHTML = `
    <button id="resume-game" title="返回出征 (V)" hidden>全图观赏　<span>返回出征</span></button>
    <div class="almanac">${autumnFlag}
      <div><h1>冬前的桥</h1><span>深秋</span> 第 <b id="today"></b> 日 <b id="phase"></b></div>
    </div>
    <div class="supplies" aria-label="军需">
      ${scrollCap}
      ${Object.entries(world.stock).map(([label, count]) =>
        `<span title="${label}">${resourceIcon(label)}<small>${label}</small><b>${count}</b></span>`).join('')}
      ${scrollCap}
    </div>
    <button id="locate" aria-label="定位当前军团">
      <span class="effigy" aria-hidden="true"></span>
      <span class="muster">
        <span class="lead"><b id="commander"></b><strong id="strength"></strong></span>
        <span id="formation"></span>
        <span class="points">行动力 <b id="reserve"></b><span id="capacity"></span></span>
        <span class="gauge"></span>
      </span>
      <span class="detail"></span>
    </button>
    <div class="field-command">
      <div class="orders">
        <span class="seal" aria-hidden="true">${Object.values(instructionIcons).join('')}</span>
        <div class="route-note"><b id="destination"></b><span id="estimate"></span></div>
        <button id="go-army" title="确认行军 (Enter)"></button>
        <button id="halt" title="取消预览或停止行军 (Esc)"></button>
      </div>
      <div id="roster" role="group" aria-label="切换军团"></div>
    </div>
    <button id="advance-day" aria-label="结束回合" title="结束回合 (N)">
      <span class="silk"><span id="end-label"></span><kbd>N</kbd></span>${sundial}
    </button>`;
  document.body.append(hud);
  const el = (id: string) => document.getElementById(id)!;
  const button = (id: string) => el(id) as HTMLButtonElement;
  const start = button('go-army'), halt = button('halt'), endTurn = button('advance-day');
  const grid = button('hexes'), locate = button('locate');
  const gallery = button('gallery'), back = button('resume-game');
  const torch = button('torch'), clock = button('time');
  const effigy = locate.querySelector('.effigy')!;
  const detail = locate.querySelector('.detail')!;
  const orders = hud.querySelector<HTMLElement>('.orders')!;
  const cards = friends.map((army, i) => {
    const card = document.createElement('button');
    const art = portraits[army.troops[0].unit];
    card.innerHTML = `<span class="likeness"></span><b>${i + 1}</b><span class="gauge"></span>
      <span class="detail"></span>`;
    if (art) {
      const image = new Image();
      image.alt = '';
      image.src = art;
      image.draggable = false;
      card.querySelector('.likeness')!.append(image);
    } else card.querySelector('.likeness')!.append(figurine(army));
    card.onclick = () => select(army);
    card.setAttribute('aria-label', (i + 1) + ' · ' + describe(army));
    el('roster').append(card);
    return { card, army, model: figurine(army), hint: card.querySelector('.detail')! };
  });

  function update(view: OrdersView, plan: ReturnType<typeof forecast>, inspecting: Army | undefined, message: string) {
    const { active, travel, goal, route, target, sight } = view;
    hud.classList.toggle('tour', view.gallery);
    back.hidden = !view.gallery;
    gallery.setAttribute('aria-pressed', String(view.gallery));
    gallery.title = view.gallery ? '返回出征 (V)' : '全图观赏 (V)';
    const rehearse = button('rehearse');
    rehearse.hidden = grid.hidden = torch.hidden = view.gallery;
    rehearse.disabled = !!travel;
    clock.hidden = !view.gallery;
    if (view.gallery) return;
    const label = phaseName(world), night = world.phase === 'night';
    hud.dataset.phase = world.phase;
    el('today').textContent = String(world.day);
    el('phase').textContent = label;
    el('end-label').textContent = '结束' + label;
    endTurn.setAttribute('aria-label', '结束' + label);
    endTurn.title = '结束' + label + (night ? '，进入次日白昼' : '，进入夜晚') + '，补充半日行动力 (N)';
    const nightSight = armySight(active, 'night'), alternate = armySight({ ...active, torch: !active.torch }, 'night');
    torch.setAttribute('aria-pressed', String(!!active.torch));
    torch.title = (active.torch ? '熄灯' : '举火') + ' (T)　夜间视野 ' + nightSight + ' → ' + alternate + ' 格\n'
      + '举火可恢复白昼视野，敌军在视野外 ' + beaconRange + ' 格内也能发现火光';
    const ap = available(active), capacity = Math.min(...active.troops.map(daily));
    const steps = plan.turns.filter(t => sameTurn(t, world)).length;
    // 只预扣当前回合的花费，尚未补充的行动力不能计入当前余量。
    const after = steps === route.length ? plan.remaining : sight.estimate(active, route.slice(0, steps)).remaining;
    const formation = active.troops.slice(1).map(t => units[t.unit][0] + ' ×' + t.count);
    el('commander').textContent = nameOf(active);
    el('strength').textContent = '×' + active.troops[0].count;
    const here = world.tiles.get(active.tile)!;
    el('formation').textContent = formation.length ? formation.join('　') : terrainNames[here.terrain] + '　' + here.q + '，' + here.r;
    el('reserve').textContent = String(ap);
    el('capacity').textContent = '/ ' + capacity;
    locate.setAttribute('aria-label', '定位军团　' + describe(active) + '　行动力 ' + ap + ' / ' + capacity);
    locate.style.setProperty('--ap', 100 * ap / capacity + '%');
    locate.style.setProperty('--after', 100 * Math.min(...after) / capacity + '%');
    detail.textContent = active.troops.map((t, i) => units[t.unit][0] + '　' + t.ap + ' / ' + daily(t)
      + (route.length ? '　耗 ' + plan.totals[i] + (plan.blocked ? '　停步余 ' : '　抵达余 ') + plan.remaining[i] : '')).join('\n')
      + '\n白昼视野 ' + armySight(active, 'day') + ' 格　夜晚 ' + nightSight + ' 格'
      + '\n' + (active.torch ? '夜行举火' : '夜行熄灯') + ' · T　点击定位 · Home';
    for (const { card, army, model, hint } of cards) {
      if (army === active && model.parentElement !== effigy) effigy.replaceChildren(model);
      card.setAttribute('aria-pressed', String(army === active));
      card.disabled = !!travel;
      card.classList.toggle('queued', !!army.route.length);
      card.classList.toggle('lit', !!army.torch);
      card.style.setProperty('--ap', 100 * available(army) / Math.min(...army.troops.map(daily)) + '%');
      hint.textContent = describe(army) + '\n行动力 ' + available(army) + '　视野 ' + armySight(army, world.phase) + ' 格' + (army.torch ? '　夜行举火' : '') + (army.route.length ? '　待行 ' + army.route.length + ' 格' : '');
    }
    start.hidden = !goal || !route.length || plan.blocked || !!travel;
    const exploring = !!target && !sight.tiles.has(target.key);
    start.textContent = !steps ? '排程' : exploring ? '探路' : '行军';
    halt.hidden = !(goal || travel || active.route.length);
    halt.textContent = goal ? '取消' : '停止';
    endTurn.disabled = !!travel;
    grid.setAttribute('aria-pressed', String(view.grid));

    let mode = 'idle', title = message || (night ? 'T 举火或熄灯　灯火可被远处发现' : '点雾探路　贴近驻军查明兵力'), note = '';
    if (travel) {
      mode = 'march';
      title = nameOf(active) + ' · 行军中';
      note = '前往' + (travel.to.landmark ?? REGIONS[travel.to.region]) + ' · ' + terrainNames[travel.to.terrain] + '　余 ' + route.length + ' 格';
    } else if (inspecting) {
      mode = 'troop';
      title = inspecting.faction + ' · 我方军团　视野 ' + armySight(inspecting, world.phase) + ' 格';
      note = describe(inspecting);
    } else if (target) {
      const info = sight.inspect(target.key);
      const cost = route.length + ' 格 · ' + [...new Set(plan.totals)].join(' / ') + ' AP';
      const when = sameTurn(plan.arrival, world) ? '本回合可达' : '本回合走 ' + steps + ' 格，' + dateOf(plan.arrival) + '抵达';
      if (info.level === 'light') {
        mode = 'troop';
        title = '雾中灯火';
        note = '发现一支军团，阵营与兵力不明';
      } else if (info.level === 'unknown') {
        mode = route.length ? 'march' : 'blocked';
        title = route.length ? '向雾中探路　' + cost : '尚未探索';
        note = route.length ? when + '　止于已知边界' : '换个方向靠近迷雾';
      } else if (info.level !== 'remembered' && info.contact) {
        mode = 'troop';
        title = info.contact.faction + ' · 中立驻军' + (info.report ? '' : '　' + units[info.contact.unit][0]);
        note = info.report
          ? (info.level === 'scouted' ? describe(info.report) + '　点击演练' : dateOf(info.report) + '侦报　' + describe(info.report))
          : '兵力未明　靠近至相邻格侦察';
      } else {
        const t = info.tile;
        title = (t.landmark ?? REGIONS[t.region]) + ' · ' + terrainNames[t.terrain];
        if (route.length) {
          mode = 'march';
          title += '　' + cost;
          note = when + (goal ? '　再次点击确认' : '　点击选定');
        } else {
          mode = 'blocked';
          title += '　' + t.q + '，' + t.r;
          note = t.key === active.tile ? '当前驻地' : '已知区域内无通路';
        }
        if (info.level === 'remembered') {
          const report = info.report;
          const whenSeen = report && sameTurn(report, info) ? '' : dateOf(info) + '所见　';
          const last = report ? dateOf(report) + '侦报　' + describe(report)
            : info.contact ? '曾见' + units[info.contact.unit][0] : '现况不明';
          note = whenSeen + last + (route.length ? '　' + when : '　无通路');
        }
      }
    } else if (plan.blocked) {
      mode = 'blocked';
      title = '前路受阻';
      note = '原定路线已无法通过，请重新选路';
    } else if (route.length) {
      mode = 'march';
      title = '驻扎待行 · 余 ' + route.length + ' 格';
      note = '下回合续行，预计' + dateOf(plan.arrival) + '抵达';
    }
    orders.dataset.mode = mode;
    el('destination').textContent = title;
    el('estimate').textContent = note;
  }
  function refreshModels() {
    for (const entry of cards) {
      const previous = entry.model;
      entry.model = figurine(entry.army);
      previous.replaceWith(entry.model);
    }
  }

  return { start, halt, endTurn, grid, locate, gallery, back, torch, update, refreshModels };
}
