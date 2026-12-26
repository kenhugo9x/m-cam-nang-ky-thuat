/* Service Worker của M-Cẩm Nang Kỹ Thuật.
 * Hai kho tách riêng:
 *   mcn-app-<BUILD> : giao diện (HTML, CSS, JS, biểu tượng). Đổi theo phiên bản ứng dụng.
 *   mcn-data        : bài học, ký hiệu, hình. Đổi theo phiên bản nội dung, do js/data.js quản lý.
 * Tiến độ, ghi chú, bài đã lưu nằm trong IndexedDB. Tệp này không bao giờ đụng tới chúng.
 * BUILD do tools/build.mjs tự điền, không sửa tay. */
const BUILD = '1.0.0-e80f1880ac';
const APP_CACHE = 'mcn-app-' + BUILD;
const DATA_CACHE = 'mcn-data';
const SHELL = [
  './', 'index.html', 'style.css', 'app.js', 'manifest.json',
  'js/store.js', 'js/data.js', 'js/ui.js', 'js/lesson.js', 'js/quiz.js', 'js/pages.js', 'js/sims.js', 'js/config.js',
  'assets/icons/icon.svg', 'assets/icons/icon-192.png', 'assets/icons/icon-512.png', 'assets/icons/maskable-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(APP_CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))));
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys())
      if (k.startsWith('mcn-app-') && k !== APP_CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || !url.href.startsWith(self.registration.scope)) return;

  if (req.mode === 'navigate') {
    e.respondWith(caches.open(APP_CACHE).then(c => c.match('index.html')).then(r => r || fetch(req)));
    return;
  }
  if (url.searchParams.has('h')) {               // tệp nội dung có mã băm: đã tải thì dùng mãi
    e.respondWith((async () => {
      const c = await caches.open(DATA_CACHE), hit = await c.match(req.url);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) await c.put(req.url, res.clone());
      return res;
    })());
    return;
  }
  if (url.pathname.endsWith('/data/index.json')) return;   // luôn hỏi mạng; bản offline do js/data.js giữ
  e.respondWith(caches.open(APP_CACHE).then(c => c.match(req, { ignoreSearch: true })).then(r => r || fetch(req)));
});
