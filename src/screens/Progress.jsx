import { useMemo, useState } from 'preact/hooks';
import { useAppState, navigate, back } from '../state.js';
import { TabBar, TopBar, Sheet, Segmented, Empty } from '../components/ui.jsx';
import { LineChart } from '../components/LineChart.jsx';
import { IconDown, IconMedal, IconCalendar, IconBody, IconRuler, IconCamera, IconChart, IconTrophy, IconStar, IconPain, IconScale } from '../components/Icons.jsx';
import { exById, exType } from '../data/exercises.js';
import { weeklySeries, computeBests, fmtBest, fmtNum, fmtDate, relDay, DAY, workOf, fmtSetShort, bestOfSets, repRecords } from '../lib/calc.js';

function usedExercises(sessions) {
  const count = {};
  sessions.forEach((s) => s.exercises.forEach((e) => { count[e.ex] = (count[e.ex] || 0) + 1; }));
  return Object.entries(count).sort((a, b) => b[1] - a[1]).map(([id]) => id);
}

function RecordRow({ exId, best, fresh }) {
  const ex = exById(exId);
  return (
    <li class="list-item" style={{ minHeight: '56px', borderColor: fresh ? 'var(--gold-line)' : undefined }}>
      <span class="avatar" style={{ width: '36px', height: '36px', background: fresh ? 'var(--gold)' : 'var(--gold-soft)', borderColor: 'transparent' }}><IconMedal size={18} color={fresh ? '#111214' : 'var(--gold)'} /></span>
      <span class="grow" style={{ display: 'flex', flexDirection: 'column' }}>
        <span style={{ fontSize: '15px', fontWeight: 700 }}>{ex.name}</span>
        <span class="small" style={{ color: fresh ? 'var(--gold)' : 'var(--text-2)' }}>{fresh ? 'Neu · ' : ''}{relDay(best.at)}</span>
      </span>
      <span class="num nowrap" style={{ fontSize: '20px' }}>{fmtBest(ex, best)}</span>
    </li>
  );
}

const MORE = [
  { id: 'calendar', label: 'Kalender', Icon: IconCalendar },
  { id: 'muscles', label: 'Muskelkarte', Icon: IconBody },
  { id: 'body', label: 'Körpermaße', Icon: IconRuler },
  { id: 'photos', label: 'Fotos', Icon: IconCamera },
  { id: 'planreview', label: 'Planbilanz', Icon: IconChart },
  { id: 'records', label: 'Rekorde', Icon: IconMedal, gold: true },
  { id: 'erfolge', label: 'Erfolge', Icon: IconTrophy, gold: true },
  { id: 'rueckblick', label: 'Rückblick', Icon: IconStar },
  { id: 'schmerzen', label: 'Schmerzkarte', Icon: IconPain, wide: true },
  { id: 'balance', label: 'Dysbalancen', Icon: IconScale, wide: true }
];
function MoreTiles() {
  return (
    <nav class="mini-tiles mt-12" aria-label="Mehr Auswertungen">
      {MORE.map(({ id, label, Icon, gold, wide }) => (
        <button key={id} class={`mini-tile${wide ? ' wide' : ''}`} onClick={() => navigate(id)}>
          <Icon size={20} color={gold ? 'var(--gold)' : 'var(--red-text)'} />
          <span>{label}</span>
        </button>
      ))}
    </nav>
  );
}

export function Progress() {
  const { sessions } = useAppState();
  const used = useMemo(() => usedExercises(sessions), [sessions]);
  const [exId, setExId] = useState(used[0] || 'bankdruecken');
  const [metric, setMetric] = useState('weight');
  const [range, setRange] = useState(56);
  const [pick, setPick] = useState(false);
  const ex = exById(exId);
  const type = exType(ex);
  const since = range ? Date.now() - range * DAY : 0;
  const points = useMemo(() => weeklySeries(exId, sessions, type === 'weight' ? metric : 'weight', since), [exId, sessions, metric, range]);
  const unit = type === 'weight' ? 'kg' : type === 'time' ? 's' : 'Wdh.';
  const bests = useMemo(() => computeBests(sessions), [sessions]);
  const freshIds = new Set((sessions[0]?.prs || []).map((p) => p.ex));
  const recent = Object.entries(bests).sort((a, b) => b[1].at - a[1].at).slice(0, 4);
  const history = sessions.filter((s) => s.exercises.some((e) => e.ex === exId)).slice(0, 5);
  const reps = useMemo(() => (type === 'weight' ? repRecords(exId, sessions).slice(0, 8) : []), [exId, sessions]);
  const shownMetric = type === 'weight' ? metric : 'weight';
  const first = points[0]?.y; const lastY = points[points.length - 1]?.y;
  const diff = points.length > 1 ? lastY - first : null;

  if (!sessions.length) {
    return (
      <main class="screen has-tabbar">
        <h1 class="display display-l">Fortschritt</h1>
        <MoreTiles />
        <Empty>Sobald du dein erstes Training gespeichert hast, siehst du hier deine Entwicklung und deine Rekorde.</Empty>
        <TabBar active="progress" />
      </main>
    );
  }

  return (
    <main class="screen has-tabbar">
      <h1 class="display display-l">Fortschritt</h1>
      <MoreTiles />
      <button class="btn secondary mt-16" style={{ minHeight: '44px', justifyContent: 'space-between', fontSize: '15px', padding: '0 12px' }} aria-label={`Übung wählen: ${ex.name}`} onClick={() => setPick(true)}>
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ex.name}</span><IconDown size={18} color="var(--text-2)" />
      </button>
      {type === 'weight' && <div class="mt-8"><Segmented label="Kennzahl" value={metric} onChange={setMetric} options={[{ value: 'weight', label: 'Gewicht' }, { value: 'max', label: 'Max. geschätzt' }, { value: 'volume', label: 'Volumen' }]} /></div>}
      <div class="chips mt-8">
        {[{ v: 56, l: '8 Wochen' }, { v: 182, l: '6 Monate' }, { v: 0, l: 'Alles' }].map((o) => (
          <button key={o.v} class="chip small" aria-pressed={range === o.v ? 'true' : 'false'} onClick={() => setRange(o.v)}>{o.l}</button>
        ))}
      </div>

      <section class="card mt-12" aria-label="Verlauf">
        <p class="small muted" style={{ fontSize: '14px', marginBottom: '8px' }}>{shownMetric === 'volume' ? 'Volumen pro Woche (Gewicht × Wiederholungen)' : shownMetric === 'max' ? 'Geschätztes Maximalgewicht für 1 Wiederholung' : type === 'weight' ? 'Höchstgewicht pro Woche' : 'Beste Leistung pro Woche'}</p>
        <LineChart points={points} unit={shownMetric === 'volume' ? 'kg' : unit} />
        {shownMetric === 'max' && <p class="small muted mt-8">Geschätzt aus deinem besten Satz der Woche: Gewicht × Wiederholungen. So siehst du Fortschritt auch, wenn du mehr Wiederholungen statt mehr Gewicht schaffst.</p>}
        {points.length > 1 && (
          <div class="stat-grid mt-12" style={{ gap: '8px' }}>
            <div><p class="num" style={{ fontSize: '22px' }}>{fmtNum(first)} {unit === 'Wdh.' ? '' : unit}</p><p class="small muted">Start</p></div>
            <div><p class="num" style={{ fontSize: '22px' }}>{fmtNum(lastY)} {unit === 'Wdh.' ? '' : unit}</p><p class="small muted">Jetzt</p></div>
            <div><p class="num red-text" style={{ fontSize: '22px' }}>{diff >= 0 ? '+' : ''}{fmtNum(diff)}{unit === 'Wdh.' ? '' : ` ${unit}`}</p><p class="small muted">{first ? `${diff >= 0 ? '+' : ''}${fmtNum((diff / first) * 100, 0)} %` : ''}</p></div>
          </div>
        )}
      </section>

      {reps.length > 0 && (
        <section class="card mt-12" aria-label="Wiederholungsrekorde">
          <h2 class="h2" style={{ fontSize: '16px' }}>Wiederholungsrekorde</h2>
          <p class="small muted mt-4">Die meisten Wiederholungen je Gewicht</p>
          <ul class="divided mt-8">
            {reps.map((x) => (
              <li key={x.w} class="between">
                <span class="num" style={{ fontSize: '18px' }}>{fmtNum(x.w)} kg × {x.r}</span>
                <span class="small muted nowrap">{relDay(x.at)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {history.length > 0 && (
        <section class="mt-16" aria-label="Letzte Einheiten">
          <h2 class="h2" style={{ fontSize: '16px' }}>Letzte Einheiten</h2>
          <ul class="list mt-8">
            {history.map((s) => {
              const e = s.exercises.find((x) => x.ex === exId);
              const work = workOf(e);
              return (
                <li key={s.id} class="card tight">
                  <div class="between"><span style={{ fontWeight: 700 }}>{fmtDate(s.startedAt, { weekday: 'short', day: 'numeric', month: 'short' })}</span><span class="num" style={{ fontSize: '18px' }}>{fmtBest(ex, bestOfSets(ex, work))}</span></div>
                  <p class="small muted mt-4">{work.map((x) => fmtSetShort(ex, x)).join(' · ')}</p>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section class="mt-16" aria-label="Deine Rekorde">
        <div class="between"><h2 class="h2" style={{ fontSize: '16px' }}>Deine Rekorde</h2><button class="text-btn" onClick={() => navigate('records')}>Alle</button></div>
        <ul class="list mt-8">{recent.map(([id, b]) => <RecordRow key={id} exId={id} best={b} fresh={freshIds.has(id)} />)}</ul>
      </section>

      <Sheet open={pick} onClose={() => setPick(false)} title="Übung wählen">
        <ul class="list">
          {used.map((id) => (
            <li key={id}><button class="list-item" style={{ minHeight: '52px', borderColor: id === exId ? 'var(--red)' : undefined }} onClick={() => { setExId(id); setPick(false); }}>
              <span class="grow li-title" style={{ fontSize: '15px' }}>{exById(id).name}</span>
              {bests[id] && <span class="small muted nowrap">{fmtBest(exById(id), bests[id])}</span>}
            </button></li>
          ))}
        </ul>
      </Sheet>
      <TabBar active="progress" />
    </main>
  );
}

export function Records() {
  const { sessions } = useAppState();
  const bests = useMemo(() => computeBests(sessions), [sessions]);
  const freshIds = new Set((sessions[0]?.prs || []).map((p) => p.ex));
  const list = Object.entries(bests).sort((a, b) => b[1].at - a[1].at);
  return (
    <main class="screen">
      <TopBar onBack={back} title="Deine Rekorde" />
      {list.length ? <ul class="list mt-12">{list.map(([id, b]) => <RecordRow key={id} exId={id} best={b} fresh={freshIds.has(id)} />)}</ul>
        : <Empty>Noch keine Rekorde. Trainiere eine Übung zweimal, dann zählt jede Verbesserung als Rekord.</Empty>}
    </main>
  );
}
