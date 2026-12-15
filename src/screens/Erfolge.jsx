// Erfolge: eigene Abzeichen nach Gruppen, mit Datum oder Fortschritt; für alle in der Gruppe sichtbar
import { useMemo, useState } from 'preact/hooks';
import { useAppState, back, erfolgContext } from '../state.js';
import { TopBar, Sheet, Bar } from '../components/ui.jsx';
import { Badge } from '../components/Badge.jsx';
import { ERFOLGE, ERFOLG_GRUPPEN, computeErfolge, progressOf, erfolgById } from '../lib/erfolge.js';
import { fmtDate, fmtNum, fmtInt } from '../lib/calc.js';

export function fmtErfolgDate(at) {
  const sameYear = new Date(at).getFullYear() === new Date().getFullYear();
  return fmtDate(at, sameYear ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' });
}
function fmtProgress(def, pr) {
  const cur = Math.min(pr.cur, pr.goal);
  if (def.metric === 'volumen') return `${fmtNum(cur / 1000, cur < 10000 ? 1 : 0)} von ${fmtInt(pr.goal / 1000)} t`;
  if (def.unit) return `${fmtNum(cur)} von ${fmtNum(pr.goal)} ${def.unit}`;
  return `${fmtInt(cur)} von ${fmtInt(pr.goal)}`;
}

export function ErfolgeScreen() {
  const { profile, sessions, sports, members, boardCache, plans } = useAppState();
  const progress = useMemo(() => computeErfolge(erfolgContext()).progress, [sessions, sports, members, boardCache, plans, profile]);
  const got = new Map((profile?.erfolge || []).map((e) => [e.id, e.at]));
  const [sel, setSel] = useState(null);
  const def = sel ? erfolgById(sel) : null;
  const selAt = def ? got.get(def.id) : null;
  const selPr = def && !selAt ? progressOf(def, progress) : null;
  return (
    <main class="screen">
      <TopBar onBack={back} title="Erfolge" />
      <section class="card mt-8" aria-label="Gesamt">
        <div class="between" style={{ alignItems: 'baseline' }}>
          <span class="num" style={{ fontSize: '40px' }}>{got.size}<span class="muted" style={{ fontSize: '22px' }}> von {ERFOLGE.length}</span></span>
          <span class="small muted">sieht die ganze Gruppe</span>
        </div>
        <div class="mt-8"><Bar pct={(got.size / ERFOLGE.length) * 100} tone="gold" /></div>
      </section>
      {ERFOLG_GRUPPEN.map((g) => (
        <section key={g.id} class="mt-16" aria-label={g.name}>
          <h2 class="h2" style={{ fontSize: '16px' }}>{g.name}</h2>
          <div class="badge-grid mt-8">
            {ERFOLGE.filter((d) => d.group === g.id).map((d) => {
              const at = got.get(d.id);
              const pr = at ? null : progressOf(d, progress);
              return (
                <button key={d.id} class="badge-cell" aria-label={`${d.name}${at ? ', erreicht' : ', noch offen'}`} onClick={() => setSel(d.id)}>
                  <Badge def={d} earned={!!at} />
                  <span class="badge-name">{d.name}</span>
                  <span class="badge-sub">{at ? fmtErfolgDate(at) : pr ? fmtProgress(d, pr) : 'noch offen'}</span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
      <Sheet open={!!def} onClose={() => setSel(null)} title={def ? def.name : ''}>
        {def && (
          <div class="center" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', textAlign: 'center' }}>
            <Badge def={def} earned={!!selAt} size={96} />
            <p style={{ fontSize: '16px' }}>{def.text}</p>
            {selAt ? <p class="small" style={{ color: 'var(--gold)', fontWeight: 700 }}>Erreicht am {fmtDate(selAt, { day: 'numeric', month: 'long', year: 'numeric' })}</p>
              : selPr ? (
                <div style={{ width: '100%' }}>
                  <Bar pct={(Math.min(selPr.cur, selPr.goal) / selPr.goal) * 100} tone="gold" />
                  <p class="small muted mt-8">{fmtProgress(def, selPr)}</p>
                </div>
              ) : <p class="small muted">Noch nicht erreicht</p>}
          </div>
        )}
      </Sheet>
    </main>
  );
}
