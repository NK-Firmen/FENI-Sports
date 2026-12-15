// Jahresrückblick „Dein Jahr in FENI“
import { useEffect, useMemo, useState } from 'preact/hooks';
import { useAppState, back } from '../state.js';
import { TopBar, Empty, Avatar } from '../components/ui.jsx';
import { Badge } from '../components/Badge.jsx';
import { exById } from '../data/exercises.js';
import { erfolgById } from '../lib/erfolge.js';
import { yearReview, yearsWithData, reviewYear, MONATE } from '../lib/rueckblick.js';
import { fmtNum, fmtInt, fmtBest } from '../lib/calc.js';

const seenKey = (uid) => `feni.rueckblick.${uid || 'x'}`;
export function markReviewSeen(uid, year) { try { localStorage.setItem(seenKey(uid), String(year)); } catch { /* ohne Speicher */ } }
export function reviewSeen(uid, year) { try { return localStorage.getItem(seenKey(uid)) === String(year); } catch { return true; } }

function Card({ label, children }) {
  return <section class="card mt-12" aria-label={label}><p class="label">{label}</p>{children}</section>;
}
const hours = (sec) => fmtNum(sec / 3600, sec < 36000 ? 1 : 0);

export function RueckblickScreen() {
  const { sessions, sports, profile, user } = useAppState();
  const years = useMemo(() => yearsWithData(sessions, sports), [sessions, sports]);
  const [year, setYear] = useState(() => (years.includes(reviewYear()) ? reviewYear() : years[0] || reviewYear()));
  const r = useMemo(() => yearReview(year, sessions, sports, profile?.erfolge), [year, sessions, sports, profile]);
  useEffect(() => { markReviewSeen(user?.uid, year); }, [year]);
  const tonnes = r ? r.volume / 1000 : 0;
  const animal = tonnes >= 150 ? { n: tonnes / 150, one: 'Blauwal', many: 'Blauwale', def: erfolgById('tonnen_150') } : { n: tonnes / 6, one: 'Elefant', many: 'Elefanten', def: erfolgById('tonnen_6') };
  const maxMonth = r ? Math.max(...r.months, 1) : 1;
  return (
    <main class="screen">
      <TopBar onBack={back} title="Jahresrückblick" />
      {years.length > 1 && (
        <div class="chips mt-8">{years.map((y) => <button key={y} class="chip small" aria-pressed={y === year ? 'true' : 'false'} onClick={() => setYear(y)}>{y}</button>)}</div>
      )}
      <div class="row mt-12" style={{ gap: '12px' }}>
        <Avatar name={profile?.name} photo={profile?.photo} size="l" />
        <div>
          <h1 class="display display-l">Dein Jahr {year}</h1>
          <p class="muted">in FENI{year === new Date().getFullYear() ? ' · bis heute' : ''}</p>
        </div>
      </div>
      {!r ? <Empty>In diesem Jahr ist noch nichts eingetragen.</Empty> : (
        <>
          <div class="stat-grid mt-16" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
            <div class="stat"><span class="num" style={{ fontSize: '40px' }}>{r.trainings}</span><span class="small">Trainings{r.circuits ? `, davon ${r.circuits} Zirkel` : ''}</span></div>
            <div class="stat"><span class="num" style={{ fontSize: '40px' }}>{hours(r.trainSec)}</span><span class="small">Stunden im Studio</span></div>
            <div class="stat"><span class="num" style={{ fontSize: '40px' }}>{fmtInt(r.sets)}</span><span class="small">Sätze</span></div>
            <div class="stat"><span class="num" style={{ fontSize: '40px' }}>{r.records}</span><span class="small">Rekorde</span></div>
          </div>

          {r.volume > 0 && (
            <Card label="Bewegtes Gewicht">
              <div class="row mt-8" style={{ gap: '14px' }}>
                <Badge def={animal.def} earned size={56} />
                <div class="grow">
                  <p class="num" style={{ fontSize: '34px', lineHeight: 1 }}>{fmtNum(tonnes, tonnes < 10 ? 1 : 0)} Tonnen</p>
                  <p class="small muted mt-4">So viel wie {fmtNum(animal.n, animal.n < 10 ? 1 : 0)} {animal.n === 1 ? animal.one : animal.many}</p>
                </div>
              </div>
            </Card>
          )}

          {r.bestMonth !== null && (
            <Card label="Trainings pro Monat">
              <div class="months mt-12" role="img" aria-label={`Aktivster Monat: ${MONATE[r.bestMonth]} mit ${r.months[r.bestMonth]} Trainings`}>
                {r.months.map((n, k) => (
                  <div key={k} class="month">
                    <span class="month-n">{k === r.bestMonth ? n : ''}</span>
                    <i style={{ height: `${Math.round((n / maxMonth) * 72)}px`, background: k === r.bestMonth ? 'var(--red)' : 'var(--line-strong)' }} />
                    <span class="month-l">{MONATE[k].slice(0, 1)}</span>
                  </div>
                ))}
              </div>
              <p class="mt-8">Am fleißigsten im <strong>{MONATE[r.bestMonth]}</strong> mit {r.months[r.bestMonth]} Trainings.</p>
            </Card>
          )}

          {r.favorites.length > 0 && (
            <Card label="Lieblingsübungen">
              <ol class="divided mt-8">
                {r.favorites.map((f, k) => (
                  <li key={f.ex} class="between">
                    <span class="row" style={{ gap: '10px' }}><span class="num" style={{ fontSize: '20px', width: '16px', color: k === 0 ? 'var(--red-text)' : 'var(--text-2)' }}>{k + 1}</span>{exById(f.ex).name}</span>
                    <span class="small muted nowrap">in {f.n} Trainings</span>
                  </li>
                ))}
              </ol>
            </Card>
          )}

          {r.gain && (
            <Card label="Größter Fortschritt">
              <p class="mt-8" style={{ fontWeight: 700, fontSize: '17px' }}>{exById(r.gain.ex).name}</p>
              <p class="num red-text" style={{ fontSize: '34px', lineHeight: 1.1 }}>+{r.gain.pct} %</p>
              <p class="small muted">{fmtBest(exById(r.gain.ex), r.gain.first)} → {fmtBest(exById(r.gain.ex), r.gain.last)}</p>
            </Card>
          )}

          {(r.partner || r.time) && (
            <Card label="So trainierst du">
              {r.partner && <p class="mt-8">Am häufigsten mit <strong>{r.partner.name}</strong>: {r.partner.n} {r.partner.n === 1 ? 'Training' : 'Trainings'}</p>}
              {r.time && <p class="mt-8">Meistens <strong>{r.time}</strong>, am liebsten <strong>{r.day}</strong></p>}
            </Card>
          )}

          {r.sports.length > 0 && (
            <Card label="Anderer Sport">
              <p class="mt-8"><strong>{hours(r.sportSec)} Stunden</strong> zusätzlich aktiv</p>
              <ul class="divided mt-8">{r.sports.map((x) => <li key={x.name} class="between"><span>{x.name}</span><span class="small muted">{fmtNum(x.min / 60, 1)} Std.</span></li>)}</ul>
            </Card>
          )}

          {r.erfolge.length > 0 && (
            <Card label={`Erfolge ${year}`}>
              <p class="mt-8"><strong>{r.erfolge.length}</strong> {r.erfolge.length === 1 ? 'Erfolg' : 'Erfolge'} geschafft</p>
              <div class="badge-row mt-12">{r.erfolge.map((e) => { const d = erfolgById(e.id); return d ? <span key={e.id} title={d.name}><Badge def={d} earned size={44} /></span> : null; })}</div>
            </Card>
          )}
        </>
      )}
    </main>
  );
}
