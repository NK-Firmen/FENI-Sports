// Strich-Icons (24er Raster), Farbe über die Eigenschaft color
const S = ({ size = 22, color = 'currentColor', width = 2, children, fill = 'none' }) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={color} stroke-width={width} stroke-linecap="round" stroke-linejoin="round">{children}</svg>
);

export const IconBack = (p) => <S {...p}><path d="m15 6-6 6 6 6" /></S>;
export const IconNext = (p) => <S {...p}><path d="m9 6 6 6-6 6" /></S>;
export const IconDown = (p) => <S {...p}><path d="m6 9 6 6 6-6" /></S>;
export const IconClose = (p) => <S {...p}><path d="M6 6l12 12M18 6 6 18" /></S>;
export const IconPlus = (p) => <S {...p}><path d="M12 5v14M5 12h14" /></S>;
export const IconMinus = (p) => <S {...p}><path d="M5 12h14" /></S>;
export const IconSkip = (p) => <S {...p}><path d="m6 6 8 6-8 6zM18 6v12" /></S>;
export const IconRun = (p) => <S {...p}><circle cx="15" cy="4.5" r="1.8" /><path d="m9.5 9.5 3.5-2 3 3 3 1M12.5 7.5l-2 5.5 4 2.5-1 5.5M10.5 13l-3 1.5-3.5-.5" /></S>;
export const IconCheck = (p) => <S width={2.6} {...p}><path d="m5 12 5 5 9-10" /></S>;
export const IconHome = (p) => <S {...p}><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></S>;
export const IconPlans = (p) => <S {...p}><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 3h6v3H9zM9 11h6M9 15h4" /></S>;
export const IconChart = (p) => <S {...p}><path d="M4 4v16h16" /><path d="m8 15 4-4 3 3 5-6" /></S>;
export const IconTrophy = (p) => <S {...p}><path d="M7 4h10v5a5 5 0 0 1-10 0z" /><path d="M17 6h3v1a3 3 0 0 1-3 3M7 6H4v1a3 3 0 0 0 3 3M12 14v4M8 21h8" /></S>;
export const IconMedal = (p) => <S {...p}><circle cx="12" cy="9" r="6" /><path d="m8.5 14-1.5 7 5-3 5 3-1.5-7" /></S>;
export const IconPlay = ({ size = 18, color = '#fff' }) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill={color}><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5z" /></svg>
);
export const IconInfo = (p) => <S {...p}><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></S>;
export const IconUp = (p) => <S {...p}><path d="M12 19V5M5 12l7-7 7 7" /></S>;
export const IconEdit = (p) => <S {...p}><path d="M4 20h4L19 9l-4-4L4 16z" /></S>;
export const IconLink = (p) => <S {...p}><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></S>;
export const IconNote = (p) => <S {...p}><path d="M5 4h10l4 4v12H5zM15 4v4h4M8 12h8M8 16h5" /></S>;
export const IconPain = (p) => <S {...p}><path d="M13 2.5 5.5 13.5H12l-1 8 7.5-11H12z" /></S>;
export const IconScale = (p) => <S {...p}><path d="M12 4v16M7 20h10M5 7h14M5 7l-3 6a3 3 0 0 0 6 0zM19 7l-3 6a3 3 0 0 0 6 0z" /></S>;
export const IconStar = (p) => <S {...p}><path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1.1 5.9L12 16.9l-5.3 2.8 1.1-5.9-4.3-4.1 5.9-.8z" /></S>;
export const IconCalendar = (p) => <S {...p}><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M9 3v4M15 3v4" /></S>;
export const IconBody = (p) => <S {...p}><circle cx="12" cy="4.5" r="2" /><path d="M7 9l5-1.5L17 9M12 7.5V14M9 21l3-7 3 7M7 9l-1.5 5M17 9l1.5 5" /></S>;
export const IconRuler = (p) => <S {...p}><path d="M4 16L16 4l4 4L8 20zM8 12l2 2M11 9l2 2M14 6l2 2" /></S>;
export const IconTrash = (p) => <S {...p}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></S>;
export const IconFlame = (p) => <S {...p}><path d="M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-3.5 2-5 1 1.5 2 2 2 2s-.5-4 1-7z" /></S>;
export const IconTimer = (p) => <S {...p}><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2 2M10 2h4" /></S>;
export const IconUsers = (p) => <S {...p}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6" /></S>;
export const IconCamera = (p) => <S {...p}><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></S>;
export const IconSearch = (p) => <S {...p}><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></S>;
export const IconList = (p) => <S {...p}><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" /></S>;
export const IconBook = (p) => <S {...p}><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z" /><path d="M8 7h7" /></S>;
export const IconLogout = (p) => <S {...p}><path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" /></S>;
export const IconDownload = (p) => <S {...p}><path d="M12 4v11M7 10l5 5 5-5M5 20h14" /></S>;
export const IconArrowUpDown = (p) => <S {...p}><path d="M8 4v16M4 8l4-4 4 4M16 20V4M12 16l4 4 4-4" /></S>;
export const IconMail = (p) => <S {...p}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></S>;

// Logo: Bizeps
export const BICEPS_PATH = 'M8 88 L76 88 C88 88 94 80 92 70 L86 30 C85 18 77 10 66 10 C55 10 48 17 49 26 C50 33 57 37 64 35 L66 50 C62 44 54 37 44 37 C32 37 22 46 16 54 C13 57 10 58 8 58 Z';
export const Biceps = ({ size = 48, color = '#e30613' }) => (
  <svg aria-hidden="true" width={size} height={size * 80 / 87} viewBox="7 9 87 80"><path fill={color} d={BICEPS_PATH} /></svg>
);
export function LogoLockup({ size = 1 }) {
  return (
    <div class="logo-row" role="img" aria-label="FENI Sports">
      <Biceps size={52 * size} />
      <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 0.9, fontFamily: "'Barlow Condensed', sans-serif", fontStyle: 'italic' }}>
        <span style={{ fontWeight: 800, fontSize: `${50 * size}px` }}>FENI</span>
        <span style={{ fontWeight: 700, fontSize: `${21 * size}px`, letterSpacing: '0.12em', color: 'var(--red)' }}>SPORTS</span>
      </div>
    </div>
  );
}
