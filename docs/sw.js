// FENI Sports Service Worker (automatisch erzeugt)
const VERSION = 'feni-029c5ca4df17';
const ASSETS = ["./","./assets/barlow-condensed-latin-700-normal-v1xN8_Wq.woff2","./assets/barlow-condensed-latin-800-italic-Cnej2eWp.woff2","./assets/barlow-condensed-latin-800-normal-BKzMuPgK.woff2","./assets/barlow-latin-400-normal-qiz4-Cze.woff2","./assets/barlow-latin-500-normal-BPAOfeC8.woff2","./assets/barlow-latin-600-normal-DILqtrty.woff2","./assets/barlow-latin-700-normal-A9pxMQ4z.woff2","./assets/index-CxhIIuzO.css","./assets/index-kkloAeig.js","./assets/store-firebase-BYnXyWJg.js","./bilder/QUELLEN.md","./bilder/geraete/band.webp","./bilder/geraete/kettlebell.webp","./bilder/geraete/klimmzugstange.webp","./bilder/geraete/medizinball.webp","./bilder/uebungen/ausfallschritte.webp","./bilder/uebungen/bankdips.webp","./bilder/uebungen/bankdruecken.webp","./bilder/uebungen/beinbeuger.webp","./bilder/uebungen/beinpresse.webp","./bilder/uebungen/beinstrecker.webp","./bilder/uebungen/bizepsmaschine.webp","./bilder/uebungen/butterfly.webp","./bilder/uebungen/chinups.webp","./bilder/uebungen/french_press.webp","./bilder/uebungen/goblet_squat.webp","./bilder/uebungen/hammercurls.webp","./bilder/uebungen/kb_swing.webp","./bilder/uebungen/kh_bankdruecken.webp","./bilder/uebungen/kh_curls.webp","./bilder/uebungen/kh_fliegende.webp","./bilder/uebungen/kh_rudern.webp","./bilder/uebungen/kh_schraegbank.webp","./bilder/uebungen/kh_schulterdruecken.webp","./bilder/uebungen/kh_trizeps_ueberkopf.webp","./bilder/uebungen/kh_ueberzuege.webp","./bilder/uebungen/kickbacks.webp","./bilder/uebungen/klimmzuege.webp","./bilder/uebungen/kniebeuge.webp","./bilder/uebungen/latzug_breit.webp","./bilder/uebungen/latzug_eng.webp","./bilder/uebungen/lh_rudern.webp","./bilder/uebungen/lh_schulterdruecken.webp","./bilder/uebungen/plank.webp","./bilder/uebungen/rdl_kh.webp","./bilder/uebungen/rudermaschine.webp","./bilder/uebungen/russian_twists.webp","./bilder/uebungen/schraegbank_lh.webp","./bilder/uebungen/schulterpresse.webp","./bilder/uebungen/seitheben.webp","./bilder/uebungen/split_squat.webp","./bilder/uebungen/sumo_squat.webp","./bilder/uebungen/trizeps_seil.webp","./bilder/uebungen/vorgebeugtes_seitheben.webp","./bilder/uebungen/wadenheben_bp.webp","./bilder/uebungen/wall_balls.webp","./icons/apple-touch-icon.png","./icons/icon-192.png","./icons/icon-512.png","./icons/icon.svg","./icons/maskable-512.png","./index.html","./manifest.webmanifest"];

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
