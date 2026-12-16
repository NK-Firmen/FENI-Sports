// Zirkel: Stationen auf Zeit mit Countdown, Tönen und wachem Bildschirm
import { useEffect, useState } from 'preact/hooks';
import {
  useAppState, navigate, goTab, discardWorkout, setCircuit, setStationWeight, circuitStart, circuitTick,
  circuitPause, circuitResume, circuitSkip, finishCircuit, circuitStationsDone, swapStation, resetStations, toast, setStationReps, lastStationReps
} from '../state.js';
import { Confirm, Sheet } from '../components/ui.jsx';
import { RepStepper } from '../components/RepStepper.jsx';
import { IconBack, IconInfo, IconMinus, IconPlus, IconPlay, IconSkip } from '../components/Icons.jsx';
import { exById, exType, exInc, EQUIPMENT } from '../data/exercises.js';
import { circuitSeconds, CIRCUIT_OPTIONS, HOME_CIRCUIT_OPTIONS } from '../data/plans.js';
import { fmtClock, fmtNum } from '../lib/calc.js';
import { ValueStepper } from '../components/ValueStepper.jsx';
import { beep, unlockAudio } from '../lib/sound.js';
import { keepAwake } from '../lib/wakelock.js';

let finishing = false;
const PHASE = { work: 'Los!', switch: 'Wechseln', pause: 'Rundenpause' };
const COLOR = { work: '#e30613', switch: '#8b8e98', pause: '#f5b700' };

function settingText(profile, exId) {
  const f = profile?.geraete?.[exId]?.fields || {};
  return Object.entries(f).filter(([, v]) => v).map(([k, v]) => `${k} ${v}`).join(', ');
}
const weightUnit = (ex) => (ex.pair ? 'kg je Hantel' : 'kg');

function Stepper({ label, value, onChange, min, max, step, fmt }) {
  return (
    <div class="between" style={{ minHeight: '52px' }}>
      <span style={{ fontSize: '15px', fontWeight: 600 }}>{label}</span>
      <div class="row" role="group" aria-label={label} style={{ gap: '6px' }}>
        <button class="icon-btn" aria-label={`${label} weniger`} disabled={value <= min} onClick={() => onChange(Math.max(min, value - step))}><IconMinus size={18} /></button>
        <span class="num center" style={{ fontSize: '22px', minWidth: '64px' }}>{fmt ? fmt(value) : value}</span>
        <button class="icon-btn" aria-label={`${label} mehr`} disabled={value >= max} onClick={() => onChange(Math.min(max, value + step))}><IconPlus size={18} /></button>
      </div>
    </div>
  );
}

// Gewicht einer Station: Minus und Plus im Schritt des Geräts, Zahl antippen zum Eintippen
function WeightSheet({ i, w, profile, onClose }) {
  const ex = exById(w.stations[i].ex);
  const step = exInc(ex, profile?.geraete) || 1;
  return (
    <Sheet open onClose={onClose} title={ex.name}>
      <p class="label">Gewicht ({weightUnit(ex)})</p>
      <div class="stepper-row mt-8" style={{ gridTemplateColumns: '52px minmax(0, 1fr) 52px' }}>
        <ValueStepper value={w.stations[i].w} step={step} min={0} max={500} decimal unit="kg" start={ex.equipment === 'langhantel' ? 20 : step}
          label={`Gewicht ${ex.name}`} onChange={(v) => setStationWeight(i, v && v > 0 ? v : null)} />
      </div>
      <button class="btn mt-16" onClick={onClose}>Fertig</button>
    </Sheet>
  );
}

export function Circuit() {
  const { workout: w, profile, sessions } = useAppState();
  const [, tick] = useState(0);
  const [stop, setStop] = useState(false);
  const [discard, setDiscard] = useState(false);
  const [weightOf, setWeightOf] = useState(null);
  const [swapOf, setSwapOf] = useState(null);
  const sound = profile?.prefs?.sound !== false;
  const run = w.run;
  const active = !!run && run.phase !== 'done';

  const finish = async () => {
    if (finishing) return; // Ende kann gleichzeitig vom Timer und vom Knopf kommen
    finishing = true;
    try { keepAwake(false); await finishCircuit(); navigate('summary'); } finally { finishing = false; }
  };

  useEffect(() => {
    if (!run) return undefined;
    if (run.phase === 'done') { finish(); return undefined; }
    const id = setInterval(() => {
      const ev = circuitTick();
      if (ev && sound) beep(ev === 'work' ? 1 : ev === 'done' ? 3 : 2);
      if (ev === 'done') finish();
      tick((x) => x + 1);
    }, 250);
    return () => clearInterval(id);
  }, [!!run]);
  useEffect(() => { keepAwake(active); return () => keepAwake(false); }, [active]);

  const n = w.stations.length;
  const c = w.circuit;
  const order = w.stations.map((_, k) => (w.start + k) % n);

  // ---------- Vor dem Start ----------
  if (!run) {
    const total = circuitSeconds(c, n);
    const defaults = w.defaults || [];
    const changed = defaults.some((d, k) => w.stations[k]?.ex !== d);
    const doSwap = async (i, id) => { setSwapOf(null); await swapStation(i, id); toast(`${exById(id).name} ist jetzt Station ${i + 1}`); };
    return (
      <main class="screen has-actionbar">
        <div class="topbar">
          <button class="icon-btn" aria-label="Zum Start, Zirkel bleibt vorbereitet" onClick={() => goTab('home')}><IconBack /></button>
          <p class="small muted center grow">{w.dayName}{w.partnerName ? ` · mit ${w.partnerName}` : ''}</p>
          <button class="text-btn" onClick={() => setDiscard(true)}>Abbrechen</button>
        </div>
        <h1 class="display display-l mt-8">Zirkel</h1>
        <p class="muted mt-4">{n} Stationen · {c.rounds} {c.rounds === 1 ? 'Runde' : 'Runden'} · ca. {Math.round(total / 60)} Min.</p>

        <section class="card mt-16" aria-label="Zeiten">
          <Stepper label="Arbeit" value={c.work} min={15} max={120} step={5} fmt={(v) => `${v} s`} onChange={(v) => setCircuit({ work: v })} />
          <Stepper label="Wechsel" value={c.switch} min={5} max={60} step={5} fmt={(v) => `${v} s`} onChange={(v) => setCircuit({ switch: v })} />
          <Stepper label="Runden" value={c.rounds} min={1} max={8} step={1} onChange={(v) => setCircuit({ rounds: v })} />
          <Stepper label="Pause nach jeder Runde" value={c.pause} min={0} max={300} step={15} fmt={fmtClock} onChange={(v) => setCircuit({ pause: v })} />
        </section>

        <p class="label mt-16">Startstation</p>
        <p class="small muted">Zu zweit startet ihr versetzt, zum Beispiel bei 1 und bei {Math.floor(n / 2) + 1}.</p>
        <div class="chips mt-8" role="group" aria-label="Startstation">
          {w.stations.map((_, i) => <button key={i} class="chip small" style={{ minWidth: '44px', justifyContent: 'center' }} aria-pressed={w.start === i ? 'true' : 'false'} onClick={() => setCircuit({ start: i })}>{i + 1}</button>)}
        </div>

        <p class="label mt-16">Stationen in deiner Reihenfolge</p>
        <ol class="list mt-8" aria-label="Stationen">
          {order.map((i) => {
            const st = w.stations[i]; const ex = exById(st.ex); const set = settingText(profile, st.ex);
            const weighted = exType(ex) === 'weight';
            return (
              <li key={i} class="list-item" style={{ minHeight: '60px', padding: '8px 10px 8px 12px' }}>
                <span class="num center" style={{ width: '26px', fontSize: '20px', color: 'var(--red-text)', flex: 'none' }}>{i + 1}</span>
                <span class="grow" style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                  <span style={{ fontSize: '15px', fontWeight: 700 }}>{ex.name}</span>
                  <span class="li-sub row" style={{ gap: '6px', flexWrap: 'wrap' }}>
                    {set || (ex.settings.length ? <button class="text-btn" style={{ minHeight: '28px', fontSize: '13px', padding: 0 }} onClick={() => navigate('exercise', { id: ex.id })}>{ex.settings[0]} speichern</button> : EQUIPMENT[ex.equipment])}
                    <span aria-hidden="true">·</span>
                    <button class="text-btn" style={{ minHeight: '28px', fontSize: '13px', padding: 0 }} aria-label={`${ex.name} tauschen`} onClick={() => setSwapOf(i)}>Tauschen</button>
                  </span>
                </span>
                {weighted && <><button class="set-val station-w" aria-label={`Gewicht ${ex.name}: ${st.w ? `${fmtNum(st.w, 2)} kg` : 'noch keins'}`} onClick={() => setWeightOf(i)}>{st.w ? fmtNum(st.w, 2) : '–'}</button><span class="small muted" style={{ width: '40px', flex: 'none', lineHeight: 1.15 }}>{weightUnit(ex)}</span></>}
                <button class="icon-btn plain" style={{ flex: 'none' }} aria-label={`Anleitung zu ${ex.name}`} onClick={() => navigate('exercise', { id: ex.id })}><IconInfo size={20} color="var(--text-2)" /></button>
              </li>
            );
          })}
        </ol>
        {changed && <button class="text-btn mt-8" style={{ width: '100%', justifyContent: 'center' }} onClick={async () => { await resetStations(); toast('Stationen auf Standard zurückgesetzt'); }}>Stationen auf Standard zurücksetzen</button>}

        {swapOf !== null && (() => {
          const i = swapOf; const cur = w.stations[i].ex; const def = defaults[i];
          const used = new Set(w.stations.map((x) => x.ex));
          return (
            <Sheet open onClose={() => setSwapOf(null)} title={`Station ${i + 1} tauschen`}>
              <p class="small muted">Jetzt: {exById(cur).name}. Die App merkt sich deine Wahl für die Zirkel-Programme.</p>
              {def && def !== cur && (
                <button class="list-item mt-12" style={{ minHeight: '52px' }} onClick={() => doSwap(i, def)}>
                  <span class="grow" style={{ display: 'flex', flexDirection: 'column' }}><span class="li-sub">Standard</span><span class="li-title" style={{ fontSize: '15px' }}>{exById(def).name}</span></span>
                </button>
              )}
              {(w.home ? HOME_CIRCUIT_OPTIONS : CIRCUIT_OPTIONS).map((g) => {
                const ids = g.ids.filter((id) => !used.has(id));
                if (!ids.length) return null;
                return (
                  <section key={g.name} class="mt-16" aria-label={g.name}>
                    <p class="label">{g.name}</p>
                    <ul class="list mt-8">
                      {ids.map((id) => { const e = exById(id); return (
                        <li key={id}>
                          <button class="list-item" style={{ minHeight: '52px' }} onClick={() => doSwap(i, id)}>
                            <span class="grow" style={{ display: 'flex', flexDirection: 'column' }}>
                              <span class="li-title" style={{ fontSize: '15px' }}>{e.name}</span>
                              <span class="li-sub">{e.setup || EQUIPMENT[e.equipment]}</span>
                            </span>
                          </button>
                        </li>
                      ); })}
                    </ul>
                  </section>
                );
              })}
            </Sheet>
          );
        })()}

        <div class="actionbar"><button class="btn" onClick={() => { unlockAudio(); keepAwake(true); circuitStart(); if (sound) beep(1); }}><IconPlay /> Zirkel starten</button></div>
        {weightOf !== null && <WeightSheet i={weightOf} w={w} profile={profile} onClose={() => setWeightOf(null)} />}
        <Confirm open={discard} onClose={() => setDiscard(false)} title="Zirkel abbrechen?" confirm="Abbrechen" text="Der Zirkel wird nicht gespeichert." onConfirm={discardWorkout} />
      </main>
    );
  }

  // ---------- Läuft ----------
  const phase = run.phase === 'done' ? 'work' : run.phase;
  const dur = phase === 'work' ? c.work : phase === 'switch' ? c.switch : c.pause;
  const leftMs = run.paused ? run.left : run.endsAt - Date.now();
  const left = Math.max(0, Math.ceil(leftMs / 1000));
  // Bei Arbeit die aktuelle Station, bei Wechsel und Pause die kommende
  const pos = phase === 'work' ? run.k : phase === 'switch' ? run.k + 1 : 0;
  const idx = order[Math.min(pos, n - 1)];
  const st = w.stations[idx]; const ex = exById(st.ex); const set = settingText(profile, st.ex);
  const afterPos = phase === 'work' ? (run.k < n - 1 ? run.k + 1 : null) : null;
  const after = afterPos !== null ? exById(w.stations[order[afterPos]].ex) : null;
  const round = phase === 'pause' ? run.round + 1 : run.round;
  const r = 118; const circ = 2 * Math.PI * r;
  const frac = dur ? Math.max(0, Math.min(1, leftMs / (dur * 1000))) : 0;
  const done = circuitStationsDone(w);

  return (
    <main class="screen has-actionbar">
      <div class="topbar">
        <button class="icon-btn" aria-label="Zum Start, Zirkel läuft weiter" onClick={() => goTab('home')}><IconBack /></button>
        <div class="center grow">
          <p class="num" style={{ fontSize: '20px', lineHeight: 1.1 }}>Runde {round} von {c.rounds}</p>
          <p class="small muted">Station {pos + 1} von {n}{w.partnerName ? ` · mit ${w.partnerName}` : ''}</p>
        </div>
        <button class="text-btn" onClick={() => setStop(true)}>Beenden</button>
      </div>

      <p class="center mt-8" style={{ fontSize: '18px', fontWeight: 700, color: COLOR[phase] }}>{run.paused ? 'Angehalten' : PHASE[phase]}</p>
      <div class="ring-wrap" style={{ marginTop: '4px' }}>
        <svg role="img" aria-label={`${PHASE[phase]}, noch ${left} Sekunden`} width="256" height="256" viewBox="0 0 256 256">
          <circle cx="128" cy="128" r={r} fill="none" stroke="#26272d" stroke-width="14" />
          <circle cx="128" cy="128" r={r} fill="none" stroke={COLOR[phase]} stroke-width="14" stroke-linecap="round" stroke-dasharray={`${(circ * frac).toFixed(1)} ${circ.toFixed(1)}`} transform="rotate(-90 128 128)" />
        </svg>
        <div>
          <p class="display" style={{ fontSize: '88px' }}>{phase === 'pause' ? fmtClock(left) : left}</p>
          <p class="muted mt-4">{phase === 'work' ? 'Sekunden' : phase === 'switch' ? 'bis zur nächsten Station' : 'bis zur nächsten Runde'}</p>
        </div>
      </div>

      <section class="card mt-16" aria-label={phase === 'work' ? 'Jetzt' : 'Gleich'} style={{ borderColor: phase === 'work' ? 'var(--red)' : undefined }}>
        <p class="small muted">{phase === 'work' ? 'Jetzt' : 'Gleich'} · Station {idx + 1}</p>
        <div class="between mt-4" style={{ alignItems: 'flex-start' }}>
          <h1 class="display display-m" style={{ fontSize: '30px' }}>{ex.name}</h1>
          <button class="icon-btn plain" style={{ flex: 'none' }} aria-label={`Anleitung zu ${ex.name}`} onClick={() => navigate('exercise', { id: ex.id })}><IconInfo size={22} color="var(--text-2)" /></button>
        </div>
        {(exType(ex) === 'weight' || set) && (
          <p class="mt-4" style={{ fontSize: '15px' }}>
            {exType(ex) === 'weight' && <button class="text-btn" style={{ minHeight: '32px', padding: 0, fontSize: '15px' }} onClick={() => setWeightOf(idx)}>{st.w ? `${fmtNum(st.w)} ${weightUnit(ex)}` : 'Gewicht eintragen'}</button>}
            {exType(ex) === 'weight' && set ? ' · ' : ''}{set && <span class="muted">{set}</span>}
          </p>
        )}
        {w.home && ex.perSide && <p class="small mt-8" style={{ color: 'var(--gold)' }}>Nach {Math.round(c.work / 2)} Sekunden die Seite wechseln</p>}
        {after && <p class="small muted mt-8">Danach: {after.name}</p>}
      </section>

      {(phase === 'switch' || phase === 'pause') && (() => {
        // Gerade geschaffte Station: Wiederholungen festhalten (Vorschlag aus der Runde davor oder dem letzten Zirkel); nicht bei Halteübungen
        const sIdx = order[run.k];
        const sx = w.stations[sIdx];
        if (w.home && exType(exById(sx.ex)) === 'time') return null;
        const roundDone = run.round;
        const val = sx.reps?.[roundDone - 1];
        const before = sx.reps?.[roundDone - 2];
        const prev = lastStationReps(sx.ex, sessions);
        const suggestion = before ?? prev?.perRound?.[roundDone - 1] ?? prev?.perRound?.[0] ?? null;
        return (
          <section class="card tight row mt-12" aria-label="Wiederholungen der letzten Station">
            <div class="grow">
              <p class="small muted">Gerade geschafft</p>
              <p style={{ fontWeight: 700 }}>{exById(sx.ex).name}</p>
            </div>
            <RepStepper value={val} suggestion={suggestion ?? 10} onChange={(v) => setStationReps(sIdx, roundDone, v)} />
          </section>
        );
      })()}

      <div class="row mt-12">
        <button class="btn secondary" onClick={() => (run.paused ? circuitResume() : circuitPause())}>{run.paused ? 'Weiter' : 'Anhalten'}</button>
        <button class="btn secondary" onClick={() => { const ev = circuitSkip(); if (ev && sound) beep(ev === 'work' ? 1 : ev === 'done' ? 3 : 2); if (ev === 'done') finish(); }}><IconSkip size={18} /> Überspringen</button>
      </div>
      <p class="small muted center mt-12">{done} von {n * c.rounds} Stationen geschafft</p>

      <div class="actionbar"><button class="btn secondary" onClick={() => setStop(true)}>Zirkel beenden</button></div>

      {weightOf !== null && <WeightSheet i={weightOf} w={w} profile={profile} onClose={() => setWeightOf(null)} />}
      <Confirm open={stop} onClose={() => setStop(false)} title="Zirkel beenden?" confirm="Beenden"
        text={done ? `Gespeichert werden die ${done} geschafften Stationen.` : 'Noch ist keine Station geschafft, deshalb wird nichts gespeichert.'} onConfirm={finish} />
    </main>
  );
}
