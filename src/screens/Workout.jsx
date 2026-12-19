import { Fragment } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { toast } from '../state.js';
import {
  useAppState, navigate, goTab, setIdx, updateSet, toggleSet, addSet, removeSet, addExercise, removeExercise,
  adjustRest, endRest, hideRest, finishWorkout, discardWorkout, setAssist,
  skipExercise, resumeExercise, nextOpenIndex, isOpenItem, skippedItems, setView, setItemNote, toggleLink, supersetOf,
  replaceExercise, currentPains
} from '../state.js';
import { PainSheet } from '../components/PainSheet.jsx';
import { painHits, avoidAreas } from '../lib/pain.js';
import { alternativesFor } from '../lib/balance.js';
import { exLoads, painLabel } from '../data/pain.js';
import { TopBar, Sheet, Confirm, Redirect, Segmented } from '../components/ui.jsx';
import { ExercisePicker } from '../components/ExercisePicker.jsx';
import { IconCheck, IconInfo, IconUp, IconNext, IconBack, IconList, IconPlus, IconMinus, IconTrash, IconSkip, IconLink, IconNote, IconPain } from '../components/Icons.jsx';
import { exById, exType, exInc, EQUIPMENT } from '../data/exercises.js';
import { fmtNum, fmtClock, fmtSetShort, startReps } from '../lib/calc.js';
import { ValueStepper } from '../components/ValueStepper.jsx';
import { beep, unlockAudio } from '../lib/sound.js';
import { keepAwake } from '../lib/wakelock.js';
import { Circuit } from './Circuit.jsx';

// Alle Bänder im Studio sind gleich stark
const ASSIST = [{ value: '', label: 'Ohne Band' }, { value: 'band', label: 'Mit Band' }];

function useTicker(ms = 500) {
  const [, setT] = useState(0);
  useEffect(() => { const id = setInterval(() => setT((x) => x + 1), ms); return () => clearInterval(id); }, [ms]);
}

// Feld für den gewählten Satz: Gewicht und Wiederholungen mit Minus und Plus (Schritt des Geräts), Zahl antippen zum Eintippen
function setPanelRows(type, sides, warmup) { return (type !== 'time' ? 1 : 0) + (sides && !warmup ? 2 : 1); }
function SetPanel({ ex, type, inc, target, set, setName, who, sides, onPatch }) {
  const step = inc || 1;
  const repLabel = type === 'time' ? 'Sekunden' : 'Wiederholungen';
  const repProps = type === 'time'
    ? { step: 5, min: 5, max: 900, start: target.min || 30, unit: 's' }
    : { step: 1, min: 1, max: 100, start: startReps(target) };
  const row = (text, props) => (
    <div class="stepper-row">
      <span class="stepper-label">{text}</span>
      <ValueStepper {...props} />
    </div>
  );
  return (
    <div class="set-panel" role="group" aria-label={`Werte ${setName}${who}`}>
      <div class="set-panel-head"><span>{setName}{who}</span><span>Zahl antippen zum Eintippen</span></div>
      {type !== 'time' && row(ex.pair ? 'Je Hantel' : type === 'bodyweight' ? 'Zusatz' : 'Gewicht', {
        value: set.w, step, min: 0, max: 500, decimal: true, unit: 'kg', start: ex.equipment === 'langhantel' ? 20 : step,
        label: `Gewicht ${setName}${who}`, onChange: (n) => onPatch({ w: n })
      })}
      {sides && !set.warmup ? (
        <>
          {row('Links', { ...repProps, value: set.rL, label: `${repLabel} links ${setName}${who}`, onChange: (n) => onPatch({ rL: n }) })}
          {row('Rechts', { ...repProps, value: set.rR, label: `${repLabel} rechts ${setName}${who}`, onChange: (n) => onPatch({ rR: n }) })}
        </>
      ) : row(type === 'time' ? 'Sekunden' : 'Wdh.', { ...repProps, value: set.r, label: `${repLabel} ${setName}${who}`, onChange: (n) => onPatch({ r: n }) })}
    </div>
  );
}

function hintFor(item, ex, inc) {
  const t = exType(ex);
  const { prog, target, last } = item;
  if (t === 'time') return { title: 'Ziel', text: `${target.sets} × ${target.min}–${target.max} Sekunden halten.` };
  if (t === 'bodyweight') {
    if (prog?.repsUp) return { up: true, title: 'Stark!', text: `Letztes Mal alle Sätze mit ${target.max} Wdh. Heute mit weniger Hilfe oder Zusatzgewicht versuchen.` };
    return { title: 'Ziel', text: `${target.sets} Sätze mit ${target.min}–${target.max} Wdh. Schaffst du alle mit ${target.max}, wird es beim nächsten Mal schwerer.` };
  }
  if (!last) return { title: 'Erstes Mal', text: `Wähle ein Gewicht, mit dem du ${target.min}–${target.max} saubere Wiederholungen schaffst.` };
  if (!inc) return { title: 'Ziel', text: `Schaffst du in allen Sätzen ${target.max} Wdh., steigerst du beim nächsten Mal die Wiederholungen.` };
  if (prog?.increase) return { up: true, title: 'Gewicht hoch!', text: `Letztes Mal alle Sätze mit ${target.max} Wdh. geschafft. Heute ${fmtNum(prog.weight)} kg.` };
  return { up: true, title: 'Gewicht erhöhen?', text: `Schaffst du in allen Sätzen ${target.max} Wdh., nimmst du nächstes Mal ${fmtNum((prog?.top || 0) + inc)} kg.` };
}

export function Workout() {
  const { workout, profile, pain } = useAppState();
  const [overview, setOverview] = useState(false);
  const [painOpen, setPainOpen] = useState(false);
  const [picker, setPicker] = useState(false);
  const [finishAsk, setFinishAsk] = useState(false);
  const [discardAsk, setDiscardAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteText, setNoteText] = useState('');
  // Gewählter Satz für das Feld unten; ohne Auswahl ist es der aktuelle Satz
  const [sel, setSel] = useState(null);
  useEffect(() => { setSel(null); }, [workout ? `${workout.idx}|${workout.view}` : '']);
  useTicker(500);

  const rest = workout?.rest;
  const restLeft = rest ? Math.ceil((rest.endsAt - Date.now()) / 1000) : null;
  useEffect(() => {
    if (rest && restLeft !== null && restLeft <= 0) {
      if (profile?.prefs?.sound !== false) beep(2);
      endRest();
    }
  }, [restLeft !== null && restLeft <= 0]);
  const restHidden = !!rest?.hidden;
  // Bildschirm bleibt in der Satzpause an, damit am Ende sicher der Ton kommt
  const resting = !!rest && restLeft > 0;
  useEffect(() => { keepAwake(resting); }, [resting]);
  useEffect(() => () => keepAwake(false), []);

  if (!workout) return <Redirect />;
  if (workout.mode === 'zirkel') return <Circuit />;
  if (!workout.items.length) {
    return (
      <main class="screen">
        <TopBar onBack={() => goTab('home')} />
        <p class="empty">Noch keine Übung im Training. Füge die erste hinzu.</p>
        <button class="btn" onClick={() => setPicker(true)}>Übung hinzufügen</button>
        <button class="btn secondary mt-8" onClick={discardWorkout}>Training verwerfen</button>
        <ExercisePicker open={picker} onClose={() => setPicker(false)} onPick={addExercise} />
      </main>
    );
  }

  const i = workout.idx;
  const item = workout.items[i];
  const ex = exById(item.ex);
  const type = exType(ex);
  const inc = exInc(ex, profile?.geraete);
  const hint = hintFor(item, ex, inc);
  // Partner-Modus: umschalten zwischen deinen Sätzen und denen deines Partners
  const pMode = !!workout.partnerMode && !!item.p;
  const view = pMode && workout.view === 'partner' ? 'partner' : 'me';
  const rows = view === 'partner' ? item.p.sets : item.sets;
  const currentJ = rows.findIndex((s) => !s.done);
  const lastWork = (view === 'partner' ? item.p.last?.sets : item.last?.sets) || [];
  const otherOpen = pMode && (view === 'partner' ? item.sets : item.p.sets).some((s) => !s.done && !s.warmup);
  const assistValue = (view === 'partner' ? item.p.assist : item.assist) || '';
  const chain = supersetOf(workout.items, i);
  const chainNames = chain.filter((k) => k !== i).map((k) => exById(workout.items[k].ex).name);
  const settings = profile?.geraete?.[item.ex]?.fields || {};
  const settingText = Object.entries(settings).filter(([, v]) => v).map(([k, v]) => `${k} ${v}`).join(', ');
  const adjNext = workout.items[i + 1]; // für die Pfeile: einfach die folgende Übung
  const nextIdx = nextOpenIndex(workout, i); // für „Nächste Übung“: die nächste noch offene, nicht übersprungene
  const next = nextIdx >= 0 ? workout.items[nextIdx] : null;
  const nextEx = next ? exById(next.ex) : null;
  const nextSettings = next ? Object.entries(profile?.geraete?.[next.ex]?.fields || {}).filter(([, v]) => v).map(([k, v]) => `${k} ${v}`).join(', ') : '';
  const workSetNo = (j) => rows.slice(0, j + 1).filter((s) => !s.warmup).length;
  // Schonung: aktive Schmerzen, die diese Übung belastet, und schonendere Alternativen
  const pains = pain ? currentPains() : [];
  const hits = view === 'me' ? painHits(item.ex, pains) : [];
  const canSwap = !item.sets.some((s) => s.done) && !(item.p?.sets || []).some((s) => s.done);
  const alts = hits.length && canSwap ? alternativesFor(item.ex, avoidAreas(pains), { exclude: workout.items.map((it) => it.ex) }) : [];
  const sides = !!ex.perSide;
  const skipped = skippedItems(workout);
  const allDone = workout.items.every((it) => it.skipped || it.sets.every((s) => s.done || s.warmup));
  const finishText = skipped.length
    ? `Übersprungen: ${skipped.map((it) => exById(it.ex).name).join(', ')}. Über „Alle Übungen“ kannst du sie noch nachholen.${allDone ? '' : ' Gespeichert werden nur die abgehakten Sätze.'}`
    : allDone ? 'Alle Sätze sind geschafft. Stark!' : 'Noch nicht alle Sätze sind abgehakt. Gespeichert werden nur die abgehakten Sätze.';
  const elapsed = (Date.now() - workout.startedAt) / 1000;

  const selJ = sel !== null && sel < rows.length ? sel : currentJ;
  const actJ = selJ >= 0 && !rows[selJ].done ? selJ : currentJ; // „abhaken“ gilt für den gewählten offenen Satz
  const doFinish = async () => {
    setBusy(true);
    await finishWorkout();
    setBusy(false);
    navigate('summary');
  };
  // Bei Übungen mit Gewicht muss vor dem Abhaken ein Gewicht drinstehen
  const tryToggle = (j) => {
    unlockAudio();
    const s = rows[j];
    const known = view === 'me' && item.prog?.weight > 0;
    if (!s.done && type === 'weight' && !(Number(s.w) > 0) && !known) {
      toast('Trag zuerst das Gewicht ein.');
      setSel(j);
      return;
    }
    setSel(null);
    toggleSet(i, j, view);
  };
  const primary = () => {
    unlockAudio();
    if (actJ >= 0) { tryToggle(actJ); return; }
    if (otherOpen) { setView(view === 'partner' ? 'me' : 'partner'); return; }
    if (next) { setIdx(nextIdx); window.scrollTo(0, 0); return; }
    setFinishAsk(true);
  };
  const doSkip = () => {
    unlockAudio();
    const name = ex.name;
    if (skipExercise(i)) { window.scrollTo(0, 0); toast(`${name} übersprungen`); } else setFinishAsk(true);
  };
  const whoText = view === 'partner' ? ` · ${workout.partnerName}` : '';
  const primaryLabel = actJ >= 0
    ? (rows[actJ].warmup ? 'Aufwärmsatz abhaken' : `Satz ${workSetNo(actJ)} abhaken${whoText}`)
    : otherOpen ? (view === 'partner' ? 'Zu deinen Sätzen' : `Sätze von ${workout.partnerName}`)
      : next ? 'Nächste Übung' : 'Training beenden';
  const openNote = () => { setNoteText(item.note || ''); setNoteOpen(true); };
  const selSet = selJ >= 0 ? rows[selJ] : null;
  const panelRows = selSet ? setPanelRows(type, sides, selSet.warmup) : 0;
  const panelH = panelRows ? 32 + panelRows * 44 + (panelRows - 1) * 6 + 10 : 0;
  const fmtW = (s) => (s.w !== null && s.w !== undefined && s.w !== '' ? fmtNum(s.w, 2) : type === 'bodyweight' ? '0' : '–');
  const fmtR = (v) => (v !== null && v !== undefined && v !== '' ? v : '–');

  return (
    <main class="screen has-actionbar" style={panelH ? { paddingBottom: `calc(${96 + panelH}px + var(--safe-bottom))` } : undefined}>
      <div class="topbar">
        <button class="icon-btn" aria-label="Zum Start, Training läuft weiter" onClick={() => goTab('home')}><IconBack /></button>
        <div class="center grow">
          <p class="num" style={{ fontSize: '22px', lineHeight: 1.1 }}>{fmtClock(elapsed)}</p>
          <p class="small muted">{workout.dayName}{workout.partnerName ? ` · mit ${workout.partnerName}` : ''}</p>
        </div>
        <button class="text-btn" onClick={() => setFinishAsk(true)}>Beenden</button>
      </div>

      {rest && restHidden && (
        <button class="chip mt-8" style={{ width: '100%', justifyContent: 'center', background: 'var(--red-tint)', borderColor: 'var(--red-tint-line)' }} onClick={() => hideRest(false)}>
          Pause läuft · {fmtClock(Math.max(0, restLeft))}
        </button>
      )}

      <div class="between mt-12" style={{ alignItems: 'flex-end' }}>
        <div class="grow">
          <div class="row" style={{ gap: '6px' }}>
            <button class="icon-btn plain" style={{ width: '32px', height: '32px' }} aria-label="Vorige Übung" disabled={i === 0} onClick={() => setIdx(i - 1)}><IconBack size={18} color={i === 0 ? 'var(--line-strong)' : 'var(--text-2)'} /></button>
            <button class="text-btn" style={{ color: 'var(--text-2)', minHeight: '32px', fontSize: '13px' }} onClick={() => setOverview(true)}>Übung {i + 1} von {workout.items.length}</button>
            <button class="icon-btn plain" style={{ width: '32px', height: '32px' }} aria-label="Nächste Übung" disabled={!adjNext} onClick={() => setIdx(i + 1)}><IconNext size={18} color={adjNext ? 'var(--text-2)' : 'var(--line-strong)'} /></button>
          </div>
          <h1 class="display display-m" style={{ fontSize: '34px' }}>{ex.name}</h1>
          <p class="small muted mt-4" style={{ fontSize: '14px' }}>{EQUIPMENT[ex.equipment]} · {item.target.sets} Sätze · {item.target.min}–{item.target.max} {type === 'time' ? 'Sek.' : 'Wdh.'}{ex.perSide ? ' je Seite' : ''}{ex.pair ? ' · kg je Hantel' : ''}</p>
          {chainNames.length > 0 && <p class="small mt-4 row superset-note"><IconLink size={16} color="var(--red-text)" /> Supersatz mit {chainNames.join(' und ')}</p>}
          {(item.ausgleich || item.swappedFrom) && (
            <p class="small mt-4 row" style={{ gap: '8px' }}>
              {item.ausgleich && <span class="tag-ausgleich">Ausgleich</span>}
              {item.swappedFrom && <span class="muted">statt {exById(item.swappedFrom)?.name}</span>}
            </p>
          )}
        </div>
        <div class="row" style={{ gap: '8px' }}>
          <button class="icon-btn square" aria-label={item.note ? 'Notiz bearbeiten' : 'Notiz hinzufügen'} onClick={openNote}><IconNote size={20} color={item.note ? 'var(--red-text)' : undefined} /></button>
          <button class="icon-btn square" aria-label="Alle Übungen" onClick={() => setOverview(true)}><IconList size={20} /></button>
          <button class="icon-btn square" aria-label={`Anleitung zu ${ex.name}`} onClick={() => navigate('exercise', { id: ex.id })}><IconInfo size={22} /></button>
        </div>
      </div>

      {settingText ? (
        <p class="small mt-8" style={{ color: 'var(--text-2)' }}>Deine Einstellung: <span style={{ color: '#fff' }}>{settingText}</span></p>
      ) : ex.settings.length ? (
        <button class="text-btn mt-4" style={{ fontSize: '14px' }} onClick={() => navigate('exercise', { id: ex.id })}>Einstellungen am Gerät speichern</button>
      ) : null}

      {item.skipped && (
        <section class="card hint mt-12" aria-label="Übersprungen">
          <IconSkip size={22} color="var(--red-text)" />
          <div class="grow">
            <p style={{ lineHeight: 1.4 }}>Diese Übung hast du übersprungen.</p>
            <button class="text-btn" style={{ minHeight: '36px' }} onClick={() => resumeExercise(i)}>Jetzt nachholen</button>
          </div>
        </section>
      )}

      {view === 'me' ? (
        <section class="card hint mt-12" aria-label="Hinweis">
          {hint.up ? <IconUp size={22} color="var(--red-text)" /> : <IconInfo size={22} color="var(--red-text)" />}
          <p style={{ lineHeight: 1.4 }}><strong class="red-text">{hint.title}</strong> {hint.text}</p>
        </section>
      ) : (
        <p class="small muted mt-12">Du trägst gerade die Sätze von {workout.partnerName} ein. „Letztes Mal“ zeigt seine Werte aus den letzten 6 Wochen.</p>
      )}

      {hits.length > 0 && (
        <section class="card mt-12 schonung" aria-label="Schonung">
          <p style={{ fontWeight: 700 }}>Belastet {hits.map((h) => `${painLabel(h.area, h.side)} (${h.latest.level}/10)`).join(' und ')}</p>
          {hits.some((h) => h.warn) && <p class="small mt-4">Mit Warnzeichen eingetragen: lieber auslassen und abklären lassen.</p>}
          {canSwap ? (alts.length ? (
            <>
              <p class="small muted mt-4">Schonender wäre:</p>
              <div class="stack mt-8" style={{ gap: '6px' }}>
                {alts.map((id) => <button key={id} class="btn secondary small-btn" onClick={() => { replaceExercise(i, id); toast(`Getauscht gegen ${exById(id).name}`); }}>Tauschen gegen {exById(id).name}</button>)}
              </div>
            </>
          ) : <p class="small muted mt-4">Keine schonende Alternative gefunden. Lieber überspringen oder nur so leicht, dass es nicht wehtut.</p>)
            : <p class="small muted mt-4">Tut es weh, hör auf. Tauschen geht nur, solange noch kein Satz abgehakt ist.</p>}
        </section>
      )}

      {view === 'me' && item.last?.note && !item.note && (
        <button class="note-line mt-8" onClick={openNote}><IconNote size={16} color="var(--text-2)" /><span><span class="muted">Notiz vom letzten Mal:</span> {item.last.note}</span></button>
      )}
      {item.note && (
        <button class="note-line mt-8" onClick={openNote}><IconNote size={16} color="var(--red-text)" /><span><span class="muted">Deine Notiz:</span> {item.note}</span></button>
      )}

      {pMode && (
        <div class="mt-12">
          <Segmented label="Wessen Sätze" value={view} onChange={setView} options={[{ value: 'me', label: 'Du' }, { value: 'partner', label: workout.partnerName }]} />
        </div>
      )}

      {ex.assist && (
        <div class="chips mt-12" role="group" aria-label="Unterstützung mit Band">
          {ASSIST.map((a) => <button key={a.value} class="chip small" aria-pressed={assistValue === a.value ? 'true' : 'false'} onClick={() => setAssist(i, a.value, view)}>{a.label}</button>)}
        </div>
      )}

      <section class="mt-16" aria-label={`Sätze ${ex.name}`}>
        <div class={`sets-head${sides ? ' sides' : ''}`}>
          <span class="center">Satz</span><span>Letztes Mal</span>
          <span class="center">{type === 'weight' ? 'kg' : type === 'bodyweight' ? '+kg' : ''}</span>
          {sides ? <><span class="center">Links</span><span class="center">Rechts</span></> : <span class="center">{type === 'time' ? 'Sek.' : 'Wdh.'}</span>}
          <span class="center">Fertig</span>
        </div>
        <div class="stack" style={{ gap: '4px' }}>
          {rows.map((s, j) => {
            const no = s.warmup ? null : workSetNo(j);
            const lastSet = s.warmup ? null : lastWork[no - 1];
            const isCur = j === currentJ;
            const isSel = j === selJ;
            const name = s.warmup ? 'Aufwärmsatz' : `Satz ${no}`;
            return (
              <div key={j} class={`set-row ${sides ? 'sides' : ''} ${isCur ? 'current' : ''} ${isSel ? 'selected' : ''} ${s.done ? 'done' : ''}`} onClick={() => setSel(j)}>
                <button class="set-no" aria-label={`${name} bearbeiten${whoText}`} aria-pressed={isSel ? 'true' : 'false'} style={{ color: s.warmup ? 'var(--text-2)' : isSel || isCur ? 'var(--red-text)' : undefined }}>{s.warmup ? <span class="warm-tag">Aufw.</span> : no}</button>
                <span class="set-last">{s.warmup ? `${s.pct || ''}${s.pct ? ' %' : ''}` : lastSet ? fmtSetShort(ex, lastSet) : '–'}</span>
                {type !== 'time' ? <span class="set-val">{fmtW(s)}</span> : <span />}
                {sides && !s.warmup ? (
                  <>
                    <span class="set-val">{fmtR(s.rL)}</span>
                    <span class="set-val">{fmtR(s.rR)}</span>
                  </>
                ) : (
                  <>
                    <span class="set-val">{fmtR(s.r)}</span>
                    {sides && <span />}
                  </>
                )}
                <button class="set-check" aria-pressed={s.done ? 'true' : 'false'} aria-label={`${name} ${s.done ? 'erledigt' : 'abhaken'}`} onClick={(e) => { e.stopPropagation(); tryToggle(j); }}>
                  {s.done ? <IconCheck size={20} color="#fff" /> : isCur ? <IconCheck size={20} color="var(--red-text)" /> : null}
                </button>
              </div>
            );
          })}
        </div>
        <div class="row mt-8">
          <button class="btn ghost grow" onClick={() => addSet(i, view)}><IconPlus size={18} /> Satz hinzufügen</button>
          <button class="btn ghost" style={{ width: '56px', padding: 0 }} aria-label="Letzten offenen Satz entfernen" onClick={() => {
            for (let k = rows.length - 1; k >= 0; k--) if (!rows[k].done) { removeSet(i, k, view); break; }
          }}><IconMinus size={18} /></button>
        </div>
        <div class="row mt-8">
          {view === 'me' && <button class="btn secondary" style={{ minHeight: '48px', fontSize: '15px', flex: '0 0 auto', width: 'auto', padding: '0 16px' }} onClick={() => setPainOpen(true)}><IconPain size={18} /> Tut weh</button>}
          {isOpenItem(item) && <button class="btn secondary grow" style={{ minHeight: '48px', fontSize: '15px', width: 'auto', minWidth: 0 }} onClick={doSkip}><IconSkip size={18} /> Übung überspringen</button>}
        </div>
      </section>

      {next && (
        <button class="card tight mt-12" style={{ width: '100%', textAlign: 'left', display: 'flex', alignItems: 'center', gap: '12px', color: '#fff' }} onClick={() => setIdx(nextIdx)}>
          <span class="grow">
            <span class="small muted" style={{ display: 'block' }}>Als Nächstes</span>
            <span style={{ display: 'block', fontSize: '16px', fontWeight: 700 }}>{nextEx.name} · {next.target.sets} × {next.target.min}–{next.target.max}</span>
            {nextSettings && <span class="small muted" style={{ display: 'block' }}>Deine Einstellung: {nextSettings}</span>}
          </span>
          <IconNext size={20} color="var(--text-2)" />
        </button>
      )}

      <div class={`actionbar${selSet ? ' stack' : ''}`}>
        {selSet && (
          <SetPanel key={`${i}-${view}-${selJ}`} ex={ex} type={type} inc={inc} target={item.target} set={selSet} sides={sides} who={whoText}
            setName={`${selSet.warmup ? 'Aufwärmsatz' : `Satz ${workSetNo(selJ)}`}${selSet.done ? ' (abgehakt)' : ''}`}
            onPatch={(patch) => updateSet(i, selJ, patch, view)} />
        )}
        <button class="btn" onClick={primary} disabled={busy}>{primaryLabel}</button>
      </div>

      {rest && !restHidden && <RestOverlay workout={workout} restLeft={restLeft} onHide={() => hideRest(true)} />}

      <Sheet open={overview} onClose={() => setOverview(false)} title="Übungen im Training">
        <ul class="list">
          {workout.items.map((it, k) => {
            const e = exById(it.ex);
            const d = it.sets.filter((s) => s.done && !s.warmup).length;
            const total = it.sets.filter((s) => !s.warmup).length;
            return (
              <Fragment key={k}>
              <li class="row">
                <button class="list-item grow" style={{ minHeight: '56px', borderColor: k === i ? 'var(--red)' : undefined }} onClick={() => { if (it.skipped) resumeExercise(k); else setIdx(k); setOverview(false); }}>
                  <span class="grow" style={{ display: 'flex', flexDirection: 'column' }}>
                    <span class="li-title" style={{ fontSize: '15px', color: it.skipped ? 'var(--text-2)' : undefined }}>{e.name}</span>
                    <span class="li-sub">{it.skipped ? <span class="red-text">Übersprungen · antippen zum Nachholen</span> : `${d} von ${total} Sätzen${it.ausgleich ? ' · Ausgleich' : ''}`}</span>
                  </span>
                  {d === total && total > 0 && <IconCheck size={18} color="var(--red-text)" />}
                </button>
                <button class="icon-btn" aria-label={`${e.name} entfernen`} onClick={() => removeExercise(k)}><IconTrash size={18} color="var(--text-2)" /></button>
              </li>
              {k < workout.items.length - 1 && (
                <li class="link-row">
                  <button class={`link-btn ${it.link ? 'on' : ''}`} aria-pressed={it.link ? 'true' : 'false'} onClick={() => toggleLink(k)}>
                    <IconLink size={16} color={it.link ? 'var(--red-text)' : 'var(--text-2)'} /> {it.link ? 'Supersatz · trennen' : 'Mit nächster als Supersatz'}
                  </button>
                </li>
              )}
              </Fragment>
            );
          })}
        </ul>
        <button class="btn ghost mt-12" onClick={() => { setOverview(false); setPicker(true); }}><IconPlus size={18} /> Übung hinzufügen</button>
        <button class="btn danger mt-12" onClick={() => { setOverview(false); setDiscardAsk(true); }}>Training verwerfen</button>
      </Sheet>
      <Sheet open={noteOpen} onClose={() => setNoteOpen(false)} title={`Notiz · ${ex.name}`}>
        <textarea class="input note-input" rows={4} maxLength={300} value={noteText} aria-label="Notiz zur Übung"
          placeholder="z. B. Schulter zwickt, nächstes Mal enger greifen" onInput={(e) => setNoteText(e.currentTarget.value)} />
        <p class="small muted mt-4">Die Notiz wird mit dem Training gespeichert und erscheint beim nächsten Mal bei dieser Übung.</p>
        <button class="btn mt-12" onClick={() => { setItemNote(i, noteText.trim()); setNoteOpen(false); }}>Speichern</button>
        {item.note && <button class="btn ghost mt-8" onClick={() => { setItemNote(i, ''); setNoteOpen(false); }}>Notiz löschen</button>}
      </Sheet>
      <ExercisePicker open={picker} onClose={() => setPicker(false)} onPick={addExercise} />
      <Confirm open={finishAsk} onClose={() => setFinishAsk(false)} title="Training beenden?" confirm="Beenden"
        text={finishText}
        onConfirm={doFinish} />
      <Confirm open={discardAsk} onClose={() => setDiscardAsk(false)} title="Training verwerfen?" confirm="Verwerfen" text="Die Sätze dieses Trainings werden nicht gespeichert." onConfirm={discardWorkout} />
      <PainSheet open={painOpen} onClose={() => setPainOpen(false)} exId={item.ex} areas={exLoads(item.ex).length ? exLoads(item.ex) : null} />
    </main>
  );
}

function RestOverlay({ workout, restLeft, onHide }) {
  const { rest } = workout;
  const item = workout.items[rest.i];
  const ex = exById(item.ex);
  const saved = item.sets[rest.j];
  const total = Math.max(rest.total, restLeft);
  const r = 120; const c = 2 * Math.PI * r;
  const frac = Math.max(0, Math.min(1, restLeft / total));
  const cur = workout.items[workout.idx];
  const nextItem = cur && cur.sets.some((s) => !s.done) ? cur : workout.items[rest.i + 1];
  const nextJ = nextItem ? nextItem.sets.findIndex((s) => !s.done) : -1;
  const nextEx = nextItem ? exById(nextItem.ex) : null;
  const nextSetNo = nextJ >= 0 ? nextItem.sets.slice(0, nextJ + 1).filter((s) => !s.warmup).length : 1;
  const lastSame = item.last?.sets?.[item.sets.slice(0, rest.j + 1).filter((s) => !s.warmup).length - 1];
  const diff = lastSame && saved && exType(ex) !== 'time' && saved.w === lastSame.w ? saved.r - lastSame.r : null;
  return (
    <div class="sheet-backdrop" style={{ alignItems: 'stretch', background: 'var(--bg)' }}>
      <main class="screen has-actionbar" style={{ width: '100%', maxWidth: '480px', overflow: 'auto' }} role="dialog" aria-label="Pause">
        <div class="topbar">
          <button class="icon-btn" aria-label="Zurück zum Training, Pause läuft weiter" onClick={onHide}><IconBack /></button>
          <h1 class="display display-s">Pause</h1>
          <span class="spacer-44" />
        </div>
        <div class="ring-wrap">
          <svg role="img" aria-label={`Noch ${fmtClock(restLeft)} Pause`} width="260" height="260" viewBox="0 0 260 260">
            <circle cx="130" cy="130" r={r} fill="none" stroke="#26272d" stroke-width="14" />
            <circle cx="130" cy="130" r={r} fill="none" stroke="#e30613" stroke-width="14" stroke-linecap="round" stroke-dasharray={`${(c * frac).toFixed(1)} ${c.toFixed(1)}`} transform="rotate(-90 130 130)" />
          </svg>
          <div>
            <p class="display" style={{ fontSize: '84px' }}>{fmtClock(Math.max(0, restLeft))}</p>
            <p class="muted mt-4">von {fmtClock(rest.total)} Pause</p>
          </div>
        </div>
        <div class="row mt-20">
          <button class="btn secondary" onClick={() => adjustRest(-15)}>−15 s</button>
          <button class="btn secondary" onClick={() => adjustRest(15)}>+15 s</button>
        </div>
        {saved && (
          <section class="card tight row mt-20" aria-label="Gespeicherter Satz">
            <span class="avatar" style={{ width: '36px', height: '36px', background: 'var(--red)', borderColor: 'var(--red)' }}><IconCheck size={18} color="#fff" /></span>
            <span class="grow">
              <span class="small muted" style={{ display: 'block' }}>Satz gespeichert · {ex.name}</span>
              <span class="num" style={{ fontSize: '20px' }}>{fmtSetShort(ex, saved)}{exType(ex) === 'weight' ? '' : ''}</span>
            </span>
            {diff > 0 && <span class="small red-text" style={{ fontWeight: 600 }}>+{diff} Wdh.</span>}
          </section>
        )}
        {nextItem && (
          <section class="card tight mt-8" aria-label="Nächster Satz">
            <p class="small muted">Als Nächstes · {nextEx.name}</p>
            <div class="between mt-4">
              <p style={{ fontWeight: 700, fontSize: '17px' }}>Satz {nextSetNo} von {nextItem.target.sets}</p>
              <p class="num" style={{ fontSize: '20px' }}>{nextItem.sets.find((s) => !s.done && !s.warmup)?.w ? `${fmtNum(nextItem.sets.find((s) => !s.done && !s.warmup).w)} kg × ` : ''}{nextItem.target.min}–{nextItem.target.max}</p>
            </div>
          </section>
        )}
        <div class="actionbar"><button class="btn" onClick={() => endRest()}>Pause beenden</button></div>
      </main>
    </div>
  );
}
