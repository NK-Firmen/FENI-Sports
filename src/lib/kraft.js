// Kraftverhältnisse: geschätztes Maximalgewicht (bester Satz der letzten 12 Wochen) von Übungspaaren,
// verglichen mit üblichen Bereichen aus dem Kraftsport. Zeigt mögliche Schwachstellen.
//
// Richtwerte (Verhältnis zur Bezugsübung):
// - Langhantel: Rudern etwa so viel wie Bankdrücken (Faustregel, mittleres Niveau etwa 87 %),
//   Bankdrücken 60–85 % der Kniebeuge, Kreuzheben 110–130 % der Kniebeuge, Schulterdrücken 55–75 % vom Bankdrücken,
//   Beinbeuger mindestens 60 % vom Beinstrecker.
// - Ersatzübungen: abgeleitet aus Durchschnittswerten (mittleres Niveau) einer großen Sammlung von Kraftwerten,
//   für Männer und Frauen; der Bereich deckt beide ab, bei Maschinen mit mehr Spielraum.
//   Bankdrücken: Männer 98 kg, Frauen 51 kg. Latzug 82/46 kg, Latzug eng 90/50 kg, Maschinenrudern 101/53 kg
//   (Kabelrudern 86/47 kg), Kurzhantel-Rudern je Hantel 43/21 kg, Schulterpresse 77/34 kg,
//   Kurzhantel-Schulterdrücken je Hantel 30–32/15–17 kg.
import { exById } from '../data/exercises.js';
import { workOf, e1rm } from './calc.js';

const DAY = 24 * 3600 * 1000;
export const KRAFT_TAGE = 84;
const TOL = 0.05; // kleine Abweichungen sind Messrauschen

export const STRENGTH_PAIRS = [
  {
    id: 'brust_ruecken', name: 'Brust und Rücken', base: { ex: 'bankdruecken', name: 'Brust' }, other: { name: 'Rücken' },
    options: [
      { ex: 'lh_rudern', lo: 0.85, hi: 1.0 },
      { ex: 'latzug_breit', lo: 0.75, hi: 1.0, machine: true },
      { ex: 'latzug_eng', lo: 0.8, hi: 1.1, machine: true },
      { ex: 'rudermaschine', lo: 0.8, hi: 1.15, machine: true },
      { ex: 'kh_rudern', lo: 0.35, hi: 0.5, perDumbbell: true }
    ],
    tipOther: 'Mehr Ziehen, z. B. Rudern an der Maschine, Latzug und Face Pulls.',
    tipBase: 'Mehr Drücken für die Brust, z. B. Bankdrücken, Schrägbankdrücken und Liegestütze.'
  },
  {
    id: 'brust_schulter', name: 'Brust und Schultern', base: { ex: 'bankdruecken', name: 'Brust' }, other: { name: 'Schultern' },
    options: [
      { ex: 'lh_schulterdruecken', lo: 0.55, hi: 0.75 },
      { ex: 'schulterpresse', lo: 0.55, hi: 0.9, machine: true },
      { ex: 'kh_schulterdruecken', lo: 0.25, hi: 0.4, perDumbbell: true }
    ],
    tipOther: 'Mehr Schulterdrücken, z. B. an der Schulterpresse oder mit Kurzhanteln.',
    tipBase: 'Mehr Drücken für die Brust, z. B. Bankdrücken und Schrägbankdrücken.'
  },
  {
    id: 'oben_unten', name: 'Oberkörper und Beine', base: { ex: 'kniebeuge', name: 'Beine' }, other: { name: 'Oberkörper' },
    options: [{ ex: 'bankdruecken', lo: 0.6, hi: 0.85 }],
    tipOther: 'Mehr Drücken im Oberkörper, z. B. Bankdrücken und Schulterdrücken.',
    tipBase: 'Mehr für die Beine, z. B. Kniebeugen und Beinpresse.'
  },
  {
    id: 'kniebeuge_kreuzheben', name: 'Kniebeuge und Kreuzheben', base: { ex: 'kniebeuge', name: 'Beinvorderseite' }, other: { name: 'Hintere Kette' },
    options: [{ ex: 'kreuzheben', lo: 1.1, hi: 1.3 }],
    tipOther: 'Mehr für Rücken, Gesäß und Beinrückseite, z. B. Kreuzheben, Rumänisches Kreuzheben und Hip Thrust.',
    tipBase: 'Mehr Kniebeugen und Beinpresse für die Beinvorderseite.'
  },
  {
    id: 'beinstrecker_beinbeuger', name: 'Beinstrecker und Beinbeuger', base: { ex: 'beinstrecker', name: 'Beinvorderseite' }, other: { name: 'Beinrückseite' },
    options: [{ ex: 'beinbeuger', lo: 0.6, hi: null, machine: true }],
    tipOther: 'Mehr Beinbeuger und Rumänisches Kreuzheben.',
    tipBase: ''
  }
];

// Bester geschätzter Wert je Übung im Zeitraum
export function bestE1rm(exId, sessions, from) {
  let best = null;
  for (const s of sessions) {
    if (s.startedAt < from) continue;
    const e = (s.exercises || []).find((x) => x.ex === exId);
    if (!e) continue;
    for (const x of workOf(e)) {
      if (!(x.w > 0) || !(x.r >= 1)) continue;
      const v = e1rm(x.w, x.r);
      if (!best || v > best.value) best = { value: v, w: x.w, r: x.r, at: s.startedAt };
    }
  }
  return best;
}

// Einordnung eines Verhältnisses: deutlich unter/über, knapp unter/über oder im Bereich
function grade(ratio, lo, hi) {
  if (ratio < lo - TOL) return 'unter';
  if (hi !== null && ratio > hi + TOL) return 'ueber';
  if (ratio < lo) return 'knapp-unter';
  if (hi !== null && ratio > hi) return 'knapp-ueber';
  return 'gut';
}

export function strengthReport(sessions = [], { now = Date.now(), days = KRAFT_TAGE } = {}) {
  const from = now - days * DAY;
  const pairs = STRENGTH_PAIRS.map((p) => {
    const a = bestE1rm(p.base.ex, sessions, from);
    const items = p.options.map((o) => ({ ...o, b: bestE1rm(o.ex, sessions, from) })).filter((o) => o.b);
    if (!a || !items.length) return { ...p, status: 'fehlt', a, items: [], missingBase: !a, missingOther: !items.length };
    for (const it of items) { it.ratio = it.b.value / a.value; it.grade = grade(it.ratio, it.lo, it.hi); }
    // Schwachstelle erst, wenn die Mehrheit der verglichenen Übungen deutlich daneben liegt
    const n = items.length;
    const below = items.filter((it) => it.grade === 'unter').length;
    const above = items.filter((it) => it.grade === 'ueber').length;
    // Nur eine Maschine als Ersatzübung gemessen: Maschinen unterscheiden sich stark, deshalb nur ein Hinweis
    const machineOnly = p.options.length > 1 && n === 1 && !!items[0].machine;
    let weak = null;
    if (!machineOnly && below > n / 2) weak = { side: 'other', name: p.other.name, tip: p.tipOther };
    else if (!machineOnly && above > n / 2) weak = { side: 'base', name: p.base.name, tip: p.tipBase };
    const low = items.some((it) => it.grade === 'unter' || it.grade === 'knapp-unter');
    const high = items.some((it) => it.grade === 'ueber' || it.grade === 'knapp-ueber');
    const near = weak ? null : low && high ? 'gemischt' : low ? 'unter' : high ? 'ueber' : null;
    return { ...p, status: weak ? 'schwach' : near ? 'knapp' : 'gut', near, a, items, weak, machineOnly: machineOnly && (below + above) > 0 };
  });
  return { days, pairs, weak: [...new Set(pairs.filter((p) => p.weak).map((p) => p.weak.name))] };
}
export const exName = (id) => exById(id)?.name || id;
