import { useState } from 'preact/hooks';
import { EXERCISES, GROUPS, EQUIPMENT } from '../data/exercises.js';
import { Sheet } from './ui.jsx';
import { IconSearch, IconPlus } from './Icons.jsx';

export function ExercisePicker({ open, onClose, onPick, title = 'Übung hinzufügen' }) {
  const [q, setQ] = useState('');
  const [group, setGroup] = useState('');
  const needle = q.trim().toLowerCase();
  const list = EXERCISES.filter((e) => (!group || e.group === group) && (!needle || e.name.toLowerCase().includes(needle) || (EQUIPMENT[e.equipment] || '').toLowerCase().includes(needle)));
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <div class="field">
        <label for="ex-search" class="visually-hidden">Übung suchen</label>
        <div class="row" style={{ position: 'relative' }}>
          <span style={{ position: 'absolute', left: '12px', top: '13px' }}><IconSearch size={20} color="var(--text-3)" /></span>
          <input id="ex-search" class="input" style={{ paddingLeft: '42px' }} placeholder="Übung suchen" value={q} onInput={(e) => setQ(e.currentTarget.value)} />
        </div>
      </div>
      <div class="chips mt-12" style={{ flexWrap: 'nowrap', overflowX: 'auto', paddingBottom: '4px' }}>
        <button class="chip small" aria-pressed={!group ? 'true' : 'false'} onClick={() => setGroup('')}>Alle</button>
        {GROUPS.map((g) => <button key={g.id} class="chip small" aria-pressed={group === g.id ? 'true' : 'false'} onClick={() => setGroup(g.id)}>{g.name}</button>)}
      </div>
      <ul class="list mt-12">
        {list.map((e) => (
          <li key={e.id}>
            <button class="list-item" style={{ minHeight: '56px' }} onClick={() => { onPick(e.id); onClose(); }}>
              <span class="grow" style={{ display: 'flex', flexDirection: 'column' }}>
                <span class="li-title" style={{ fontSize: '15px' }}>{e.name}</span>
                <span class="li-sub">{EQUIPMENT[e.equipment]} · {e.muscles.slice(0, 2).join(', ')}</span>
              </span>
              <IconPlus size={20} color="var(--red-text)" />
            </button>
          </li>
        ))}
        {!list.length && <li class="empty">Keine Übung gefunden.</li>}
      </ul>
    </Sheet>
  );
}
