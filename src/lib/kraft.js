// Kraftverhältnisse: geschätztes Maximalgewicht (bester Satz der letzten 12 Wochen) von Übungspaaren,
// verglichen mit üblichen Bereichen aus dem Kraftsport. Zeigt mögliche Schwachstellen.
// Richtwerte: Rudern etwa so viel wie Bankdrücken (Faustregel, mittleres Niveau etwa 87 %),
// Bankdrücken 60–85 % der Kniebeuge, Kreuzheben 110–130 % der Kniebeuge, Schulterdrücken 55–75 % vom Bankdrücken,
// Beinbeuger mindestens 60 % vom Beinstrecker.
import { exById } from '../data/exercises.js';
import { workOf, e1rm } from './calc.js';

const DAY = 24 * 3600 * 1000;
export const KRAFT_TAGE = 84;
const TOL = 0.05; // kleine Abweichungen sind Messrauschen

export const STRENGTH_PAIRS = [
  {
    id: 'brust_ruecken', name: 'Brust und Rücken', base: { ex: 'bankdruecken', name: 'Brust' }, other: { ex: 'lh_rudern', name: 'Rücken' }, lo: 0.85, hi: 1.0,
    tipOther: 'Mehr Ziehen, z. B. Rudern vorgebeugt, Rudern an der Maschine und Face Pulls.',
    tipBase: 'Mehr Drücken für die Brust, z. B. Bankdrücken, Schrägbankdrücken und Liegestütze.'
  },
  {
    id: 'brust_schulter', name: 'Brust und Schultern', base: { ex: 'bankdruecken', name: 'Brust' }, other: { ex: 'lh_schulterdruecken', name: 'Schultern' }, lo: 0.55, hi: 0.75,
    tipOther: 'Mehr Schulterdrücken, z. B. stehend mit der Langhantel oder an der Schulterpresse.',
    tipBase: 'Mehr Drücken für die Brust, z. B. Bankdrücken und Schrägbankdrücken.'
  },
  {
    id: 'oben_unten', name: 'Oberkörper und Beine', base: { ex: 'kniebeuge', name: 'Beine' }, other: { ex: 'bankdruecken', name: 'Oberkörper' }, lo: 0.6, hi: 0.85,
    tipOther: 'Mehr Drücken im Oberkörper, z. B. Bankdrücken und Schulterdrücken.',
    tipBase: 'Mehr für die Beine, z. B. Kniebeugen und Beinpresse.'
  },
  {
    id: 'kniebeuge_kreuzheben', name: 'Kniebeuge und Kreuzheben', base: { ex: 'kniebeuge', name: 'Beinvorderseite' }, other: { ex: 'kreuzheben', name: 'Hintere Kette' }, lo: 1.1, hi: 1.3,
    tipOther: 'Mehr für Rücken, Gesäß und Beinrückseite, z. B. Kreuzheben, Rumänisches Kreuzheben und Hip Thrust.',
    tipBase: 'Mehr Kniebeugen und Beinpresse für die Beinvorderseite.'
  },
  {
    id: 'beinstrecker_beinbeuger', name: 'Beinstrecker und Beinbeuger', base: { ex: 'beinstrecker', name: 'Beinvorderseite' }, other: { ex: 'beinbeuger', name: 'Beinrückseite' }, lo: 0.6, hi: null, machine: true,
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

export function strengthReport(sessions = [], { now = Date.now(), days = KRAFT_TAGE } = {}) {
  const from = now - days * DAY;
  const pairs = STRENGTH_PAIRS.map((p) => {
    const a = bestE1rm(p.base.ex, sessions, from);
    const b = bestE1rm(p.other.ex, sessions, from);
    const missing = [!a ? p.base.ex : null, !b ? p.other.ex : null].filter(Boolean);
    if (missing.length) return { ...p, status: 'fehlt', missing, a, b };
    const ratio = b.value / a.value;
    let weak = null; let near = null;
    if (ratio < p.lo - TOL) weak = { side: 'other', name: p.other.name, tip: p.tipOther };
    else if (p.hi !== null && ratio > p.hi + TOL) weak = { side: 'base', name: p.base.name, tip: p.tipBase };
    else if (ratio < p.lo) near = 'unter';
    else if (p.hi !== null && ratio > p.hi) near = 'ueber';
    return { ...p, status: weak ? 'schwach' : near ? 'knapp' : 'gut', near, a, b, ratio, weak };
  });
  return { days, pairs, weak: [...new Set(pairs.filter((p) => p.weak).map((p) => p.weak.name))] };
}
export const exName = (id) => exById(id)?.name || id;
