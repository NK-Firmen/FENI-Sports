// Schmerz eintragen: Bereich (mit Seite), Stärke, wann es wehtut, Warnzeichen, Notiz
import { useEffect, useState } from 'preact/hooks';
import { savePainEntry, toast, useAppState } from '../state.js';
import { Sheet, Segmented } from './ui.jsx';
import { IconCheck } from './Icons.jsx';
import { PAIN_AREAS, PAIN_WHEN, RED_FLAGS, areaById, LEVEL_WARN, levelColor } from '../data/pain.js';
import { exById } from '../data/exercises.js';

const SIDES = [{ value: 'rechts', label: 'Rechts' }, { value: 'links', label: 'Links' }, { value: 'beide', label: 'Beide' }];

export function PainSheet({ open, onClose, area: area0, side: side0, exId, areas, level: level0 }) {
  const { pain } = useAppState();
  const [area, setArea] = useState(area0 || '');
  const [side, setSide] = useState(side0 || 'rechts');
  const [level, setLevel] = useState(null);
  const [when, setWhen] = useState([]);
  const [flags, setFlags] = useState([]);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!open) return;
    const list = areas && areas.length ? areas : null;
    setArea(area0 || (list && list.length === 1 ? list[0] : ''));
    setSide(side0 || 'rechts');
    setLevel(level0 ?? null);
    setWhen(exId ? ['uebung'] : []);
    setFlags([]); setNote(''); setBusy(false);
  }, [open]);
  const a = areaById(area);
  const choose = areas && areas.length ? areas : PAIN_AREAS.map((x) => x.id);
  const toggle = (list, set, id) => set(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  const ex = exId ? exById(exId) : null;
  const save = async () => {
    if (!a) { toast('Wähle zuerst den Bereich.'); return; }
    if (level === null) { toast('Wähle, wie stark es wehtut.'); return; }
    setBusy(true);
    try {
      await savePainEntry({ area, side: a.sides ? side : '', level, when, flags, note, exId });
      toast(level === 0 ? 'Als beschwerdefrei eingetragen' : 'Eingetragen');
      onClose(true);
    } catch {
      toast(pain?.error === 'rules' ? 'Die Schmerzkarte ist noch nicht freigeschaltet.' : 'Speichern hat nicht geklappt.');
      setBusy(false);
    }
  };
  return (
    <Sheet open={open} onClose={() => onClose(false)} title={a ? a.name : 'Wo tut es weh?'}>
      {ex && <p class="small muted">Bei {ex.name}</p>}
      {(!area0 || choose.length > 1) && (
        <div class="chips mt-8" role="group" aria-label="Bereich">
          {choose.map((id) => <button key={id} class="chip small" aria-pressed={area === id ? 'true' : 'false'} onClick={() => setArea(id)}>{areaById(id).name}</button>)}
        </div>
      )}
      {a && a.sides && <div class="mt-12"><Segmented label="Seite" value={side} onChange={setSide} options={SIDES} /></div>}

      <p class="label mt-16">Wie stark?</p>
      <div class="pain-levels mt-8" role="group" aria-label="Stärke von 0 bis 10">
        {Array.from({ length: 11 }).map((_, k) => (
          <button key={k} class="chip small" aria-pressed={level === k ? 'true' : 'false'} aria-label={k === 0 ? '0, beschwerdefrei' : String(k)}
            style={level === k && k > 0 ? { background: levelColor(k), borderColor: levelColor(k), color: k >= LEVEL_WARN ? '#fff' : '#111214' } : undefined}
            onClick={() => setLevel(k)}>{k}</button>
        ))}
      </div>
      <p class="small muted mt-4">0 = beschwerdefrei, 10 = stärkster vorstellbarer Schmerz</p>

      {level > 0 && (
        <>
          <p class="label mt-16">Wann tut es weh?</p>
          <div class="chips mt-8" role="group" aria-label="Wann">
            {PAIN_WHEN.map((w) => <button key={w.id} class="chip small" aria-pressed={when.includes(w.id) ? 'true' : 'false'} onClick={() => toggle(when, setWhen, w.id)}>{w.label}</button>)}
          </div>
          <p class="label mt-16">Trifft etwas davon zu?</p>
          <ul class="stack mt-8" style={{ gap: '6px' }} aria-label="Warnzeichen">
            {RED_FLAGS.map((f) => {
              const on = flags.includes(f.id);
              return (
                <li key={f.id}>
                  <button class="check-row" role="checkbox" aria-checked={on ? 'true' : 'false'} onClick={() => toggle(flags, setFlags, f.id)}>
                    <span class={`check-box${on ? ' on' : ''}`}>{on && <IconCheck size={16} color="#fff" />}</span>
                    <span>{f.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          {(flags.length > 0 || level >= LEVEL_WARN) && (
            <p class="banner mt-12 warn-banner">Bitte lass das ärztlich oder physiotherapeutisch abklären. Bis dahin schont die App den Bereich und schlägt keine Übungen dafür vor.</p>
          )}
        </>
      )}
      <div class="field mt-16">
        <label for="pain-note">Notiz (optional)</label>
        <textarea id="pain-note" class="input note-input" rows={2} maxLength={300} value={note} placeholder="z. B. seit dem Bankdrücken am Montag" onInput={(e) => setNote(e.currentTarget.value)} />
      </div>
      <button class="btn mt-16" disabled={busy} onClick={save}>{busy ? 'Speichert …' : 'Speichern'}</button>
    </Sheet>
  );
}
