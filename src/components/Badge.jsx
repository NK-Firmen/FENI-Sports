// Abzeichen für Erfolge: runde Plakette mit eigenem Strich-Icon oder einer Zahl
import { IconMedal, IconTrophy, IconEdit } from './Icons.jsx';

const S = ({ size, children }) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">{children}</svg>
);

const ICONS = {
  klimmzug: (s) => <S size={s}><path d="M3 4h18M8 4l2 7M16 4l-2 7" /><circle cx="12" cy="8.3" r="2" /><path d="M10 11h4M12 11v5.5M12 16.5 10 21M12 16.5l2 4.5" /></S>,
  medaille: (s) => <IconMedal size={s} width={1.8} />,
  pokal: (s) => <IconTrophy size={s} width={1.8} />,
  stift: (s) => <IconEdit size={s} width={1.8} />,
  elefant: (s) => (
    <S size={s}>
      <path d="M4 19.5c-1-2.5-.8-6 .8-8.6C6 7.8 8.4 6 11.5 6H16c3 0 5 2.2 5 5v8.5" />
      <path d="M18 19.5v-4H13.5v4M10.5 19.5v-5.2c-1.6 0-2.8.8-3.4 2.2-.4 1-.9 2.2-1.6 3" />
      <path d="M9.6 8.3c2.6-.3 4 1.8 3.6 4.2-.2 1.1-1 1.8-2.7 1.8" />
      <circle cx="7.4" cy="9.6" r=".7" fill="currentColor" stroke="none" />
      <path d="M21 11.5l1 2.5" />
    </S>
  ),
  wal: (s) => (
    <S size={s}>
      <path d="M2.5 13.5C2.5 10 6 8.2 10.5 8.2c4.2 0 6.8 1.7 8.2 4.4L21.5 9.5M18.7 12.6l2.8 3.6M18.7 12.6C17.3 15.6 14.4 17 10.3 17 5.6 17 2.5 15.8 2.5 13.5z" />
      <path d="M3.2 14.6c1.8.8 3.8.8 5.6 0" />
      <circle cx="6.6" cy="12" r=".7" fill="currentColor" stroke="none" />
      <path d="M9.5 8.2V5.6M9.5 5.6c-.6-1-1.8-1.2-2.6-.6M9.5 5.6c.6-1 1.8-1.2 2.6-.6" />
    </S>
  ),
  eiffelturm: (s) => (
    <S size={s}>
      <path d="M12 2.5V5M10.6 5h2.8M11 5c-.2 3.5-1 6-2.5 8.5M13 5c.2 3.5 1 6 2.5 8.5M9.9 9.6h4.2M7.3 13.5h9.4" />
      <path d="M8.5 13.5c-.9 3-2.3 5.5-4 7.5M15.5 13.5c.9 3 2.3 5.5 4 7.5M8.2 21c.6-2.9 7-2.9 7.6 0" />
    </S>
  ),
  flagge: (s) => <S size={s}><path d="M5 21V4" /><path d="M5 4.5c3.5-2 6.5 2 10 0s4 0 4 0v8s-.5-2-4 0-6.5-2-10 0" /></S>,
  stapel: (s) => <S size={s}><path d="M12 3.5 21 8.2l-9 4.7-9-4.7z" /><path d="m3 12.2 9 4.7 9-4.7M3 16.2l9 4.7 9-4.7" /></S>,
  zirkel: (s) => (
    <S size={s}>
      <path d="M4.6 10.7A7.5 7.5 0 0 1 18.5 8.25M18.76 5.26l-.26 3-2.72-1.28" />
      <path d="M19.4 13.3A7.5 7.5 0 0 1 5.5 15.75M5.24 18.74l.26-3 2.72 1.28" />
    </S>
  ),
  gruppe: (s) => (
    <S size={s}>
      <circle cx="12" cy="8" r="3" /><path d="M6.5 20a5.5 5.5 0 0 1 11 0" />
      <circle cx="5" cy="10" r="2.2" /><path d="M1.5 19c0-2.6 1.5-4.4 3.6-4.6" />
      <circle cx="19" cy="10" r="2.2" /><path d="M22.5 19c0-2.6-1.5-4.4-3.6-4.6" />
    </S>
  ),
  sonne: (s) => <S size={s}><path d="M3 18h18M8 21h8M7.5 18a4.5 4.5 0 0 1 9 0M12 7.5V10M5.6 11.1l1.6 1.6M18.4 11.1l-1.6 1.6" /></S>,
  mond: (s) => <S size={s}><path d="M19 14.5A7.5 7.5 0 1 1 9.5 5a6 6 0 0 0 9.5 9.5z" /><path d="M17 3v3.5M15.25 4.75h3.5" /></S>
};

export function Badge({ def, earned = false, size = 60 }) {
  const b = def.badge || {};
  const long = (b.text || '').length >= 3;
  return (
    <span class={`badge${earned ? ' earned' : ''}`} style={{ width: `${size}px`, height: `${size}px` }}>
      {b.icon ? ICONS[b.icon](Math.round(size * 0.5)) : (
        <span class="badge-text" style={{ fontSize: `${Math.round(size * (long ? 0.34 : 0.42))}px` }}>
          {b.text}{b.sub && <small>{b.sub}</small>}
        </span>
      )}
    </span>
  );
}
