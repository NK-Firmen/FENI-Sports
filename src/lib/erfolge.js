// Erfolge: was zählt, wann es erreicht wurde und wie weit es bis zum nächsten noch ist.
// Erreichte Erfolge stehen im Profil (für die Gruppe sichtbar) als Liste [{ id, at }].
import { exById } from '../data/exercises.js';
import { BUILTIN_PLANS } from '../data/plans.js';
import { workOf, splitSessions, activeSec, withHandovers, DAY } from './calc.js';

export const ERFOLG_GRUPPEN = [
  { id: 'fleiss', name: 'Fleiß' }, { id: 'kraft', name: 'Kraft' }, { id: 'rekorde', name: 'Rekorde' },
  { id: 'gewicht', name: 'Bewegtes Gewicht' }, { id: 'plaene', name: 'Pläne' }, { id: 'zirkel', name: 'Zirkel' },
  { id: 'gemeinsam', name: 'Gemeinsam' }, { id: 'bestenliste', name: 'Bestenliste' }, { id: 'spass', name: 'Zum Spaß' }
];

const BUILTIN_IDS = new Set(BUILTIN_PLANS.map((p) => p.id));
const TRAINING_STUFEN = [1, 10, 25, 50, 100, 250];
const training = (n) => ({
  id: `training_${n}`, group: 'fleiss', name: n === 1 ? 'Erstes Training' : `${n} Trainings`,
  text: n === 1 ? 'Dein erstes Training gespeichert' : `${n} Trainings gespeichert`, badge: { text: String(n) }, goal: n, metric: 'trainings'
});

// keep: bleibt erhalten, auch wenn die Daten es später nicht mehr zeigen (z. B. Bestenliste nur 6 Wochen, Gruppe wächst)
export const ERFOLGE = [
  ...TRAINING_STUFEN.map(training),
  { id: 'bank_80', group: 'kraft', name: 'Bankdrücken 80 kg', text: 'Beim Bankdrücken mit der Langhantel 80 kg geschafft', badge: { text: '80', sub: 'kg' }, goal: 80, metric: 'bank', unit: 'kg' },
  { id: 'bank_100', group: 'kraft', name: 'Bankdrücken 100 kg', text: 'Beim Bankdrücken mit der Langhantel 100 kg geschafft', badge: { text: '100', sub: 'kg' }, goal: 100, metric: 'bank', unit: 'kg' },
  { id: 'kniebeuge_100', group: 'kraft', name: 'Kniebeuge 100 kg', text: 'Bei der Kniebeuge 100 kg geschafft', badge: { text: '100', sub: 'kg' }, goal: 100, metric: 'kniebeuge', unit: 'kg' },
  { id: 'kh_40', group: 'kraft', name: 'Die 40er', text: 'Mit den schwersten Kurzhanteln im Studio trainiert: 40 kg', badge: { text: '40', sub: 'kg' }, goal: 40, metric: 'kh', unit: 'kg' },
  { id: 'klimmzug_frei', group: 'kraft', name: 'Klimmzug ohne Band', text: 'Den ersten Klimmzug ohne Band geschafft', badge: { icon: 'klimmzug' } },
  { id: 'klimmzug_10', group: 'kraft', name: '10 Klimmzüge am Stück', text: '10 Klimmzüge in einem Satz, ohne Band', badge: { text: '10×' }, goal: 10, metric: 'klimmzug', unit: 'Wdh.' },
  { id: 'rekord_1', group: 'rekorde', name: 'Erster Rekord', text: 'Deinen ersten Rekord aufgestellt', badge: { icon: 'medaille' }, goal: 1, metric: 'rekorde' },
  { id: 'rekord_25', group: 'rekorde', name: '25 Rekorde', text: '25 Rekorde aufgestellt', badge: { text: '25' }, goal: 25, metric: 'rekorde' },
  { id: 'rekord_3', group: 'rekorde', name: 'Rekordtag', text: 'Drei Rekorde in einem Training', badge: { text: '3×' } },
  { id: 'tonnen_6', group: 'gewicht', name: 'Elefant', text: 'Insgesamt 6 Tonnen bewegt, so viel wie ein Elefant wiegt', badge: { icon: 'elefant' }, goal: 6000, metric: 'volumen' },
  { id: 'tonnen_150', group: 'gewicht', name: 'Blauwal', text: 'Insgesamt 150 Tonnen bewegt, so viel wie ein Blauwal wiegt', badge: { icon: 'wal' }, goal: 150000, metric: 'volumen' },
  { id: 'tonnen_7300', group: 'gewicht', name: 'Eiffelturm', text: 'Insgesamt 7.300 Tonnen bewegt, so viel wie das Eisengerüst des Eiffelturms wiegt', badge: { icon: 'eiffelturm' }, goal: 7300000, metric: 'volumen' },
  { id: 'plan_durch', group: 'plaene', name: 'Durchgezogen', text: 'Einen Plan bis in die letzte Woche trainiert, mindestens zweimal pro Woche', badge: { icon: 'flagge' } },
  { id: 'alle_programme', group: 'plaene', name: 'Alles ausprobiert', text: 'Jedes fertige Programm mindestens einmal trainiert', badge: { icon: 'stapel' }, goal: BUILTIN_IDS.size, metric: 'programme' },
  { id: 'eigener_plan', group: 'plaene', name: 'Eigener Plan', text: 'Einen eigenen Plan gebaut', badge: { icon: 'stift' }, keep: true },
  { id: 'zirkel_komplett', group: 'zirkel', name: 'Zirkel komplett', text: 'Einen Zirkel mit allen 4 Runden beendet', badge: { icon: 'zirkel' } },
  { id: 'partner_25', group: 'gemeinsam', name: 'Eingespieltes Team', text: '25 Trainings zusammen mit einem Partner', badge: { text: '25' }, goal: 25, metric: 'partner' },
  { id: 'alle_partner', group: 'gemeinsam', name: 'Mit allen', text: 'Mit jeder Person aus der Gruppe einmal trainiert', badge: { icon: 'gruppe' }, metric: 'partnerAlle', keep: true },
  { id: 'monat_1', group: 'bestenliste', name: 'Monatssieger', text: 'Einen Monat auf Platz 1 bei Trainings oder Aktivität beendet', badge: { icon: 'pokal' }, keep: true },
  { id: 'frueh', group: 'spass', name: 'Frühaufsteher', text: 'Ein Training vor 7 Uhr morgens begonnen', badge: { icon: 'sonne' } },
  { id: 'nacht', group: 'spass', name: 'Nachteule', text: 'Ein Training nach 21 Uhr begonnen', badge: { icon: 'mond' } }
];
export const erfolgById = (id) => ERFOLGE.find((e) => e.id === id);

// ---------- Zusammenfassung älterer Trainings (das Handy lädt nur die letzten 400 Tage) ----------
export const ARCHIV_TAGE = 380;
const leeresArchiv = () => ({ bis: 0, trainings: 0, volume: 0, rekorde: 0, partner: 0, partnerUids: [], planIds: [] });
export function nextArchiv(archiv, sessions, now = Date.now()) {
  const a = { ...leeresArchiv(), ...(archiv || {}) };
  const cut = now - ARCHIV_TAGE * DAY;
  if (cut - a.bis < 7 * DAY) return null;
  const old = sessions.filter((s) => s.startedAt >= a.bis && s.startedAt < cut);
  const pu = new Set(a.partnerUids); const pi = new Set(a.planIds);
  for (const s of old) { if (s.partnerUid) pu.add(s.partnerUid); if (BUILTIN_IDS.has(s.planId)) pi.add(s.planId); }
  return {
    bis: cut, trainings: a.trainings + old.length, volume: a.volume + old.reduce((v, s) => v + (s.volume || 0), 0),
    rekorde: a.rekorde + old.reduce((v, s) => v + (s.prs || []).length, 0), partner: a.partner + old.filter((s) => s.partnerUid || s.partnerName).length,
    partnerUids: [...pu], planIds: [...pi]
  };
}

// ---------- Berechnen ----------
// earned: { id: Zeitpunkt } (null = schon vor dem geladenen Zeitraum erreicht), progress: Stand für die Anzeige
export function computeErfolge({ me, sessions = [], sports = [], handovers = [], plans = [], members = [], boardCache = null, archiv = null, bests = {}, planWeeks = {}, cuts = [], now = Date.now() }) {
  const a = { ...leeresArchiv(), ...(archiv || {}) };
  const list = sessions.filter((s) => s.startedAt >= a.bis && !s.deleted).sort((x, y) => x.startedAt - y.startedAt);
  const earned = {};
  const set = (id, at) => { if (!(id in earned) || (earned[id] !== null && at < earned[id])) earned[id] = at; };
  const crossed = (id, before, after, goal, at) => { if (before < goal && after >= goal) set(id, at); };
  let trainings = a.trainings; let volume = a.volume; let rekorde = a.rekorde; let partner = a.partner;
  for (const n of TRAINING_STUFEN) if (trainings >= n) earned[`training_${n}`] = null;
  if (volume >= 6000) earned.tonnen_6 = null;
  if (volume >= 150000) earned.tonnen_150 = null;
  if (volume >= 7300000) earned.tonnen_7300 = null;
  if (rekorde >= 1) earned.rekord_1 = null;
  if (rekorde >= 25) earned.rekord_25 = null;
  if (partner >= 25) earned.partner_25 = null;
  const planIds = new Set(a.planIds); if (planIds.size >= BUILTIN_IDS.size) earned.alle_programme = null;

  const others = members.filter((m) => m.uid !== me);
  const byFirstName = new Map(others.map((m) => [String(m.name || '').trim().split(/\s+/)[0].toLowerCase(), m.uid]));
  const partnerUids = new Set(a.partnerUids);
  const allPartners = () => others.length > 0 && others.every((m) => partnerUids.has(m.uid));
  if (allPartners()) earned.alle_partner = null;

  let bestBank = bests.bankdruecken?.w || 0; let bestSquat = bests.kniebeuge?.w || 0; let bestKh = 0; let bestPull = 0;
  let run = null;
  for (const s of list) {
    const at = s.startedAt;
    const t0 = trainings; trainings += 1;
    for (const n of TRAINING_STUFEN) crossed(`training_${n}`, t0, trainings, n, at);
    const v0 = volume; volume += s.volume || 0;
    crossed('tonnen_6', v0, volume, 6000, at); crossed('tonnen_150', v0, volume, 150000, at); crossed('tonnen_7300', v0, volume, 7300000, at);
    const prs = (s.prs || []).length; const r0 = rekorde; rekorde += prs;
    crossed('rekord_1', r0, rekorde, 1, at); crossed('rekord_25', r0, rekorde, 25, at);
    if (prs >= 3) set('rekord_3', at);
    if (s.partnerUid || s.partnerName) { const p0 = partner; partner += 1; crossed('partner_25', p0, partner, 25, at); }
    const pUid = s.partnerUid || (s.partnerName ? byFirstName.get(String(s.partnerName).trim().split(/\s+/)[0].toLowerCase()) : null);
    if (pUid) { const had = allPartners(); partnerUids.add(pUid); if (!had && allPartners()) set('alle_partner', at); }
    if (s.mode === 'zirkel' && (s.roundsDone || 0) >= 4) set('zirkel_komplett', at);
    if (BUILTIN_IDS.has(s.planId)) { const n0 = planIds.size; planIds.add(s.planId); if (n0 < BUILTIN_IDS.size && planIds.size >= BUILTIN_IDS.size) set('alle_programme', at); }
    for (const e of s.exercises || []) {
      const ex = exById(e.ex);
      if (!ex) continue;
      const work = workOf(e).filter((x) => (x.r || 0) >= 1);
      if (!work.length) continue;
      const maxW = Math.max(...work.map((x) => Number(x.w) || 0));
      if (e.ex === 'bankdruecken') { bestBank = Math.max(bestBank, maxW); if (maxW >= 80) set('bank_80', at); if (maxW >= 100) set('bank_100', at); }
      if (e.ex === 'kniebeuge') { bestSquat = Math.max(bestSquat, maxW); if (maxW >= 100) set('kniebeuge_100', at); }
      if (ex.equipment === 'kurzhantel') { bestKh = Math.max(bestKh, maxW); if (maxW >= 40) set('kh_40', at); }
      if ((e.ex === 'klimmzuege' || e.ex === 'chinups') && e.assist !== 'band') {
        const maxR = Math.max(...work.map((x) => x.r || 0));
        bestPull = Math.max(bestPull, maxR);
        set('klimmzug_frei', at);
        if (maxR >= 10) set('klimmzug_10', at);
      }
    }
    for (const st of s.stations || []) {
      const ex = exById(st.ex);
      if (ex && ex.equipment === 'kurzhantel' && (Number(st.w) || 0) > 0) { bestKh = Math.max(bestKh, Number(st.w)); if (st.w >= 40) set('kh_40', at); }
    }
    const h = new Date(at).getHours();
    if (h >= 4 && h < 7) set('frueh', at);
    if (h >= 21 || h < 4) set('nacht', at);
    // Plan durchgezogen: zusammenhängende Trainings eines Plans bis in die letzte Woche, im Schnitt mindestens zweimal pro Woche
    const weeks = planWeeks[s.planId];
    if (weeks) {
      const restarted = run && cuts.some((c) => c > run.last && c <= at);
      if (run && !restarted && run.planId === s.planId && at - run.last < 21 * DAY) { run.last = at; run.n += 1; }
      else run = { planId: s.planId, from: at, last: at, n: 1 };
      if (at - run.from >= (weeks - 1) * 7 * DAY && run.n >= weeks * 2) set('plan_durch', at);
    }
  }

  // Eigener Plan gebaut (keine Einzeltage)
  const own = plans.filter((p) => p.ownerUid === me && p.kind !== 'single');
  if (own.length) set('eigener_plan', Math.min(...own.map((p) => p.updatedAt || now)));

  // Monatssieger: abgeschlossener Vormonat, solange die Bestenliste ihn noch ganz enthält
  const cache = boardCache && boardCache.uid === me ? boardCache : null;
  if (cache && others.length) {
    const d = new Date(now);
    const from = new Date(d.getFullYear(), d.getMonth() - 1, 1).getTime();
    const to = new Date(d.getFullYear(), d.getMonth(), 1).getTime();
    if ((cache.syncedAt || 0) >= to && from >= (cache.syncedAt || 0) - 41 * DAY) {
      const val = (ss, sp) => ({ n: ss.filter((s) => s.startedAt >= from && s.startedAt < to).length, a: activeSec(ss, sp, from, to) });
      // Wie in der Bestenliste: Partner-Übergaben zählen schon für die Person, für die sie erfasst wurden
      const lists = { [me]: { sessions: sessions.filter((s) => !s.deleted), sports, handovers } };
      for (const m of others) lists[m.uid] = splitSessions((cache.people[m.uid] && cache.people[m.uid].items) || []);
      const all = withHandovers(lists);
      const mine = val(all[me].sessions, all[me].sports);
      const rest = others.map((m) => val(all[m.uid].sessions, all[m.uid].sports));
      const top = (k) => mine[k] > 0 && rest.every((o) => o[k] <= mine[k]);
      if (top('n') || top('a')) set('monat_1', to - 1);
    }
  }

  const progress = {
    trainings, volumen: volume, rekorde, partner, programme: [...planIds].filter((id) => BUILTIN_IDS.has(id)).length,
    partnerAlle: others.filter((m) => partnerUids.has(m.uid)).length, partnerAlleGoal: others.length,
    bank: bestBank, kniebeuge: bestSquat, kh: bestKh, klimmzug: bestPull
  };
  return { earned, progress };
}

// Gespeichertes und neu Berechnetes zusammenführen.
// Was die geladenen Daten nicht mehr zeigen, bleibt nur, wenn es älter als der geladene Zeitraum ist,
// in den letzten 2 Tagen auf einem anderen Handy dazukam oder zu den Erfolgen gehört, die immer bleiben.
export function mergeErfolge(stored, earned, { now = Date.now(), windowStart = 0 } = {}) {
  const old = new Map((stored || []).map((e) => [e.id, e.at]));
  const out = [];
  for (const def of ERFOLGE) {
    const id = def.id;
    const had = old.has(id);
    if (id in earned) {
      let at = earned[id];
      if (def.keep && had) at = old.get(id);
      else if (at === null || (had && old.get(id) < windowStart)) at = had ? old.get(id) : windowStart || now;
      out.push({ id, at });
    } else if (had && (def.keep || old.get(id) < windowStart || old.get(id) > now - 2 * DAY)) {
      out.push({ id, at: old.get(id) });
    }
  }
  return out.sort((x, y) => x.at - y.at || x.id.localeCompare(y.id));
}
export const sameErfolge = (a, b) => JSON.stringify(a || null) === JSON.stringify(b || null);

// Stand für die Anzeige: aktueller Wert und Ziel
export function progressOf(def, progress) {
  if (!def.metric || !progress) return null;
  if (def.metric === 'partnerAlle') return progress.partnerAlleGoal ? { cur: progress.partnerAlle, goal: progress.partnerAlleGoal } : null;
  const cur = progress[def.metric];
  if (cur === undefined) return null;
  return { cur, goal: def.goal };
}
