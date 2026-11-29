const scope = self.registration.scope;
const assets = new Set(__BUILD_ASSETS__.map((path) => new URL(path, scope).href));
const cacheName = 'touhou-static:' + scope;
const downloads = new Map();

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    try {
      const cache = await caches.open(cacheName);
      const oldFiles = (await cache.keys()).filter((request) => !assets.has(request.url));
      await Promise.all(oldFiles.map((request) => cache.delete(request)));
    } catch {
      // 存储不可用时，后续资源请求会回退到浏览器的网络缓存。
    }
    await self.clients.claim();
  })());
});

// 同一文件的并发请求共用一次下载，写盘失败时仍可使用网络响应。
function download(event, cache) {
  const { request } = event;
  let pending = downloads.get(request.url);
  if (!pending) {
    const headers = new Headers(request.headers);
    headers.delete('Range');
    const response = fetch(request, { headers, cache: 'force-cache' });
    const saved = response.then((result) => {
      if (result.status === 200 && !result.redirected &&
          !result.headers.get('Content-Type')?.includes('text/html') &&
          !result.headers.get('Cache-Control')?.includes('no-store')) {
        return cache.put(request.url, result.clone());
      }
    }).catch(() => {}).finally(() => downloads.delete(request.url));
    pending = { response, saved };
    downloads.set(request.url, pending);
  }
  event.waitUntil(pending.saved);
  return pending.response.then((result) => result.clone());
}

// 从完整音轨截取浏览器请求的字节范围，支持顺序播放、拖动和后缀范围。
async function audioRange(response, match) {
  const headers = new Headers(response.headers);
  // 整首顺播时可直接传递响应流，首段音频到达后即可开始播放。
  const streamFromStart = match[1] === '0' && !match[2] &&
    headers.has('Content-Length') && !headers.has('Content-Encoding');
  const blob = streamFromStart ? null : await response.blob();
  const size = blob ? blob.size : Number(headers.get('Content-Length'));
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  if (start > end || start >= size) {
    return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size } });
  }
  headers.delete('Content-Encoding');
  headers.set('Accept-Ranges', 'bytes');
  headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
  headers.set('Content-Length', String(end - start + 1));
  return new Response(blob ? blob.slice(start, end + 1) : response.body, { status: 206, headers });
}

async function serveAsset(event, range) {
  const { request } = event;
  let cache;
  let response;
  try {
    cache = await caches.open(cacheName);
    response = await cache.match(request.url);
  } catch {
    return fetch(request);
  }
  // 部分播放器会先探测前两个字节，这时无需提前拉取整首曲目。
  if (!response && range?.[0] === 'bytes=0-1') return fetch(request);
  response ??= await download(event, cache);
  return range && response.status === 200 ? audioRange(response, range) : response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || request.cache === 'no-store' || request.cache === 'only-if-cached' ||
      request.headers.has('Authorization')) return;
  if (request.mode === 'navigate' && (request.url === scope || request.url === scope + 'index.html')) {
    event.respondWith(fetch(request, { cache: 'no-cache' }));
    return;
  }
  if (!assets.has(request.url)) return;
  const header = request.headers.get('Range');
  const range = header?.match(/^bytes=(\d*)-(\d*)$/i);
  if (header && (!new URL(request.url).pathname.endsWith('.mp3') || !range || (!range[1] && !range[2]) || request.headers.has('If-Range'))) return;
  event.respondWith(serveAsset(event, range));
});
