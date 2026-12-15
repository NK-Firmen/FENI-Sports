import { IconMinus, IconPlus } from './Icons.jsx';

// Wiederholungen schnell eintragen: Vorschlag (z. B. vom letzten Mal) antippen übernimmt ihn, − und + ändern ihn
export function RepStepper({ value, suggestion, onChange, label = 'Wiederholungen' }) {
  const has = value !== null && value !== undefined;
  const base = has ? value : (suggestion ?? 0);
  return (
    <div class="row rep-stepper" role="group" aria-label={label}>
      <button class="icon-btn" aria-label={`${label} weniger`} onClick={() => onChange(Math.max(0, base - 1))}><IconMinus size={18} /></button>
      <button class={`rep-value num ${has ? '' : 'suggested'}`} aria-label={has ? `${label}: ${value}` : `Vorschlag ${base} übernehmen`} onClick={() => onChange(base)}>
        {has ? value : base}{has ? '' : '?'}
      </button>
      <button class="icon-btn" aria-label={`${label} mehr`} onClick={() => onChange(Math.min(999, base + 1))}><IconPlus size={18} /></button>
    </div>
  );
}
