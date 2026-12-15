// Dysbalancen: Sätze der letzten 4 Wochen je Seite eines Muskelpaars, Kraftentwicklung, links gegen rechts,
// dazu Ausgleichsübungen und schonende Alternativen.
import { EXERCISES, exById, exType } from '../data/exercises.js';
import { exLoads } from '../data/pain.js';
import { workOf, bestOfSets, e1rm } from './calc.js';

const DAY = 24 * 3600 * 1000;
const CAT = {
  Brust: 'druck', 'Obere Brust': 'druck', 'Vordere Schulter': 'druck', Schultern: 'druck', Trizeps: 'trizeps',
  Latissimus: 'zug', 'Oberer Rücken': 'zug', 'Rücken': 'zug', 'Hintere Schulter': 'zug', Bizeps: 'bizeps',
  'Oberschenkel vorne': 'vorne', Oberschenkel: 'vorne', 'Oberschenkel innen': 'vorne', Beinbeuger: 'hinten', 'Gesäß': 'hinten',
  Bauch: 'bauch', 'Gerader Bauch': 'bauch', 'Seitliche Bauchmuskeln': 'bauch', 'Seitlicher Bauch': 'bauch', Rumpf: 'bauch',
  'Unterer Rücken': 'ruecken_unten'
};
// Hüftbeugen zählt für die Beinrückseite und halb für den unteren Rücken
const OVERRIDE = {
  kreuzheben: { zug: 1, hinten: 1, ruecken_unten: 0.5 },
  rdl_lh: { hinten: 1, ruecken_unten: 0.5 },
  rdl_kh: { hinten: 1, ruecken_unten: 0.5 },
  kb_swing: { hinten: 1, ruecken_unten: 0.5 }
};
// Anteil einer Übung je Kategorie: Hauptmuskel voll, Arme und unterer Rücken als Nebenmuskel halb
export function balanceWeights(ex) {
  if (!ex) return {};
  if (OVERRIDE[ex.id]) return OVERRIDE[ex.id];
  const out = {};
  const [main, ...rest] = ex.muscles || [];
  if (CAT[main]) out[CAT[main]] = 1;
  for (const m of rest) {
    const c = CAT[m];
    if ((c === 'bizeps' || c === 'trizeps' || c === 'ruecken_unten') && !out[c]) out[c] = 0.5;
  }
  return out;
}

export const PAIRS = [
  { id: 'druck_zug', name: 'Drücken und Ziehen', a: { id: 'druck', name: 'Drücken', cats: ['druck', 'trizeps'] }, b: { id: 'zug', name: 'Ziehen', cats: ['zug', 'bizeps'] } },
  { id: 'beine', name: 'Beinvorderseite und Beinrückseite', a: { id: 'vorne', name: 'Vorderseite', cats: ['vorne'] }, b: { id: 'hinten', name: 'Rückseite', cats: ['hinten'] } },
  { id: 'arme', name: 'Bizeps und Trizeps', a: { id: 'bizeps', name: 'Bizeps', cats: ['bizeps'] }, b: { id: 'trizeps', name: 'Trizeps', cats: ['trizeps'] } },
  { id: 'rumpf', name: 'Bauch und unterer Rücken', a: { id: 'bauch', name: 'Bauch', cats: ['bauch'] }, b: { id: 'ruecken_unten', name: 'Unterer Rücken', cats: ['ruecken_unten'] } }
];
const sideWeight = (w, side) => Math.max(0, ...side.cats.map((c) => w[c] || 0));

export const MIN_SETS = 8; // weniger Sätze im Paar: zu wenig Daten
export const LR_FLAG = 10; // ab 10 % Unterschied links/rechts

export function balanceReport(sessions = [], { now = Date.now(), days = 28 } = {}) {
  const from = now - days * DAY;
  const S = sessions.filter((s) => s.startedAt >= from).sort((a, b) => a.startedAt - b.startedAt);
  const sets = {}; const scores = {}; const lr = {};
  const add = (ex, n) => {
    const w = balanceWeights(ex);
    for (const p of PAIRS) for (const side of [p.a, p.b]) { const f = sideWeight(w, side); if (f) sets[side.id] = (sets[side.id] || 0) + f * n; }
  };
  for (const s of S) {
    for (const e of s.exercises || []) {
      const ex = exById(e.ex);
      if (!ex) continue;
      const work = workOf(e).filter((x) => (x.r || 0) > 0);
      if (!work.length) continue;
      add(ex, work.length);
      if (exType(ex) === 'weight') {
        const b = bestOfSets(ex, work);
        if (b && b.w > 0) (scores[e.ex] = scores[e.ex] || []).push(e1rm(b.w, b.r));
      }
      if (ex.perSide) {
        for (const x of work) {
          if (!(x.rL > 0) || !(x.rR > 0)) continue;
          const o = (lr[e.ex] = lr[e.ex] || { ex: e.ex, l: 0, r: 0, sets: 0 });
          o.l += x.rL; o.r += x.rR; o.sets += 1;
        }
      }
    }
    if (s.mode === 'zirkel' && s.roundsDone > 0) for (const st of s.stations || []) { const ex = exById(st.ex); if (ex) add(ex, s.roundsDone); }
  }
  // Kraftentwicklung je Seite: Schnitt der Übungen mit dieser Seite als Hauptziel (erste gegen letzte Einheit)
  const mainCats = (id) => { const w = balanceWeights(exById(id)); return Object.keys(w).filter((c) => w[c] === 1); };
  const trend = (side) => {
    const pcts = Object.entries(scores).filter(([id, list]) => list.length >= 2 && mainCats(id).some((c) => side.cats.includes(c)))
      .map(([, list]) => ((list[list.length - 1] - list[0]) / list[0]) * 100);
    return pcts.length ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length) : null;
  };
  const pairs = PAIRS.map((p) => {
    const a = Math.round((sets[p.a.id] || 0) * 10) / 10; const b = Math.round((sets[p.b.id] || 0) * 10) / 10;
    const total = a + b;
    const ratio = total ? Math.min(a, b) / Math.max(a, b) : 0;
    const status = total < MIN_SETS ? 'wenig' : ratio >= 0.85 ? 'gut' : ratio >= 0.7 ? 'leicht' : 'stark';
    const weak = a < b ? p.a : p.b;
    return { ...p, setsA: a, setsB: b, ratio, status, weak: status === 'gut' || status === 'wenig' ? null : weak, trendA: trend(p.a), trendB: trend(p.b) };
  });
  const sides = Object.values(lr).filter((o) => o.sets >= 2).map((o) => {
    const diff = Math.round((Math.abs(o.l - o.r) / Math.max(o.l, o.r)) * 100);
    return { ...o, diff, weak: o.l === o.r ? null : o.l < o.r ? 'links' : 'rechts', flag: diff >= LR_FLAG };
  }).sort((a, b) => b.diff - a.diff);
  return { days, sessions: S.length, pairs, sides };
}

// Ausgleichsübungen je schwächerer Seite, in dieser Reihenfolge bevorzugt
const FIX = {
  druck: ['liegestuetze', 'kh_bankdruecken', 'schulterpresse', 'trizeps_seil'],
  zug: ['face_pulls', 'rudermaschine', 'kh_rudern', 'latzug_breit', 'band_pull_aparts'],
  vorne: ['beinstrecker', 'goblet_squat', 'beinpresse', 'split_squat'],
  hinten: ['beinbeuger', 'hip_thrust', 'rdl_kh', 'kickbacks'],
  bizeps: ['hammercurls', 'kh_curls', 'bizepsmaschine'],
  trizeps: ['trizeps_seil', 'kh_french_press', 'bankdips'],
  bauch: ['plank', 'seitstuetz', 'crunches', 'beinheben'],
  ruecken_unten: ['bird_dog', 'superman', 'rdl_kh', 'kb_swing']
};
// Kraft-Schwachstellen aus den Kraftverhältnissen (lib/kraft.js) haben Vorrang
const STRENGTH_FIX = {
  'Rücken': ['rudermaschine', 'face_pulls', 'kh_rudern', 'latzug_breit'],
  Brust: ['kh_bankdruecken', 'liegestuetze', 'butterfly'],
  Schultern: ['schulterpresse', 'kh_schulterdruecken', 'seitheben'],
  'Oberkörper': ['kh_bankdruecken', 'schulterpresse', 'liegestuetze'],
  Beine: ['beinpresse', 'goblet_squat', 'beinstrecker'],
  Beinvorderseite: ['beinpresse', 'beinstrecker', 'goblet_squat'],
  'Hintere Kette': ['rdl_kh', 'hip_thrust', 'beinbeuger'],
  'Beinrückseite': ['beinbeuger', 'rdl_kh', 'hip_thrust']
};
const BASICS = ['face_pulls', 'rudermaschine', 'hip_thrust', 'beinbeuger', 'bird_dog', 'plank', 'seitstuetz', 'band_pull_aparts'];
export function ausgleichTarget(exId, sets = 2) {
  const t = exType(exById(exId));
  return t === 'time' ? { ex: exId, sets, min: 30, max: 45, rest: 45 } : { ex: exId, sets, min: 10, max: 15, rest: 60 };
}
// Vorschläge: pro unausgeglichenem Paar (stärkstes zuerst) eine bzw. mehrere Übungen für die schwächere Seite;
// nie etwas, das einen schmerzenden Bereich belastet
// Reihenfolge: deutliche vor leichten Unterschieden, große Muskelgruppen vor den Armen
const PRIORITY = { druck_zug: 0, beine: 1, rumpf: 2, arme: 3 };
export function ausgleichPicks(report, { avoid = [], exclude = [], max = 3, perPair = 1, sides = false, fill = false, strength = [] } = {}) {
  const ok = (id) => exById(id) && !exclude.includes(id) && !exLoads(id).some((a) => avoid.includes(a));
  const out = [];
  const push = (ex, why) => { if (out.length < max && ok(ex) && !out.some((o) => o.ex === ex)) { out.push({ ex, why }); return true; } return false; };
  const weak = report.pairs.filter((p) => p.weak).sort((a, b) => (a.status === b.status ? 0 : a.status === 'stark' ? -1 : 1) || PRIORITY[a.id] - PRIORITY[b.id]);
  // Pro Runde höchstens eine neue Übung je Kraft-Schwachstelle und je Paar; Kraft-Schwachstellen zuerst
  const strengthRound = () => { for (const name of strength) for (const id of STRENGTH_FIX[name] || []) if (push(id, `Kraft: ${name} im Verhältnis schwächer`)) break; };
  const round = () => { for (const p of weak) for (const id of FIX[p.weak.id]) if (push(id, `${p.weak.name} kommt zu kurz`)) break; };
  strengthRound();
  round();
  if (sides) for (const x of report.sides.filter((o) => o.flag).slice(0, 2)) push(x.ex, `${x.weak === 'links' ? 'Links' : 'Rechts'} schwächer: mit dieser Seite beginnen`);
  for (let k = 1; k < perPair; k++) { strengthRound(); round(); }
  if (fill) for (const id of BASICS) push(id, 'Für Haltung und Rumpf');
  return out;
}

// Schonende Alternativen: ähnliche Übung, die die schmerzenden Bereiche nicht belastet
export function alternativesFor(exId, avoid = [], { exclude = [], max = 3 } = {}) {
  const ex = exById(exId);
  if (!ex) return [];
  const w = balanceWeights(ex);
  const mainCat = Object.keys(w).find((c) => w[c] === 1);
  const scored = EXERCISES.filter((x) => x.id !== exId && !exclude.includes(x.id) && x.group !== 'ganzkoerper' && !exLoads(x.id).some((a) => avoid.includes(a)))
    .map((x) => {
      const xw = balanceWeights(x);
      const score = (x.muscles?.[0] === ex.muscles?.[0] ? 3 : 0) + (mainCat && xw[mainCat] === 1 ? 2 : 0) + (x.group === ex.group ? 1 : 0) + (exType(x) === exType(ex) ? 0.5 : 0);
      return { x, score };
    })
    .sort((a, b) => b.score - a.score || a.x.name.localeCompare(b.x.name, 'de'));
  // Gibt es keine ähnliche Übung, die schont: wenigstens etwas aus derselben Körperregion
  const good = scored.filter((o) => o.score >= 2);
  return (good.length ? good : scored.filter((o) => o.score >= 1)).slice(0, max).map((o) => o.x.id);
}
