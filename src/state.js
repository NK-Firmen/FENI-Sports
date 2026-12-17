// Zentraler Zustand der App und alle Aktionen (Anmeldung, Navigation, Training, Pläne)
import { useLayoutEffect, useState } from 'preact/hooks';
import { BUILTIN_SINGLES, BUILTIN_PLANS } from './data/plans.js';
import { exById, exType, exInc, isExercise } from './data/exercises.js';
import { guessFocus, ROUTINE_CATALOG, defaultIds, baseValue } from './data/routines.js';
import { SPORTS } from './data/sports.js';
import { computeErfolge, mergeErfolge, sameErfolge, nextArchiv, erfolgById } from './lib/erfolge.js';
import { activePains, avoidAreas } from './lib/pain.js';
import { balanceReport, ausgleichPicks, ausgleichTarget } from './lib/balance.js';
import { strengthReport } from './lib/kraft.js';
import {
  DAY, uid, lastPerformance, progression, warmupSets, sessionVolume, sessionSetCount, findRecords,
  mergeBests, computeBests, workOf, nextDayIndex, planWeek, splitSessions, weekStart, lastStationWeight,
  withHandovers, handoverAsSession, handoverCovered, handoverHasContent, MAX_WORKOUT_SEC, presetReps
} from './lib/calc.js';

const TABS = ['home', 'plans', 'progress', 'leaderboard'];

let state = {
  boot: 'loading', authView: 'login', store: null, mode: null,
  user: null, access: null, profile: null, members: [], sessions: [], sports: [], handovers: [], plans: [],
  nav: [{ name: 'home', params: {} }], workout: null, toast: null, updateReady: false,
  board: null, boardCache: null, sync: null, lastSummary: null, error: null, body: null, pain: null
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
const toastQueue = [];
function showToast(msg) {
  clearTimeout(toastTimer);
  setState({ toast: msg });
  toastTimer = setTimeout(() => { const next = toastQueue.shift(); if (next) showToast(next); else setState({ toast: null }); }, 3200);
}
// queue: wartet, bis der gerade sichtbare Hinweis durch ist (z. B. neue Erfolge nach „Training eingetragen“)
export function toast(msg, { queue = false } = {}) {
  if (queue && state.toast) { toastQueue.push(msg); return; }
  showToast(msg);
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
const SNAP_KEYS = ['access', 'profile', 'sessions', 'sports', 'handovers', 'plans', 'members', 'sync'];
const BOARD_KEY = 'feni.boardcache';
function readSnapshot() {
  try {
    const s = JSON.parse(localStorage.getItem(SNAP_KEY) || 'null');
    return s && s.v === 1 && s.user && s.user.uid && s.profile ? s : null;
  } catch { return null; }
}
function clearSnapshot() {
  try { localStorage.removeItem(SNAP_KEY); localStorage.removeItem(BOARD_KEY); } catch { /* egal */ }
}
function writeSnapshot() {
  if (state.mode !== 'firebase' || state.boot !== 'app' || !state.user || !state.profile) return;
  const { user, access, profile, sessions, sports, handovers, plans, members, sync } = state;
  const snap = { v: 1, user, access, profile, sessions, sports, handovers, plans, members, sync, savedAt: Date.now() };
  try { localStorage.setItem(SNAP_KEY, JSON.stringify(snap)); } catch {
    // Speicher voll: dann nur die letzten Monate merken und beim nächsten Start wieder alles laden
    const recent = (list) => list.filter((s) => s.startedAt >= Date.now() - 120 * DAY);
    try { localStorage.setItem(SNAP_KEY, JSON.stringify({ ...snap, sessions: recent(sessions), sports: recent(sports), handovers: recent(handovers || []), sync: null })); } catch { clearSnapshot(); }
  }
}
// Bestenliste: Trainings der anderen aus den letzten 6 Wochen, damit nur noch Änderungen geholt werden müssen
function readBoardCache(uid) {
  try {
    const c = JSON.parse(localStorage.getItem(BOARD_KEY) || 'null');
    return c && c.v === 1 && c.uid === uid && c.people ? c : null;
  } catch { return null; }
}
function writeBoardCache(cache) {
  if (state.mode !== 'firebase') return;
  try { localStorage.setItem(BOARD_KEY, JSON.stringify(cache)); } catch { try { localStorage.removeItem(BOARD_KEY); } catch { /* egal */ } }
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
      access: snap.access, profile: snap.profile, sessions: snap.sessions || [], sports: snap.sports || [], handovers: snap.handovers || [], plans: snap.plans || [], members: snap.members || [],
      sync: 'handovers' in snap ? snap.sync || null : null, workout: loadWorkout(), boot: 'app', nav: [{ name: 'home', params: {} }]
    });
    // Letzter Stand der Bestenliste: wird beim Öffnen sofort gezeigt und dabei aufgefrischt
    const cache = readBoardCache(snap.user.uid);
    if (cache) setState({ boardCache: cache });
  }
  store.onAuth(async (user) => {
    if (!user) {
      clearSnapshot(); savedHere.clear();
      setState({ boot: 'auth', authView: 'login', user: null, profile: null, sessions: [], sports: [], handovers: [], sync: null, board: null, boardCache: null, body: null, pain: null });
      return;
    }
    if (snap && state.boot === 'app' && state.user && state.user.uid === user.uid && user.emailVerified) {
      setState({ user });
      await refreshInBackground();
      return;
    }
    if (snap && state.user && state.user.uid !== user.uid) {
      clearSnapshot(); savedHere.clear();
      setState({ sessions: [], sports: [], handovers: [], sync: null, board: null, boardCache: null });
    }
    setState({ user });
    if (!user.emailVerified) { setState({ boot: 'auth', authView: 'verify' }); return; }
    await enterApp();
  });
}

// ---------- Nachladen: nur neue, geänderte oder gelöschte Trainings holen ----------
const FULL_SYNC_EVERY = DAY; // Sicherheitsnetz: einmal am Tag wird trotzdem alles komplett geladen
const MINE_DAYS = 400;
const BOARD_DAYS = 42;
const laterMark = (a, b) => (!a ? b : !b ? a : (b.s > a.s || (b.s === a.s && b.n > a.n)) ? b : a);
// Änderungen einarbeiten: Gelöschtes raus, Neues und Geändertes rein, nur im Zeitraum
function mergeChanges(list, changes, since) {
  const map = new Map(list.map((s) => [s.id, s]));
  for (const c of changes) { if (c.deleted) map.delete(c.id); else map.set(c.id, c); }
  return [...map.values()].filter((s) => s.startedAt >= since).sort((a, b) => b.startedAt - a.startedAt);
}
// Auf diesem Handy gespeichert oder gelöscht, seit die App läuft (geht beim Komplettladen nicht verloren)
const savedHere = new Set();

// Eigene Trainings: mit Stand nur die Änderungen, sonst (neues Handy, einmal am Tag) alles der letzten 400 Tage
let mineSync = null;
function syncMine(store, uid) {
  if (mineSync) return mineSync;
  const since = Date.now() - MINE_DAYS * DAY;
  const meta = state.sync && state.sync.uid === uid ? state.sync : null;
  const full = !meta || !meta.mark || Date.now() - (meta.fullAt || 0) > FULL_SYNC_EVERY;
  mineSync = store.syncSessions(uid, { since, mark: full ? null : meta.mark })
    .then((res) => ({ res, uid, since }))
    .finally(() => { mineSync = null; });
  return mineSync;
}
// Erst beim Übernehmen mit dem aktuellen Stand verbinden, falls inzwischen ein Training dazukam
function applyMine(result) {
  if (!result || !state.user || state.user.uid !== result.uid) return {};
  const { res, uid, since } = result;
  const meta = state.sync && state.sync.uid === uid ? state.sync : null;
  const local = [...state.sessions, ...state.sports, ...(state.handovers || [])];
  if (res.offline) {
    // Ohne Netz bleibt der Stand auf dem Handy; nur wenn noch gar nichts da ist, das Zwischengespeicherte nehmen
    if (!meta && !local.length && res.items) { const { sessions, sports, handovers } = splitSessions(res.items.filter((s) => !s.deleted && s.startedAt >= since)); return { sessions, sports, handovers }; }
    return {};
  }
  let all;
  if (res.full) {
    const ids = new Set(res.items.map((s) => s.id));
    all = [...res.items.filter((s) => !s.deleted), ...local.filter((s) => savedHere.has(s.id) && !ids.has(s.id))]
      .filter((s) => s.startedAt >= since).sort((a, b) => b.startedAt - a.startedAt);
  } else {
    all = mergeChanges(local, res.items, since);
  }
  const sync = { uid, mark: res.full ? res.mark : laterMark(meta && meta.mark, res.mark), fullAt: res.full ? Date.now() : (meta && meta.fullAt) || 0 };
  const { sessions, sports, handovers } = splitSessions(all);
  return { sessions, sports, handovers, sync };
}

// Zugang und Daten gleichzeitig laden statt nacheinander
async function loadEverything(store) {
  const data = Promise.all([
    store.loadProfile(),
    syncMine(store, state.user.uid),
    store.listPlans().catch(() => []),
    store.listMembers().catch(() => [])
  ]);
  data.catch(() => { /* ohne Freischaltung dürfen die Daten nicht gelesen werden */ });
  const access = await store.getAccess();
  if (access.status !== 'member') return { access };
  const [profile, mine, plans, members] = await data;
  return { access, profile, mine, plans, members };
}

export async function enterApp() {
  const { store } = state;
  setState({ boot: 'loading' });
  try {
    const { access, profile, mine, plans, members } = await loadEverything(store);
    setState({ access });
    if (access.status === 'setup') { setState({ boot: 'auth', authView: 'setup' }); return; }
    if (access.status === 'denied') { setState({ boot: 'auth', authView: 'denied' }); return; }
    setState({ profile, ...applyMine(mine), plans, members, workout: loadWorkout(), boot: 'app', nav: [{ name: 'home', params: {} }] });
    afterLoad(mine);
    loadPain();
    // Im Hintergrund: Bestenliste auffrischen, dabei vom Partner erfasste Trainings übernehmen
    loadBoard({ members }).catch(() => {});
  } catch (err) {
    console.error(err);
    setState({ boot: 'auth', authView: 'error', error: store.errorText(err) });
  }
}

async function refreshInBackground() {
  const { store } = state;
  try {
    const { access, profile, mine, plans, members } = await loadEverything(store);
    if (state.boot !== 'app') return;
    if (access.status !== 'member') {
      clearSnapshot();
      setState({ access, boot: 'auth', authView: access.status === 'setup' ? 'setup' : 'denied', sync: null, board: null, boardCache: null });
      return;
    }
    setState({ access, profile, ...applyMine(mine), plans, members });
    afterLoad(mine);
    loadPain();
    loadBoard({ members }).catch(() => {});
  } catch (err) {
    console.error(err); // ohne Netz bleibt der gespeicherte Stand stehen
  }
}

export async function refreshData() {
  const { store } = state;
  try {
    const [mine, plans, members] = await Promise.all([
      syncMine(store, state.user.uid), store.listPlans().catch(() => state.plans), store.listMembers().catch(() => state.members)
    ]);
    setState({ ...applyMine(mine), plans, members, board: null });
    afterLoad(mine);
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
  const own = state.plans.filter((p) => p.kind === 'single').map((p) => ({ ...p, builtin: false })).sort((a, b) => a.name.localeCompare(b.name, 'de'));
  return [...own, ...BUILTIN_SINGLES];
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
  setState({ plans: [...others, { ...clean, ownerUid: state.user.uid, updatedAt: Date.now() }] });
  if (!single) toastErfolge(refreshErfolge());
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
  const tg = { sets: target.sets || 3, min: target.min || 8, max: target.max || 12, rest: target.rest || 90 };
  const sets = [];
  // Wiederholungen wie im letzten Training, sonst (und nach einer Gewichtssteigerung) 8
  for (let i = 0; i < tg.sets; i++) {
    sets.push({ w: type === 'weight' ? prog.weight : (last?.sets?.[0]?.w || null), ...presetReps(type, tg, last, { increase: !!prog.increase, perSide: !!ex.perSide }, i), done: false });
  }
  // Frühere Stufen (leicht, mittel, stark) zählen jetzt einfach als „Mit Band“
  return { ex: target.ex, target: tg, sets, prog, last, assist: last?.assist ? 'band' : '', link: !!target.link, note: '' };
}
// Partner-Modus: Sätze für den Partner, mit seinen Gewichten vom letzten Mal (aus der Bestenliste, letzte 6 Wochen)
export function partnerSessions(partnerUid) {
  const items = state.boardCache?.people?.[partnerUid]?.items || [];
  return splitSessions(items).sessions;
}
function buildPartnerPart(target, pSessions) {
  const ex = exById(target.ex);
  const last = lastPerformance(target.ex, pSessions);
  const n = target.sets || 3;
  const type = exType(ex);
  const sets = [];
  for (let k = 0; k < n; k++) {
    sets.push({ w: last?.sets?.[Math.min(k, last.sets.length - 1)]?.w ?? null, ...presetReps(type, { min: target.min || 8, max: target.max }, last, { perSide: !!ex.perSide }, k), done: false });
  }
  return { sets, last, assist: last?.assist ? 'band' : '', type };
}

export function startWorkout({ plan, dayIndex, partner, partnerMode = false, ausgleich = false }) {
  const day = plan.days[dayIndex];
  if (day.circuit) {
    // Zirkel: Stationen auf Zeit; eigene getauschte Stationen der Person; Gewichte vom letzten Zirkel
    const defaults = day.items.map((it) => it.ex);
    const mine = state.profile?.circuits?.[day.id];
    const ids = defaults.map((d, k) => (Array.isArray(mine) && mine.length === defaults.length && isExercise(mine[k]) ? mine[k] : d));
    const w = {
      id: uid(), mode: 'zirkel', planId: plan.id, planName: plan.name, dayId: day.id, dayName: day.name, focus: day.focus || 'ganzkoerper',
      startedAt: Date.now(), partnerUid: partner?.uid || '', partnerName: partner?.name || '', partnerMode: !!partner && !!partnerMode, items: [], ...(day.home ? { home: true } : {}),
      circuit: { ...day.circuit }, start: 0, run: null,
      defaults, stations: ids.map((ex) => ({ ex, w: lastStationWeight(ex, state.sessions) }))
    };
    setWorkout(w);
    return w;
  }
  const targets = [...day.items];
  // Ausgleichsübungen ans Ende (nicht bei freien Trainings und nicht am Ausgleichstag selbst)
  if (ausgleich && day.items.length && plan.id !== FREE_PLAN.id && plan.id !== AUSGLEICH_ID) {
    for (const t of ausgleichFor(day.items.map((it) => it.ex))) targets.push({ ...ausgleichTarget(t.ex), ausgleich: true });
  }
  const items = targets.map((t) => { const it = buildItem(t); if (t.ausgleich) it.ausgleich = true; return it; });
  const first = items.find((it) => exType(exById(it.ex)) === 'weight' && it.sets[0]?.w);
  if (first && first === items[0]) {
    const ex = exById(first.ex);
    const ws = warmupSets(ex, first.sets[0].w, exInc(ex, state.profile?.geraete));
    first.sets = [...ws.map((s) => ({ w: s.w, r: s.r, warmup: true, done: false, pct: s.pct })), ...first.sets];
  }
  const pMode = !!(partnerMode && partner?.uid);
  if (pMode) {
    const pS = partnerSessions(partner.uid);
    items.forEach((it, k) => { it.p = buildPartnerPart(targets[k], pS); });
  }
  const w = {
    id: uid(), planId: plan.id, planName: plan.name, dayId: day.id, dayName: day.name, focus: day.focus || (day.items.length ? guessFocus(day.items, exById) : 'ganzkoerper'),
    startedAt: Date.now(), partnerUid: partner?.uid || '', partnerName: partner?.name || '', partnerMode: pMode, view: 'me', idx: 0, items, rest: null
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
const setsOf = (item, who) => (who === 'partner' ? item.p.sets : item.sets);
export function updateSet(i, j, patch, who = 'me') {
  updateWorkout((w) => {
    const sets = setsOf(w.items[i], who);
    const s = sets[j];
    const before = s.w;
    Object.assign(s, patch);
    if ('rL' in patch || 'rR' in patch) s.r = sidesR(s);
    // Neues Gewicht: Die folgenden offenen Sätze, die bisher dasselbe Gewicht hatten, übernehmen es.
    // So bleibt eine absichtliche Steigerung von Satz zu Satz erhalten; Aufwärmsätze sind ausgenommen.
    const nw = patch.w;
    if ('w' in patch && nw !== null && nw !== undefined && nw !== '' && !s.warmup && !sameW(nw, before)) {
      for (let k = j + 1; k < sets.length; k++) {
        const x = sets[k];
        if (!x.done && !x.warmup && sameW(x.w, before)) x.w = nw;
      }
    }
  });
}
const numOrNull = (v) => (v === null || v === undefined || v === '' ? null : Number(v));
const sameW = (a, b) => numOrNull(a) === numOrNull(b);
const workIndex = (sets, j) => sets.slice(0, j).filter((x) => !x.warmup).length;
// Einseitige Übungen: Wiederholungen je Seite; als „Wiederholungen“ zählt die schwächere Seite
const sidesR = (s) => (s.rL > 0 && s.rR > 0 ? Math.min(s.rL, s.rR) : s.rL > 0 ? s.rL : s.rR > 0 ? s.rR : null);
function fillSides(s, max) {
  if (!(s.rL > 0) && !(s.rR > 0)) { s.rL = s.r > 0 ? s.r : max; s.rR = s.rL; }
  else if (!(s.rL > 0)) s.rL = s.rR;
  else if (!(s.rR > 0)) s.rR = s.rL;
  s.r = sidesR(s);
}
export function setAssist(i, value, who = 'me') { updateWorkout((w) => { if (who === 'partner') w.items[i].p.assist = value; else w.items[i].assist = value; }); }
export function setView(view) { updateWorkout((w) => { w.view = view === 'partner' && w.partnerMode ? 'partner' : 'me'; }); }
export function setItemNote(i, note) { updateWorkout((w) => { w.items[i].note = String(note || '').slice(0, 300); }); }

// ---------- Supersätze: Übung i ist mit der folgenden verbunden (link), auch als Kette über mehrere ----------
export function supersetOf(items, i) {
  let a = i; while (a > 0 && items[a - 1].link) a--;
  let b = i; while (b < items.length - 1 && items[b].link) b++;
  const out = []; for (let k = a; k <= b; k++) out.push(k);
  return out;
}
export function toggleLink(i) {
  updateWorkout((w) => { if (i < w.items.length - 1) w.items[i].link = !w.items[i].link; });
}
// Nach einem Arbeitssatz im Supersatz: zur nächsten offenen Übung der Runde, am Ende der Runde Pause und zurück zum Anfang
function supersetStep(w, i) {
  const chain = supersetOf(w.items, i);
  if (chain.length < 2) return { rest: true };
  const pos = chain.indexOf(i);
  const ahead = chain.slice(pos + 1).find((k) => isOpenItem(w.items[k]));
  if (ahead !== undefined) { w.idx = ahead; return { rest: false }; }
  const first = chain.find((k) => isOpenItem(w.items[k]));
  if (first !== undefined) w.idx = first;
  return { rest: true };
}

export function toggleSet(i, j, who = 'me') {
  updateWorkout((w) => {
    const item = w.items[i];
    const ex = exById(item.ex);
    if (who === 'partner') {
      // Satz des Partners: keine eigene Pause; danach bist du wieder dran
      const s = item.p.sets[j];
      if (s.done) { s.done = false; return; }
      const pre = presetReps(exType(ex), item.target, item.p.last, { perSide: !!ex.perSide }, workIndex(item.p.sets, j));
      if (ex.perSide && !s.warmup) fillSides(s, pre.r);
      if (!(s.r > 0)) s.r = pre.r;
      s.done = true;
      for (let k = j + 1; k < item.p.sets.length; k++) {
        const n = item.p.sets[k];
        if (!n.done && (n.w === null || n.w === undefined || n.w === '')) n.w = s.w;
      }
      w.view = 'me';
      if (item.link || (i > 0 && w.items[i - 1].link)) supersetStep(w, i);
      return;
    }
    const s = item.sets[j];
    if (s.done) { s.done = false; return; }
    const pre = presetReps(exType(ex), item.target, item.last, { increase: !!item.prog?.increase, perSide: !!ex.perSide }, workIndex(item.sets, j));
    if (ex.perSide && !s.warmup) fillSides(s, pre.r);
    if (!(s.r > 0)) s.r = pre.r;
    if (exType(ex) === 'weight' && !(s.w > 0)) s.w = item.prog?.weight || item.last?.sets?.[0]?.w || null;
    s.done = true;
    item.skipped = false; // wer einen Satz abhakt, holt die Übung nach
    // Gewicht in die folgenden, noch offenen Sätze übernehmen
    for (let k = j + 1; k < item.sets.length; k++) {
      const n = item.sets[k];
      if (!n.done && !n.warmup && !s.warmup && (n.w === null || n.w === undefined || n.w === '')) n.w = s.w;
    }
    if (s.warmup) return;
    if (w.partnerMode && item.p) {
      // Partner-Modus: jetzt ist der Partner dran, die Pause läuft im Hintergrund
      w.view = 'partner';
      w.rest = { id: Date.now(), endsAt: Date.now() + item.target.rest * 1000, total: item.target.rest, i, j, hidden: true };
      return;
    }
    const step = supersetStep(w, i);
    const restItem = w.items[supersetOf(w.items, i).slice(-1)[0]] || item;
    w.rest = step.rest ? { id: Date.now(), endsAt: Date.now() + restItem.target.rest * 1000, total: restItem.target.rest, i, j } : null;
  });
}
export function addSet(i, who = 'me') {
  updateWorkout((w) => {
    const item = w.items[i];
    const ex = exById(item.ex);
    const list = setsOf(item, who);
    const sets = list.filter((s) => !s.warmup);
    const lastSet = sets[sets.length - 1];
    const last = who === 'partner' ? item.p?.last : item.last;
    const increase = who !== 'partner' && !!item.prog?.increase;
    list.push({ w: lastSet ? lastSet.w : null, ...presetReps(exType(ex), item.target, last, { increase, perSide: !!ex.perSide }, sets.length), done: false });
  });
}
export function removeSet(i, j, who = 'me') { updateWorkout((w) => { setsOf(w.items[i], who).splice(j, 1); }); }
export function addExercise(exId) {
  updateWorkout((w) => {
    const item = buildItem({ ex: exId, sets: 3, min: 8, max: 12, rest: 90 });
    if (w.partnerMode) item.p = buildPartnerPart({ ex: exId, sets: 3 }, partnerSessions(w.partnerUid));
    w.items.push(item);
    w.idx = w.items.length - 1;
  });
}
// Übung tauschen, solange noch kein Satz abgehakt ist (z. B. um einen schmerzenden Bereich zu schonen)
export function replaceExercise(i, exId) {
  updateWorkout((w) => {
    const old = w.items[i];
    if (!old || old.sets.some((s) => s.done) || old.p?.sets?.some((s) => s.done)) return;
    const t = old.target;
    const item = buildItem({ ex: exId, sets: t.sets, min: t.min, max: t.max, rest: t.rest, link: old.link });
    if (old.ausgleich) item.ausgleich = true;
    item.swappedFrom = old.ex;
    if (w.partnerMode) item.p = buildPartnerPart({ ex: exId, sets: t.sets, min: t.min, max: t.max }, partnerSessions(w.partnerUid));
    w.items[i] = item;
  });
}
export function removeExercise(i) {
  updateWorkout((w) => {
    if (i > 0 && !w.items[i].link) w.items[i - 1].link = false;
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
  const doneSets = (list) => list.filter((s) => s.done && s.r > 0).map((s) => ({
    w: Number(s.w) || 0, r: Number(s.r), ...(s.warmup ? { warmup: true } : {}), ...(s.rL > 0 && s.rR > 0 ? { rL: Number(s.rL), rR: Number(s.rR) } : {})
  }));
  const exercises = w.items
    .map((it) => ({ ex: it.ex, assist: it.assist || '', sets: doneSets(it.sets), ...(it.note ? { note: it.note } : {}), ...(it.ausgleich ? { ausgleich: true } : {}) }))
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
    savedHere.add(session.id);
    await state.store.saveSession(session);
    const bests = mergeBests(state.profile?.bests || {}, exercises, w.startedAt);
    const sessions = [session, ...state.sessions.filter((s) => s.id !== session.id)].sort((a, b) => b.startedAt - a.startedAt);
    setState({ sessions, profile: { ...state.profile, bests, lastSessionAt: w.startedAt }, board: null });
    state.store.saveProfile({ bests, lastSessionAt: w.startedAt });
  }
  // Partner-Modus: sein Training geht als Übergabe in deine Liste und landet automatisch bei ihm
  let partner = null;
  if (w.partnerMode && w.partnerUid) {
    const pExercises = w.items
      .map((it) => ({ ex: it.ex, assist: it.p?.assist || '', sets: it.p ? doneSets(it.p.sets) : [], ...(it.ausgleich ? { ausgleich: true } : {}) }))
      .filter((e) => e.sets.length);
    if (pExercises.length) {
      const me = state.user?.uid;
      const handover = {
        id: `${w.id}-partner`, kind: 'partner', forUid: w.partnerUid, forName: w.partnerName,
        fromUid: me, fromName: firstNameOf(state.profile?.name || ''),
        planId: w.planId, planName: w.planName, dayId: w.dayId, dayName: w.dayName, focus: w.focus,
        startedAt: w.startedAt, endedAt, durationSec: session.durationSec, exercises: pExercises,
        volume: sessionVolume(pExercises), setCount: sessionSetCount(pExercises)
      };
      await saveHandover(handover);
      partner = { name: w.partnerName, setCount: handover.setCount };
    }
  }
  // Für „Als Einzeltag speichern“ nach einem freien Training
  const dayItems = w.items.map((it) => ({ ex: it.ex, sets: Math.max(1, it.sets.filter((s) => !s.warmup).length), min: it.target.min, max: it.target.max, rest: it.target.rest, ...(it.link ? { link: true } : {}) }));
  setWorkout(null);
  const erfolge = refreshErfolge();
  setState({ lastSummary: { session, next, free: w.planId === FREE_PLAN.id, dayItems, partner, erfolge } });
  return session;
}
const firstNameOf = (name) => String(name || '').trim().split(/\s+/)[0] || '';

// Notiz und Anstrengung nach dem Training nachtragen (die Zusammenfassung zeigt das gerade gespeicherte Training)
export async function updateLastSession(patch) {
  const sum = state.lastSummary;
  if (!sum?.session) return;
  const session = { ...sum.session, ...patch };
  const exists = state.sessions.some((x) => x.id === session.id);
  setState({ lastSummary: { ...sum, session }, sessions: exists ? state.sessions.map((x) => (x.id === session.id ? session : x)) : state.sessions });
  if (exists) await state.store.saveSession(session);
}

// Vom Partner erfasste Trainings übernehmen. list: Übergaben mit fromUid = wer sie geschrieben hat
let importing = Promise.resolve();
function importHandovers(list) {
  importing = importing.then(() => importNow(list)).catch((err) => { console.error(err); return 0; });
  return importing;
}
async function importNow(list) {
  const me = state.user?.uid;
  if (!me || !list.length) return 0;
  const done = [];
  // Läuft bei dir gerade ein Training zur gleichen Zeit, wird erst nach dem Beenden entschieden (sonst zählt es doppelt)
  const w = state.workout;
  const running = w ? [{ id: 'laufend', startedAt: w.startedAt, endedAt: Math.min(Date.now(), w.startedAt + MAX_WORKOUT_SEC * 1000) }] : [];
  for (const h of [...list].sort((a, b) => a.startedAt - b.startedAt)) {
    if (h.kind !== 'partner' || h.forUid !== me || !handoverHasContent(h)) continue;
    // Schon da oder zur gleichen Zeit selbst eingetragen: nicht doppelt
    if (handoverCovered(h, [...state.sessions, ...running])) continue;
    const base = handoverAsSession(h);
    const exercises = base.exercises;
    const prevBests = { ...computeBests(state.sessions), ...(state.profile?.bests || {}) };
    const session = { ...base, volume: sessionVolume(exercises), setCount: sessionSetCount(exercises), prs: findRecords(exercises, prevBests) };
    savedHere.add(session.id);
    await state.store.saveSession(session);
    const bests = exercises.length ? mergeBests(state.profile?.bests || {}, exercises, h.startedAt) : state.profile?.bests || {};
    const lastSessionAt = Math.max(state.profile?.lastSessionAt || 0, h.startedAt);
    const sessions = [session, ...state.sessions].sort((a, b) => b.startedAt - a.startedAt);
    setState({ sessions, profile: { ...state.profile, bests, lastSessionAt } });
    state.store.saveProfile({ bests, lastSessionAt });
    done.push(h);
  }
  if (!done.length) return 0;
  const names = [...new Set(done.map((h) => h.fromName || 'Dein Partner'))];
  toast(done.length === 1 ? `${names[0]} hat dein Training eingetragen: ${done[0].dayName}`
    : names.length === 1 ? `${names[0]} hat ${done.length} Trainings für dich eingetragen` : `${done.length} Trainings von deinen Trainingspartnern übernommen`);
  // Bestenliste gleich neu berechnen
  if (state.board) setState({ board: buildBoard(state.members, state.boardCache, { offline: state.board.offline, at: state.board.at }) });
  toastErfolge(refreshErfolge());
  return done.length;
}
// Übergaben an dich aus den Trainings der anderen (fromUid ist immer die Person, in deren Liste sie stehen)
function handoversFor(me, uid, items = []) {
  return items.filter((h) => h.kind === 'partner' && h.forUid === me && !h.deleted).map((h) => ({ ...h, fromUid: uid }));
}
// Einmal am Tag: auch ältere Übergaben gezielt holen (die Bestenliste lädt nur die letzten Wochen)
async function importOlderHandovers(others) {
  const me = state.user?.uid;
  if (!me || !others.length || !state.store.listHandoversFor) return 0;
  const since = Date.now() - MINE_DAYS * DAY;
  const res = await Promise.all(others.map((m) => state.store.listHandoversFor(m.uid, me).then((items) => handoversFor(me, m.uid, items || []), () => [])));
  return importHandovers(res.flat().filter((h) => h.startedAt >= since));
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
// Wiederholungen einer Station (Index in w.stations) in einer Runde (ab 1)
export function setStationReps(st, round, reps) {
  updateWorkout((w) => { const x = w.stations[st]; if (!x) return; x.reps = Array.isArray(x.reps) ? x.reps : []; while (x.reps.length < round) x.reps.push(null); x.reps[round - 1] = reps; });
}
// Letzte Wiederholungen einer Übung in einem früheren Zirkel: pro Runde und gesamt
export function lastStationReps(exId, sessions = state.sessions, exceptId = null) {
  for (const s of sessions) {
    if (s.mode !== 'zirkel' || s.id === exceptId) continue;
    const st = (s.stations || []).find((x) => x.ex === exId && Array.isArray(x.reps) && x.reps.some((r) => r > 0));
    if (st) return { perRound: st.reps, total: st.reps.reduce((a, r) => a + (Number(r) || 0), 0), at: s.startedAt };
  }
  return null;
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
    circuit: w.circuit, start: w.start,
    stations: w.stations.map((s) => ({ ex: s.ex, w: Number(s.w) || 0, ...(Array.isArray(s.reps) && s.reps.some((r) => r > 0) ? { reps: s.reps.map((r) => Number(r) || 0) } : {}) })),
    stationsDone, roundsDone: Math.floor(stationsDone / n), exercises: [], volume: 0, setCount: 0, prs: [], ...(w.home ? { home: true } : {})
  };
  if (stationsDone > 0) {
    savedHere.add(session.id);
    await state.store.saveSession(session);
    const sessions = [session, ...state.sessions.filter((s) => s.id !== session.id)].sort((a, b) => b.startedAt - a.startedAt);
    setState({ sessions, profile: { ...state.profile, lastSessionAt: w.startedAt }, board: null });
    state.store.saveProfile({ lastSessionAt: w.startedAt });
  }
  let partner = null;
  if (w.partnerMode && w.partnerUid && stationsDone > 0) {
    const handover = {
      id: `${w.id}-partner`, kind: 'partner', mode: 'zirkel', forUid: w.partnerUid, forName: w.partnerName,
      fromUid: state.user?.uid, fromName: firstNameOf(state.profile?.name || ''),
      planId: w.planId, planName: w.planName, dayId: w.dayId, dayName: w.dayName, focus: w.focus,
      startedAt: w.startedAt, endedAt, durationSec: session.durationSec,
      circuit: w.circuit, start: w.start, stations: w.stations.map((s) => ({ ex: s.ex })),
      stationsDone, roundsDone: session.roundsDone, exercises: [], volume: 0, setCount: 0, ...(w.home ? { home: true } : {})
    };
    await saveHandover(handover);
    partner = { name: w.partnerName, circuit: true };
  }
  setWorkout(null);
  const erfolge = stationsDone > 0 ? refreshErfolge() : [];
  setState({ lastSummary: { session, next: [], erfolge, partner } });
  return session;
}
// Übergabe speichern und behalten: Sie zählt sofort in allen Bestenlisten für den Partner
async function saveHandover(handover) {
  savedHere.add(handover.id);
  setState({ handovers: [handover, ...(state.handovers || []).filter((h) => h.id !== handover.id)], board: null });
  await state.store.saveSession(handover);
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
  savedHere.add(entry.id);
  await state.store.saveSession(entry);
  setState({ sports: [entry, ...state.sports].sort((a, b) => b.startedAt - a.startedAt), board: null });
  return entry;
}
export async function deleteSport(id) {
  savedHere.delete(id);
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
// Eigene Trainings kommen vom Handy, die der anderen aus dem Zwischenspeicher plus den Änderungen seit dem letzten Stand
// Ein gemeinsames Training zählt sofort auch für den Partner (Übergabe), solange es bei ihm noch nicht angekommen ist
function buildBoard(members, cache, { offline = false, at = Date.now() } = {}) {
  const me = state.user && state.user.uid;
  const since = Date.now() - BOARD_DAYS * DAY;
  const recent = (list) => (list || []).filter((s) => s.startedAt >= since);
  const people = (cache && cache.people) || {};
  const lists = {};
  for (const m of members) {
    lists[m.uid] = m.uid === me
      ? { sessions: recent(state.sessions), sports: recent(state.sports), handovers: recent(state.handovers) }
      : splitSessions((people[m.uid] && people[m.uid].items) || []);
  }
  const all = withHandovers(lists);
  return {
    at, offline, syncedAt: (cache && cache.syncedAt) || 0,
    members: members.map((m) => {
      const x = all[m.uid];
      let bests = m.uid === me && state.profile?.bests ? state.profile.bests : m.bests;
      for (const s of x.added) if (s.exercises.length) bests = mergeBests(bests || {}, s.exercises, s.startedAt);
      return { ...m, sessions: x.sessions, sports: x.sports, ...(bests ? { bests } : {}) };
    })
  };
}
// Letzter Stand der Bestenliste, solange sie neu geladen wird (z. B. direkt nach einem Training oder ohne Netz)
export function cachedBoard() {
  return state.boardCache && state.user && state.boardCache.uid === state.user.uid ? buildBoard(state.members, state.boardCache, { at: 0 }) : null;
}
let boardSync = null;
export function loadBoard(opts = {}) {
  if (!boardSync) boardSync = syncBoard(opts).finally(() => { boardSync = null; });
  return boardSync;
}
async function syncBoard({ members: known } = {}) {
  const { store } = state;
  const me = state.user && state.user.uid;
  const since = Date.now() - BOARD_DAYS * DAY;
  const members = known || await store.listMembers().catch(() => state.members);
  const cache = state.boardCache && state.boardCache.uid === me ? state.boardCache : { v: 1, uid: me, fullAt: 0, syncedAt: 0, people: {} };
  const full = Date.now() - (cache.fullAt || 0) > FULL_SYNC_EVERY;
  const others = members.filter((m) => m.uid !== me);
  const results = await Promise.all(others.map((m) => {
    const old = cache.people[m.uid];
    return store.syncSessions(m.uid, { since, mark: full || !old ? null : old.mark }).catch(() => ({ offline: true }));
  }));
  const people = {};
  let offline = false;
  others.forEach((m, i) => {
    const res = results[i];
    const old = cache.people[m.uid];
    if (res.offline) {
      offline = true;
      if (old) people[m.uid] = { mark: old.mark, items: old.items.filter((s) => s.startedAt >= since) };
      else if (res.items) people[m.uid] = { mark: null, items: res.items.filter((s) => !s.deleted && s.startedAt >= since) };
      return;
    }
    const items = res.full ? res.items.filter((s) => !s.deleted && s.startedAt >= since) : mergeChanges(old ? old.items : [], res.items, since);
    people[m.uid] = { mark: res.full ? res.mark : laterMark(old && old.mark, res.mark), items };
  });
  const next = { v: 1, uid: me, fullAt: full && !offline ? Date.now() : cache.fullAt || 0, syncedAt: offline ? cache.syncedAt || 0 : Date.now(), people };
  writeBoardCache(next);
  const board = buildBoard(members, next, { offline, at: offline ? next.syncedAt : Date.now() });
  setState({ board, members, boardCache: next });
  const incoming = others.flatMap((m) => handoversFor(me, m.uid, people[m.uid]?.items));
  importHandovers(incoming).then(() => (full && !offline ? importOlderHandovers(others) : 0)).catch((err) => console.error(err));
  if (!offline) toastErfolge(refreshErfolge());
  return board;
}

// ---------- Körpermaße: nur für dich sichtbar (users/{uid}/private/koerper) ----------
export const BODY_FIELDS = [
  { id: 'gewicht', name: 'Gewicht', unit: 'kg' }, { id: 'bauch', name: 'Bauch', unit: 'cm' }, { id: 'brust', name: 'Brust', unit: 'cm' },
  { id: 'oberarm', name: 'Oberarm', unit: 'cm' }, { id: 'oberschenkel', name: 'Oberschenkel', unit: 'cm' }
];
const bodyError = (err) => (err && (err.code === 'permission-denied' || /permission/i.test(String(err.message || ''))) ? 'rules' : 'offline');
export async function loadBody() {
  try {
    const d = await state.store.loadPrivate('koerper');
    setState({ body: { entries: (d?.entries || []).sort((a, b) => b.at - a.at), error: null } });
  } catch (err) {
    setState({ body: { entries: state.body?.entries || [], error: bodyError(err) } });
  }
}
// Wie beim Training: nicht auf den Server warten (offline wird später übertragen), Ablehnung aber sofort anzeigen
async function writeBody(entries) {
  const before = state.body?.entries || [];
  setState({ body: { entries, error: null } });
  let failed = null;
  const watched = Promise.resolve().then(() => state.store.savePrivate('koerper', { entries })).then(() => null, (err) => {
    failed = err;
    setState({ body: { entries: before, error: bodyError(err) } });
  });
  await Promise.race([watched, new Promise((r) => setTimeout(r, 1500))]);
  if (failed) throw failed;
}
export async function saveBodyEntry(entry) {
  const clean = { id: entry.id || uid(), at: entry.at || Date.now() };
  for (const f of BODY_FIELDS) if (Number(entry[f.id]) > 0) clean[f.id] = Math.round(Number(entry[f.id]) * 10) / 10;
  const entries = [clean, ...(state.body?.entries || []).filter((e) => e.id !== clean.id)].sort((a, b) => b.at - a.at);
  await writeBody(entries);
}
export async function deleteBodyEntry(id) {
  await writeBody((state.body?.entries || []).filter((e) => e.id !== id));
}

// ---------- Erfolge ----------
// Für alle in der Gruppe sichtbar: im Profil als Liste [{ id, at }]. Ältere Trainings (über 380 Tage) stehen zusammengefasst im Archiv.
function planWeeksMap() {
  const out = {};
  for (const p of allPlans()) if (p.kind !== 'single') out[p.id] = Number(p.weeks) || 6;
  return out;
}
export function erfolgContext() {
  const p = state.profile || {};
  return {
    me: state.user?.uid, sessions: state.sessions, sports: state.sports, handovers: state.handovers || [], plans: state.plans, members: state.members, boardCache: state.boardCache,
    archiv: p.erfolgArchiv, bests: p.bests || {}, planWeeks: planWeeksMap(), cuts: p.currentPlan?.startedAt ? [p.currentPlan.startedAt] : [], now: Date.now()
  };
}
function patchMyMember(patch) {
  const me = state.user?.uid;
  const patchMe = (list) => (list || []).map((m) => (m.uid === me ? { ...m, ...patch } : m));
  return { members: patchMe(state.members), board: state.board ? { ...state.board, members: patchMe(state.board.members) } : state.board };
}
// Neu berechnen und speichern; gibt die neu erreichten zurück (beim allerersten Berechnen keine, sonst gäbe es eine Flut)
export function refreshErfolge() {
  const p = state.profile;
  if (!p || !state.user) return [];
  try {
    const ctx = erfolgContext();
    const { earned } = computeErfolge(ctx);
    const windowStart = Math.max(p.erfolgArchiv?.bis || 0, ctx.now - MINE_DAYS * DAY);
    const next = mergeErfolge(p.erfolge, earned, { now: ctx.now, windowStart });
    if (sameErfolge(p.erfolge, next)) return [];
    const before = new Set((p.erfolge || []).map((e) => e.id));
    const fresh = p.erfolge ? next.filter((e) => !before.has(e.id)).map((e) => e.id) : [];
    setState({ profile: { ...state.profile, erfolge: next }, ...patchMyMember({ erfolge: next }) });
    state.store.saveProfile({ erfolge: next });
    return fresh;
  } catch (err) {
    console.error(err);
    return [];
  }
}
function toastErfolge(ids) {
  if (!ids || !ids.length) return;
  const names = ids.map((id) => erfolgById(id)?.name).filter(Boolean);
  toast(names.length === 1 ? `Neuer Erfolg: ${names[0]}` : `${names.length} neue Erfolge: ${names.join(', ')}`, { queue: true });
}
// Nach dem Laden: Archiv weiterschreiben (nur mit frisch geladenen Trainings) und Erfolge still nachziehen
function afterLoad(mine) {
  try {
    const fresh = mine && mine.res && !mine.res.offline;
    if (fresh && state.sync && state.sync.fullAt && Date.now() - state.sync.fullAt < 2 * DAY) {
      const next = nextArchiv(state.profile?.erfolgArchiv, state.sessions);
      if (next) {
        setState({ profile: { ...state.profile, erfolgArchiv: next } });
        state.store.saveProfile({ erfolgArchiv: next });
      }
    }
    if (fresh) refreshErfolge();
  } catch (err) { console.error(err); }
}

// ---------- Schmerzkarte: nur für dich sichtbar (users/{uid}/private/schmerzen) ----------
export async function loadPain() {
  try {
    const d = await state.store.loadPrivate('schmerzen');
    setState({ pain: { entries: (d?.entries || []).sort((a, b) => b.at - a.at), error: null } });
  } catch (err) {
    setState({ pain: { entries: state.pain?.entries || [], error: bodyError(err) } });
  }
}
async function writePain(entries) {
  const before = state.pain?.entries || [];
  setState({ pain: { entries, error: null } });
  let failed = null;
  const watched = Promise.resolve().then(() => state.store.savePrivate('schmerzen', { entries })).then(() => null, (err) => {
    failed = err;
    setState({ pain: { entries: before, error: bodyError(err) } });
  });
  await Promise.race([watched, new Promise((r) => setTimeout(r, 1500))]);
  if (failed) throw failed;
}
export async function savePainEntry(entry) {
  const clean = {
    id: entry.id || uid(), at: entry.at || Date.now(), area: entry.area, side: entry.side || '', level: Math.max(0, Math.min(10, Math.round(Number(entry.level) || 0))),
    when: (entry.when || []).slice(0, 3), flags: entry.level > 0 ? (entry.flags || []).slice(0, 5) : [], note: String(entry.note || '').slice(0, 300),
    ...(entry.exId ? { exId: entry.exId } : {})
  };
  const entries = [clean, ...(state.pain?.entries || []).filter((e) => e.id !== clean.id)].sort((a, b) => b.at - a.at).slice(0, 500);
  await writePain(entries);
  return clean;
}
export async function deletePainEntry(id) { await writePain((state.pain?.entries || []).filter((e) => e.id !== id)); }
export const currentPains = () => activePains(state.pain?.entries || []);

// ---------- Ausgleich ----------
export const AUSGLEICH_ID = 'ausgleich';
export const ausgleichOn = () => state.profile?.prefs?.ausgleich !== false;
export async function setAusgleichOn(on) {
  const prefs = { ...(state.profile?.prefs || {}), ausgleich: !!on };
  setState({ profile: { ...state.profile, prefs } });
  await state.store.saveProfile({ prefs: { ausgleich: !!on } });
}
// 2–3 Übungen für die schwächeren Seiten, ohne schmerzende Bereiche und ohne Übungen, die schon dran sind
export function ausgleichFor(exclude = []) {
  const report = balanceReport(state.sessions);
  return ausgleichPicks(report, { avoid: avoidAreas(currentPains()), exclude, max: 3, strength: strengthReport(state.sessions).weak });
}
export function ausgleichstagPlan() {
  const report = balanceReport(state.sessions);
  const picks = ausgleichPicks(report, { avoid: avoidAreas(currentPains()), max: 6, perPair: 2, sides: true, fill: true, strength: strengthReport(state.sessions).weak });
  return {
    id: AUSGLEICH_ID, name: 'Ausgleichstag',
    days: [{ id: AUSGLEICH_ID, name: 'Ausgleichstag', focus: 'ganzkoerper', items: picks.map((p) => ausgleichTarget(p.ex, 3)) }],
    picks
  };
}
