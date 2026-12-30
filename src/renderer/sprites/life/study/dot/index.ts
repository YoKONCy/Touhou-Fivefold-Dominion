import { token } from '../../../dot/loom';
import { archerPoses, bladePoses, casterPoses, hybridPoses } from '../../../dot/motion';
import { kedama } from './kedama';
import { archer, shrineKeeper } from './shrine';
import { child } from './festival';
import { komainu } from './guardian';
import { turret } from './orbs';
import { samurai, blade } from './swords';
import { maiden } from './prayer';
import { dancer } from './dancer';
import { steed } from './steed';
import { seraph } from './seraph';
import { cannon } from './cannon';

export const lifeDotModels = {
  creature_kedama: token(kedama, 25, 2, 44),
  creature_ofuda_archer: token(archer, 23, 3, 42, archerPoses),
  creature_shide_child: token(child, 20, 2, 44, casterPoses),
  creature_komainu: token(komainu, 36, 1, 48),
  creature_yinyang_turret: token(turret, 18, 5, 60),
  creature_omamori_samurai: token(samurai, 32, 10, 44, casterPoses),
  creature_exorcist_blade: token(blade, 28, 2, 42, bladePoses),
  creature_prayer_maiden: token(maiden, 26, 2, 42, hybridPoses),
  creature_kagura_dancer: token(dancer, 28, 1, 42, hybridPoses),
  creature_onbashira_steed: token(steed, 24, 1, 45),
  creature_hakurei_seraph: token(seraph, 24, 1, 44, casterPoses),
  creature_exorcism_cannon: token(cannon, 32, 2, 60),
  hero_reimu: token(shrineKeeper, 23, 2, 44, hybridPoses),
};
