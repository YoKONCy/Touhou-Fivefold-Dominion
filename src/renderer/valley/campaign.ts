import {
  cancelOrder, nextStep, own, sameTurn, type Army,
} from '../../strategy/expedition';
import { armySight, Reconnaissance } from '../../strategy/visibility';
import { createExpedition, onDeck, type ValleyTile } from '../../strategy/valley';
import { campaignMap, type Journey, type OrdersView } from './campaignMap';
import { campaignHud, nameOf } from './campaignHud';
import type { Valley } from './relief';
import { stepFraction } from './marchSprites';

export function createCampaign(land: Valley, center: (t: ValleyTile, soft?: boolean) => void,
  gallery = false, engage?: (t: ValleyTile) => void, firstArmy = 1) {
  const world = createExpedition(land.board);
  // 只更新投影坐标。桥面和浅滩保留通道的独立高度，行军使用的原始高程不变。
  for (const tile of world.tiles.values()) {
    if (onDeck(tile) || tile.terrain === 'rope' || tile.terrain === 'ford') continue;
    tile.y = tile.v - Math.round(land.sample(tile.x, tile.v).height);
  }
  const friends = world.armies.filter(own);
  const sight = new Reconnaissance(world);
  const view: OrdersView = { sight, gallery, active: friends[firstArmy - 1] ?? friends[0], route: [], turns: [], grid: false, arrivedFrom: new WeakMap() };
  // 三维战役直接用地形射线。只有平面路径才需要为旧投影建立分区索引。
  let map: ReturnType<typeof campaignMap> | undefined;
  const flat = () => map ??= campaignMap(world, view);
  let spatialPick: ReturnType<typeof campaignMap>['pick'] | undefined;
  function setPicker(fn?: typeof spatialPick) { spatialPick = fn; }
  function pick(x: number, y: number) { return (spatialPick ?? flat().pick)(x, y); }
  const tile = (army = view.active) => world.tiles.get(army.tile)!;
  let planTo = sight.planner(view.active);
  let resume: Army[] = [];
  let progress = 0;
  let message = '';
  const hud = campaignHud(world, friends, army => select(army, true));

  function update() {
    const { active, travel, goal, hover } = view;
    const inspecting = !goal && !travel && hover ? friends.find(a => a.tile === hover.key) : undefined;
    const target = travel ? undefined : goal ?? (inspecting ? undefined : hover);
    view.target = target;
    const route = target ? planTo(target) : active.route;
    const plan = sight.estimate(active, route);
    view.route = plan.blocked ? route.slice(0, plan.turns.length) : route;
    view.turns = plan.turns;
    map?.invalidate();
    hud.update(view, plan, inspecting, message);
  }

  function select(army: Army, locate: boolean) {
    if (view.gallery || view.travel || !own(army)) return;
    view.active = army;
    view.hover = view.goal = undefined;
    message = '';
    planTo = sight.planner(army);
    if (locate) center(tile());
    update();
  }

  function sampleStep(step: Journey) {
    const upcoming = view.turns[1];
    step.fraction = stepFraction(progress, !step.continued, !upcoming || !sameTurn(upcoming, world));
  }

  function launch(previous?: Journey) {
    // 昼夜交替时按固定军团顺序逐队续行，后一队必须重新确认落点没有被占用。
    while (true) {
      const army = view.active, next = nextStep(world, army);
      if (next.state === 'ready') {
        const continued = previous?.army === army;
        progress = continued ? progress - 1 : 0;
        view.travel = { army, from: tile(), to: world.tiles.get(next.to.key)!, fraction: 0,
          continued, elapsed: continued ? previous.elapsed : 0 };
        center(view.travel.to, true);
        break;
      }
      if (next.state === 'blocked') {
        cancelOrder(army);
        message = nameOf(army) + ' · 前路被占，已停止';
      }
      if (!resume.length) break;
      view.active = resume.shift()!;
      center(tile());
    }
    if (!view.travel) planTo = sight.planner(view.active);
    update();
    if (view.travel) sampleStep(view.travel);
  }

  function tick(dt: number) {
    const step = view.travel;
    if (!step || view.gallery) return;
    step.elapsed += dt;
    progress += dt / 0.32;
    if (progress < 1) return sampleStep(step);
    view.travel = undefined;
    if (sight.advance(step.army) === 'moved') {
      view.arrivedFrom.set(step.army, step.from);
      if (!step.army.route.length) message = nameOf(step.army) + ' · 已抵达';
    }
    // 真实到格后才扣行动力、刷新视野。余量随同一支军队进入下一格，不在每个格心停一帧。
    launch(step);
  }

  function confirm() {
    if (view.gallery || view.travel || !view.goal) return;
    if (!sight.issue(view.active, view.goal)) return;
    view.goal = view.hover = undefined;
    message = '';
    launch();
  }

  function cancel() {
    if (view.gallery) return;
    if (view.goal) {
      view.goal = view.hover = undefined;
      message = '已取消预览';
      update();
      return;
    }
    cancelOrder(view.active);
    view.travel = view.hover = undefined;
    message = '已取消指令';
    launch();
  }

  function finish() {
    if (view.gallery || view.travel) return;
    view.goal = view.hover = undefined;
    resume = sight.nextPhase();
    message = world.phase === 'night' ? '入夜 · 可举火照明　T' : '天明 · 已补充半日行动力';
    if (resume.length) view.active = resume.shift()!;
    launch();
  }

  function hover(x?: number, y?: number) {
    if (view.gallery || view.travel) return;
    const over = x === undefined || y === undefined ? undefined : pick(x, y);
    if (over?.key === view.hover?.key) return;
    view.hover = over;
    update();
  }

  function tap(x: number, y: number) {
    if (view.gallery || view.travel) return;
    const over = pick(x, y);
    if (!over) {
      view.hover = view.goal = undefined;
      update();
      return;
    }
    const army = friends.find(a => a.tile === over.key);
    if (army) return select(army, false);
    const info = sight.inspect(over.key);
    if (engage && info.level === 'scouted' && info.contact && info.report) {
      engage(info.tile);
      return;
    }
    if (view.goal?.key === over.key) return confirm();
    view.hover = over;
    const occupied = info.level === 'light' || ((info.level === 'visible' || info.level === 'scouted') && info.contact);
    view.goal = occupied ? undefined : over;
    update();
  }

  function locate() {
    if (view.gallery) toggleGallery();
    else center(tile());
  }
  function toggleGallery() {
    // 观赏不改变远征的时间、情报或在途指令。回到原队继续，防止在看风景时消耗行动力。
    view.gallery = !view.gallery;
    view.hover = undefined;
    if (!view.gallery) center(tile());
    update();
  }
  function toggleTorch() {
    const { active } = view;
    if (view.gallery || !sight.setTorch(active, !active.torch)) return;
    // 明暗变化会改变可走的边界。保留已发出的命令，重新计算预览。
    if (world.phase === 'night' && view.goal && !planTo(view.goal).length) view.goal = undefined;
    view.hover = undefined;
    const action = active.torch ? '举火' : '熄灯';
    message = nameOf(active) + (world.phase === 'day' ? ' · 入夜' : ' · 已') + action
      + '　夜间视野 ' + armySight(active, 'night') + ' 格';
    update();
  }
  function toggleGrid() { if (!view.gallery) { view.grid = !view.grid; update(); } }
  hud.gallery.onclick = toggleGallery;
  hud.back.onclick = toggleGallery;
  hud.locate.onclick = locate;
  hud.grid.onclick = toggleGrid;
  hud.torch.onclick = toggleTorch;
  hud.endTurn.onclick = finish;
  hud.start.onclick = confirm;
  hud.halt.onclick = cancel;

  function key(k: string) {
    if (k === 'v' || (view.gallery && k === 'escape')) { toggleGallery(); return true; }
    if (view.gallery) return false;
    switch (k) {
      case 'enter': confirm(); break;
      case 'escape': cancel(); break;
      case 'n': finish(); break;
      case 't': toggleTorch(); break;
      case 'g': toggleGrid(); break;
      case ' ': locate(); break;
      case 'tab': select(friends[(friends.indexOf(view.active) + 1) % friends.length], true); break;
      default: {
        if (!/^[1-5]$/.test(k)) return false;
        select(friends[Number(k) - 1], true);
      }
    }
    return true;
  }

  update();
  return {
    world, view, setPicker, key, tap, hover, tick, cancel, locate, refreshModels: hud.refreshModels,
    get draw() { return flat().draw; },
    get paint() { return flat().paint; },
  };
}
