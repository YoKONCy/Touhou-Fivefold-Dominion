import { DEGREE, type Camera } from './camera';
import type { Orbit } from './orbit';

// 方位刻度显示视线指向，指针则指向屏幕上实际的地理北方。
const directions = ['北', '西北', '西', '西南', '南', '东南', '东', '东北'];
export function compass(c: Camera, orbit: Orbit, interrupt: () => void) {
  const button = document.getElementById('compass')!;
  const needle = document.getElementById('needle')!;
  const readout = document.getElementById('bearing')!;
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  let previous = '', label = '';
  let drag: { id: number; x: number; y: number; moved: boolean } | undefined;
  button.hidden = false;

  function refresh(turning: boolean) {
    const angle = (c.north / DEGREE).toFixed(2);
    if (angle !== previous) {
      needle.setAttribute('transform', 'rotate(' + angle + ' 36 36)');
      previous = angle;
    }
    const azimuth = Math.round(-c.yaw / DEGREE + 360) % 360;
    const index = (Math.round(c.yaw / (Math.PI / 4)) + 8) % 8;
    const status = directions[index] + ' ' + azimuth + '° · 俯角 ' + Math.round(Math.asin(c.back[1]) / DEGREE) + '°';
    if (label !== status) {
      readout.textContent = label = status;
      button.setAttribute('aria-label', '罗盘，' + status + '，点击复北，拖动旋转与俯仰');
    }
    button.toggleAttribute('data-turning', turning || !!drag || orbit.active);
  }

  function reset() {
    interrupt();
    orbit.stop();
    c.resetOrientation();
  }

  button.addEventListener('pointerdown', e => {
    if (drag || e.button !== 0) return;
    e.preventDefault();
    interrupt();
    orbit.stop();
    button.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
  }, options);
  button.addEventListener('pointermove', e => {
    if (drag?.id !== e.pointerId) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    orbit.drag(dx, dy);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: true };
  }, options);
  button.addEventListener('pointerup', e => {
    if (drag?.id !== e.pointerId) return;
    if (!drag.moved) reset();
    else if (orbit.draggedYaw) orbit.snap();
    drag = undefined;
  }, options);
  function cancel() { drag = undefined; }
  function interrupted(e: PointerEvent) { if (e.pointerId === drag?.id) cancel(); }
  button.addEventListener('lostpointercapture', interrupted, options);
  button.addEventListener('pointercancel', interrupted, options);
  window.addEventListener('blur', cancel, options);
  // 键盘或读屏激活没有指针事件，避免把拖动结束后的合成点击误作复位。
  button.addEventListener('click', e => { if (!e.detail) reset(); }, options);
  return {
    refresh,
    dispose() {
      listeners.abort();
      button.hidden = true;
    },
  };
}
