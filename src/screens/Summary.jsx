import { useState } from 'preact/hooks';
import { useAppState, navigate, goTab, saveSingleDay, toast } from '../state.js';
import { Redirect, Sheet } from '../components/ui.jsx';
import { IconClose, IconMedal, IconUp } from '../components/Icons.jsx';
import { exById } from '../data/exercises.js';
import { FOCUS_LABEL, routineItems, routineMinutes } from '../data/routines.js';
import { fmtMinutes, fmtInt, fmtBest } from '../lib/calc.js';

export function Summary() {
  const { lastSummary, profile } = useAppState();
  const [saveOpen, setSaveOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const [name, setName] = useState('');
  if (!lastSummary) return <Redirect />;
  const { session, next, free, dayItems } = lastSummary;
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

      <div class="actionbar">
        <button class="btn secondary" onClick={() => goTab('home')}>Später</button>
        {!empty && <button class="btn" onClick={() => navigate('stretch')}>Dehnen starten</button>}
      </div>
    </main>
  );
}
