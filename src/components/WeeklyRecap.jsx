// Wochen-Zwischenstand: einmal pro Woche ab Montag als Ansporn
import { Sheet, Avatar, Bar } from './ui.jsx';
import { IconTrophy } from './Icons.jsx';
import { sportName } from '../data/sports.js';
import { activeSec, fmtDuration, monthStart, monthName, weekStart, firstName, DAY } from '../lib/calc.js';

const joinDe = (parts) => (parts.length > 1 ? `${parts.slice(0, -1).join(', ')} und ${parts[parts.length - 1]}` : parts[0]);

// Ist der Monat noch keine Woche alt, gilt der Endstand des Vormonats
export function buildRecap(board, myUid, mySessions = [], mySports = [], now = Date.now()) {
  const final = new Date(now).getDate() <= 7;
  const from = monthStart(now, final ? -1 : 0);
  const to = final ? monthStart(now, 0) : Infinity;
  const month = monthName(from);
  const rows = board.members
    .map((m) => ({ m, v: activeSec(m.sessions || [], m.sports || [], from, to) }))
    .sort((a, b) => b.v - a.v);
  rows.forEach((r) => { r.place = 1 + rows.filter((x) => x.v > r.v).length; });
  const mine = rows.find((r) => r.m.uid === myUid) || { v: 0, place: rows.length };
  const others = rows.filter((r) => r.m.uid !== myUid);
  const anyone = rows.some((r) => r.v > 0);

  let headline;
  if (final) {
    const winner = rows[0];
    if (!anyone) headline = `Im ${month} war noch nichts eingetragen. Der neue Monat ist ganz offen.`;
    else if (mine.place === 1) headline = `Du hast den ${month} gewonnen!`;
    else headline = `${firstName(winner.m.name)} hat den ${month} gewonnen. Du bist auf Platz ${mine.place} gelandet.`;
  } else if (!anyone) {
    headline = 'Noch ist alles offen. Wer legt diese Woche vor?';
  } else if (mine.place === 1) {
    const best = others.length ? Math.max(...others.map((r) => r.v)) : 0;
    headline = !others.length ? 'Du führst.' : mine.v > best ? `Du führst mit ${fmtDuration(mine.v - best)} Vorsprung.` : 'Du liegst gleichauf an der Spitze.';
  } else {
    const ahead = rows.filter((r) => r.v > mine.v).sort((a, b) => a.v - b.v)[0];
    headline = `Du bist auf Platz ${mine.place}. Dir fehlen ${fmtDuration(ahead.v - mine.v)} bis Platz ${ahead.place}.`;
  }

  // Deine letzte Woche (Montag bis Sonntag)
  const wk = weekStart(now); const lastFrom = wk - 7 * DAY;
  const inLast = (s) => s.startedAt >= lastFrom && s.startedAt < wk;
  const train = mySessions.filter(inLast);
  const sport = mySports.filter(inLast);
  const parts = [];
  if (train.length) parts.push(`${train.length} ${train.length === 1 ? 'Training' : 'Trainings'}`);
  const count = {};
  sport.forEach((s) => { const n = sportName(s); count[n] = (count[n] || 0) + 1; });
  Object.entries(count).forEach(([n, c]) => parts.push(`${c} × ${n}`));
  // fmtDuration endet schon mit „Min.“ oder „Std.“, das ist zugleich das Satzende
  const lastWeek = parts.length ? `${joinDe(parts)}, zusammen ${fmtDuration(activeSec(train, sport))}` : null;

  return { final, month, rows, myUid, headline, lastWeek };
}

export function WeeklyRecap({ recap, onClose }) {
  if (!recap) return null;
  const { final, month, rows, myUid, headline, lastWeek } = recap;
  const max = Math.max(...rows.map((r) => r.v), 1);
  return (
    <Sheet open onClose={onClose} title={final ? `Endstand ${month}` : `Zwischenstand ${month}`}>
      <section class="card gold row" aria-label="Dein Stand">
        <span class="avatar" style={{ width: '44px', height: '44px', background: 'var(--gold)', borderColor: 'var(--gold)', flex: 'none' }}><IconTrophy size={22} color="#111214" /></span>
        <p style={{ fontSize: '16px', fontWeight: 600, lineHeight: 1.35 }}>{headline}</p>
      </section>

      <p class="small muted mt-16">Aktive Zeit · Training und anderer Sport</p>
      <ol class="list mt-8" aria-label="Rangliste">
        {rows.map((r) => {
          const me = r.m.uid === myUid;
          const top = r.place === 1 && r.v > 0;
          return (
            <li key={r.m.uid} class="card tight row" style={{ background: top ? 'var(--gold-tint)' : undefined, borderColor: top ? 'var(--gold-line)' : me ? 'var(--red)' : undefined, padding: '10px 14px' }}>
              <span class="num center" style={{ width: '20px', fontSize: '22px', fontWeight: 800, color: top ? 'var(--gold)' : me ? '#fff' : 'var(--text-2)' }}>{r.place}</span>
              <Avatar name={r.m.name} photo={r.m.photo} me={me} gold={top && !me} />
              <div class="grow">
                <div class="between" style={{ alignItems: 'baseline' }}>
                  <span style={{ fontSize: '16px', fontWeight: 700 }}>{firstName(r.m.name)}{me && <span class="small red-text" style={{ fontWeight: 600 }}> · Du</span>}</span>
                  <span class="num nowrap" style={{ fontSize: '19px' }}>{fmtDuration(r.v)}</span>
                </div>
                <div class="mt-8"><Bar pct={(r.v / max) * 100} tone={top ? 'gold' : me ? '' : 'gray'} /></div>
              </div>
            </li>
          );
        })}
      </ol>

      <section class="card tight mt-12" aria-label="Deine letzte Woche">
        <p class="small muted">Deine letzte Woche</p>
        <p class="mt-4" style={{ fontSize: '15px' }}>{lastWeek || 'Letzte Woche war nichts eingetragen. Neue Woche, neue Chance!'}</p>
      </section>

      <button class="btn mt-16" onClick={onClose}>Los geht's</button>
    </Sheet>
  );
}
