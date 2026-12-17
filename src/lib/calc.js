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
  // Einseitig mit beiden Seiten: links/rechts
  const r = s.rL > 0 && s.rR > 0 ? `${s.rL}/${s.rR}` : s.r;
  if (t === 'weight') return `${fmtNum(s.w)} × ${r}`;
  if (t === 'time') return `${r} s`;
  return s.w ? `+${fmtNum(s.w)} × ${r}` : `${r} Wdh.`;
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

// Vorbelegung der Wiederholungen (bei Halteübungen Sekunden): wie im letzten Training, Satz für Satz.
// Ohne letztes Training oder nach einer Gewichtssteigerung 8 Wiederholungen, aber nie mehr als das obere Ziel
// (Kraftplan mit 5–6 Wdh.: 6); Halteübungen dann die untere Zielzeit.
export const DEFAULT_REPS = 8;
export const startReps = (target) => Math.min(DEFAULT_REPS, target?.max > 0 ? target.max : DEFAULT_REPS);
export function presetReps(type, target, last, { increase = false, perSide = false } = {}, k = 0) {
  const prev = last?.sets?.length ? last.sets[Math.min(k, last.sets.length - 1)] : null;
  const use = !increase && !!prev && prev.r > 0;
  const r = use ? Number(prev.r) : type === 'time' ? (target?.min || 30) : startReps(target);
  if (!perSide) return { r };
  const rL = use && prev.rL > 0 ? Number(prev.rL) : r;
  const rR = use && prev.rR > 0 ? Number(prev.rR) : r;
  return { r: Math.min(rL, rR), rL, rR };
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
    else if (metric === 'max') y = Math.round(Math.max(0, ...workOf(e).map((x) => e1rm(x.w, x.r))) * 2) / 2 || null;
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
// ---------- Partner-Übergaben ----------
// Ein gemeinsames Training zählt sofort auch beim Partner, schon bevor er die App öffnet, aber nie doppelt.
const endOf = (s) => s.endedAt || s.startedAt + (s.durationSec || 0) * 1000;
export const handoverHasContent = (h) => (h.exercises || []).some((e) => e.sets?.length) || (h.mode === 'zirkel' && h.stationsDone > 0);
// Schon übernommen, oder hat der Partner zur gleichen Zeit selbst ein Training eingetragen? Dann zählt die Übergabe nicht noch einmal.
export function handoverCovered(h, sessions = []) {
  const id = `in-${h.id}`;
  const hEnd = endOf(h);
  return sessions.some((s) => s.id === id || (s.startedAt < hEnd && h.startedAt < endOf(s)));
}
// Die Übergabe als Training des Partners, so wie es beim Übernehmen gespeichert wird (fromUid = wer sie geschrieben hat)
export function handoverAsSession(h, fromUid = h.fromUid) {
  const { kind, forUid, forName, fromUid: _from, fromName, updatedAt, ...rest } = h;
  const exercises = (h.exercises || []).filter((e) => e.sets?.length);
  return { ...rest, id: `in-${h.id}`, partnerUid: fromUid, partnerName: fromName || '', importedFrom: fromUid, exercises };
}
// lists: { uid: { sessions, sports, handovers } } → je Person die Übergaben der anderen, die bei ihr noch fehlen
export function pendingHandovers(lists) {
  const out = {};
  for (const [from, l] of Object.entries(lists)) {
    for (const h of l.handovers || []) {
      const to = lists[h.forUid];
      if (!to || h.forUid === from || !handoverHasContent(h)) continue;
      const have = out[h.forUid] || [];
      if (handoverCovered(h, to.sessions) || handoverCovered(h, have)) continue;
      out[h.forUid] = [...have, handoverAsSession(h, from)];
    }
  }
  return out;
}
// Trainings je Person inklusive der noch nicht angekommenen Übergaben (added = die dazugezählten)
export function withHandovers(lists) {
  const extra = pendingHandovers(lists);
  const out = {};
  for (const [uid, l] of Object.entries(lists)) {
    const added = extra[uid] || [];
    out[uid] = { sessions: added.length ? [...l.sessions, ...added].sort((a, b) => b.startedAt - a.startedAt) : l.sessions, sports: l.sports || [], added };
  }
  return out;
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

// ---------- Wiederholungsrekorde: die meisten Wiederholungen je Gewicht, schwerstes Gewicht zuerst ----------
export function repRecords(exId, sessions) {
  const best = new Map();
  for (const s of sessions) {
    const e = (s.exercises || []).find((x) => x.ex === exId);
    if (!e) continue;
    for (const x of workOf(e)) {
      if (!(x.w > 0) || !(x.r > 0)) continue;
      const cur = best.get(x.w);
      if (!cur || x.r > cur.r || (x.r === cur.r && s.startedAt < cur.at)) best.set(x.w, { w: x.w, r: x.r, at: s.startedAt });
    }
  }
  return [...best.values()].sort((a, b) => b.w - a.w);
}

// ---------- Muskelkarte ----------
export const REGIONS = [
  { id: 'brust', name: 'Brust' }, { id: 'schultern', name: 'Schultern' }, { id: 'bizeps', name: 'Bizeps' }, { id: 'trizeps', name: 'Trizeps' },
  { id: 'unterarme', name: 'Unterarme' }, { id: 'bauch', name: 'Bauch & Rumpf' }, { id: 'ruecken', name: 'Oberer Rücken & Latissimus' },
  { id: 'unterer_ruecken', name: 'Unterer Rücken' }, { id: 'gesaess', name: 'Gesäß' }, { id: 'beine_vorne', name: 'Oberschenkel vorne' },
  { id: 'beine_hinten', name: 'Beinbeuger' }, { id: 'waden', name: 'Waden' }
];
const MUSCLE_REGION = {
  Brust: 'brust', 'Obere Brust': 'brust', 'Vordere Schulter': 'schultern', 'Seitliche Schulter': 'schultern', 'Hintere Schulter': 'schultern', Schultern: 'schultern',
  Bizeps: 'bizeps', Trizeps: 'trizeps', Unterarme: 'unterarme', Rumpf: 'bauch', Bauch: 'bauch', 'Gerader Bauch': 'bauch', 'Seitliche Bauchmuskeln': 'bauch',
  'Seitlicher Bauch': 'bauch', 'Hüftbeuger': 'bauch', Latissimus: 'ruecken', 'Oberer Rücken': 'ruecken', 'Rücken': 'ruecken', 'Unterer Rücken': 'unterer_ruecken',
  'Gesäß': 'gesaess', 'Oberschenkel vorne': 'beine_vorne', Oberschenkel: 'beine_vorne', 'Oberschenkel innen': 'beine_vorne', Beine: 'beine_vorne',
  Beinbeuger: 'beine_hinten', Waden: 'waden'
};
// Pro Muskelgruppe: wann zuletzt trainiert und wie viele Sätze in den letzten 7 Tagen (Hauptmuskel zählt voll, die anderen halb)
export function muscleStatus(sessions, now = Date.now()) {
  const st = Object.fromEntries(REGIONS.map((r) => [r.id, { last: 0, sets: 0 }]));
  for (const s of sessions) {
    const exs = s.mode === 'zirkel' ? (s.stations || []).map((x) => ({ ex: x.ex, sets: [{}] })) : (s.exercises || []);
    for (const e of exs) {
      const ex = exById(e.ex);
      if (!ex) continue;
      const n = s.mode === 'zirkel' ? 1 : workOf(e).length;
      if (!n) continue;
      const seen = new Set();
      (ex.muscles || []).forEach((m, k) => {
        const r = MUSCLE_REGION[m];
        if (!r || seen.has(r)) return;
        seen.add(r);
        if (s.startedAt > st[r].last) st[r].last = s.startedAt;
        if (now - s.startedAt <= 7 * DAY) st[r].sets += k === 0 ? n : n / 2;
      });
    }
  }
  for (const r of Object.keys(st)) {
    const h = st[r].last ? (now - st[r].last) / 3600000 : Infinity;
    st[r].level = h < 48 ? 'frisch' : h < 72 ? 'fast' : 'erholt';
    st[r].sets = Math.round(st[r].sets);
  }
  return st;
}

// ---------- Planbilanz: Trainings eines Plans im Zeitraum, je Übung erster und letzter Bestwert ----------
export function planReview(planId, sessions, from, to = Infinity) {
  const list = sessions.filter((s) => s.planId === planId && s.startedAt >= from && s.startedAt < to && s.mode !== 'zirkel').sort((a, b) => a.startedAt - b.startedAt);
  const per = new Map();
  for (const s of list) {
    for (const e of s.exercises || []) {
      const ex = exById(e.ex);
      if (!ex) continue;
      const b = bestOfSets(ex, workOf(e));
      if (!b) continue;
      const score = exType(ex) === 'weight' ? e1rm(b.w, b.r) : (b.r || 0) + (b.w || 0);
      const cur = per.get(e.ex);
      if (!cur) per.set(e.ex, { ex: e.ex, first: { ...b, at: s.startedAt, score }, last: { ...b, at: s.startedAt, score }, count: 1 });
      else { cur.last = { ...b, at: s.startedAt, score }; cur.count += 1; }
    }
  }
  const items = [...per.values()].filter((x) => x.count > 1).map((x) => ({ ...x, pct: x.first.score ? Math.round(((x.last.score - x.first.score) / x.first.score) * 100) : 0 }))
    .sort((a, b) => b.pct - a.pct);
  return {
    sessions: list, count: list.length, volume: list.reduce((v, s) => v + (s.volume || 0), 0), sets: list.reduce((v, s) => v + (s.setCount || 0), 0),
    items, avg: items.length ? Math.round(items.reduce((v, x) => v + x.pct, 0) / items.length) : null
  };
}
// Frühere Plan-Durchgänge: zusammenhängende Trainings mit demselben Plan (ohne Einzeltage und freie Trainings).
// cuts: Zeitpunkte, an denen ein Plan neu gestartet wurde – dort beginnt ein neuer Durchgang.
export function planRuns(sessions, isPlanId, cuts = []) {
  const list = sessions.filter((s) => s.planId && isPlanId(s.planId) && s.mode !== 'zirkel').sort((a, b) => a.startedAt - b.startedAt);
  const runs = [];
  for (const s of list) {
    const last = runs[runs.length - 1];
    const restarted = last && cuts.some((c) => c > last.to && c <= s.startedAt);
    if (last && !restarted && last.planId === s.planId && s.startedAt - last.to < 21 * DAY) { last.to = s.startedAt; last.n += 1; }
    else runs.push({ planId: s.planId, planName: s.planName, from: s.startedAt, to: s.startedAt, n: 1 });
  }
  return runs.filter((r) => r.n >= 3).reverse();
}
