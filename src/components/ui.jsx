import { useEffect } from 'preact/hooks';
import { goTab, back, useAppState } from '../state.js';
import { IconHome, IconPlans, IconChart, IconTrophy, IconBack, IconClose } from './Icons.jsx';
import { initials } from '../lib/calc.js';

export function TabBar({ active }) {
  const tabs = [
    { id: 'home', label: 'Start', Icon: IconHome },
    { id: 'plans', label: 'Pläne', Icon: IconPlans },
    { id: 'progress', label: 'Fortschritt', Icon: IconChart },
    { id: 'leaderboard', label: 'Bestenliste', Icon: IconTrophy }
  ];
  return (
    <nav class="tabbar" aria-label="Hauptmenü">
      {tabs.map(({ id, label, Icon }) => (
        <button key={id} aria-current={active === id ? 'page' : undefined} onClick={() => goTab(id)}>
          <Icon size={24} color={active === id ? 'var(--red-text)' : 'var(--text-3)'} />
          {label}
        </button>
      ))}
    </nav>
  );
}

export function TopBar({ title, onBack = back, right, backLabel = 'Zurück', close = false }) {
  return (
    <div class="topbar">
      {onBack ? (
        <button class="icon-btn" aria-label={backLabel} onClick={onBack}>{close ? <IconClose size={20} /> : <IconBack />}</button>
      ) : <span class="spacer-44" />}
      {title ? <p class="topbar-title label">{title}</p> : <span class="grow" />}
      {right || <span class="spacer-44" />}
    </div>
  );
}

export function Sheet({ open, onClose, title, children }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);
  if (!open) return null;
  return (
    <div class="sheet-backdrop" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div class="sheet" role="dialog" aria-modal="true" aria-label={title}>
        <div class="sheet-grip" />
        {title && <div class="between"><h2 class="h2">{title}</h2><button class="icon-btn plain" aria-label="Schließen" onClick={onClose}><IconClose size={20} /></button></div>}
        <div class="mt-8">{children}</div>
      </div>
    </div>
  );
}

export function Confirm({ open, title, text, confirm = 'OK', danger, onConfirm, onClose }) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      {text && <p class="muted">{text}</p>}
      <div class="row mt-16">
        <button class="btn secondary" onClick={onClose}>Abbrechen</button>
        <button class={`btn ${danger ? '' : ''}`} onClick={() => { onClose(); onConfirm(); }}>{confirm}</button>
      </div>
    </Sheet>
  );
}

export function Toast() {
  const { toast } = useAppState();
  if (!toast) return null;
  return <div class="toast" role="status">{toast}</div>;
}

// Profilbild, sonst die Initialen; size: 's' (klein), 'l' (groß) oder normal
export function Avatar({ name, photo, me, size, gold }) {
  const cls = ['avatar', size === 's' || size === 'l' ? size : '', me ? 'me' : '', gold ? 'gold' : '', photo ? 'has-photo' : ''].filter(Boolean).join(' ');
  return <span class={cls} aria-hidden="true">{photo ? <img src={photo} alt="" draggable={false} /> : initials(name)}</span>;
}

export function Bar({ pct, tone }) {
  return <div class={`bar ${tone || ''}`}><span style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} /></div>;
}

export function Segmented({ options, value, onChange, label, cols }) {
  return (
    <div class="segmented" role="group" aria-label={label} style={cols ? { gridAutoFlow: 'row', gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` } : undefined}>
      {options.map((o) => (
        <button key={o.value} aria-pressed={value === o.value ? 'true' : 'false'} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  );
}

export function Switch({ checked, onChange, label }) {
  return (
    <button class="switch" role="switch" aria-checked={checked ? 'true' : 'false'} aria-label={label} onClick={() => onChange(!checked)}>
      <span><span /></span>
    </button>
  );
}

export function Empty({ children }) { return <p class="empty">{children}</p>; }

// Leitet nach dem Rendern auf den Start-Tab um (z. B. wenn kein Training mehr läuft)
export function Redirect({ to = 'home' }) {
  useEffect(() => { goTab(to); }, []);
  return null;
}
