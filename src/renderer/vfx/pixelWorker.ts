import { PixelRaster, type FxCue, type FxJob } from './pixelRaster';

let renderer: PixelRaster | undefined;
let cues: readonly FxCue[] = [];
self.onmessage = ({ data }: MessageEvent<FxJob | null>) => {
  if (!data) {
    renderer?.clear();
    cues = [];
    return;
  }
  renderer ??= new PixelRaster(data.width, data.height);
  if (data.cues) cues = data.cues;
  const result = renderer.draw({ ...data, cues });
  self.postMessage(result, { transfer: [result.pixels] });
};

self.postMessage('ready');
