import { createPinia } from 'pinia';
import { createApp } from 'vue';
import App from './App.vue';
import type { RehearsalFrame } from './ui/rehearsalPort';
import './style.css';
// 单独声明两套 HUD 的样式依赖，让开发服务器直接跟踪和更新各自的文件。
import './ui/battle.css';
import './ui/preparation.css';

// 启动《东方五律战记》(Touhou: Fivefold Dominion) Vue 3 + Pinia 应用
const port = new URLSearchParams(location.search).has('rehearsal')
  ? (window.frameElement as RehearsalFrame | null)?.rehearsal : undefined;
const app = createApp(App, { port });
if (port) {
  app.config.errorHandler = err => {
    console.error('河谷演练中断', err);
    port.fail();
  };
  port.dispose = () => app.unmount();
}
app.use(createPinia());
app.mount('#app');

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const workerUrl = `${import.meta.env.BASE_URL}static-cache.js`;
  navigator.serviceWorker.register(workerUrl, { updateViaCache: 'none' }).catch(() => {
    // 浏览器禁用持久缓存时，资源仍按普通网络请求加载。
  });
}
