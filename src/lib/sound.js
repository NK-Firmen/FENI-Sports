// Signaltöne (Satzpause, Aufwärmen und Dehnen, Zirkel) und Vibration (Vibration klappt nur auf Android).
// Ton, Lautstärke und Dauer stellt jede Person im Profil ein.
let ctx = null;
let stale = false; // war die App im Hintergrund? Dann beim nächsten Antippen neu aufbauen (iOS bleibt sonst manchmal stumm)

export const TONES = [
  { id: 'piep', label: 'Piep' },
  { id: 'zweiklang', label: 'Zweiklang' },
  { id: 'gong', label: 'Gong' },
  { id: 'glocke', label: 'Boxring-Glocke' },
  { id: 'pfeife', label: 'Trillerpfeife' }
];
export const TONE_LENGTHS = [
  { value: 'kurz', label: 'Kurz', sec: 0.25 },
  { value: 'mittel', label: 'Mittel', sec: 0.6 },
  { value: 'lang', label: 'Lang', sec: 1.2 }
];
export const SOUND_DEFAULTS = { tone: 'piep', volume: 100, toneLength: 'mittel' };
let cfg = { ...SOUND_DEFAULTS };

// Aus den Einstellungen im Profil (prefs.tone, prefs.volume, prefs.toneLength)
export function setSoundPrefs(prefs) {
  cfg = {
    tone: TONES.some((t) => t.id === prefs?.tone) ? prefs.tone : SOUND_DEFAULTS.tone,
    volume: prefs?.volume >= 10 && prefs?.volume <= 100 ? prefs.volume : SOUND_DEFAULTS.volume,
    toneLength: TONE_LENGTHS.some((l) => l.value === prefs?.toneLength) ? prefs.toneLength : SOUND_DEFAULTS.toneLength
  };
}

function create() {
  try { if (ctx) ctx.close(); } catch { /* egal */ }
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  stale = false;
}
// Bei einer Berührung aufrufen: iOS gibt den Ton erst nach einem Antippen frei
export function unlockAudio() {
  try {
    if (!ctx || stale || ctx.state === 'closed') create();
    if (ctx.state !== 'running') ctx.resume();
  } catch { ctx = null; }
}
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { stale = true; return; }
    // Zurück in der App: erst einmal weiterlaufen lassen (Android); bei der nächsten Berührung neu aufbauen (iOS)
    try { if (ctx && ctx.state !== 'running') ctx.resume(); } catch { /* egal */ }
  });
  // Jede Berührung gibt den Ton (wieder) frei, falls er noch nicht läuft, auch nach dem Neustart der App mitten in der Pause
  document.addEventListener('pointerdown', () => { if (!ctx || stale || ctx.state !== 'running') unlockAudio(); }, { capture: true, passive: true });
}

// Ein Ton ab Zeitpunkt t mit Dauer d an den Ausgang out
function voice(type, t, d, out) {
  const env = (g, peak, attack, release = d) => {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + release);
  };
  const osc = (wave, f, peak, attack, release) => {
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.type = wave; o.frequency.setValueAtTime(f, t);
    env(g, peak, attack, release);
    o.connect(g).connect(out); o.start(t); o.stop(t + (release || d) + 0.05);
    return o;
  };
  // Angeschlagener Ton: kräftig halten, dann ausklingen (klingt länger und lauter nach als ein reines Abklingen)
  const strike = (f, peak, len) => {
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.004);
    g.gain.exponentialRampToValueAtTime(peak * 0.45, t + len * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.05);
  };
  if (type === 'zweiklang') {
    // Zwei Töne aufwärts, je halbe Dauer
    const h = Math.max(0.12, d / 2);
    const a = ctx.createOscillator(); const g = ctx.createGain();
    a.type = 'triangle'; a.frequency.setValueAtTime(660, t); a.frequency.setValueAtTime(990, t + h);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9, t + 0.015);
    g.gain.setValueAtTime(0.9, t + h - 0.02); g.gain.exponentialRampToValueAtTime(0.5, t + h); g.gain.exponentialRampToValueAtTime(0.9, t + h + 0.015);
    g.gain.setValueAtTime(0.9, t + 2 * h - 0.06); g.gain.exponentialRampToValueAtTime(0.0001, t + 2 * h);
    a.connect(g).connect(out); a.start(t); a.stop(t + 2 * h + 0.05);
    return 2 * h;
  }
  if (type === 'gong') {
    // Tiefer, lang ausklingender Ton mit unharmonischen Obertönen
    const len = Math.max(0.7, d * 2);
    [[196, 0.85], [196 * 2.01, 0.45], [196 * 2.76, 0.36], [196 * 5.4, 0.13]].forEach(([f, p]) => strike(f, p, len));
    return len;
  }
  if (type === 'glocke') {
    // Helles, metallisches „Ding“ wie die Glocke im Boxring
    const len = Math.max(0.5, d * 1.5);
    [[1180, 0.85], [1180 * 2.4, 0.45], [1180 * 3.9, 0.27], [1180 * 5.25, 0.13]].forEach(([f, p]) => strike(f, p, len));
    return len;
  }
  if (type === 'pfeife') {
    // Trillerpfeife: hoher Ton mit schnellem Flattern
    const o = ctx.createOscillator(); const g = ctx.createGain();
    const lfo = ctx.createOscillator(); const depth = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(2900, t);
    lfo.type = 'square'; lfo.frequency.setValueAtTime(26, t); depth.gain.setValueAtTime(170, t);
    lfo.connect(depth).connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.75, t + 0.02);
    g.gain.setValueAtTime(0.75, t + Math.max(0.03, d - 0.05)); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(out);
    o.start(t); lfo.start(t); o.stop(t + d + 0.05); lfo.stop(t + d + 0.05);
    return d;
  }
  // Piep: klarer Sinuston
  const o = ctx.createOscillator(); const g = ctx.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(880, t);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.95, t + 0.015);
  g.gain.setValueAtTime(0.95, t + Math.max(0.02, d - 0.05)); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(out); o.start(t); o.stop(t + d + 0.05);
  return d;
}

function play(times, { tone, volume, toneLength }) {
  if (!ctx) return;
  if (ctx.state !== 'running') { try { ctx.resume(); } catch { /* egal */ } }
  const d = (TONE_LENGTHS.find((l) => l.value === toneLength) || TONE_LENGTHS[1]).sec;
  // Lautstärke, dazu ein Begrenzer gegen Übersteuern bei mehreren Obertönen
  const master = ctx.createGain(); master.gain.value = Math.max(0.1, Math.min(1, volume / 100));
  const limit = ctx.createDynamicsCompressor();
  limit.threshold.value = -3; limit.knee.value = 0; limit.ratio.value = 20; limit.attack.value = 0.0005; limit.release.value = 0.1;
  master.connect(limit).connect(ctx.destination);
  let t = ctx.currentTime + 0.03;
  for (let i = 0; i < times; i++) {
    const len = voice(tone, t, d, master);
    // Beim Gong klingen die Schläge ineinander, sonst eine kurze Lücke
    t += tone === 'gong' ? Math.max(0.45, d) : len + 0.12;
  }
}

export function beep(times = 2) {
  try { play(times, cfg); } catch { /* ohne Ton */ }
  try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch { /* ohne Vibration */ }
}
// Probehören in den Einstellungen (läuft immer nach einem Antippen)
export function previewTone(prefs) {
  unlockAudio();
  const p = { ...cfg, ...prefs };
  try { play(1, p); } catch { /* ohne Ton */ }
}
