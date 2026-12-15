// Jahresrückblick: das Jahr in Zahlen, nur aus den eigenen Trainings und dem eingetragenen Sport
import { exById, exType } from '../data/exercises.js';
import { workOf, bestOfSets, e1rm, activeSec } from './calc.js';

export const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const WOCHENTAGE = ['sonntags', 'montags', 'dienstags', 'mittwochs', 'donnerstags', 'freitags', 'samstags'];
const ZEITEN = [
  { id: 'frueh', label: 'früh morgens', test: (h) => h >= 4 && h < 8 },
  { id: 'vormittag', label: 'vormittags', test: (h) => h >= 8 && h < 12 },
  { id: 'mittag', label: 'mittags', test: (h) => h >= 12 && h < 15 },
  { id: 'nachmittag', label: 'nachmittags', test: (h) => h >= 15 && h < 18 },
  { id: 'abend', label: 'abends', test: (h) => h >= 18 && h < 22 },
  { id: 'nacht', label: 'spät abends', test: () => true }
];
const top = (obj) => Object.entries(obj).sort((a, b) => b[1] - a[1]);

// Jahr, das gerade gezeigt wird: im Januar noch das letzte, sonst das laufende
export const reviewYear = (now = Date.now()) => { const d = new Date(now); return d.getMonth() === 0 ? d.getFullYear() - 1 : d.getFullYear(); };
// Hinweis auf der Startseite: vom 15. Dezember bis Ende Januar
export function reviewSeason(now = Date.now()) {
  const d = new Date(now);
  if (d.getMonth() === 11 && d.getDate() >= 15) return d.getFullYear();
  if (d.getMonth() === 0) return d.getFullYear() - 1;
  return null;
}
export function yearsWithData(sessions, sports) {
  return [...new Set([...sessions, ...sports].map((s) => new Date(s.startedAt).getFullYear()))].sort((a, b) => b - a);
}

export function yearReview(year, sessions = [], sports = [], erfolge = []) {
  const from = new Date(year, 0, 1).getTime();
  const to = new Date(year + 1, 0, 1).getTime();
  const S = sessions.filter((s) => s.startedAt >= from && s.startedAt < to).sort((a, b) => a.startedAt - b.startedAt);
  const P = sports.filter((s) => s.startedAt >= from && s.startedAt < to);
  if (!S.length && !P.length) return null;

  const months = Array(12).fill(0);
  S.forEach((s) => { months[new Date(s.startedAt).getMonth()] += 1; });
  const bestMonth = months.indexOf(Math.max(...months));

  const exCount = {};
  for (const s of S) {
    const ids = new Set([...(s.exercises || []).map((e) => e.ex), ...(s.stations || []).map((x) => x.ex)]);
    ids.forEach((id) => { if (exById(id)) exCount[id] = (exCount[id] || 0) + 1; });
  }
  const favorites = top(exCount).slice(0, 3).map(([ex, n]) => ({ ex, n }));

  // Größter Fortschritt: Gewichtsübungen mit mindestens 3 Einheiten, erste gegen letzte Einheit (über das geschätzte Maximalgewicht)
  const per = {};
  for (const s of S) {
    for (const e of s.exercises || []) {
      const ex = exById(e.ex);
      if (!ex || exType(ex) !== 'weight') continue;
      const b = bestOfSets(ex, workOf(e));
      if (!b || !(b.w > 0)) continue;
      const score = e1rm(b.w, b.r);
      if (!per[e.ex]) per[e.ex] = { ex: e.ex, first: b, firstScore: score, last: b, lastScore: score, n: 1 };
      else { per[e.ex].last = b; per[e.ex].lastScore = score; per[e.ex].n += 1; }
    }
  }
  const gains = Object.values(per).filter((x) => x.n >= 3 && x.firstScore > 0)
    .map((x) => ({ ...x, pct: Math.round(((x.lastScore - x.firstScore) / x.firstScore) * 100) }))
    .sort((a, b) => b.pct - a.pct);

  const partners = {};
  S.forEach((s) => { const n = String(s.partnerName || '').trim().split(/\s+/)[0]; if (n) partners[n] = (partners[n] || 0) + 1; });
  const topPartner = top(partners)[0];

  const times = {}; const days = {};
  S.forEach((s) => {
    const d = new Date(s.startedAt);
    const z = ZEITEN.find((x) => x.test(d.getHours()));
    times[z.label] = (times[z.label] || 0) + 1;
    days[WOCHENTAGE[d.getDay()]] = (days[WOCHENTAGE[d.getDay()]] || 0) + 1;
  });

  const sportMin = {};
  P.forEach((s) => { sportMin[s.name || 'Sport'] = (sportMin[s.name || 'Sport'] || 0) + Math.round((s.durationSec || 0) / 60); });

  return {
    year,
    trainings: S.length,
    circuits: S.filter((s) => s.mode === 'zirkel').length,
    trainSec: activeSec(S, [], from, to),
    sportSec: P.reduce((v, s) => v + (s.durationSec || 0), 0),
    volume: S.reduce((v, s) => v + (s.volume || 0), 0),
    sets: S.reduce((v, s) => v + (s.setCount || 0), 0),
    records: S.reduce((v, s) => v + (s.prs || []).length, 0),
    months, bestMonth: S.length ? bestMonth : null,
    favorites, gain: gains[0] && gains[0].pct > 0 ? gains[0] : null,
    partner: topPartner ? { name: topPartner[0], n: topPartner[1] } : null,
    time: top(times)[0] ? top(times)[0][0] : null,
    day: top(days)[0] ? top(days)[0][0] : null,
    sports: top(sportMin).slice(0, 3).map(([name, min]) => ({ name, min })),
    erfolge: (erfolge || []).filter((e) => e.at >= from && e.at < to)
  };
}
