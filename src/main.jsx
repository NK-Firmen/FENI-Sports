import { render } from 'preact';
import '@fontsource/barlow/latin-400.css';
import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow/latin-700.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-800.css';
import '@fontsource/barlow-condensed/latin-800-italic.css';
import './styles.css';
import { App } from './App.jsx';
import { boot, setState, toast } from './state.js';
import { createDemoStore } from './lib/store-demo.js';

// Firebase-Daten stehen in firebase-config.json neben der App. Fehlen sie, startet die Testversion mit Beispieldaten.
// Die zuletzt geladenen Daten werden gemerkt, damit die App auch ohne Netz im Studio startet.
const CFG_KEY = 'feni.firebaseConfig';
const valid = (cfg) => cfg && cfg.apiKey && cfg.projectId ? cfg : null;
function storedConfig() { try { return valid(JSON.parse(localStorage.getItem(CFG_KEY) || 'null')); } catch { return null; } }
async function loadConfig() {
  try {
    const res = await fetch('./firebase-config.json', { cache: 'no-store' });
    const type = res.headers.get('content-type') || '';
    if (!res.ok || !type.includes('json')) return storedConfig();
    const cfg = valid(await res.json());
    try { if (cfg) localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); } catch { /* egal */ }
    return cfg || storedConfig();
  } catch { return storedConfig(); }
}

async function start() {
  render(<App />, document.getElementById('app'));
  const params = new URLSearchParams(location.search);
  // Gespeicherte Einstellungen sofort nutzen und nur im Hintergrund auffrischen; nur beim allerersten Start auf das Netz warten
  const stored = params.has('demo') ? null : storedConfig();
  if (stored) loadConfig();
  const config = params.has('demo') ? null : stored || await loadConfig();
  if (config) {
    const { createFirebaseStore } = await import('./lib/store-firebase.js');
    boot(createFirebaseStore(config, { onWriteError: (err) => { console.error(err); toast('Speichern hat nicht geklappt. Bitte prüfe deine Verbindung.'); } }));
  } else {
    boot(createDemoStore());
  }
}

function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  try {
    navigator.serviceWorker.register('./sw.js').then((reg) => {
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        if (!nw) return;
        nw.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) setState({ updateReady: true });
        });
      });
    }).catch(() => { /* z. B. in einer Vorschau ohne Service Worker */ });
  } catch { /* nicht verfügbar */ }
}

start();
registerServiceWorker();
