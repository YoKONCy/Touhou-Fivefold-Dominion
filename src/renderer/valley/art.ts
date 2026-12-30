import type { MarchUnit } from './marchSprites';
import { Scene } from './paint';
import { headwaters } from './headwaters';
import { woods } from './woods';
import { castle } from './castle';
import { village } from './town';
import { drawBridge } from './bridge';
import { fences, mine } from './hamlet';
import { marchingCompany } from './march';
import { makeActors } from './life';
import { lighting, litPainting } from './light';

export function paintValley(still = true, night = false, march?: MarchUnit, zoom = 1, expanded = false) {
  const scene = new Scene(!still, expanded);
  woods(scene);
  headwaters(scene);
  mine(scene);
  fences(scene);
  castle(scene);
  village(scene);
  scene.compose();
  drawBridge(scene);
  if (still) {
    const tint = lighting(scene, night);
    scene.picture = litPainting(scene, night, tint);
    makeActors(scene, night)(scene.picture.data, 0, undefined, !march);
    if (march) scene.picture = marchingCompany(scene, night, tint).paint(scene.picture, march, zoom);
  }
  return scene;
}
