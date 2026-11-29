/**
 * 独立高分可爱像素风静态头像自动注册表
 *
 * 通过 Vite `import.meta.glob` 自动发现 `src/assets/avatars/**\/*.webp` 下的全部头像资源，
 * 以文件名（不含扩展名）作为 `voxelBlueprintId` 映射键；
 * 后续新增生命、混沌、秩序、自然、力量等阵营的压缩 WebP 头像时，只需放入对应子目录即可自动生效。
 */

const avatarAssetModules = import.meta.glob<string>('../../../assets/avatars/**/*.webp', {
  eager: true,
  import: 'default',
});

const CUSTOM_AVATAR_MAP: Record<string, string> = {};

for (const [assetPath, assetUrl] of Object.entries(avatarAssetModules)) {
  const match = assetPath.match(/([^/\\]+)\.webp$/i);
  if (match && assetUrl) {
    CUSTOM_AVATAR_MAP[match[1]] = assetUrl;
  }
}

/** 获取角色专属高分像素头像 URL（若尚未配置则返回 undefined，自动回退至程序化像素烘焙头像） */
export function getCustomAvatarUrl(blueprintId: string): string | undefined {
  return CUSTOM_AVATAR_MAP[blueprintId];
}

/** 判断角色是否已接入高分像素静态头像（用于 UI 层切换平滑高质量缩放，避免非整数倍 pixelated 抽点） */
export function hasCustomAvatar(blueprintId: string): boolean {
  return Boolean(CUSTOM_AVATAR_MAP[blueprintId]);
}
