import { dotModels } from './dot';
import type { SpriteRigSpec } from './voxel/types';

// 常规战斗和河谷都用彩线稿。只有在对照时显式传入空值才回到原版。
let edition: ReadonlyMap<string, SpriteRigSpec> | undefined = dotModels;

export function setModelEdition(models?: ReadonlyMap<string, SpriteRigSpec>) {
  edition = models;
}

export function activeModel(id: string, original: SpriteRigSpec) {
  return edition?.get(id) ?? original;
}
