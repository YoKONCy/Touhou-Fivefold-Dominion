import { createPinia } from 'pinia';
import { createApp } from 'vue';
import App from './App.vue';
import './style.css';

// 启动《东方五律战记》(Touhou: Fivefold Dominion) Vue 3 + Pinia 应用
const app = createApp(App);
app.use(createPinia());
app.mount('#app');

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const workerUrl = `${import.meta.env.BASE_URL}static-cache.js`;
  navigator.serviceWorker.register(workerUrl, { updateViaCache: 'none' }).catch(() => {
    // 浏览器禁用持久缓存时，资源仍按普通网络请求加载。
  });
}
