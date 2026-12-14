// Anderen Sport eintragen (Laufen, Padel …) und falsche Einträge wieder löschen
import { useState } from 'preact/hooks';
import { useAppState, saveSport, deleteSport, toast } from '../state.js';
import { Sheet, Confirm } from './ui.jsx';
import { IconTrash } from './Icons.jsx';
import { SPORTS, sportName } from '../data/sports.js';
import { parseNum, relDay, fmtDuration, DAY } from '../lib/calc.js';

const pad = (n) => String(n).padStart(2, '0');
const dayStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const QUICK = [30, 45, 60, 90];

export function SportSheet({ open, onClose }) {
  const { sports, store } = useAppState();
  const today = dayStr(new Date());
  const yesterday = dayStr(new Date(Date.now() - DAY));
  const [sport, setSport] = useState('laufen');
  const [custom, setCustom] = useState('');
  const [day, setDay] = useState(today);
  const [minutes, setMinutes] = useState('');
  const [busy, setBusy] = useState(false);
  const [del, setDel] = useState(null);
  const recent = sports.slice(0, 6);
  const min = parseNum(minutes);

  const save = async () => {
    if (sport === 'sonstiges' && !custom.trim()) { toast('Wie heißt die Sportart?'); return; }
    if (!day || day > today) { toast('Bitte einen Tag bis heute wählen.'); return; }
    if (!(min >= 1 && min <= 600)) { toast('Bitte die Dauer in Minuten eintragen.'); return; }
    setBusy(true);
    try {
      const e = await saveSport({ sport, name: custom, day, minutes: Math.round(min) });
      toast(`${sportName(e)} gespeichert`);
      setMinutes(''); setCustom(''); setDay(today);
      onClose();
    } catch (err) { toast(store.errorText(err)); } finally { setBusy(false); }
  };

  return (
    <>
      <Sheet open={open} onClose={onClose} title="Anderen Sport eintragen">
        <p class="label">Sportart</p>
        <div class="chips mt-8">
          {SPORTS.map((s) => <button key={s.id} class="chip" aria-pressed={sport === s.id ? 'true' : 'false'} onClick={() => setSport(s.id)}>{s.name}</button>)}
        </div>
        {sport === 'sonstiges' && (
          <div class="field mt-12">
            <label for="sp-name">Name der Sportart</label>
            <input id="sp-name" class="input" value={custom} placeholder="z. B. Fußball" maxLength={40} onInput={(e) => setCustom(e.currentTarget.value)} />
          </div>
        )}

        <p class="label mt-16">Tag</p>
        <div class="row mt-8" style={{ gap: '8px', flexWrap: 'wrap' }}>
          <button class="chip" aria-pressed={day === today ? 'true' : 'false'} onClick={() => setDay(today)}>Heute</button>
          <button class="chip" aria-pressed={day === yesterday ? 'true' : 'false'} onClick={() => setDay(yesterday)}>Gestern</button>
          <input class="input grow" type="date" aria-label="Anderer Tag" max={today} value={day} onInput={(e) => setDay(e.currentTarget.value)} style={{ width: 'auto', minWidth: '150px' }} />
        </div>

        <p class="label mt-16">Dauer</p>
        <div class="chips mt-8">
          {QUICK.map((q) => <button key={q} class="chip" aria-pressed={min === q ? 'true' : 'false'} onClick={() => setMinutes(String(q))}>{q} Min.</button>)}
        </div>
        <div class="field mt-8">
          <label for="sp-min">Minuten</label>
          <input id="sp-min" class="input" type="text" inputMode="numeric" enterKeyHint="done" value={minutes} placeholder="z. B. 50" onInput={(e) => setMinutes(e.currentTarget.value)} />
        </div>
        <button class="btn mt-16" disabled={busy} onClick={save}>Speichern</button>

        {recent.length > 0 && (
          <>
            <p class="label mt-20">Zuletzt eingetragen</p>
            <ul class="list mt-8">
              {recent.map((e) => (
                <li key={e.id} class="row" style={{ gap: '8px' }}>
                  <div class="list-item grow" style={{ minHeight: '52px' }}>
                    <span class="grow" style={{ display: 'flex', flexDirection: 'column' }}>
                      <span class="li-title" style={{ fontSize: '15px' }}>{sportName(e)} · {fmtDuration(e.durationSec)}</span>
                      <span class="li-sub">{cap(relDay(e.startedAt))}</span>
                    </span>
                  </div>
                  <button class="icon-btn" aria-label={`${sportName(e)} ${relDay(e.startedAt)} löschen`} onClick={() => setDel(e)}><IconTrash size={18} color="var(--text-2)" /></button>
                </li>
              ))}
            </ul>
          </>
        )}
      </Sheet>
      <Confirm open={!!del} onClose={() => setDel(null)} title="Eintrag löschen?" confirm="Löschen"
        text={del ? `${sportName(del)} · ${fmtDuration(del.durationSec)} · ${cap(relDay(del.startedAt))}` : ''}
        onConfirm={async () => { const e = del; try { await deleteSport(e.id); toast('Eintrag gelöscht'); } catch (err) { toast(store.errorText(err)); } }} />
    </>
  );
}
