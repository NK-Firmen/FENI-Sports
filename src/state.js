// Zentraler Zustand der App und alle Aktionen (Anmeldung, Navigation, Training, Pläne)
import { useLayoutEffect, useState } from 'preact/hooks';
import { BUILTIN_PLANS } from './data/plans.js';
import { exById, exType, exInc, isExercise } from './data/exercises.js';
import { guessFocus, ROUTINE_CATALOG, defaultIds, baseValue } from './data/routines.js';
import { SPORTS } from './data/sports.js';
import {
  DAY, uid, lastPerformance, progression, warmupSets, sessionVolume, sessionSetCount, findRecords,
  mergeBests, computeBests, workOf, nextDayIndex, planWeek, splitSessions, weekStart, lastStationWeight
} from './lib/calc.js';

const TABS = ['home', 'plans', 'progress', 'leaderboard'];

let state = {
  boot: 'loading', authView: 'login', store: null, mode: null,
  user: null, access: null, profile: null, members: [], sessions: [], sports: [], plans: [],
  nav: [{ name: 'home', params: {} }], workout: null, toast: null, updateReady: false,
  board: null, lastSummary: null, error: null
};
const listeners = new Set();
let version = 0;
export const getState = () => state;
export function setState(patch) {
  const next = typeof patch === 'function' ? patch(state) : patch;
  state = { ...state, ...next };
  version += 1;
  listeners.forEach((l) => l());
  if (next && SNAP_KEYS.some((k) => k in next)) scheduleSnapshot();
}
export function useAppState() {
  const [, force] = useState(0);
  const seen = version;
  useLayoutEffect(() => {
    const l = () => force((x) => x + 1);
    listeners.add(l);
    if (version !== seen) l(); // Änderungen zwischen Rendern und Anmelden nicht verpassen
    return () => listeners.delete(l);
  }, []);
  return state;
}

// ---------- Hinweise ----------
let toastTimer = null;
export function toast(msg) {
  clearTimeout(toastTimer);
  setState({ toast: msg });
  toastTimer = setTimeout(() => setState({ toast: null }), 3200);
}

// ---------- Speicher für das laufende Training (überlebt Neuladen und Schließen) ----------
const wKey = () => `feni.workout.${state.user?.uid || 'x'}`;
function persistWorkout(w) {
  try { if (w) localStorage.setItem(wKey(), JSON.stringify(w)); else localStorage.removeItem(wKey()); } catch { /* egal */ }
}
function loadWorkout() { try { const raw = localStorage.getItem(wKey()); return raw ? JSON.parse(raw) : null; } catch { return null; } }
function setWorkout(w) { persistWorkout(w); setState({ workout: w }); }

// ---------- Letzter Stand auf dem Handy, damit die App sofort startet ----------
const SNAP_KEY = 'feni.snapshot';
const SNAP_KEYS = ['access', 'profile', 'sessions', 'sports', 'plans', 'members'];
function readSnapshot() {
  try {
    const s = JSON.parse(localStorage.getItem(SNAP_KEY) || 'null');
    return s && s.v === 1 && s.user && s.user.uid && s.profile ? s : null;
  } catch { return null; }
}
function clearSnapshot() { try { localStorage.removeItem(SNAP_KEY); } catch { /* egal */ } }
function writeSnapshot() {
  if (state.mode !== 'firebase' || state.boot !== 'app' || !state.user || !state.profile) return;
  const { user, access, profile, sessions, sports, plans, members } = state;
  const snap = { v: 1, user, access, profile, sessions, sports, plans, members, savedAt: Date.now() };
  try { localStorage.setItem(SNAP_KEY, JSON.stringify(snap)); } catch {
    // Speicher voll: dann nur die letzten Monate merken
    const recent = (list) => list.filter((s) => s.startedAt >= Date.now() - 120 * DAY);
    try { localStorage.setItem(SNAP_KEY, JSON.stringify({ ...snap, sessions: recent(sessions), sports: recent(sports) })); } catch { clearSnapshot(); }
  }
}
let snapTimer = null;
function scheduleSnapshot() { clearTimeout(snapTimer); snapTimer = setTimeout(writeSnapshot, 400); }

// ---------- Start & Anmeldung ----------
export function boot(store) {
  setState({ store, mode: store.mode });
  const snap = store.mode === 'firebase' ? readSnapshot() : null;
  if (snap) {
    // Sofort mit dem zuletzt gespeicherten Stand starten; Anmeldung und Daten werden im Hintergrund aufgefrischt
    store.assumeUser(snap.user.uid);
    setState({ user: snap.user });
    setState({
      access: snap.access, profile: snap.profile, sessions: snap.sessions || [], sports: snap.sports || [], plans: snap.plans || [], members: snap.members || [],
      workout: loadWorkout(), boot: 'app', nav: [{ name: 'home', params: {} }]
    });
  }
  store.onAuth(async (user) => {
    if (!user) { clearSnapshot(); setState({ boot: 'auth', authView: 'login', user: null, profile: null }); return; }
    if (snap && state.boot === 'app' && state.user && state.user.uid === user.uid && user.emailVerified) {
      setState({ user });
      await refreshInBackground();
      return;
    }
    if (snap && state.user && state.user.uid !== user.uid) clearSnapshot();
    setState({ user });
    if (!user.emailVerified) { setState({ boot: 'auth', authView: 'verify' }); return; }
    await enterApp();
  });
}

// Zugang und Daten gleichzeitig laden statt nacheinander
async function loadEverything(store) {
  const data = Promise.all([
    store.loadProfile(),
    store.listMySessions(Date.now() - 400 * DAY),
    store.listPlans().catch(() => []),
    store.listMembers().catch(() => [])
  ]);
  data.catch(() => { /* ohne Freischaltung dürfen die Daten nicht gelesen werden */ });
  const access = await store.getAccess();
  if (access.status !== 'member') return { access };
  const [profile, all, plans, members] = await data;
  const { sessions, sports } = splitSessions(all);
  return { access, profile, sessions, sports, plans, members };
}

export async function enterApp() {
  const { store } = state;
  setState({ boot: 'loading' });
  try {
    const { access, profile, sessions, sports, plans, members } = await loadEverything(store);
    setState({ access });
    if (access.status === 'setup') { setState({ boot: 'auth', authView: 'setup' }); return; }
    if (access.status === 'denied') { setState({ boot: 'auth', authView: 'denied' }); return; }
    setState({ profile, sessions, sports, plans, members, workout: loadWorkout(), boot: 'app', nav: [{ name: 'home', params: {} }] });
  } catch (err) {
    console.error(err);
    setState({ boot: 'auth', authView: 'error', error: store.errorText(err) });
  }
}

async function refreshInBackground() {
  const { store } = state;
  try {
    const { access, profile, sessions, sports, plans, members } = await loadEverything(store);
    if (state.boot !== 'app') return;
    if (access.status !== 'member') {
      clearSnapshot();
      setState({ access, boot: 'auth', authView: access.status === 'setup' ? 'setup' : 'denied' });
      return;
    }
    setState({ access, profile, sessions, sports, plans, members });
  } catch (err) {
    console.error(err); // ohne Netz bleibt der gespeicherte Stand stehen
  }
}

export async function refreshData() {
  const { store } = state;
  try {
    const [all, plans, members] = await Promise.all([
      store.listMySessions(Date.now() - 400 * DAY), store.listPlans().catch(() => state.plans), store.listMembers().catch(() => state.members)
    ]);
    setState({ ...splitSessions(all), plans, members, board: null });
  } catch (err) { console.error(err); }
}

// ---------- Navigation ----------
function pushHistory() { try { history.pushState({ feni: state.nav.length }, ''); } catch { /* Sandbox */ } }
export function navigate(name, params = {}) {
  setState({ nav: [...state.nav, { name, params }] });
  pushHistory();
  window.scrollTo(0, 0);
}
export function replace(name, params = {}) {
  setState({ nav: [...state.nav.slice(0, -1), { name, params }] });
  window.scrollTo(0, 0);
}
export function back() {
  if (state.nav.length > 1) setState({ nav: state.nav.slice(0, -1) });
  window.scrollTo(0, 0);
}
export function goTab(name) {
  setState({ nav: [{ name, params: {} }] });
  window.scrollTo(0, 0);
}
export const isTab = (name) => TABS.includes(name);
if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => { if (state.nav.length > 1) back(); });
}

// ---------- Pläne ----------
export function allPlans() {
  return [...BUILTIN_PLANS, ...state.plans.filter((p) => p.kind !== 'single').map((p) => ({ ...p, builtin: false }))];
}
// Einzeltage: ein einzelner Trainingstag ohne 6-Wochen-Plan, wie eigene Pläne für alle sichtbar
export function singleDays() {
  return state.plans.filter((p) => p.kind === 'single').map((p) => ({ ...p, builtin: false })).sort((a, b) => a.name.localeCompare(b.name, 'de'));
}
export function findPlan(id) { return allPlans().find((p) => p.id === id) || singleDays().find((p) => p.id === id) || null; }
// Freies Training: leer starten und die Übungen im Training hinzufügen
export const FREE_PLAN = { id: 'frei', name: 'Freies Training', days: [{ id: 'frei', name: 'Freies Training', focus: 'ganzkoerper', items: [] }] };
export function currentPlanInfo() {
  const cp = state.profile?.currentPlan;
  if (!cp) return null;
  const plan = findPlan(cp.id);
  if (!plan) return null;
  const week = planWeek(cp.startedAt);
  const nextIdx = nextDayIndex(plan, state.sessions, cp.startedAt);
  const daysLeft = Math.ceil((cp.startedAt + plan.weeks * 7 * DAY - Date.now()) / DAY);
  let changeText = 'Zeit für einen Wechsel';
  if (daysLeft >= 7) { const n = Math.floor(daysLeft / 7); changeText = `Wechsel in ${n} ${n === 1 ? 'Woche' : 'Wochen'}`; }
  else if (daysLeft > 0) changeText = `Wechsel in ${daysLeft} ${daysLeft === 1 ? 'Tag' : 'Tagen'}`;
  return { plan, startedAt: cp.startedAt, week, weeks: plan.weeks, expired: week > plan.weeks, nextIdx, changeText };
}
export async function startPlan(planId) {
  const currentPlan = { id: planId, startedAt: Date.now() };
  setState({ profile: { ...state.profile, currentPlan } });
  await state.store.saveProfile({ currentPlan });
  toast('Plan gestartet. Viel Erfolg!');
}
export async function savePlan(plan) {
  const id = plan.id || uid();
  const single = plan.kind === 'single';
  const clean = {
    id, name: plan.name.trim() || (single ? 'Einzeltag' : 'Eigener Plan'), weeks: single ? 1 : Math.min(6, Math.max(1, Number(plan.weeks) || 6)),
    ...(single ? { kind: 'single' } : {}),
    visibility: plan.visibility === 'private' ? 'private' : 'all', ownerName: state.profile?.name || '',
    days: plan.days.map((d) => ({ ...d, focus: d.focus || guessFocus(d.items, exById) }))
  };
  await state.store.savePlan(clean);
  const others = state.plans.filter((p) => p.id !== id);
  setState({ plans: [...others, { ...clean, ownerUid: state.user.uid }] });
  return id;
}
export async function deletePlan(id) {
  await state.store.deletePlan(id);
  setState({ plans: state.plans.filter((p) => p.id !== id) });
  if (state.profile?.currentPlan?.id === id) {
    setState({ profile: { ...state.profile, currentPlan: null } });
    await state.store.saveProfile({ currentPlan: null });
  }
}

// ---------- Profil & Geräte-Einstellungen ----------
export async function saveProfile(patch) {
  setState({ profile: { ...state.profile, ...patch } });
  await state.store.saveProfile(patch);
}
// Profilbild (kleines JPEG als Daten-URL) speichern oder mit null entfernen; alle in der Gruppe sehen es
export async function savePhoto(photo) {
  const uid = state.user?.uid;
  const patchMe = (list) => (list || []).map((m) => (m.uid === uid ? { ...m, photo } : m));
  setState({ members: patchMe(state.members), board: state.board ? { ...state.board, members: patchMe(state.board.members) } : null });
  await saveProfile({ photo });
}
// Aufwärmen oder Dehnen pro Trainingsart anpassen; entspricht die Liste dem Standard, wird nichts Eigenes gespeichert
export async function saveRoutine(kind, focus, list) {
  const cat = ROUTINE_CATALOG[kind];
  const clean = list.filter((x) => cat[x.id]).map((x) => ({ id: x.id, v: Math.round(Number(x.v)) || baseValue(cat[x.id]) }));
  const def = defaultIds(kind, focus);
  const isDefault = clean.length === def.length && clean.every((x, i) => x.id === def[i] && x.v === baseValue(cat[x.id]));
  const routines = { ...(state.profile?.routines || {}) };
  routines[kind] = { ...(routines[kind] || {}), [focus]: isDefault ? null : clean };
  await saveProfile({ routines });
}
export async function saveGeraet(exId, data) {
  const geraete = { ...(state.profile.geraete || {}), [exId]: { ...(state.profile.geraete?.[exId] || {}), ...data } };
  setState({ profile: { ...state.profile, geraete } });
  await state.store.saveProfile({ geraete: { [exId]: geraete[exId] } });
}

// ---------- Training ----------
export function buildItem(target, sessions = state.sessions) {
  const ex = exById(target.ex);
  const inc = exInc(ex, state.profile?.geraete);
  const last = lastPerformance(target.ex, sessions);
  const prog = progression(ex, target, last, inc);
  const type = exType(ex);
  const sets = [];
  for (let i = 0; i < (target.sets || 3); i++) sets.push({ w: type === 'weight' ? prog.weight : (last?.sets?.[0]?.w || null), r: null, done: false });
  // Frühere Stufen (leicht, mittel, stark) zählen jetzt einfach als „Mit Band“
  return { ex: target.ex, target: { sets: target.sets || 3, min: target.min || 8, max: target.max || 12, rest: target.rest || 90 }, sets, prog, last, assist: last?.assist ? 'band' : '' };
}

export function startWorkout({ plan, dayIndex, partner }) {
  const day = plan.days[dayIndex];
  if (day.circuit) {
    // Zirkel: Stationen auf Zeit; eigene getauschte Stationen der Person; Gewichte vom letzten Zirkel
    const defaults = day.items.map((it) => it.ex);
    const mine = state.profile?.circuits?.[day.id];
    const ids = defaults.map((d, k) => (Array.isArray(mine) && mine.length === defaults.length && isExercise(mine[k]) ? mine[k] : d));
    const w = {
      id: uid(), mode: 'zirkel', planId: plan.id, planName: plan.name, dayId: day.id, dayName: day.name, focus: day.focus || 'ganzkoerper',
      startedAt: Date.now(), partnerUid: partner?.uid || '', partnerName: partner?.name || '', items: [],
      circuit: { ...day.circuit }, start: 0, run: null,
      defaults, stations: ids.map((ex) => ({ ex, w: lastStationWeight(ex, state.sessions) }))
    };
    setWorkout(w);
    return w;
  }
  const items = day.items.map((t) => buildItem(t));
  const first = items.find((it) => exType(exById(it.ex)) === 'weight' && it.sets[0]?.w);
  if (first && first === items[0]) {
    const ex = exById(first.ex);
    const ws = warmupSets(ex, first.sets[0].w, exInc(ex, state.profile?.geraete));
    first.sets = [...ws.map((s) => ({ w: s.w, r: s.r, warmup: true, done: false, pct: s.pct })), ...first.sets];
  }
  const w = {
    id: uid(), planId: plan.id, planName: plan.name, dayId: day.id, dayName: day.name, focus: day.focus || (day.items.length ? guessFocus(day.items, exById) : 'ganzkoerper'),
    startedAt: Date.now(), partnerUid: partner?.uid || '', partnerName: partner?.name || '', idx: 0, items, rest: null
  };
  setWorkout(w);
  return w;
}

function updateWorkout(fn) {
  const w = state.workout ? JSON.parse(JSON.stringify(state.workout)) : null;
  if (!w) return;
  fn(w);
  setWorkout(w);
}
export function setIdx(i) { updateWorkout((w) => { w.idx = Math.max(0, Math.min(w.items.length - 1, i)); }); }

// ---------- Übungen überspringen ----------
// Offen ist eine Übung, die nicht übersprungen ist und noch Sätze ohne Haken hat
export const isOpenItem = (it) => !it.skipped && it.sets.some((s) => !s.done && !s.warmup);
export function nextOpenIndex(w, from) {
  const n = w.items.length;
  for (let k = 1; k < n; k++) { const j = (from + k) % n; if (isOpenItem(w.items[j])) return j; }
  return -1;
}
// Übersprungen ohne einen geschafften Satz: so erscheint sie in der Zusammenfassung
export const skippedItems = (w) => w.items.filter((it) => it.skipped && !it.sets.some((s) => s.done && !s.warmup));
export function skipExercise(i) {
  let target = -1;
  updateWorkout((w) => {
    w.items[i].skipped = true;
    target = nextOpenIndex(w, i);
    if (target >= 0) w.idx = target;
  });
  return target >= 0;
}
export function resumeExercise(i) { updateWorkout((w) => { w.items[i].skipped = false; w.idx = i; }); }
export function updateSet(i, j, patch) { updateWorkout((w) => { Object.assign(w.items[i].sets[j], patch); }); }
export function setAssist(i, value) { updateWorkout((w) => { w.items[i].assist = value; }); }
export function toggleSet(i, j) {
  updateWorkout((w) => {
    const item = w.items[i];
    const s = item.sets[j];
    if (s.done) { s.done = false; return; }
    const ex = exById(item.ex);
    if (!(s.r > 0)) s.r = item.target.max;
    if (exType(ex) === 'weight' && !(s.w > 0)) s.w = item.prog?.weight || item.last?.sets?.[0]?.w || null;
    s.done = true;
    item.skipped = false; // wer einen Satz abhakt, holt die Übung nach
    // Gewicht in die folgenden, noch offenen Sätze übernehmen
    for (let k = j + 1; k < item.sets.length; k++) {
      const n = item.sets[k];
      if (!n.done && !n.warmup && !s.warmup && (n.w === null || n.w === undefined || n.w === '')) n.w = s.w;
    }
    if (!s.warmup) w.rest = { id: Date.now(), endsAt: Date.now() + item.target.rest * 1000, total: item.target.rest, i, j };
  });
}
export function addSet(i) {
  updateWorkout((w) => {
    const sets = w.items[i].sets.filter((s) => !s.warmup);
    const lastSet = sets[sets.length - 1];
    w.items[i].sets.push({ w: lastSet ? lastSet.w : null, r: null, done: false });
  });
}
export function removeSet(i, j) { updateWorkout((w) => { w.items[i].sets.splice(j, 1); }); }
export function addExercise(exId) {
  updateWorkout((w) => {
    w.items.push(buildItem({ ex: exId, sets: 3, min: 8, max: 12, rest: 90 }));
    w.idx = w.items.length - 1;
  });
}
export function removeExercise(i) {
  updateWorkout((w) => {
    w.items.splice(i, 1);
    w.idx = Math.max(0, Math.min(w.idx, w.items.length - 1));
  });
}
export function adjustRest(delta) {
  updateWorkout((w) => { if (w.rest) w.rest.endsAt = Math.max(Date.now(), w.rest.endsAt + delta * 1000); });
}
export function endRest() { updateWorkout((w) => { w.rest = null; }); }
export function hideRest(hidden = true) { updateWorkout((w) => { if (w.rest) w.rest.hidden = hidden; }); }
export function discardWorkout() { setWorkout(null); goTab('home'); }

export async function finishWorkout() {
  const w = state.workout;
  if (!w) return null;
  const endedAt = Date.now();
  const exercises = w.items
    .map((it) => ({ ex: it.ex, assist: it.assist || '', sets: it.sets.filter((s) => s.done && s.r > 0).map((s) => ({ w: Number(s.w) || 0, r: Number(s.r), ...(s.warmup ? { warmup: true } : {}) })) }))
    .filter((e) => e.sets.length);
  const prevBests = { ...computeBests(state.sessions), ...(state.profile?.bests || {}) };
  const prs = findRecords(exercises, prevBests);
  const skipped = skippedItems(w).map((it) => it.ex);
  const session = {
    id: w.id, planId: w.planId, planName: w.planName, dayId: w.dayId, dayName: w.dayName, focus: w.focus,
    startedAt: w.startedAt, endedAt, durationSec: Math.round((endedAt - w.startedAt) / 1000),
    partnerUid: w.partnerUid, partnerName: w.partnerName, exercises,
    volume: sessionVolume(exercises), setCount: sessionSetCount(exercises), prs,
    ...(skipped.length ? { skipped } : {})
  };
  // Hinweise für das nächste Mal
  const next = w.items.map((it) => {
    const ex = exById(it.ex);
    const work = workOf({ sets: it.sets.filter((s) => s.done) });
    if (!work.length) return null;
    const inc = exInc(ex, state.profile?.geraete);
    const p = progression(ex, it.target, { sets: work }, inc);
    if (p.increase) return { ex: it.ex, text: `nächstes Mal ${String(p.weight).replace('.', ',')} kg`, max: it.target.max };
    if (p.repsUp) return { ex: it.ex, text: 'nächstes Mal schwerer oder mehr Wiederholungen', max: it.target.max };
    return null;
  }).filter(Boolean);
  if (exercises.length) {
    await state.store.saveSession(session);
    const bests = mergeBests(state.profile?.bests || {}, exercises, w.startedAt);
    const sessions = [session, ...state.sessions.filter((s) => s.id !== session.id)].sort((a, b) => b.startedAt - a.startedAt);
    setState({ sessions, profile: { ...state.profile, bests, lastSessionAt: w.startedAt }, board: null });
    state.store.saveProfile({ bests, lastSessionAt: w.startedAt });
  }
  // Für „Als Einzeltag speichern“ nach einem freien Training
  const dayItems = w.items.map((it) => ({ ex: it.ex, sets: Math.max(1, it.sets.filter((s) => !s.warmup).length), min: it.target.min, max: it.target.max, rest: it.target.rest }));
  setWorkout(null);
  setState({ lastSummary: { session, next, free: w.planId === FREE_PLAN.id, dayItems } });
  return session;
}

export async function saveSingleDay(name, items) {
  const n = name.trim();
  return savePlan({ kind: 'single', name: n, weeks: 1, visibility: 'all', days: [{ id: uid(), name: n, items }] });
}

// ---------- Zirkel im Training ----------
export function setCircuit(patch) {
  updateWorkout((w) => {
    if (w.run) return;
    const { start, ...c } = patch;
    if (start !== undefined) w.start = start;
    Object.assign(w.circuit, c);
  });
}
export function setStationWeight(i, value) { updateWorkout((w) => { w.stations[i].w = value; }); }
// Station tauschen: gilt für diesen Zirkel und wird für die Person gemerkt (für alle Programme mit diesem Zirkeltag)
async function saveCircuitChoice() {
  const w = state.workout;
  const defaults = w.defaults || w.stations.map((s) => s.ex);
  const ids = w.stations.map((s) => s.ex);
  const isDefault = ids.every((id, k) => id === defaults[k]);
  await saveProfile({ circuits: { ...(state.profile?.circuits || {}), [w.dayId]: isDefault ? null : ids } });
}
export async function swapStation(i, exId) {
  const w = state.workout;
  if (!w || w.mode !== 'zirkel' || w.run) return;
  updateWorkout((x) => { x.stations[i] = { ex: exId, w: lastStationWeight(exId, state.sessions) }; });
  await saveCircuitChoice();
}
export async function resetStations() {
  const w = state.workout;
  if (!w || w.mode !== 'zirkel' || w.run) return;
  updateWorkout((x) => { const d = x.defaults || x.stations.map((s) => s.ex); x.stations = d.map((ex) => ({ ex, w: lastStationWeight(ex, state.sessions) })); });
  await saveCircuitChoice();
}
function nextPhase(w, run) {
  const n = w.stations.length; const c = w.circuit;
  if (run.phase === 'work') {
    if (run.k < n - 1) return { ...run, phase: 'switch', dur: c.switch };
    if (run.round < c.rounds) return { ...run, phase: 'pause', dur: c.pause };
    return { ...run, phase: 'done', dur: 0 };
  }
  if (run.phase === 'switch') return { ...run, phase: 'work', k: run.k + 1, dur: c.work };
  if (run.phase === 'pause') return { ...run, phase: 'work', k: 0, round: run.round + 1, dur: c.work };
  return run;
}
export function circuitStart() {
  updateWorkout((w) => { w.run = { phase: 'work', round: 1, k: 0, endsAt: Date.now() + w.circuit.work * 1000 }; });
}
// Schaltet weiter, wenn die Zeit abgelaufen ist (auch mehrere Abschnitte, wenn die App im Hintergrund war).
// Gibt den neuen Abschnitt zurück (für die Töne) oder null.
export function circuitTick(now = Date.now()) {
  const w = state.workout;
  if (!w || w.mode !== 'zirkel' || !w.run || w.run.paused || w.run.phase === 'done' || now < w.run.endsAt) return null;
  let run = { ...w.run };
  let last = null;
  while (run.phase !== 'done' && now >= run.endsAt) {
    const nx = nextPhase(w, run);
    run = { ...nx, endsAt: run.endsAt + nx.dur * 1000 };
    delete run.dur;
    last = run.phase;
  }
  updateWorkout((x) => { x.run = run; });
  return last;
}
export function circuitPause() {
  updateWorkout((w) => { if (w.run && !w.run.paused) { w.run.paused = true; w.run.left = Math.max(0, w.run.endsAt - Date.now()); } });
}
export function circuitResume() {
  updateWorkout((w) => { if (w.run?.paused) { w.run.paused = false; w.run.endsAt = Date.now() + (w.run.left || 0); delete w.run.left; } });
}
export function circuitSkip() {
  updateWorkout((w) => { if (w.run && w.run.phase !== 'done') { w.run.paused = false; delete w.run.left; w.run.endsAt = Date.now(); } });
  return circuitTick();
}
export function circuitStationsDone(w) {
  const r = w.run; const n = w.stations.length;
  if (!r) return 0;
  if (r.phase === 'done') return w.circuit.rounds * n;
  return (r.round - 1) * n + r.k + (r.phase === 'work' ? 0 : 1);
}
export async function finishCircuit() {
  const w = state.workout;
  if (!w || w.mode !== 'zirkel') return null;
  const endedAt = Date.now();
  const n = w.stations.length;
  const stationsDone = circuitStationsDone(w);
  const session = {
    id: w.id, mode: 'zirkel', planId: w.planId, planName: w.planName, dayId: w.dayId, dayName: w.dayName, focus: w.focus,
    startedAt: w.startedAt, endedAt, durationSec: Math.round((endedAt - w.startedAt) / 1000),
    partnerUid: w.partnerUid, partnerName: w.partnerName,
    circuit: w.circuit, start: w.start, stations: w.stations.map((s) => ({ ex: s.ex, w: Number(s.w) || 0 })),
    stationsDone, roundsDone: Math.floor(stationsDone / n), exercises: [], volume: 0, setCount: 0, prs: []
  };
  if (stationsDone > 0) {
    await state.store.saveSession(session);
    const sessions = [session, ...state.sessions.filter((s) => s.id !== session.id)].sort((a, b) => b.startedAt - a.startedAt);
    setState({ sessions, profile: { ...state.profile, lastSessionAt: w.startedAt }, board: null });
    state.store.saveProfile({ lastSessionAt: w.startedAt });
  }
  setWorkout(null);
  setState({ lastSummary: { session, next: [] } });
  return session;
}

// ---------- Anderer Sport ----------
// day im Format JJJJ-MM-TT; heute zählt mit der aktuellen Uhrzeit, frühere Tage mit 12 Uhr
export async function saveSport({ sport, name, day, minutes }) {
  const [y, m, d] = day.split('-').map(Number);
  const now = new Date();
  const isToday = y === now.getFullYear() && m === now.getMonth() + 1 && d === now.getDate();
  const startedAt = isToday ? now.getTime() : new Date(y, m - 1, d, 12, 0, 0).getTime();
  const label = sport === 'sonstiges' ? (name || '').trim() : SPORTS.find((s) => s.id === sport)?.name || 'Sport';
  const entry = { id: uid(), kind: 'sport', sport, name: label, startedAt, durationSec: Math.round(minutes * 60), createdAt: Date.now() };
  await state.store.saveSession(entry);
  setState({ sports: [entry, ...state.sports].sort((a, b) => b.startedAt - a.startedAt), board: null });
  return entry;
}
export async function deleteSport(id) {
  await state.store.deleteSession(id);
  setState({ sports: state.sports.filter((s) => s.id !== id), board: null });
}

// ---------- Wochen-Zwischenstand ----------
// Gemerkt wird der Montag der Woche, in der er zuletzt gezeigt wurde
const weeklyKey = () => `feni.weekly.${state.user?.uid || 'x'}`;
export function weeklyRecapDue(now = Date.now()) {
  const wk = weekStart(now);
  let seen;
  try { seen = Number(localStorage.getItem(weeklyKey())) || 0; } catch { return false; }
  if (!seen) {
    // Beim allerersten Mal nur merken: der erste Zwischenstand kommt in der nächsten Woche
    try { localStorage.setItem(weeklyKey(), String(wk)); } catch { /* egal */ }
    return false;
  }
  return seen < wk;
}
export function markWeeklySeen(now = Date.now()) {
  try { localStorage.setItem(weeklyKey(), String(weekStart(now))); } catch { /* egal */ }
}

// ---------- Bestenliste ----------
export async function loadBoard() {
  const since = Date.now() - 42 * DAY;
  const members = await state.store.listMembers().catch(() => state.members);
  const lists = await Promise.all(members.map((m) => state.store.listSessionsOf(m.uid, since).catch(() => [])));
  const board = { at: Date.now(), members: members.map((m, i) => ({ ...m, ...splitSessions(lists[i]) })) };
  setState({ board, members });
  return board;
}
