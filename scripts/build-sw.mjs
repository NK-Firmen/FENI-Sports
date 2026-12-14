// Erzeugt nach dem Build den Service Worker mit der Liste aller App-Dateien (für die Nutzung ohne Netz).
import { readdirSync, statSync, writeFileSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createHash } from 'node:crypto';

const dist = new URL('../docs/', import.meta.url).pathname;
const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else files.push(relative(dist, p).split('\\').join('/'));
  }
})(dist);

const assets = files.filter((f) => f !== 'sw.js' && f !== '.nojekyll' && f !== 'firebase-config.json' && !f.endsWith('.map') && !f.endsWith('.woff')).sort();
const hash = createHash('sha256');
for (const f of assets) hash.update(f).update(readFileSync(join(dist, f)));
const version = `feni-${hash.digest('hex').slice(0, 12)}`;

const sw = `// FENI Sports Service Worker (automatisch erzeugt)
const VERSION = '${version}';
const ASSETS = ${JSON.stringify(['./', ...assets.map((f) => './' + f)], null, 0)};

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION)
    .then((c) => c.addAll(ASSETS).then(() => c.add('./firebase-config.json').catch(() => {})))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('feni-') && k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Firebase und andere Dienste nicht abfangen
  if (url.pathname.endsWith('/firebase-config.json')) {
    e.respondWith(fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req)));
    return;
  }
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(() => caches.match(new URL('./index.html', self.registration.scope).href)));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
    return res;
  })));
});
`;
writeFileSync(join(dist, 'sw.js'), sw);
writeFileSync(join(dist, '.nojekyll'), ''); // GitHub Pages: Dateien ohne Umwege ausliefern
console.log(`Service Worker erstellt: ${version}, ${assets.length} Dateien`);
