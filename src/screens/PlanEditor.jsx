import { useState } from 'preact/hooks';
import { useAppState, back, replace, findPlan, savePlan, toast } from '../state.js';
import { TopBar, Sheet, Switch, Segmented, Confirm } from '../components/ui.jsx';
import { ExercisePicker } from '../components/ExercisePicker.jsx';
import { IconPlus, IconMinus, IconTrash, IconDown, IconNext, IconArrowUpDown, IconLink } from '../components/Icons.jsx';
import { BUILTIN_PLANS, hasCircuit } from '../data/plans.js';
import { exById } from '../data/exercises.js';
import { uid, fmtClock } from '../lib/calc.js';

const clone = (x) => JSON.parse(JSON.stringify(x));
const dayLetter = (k) => String.fromCharCode(65 + k);

function initialDraft({ id, copyOf, single }) {
  if (id) { const p = findPlan(id); if (p) return clone({ id: p.id, kind: p.kind, name: p.name, weeks: p.weeks, visibility: p.visibility || 'all', days: p.days }); }
  if (copyOf) { const p = findPlan(copyOf); if (p) return clone({ kind: p.kind, name: `${p.name} (meine Version)`, weeks: Math.min(6, p.weeks), visibility: 'all', days: p.days.map((d) => ({ ...d, id: uid() })) }); }
  if (single) return { kind: 'single', name: '', weeks: 1, visibility: 'all', days: [{ id: uid(), name: '', items: [] }] };
  return { name: '', weeks: 6, visibility: 'all', days: [{ id: uid(), name: 'Tag A', items: [] }] };
}

export function PlanEditor(params) {
  const [draft, setDraft] = useState(() => initialDraft(params));
  const [open, setOpen] = useState(0);
  const [picker, setPicker] = useState(null); // Index des Tages
  const [edit, setEdit] = useState(null); // { d, i }
  const [leave, setLeave] = useState(false);
  const [err, setErr] = useState('');
  const isNew = !params.id && !params.copyOf;
  const single = draft.kind === 'single';
  const change = (fn) => setDraft((d) => { const n = clone(d); fn(n); return n; });

  const save = async () => {
    if (!draft.name.trim()) { setErr(single ? 'Gib dem Einzeltag einen Namen.' : 'Gib dem Plan einen Namen.'); window.scrollTo(0, 0); return; }
    if (draft.days.some((d) => !d.items.length)) { setErr(single ? 'Der Einzeltag braucht mindestens eine Übung.' : 'Jeder Trainingstag braucht mindestens eine Übung.'); return; }
    const toSave = single ? { ...draft, days: [{ ...draft.days[0], name: draft.name.trim() }] } : draft;
    const id = await savePlan(toSave);
    toast(single ? 'Einzeltag gespeichert' : 'Plan gespeichert');
    replace('plan', { id });
  };

  return (
    <main class="screen has-actionbar">
      <TopBar onBack={() => setLeave(true)} title={single ? (params.id ? 'Einzeltag bearbeiten' : 'Einzeltag') : params.id ? 'Plan bearbeiten' : 'Eigener Plan'} />

      <div class="field mt-12">
        <label for="pe-name">Name</label>
        <input id="pe-name" class="input" value={draft.name} placeholder={single ? 'z. B. Arme schnell' : 'z. B. Push/Pull Kraft'} onInput={(e) => { const v = e.currentTarget.value; change((d) => { d.name = v; }); }} />
      </div>
      {err && <p class="error mt-8" role="alert">{err}</p>}

      {isNew && !single && (
        <div class="mt-12">
          <p class="label">Vorlage übernehmen</p>
          <div class="chips mt-8" style={{ flexWrap: 'nowrap', overflowX: 'auto', paddingBottom: '4px' }}>
            {BUILTIN_PLANS.filter((p) => !hasCircuit(p)).map((p) => (
              <button key={p.id} class="chip small" onClick={() => change((d) => { d.days = clone(p.days).map((x) => ({ ...x, id: uid() })); if (!d.name) d.name = `${p.name} (meine Version)`; d.weeks = Math.min(6, p.weeks); })}>{p.name}</button>
            ))}
          </div>
        </div>
      )}

      {single ? (
        <SingleDay day={draft.days[0]} onAdd={() => setPicker(0)} onEdit={(i) => setEdit({ d: 0, i })} />
      ) : (<>
      <div class="mt-12">
        <p class="label">Dauer, höchstens 6 Wochen</p>
        <div class="mt-4"><Segmented label="Dauer" value={draft.weeks} onChange={(v) => change((d) => { d.weeks = v; })} options={[4, 5, 6].map((w) => ({ value: w, label: `${w} Wochen` }))} /></div>
      </div>

      <h2 class="h2 mt-16" style={{ fontSize: '16px' }}>Trainingstage</h2>
      <p class="small muted">Die Tage kommen der Reihe nach, egal an welchem Wochentag.</p>
      <div class="stack mt-8" style={{ gap: '8px' }}>
        {draft.days.map((day, k) => (
          <section key={day.id} class="card" style={{ padding: '0 14px 12px' }} aria-label={day.name}>
            <button class="between" style={{ width: '100%', minHeight: '48px', border: 0, background: 'transparent', color: '#fff', padding: 0 }} aria-expanded={open === k ? 'true' : 'false'} onClick={() => setOpen(open === k ? -1 : k)}>
              <span style={{ fontSize: '16px', fontWeight: 700 }}><span class="red-text">Tag {dayLetter(k)}</span> · {day.name || 'ohne Namen'}</span>
              <span class="row small muted" style={{ gap: '6px' }}>{day.items.length} Übungen {open === k ? <IconDown size={18} /> : <IconNext size={18} />}</span>
            </button>
            {open === k && (
              <div>
                <div class="field">
                  <label for={`day-${k}`}>Name des Tages</label>
                  <input id={`day-${k}`} class="input" value={day.name} onInput={(e) => { const v = e.currentTarget.value; change((d) => { d.days[k].name = v; }); }} />
                </div>
                <ul class="divided mt-8">
                  {day.items.map((it, i) => (
                    <li key={i}>
                      <button class="row grow" style={{ border: 0, background: 'transparent', color: '#fff', minHeight: '48px', padding: 0, textAlign: 'left' }} onClick={() => setEdit({ d: k, i })}>
                        <span class="grow" style={{ fontSize: '15px' }}>{exById(it.ex).name}{it.link && i < day.items.length - 1 && <span class="small superset-tag"><IconLink size={14} color="var(--red-text)" /> Supersatz mit nächster</span>}</span>
                        <span class="small muted nowrap">{it.sets} × {it.min}–{it.max} · {fmtClock(it.rest)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
                {!day.items.length && <p class="small muted mt-8">Noch keine Übung an diesem Tag.</p>}
                <button class="btn ghost mt-8" onClick={() => setPicker(k)}><IconPlus size={18} /> Übung hinzufügen</button>
                {draft.days.length > 1 && <button class="text-btn mt-4" onClick={() => { change((d) => { d.days.splice(k, 1); }); setOpen(-1); }}><IconTrash size={16} color="var(--red-text)" /> Tag entfernen</button>}
              </div>
            )}
          </section>
        ))}
      </div>
      {draft.days.length < 6 && (
        <button class="btn ghost mt-8" onClick={() => { change((d) => { d.days.push({ id: uid(), name: `Tag ${dayLetter(d.days.length)}`, items: [] }); }); setOpen(draft.days.length); }}><IconPlus size={18} /> Trainingstag hinzufügen</button>
      )}
      </>)}

      <div class="card row mt-16">
        <div class="grow">
          <p style={{ fontWeight: 700 }}>Für alle sichtbar</p>
          <p class="small muted">{single ? 'Alle in der Gruppe können ihn sehen und trainieren' : 'Alle in der Gruppe können ihn sehen und übernehmen'}</p>
        </div>
        <Switch label="Für alle sichtbar" checked={draft.visibility !== 'private'} onChange={(v) => change((d) => { d.visibility = v ? 'all' : 'private'; })} />
      </div>

      <div class="actionbar"><button class="btn" onClick={save}>{single ? 'Einzeltag speichern' : 'Plan speichern'}</button></div>

      <ExercisePicker open={picker !== null} onClose={() => setPicker(null)} onPick={(exId) => {
        const k = picker;
        const t = exById(exId).type === 'time' ? { sets: 3, min: 30, max: 60, rest: 60 } : { sets: 3, min: 8, max: 12, rest: 90 };
        change((d) => { d.days[k].items.push({ ex: exId, ...t }); });
      }} />
      {edit && <ItemSheet item={draft.days[edit.d].items[edit.i]} count={draft.days[edit.d].items.length} index={edit.i}
        onClose={() => setEdit(null)}
        onChange={(patch) => change((d) => { Object.assign(d.days[edit.d].items[edit.i], patch); })}
        onMove={(dir) => { const { d: k, i } = edit; const j = i + dir; change((d) => { const arr = d.days[k].items; [arr[i], arr[j]] = [arr[j], arr[i]]; }); setEdit({ d: k, i: j }); }}
        onRemove={() => { const { d: k, i } = edit; change((d) => { d.days[k].items.splice(i, 1); }); setEdit(null); }} />}
      <Confirm open={leave} onClose={() => setLeave(false)} title="Ohne Speichern verlassen?" confirm="Verlassen" text="Deine Änderungen gehen verloren." onConfirm={back} />
    </main>
  );
}

// Einzeltag: nur eine Liste mit Übungen, ohne Wochen und ohne weitere Tage
function SingleDay({ day, onAdd, onEdit }) {
  return (
    <section class="card mt-16" aria-label="Übungen">
      <h2 class="h2" style={{ fontSize: '16px' }}>Übungen</h2>
      <ul class="divided mt-8">
        {day.items.map((it, i) => (
          <li key={i}>
            <button class="row grow" style={{ border: 0, background: 'transparent', color: '#fff', minHeight: '48px', padding: 0, textAlign: 'left' }} onClick={() => onEdit(i)}>
              <span class="grow" style={{ fontSize: '15px' }}>{exById(it.ex).name}{it.link && i < day.items.length - 1 && <span class="small superset-tag"><IconLink size={14} color="var(--red-text)" /> Supersatz mit nächster</span>}</span>
              <span class="small muted nowrap">{it.sets} × {it.min}–{it.max} · {fmtClock(it.rest)}</span>
            </button>
          </li>
        ))}
      </ul>
      {!day.items.length && <p class="small muted mt-8">Noch keine Übung.</p>}
      <button class="btn ghost mt-8" onClick={onAdd}><IconPlus size={18} /> Übung hinzufügen</button>
    </section>
  );
}

function Stepper({ value, onChange, min = 1, max = 10, label }) {
  return (
    <div class="row" role="group" aria-label={label}>
      <button class="icon-btn" aria-label={`${label} weniger`} onClick={() => onChange(Math.max(min, value - 1))}><IconMinus size={18} /></button>
      <span class="num center" style={{ fontSize: '26px', width: '48px' }}>{value}</span>
      <button class="icon-btn" aria-label={`${label} mehr`} onClick={() => onChange(Math.min(max, value + 1))}><IconPlus size={18} /></button>
    </div>
  );
}

function ItemSheet({ item, onChange, onClose, onMove, onRemove, index, count }) {
  const ex = exById(item.ex);
  const unit = ex.type === 'time' ? 'Sekunden' : 'Wiederholungen';
  return (
    <Sheet open onClose={onClose} title={ex.name}>
      <div class="between"><span class="label">Sätze</span><Stepper label="Sätze" value={item.sets} onChange={(v) => onChange({ sets: v })} /></div>
      <div class="between mt-12"><span class="label">{unit} von</span><Stepper label={`${unit} von`} value={item.min} min={1} max={ex.type === 'time' ? 180 : 30} onChange={(v) => onChange({ min: v, max: Math.max(v, item.max) })} /></div>
      <div class="between mt-12"><span class="label">{unit} bis</span><Stepper label={`${unit} bis`} value={item.max} min={1} max={ex.type === 'time' ? 180 : 30} onChange={(v) => onChange({ max: v, min: Math.min(v, item.min) })} /></div>
      <p class="label mt-16">Pause</p>
      <div class="chips mt-8">
        {[45, 60, 90, 120, 150, 180].map((s) => <button key={s} class="chip small" aria-pressed={item.rest === s ? 'true' : 'false'} onClick={() => onChange({ rest: s })}>{fmtClock(s)}</button>)}
      </div>
      {index < count - 1 && (
        <div class="row mt-16">
          <div class="grow">
            <p style={{ fontWeight: 700 }}>Supersatz mit der nächsten Übung</p>
            <p class="small muted">Beide im Wechsel, Pause erst nach der zweiten</p>
          </div>
          <Switch label="Supersatz mit der nächsten Übung" checked={!!item.link} onChange={(v) => onChange({ link: v })} />
        </div>
      )}
      <div class="row mt-16">
        <button class="btn secondary" disabled={index === 0} onClick={() => onMove(-1)}><IconArrowUpDown size={18} /> Nach oben</button>
        <button class="btn secondary" disabled={index === count - 1} onClick={() => onMove(1)}>Nach unten</button>
      </div>
      <button class="btn danger mt-8" onClick={onRemove}><IconTrash size={18} color="var(--red-text)" /> Übung entfernen</button>
      <button class="btn mt-8" onClick={onClose}>Fertig</button>
    </Sheet>
  );
}
