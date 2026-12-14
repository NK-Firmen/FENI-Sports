// Zentraler Zustand der App und alle Aktionen (Anmeldung, Navigation, Training, Pläne)
import { useLayoutEffect, useState } from 'preact/hooks';
import { BUILTIN_PLANS } from './data/plans.js';
import { exById, exType, exInc } from './data/exercises.js';
import { guessFocus } from './data/routines.js';
import {
  DAY, uid, lastPerformance, progression, warmupSets, sessionVolume, sessionSetCount, findRecords,
  mergeBests, computeBests, workOf, nextDayIndex, planWeek
} from './lib/calc.js';

const TABS = ['home', 'plans', 'progress', 'leaderboard'];

let state = {
  boot: 'loading', authView: 'login', store: null, mode: null,
  user: null, access: null, profile: null, members: [], sessions: [], plans: [],
  nav: [{ name: 'home', params: {} }], workout: null, toast: null, updateReady: false,
  board: null, lastSummary: null, error: null
};
const listeners = new Set();
let version = 0;
export const getState = () => state;
export function setState(patch) {
  state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) };
  version += 1;
  listeners.forEach((l) => l());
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

// ---------- Start & Anmeldung ----------
export function boot(store) {
  setState({ store, mode: store.mode });
  store.onAuth(async (user) => {
    if (!user) { setState({ boot: 'auth', authView: 'login', user: null, profile: null }); return; }
    setState({ user });
    if (!user.emailVerified) { setState({ boot: 'auth', authView: 'verify' }); return; }
    await enterApp();
  });
}

export async function enterApp() {
  const { store } = state;
  setState({ boot: 'loading' });
  try {
    const access = await store.getAccess();
    setState({ access });
    if (access.status === 'setup') { setState({ boot: 'auth', authView: 'setup' }); return; }
    if (access.status === 'denied') { setState({ boot: 'auth', authView: 'denied' }); return; }
    const [profile, sessions, plans, members] = await Promise.all([
      store.loadProfile(),
      store.listMySessions(Date.now() - 400 * DAY),
      store.listPlans().catch(() => []),
      store.listMembers().catch(() => [])
    ]);
    setState({ profile, sessions, plans, members, workout: loadWorkout(), boot: 'app', nav: [{ name: 'home', params: {} }] });
  } catch (err) {
    console.error(err);
    setState({ boot: 'auth', authView: 'error', error: store.errorText(err) });
  }
}

export async function refreshData() {
  const { store } = state;
  try {
    const [sessions, plans, members] = await Promise.all([
      store.listMySessions(Date.now() - 400 * DAY), store.listPlans().catch(() => state.plans), store.listMembers().catch(() => state.members)
    ]);
    setState({ sessions, plans, members, board: null });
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
  return [...BUILTIN_PLANS, ...state.plans.map((p) => ({ ...p, builtin: false }))];
}
export function findPlan(id) { return allPlans().find((p) => p.id === id) || null; }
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
  const clean = {
    id, name: plan.name.trim() || 'Eigener Plan', weeks: Math.min(6, Math.max(1, Number(plan.weeks) || 6)),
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
  return { ex: target.ex, target: { sets: target.sets || 3, min: target.min || 8, max: target.max || 12, rest: target.rest || 90 }, sets, prog, last, assist: last?.assist || '' };
}

export function startWorkout({ plan, dayIndex, partner }) {
  const day = plan.days[dayIndex];
  const items = day.items.map((t) => buildItem(t));
  const first = items.find((it) => exType(exById(it.ex)) === 'weight' && it.sets[0]?.w);
  if (first && first === items[0]) {
    const ex = exById(first.ex);
    const ws = warmupSets(ex, first.sets[0].w, exInc(ex, state.profile?.geraete));
    first.sets = [...ws.map((s) => ({ w: s.w, r: s.r, warmup: true, done: false, pct: s.pct })), ...first.sets];
  }
  const w = {
    id: uid(), planId: plan.id, planName: plan.name, dayId: day.id, dayName: day.name, focus: day.focus || guessFocus(day.items, exById),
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
  const session = {
    id: w.id, planId: w.planId, planName: w.planName, dayId: w.dayId, dayName: w.dayName, focus: w.focus,
    startedAt: w.startedAt, endedAt, durationSec: Math.round((endedAt - w.startedAt) / 1000),
    partnerUid: w.partnerUid, partnerName: w.partnerName, exercises,
    volume: sessionVolume(exercises), setCount: sessionSetCount(exercises), prs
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
  setWorkout(null);
  setState({ lastSummary: { session, next } });
  return session;
}

// ---------- Bestenliste ----------
export async function loadBoard() {
  const since = Date.now() - 42 * DAY;
  const members = await state.store.listMembers().catch(() => state.members);
  const lists = await Promise.all(members.map((m) => state.store.listSessionsOf(m.uid, since).catch(() => [])));
  const board = { at: Date.now(), members: members.map((m, i) => ({ ...m, sessions: lists[i] })) };
  setState({ board, members });
  return board;
}
