const CACHE = 'kal-dive-82d423bc5dcf';
const FILES = ["./","canvaskit.wasm","icon-180.png","icon-192.png","icon-512.png","manifest.json","_expo/static/js/web/index-b4f632081d76728d28bde9125f2e1540.js"];
self.addEventListener('install', (e) => e.waitUntil(
  caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('kal-dive-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // The page itself: newest version when online, saved copy after 4 seconds or when offline.
  if (e.request.mode === 'navigate') {
    const saved = () => caches.match('./').then((r) => r || Response.error());
    e.respondWith(Promise.race([
      fetch(e.request, { cache: 'no-cache' }).then((r) => (r.ok ? r : saved())).catch(saved),
      new Promise((done) => setTimeout(done, 4000)).then(() => caches.match('./')).then((r) => r || fetch(e.request)),
    ]));
  } else e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request)));
});
