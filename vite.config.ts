import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';
import { staticAssetCache } from './scripts/staticAssetCache';

// Vite 与 Vitest 统一构建配置（生产环境自动适配 GitHub Pages 子路径）
export default defineConfig(({ command, isPreview }) => ({
  // 开发模块和热更新使用项目子路径，避免同端口的其他项目标签页误载本项目模块。
  base: process.env.VITE_BASE_PATH ?? (command === 'build' || isPreview ? '/Touhou-Fivefold-Dominion/' : '/Touhou-H4/'),
  plugins: [vue(), tailwindcss(), staticAssetCache()],
  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        valley: fileURLToPath(new URL('./valley.html', import.meta.url)),
      },
    },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@core': fileURLToPath(new URL('./src/core', import.meta.url)),
      '@data': fileURLToPath(new URL('./src/data', import.meta.url)),
      '@ai': fileURLToPath(new URL('./src/ai', import.meta.url)),
      '@audio': fileURLToPath(new URL('./src/audio', import.meta.url)),
      '@net': fileURLToPath(new URL('./src/net', import.meta.url)),
      '@renderer': fileURLToPath(new URL('./src/renderer', import.meta.url)),
      '@ui': fileURLToPath(new URL('./src/ui', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    strictPort: false,
  },
}));
