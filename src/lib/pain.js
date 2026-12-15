// Schmerzen: Stand je Bereich und Seite aus den Einträgen der Schmerzkarte
import { exLoads, LEVEL_WARN, STALE_DAYS, NOT_BETTER_DAYS } from '../data/pain.js';

const DAY = 24 * 3600 * 1000;
export const painKey = (e) => `${e.area}:${e.side || ''}`;

// Für jeden Bereich: letzter Eintrag, Beginn der aktuellen Phase, ob aktuell, ob abklären
export function painStatus(entries = [], now = Date.now()) {
  const groups = new Map();
  for (const e of [...entries].sort((a, b) => a.at - b.at)) {
    const k = painKey(e);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(e);
  }
  const out = [];
  for (const [key, list] of groups) {
    const latest = list[list.length - 1];
    let k = list.length - 1;
    while (k > 0 && list[k - 1].level > 0) k -= 1;
    const first = latest.level > 0 ? list[k] : null;
    const active = latest.level > 0 && now - latest.at <= STALE_DAYS * DAY;
    const flags = latest.flags || [];
    const notBetter = !!(active && first && now - first.at >= NOT_BETTER_DAYS * DAY && latest.level >= first.level);
    const warn = active && (flags.length > 0 || latest.level >= LEVEL_WARN || notBetter);
    out.push({
      key, area: latest.area, side: latest.side || '', latest, first, list, active, stale: latest.level > 0 && !active,
      warn, notBetter, flags, days: first ? Math.floor((now - first.at) / DAY) : 0
    });
  }
  return out.sort((a, b) => (Number(b.active) - Number(a.active)) || (b.latest.level - a.latest.level) || (b.latest.at - a.latest.at));
}
export const activePains = (entries, now) => painStatus(entries, now).filter((p) => p.active);
// Aktive Schmerzen, die eine Übung belastet
export function painHits(exId, active = []) {
  const loads = exLoads(exId);
  return active.filter((p) => loads.includes(p.area));
}
export const avoidAreas = (active = []) => [...new Set(active.map((p) => p.area))];
