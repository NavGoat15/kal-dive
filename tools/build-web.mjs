// Builds the website into docs/, which GitHub Pages serves. Run: npm run build
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const OUT = 'docs';
if (!existsSync('public/canvaskit.wasm')) execSync('npx setup-skia-web public', { stdio: 'inherit' });
execSync(`npx expo export --platform web --output-dir ${OUT}`, { stdio: 'inherit' });
writeFileSync(join(OUT, '.nojekyll'), ''); // without this GitHub hides folders that start with _

const walk = (dir) => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));
const files = walk(OUT).map((f) => relative(OUT, f).split(sep).join('/')).filter((f) => !/^(\.nojekyll|sw\.js|metadata\.json|index\.html)$/.test(f));
const hash = createHash('sha256');
for (const f of ['index.html', ...files]) hash.update(f).update(readFileSync(join(OUT, f)));

// The service worker keeps a copy of the whole game on the phone, so it also opens with no internet.
writeFileSync(join(OUT, 'sw.js'), `const CACHE = 'kal-dive-${hash.digest('hex').slice(0, 12)}';
const FILES = ${JSON.stringify(['./', ...files])};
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
`);
console.log(`Website ready in ${OUT}/ (${files.length + 1} files)`);
