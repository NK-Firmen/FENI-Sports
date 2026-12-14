import { useState } from 'preact/hooks';
import { useAppState, back, saveGeraet, toast } from '../state.js';
import { TopBar } from '../components/ui.jsx';
import { IconCamera, IconEdit } from '../components/Icons.jsx';
import { exById, exInc, exSubtitle, DEFAULT_INC, exType } from '../data/exercises.js';
import { computeBests, lastPerformance, fmtBest, fmtSetShort, relDay, parseNum, fmtNum } from '../lib/calc.js';

export function ExerciseDetail({ id }) {
  const { profile, sessions } = useAppState();
  const ex = exById(id);
  const saved = profile?.geraete?.[id] || {};
  const [edit, setEdit] = useState(false);
  const [fields, setFields] = useState(saved.fields || {});
  const [inc, setInc] = useState(saved.inc ?? '');
  const best = computeBests(sessions)[id];
  const last = lastPerformance(id, sessions);
  const isWeight = exType(ex) === 'weight';

  const save = async () => {
    const n = parseNum(inc);
    await saveGeraet(id, { fields, inc: n === null ? null : n });
    setEdit(false);
    toast('Einstellungen gespeichert');
  };

  return (
    <main class="screen">
      <TopBar title="Anleitung" onBack={back} />
      {ex.photo ? <img class="photo mt-12" src={ex.photo} alt={`Foto: ${ex.name}`} /> : (
        <figure class="placeholder-photo mt-12" aria-label={`Platz für ein Foto: ${ex.name}`}>
          <IconCamera size={28} color="var(--text-2)" />
          <span>Foto vom Gerät folgt</span>
        </figure>
      )}
      <h1 class="display display-m mt-12" style={{ fontSize: '34px' }}>{ex.name}</h1>
      <p class="muted mt-4" style={{ fontSize: '14px' }}>{exSubtitle(ex)}</p>
      <div class="chips mt-8">
        {ex.muscles.map((m, k) => <span key={m} class={`tag ${k === 0 ? 'red' : ''}`} style={{ height: '30px', fontSize: '13px' }}>{m}</span>)}
      </div>

      {(best || last) && (
        <div class="stat-grid mt-12" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
          <div class="stat"><span class="num" style={{ fontSize: '22px' }}>{last ? fmtSetShort(ex, last.sets.reduce((a, b) => (isWeight ? (b.w > a.w ? b : a) : (b.r > a.r ? b : a)))) : '–'}</span><span class="small">Letztes Mal{last ? `, ${relDay(last.at)}` : ''}</span></div>
          <div class="stat"><span class="num gold" style={{ fontSize: '22px' }}>{fmtBest(ex, best)}</span><span class="small">Dein Rekord</span></div>
        </div>
      )}

      <section class="card mt-12" aria-label="Deine Einstellungen" style={{ paddingTop: '4px' }}>
        <div class="between" style={{ minHeight: '44px' }}>
          <h2 class="h2" style={{ fontSize: '16px' }}>Deine Einstellungen</h2>
          {!edit && <button class="text-btn" onClick={() => setEdit(true)}><IconEdit size={16} color="var(--red-text)" /> Ändern</button>}
        </div>
        {!edit ? (
          <div class="stat-grid" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
            {ex.settings.map((f) => (
              <div key={f} style={{ background: 'var(--raised)', borderRadius: '12px', padding: '8px 12px' }}>
                <p class="small muted">{f}</p>
                <p class="num" style={{ fontSize: '22px' }}>{saved.fields?.[f] || '–'}</p>
              </div>
            ))}
            {isWeight && (
              <div style={{ background: 'var(--raised)', borderRadius: '12px', padding: '8px 12px' }}>
                <p class="small muted">Gewichtsschritt</p>
                <p class="num" style={{ fontSize: '22px' }}>{fmtNum(exInc(ex, profile?.geraete))} kg</p>
              </div>
            )}
            {!ex.settings.length && !isWeight && <p class="small muted">Für diese Übung gibt es nichts einzustellen.</p>}
          </div>
        ) : (
          <div class="stack">
            {ex.settings.map((f) => (
              <div class="field" key={f}>
                <label for={`set-${f}`}>{f}</label>
                <input id={`set-${f}`} class="input" value={fields[f] || ''} placeholder="z. B. Stufe 4" onInput={(e) => setFields({ ...fields, [f]: e.currentTarget.value })} />
              </div>
            ))}
            {isWeight && (
              <div class="field">
                <label for="set-inc">Gewichtsschritt in kg (Standard {fmtNum(DEFAULT_INC[ex.equipment])})</label>
                <input id="set-inc" class="input" inputMode="decimal" value={inc ?? ''} placeholder={fmtNum(DEFAULT_INC[ex.equipment])} onInput={(e) => setInc(e.currentTarget.value)} />
              </div>
            )}
            <p class="small muted">Nur für dich gespeichert.</p>
            <div class="row">
              <button class="btn secondary" onClick={() => setEdit(false)}>Abbrechen</button>
              <button class="btn" onClick={save}>Speichern</button>
            </div>
          </div>
        )}
      </section>

      <section class="mt-16" aria-label="So geht's">
        <h2 class="h2" style={{ fontSize: '16px' }}>So geht's</h2>
        <ol class="steps mt-8">
          {ex.steps.map((s, k) => <li key={k}><span class="step-no" aria-hidden="true">{k + 1}</span><span>{s}</span></li>)}
        </ol>
      </section>
      <section class="mt-16" aria-label="Typische Fehler">
        <h2 class="h2" style={{ fontSize: '16px' }}>Typische Fehler</h2>
        <ul class="mt-8" style={{ color: 'var(--text-2)', fontSize: '15px', lineHeight: 1.5 }}>
          {ex.mistakes.map((m) => <li key={m}>– {m}</li>)}
        </ul>
      </section>
      {(ex.safety || ex.tip) && (
        <section class="card info mt-16">
          <p>{ex.safety || ''}{ex.safety && ex.tip ? ' ' : ''}{ex.tip || ''}</p>
        </section>
      )}
    </main>
  );
}
