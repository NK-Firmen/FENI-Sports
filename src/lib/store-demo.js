// Demo-Modus: läuft ohne Firebase, speichert nur auf diesem Gerät und bringt Beispieldaten für 5 Personen mit.
import { BUILTIN_PLANS } from '../data/plans.js';
import { exById, exType, DEFAULT_INC } from '../data/exercises.js';
import { DAY, roundTo, sessionVolume, sessionSetCount, findRecords, mergeBests, warmupSets, uid } from './calc.js';

import { computeErfolge, mergeErfolge } from './erfolge.js';
const KEY = 'feni.demo.v6';
const ME = 'demo-alex';

function load() { try { const raw = localStorage.getItem(KEY); return raw ? JSON.parse(raw) : null; } catch { return null; } }
function persist(db) { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* ohne Speicher läuft die Demo im Arbeitsspeicher weiter */ } }

function rng(seed) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Arbeitsgewichte (bzw. Wiederholungen bei Körpergewicht) zu Beginn des 6-Wochen-Fensters
const BASE = {
  bankdruecken: 74, schulterpresse: 45, kh_schraegbank: 24, butterfly: 40, seitheben: 9, trizeps_seil: 25, french_press: 25,
  klimmzuege: 9, lh_rudern: 60, rudermaschine: 50, latzug_eng: 50, face_pulls: 20, sz_curls: 30, hammercurls: 14,
  kniebeuge: 86, rdl_lh: 70, beinpresse: 140, beinbeuger: 40, beinstrecker: 45, wadenheben_bp: 120, beinheben: 10
};
const PEOPLE = [
  { uid: ME, name: 'Alex Beispiel', email: 'alex@beispiel.de', mult: 1, rate: 0.11, partner: 'Jonas', offset: 0, sport: ['padel', 'Padel', 90, 6] },
  { uid: 'demo-jonas', name: 'Jonas', email: 'jonas@beispiel.de', mult: 1.05, rate: 0.08, partner: 'Alex', offset: 0, sport: ['padel', 'Padel', 90, 5] },
  { uid: 'demo-lena', name: 'Lena', email: 'lena@beispiel.de', mult: 0.62, rate: 0.15, partner: 'Tim', offset: 1, sport: ['laufen', 'Laufen', 40, 3] },
  { uid: 'demo-tim', name: 'Tim', email: 'tim@beispiel.de', mult: 0.9, rate: 0.065, partner: 'Lena', offset: 1, sport: ['radfahren', 'Radfahren', 60, 7] },
  { uid: 'demo-max', name: 'Max', email: 'max@beispiel.de', mult: 1.15, rate: 0.035, partner: '', offset: 2, sport: ['spazieren', 'Spazieren', 45, 2] }
];

function seed(now = Date.now()) {
  const ppl = BUILTIN_PLANS.find((p) => p.id === 'ppl');
  const today = new Date(now); today.setHours(18, 0, 0, 0);
  const t0 = today.getTime();
  const windowStart = t0 - 42 * DAY;
  const db = { users: {}, sessions: {}, plans: {}, group: { name: 'FENI Sports', emails: PEOPLE.map((p) => p.email), admins: [PEOPLE[0].email] } };

  for (const p of PEOPLE) {
    const r = rng(p.uid.length * 7919 + p.offset * 31);
    const list = [];
    let bests = {};
    // Trainingstage: alle 2 Tage, ab und zu ein Tag mehr Pause; die letzten drei Einheiten der eigenen Person sind Push, Pull, Beine.
    const days = [];
    for (let d = 56 - p.offset; d >= 2; ) { days.push(d); d -= r() < 0.25 ? 3 : 2; }
    if (p.uid === ME) { while (days.length && days[days.length - 1] < 6) days.pop(); days.push(4, 2); }
    days.forEach((d, i) => {
      const fromEnd = days.length - 1 - i;
      const dayIdx = p.uid === ME ? (((2 - fromEnd) % 3) + 3) % 3 : (i + p.offset) % 3;
      const day = ppl.days[dayIdx];
      const start = t0 - d * DAY - Math.floor(r() * 3) * 3600000;
      const f = Math.max(-0.35, Math.min(1, (start - windowStart) / (42 * DAY)));
      const exercises = day.items.map((it, k) => {
        const ex = exById(it.ex);
        const base = BASE[it.ex] || 20;
        const sets = [];
        if (exType(ex) === 'weight') {
          const inc = DEFAULT_INC[ex.equipment] || 2.5;
          const w = roundTo(base * p.mult * (1 + p.rate * f), inc);
          if (k === 0) warmupSets(ex, w, inc).forEach((s) => sets.push({ w: s.w, r: s.r, warmup: true }));
          for (let n = 0; n < it.sets; n++) sets.push({ w, r: Math.max(it.min, it.max - Math.floor(n * 0.7) - (r() < 0.15 ? 1 : 0)) });
        } else {
          const reps = Math.max(it.min, Math.round(base * Math.min(1.2, p.mult) * (1 + p.rate * 1.6 * f)));
          for (let n = 0; n < it.sets; n++) sets.push({ w: 0, r: Math.max(1, reps - n) });
        }
        return { ex: it.ex, sets };
      });
      if (p.uid === ME && dayIdx === 0 && fromEnd === 2) {
        exercises[0].sets = [{ w: 40, r: 10, warmup: true }, { w: 60, r: 5, warmup: true }, { w: 80, r: 8 }, { w: 80, r: 8 }, { w: 80, r: 7 }, { w: 80, r: 6 }];
      }
      const prs = findRecords(exercises, bests);
      bests = mergeBests(bests, exercises, start);
      const duration = (48 + Math.floor(r() * 18)) * 60;
      list.push({
        id: `${p.uid}-${start}`, planId: 'ppl', planName: ppl.name, dayId: day.id, dayName: day.name, focus: day.focus,
        startedAt: start, endedAt: start + duration * 1000, durationSec: duration,
        partnerUid: p.partner ? PEOPLE.find((x) => x.name.startsWith(p.partner))?.uid || '' : '', partnerName: p.partner,
        exercises, volume: sessionVolume(exercises), setCount: sessionSetCount(exercises), prs
      });
    });
    // Anderer Sport: regelmäßig eine Sportart, dazu ab und zu Bouldern
    const [sportId, sportLabel, minutes, every] = p.sport;
    for (let d = 1 + p.offset; d <= 40; d += every + (r() < 0.3 ? 1 : 0)) {
      const at = t0 - d * DAY + 3600000;
      list.push({ id: `${p.uid}-sport-${d}`, kind: 'sport', sport: sportId, name: sportLabel, startedAt: at, durationSec: (minutes + Math.round((r() - 0.5) * 20)) * 60, createdAt: at });
    }
    if (r() < 0.6) { const at = t0 - (8 + p.offset * 3) * DAY; list.push({ id: `${p.uid}-boulder`, kind: 'sport', sport: 'bouldern', name: 'Bouldern', startedAt: at, durationSec: 100 * 60, createdAt: at }); }
    list.sort((a, b) => b.startedAt - a.startedAt);
    db.sessions[p.uid] = list;
    db.users[p.uid] = {
      name: p.name, email: p.email, createdAt: t0 - 60 * DAY,
      currentPlan: { id: 'ppl', startedAt: t0 - 15 * DAY - 6 * 3600000 },
      geraete: p.uid === ME ? { schulterpresse: { fields: { Sitzhöhe: '4', Griff: '2' } }, bankdruecken: { fields: { Ablage: 'Loch 7', Sicherheitsablage: 'Loch 3' } } } : {},
      bests, prefs: { sound: true }, lastSessionAt: list.find((x) => x.kind !== 'sport')?.startedAt || null
    };
  }
  const lena = PEOPLE[2]; const jonas = PEOPLE[1];
  db.plans['demo-arme'] = {
    name: 'Arme & Schultern', weeks: 4, visibility: 'all', ownerUid: lena.uid, ownerName: 'Lena', updatedAt: t0 - 9 * DAY,
    days: [
      { id: 'a', name: 'Arme', focus: 'push', items: [{ ex: 'sz_curls', sets: 4, min: 8, max: 10, rest: 60 }, { ex: 'french_press', sets: 4, min: 8, max: 10, rest: 60 }, { ex: 'hammercurls', sets: 3, min: 10, max: 12, rest: 60 }, { ex: 'trizeps_seil', sets: 3, min: 10, max: 12, rest: 60 }] },
      { id: 'b', name: 'Schultern', focus: 'push', items: [{ ex: 'schulterpresse', sets: 4, min: 8, max: 10, rest: 90 }, { ex: 'seitheben', sets: 4, min: 12, max: 15, rest: 60 }, { ex: 'face_pulls', sets: 3, min: 12, max: 15, rest: 60 }, { ex: 'vorgebeugtes_seitheben', sets: 3, min: 12, max: 15, rest: 60 }] }
    ]
  };
  db.plans['demo-beine'] = {
    name: 'Beine schwer', weeks: 6, visibility: 'all', ownerUid: jonas.uid, ownerName: 'Jonas', updatedAt: t0 - 20 * DAY,
    days: [
      { id: 'a', name: 'Beine A', focus: 'beine', items: [{ ex: 'kniebeuge', sets: 5, min: 4, max: 6, rest: 180 }, { ex: 'rdl_lh', sets: 3, min: 6, max: 8, rest: 120 }, { ex: 'beinpresse', sets: 3, min: 8, max: 10, rest: 120 }] },
      { id: 'b', name: 'Beine B', focus: 'beine', items: [{ ex: 'kreuzheben', sets: 4, min: 3, max: 5, rest: 180 }, { ex: 'split_squat', sets: 3, min: 8, max: 10, rest: 90 }, { ex: 'hip_thrust', sets: 3, min: 8, max: 12, rest: 90 }] },
      { id: 'c', name: 'Beine C', focus: 'beine', items: [{ ex: 'goblet_squat', sets: 3, min: 10, max: 12, rest: 90 }, { ex: 'beinbeuger', sets: 4, min: 10, max: 12, rest: 60 }, { ex: 'wadenheben_bp', sets: 4, min: 12, max: 15, rest: 60 }] }
    ]
  };
  // Erfolge der anderen (die eigene Person berechnet die App selbst)
  const members = PEOPLE.map((p) => ({ uid: p.uid, name: p.name }));
  const plans = Object.entries(db.plans).map(([id, pl]) => ({ id, ...pl }));
  for (const p of PEOPLE) {
    if (p.uid === ME) continue;
    const { earned } = computeErfolge({ me: p.uid, sessions: db.sessions[p.uid].filter((x) => x.kind !== 'sport'), members, plans, planWeeks: { ppl: 6 }, now });
    db.users[p.uid].erfolge = mergeErfolge(null, earned, { now });
  }
  return db;
}

export function createDemoStore() {
  let db = load() || seed();
  persist(db);
  let authCb = null;
  const save = () => persist(db);
  const user = () => ({ uid: ME, email: db.users[ME].email, name: db.users[ME].name, emailVerified: true });

  return {
    mode: 'demo',
    errorText: () => 'Da ist etwas schiefgelaufen.',
    onAuth(cb) { authCb = cb; setTimeout(() => cb(user()), 0); return () => { authCb = null; }; },
    async signIn() { authCb && authCb(user()); },
    async signUp() { return user(); },
    async resendVerification() {},
    async refreshUser() { return user(); },
    async resetPassword() {},
    async signOut() { db = seed(); save(); authCb && authCb(user()); },
    async resetDemo() { db = seed(); save(); },
    async getAccess() { return { status: 'member', group: db.group, isAdmin: true }; },
    async createGroup() {},
    async updateGroupEmails(emails) { db.group.emails = [...new Set(emails.map((x) => x.trim().toLowerCase()).filter(Boolean))]; save(); },
    async loadProfile() { return { uid: ME, ...db.users[ME] }; },
    async saveProfile(patch) { db.users[ME] = { ...db.users[ME], ...patch }; save(); },
    async listMembers() { return Object.entries(db.users).map(([id, u]) => ({ uid: id, ...u })); },
    async listMySessions(since) { return this.listSessionsOf(ME, since); },
    async listSessionsOf(id, since) { return (db.sessions[id] || []).filter((s) => s.startedAt >= since).map((s) => ({ ...s })); },
    // Testversion: alles liegt schon auf dem Handy, darum immer der komplette Stand
    async syncSessions(id, { since }) { return { full: true, items: await this.listSessionsOf(id, since), mark: null }; },
    async listHandoversFor(id, forUid) { return (db.sessions[id] || []).filter((s) => s.kind === 'partner' && s.forUid === forUid).map((s) => ({ ...s })); },
    async loadPrivate(name) { return (db.private && db.private[ME] && db.private[ME][name]) || null; },
    async savePrivate(name, data) { db.private = db.private || {}; db.private[ME] = { ...(db.private[ME] || {}), [name]: data }; save(); },
    async saveSession(session) {
      const list = (db.sessions[ME] || []).filter((s) => s.id !== session.id);
      list.push(session); list.sort((a, b) => b.startedAt - a.startedAt);
      db.sessions[ME] = list; save();
    },
    async deleteSession(id) { db.sessions[ME] = (db.sessions[ME] || []).filter((s) => s.id !== id); save(); },
    async listPlans() { return Object.entries(db.plans).filter(([, p]) => p.visibility === 'all' || p.ownerUid === ME).map(([id, p]) => ({ id, ...p })); },
    async savePlan(plan) { const { id, ...data } = plan; db.plans[id || uid()] = { ...data, ownerUid: ME, updatedAt: Date.now() }; save(); },
    async deletePlan(id) { delete db.plans[id]; save(); }
  };
}
