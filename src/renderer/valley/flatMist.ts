import { WORLD } from '../../strategy/regions';
import type { ValleyTile } from '../../strategy/valley';
import type { Reconnaissance } from '../../strategy/visibility';
import { cloudField, cloudSize } from './vapour';
import type { BlockArea } from './terrainBlock';

function layer(w: number, h: number) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas.getContext('2d')!;
}

function pattern(night: boolean) {
  const field = cloudField();
  const ctx = layer(cloudSize, cloudSize);
  const image = ctx.createImageData(cloudSize, cloudSize);
  for (let i = 0; i < field.length; i += 4) {
    const light = field[i] * 0.82 + field[i + 3] * 0.18 + (field[i + 1] + field[i + 2] - 255) * 0.11;
    image.data[i] = night ? 10 + light * 0.19 : 31 + light * 0.50;
    image.data[i + 1] = night ? 13 + light * 0.25 : 39 + light * 0.51;
    image.data[i + 2] = night ? 25 + light * 0.39 : 65 + light * 0.47;
    image.data[i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  return ctx.createPattern(ctx.canvas, 'repeat')!;
}

// 平面绘制使用和三维相同的云纹及侦察记录。探索和近况两张遮罩只在落格时改动，平移不重建。
export function flatMist(sight: Reconnaissance<ValleyTile>) {
  const x = WORLD.west, y = WORLD.north, w = WORLD.east - x, h = WORLD.south - y;
  const known = layer(w / 2, h / 2), visible = layer(w / 2, h / 2);
  const stamp = layer(76, 40);
  stamp.setTransform(38, 0, 0, 20, 38, 20);
  const brush = stamp.createRadialGradient(0, 0, 0, 0, 0, 1);
  brush.addColorStop(0, '#fff');
  brush.addColorStop(0.61, '#fff');
  brush.addColorStop(0.71, '#ffffffed');
  brush.addColorStop(1, '#ffffff00');
  stamp.fillStyle = brush;
  stamp.fillRect(-1, -1, 2, 2);
  const cloud = [pattern(false), pattern(true)];
  let last = -1;
  function record() {
    if (last === sight.revision) return;
    last = sight.revision;
    for (const mask of [known, visible]) {
      mask.setTransform(0.5, 0, 0, 0.5, -x / 2, -y / 2);
      mask.clearRect(x, y, w, h);
    }
    for (const t of sight.tiles.values()) {
      const live = sight.canSee(t.key);
      const rise = t.terrain === 'building' ? 63 : t.terrain === 'forest' ? 27 : 8;
      const top = t.y - rise - 18;
      known.drawImage(stamp.canvas, t.x - 38, top, 76, rise + 38);
      if (live) visible.drawImage(stamp.canvas, t.x - 38, top, 76, rise + 38);
    }
  }
  return (ctx: CanvasRenderingContext2D, t: number, night: boolean, area: BlockArea) => {
    record();
    const bank = cloud[+night];
    ctx.save();
    for (let j = 0; j < 2; j++) {
      const size = j ? 1.8 : 3.7, rate = j ? 6.8 : 4.5;
      bank.setTransform(new DOMMatrix([size, 0, 0, size * 0.69, rate * t, -rate * 0.26 * t]));
      ctx.fillStyle = bank;
      ctx.globalAlpha = j ? 0.38 : 1;
      ctx.fillRect(area.x - 2, area.y - 2, area.w + 4, area.h + 4);
    }
    ctx.globalAlpha = 1;
    ctx.imageSmoothingEnabled = true;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.drawImage(known.canvas, x, y, w, h);
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillStyle = night ? '#111635a4' : '#25355398';
    ctx.fillRect(x, y, w, h);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.drawImage(visible.canvas, x, y, w, h);
    ctx.restore();
  };
}
