import { useEffect, useRef, useState } from 'preact/hooks';
import { IconMinus, IconPlus } from './Icons.jsx';
import { fmtNum, parseNum } from '../lib/calc.js';

// Zahl mit Minus und Plus statt Tastatur. Antippen der Zahl öffnet die Tastatur für Sonderwerte,
// Plus oder Minus gedrückt halten zählt schnell weiter. start: Wert beim ersten Plus, wenn noch nichts drinsteht.
export function ValueStepper({ value, step = 1, min = 0, max = 999, start, decimal = false, label, unit, onChange }) {
  const [text, setText] = useState('');
  const [focus, setFocus] = useState(false);
  const hold = useRef({ timer: null, rep: null, fired: false, val: value });
  if (!hold.current.rep) hold.current.val = value;
  const empty = value === null || value === undefined || value === '';
  const shown = empty ? '' : fmtNum(value, 2);
  const clamp = (n) => Math.min(max, Math.max(min, Math.round(n * 100) / 100));

  const next = (v, dir) => {
    if (v === null || v === undefined || v === '' || Number.isNaN(Number(v))) return dir > 0 ? clamp(start ?? step) : null;
    return clamp(Number(v) + dir * step);
  };
  const bump = (dir) => {
    const n = next(hold.current.val, dir);
    if (n === null || n === hold.current.val) return;
    hold.current.val = n;
    onChange(n);
  };
  const stop = () => {
    clearTimeout(hold.current.timer); clearInterval(hold.current.rep);
    hold.current.timer = null; hold.current.rep = null;
  };
  const down = (dir) => () => {
    stop();
    hold.current.fired = false;
    hold.current.timer = setTimeout(() => {
      hold.current.fired = true;
      bump(dir);
      hold.current.rep = setInterval(() => bump(dir), 110);
    }, 450);
  };
  // Nach dem schnellen Zählen kommt beim Loslassen noch ein Klick: den nicht noch einmal zählen
  const click = (dir) => () => { if (hold.current.fired) { hold.current.fired = false; return; } bump(dir); };
  useEffect(() => stop, []);

  const btn = (dir) => (
    <button type="button" class="stepper-btn" aria-label={`${label} ${dir > 0 ? 'mehr' : 'weniger'}`}
      onClick={click(dir)} onPointerDown={down(dir)} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}>
      {dir > 0 ? <IconPlus size={20} /> : <IconMinus size={20} />}
    </button>
  );
  return (
    <>
      {btn(-1)}
      <span class="stepper-val">
        <input class="stepper-input" type="text" inputMode={decimal ? 'decimal' : 'numeric'} enterKeyHint="done" aria-label={label}
          value={focus ? text : shown} placeholder="–"
          onFocus={(e) => { setText(shown); setFocus(true); e.currentTarget.select(); }}
          onInput={(e) => setText(e.currentTarget.value)}
          onBlur={() => { setFocus(false); const n = parseNum(text); onChange(n === null ? null : clamp(n)); }}
          onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
        {unit && <span class="stepper-unit">{unit}</span>}
      </span>
      {btn(1)}
    </>
  );
}
