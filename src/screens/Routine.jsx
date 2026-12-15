import { useEffect, useState } from 'preact/hooks';
import { useAppState, navigate, goTab, back } from '../state.js';
import { TopBar, Bar, Redirect } from '../components/ui.jsx';
import { IconCheck, IconTimer, IconEdit } from '../components/Icons.jsx';
import { RoutineEditor } from '../components/RoutineEditor.jsx';
import { routineItems, routineMinutes } from '../data/routines.js';
import { exById } from '../data/exercises.js';
import { fmtNum } from '../lib/calc.js';
import { beep, unlockAudio } from '../lib/sound.js';
import { keepAwake } from '../lib/wakelock.js';

// Gemeinsame Liste für Aufwärmen und Dehnen, mit Haken und Timer für Übungen auf Zeit
export function RoutineList({ items, done, setDone, sound }) {
  const current = items.findIndex((_, i) => !done[i]);
  const [timer, setTimer] = useState(null); // { i, endsAt, side }
  const [, tick] = useState(0);
  useEffect(() => {
    if (!timer) return undefined;
    const id = setInterval(() => {
      tick((x) => x + 1);
      if (Date.now() >= timer.endsAt) {
        const it = items[timer.i];
        const more = (it.sides || 1) > timer.side;
        if (sound) beep(more ? 1 : 2); // Seitenwechsel ein Ton, Ende zwei Töne wie bei der Pause
        if (more) setTimer({ ...timer, side: timer.side + 1, endsAt: Date.now() + it.seconds * 1000 });
        else { setDone({ ...done, [timer.i]: true }); setTimer(null); }
      }
    }, 250);
    return () => clearInterval(id);
  }, [timer, done]);
  // Solange ein Timer läuft, bleibt der Bildschirm an, damit der Ton am Ende auch kommt
  const running = !!timer;
  useEffect(() => { keepAwake(running); return () => keepAwake(false); }, [running]);

  return (
    <ol class="list mt-16" aria-label="Übungen">
      {items.map((it, i) => {
        const isCur = i === current;
        const running = timer && timer.i === i;
        const left = running ? Math.max(0, Math.ceil((timer.endsAt - Date.now()) / 1000)) : null;
        return (
          <li key={it.id} aria-current={isCur ? 'step' : undefined} class="card tight" style={{ borderColor: isCur ? 'var(--red)' : undefined, padding: '4px 14px 4px 4px' }}>
            <div class="row">
              <button class="set-check" style={{ borderRadius: '50%', borderColor: done[i] ? 'var(--red)' : isCur ? 'var(--red)' : undefined }} aria-pressed={done[i] ? 'true' : 'false'} aria-label={`${it.name} ${done[i] ? 'erledigt' : 'als erledigt markieren'}`} onClick={() => setDone({ ...done, [i]: !done[i] })}>
                {done[i] && <IconCheck size={20} color="#fff" />}
              </button>
              <span class="grow" style={{ fontSize: isCur ? '16px' : '15px', fontWeight: isCur ? 700 : 500, color: done[i] ? 'var(--text-2)' : undefined }}>{it.name}</span>
              <span class="small nowrap" style={{ color: isCur ? 'var(--red-text)' : 'var(--text-2)', fontWeight: isCur ? 600 : 400 }}>{running ? `${left} s${it.sides > 1 ? ` · Seite ${timer.side}` : ''}` : it.amount}</span>
            </div>
            {isCur && (
              <div style={{ margin: '2px 0 10px 56px' }}>
                <p class="small muted">{it.hint}</p>
                {it.seconds && !running && <button class="text-btn" onClick={() => { unlockAudio(); keepAwake(true); setTimer({ i, side: 1, endsAt: Date.now() + it.seconds * 1000 }); }}><IconTimer size={18} color="var(--red-text)" /> Timer starten</button>}
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

// Liste der Person für diese Trainingsart; ändert sie sich, fängt das Abhaken neu an
function usePersonalRoutine(kind, focus, profile, setDone) {
  const items = routineItems(kind, focus, profile?.routines?.[kind]?.[focus]);
  const listKey = items.map((it) => `${it.id}:${it.amount}`).join('|');
  useEffect(() => { setDone({}); }, [listKey]);
  return { items, listKey };
}
const EditButton = ({ onClick }) => <button class="text-btn" onClick={onClick}><IconEdit size={18} color="var(--red-text)" /> Anpassen</button>;

export function WarmUp() {
  const { workout, profile } = useAppState();
  const [done, setDone] = useState({});
  const [edit, setEdit] = useState(false);
  const focus = workout?.focus || 'ganzkoerper';
  const { items, listKey } = usePersonalRoutine('warmup', focus, profile, setDone);
  if (!workout) return <Redirect />;
  const count = Object.values(done).filter(Boolean).length;
  const first = workout.items[0];
  const warmSets = first ? first.sets.filter((s) => s.warmup) : [];
  const ex = first ? exById(first.ex) : null;
  const work = first?.sets.find((s) => !s.warmup)?.w;
  return (
    <main class="screen has-actionbar">
      <TopBar onBack={() => goTab('home')} right={<button class="text-btn" onClick={() => navigate('workout')}>Überspringen</button>} />
      <div class="between mt-8"><h1 class="display display-l">Aufwärmen</h1><EditButton onClick={() => setEdit(true)} /></div>
      <p class="muted mt-4">{workout.dayName} · ca. {routineMinutes(items)} Min.</p>
      <div class="row mt-12"><div class="grow"><Bar pct={(count / items.length) * 100} /></div><span class="small muted nowrap">{count} von {items.length} erledigt</span></div>
      <RoutineList key={listKey} items={items} done={done} setDone={setDone} sound={profile?.prefs?.sound !== false} />
      {warmSets.length > 0 && (
        <section class="card mt-16" aria-label="Aufwärmsätze">
          <div class="between"><h2 class="h2">Aufwärmsätze {ex.name.replace(/ \(.*\)/, '')}</h2><span class="small muted">automatisch</span></div>
          <p class="small muted mt-4">Berechnet aus deinem Arbeitsgewicht von {fmtNum(work)} kg</p>
          <div class="stack mt-8" style={{ gap: '6px' }}>
            {warmSets.map((s, i) => (
              <div key={i} class="row" style={{ background: 'var(--raised)', borderRadius: '10px', padding: '8px 12px' }}>
                <span class="small muted" style={{ width: '48px', fontWeight: 600 }}>Satz {i + 1}</span>
                <span class="num grow" style={{ fontSize: '20px' }}>{fmtNum(s.w)} kg × {s.r}</span>
                <span class="small muted">{s.pct} %</span>
              </div>
            ))}
          </div>
        </section>
      )}
      <div class="actionbar"><button class="btn" onClick={() => navigate('workout')}>Weiter zum Training</button></div>
      <RoutineEditor open={edit} onClose={() => setEdit(false)} kind="warmup" focus={focus} />
    </main>
  );
}

export function Stretch() {
  const { lastSummary, profile } = useAppState();
  const [done, setDone] = useState({});
  const [edit, setEdit] = useState(false);
  const focus = lastSummary?.session?.focus || 'ganzkoerper';
  const { items, listKey } = usePersonalRoutine('stretch', focus, profile, setDone);
  const count = Object.values(done).filter(Boolean).length;
  return (
    <main class="screen has-actionbar">
      <TopBar onBack={back} />
      <div class="between mt-8"><h1 class="display display-l">Dehnen</h1><EditButton onClick={() => setEdit(true)} /></div>
      <p class="muted mt-4">Ruhig atmen, nicht wippen · ca. {routineMinutes(items)} Min.</p>
      <div class="row mt-12"><div class="grow"><Bar pct={(count / items.length) * 100} /></div><span class="small muted nowrap">{count} von {items.length} erledigt</span></div>
      <RoutineList key={listKey} items={items} done={done} setDone={setDone} sound={profile?.prefs?.sound !== false} />
      <div class="actionbar"><button class="btn" onClick={() => goTab('home')}>{count === items.length ? 'Fertig' : 'Beenden'}</button></div>
      <RoutineEditor open={edit} onClose={() => setEdit(false)} kind="stretch" focus={focus} />
    </main>
  );
}
