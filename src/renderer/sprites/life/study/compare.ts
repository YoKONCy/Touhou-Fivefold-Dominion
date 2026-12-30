import { setModelEdition } from '../../modelEdition';
import { hanaModels, studyModels } from './index';
import { dotModels } from '../../dot';
import './compare.css';

// 保留各轮试绘的分享地址，点绘单独使用 art=dot。
const editions = [
  { key: 'old', label: 'A 原版', models: undefined },
  { key: 'new', label: 'B 初稿', models: studyModels },
  { key: 'hana', label: 'C 花风', models: hanaModels },
  { key: 'dot', label: '彩线点绘', models: dotModels },
];

// 同一场景内仅切换绘谱。战局、行动顺序、昼夜、路线和镜头都留在原处。
export function mountComparison(scene: 'battle' | 'valley', redraw: (isOriginal: boolean) => void) {
  const panel = document.createElement('aside');
  panel.className = 'model-comparison ' + scene;
  panel.setAttribute('aria-label', '兵种试绘对照');
  const link = document.createElement('a');
  link.textContent = scene === 'battle' ? '大地图 ↗' : '战场 ↗';
  link.target = '_blank';
  link.rel = 'noopener';

  const buttons = editions.map(({ label }, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.title = '按 B 在最近选择的两版之间切换';
    button.onclick = () => choose(index);
    return button;
  });
  panel.append(...buttons, link);
  document.body.append(panel);

  const art = new URLSearchParams(location.search).get('art');
  const requested = editions.findIndex(edition => edition.key === art);
  const defaults = 'dot';
  const initial = requested >= 0 ? requested : editions.findIndex(edition => edition.key === defaults);
  let selected = -1;
  let previous = editions.findIndex(edition => edition.key === (art === 'old' ? 'dot' : 'old'));
  function choose(index: number) {
    if (selected === index) return;
    if (selected >= 0) previous = selected;
    selected = index;
    const edition = editions[index];
    setModelEdition(edition.models);
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    const url = new URL(location.href);
    url.searchParams.set('art', edition.key);
    history.replaceState(history.state, '', url);
    link.href = (scene === 'battle' ? './valley.html?strategy&art=' : './?art=') + edition.key;
    redraw(edition.key === 'old');
  }
  const key = (event: KeyboardEvent) => {
    if (event.code !== 'KeyB' || event.repeat || event.isComposing ||
        event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.target instanceof HTMLElement &&
        (event.target.isContentEditable || event.target.matches('input,textarea,select'))) return;
    event.preventDefault();
    choose(previous);
  };
  choose(initial);
  window.addEventListener('keydown', key);
  return () => {
    window.removeEventListener('keydown', key);
    panel.remove();
    setModelEdition(dotModels);
  };
}
