import type { SpriteRigSpec } from '../../voxel/types';
import { bladeStudy } from './exorcistBlade';
import { seraphStudy } from './hakureiSeraph';
import { steedStudy } from './onbashiraSteed';
import { bladeHana } from './hana/exorcistBlade';
import { riderHana } from './hana/onbashiraSteed';
import { seraphHana } from './hana/hakureiSeraph';

function lifeStudy(blade: SpriteRigSpec, steed: SpriteRigSpec, seraph: SpriteRigSpec) {
  return new Map([
    ['creature_exorcist_blade', blade],
    ['creature_onbashira_steed', steed],
    ['creature_hakurei_seraph', seraph],
  ]);
}

export const studyModels = lifeStudy(bladeStudy, steedStudy, seraphStudy);
export const hanaModels = lifeStudy(bladeHana, riderHana, seraphHana);
