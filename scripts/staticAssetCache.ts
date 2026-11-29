import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { relative } from 'node:path';
import { normalizePath, type Plugin, type ResolvedConfig } from 'vite';

export function staticAssetCache(): Plugin {
  let config: ResolvedConfig;
  const mediaUrls = new Map<string, string>();
  const publicMedia = new Map<string, string>();

  return {
    name: 'touhou-static-asset-cache',
    enforce: 'pre',
    configResolved(resolved) {
      config = resolved;
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url ?? '';
        if (mediaUrls.get(url.split('?')[0]) === url) {
          res.setHeader('Cache-Control', 'private, max-age=31536000, immutable');
        }
        next();
      });
    },
    load(id) {
      // 开发时只缓存实际图片和音频，模块请求继续交给 Vite 热更新。
      if (!/\.(webp|mp3)(\?url)?$/.test(id)) return;
      const file = id.split('?')[0];
      const path = normalizePath(relative(config.root, file));
      const isPublicAudio = path.startsWith('public/assets/audio/') && id.endsWith('.mp3?url');
      if (!isPublicAudio && !(config.command === 'serve' && path.startsWith('src/assets/'))) return;
      const revision = createHash('sha256').update(readFileSync(file)).digest('hex').slice(0, 16);
      // 保留公开音轨的原地址，文件替换后仅更新版本参数。
      const assetPath = isPublicAudio ? path.slice('public/'.length) : path;
      const versionedPath = `${assetPath}?rev=${revision}`;
      const url = config.base + versionedPath;
      if (isPublicAudio) publicMedia.set(assetPath, versionedPath);
      mediaUrls.set(config.base + assetPath, url);
      this.addWatchFile(file);
      return `export default ${JSON.stringify(url)}`;
    },
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        // 只缓存本次构建引用的静态资源。
        const assets = Object.keys(bundle).filter((name) => name.startsWith('assets/'));
        assets.push(...publicMedia.values());
        const worker = readFileSync(new URL('./static-cache-worker.js', import.meta.url), 'utf8');
        this.emitFile({
          type: 'asset',
          fileName: 'static-cache.js',
          source: worker.replace('__BUILD_ASSETS__', JSON.stringify(assets.sort())),
        });
      },
    },
  };
}
