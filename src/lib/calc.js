// Rechenlogik: Bestwerte, Gewichtssteigerung, Aufwärmsätze, Volumen, Plan-Wochen, Bestenliste
import { exById, exType } from '../data/exercises.js';

export const DAY = 86400000;
export const WEEK = 7 * DAY;

// ---------- Zahlen & Daten auf Deutsch ----------
export function fmtNum(n, digits = 1) {
  if (n === null || n === undefined || n === '' || Number.isNaN(Number(n))) return '–';
  const f = 10 ** digits;
  return (Math.round(Number(n) * f) / f).toLocaleString('de-DE', { maximumFractionDigits: digits });
}
export const fmtKg = (w) => `${fmtNum(w)} kg`;
export function fmtInt(n) { return Math.round(n || 0).toLocaleString('de-DE'); }
export function parseNum(v) {
  if (v === '' || v === null || v === undefined) return null;
  const n = Number(String(v).replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}
export function fmtDate(ts, opts = { day: 'numeric', month: 'short' }) {
  return new Date(ts).toLocaleDateString('de-DE', opts);
}
export function fmtDay(ts) {
  return new Date(ts).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
}
export function fmtClock(sec) {
  const s = Math.max(0, Math.round(sec));
  const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); const r = s % 60;
  const mm = h ? String(m).padStart(2, '0') : String(m);
  return (h ? `${h}:` : '') + `${mm}:${String(r).padStart(2, '0')}`;
}
export function fmtMinutes(sec) { return Math.max(1, Math.round(sec / 60)); }
export function relDay(ts, now = Date.now()) {
  const d0 = new Date(now); d0.setHours(0, 0, 0, 0);
  const diff = Math.round((d0.getTime() - new Date(ts).setHours(0, 0, 0, 0)) / DAY);
  if (diff === 0) return 'heute';
  if (diff === 1) return 'gestern';
  if (diff < 7) return `vor ${diff} Tagen`;
  return fmtDate(ts, { day: 'numeric', month: 'long' });
}
export function uid() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); }
export function initials(name = '') {
  const p = name.trim().split(/\s+/).filter(Boolean);
  if (!p.length) return '?';
  return (p.length === 1 ? p[0][0] : p[0][0] + p[p.length - 1][0]).toUpperCase();
}
export function firstName(name = '') { return name.trim().split(/\s+/)[0] || name; }

// ---------- Sätze & Bestwerte ----------
export function e1rm(w, r) {
  if (!w || !r) return 0;
  return w * (1 + Math.min(r, 12) / 30);
}
function bwScore(s) { return s.w ? s.r * (1 + s.w / 40) : s.r; }

export function bestOfSets(ex, sets) {
  const t = exType(ex);
  let best = null;
  for (const s of sets || []) {
    if (!s || !(s.r > 0)) continue;
    if (t === 'weight') {
      if (!(s.w > 0)) continue;
      if (!best || s.w > best.w || (s.w === best.w && s.r > best.r)) best = { w: s.w, r: s.r };
    } else if (!best || bwScore(s) > bwScore(best)) best = { w: s.w || 0, r: s.r };
  }
  return best;
}
export function isBetter(ex, a, b) {
  if (!a) return false;
  if (!b) return true;
  if (exType(ex) === 'weight') return a.w > b.w || (a.w === b.w && a.r > b.r);
  return bwScore(a) > bwScore(b);
}
export function fmtBest(ex, b) {
  if (!b) return '–';
  const t = exType(ex);
  if (t === 'weight') return `${fmtNum(b.w)} kg × ${b.r}`;
  if (t === 'time') return `${b.r} s`;
  return b.w ? `+${fmtNum(b.w)} kg × ${b.r}` : `${b.r} Wdh.`;
}
export function fmtSetShort(ex, s) {
  if (!s) return '–';
  const t = exType(ex);
  if (t === 'weight') return `${fmtNum(s.w)} × ${s.r}`;
  if (t === 'time') return `${s.r} s`;
  return s.w ? `+${fmtNum(s.w)} × ${s.r}` : `${s.r} Wdh.`;
}
export const workOf = (entry) => (entry?.sets || []).filter((s) => !s.warmup);

export function computeBests(sessions) {
  const bests = {};
  for (const s of sessions) {
    for (const e of s.exercises || []) {
      const ex = exById(e.ex);
      const b = bestOfSets(ex, workOf(e));
      if (b && isBetter(ex, b, bests[e.ex])) bests[e.ex] = { ...b, at: s.startedAt };
    }
  }
  return bests;
}

// Neue Rekorde einer Einheit gegenüber den bisherigen Bestwerten (die erste Einheit einer Übung zählt nicht als Rekord)
export function findRecords(exercises, prevBests) {
  const out = [];
  for (const e of exercises) {
    const ex = exById(e.ex);
    const b = bestOfSets(ex, workOf(e));
    const p = prevBests[e.ex];
    if (b && p && isBetter(ex, b, p)) out.push({ ex: e.ex, w: b.w, r: b.r, prevW: p.w, prevR: p.r });
  }
  return out;
}

export function mergeBests(bests, exercises, at) {
  const next = { ...bests };
  for (const e of exercises) {
    const ex = exById(e.ex);
    const b = bestOfSets(ex, workOf(e));
    if (b && isBetter(ex, b, next[e.ex])) next[e.ex] = { w: b.w, r: b.r, at };
  }
  return next;
}

// Letzte Leistung in einer Übung (Einheiten absteigend sortiert)
export function lastPerformance(exId, sessions, beforeTs = Infinity) {
  for (const s of sessions) {
    if (s.startedAt >= beforeTs) continue;
    const e = (s.exercises || []).find((x) => x.ex === exId);
    if (e) {
      const sets = workOf(e);
      if (sets.length) return { at: s.startedAt, sets, assist: e.assist || '', note: e.note || '' };
    }
  }
  return null;
}

// Doppelte Progression: Erst die Wiederholungen bis zum oberen Ende steigern, dann das Gewicht.
export function progression(ex, item, last, inc) {
  const t = exType(ex);
  if (!last) return { weight: null, increase: false, top: null };
  const work = last.sets;
  if (t !== 'weight' || !inc) {
    const allMax = !!item && work.length >= item.sets && work.slice(0, item.sets).every((s) => s.r >= item.max);
    return { weight: work[0]?.w || null, increase: false, repsUp: allMax, top: work[0]?.w || null };
  }
  const top = Math.max(...work.map((s) => s.w || 0));
  const atTop = work.filter((s) => s.w === top);
  const allMax = !!item && atTop.length >= item.sets && atTop.slice(0, item.sets).every((s) => s.r >= item.max);
  if (allMax) return { weight: +(top + inc).toFixed(2), increase: true, top };
  return { weight: top, increase: false, top };
}

export function roundTo(w, inc) {
  if (!inc) return w;
  return +(Math.round(w / inc) * inc).toFixed(2);
}

export function warmupSets(ex, workWeight, inc) {
  if (exType(ex) !== 'weight' || !workWeight) return [];
  const step = inc || 2.5;
  const floor = ex.equipment === 'langhantel' ? 20 : step;
  const at = (p) => Math.max(floor, roundTo(workWeight * p, step));
  const a = at(0.5); const b = at(0.75);
  const out = [];
  if (a < workWeight) out.push({ w: a, r: 10, pct: 50 });
  if (b < workWeight && b > a) out.push({ w: b, r: 5, pct: 75 });
  return out;
}

export function entryVolume(e) {
  const ex = exById(e.ex);
  if (exType(ex) !== 'weight') return 0;
  const f = (ex.pair ? 2 : 1) * (ex.perSide ? 2 : 1);
  return workOf(e).reduce((v, s) => v + (s.w || 0) * (s.r || 0) * f, 0);
}
export function sessionVolume(exercises) { return Math.round(exercises.reduce((v, e) => v + entryVolume(e), 0)); }
export function sessionSetCount(exercises) { return exercises.reduce((n, e) => n + workOf(e).length, 0); }

// ---------- Pläne ----------
export function planWeek(startedAt, now = Date.now()) { return Math.floor((now - startedAt) / WEEK) + 1; }
export function nextDayIndex(plan, sessions, since) {
  const s = sessions.find((x) => x.planId === plan.id && x.startedAt >= since);
  if (!s) return 0;
  const i = plan.days.findIndex((d) => d.id === s.dayId);
  return i < 0 ? 0 : (i + 1) % plan.days.length;
}

// ---------- Fortschritt ----------
export function weekStart(ts) {
  const d = new Date(ts); const day = (d.getDay() + 6) % 7;
  d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - day);
  return d.getTime();
}
export function weeklySeries(exId, sessions, metric, sinceTs) {
  const ex = exById(exId);
  const byWeek = new Map();
  for (const s of sessions) {
    if (s.startedAt < sinceTs) continue;
    const e = (s.exercises || []).find((x) => x.ex === exId);
    if (!e) continue;
    let y;
    if (metric === 'volume') y = exType(ex) === 'weight' ? entryVolume(e) : workOf(e).reduce((n, x) => n + (x.r || 0), 0);
    else {
      const b = bestOfSets(ex, workOf(e));
      y = b ? (exType(ex) === 'weight' ? b.w : b.r) : null;
    }
    if (!y) continue;
    const k = weekStart(s.startedAt);
    byWeek.set(k, Math.max(byWeek.get(k) || 0, y));
  }
  return [...byWeek.entries()].sort((a, b) => a[0] - b[0]).map(([t, y]) => ({ t, y }));
}

// ---------- Bestenliste ----------
function progressScore(ex, s) {
  const t = exType(ex);
  if (t === 'weight') return e1rm(s.w, s.r);
  if (t === 'time') return s.r || 0;
  return bwScore(s);
}
function bestScores(sessions) {
  const m = {};
  for (const s of sessions) {
    for (const e of s.exercises || []) {
      const ex = exById(e.ex);
      for (const st of workOf(e)) {
        const sc = progressScore(ex, st);
        if (sc > (m[e.ex] || 0)) m[e.ex] = sc;
      }
    }
  }
  return m;
}
// Steigerung in Prozent: Bestwerte der letzten 2 Wochen gegenüber den Wochen 5 und 6 davor, im Schnitt über alle Übungen
export function progressPercent(sessions, now = Date.now()) {
  const early = sessions.filter((s) => s.startedAt >= now - 42 * DAY && s.startedAt < now - 28 * DAY);
  const late = sessions.filter((s) => s.startedAt >= now - 14 * DAY);
  const a = bestScores(early); const b = bestScores(late);
  const changes = Object.keys(a).filter((k) => b[k] && a[k]).map((k) => (b[k] - a[k]) / a[k]);
  if (!changes.length) return null;
  return (changes.reduce((x, y) => x + y, 0) / changes.length) * 100;
}
export function countThisMonth(sessions, now = Date.now()) {
  const d = new Date(now);
  const start = new Date(d.getFullYear(), d.getMonth(), 1).getTime();
  return sessions.filter((s) => s.startedAt >= start).length;
}

// ---------- Anderer Sport & aktive Zeit ----------
// Anderer Sport liegt bei den Trainings, ist aber mit kind: 'sport' markiert und zählt nur in die aktive Zeit
export const isSport = (s) => !!s && s.kind === 'sport';
// Partner-Modus: Training, das jemand für seinen Partner mit erfasst hat; zählt nicht für den, der es erfasst hat
export const isHandover = (s) => !!s && s.kind === 'partner';
export function splitSessions(list = []) {
  const sessions = []; const sports = []; const handovers = [];
  for (const s of list) (isSport(s) ? sports : isHandover(s) ? handovers : sessions).push(s);
  return { sessions, sports, handovers };
}
export const MAX_WORKOUT_SEC = 2 * 3600; // ein Training zählt höchstens 2 Stunden, auch wenn es nicht beendet wurde
export function activeSec(sessions = [], sports = [], from = 0, to = Infinity) {
  let sum = 0;
  for (const s of sessions) if (s.startedAt >= from && s.startedAt < to) sum += Math.min(s.durationSec || 0, MAX_WORKOUT_SEC);
  for (const s of sports) if (s.startedAt >= from && s.startedAt < to) sum += s.durationSec || 0;
  return sum;
}
export function fmtDuration(sec) {
  const m = Math.round((sec || 0) / 60);
  const h = Math.floor(m / 60); const r = m % 60;
  if (!h) return `${r} Min.`;
  return r ? `${h} Std. ${r} Min.` : `${h} Std.`;
}
export function monthStart(ts = Date.now(), offset = 0) {
  const d = new Date(ts);
  return new Date(d.getFullYear(), d.getMonth() + offset, 1).getTime();
}
export const monthName = (ts) => new Date(ts).toLocaleDateString('de-DE', { month: 'long' });

// ---------- Zirkel ----------
// Gewicht einer Station vom letzten Zirkel, in dem sie vorkam
export function lastStationWeight(exId, sessions = []) {
  for (const s of sessions) {
    if (s.mode !== 'zirkel') continue;
    const st = (s.stations || []).find((x) => x.ex === exId && Number(x.w) > 0);
    if (st) return Number(st.w);
  }
  return null;
}
