import { bakeSoil, type SoilJob } from './spatial/soil';
import { paintBlock, type BlockJob } from './terrainBlock';

let roads: Float32Array;
self.onmessage = ({ data }: MessageEvent<Float32Array | BlockJob | SoilJob>) => {
  if (data instanceof Float32Array) {
    roads = data;
    return;
  }
  if ('soil' in data) {
    const pixels = bakeSoil(data);
    self.postMessage(pixels, { transfer: [pixels.buffer] });
    return;
  }
  const block = paintBlock(data, roads);
  self.postMessage(block, { transfer: [block.pixels.buffer, block.moon.buffer, block.water.buffer, block.grass.buffer] });
};
