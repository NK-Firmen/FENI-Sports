// Bildschirm wach halten, solange ein Timer läuft (wo das Handy es erlaubt).
// Geht beim Wechsel in eine andere App verloren und wird beim Zurückkommen neu angefragt.
let sentinel = null;
let pending = false;
let wanted = false;

async function acquire() {
  if (!wanted || sentinel || pending || !('wakeLock' in navigator) || document.visibilityState !== 'visible') return;
  pending = true;
  try {
    const s = await navigator.wakeLock.request('screen');
    if (!wanted) { s.release().catch(() => {}); return; }
    sentinel = s;
    s.addEventListener('release', () => { if (sentinel === s) sentinel = null; });
  } catch { /* nicht erlaubt oder nicht vorhanden: dann eben ohne */ } finally { pending = false; }
}

export function keepAwake(on) {
  wanted = on;
  if (on) { acquire(); return; }
  if (sentinel) { const s = sentinel; sentinel = null; s.release().catch(() => {}); }
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') acquire(); });
}
