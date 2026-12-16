import { useState } from 'preact/hooks';
import { useAppState, navigate, goTab, saveSingleDay, toast, updateLastSession, lastStationReps } from '../state.js';
import { RepStepper } from '../components/RepStepper.jsx';
import { Badge } from '../components/Badge.jsx';
import { erfolgById } from '../lib/erfolge.js';
import { Redirect, Sheet } from '../components/ui.jsx';
import { IconClose, IconMedal, IconUp, IconNote, IconUsers } from '../components/Icons.jsx';
import { exById, exType } from '../data/exercises.js';
import { FOCUS_LABEL, routineItems, routineMinutes } from '../data/routines.js';
import { fmtMinutes, fmtInt, fmtBest } from '../lib/calc.js';

export function Summary() {
  const { lastSummary, profile, sessions } = useAppState();
  const [saveOpen, setSaveOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const [name, setName] = useState('');
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteText, setNoteText] = useState('');
  if (!lastSummary) return <Redirect />;
  const { session, next, free, dayItems, partner, erfolge } = lastSummary;
  const neu = (erfolge || []).map(erfolgById).filter(Boolean);
  const circuit = session.mode === 'zirkel';
  const focus = session.focus || 'ganzkoerper';
  const stretches = routineItems('stretch', focus, profile?.routines?.stretch?.[focus]);
  const empty = circuit ? !session.stationsDone : !session.exercises.length;
  const canSave = free && !saved && (dayItems || []).length > 0;
  const doSave = async () => {
    if (!name.trim()) { toast('Gib dem Einzeltag einen Namen.'); return; }
    try { await saveSingleDay(name, dayItems); setSaved(true); setSaveOpen(false); toast('Einzeltag gespeichert'); } catch (e) { toast('Speichern hat nicht geklappt.'); }
  };
  return (
    <main class="screen has-actionbar">
      <div class="topbar" style={{ justifyContent: 'flex-end' }}>
        <button class="icon-btn" aria-label="Schließen" onClick={() => goTab('home')}><IconClose size={20} /></button>
      </div>
      <h1 class="display display-xl red mt-8">{empty ? 'Beendet' : 'Geschafft!'}</h1>
      <p class="muted mt-4" style={{ fontSize: '15px' }}>{session.dayName} · {fmtMinutes(session.durationSec)} Min.{session.partnerName ? ` · mit ${session.partnerName}` : ''}</p>

      {empty ? <p class="mt-16">{circuit ? 'Es wurde keine Station geschafft, deshalb ist nichts gespeichert.' : 'Es wurden keine Sätze abgehakt, deshalb ist nichts gespeichert.'}</p> : circuit ? (
        <div class="stat-grid mt-16">
          <div class="stat"><span class="num">{fmtMinutes(session.durationSec)}</span><span class="small">Minuten</span></div>
          <div class="stat"><span class="num">{session.roundsDone}</span><span class="small">von {session.circuit.rounds} Runden</span></div>
          <div class="stat"><span class="num">{session.stationsDone}</span><span class="small">Stationen</span></div>
        </div>
      ) : (
        <div class="stat-grid mt-16">
          <div class="stat"><span class="num">{fmtMinutes(session.durationSec)}</span><span class="small">Minuten</span></div>
          <div class="stat"><span class="num">{session.setCount}</span><span class="small">Sätze</span></div>
          <div class="stat"><span class="num">{fmtInt(session.volume)}</span><span class="small">kg bewegt</span></div>
        </div>
      )}

      {neu.length > 0 && (
        <section class="card mt-12 erfolg-neu" aria-label="Neue Erfolge">
          <p class="label" style={{ color: 'var(--gold)' }}>{neu.length === 1 ? 'Neuer Erfolg' : `${neu.length} neue Erfolge`}</p>
          {neu.map((d) => (
            <div key={d.id} class="row mt-12" style={{ gap: '14px' }}>
              <Badge def={d} earned size={52} />
              <div class="grow"><p style={{ fontWeight: 700, fontSize: '17px' }}>{d.name}</p><p class="small muted">{d.text}</p></div>
            </div>
          ))}
          <button class="text-btn mt-12" onClick={() => navigate('erfolge')}>Alle Erfolge ansehen</button>
        </section>
      )}

      {circuit && !empty && (() => {
        // Wiederholungen pro Station, verglichen mit dem letzten Zirkel; die allerletzte Station lässt sich hier nachtragen
        const n = session.stations.length;
        const lastIdx = (session.start + n - 1) % n;
        const lastRound = session.circuit.rounds;
        const holdOnly = (st) => session.home && exType(exById(st.ex)) === 'time';
        const needLast = session.roundsDone === lastRound && !(session.stations[lastIdx].reps?.[lastRound - 1] > 0) && !holdOnly(session.stations[lastIdx]);
        const setLast = (v) => {
          const stations = session.stations.map((st, k) => {
            if (k !== lastIdx) return st;
            const reps = [...(st.reps || [])]; while (reps.length < lastRound) reps.push(0); reps[lastRound - 1] = v;
            return { ...st, reps };
          });
          updateLastSession({ stations });
        };
        const rows = session.stations.filter((st) => !holdOnly(st)).map((st) => {
          const total = (st.reps || []).reduce((a, r) => a + (Number(r) || 0), 0);
          const prev = lastStationReps(st.ex, sessions, session.id);
          return { st, total, diff: total && prev ? total - prev.total : null };
        });
        const anyReps = rows.some((r) => r.total > 0);
        return (
          <>
            {needLast && (
              <section class="card tight row mt-12" aria-label="Letzte Station">
                <div class="grow"><p class="small muted">Letzte Station</p><p style={{ fontWeight: 700 }}>{exById(session.stations[lastIdx].ex).name}</p></div>
                <RepStepper value={null} suggestion={session.stations[lastIdx].reps?.[lastRound - 2] ?? 10} onChange={setLast} />
              </section>
            )}
            {anyReps && (
              <section class="card mt-12" aria-label="Wiederholungen pro Station">
                <h2 class="h2" style={{ fontSize: '16px' }}>Wiederholungen</h2>
                <ul class="divided mt-8">
                  {rows.map(({ st, total, diff }) => (
                    <li key={st.ex} class="between" style={{ fontSize: '15px' }}>
                      <span>{exById(st.ex).name}</span>
                      <span class="nowrap">{total ? <span class="num">{total}</span> : <span class="muted">–</span>}{diff ? <span class={`small ${diff > 0 ? 'red-text' : 'muted'}`} style={{ marginLeft: '6px', fontWeight: 600 }}>{diff > 0 ? `+${diff}` : diff}</span> : null}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        );
      })()}

      {session.prs.map((pr) => {
        const ex = exById(pr.ex);
        return (
          <section key={pr.ex} class="card gold row mt-12" aria-label="Neuer Rekord">
            <span class="avatar" style={{ width: '44px', height: '44px', background: 'var(--gold)', borderColor: 'var(--gold)' }}><IconMedal size={22} color="#111214" /></span>
            <span class="grow">
              <span class="small gold" style={{ display: 'block', fontWeight: 600 }}>Neuer Rekord</span>
              <span class="num" style={{ fontSize: '22px', display: 'block' }}>{ex.name} {fmtBest(ex, pr)}</span>
              <span class="small muted">Vorher {fmtBest(ex, { w: pr.prevW, r: pr.prevR })}</span>
            </span>
          </section>
        );
      })}

      {next.map((n) => (
        <section key={n.ex} class="card hint mt-8" aria-label="Hinweis fürs nächste Mal">
          <IconUp size={22} color="var(--red-text)" />
          <p><strong class="red-text">{exById(n.ex).name}:</strong> alle Sätze mit {n.max} Wdh. geschafft, {n.text}.</p>
        </section>
      ))}

      {partner && (
        <section class="card hint mt-8" aria-label="Training deines Partners">
          <IconUsers size={22} color="var(--red-text)" />
          {partner.circuit
            ? <p>Der Zirkel ist auch für <strong>{partner.name}</strong> gespeichert, mit Stationen, Runden und Dauer. Er erscheint automatisch in seinem FENI.</p>
            : <p>Das Training von <strong>{partner.name}</strong> ist mit gespeichert ({partner.setCount} {partner.setCount === 1 ? 'Satz' : 'Sätze'}). Es erscheint automatisch in seinem FENI.</p>}
        </section>
      )}

      {!empty && (
        <section class="card mt-12" aria-label="Anstrengung">
          <div class="between"><h2 class="h2" style={{ fontSize: '16px' }}>Wie anstrengend war's?</h2>{session.rpe ? <span class="num red-text" style={{ fontSize: '18px' }}>{session.rpe}/10</span> : null}</div>
          <div class="rpe-grid mt-8" role="group" aria-label="Anstrengung von 1 bis 10">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
              <button key={n} class="chip small" aria-pressed={session.rpe === n ? 'true' : 'false'} onClick={() => updateLastSession({ rpe: n })}>{n}</button>
            ))}
          </div>
          <div class="between small muted mt-4"><span>ganz leicht</span><span>am Limit</span></div>
        </section>
      )}

      {!empty && (
        session.note ? (
          <button class="note-line mt-8" onClick={() => { setNoteText(session.note); setNoteOpen(true); }}><IconNote size={16} color="var(--red-text)" /><span><span class="muted">Notiz zum Training:</span> {session.note}</span></button>
        ) : (
          <button class="btn ghost mt-8" onClick={() => { setNoteText(''); setNoteOpen(true); }}><IconNote size={18} /> Notiz zum Training</button>
        )
      )}

      {canSave && (
        <button class="btn secondary mt-12" onClick={() => setSaveOpen(true)}>Als Einzeltag speichern</button>
      )}
      {saved && <p class="banner mt-12">Als Einzeltag gespeichert. Du findest ihn unter Pläne.</p>}

      {session.skipped?.length > 0 && (
        <section class="card tight mt-8" aria-label="Übersprungen">
          <p class="small muted">Übersprungen</p>
          <p class="mt-4" style={{ fontSize: '15px' }}>{session.skipped.map((id) => exById(id).name).join(', ')}</p>
        </section>
      )}

      {!empty && (
        <section class="card mt-16" aria-label="Dehnen">
          <div class="between"><h2 class="h2">Jetzt dehnen</h2><span class="small muted">ca. {routineMinutes(stretches)} Min.</span></div>
          <p class="small muted mt-4">Passend zu {FOCUS_LABEL[session.focus] || 'deinem Training'}</p>
          <ul class="divided mt-8">
            {stretches.map((s) => <li key={s.name} class="between" style={{ fontSize: '15px' }}><span>{s.name}</span><span class="small muted nowrap">{s.amount}</span></li>)}
          </ul>
        </section>
      )}

      <Sheet open={saveOpen} onClose={() => setSaveOpen(false)} title="Als Einzeltag speichern">
        <p class="small muted">Die Übungen dieses Trainings werden ein Einzeltag, den du jederzeit wieder starten kannst.</p>
        <div class="field mt-12">
          <label for="single-name">Name</label>
          <input id="single-name" class="input" value={name} placeholder="z. B. Arme schnell" maxLength={40} onInput={(e) => setName(e.currentTarget.value)} />
        </div>
        <button class="btn mt-16" onClick={doSave}>Speichern</button>
      </Sheet>

      <Sheet open={noteOpen} onClose={() => setNoteOpen(false)} title="Notiz zum Training">
        <textarea class="input note-input" rows={4} maxLength={300} value={noteText} aria-label="Notiz zum Training"
          placeholder="z. B. Wenig geschlafen, trotzdem gut" onInput={(e) => setNoteText(e.currentTarget.value)} />
        <button class="btn mt-12" onClick={() => { updateLastSession({ note: noteText.trim() }); setNoteOpen(false); }}>Speichern</button>
      </Sheet>

      <div class="actionbar">
        <button class="btn secondary" onClick={() => goTab('home')}>Später</button>
        {!empty && <button class="btn" onClick={() => navigate('stretch')}>Dehnen starten</button>}
      </div>
    </main>
  );
}
