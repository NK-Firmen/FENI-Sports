import { useEffect, useMemo, useState } from 'preact/hooks';
import { useAppState, loadBoard, cachedBoard } from '../state.js';
import { TabBar, Segmented, Sheet, Avatar, Bar, Empty } from '../components/ui.jsx';
import { IconDown, IconInfo } from '../components/Icons.jsx';
import { exById, exType } from '../data/exercises.js';
import { progressPercent, countThisMonth, fmtNum, fmtBest, fmtDate, firstName, activeSec, fmtDuration, monthStart } from '../lib/calc.js';

const MONTH = () => new Date().toLocaleDateString('de-DE', { month: 'long' });

// „von heute, 12:55 Uhr“ oder „vom 14. Dez., 18:20 Uhr“
function standText(ts) {
  const d = new Date(ts);
  const time = d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  return d.toDateString() === new Date().toDateString() ? `von heute, ${time} Uhr` : `vom ${fmtDate(ts)}, ${time} Uhr`;
}

export function Leaderboard() {
  const { board: loaded, boardCache, members, user } = useAppState();
  const board = useMemo(() => loaded || cachedBoard(), [loaded, boardCache, members, user]);
  const [tab, setTab] = useState('steigerung');
  const [exId, setExId] = useState('bankdruecken');
  const [pick, setPick] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => {
    if (!loaded || Date.now() - loaded.at > 5 * 60 * 1000) loadBoard().catch(() => setErr('Die Bestenliste braucht eine Internetverbindung.'));
  }, []);

  const people = board?.members || members;
  const exOptions = useMemo(() => {
    const set = new Set();
    people.forEach((m) => Object.keys(m.bests || {}).forEach((k) => { if (exType(exById(k)) === 'weight') set.add(k); }));
    return [...set].sort((a, b) => exById(a).name.localeCompare(exById(b).name, 'de'));
  }, [people]);

  let rows = [];
  if (tab === 'gewicht') {
    rows = people.map((m) => ({ m, v: m.bests?.[exId]?.w ?? null, label: m.bests?.[exId] ? fmtBest(exById(exId), m.bests[exId]) : '–' }));
  } else if (tab === 'steigerung') {
    rows = people.map((m) => { const v = m.sessions ? progressPercent(m.sessions) : null; return { m, v, label: v === null ? 'zu wenig Daten' : `${v >= 0 ? '+' : ''}${fmtNum(v, 0)} %` }; });
  } else if (tab === 'aktivitaet') {
    const from = monthStart();
    rows = people.map((m) => { const v = m.sessions ? activeSec(m.sessions, m.sports || [], from) : null; return { m, v, label: v === null ? '–' : fmtDuration(v) }; });
  } else {
    rows = people.map((m) => { const v = m.sessions ? countThisMonth(m.sessions) : null; return { m, v, label: v === null ? '–' : `${v}` }; });
  }
  rows.sort((a, b) => (b.v ?? -Infinity) - (a.v ?? -Infinity));
  const max = Math.max(...rows.map((r) => r.v || 0), 0.0001);
  const loading = tab !== 'gewicht' && !board;

  return (
    <main class="screen has-tabbar">
      <h1 class="display display-l">Bestenliste</h1>
      <div class="mt-12"><Segmented label="Wertung" cols={2} value={tab} onChange={setTab} options={[{ value: 'gewicht', label: 'Höchstgewicht' }, { value: 'steigerung', label: 'Steigerung' }, { value: 'trainings', label: 'Trainings' }, { value: 'aktivitaet', label: 'Aktivität' }]} /></div>
      {tab === 'gewicht' ? (
        <button class="btn secondary mt-8" style={{ minHeight: '44px', justifyContent: 'space-between', fontSize: '15px', padding: '0 12px' }} onClick={() => setPick(true)}>
          <span>{exById(exId).name}</span><IconDown size={18} color="var(--text-2)" />
        </button>
      ) : (
        <p class="small muted mt-8">{tab === 'steigerung' ? 'Letzte 6 Wochen · alle Übungen im Schnitt' : tab === 'aktivitaet' ? `Aktive Zeit im ${MONTH()} · Training und anderer Sport` : `Trainings im ${MONTH()}`}</p>
      )}
      {board?.offline && tab !== 'gewicht' && <p class="small muted mt-4">{board.syncedAt ? `Ohne Netz · Stand ${standText(board.syncedAt)}` : 'Ohne Netz · noch kein gespeicherter Stand'}</p>}

      {err && !board && tab !== 'gewicht' ? <Empty>{err}</Empty> : loading ? <Empty>Lade Bestenliste …</Empty> : (
        <ol class="list mt-12" aria-label="Rangliste">
          {rows.map((r, k) => {
            const me = r.m.uid === user.uid;
            const top = k === 0 && r.v !== null && r.v > 0;
            return (
              <li key={r.m.uid} class="card tight row" style={{ background: top ? 'var(--gold-tint)' : undefined, borderColor: top ? 'var(--gold-line)' : me ? 'var(--red)' : undefined, padding: '12px 14px' }}>
                <span class="num center" style={{ width: '20px', fontSize: '24px', fontWeight: 800, color: top ? 'var(--gold)' : me ? '#fff' : 'var(--text-2)' }}>{k + 1}</span>
                <Avatar name={r.m.name} photo={r.m.photo} me={me} gold={top && !me} />
                <div class="grow">
                  <div class="between" style={{ alignItems: 'baseline' }}>
                    <span style={{ fontSize: '16px', fontWeight: 700 }}>{firstName(r.m.name)}{me && <span class="small red-text" style={{ fontWeight: 600 }}> · Du</span>}</span>
                    <span class="num nowrap" style={{ fontSize: r.v === null ? '14px' : '22px', color: r.v === null ? 'var(--text-2)' : undefined }}>{r.label}</span>
                  </div>
                  <div class="mt-8"><Bar pct={r.v ? (Math.max(0, r.v) / max) * 100 : 0} tone={top ? 'gold' : me ? '' : 'gray'} /></div>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      <section class="card info mt-16">
        <IconInfo size={20} color="var(--text-2)" />
        <p>{tab === 'steigerung' ? 'Hier zählt, wie stark du dich verbesserst, nicht wie viel du hebst. So haben alle die gleiche Chance.' : tab === 'gewicht' ? 'Der beste Satz, den jede Person in dieser Übung je eingetragen hat.' : tab === 'aktivitaet' ? 'Zählt die Dauer aller Trainings in diesem Monat und den eingetragenen anderen Sport wie Laufen oder Padel. Ein Training zählt höchstens 2 Stunden.' : 'Jedes gespeicherte Training in diesem Monat zählt.'}</p>
      </section>

      <Sheet open={pick} onClose={() => setPick(false)} title="Übung wählen">
        {exOptions.length ? (
          <ul class="list">
            {exOptions.map((id) => <li key={id}><button class="list-item" style={{ minHeight: '52px', borderColor: id === exId ? 'var(--red)' : undefined }} onClick={() => { setExId(id); setPick(false); }}><span class="li-title" style={{ fontSize: '15px' }}>{exById(id).name}</span></button></li>)}
          </ul>
        ) : <Empty>Noch keine Bestwerte vorhanden.</Empty>}
      </Sheet>
      <TabBar active="leaderboard" />
    </main>
  );
}
