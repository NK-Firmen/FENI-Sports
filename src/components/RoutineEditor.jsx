// Aufwärmen oder Dehnen anpassen: Übungen entfernen, hinzufügen, Dauer oder Wiederholungen ändern, zurücksetzen
import { useEffect, useState } from 'preact/hooks';
import { useAppState, saveRoutine, toast } from '../state.js';
import { Sheet } from './ui.jsx';
import { IconTrash, IconPlus, IconDown } from './Icons.jsx';
import { ROUTINE_CATALOG, ROUTINE_TITLE, FOCUS_NAME, routineItems, defaultIds, baseValue, unitText } from '../data/routines.js';

const MAX = { seconds: 600, reps: 100 };

export function RoutineEditor({ open, onClose, kind, focus }) {
  const { profile, store } = useAppState();
  const cat = ROUTINE_CATALOG[kind];
  const [list, setList] = useState([]);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!open) return;
    setList(routineItems(kind, focus, profile?.routines?.[kind]?.[focus]).map((it) => ({ id: it.id, v: String(baseValue(it)) })));
    setAdding(false);
  }, [open]);

  const available = Object.values(cat).filter((it) => !list.some((x) => x.id === it.id));
  const setValue = (i, v) => setList(list.map((x, k) => (k === i ? { ...x, v: v.replace(/[^0-9]/g, '') } : x)));
  const remove = (i) => setList(list.filter((_, k) => k !== i));
  const add = (it) => { setList([...list, { id: it.id, v: String(baseValue(it)) }]); setAdding(false); };
  const reset = () => setList(defaultIds(kind, focus).map((id) => ({ id, v: String(baseValue(cat[id])) })));

  const save = async () => {
    for (const x of list) {
      const it = cat[x.id]; const n = Number(x.v); const max = it.seconds ? MAX.seconds : MAX.reps;
      if (!(n >= 1 && n <= max)) { toast(`${it.name}: bitte eine Zahl von 1 bis ${max} eintragen.`); return; }
    }
    setBusy(true);
    try { await saveRoutine(kind, focus, list); toast(`${ROUTINE_TITLE[kind]} gespeichert`); onClose(); }
    catch (err) { toast(store.errorText(err)); } finally { setBusy(false); }
  };

  return (
    <Sheet open={open} onClose={onClose} title={`${ROUTINE_TITLE[kind]} anpassen`}>
      <p class="small muted">Gilt für alle deine {FOCUS_NAME[focus] || 'Ganzkörper'}-Tage.</p>
      <ul class="list mt-12" aria-label="Übungen">
        {list.map((x, i) => {
          const it = cat[x.id];
          return (
            <li key={x.id} class="row" style={{ gap: '8px' }}>
              <div class="list-item grow" style={{ minHeight: '60px', padding: '8px 10px 8px 14px' }}>
                <span class="grow" style={{ fontSize: '15px', fontWeight: 600, lineHeight: 1.25 }}>{it.name}</span>
                <input class="set-input" style={{ width: '58px', flex: 'none' }} type="text" inputMode="numeric" enterKeyHint="done"
                  aria-label={`${it.name}, ${it.seconds ? 'Sekunden' : 'Wiederholungen'}`} value={x.v}
                  onInput={(e) => setValue(i, e.currentTarget.value)} onFocus={(e) => e.currentTarget.select()} />
                <span class="small muted" style={{ width: '62px', flex: 'none', lineHeight: 1.2 }}>{unitText(it)}</span>
              </div>
              <button class="icon-btn" aria-label={`${it.name} entfernen`} onClick={() => remove(i)}><IconTrash size={18} color="var(--text-2)" /></button>
            </li>
          );
        })}
      </ul>
      {!list.length && <p class="empty">Noch keine Übung in der Liste.</p>}

      <button class="btn ghost mt-12" aria-expanded={adding ? 'true' : 'false'} onClick={() => setAdding(!adding)} disabled={!available.length}>
        <IconPlus size={18} /> Übung hinzufügen {adding && <IconDown size={18} />}
      </button>
      {adding && (
        <ul class="list mt-8" aria-label="Übung hinzufügen">
          {available.map((it) => (
            <li key={it.id}>
              <button class="list-item" style={{ minHeight: '52px' }} onClick={() => add(it)}>
                <span class="grow" style={{ display: 'flex', flexDirection: 'column' }}>
                  <span class="li-title" style={{ fontSize: '15px' }}>{it.name}</span>
                  <span class="li-sub">{baseValue(it)} {unitText(it)}</span>
                </span>
                <IconPlus size={18} color="var(--red-text)" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <button class="btn mt-16" disabled={busy || !list.length} onClick={save}>Speichern</button>
      <button class="text-btn mt-8" style={{ width: '100%', justifyContent: 'center' }} onClick={reset}>Auf Standard zurücksetzen</button>
    </Sheet>
  );
}
