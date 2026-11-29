import type { SpellDef } from '@core/types';
import { DEATH_CREATURES } from '../factions/death/creatures';

/** 原版双修召唤属于自然系，召来的部队沿用幽冥公馆的正式兵种。 */
function demonSummon(
  id: string,
  enName: string,
  level: SpellDef['level'],
  manaCost: number,
  summonTemplateId: string,
  summary: string,
) {
  const creature = DEATH_CREATURES[summonTemplateId];
  return {
    id, enName, level, manaCost, summonTemplateId, summary,
    name: `召请·${creature.name}`,
    spellCardPrefix: '魔召',
    alignment: 'nature',
    isDemonSummon: true,
    specialEffect: 'summon_creature',
    targetType: 'hex_empty',
    range: 12,
    ignoreLos: true,
    vfxKey: 'death_curse',
    description: `自然魔法与恶魔学均达到 ${level} 阶时习得。在空地召唤一队${creature.name}。若己方已有同种召唤部队，本次兵力直接并入该队。`,
  } satisfies SpellDef;
}

export const DEMON_SUMMON_SPELLS = [
  demonSummon('nature_summon_imp', 'Summon Imps', 1, 5, 'koakuma_imp', '唤来会飞的小恶魔，吸取敌方施法者的灵力。'),
  demonSummon('nature_summon_cerberus', 'Summon Cerberi', 2, 8, 'hell_raven', '唤来地狱鸦，以三翼裂袭横扫前方敌军。'),
  demonSummon('nature_summon_ice_demon', 'Summon Ice Demon', 3, 12, 'abyss_ice_demon', '唤来深渊冰魔，近战命中时有概率冻结敌人。'),
  demonSummon('nature_summon_venom_spawn', 'Summon Venom Spawn', 4, 18, 'miasma_venom_youkai', '唤来毒瘴妖，从远处向敌军喷射剧毒。'),
  demonSummon('nature_summon_devil', 'Summon Devils', 5, 24, 'abyss_gap_devil', '唤来能全图瞬移的深渊隙间恶魔。它也能召唤深渊冰魔。'),
];
