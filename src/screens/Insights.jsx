// Auswertung und Fortschritt: Trainingskalender, Muskelkarte, Körpermaße, Fortschrittsfotos, Planbilanz
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useAppState, back, toast, currentPlanInfo, findPlan, FREE_PLAN, loadBody, saveBodyEntry, deleteBodyEntry, BODY_FIELDS } from '../state.js';
import { TopBar, Sheet, Empty, Confirm } from '../components/ui.jsx';
import { LineChart } from '../components/LineChart.jsx';
import { IconBack, IconNext, IconNote, IconPlus, IconTrash, IconCamera, IconUsers } from '../components/Icons.jsx';
import { exById } from '../data/exercises.js';
import { fmtDate, fmtNum, fmtInt, fmtMinutes, fmtBest, relDay, muscleStatus, REGIONS, planReview, planRuns, activeSec, DAY } from '../lib/calc.js';
import { listPhotos, addPhoto, deletePhoto, shrinkPhoto } from '../lib/photostore.js';

const dayKey = (ts) => { const d = new Date(ts); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; };
const timeOf = (ts) => new Date(ts).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
const WEEKDAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

// ---------- Trainingskalender ----------
function SessionCard({ s }) {
  if (s.kind === 'sport') {
    return (
      <li class="card tight">
        <div class="between"><span style={{ fontWeight: 700 }}>{s.name}</span><span class="small muted">{fmtMinutes(s.durationSec)} Min.</span></div>
        <p class="small muted mt-4">Anderer Sport</p>
      </li>
    );
  }
  const circuit = s.mode === 'zirkel';
  const notes = (s.exercises || []).filter((e) => e.note);
  return (
    <li class="card tight">
      <div class="between"><span style={{ fontWeight: 700 }}>{s.dayName}</span><span class="small muted">{timeOf(s.startedAt)} Uhr · {fmtMinutes(s.durationSec)} Min.</span></div>
      <p class="small muted mt-4">
        {circuit ? `Zirkel · ${s.stationsDone} Stationen` : `${s.setCount} Sätze · ${fmtInt(s.volume)} kg bewegt`}
        {s.rpe ? ` · Anstrengung ${s.rpe}/10` : ''}{s.partnerName ? ` · mit ${s.partnerName}` : ''}
      </p>
      {s.note && <p class="small mt-8 row" style={{ gap: '6px', alignItems: 'flex-start' }}><IconNote size={14} color="var(--red-text)" /><span>{s.note}</span></p>}
      {notes.map((e) => <p key={e.ex} class="small mt-4" style={{ color: 'var(--text-2)' }}>{exById(e.ex)?.name}: {e.note}</p>)}
    </li>
  );
}

export function CalendarScreen() {
  const { sessions, sports } = useAppState();
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1).getTime(); });
  const [day, setDay] = useState(() => dayKey(Date.now()));
  const m = new Date(month);
  const y = m.getFullYear(); const mo = m.getMonth();
  const days = new Date(y, mo + 1, 0).getDate();
  const offset = (new Date(y, mo, 1).getDay() + 6) % 7;
  const from = month; const to = new Date(y, mo + 1, 1).getTime();
  const byDay = useMemo(() => {
    const map = new Map();
    for (const s of [...sessions, ...sports]) { const k = dayKey(s.startedAt); if (!map.has(k)) map.set(k, []); map.get(k).push(s); }
    for (const list of map.values()) list.sort((a, b) => a.startedAt - b.startedAt);
    return map;
  }, [sessions, sports]);
  const inMonth = (list) => list.filter((s) => s.startedAt >= from && s.startedAt < to);
  const monthSessions = inMonth(sessions); const monthSports = inMonth(sports);
  const trainedDays = new Set([...monthSessions, ...monthSports].map((s) => dayKey(s.startedAt))).size;
  const todayKey = dayKey(Date.now());
  const todayStart = new Date(new Date().setHours(0, 0, 0, 0)).getTime();
  const shift = (n) => { setMonth(new Date(y, mo + n, 1).getTime()); };
  const selected = byDay.get(day) || [];
  const selDate = (() => { const [yy, mm, dd] = day.split('-').map(Number); return new Date(yy, mm, dd).getTime(); })();
  return (
    <main class="screen">
      <TopBar onBack={back} title="Trainingskalender" />
      <div class="between mt-8">
        <button class="icon-btn" aria-label="Voriger Monat" onClick={() => shift(-1)}><IconBack size={20} /></button>
        <h1 class="display display-s">{m.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })}</h1>
        <button class="icon-btn" aria-label="Nächster Monat" onClick={() => shift(1)}><IconNext size={20} /></button>
      </div>
      <div class="stat-grid mt-8">
        <div class="stat"><span class="num">{monthSessions.length}</span><span class="small">Trainings</span></div>
        <div class="stat"><span class="num">{trainedDays}</span><span class="small">aktive Tage</span></div>
        <div class="stat"><span class="num">{fmtNum(activeSec(monthSessions, monthSports) / 3600, 1)}</span><span class="small">Stunden aktiv</span></div>
      </div>
      <div class="cal-grid mt-12" role="grid" aria-label="Kalender">
        {WEEKDAYS.map((w) => <span key={w} class="cal-head">{w}</span>)}
        {Array.from({ length: offset }).map((_, k) => <span key={`e${k}`} />)}
        {Array.from({ length: days }).map((_, k) => {
          const key = `${y}-${mo}-${k + 1}`;
          const list = byDay.get(key) || [];
          const training = list.some((s) => s.kind !== 'sport'); const sport = list.some((s) => s.kind === 'sport');
          return (
            <button key={key} class={`cal-day ${training ? 'training' : ''} ${key === todayKey ? 'today' : ''} ${key === day ? 'sel' : ''} ${new Date(y, mo, k + 1).getTime() > todayStart ? 'future' : ''}`} aria-pressed={key === day ? 'true' : 'false'}
              aria-label={`${k + 1}. ${training ? 'Training' : sport ? 'Sport' : 'kein Training'}`} onClick={() => setDay(key)}>
              <span>{k + 1}</span>
              {sport && <i class="cal-dot" />}
            </button>
          );
        })}
      </div>
      <div class="row small muted mt-8" style={{ gap: '14px' }}>
        <span class="row" style={{ gap: '6px' }}><i class="cal-legend training" /> Training</span>
        <span class="row" style={{ gap: '6px' }}><i class="cal-legend sport" /> Anderer Sport</span>
      </div>
      <h2 class="h2 mt-16" style={{ fontSize: '16px' }}>{fmtDate(selDate, { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
      {selected.length ? <ul class="list mt-8">{selected.map((s) => <SessionCard key={s.id} s={s} />)}</ul>
        : <p class="small muted mt-8">An diesem Tag kein Training.</p>}
    </main>
  );
}

// ---------- Muskelkarte ----------
const LEVEL_COLOR = { frisch: 'var(--red)', fast: 'var(--gold)', erholt: '#4a4d57', nie: '#2b2d33' };
const LEVEL_TEXT = { nie: 'noch nicht trainiert' };
const MAIN = ['brust', 'ruecken', 'schultern', 'beine_vorne', 'beine_hinten', 'gesaess', 'bauch'];
export const NEUTRAL = '#33353c';
// Eine Form der Figur zeichnen
export function Shape({ shape: [t, , a], fill }) {
  if (t === 'circle') return <circle {...a} fill={fill} />;
  if (t === 'ellipse') return <ellipse {...a} fill={fill} />;
  if (t === 'path') return <path {...a} fill={fill} />;
  return <rect {...a} fill={fill} />;
}
const R = (x, y, w, h, rx, r = null) => ['rect', r, { x, y, width: w, height: h, rx }];
export function front(o) {
  const abs = [];
  for (let k = 0; k < 3; k++) { abs.push(R(o + 57, 75 + k * 16, 17, 14, 4, 'bauch'), R(o + 76, 75 + k * 16, 17, 14, 4, 'bauch')); }
  return [
    ['circle', null, { cx: o + 75, cy: 20, r: 13 }], R(o + 69, 32, 12, 9, 3),
    ['ellipse', 'schultern', { cx: o + 45, cy: 51, rx: 13, ry: 10 }], ['ellipse', 'schultern', { cx: o + 105, cy: 51, rx: 13, ry: 10 }],
    R(o + 52, 42, 22, 30, 8, 'brust'), R(o + 76, 42, 22, 30, 8, 'brust'), ...abs,
    R(o + 30, 61, 14, 32, 7, 'bizeps'), R(o + 106, 61, 14, 32, 7, 'bizeps'),
    R(o + 26, 96, 13, 34, 6, 'unterarme'), R(o + 111, 96, 13, 34, 6, 'unterarme'),
    ['circle', null, { cx: o + 32, cy: 137, r: 6 }], ['circle', null, { cx: o + 118, cy: 137, r: 6 }],
    R(o + 55, 124, 40, 13, 6),
    R(o + 54, 140, 20, 58, 9, 'beine_vorne'), R(o + 76, 140, 20, 58, 9, 'beine_vorne'),
    R(o + 57, 202, 15, 46, 7), R(o + 78, 202, 15, 46, 7),
    R(o + 53, 250, 19, 8, 4), R(o + 78, 250, 19, 8, 4)
  ];
}
export function backView(o) {
  const P = (d, r) => ['path', r, { d, transform: `translate(${o} 0)` }];
  return [
    ['circle', null, { cx: o + 75, cy: 20, r: 13 }], R(o + 69, 32, 12, 9, 3),
    ['ellipse', 'schultern', { cx: o + 45, cy: 51, rx: 13, ry: 10 }], ['ellipse', 'schultern', { cx: o + 105, cy: 51, rx: 13, ry: 10 }],
    P('M61 41 L75 34 L89 41 L83 58 Q75 62 67 58 Z', 'ruecken'),
    P('M53 46 C59 50 64 55 72 61 L73 88 L64 88 C56 78 52 62 53 46 Z', 'ruecken'),
    P('M97 46 C91 50 86 55 78 61 L77 88 L86 88 C94 78 98 62 97 46 Z', 'ruecken'),
    R(o + 60, 91, 30, 26, 8, 'unterer_ruecken'),
    R(o + 30, 61, 14, 32, 7, 'trizeps'), R(o + 106, 61, 14, 32, 7, 'trizeps'),
    R(o + 26, 96, 13, 34, 6, 'unterarme'), R(o + 111, 96, 13, 34, 6, 'unterarme'),
    ['circle', null, { cx: o + 32, cy: 137, r: 6 }], ['circle', null, { cx: o + 118, cy: 137, r: 6 }],
    R(o + 54, 120, 20, 22, 9, 'gesaess'), R(o + 76, 120, 20, 22, 9, 'gesaess'),
    R(o + 54, 145, 20, 53, 9, 'beine_hinten'), R(o + 76, 145, 20, 53, 9, 'beine_hinten'),
    R(o + 57, 202, 15, 42, 7, 'waden'), R(o + 78, 202, 15, 42, 7, 'waden'),
    R(o + 53, 250, 19, 8, 4), R(o + 78, 250, 19, 8, 4)
  ];
}

export function MuscleScreen() {
  const { sessions } = useAppState();
  const st = useMemo(() => muscleStatus(sessions), [sessions]);
  const level = (r) => (st[r].last ? st[r].level : 'nie');
  const ready = REGIONS.filter((r) => MAIN.includes(r.id) && (level(r.id) === 'erholt' || level(r.id) === 'nie')).map((r) => r.name);
  const shapes = [...front(10), ...backView(190)];
  return (
    <main class="screen">
      <TopBar onBack={back} title="Muskelkarte" />
      <p class="small muted mt-8">Welche Muskeln du zuletzt trainiert hast. Rot braucht noch Erholung, Gelb ist fast erholt, Grau ist bereit für das nächste Training.</p>
      <section class="card mt-12" aria-label="Muskelkarte">
        <svg viewBox="0 0 350 280" width="100%" role="img" aria-label="Körper von vorne und hinten mit Erholungsstand">
          {shapes.map(([t, r, a], k) => {
            const fill = r ? LEVEL_COLOR[level(r)] : NEUTRAL;
            if (t === 'circle') return <circle key={k} {...a} fill={fill} />;
            if (t === 'path') return <path key={k} {...a} fill={fill} />;
            if (t === 'ellipse') return <ellipse key={k} {...a} fill={fill} />;
            return <rect key={k} {...a} fill={fill} />;
          })}
          <text x="85" y="276" fill="#9a9ca3" font-size="12" text-anchor="middle">Vorne</text>
          <text x="265" y="276" fill="#9a9ca3" font-size="12" text-anchor="middle">Hinten</text>
        </svg>
        <div class="row small mt-8" style={{ gap: '12px', flexWrap: 'wrap' }}>
          {['frisch', 'fast', 'erholt'].map((l) => <span key={l} class="row" style={{ gap: '6px' }}><i class="cal-legend" style={{ background: LEVEL_COLOR[l] }} /> {l === 'frisch' ? 'unter 2 Tagen' : l === 'fast' ? '2 bis 3 Tage' : 'erholt'}</span>)}
        </div>
      </section>
      {ready.length > 0 && <p class="banner mt-12">Bereit für heute: {ready.join(', ')}</p>}
      <ul class="divided mt-12" aria-label="Muskelgruppen">
        {REGIONS.map((r) => (
          <li key={r.id} style={{ padding: '8px 0' }}>
            <i class="cal-legend" style={{ background: LEVEL_COLOR[level(r.id)] }} />
            <span class="grow" style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
              <span style={{ fontSize: '15px' }}>{r.name}</span>
              <span class="small muted">{st[r.id].last ? `${relDay(st[r.id].last)}${st[r.id].sets ? ` · ${st[r.id].sets} Sätze in den letzten 7 Tagen` : ''}` : LEVEL_TEXT.nie}</span>
            </span>
          </li>
        ))}
      </ul>
    </main>
  );
}

// ---------- Körpermaße ----------
export function BodyScreen() {
  const { body } = useAppState();
  const [field, setField] = useState('gewicht');
  const [add, setAdd] = useState(false);
  const [form, setForm] = useState({});
  const [del, setDel] = useState(null);
  useEffect(() => { loadBody(); }, []);
  const entries = body?.entries || [];
  const fieldsWithData = BODY_FIELDS.filter((f) => entries.some((e) => e[f.id] > 0));
  const cur = fieldsWithData.find((f) => f.id === field) || fieldsWithData[0];
  const points = cur ? entries.filter((e) => e[cur.id] > 0).map((e) => ({ t: e.at, y: e[cur.id] })).sort((a, b) => a.t - b.t) : [];
  const open = () => { const d = new Date(); setForm({ date: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }); setAdd(true); };
  const save = async () => {
    const vals = {};
    for (const f of BODY_FIELDS) { const n = Number(String(form[f.id] || '').replace(',', '.')); if (n > 0) vals[f.id] = n; }
    if (!Object.keys(vals).length) { toast('Trag mindestens einen Wert ein.'); return; }
    const [yy, mm, dd] = (form.date || '').split('-').map(Number);
    const today = new Date(); const isToday = yy === today.getFullYear() && mm === today.getMonth() + 1 && dd === today.getDate();
    const at = yy ? (isToday ? Date.now() : new Date(yy, mm - 1, dd, 12).getTime()) : Date.now();
    try { await saveBodyEntry({ ...vals, at }); setAdd(false); toast('Messung gespeichert'); }
    catch { setAdd(false); toast('Speichern hat nicht geklappt.'); }
  };
  const latest = (f) => entries.find((e) => e[f.id] > 0);
  const first = (f) => [...entries].reverse().find((e) => e[f.id] > 0);
  return (
    <main class="screen has-actionbar">
      <TopBar onBack={back} title="Körpermaße" />
      <p class="small muted mt-8">Nur du siehst deine Maße, auch die anderen in der Gruppe nicht.</p>
      {body?.error === 'rules' && <p class="banner mt-12">Die Körpermaße sind noch nicht freigeschaltet: Die Datenbankregeln in Firebase müssen dafür einmal aktualisiert werden.</p>}
      {body?.error === 'offline' && <p class="banner mt-12">Ohne Netz lassen sich die Maße gerade nicht laden.</p>}
      {!body && <p class="muted mt-16">Lädt …</p>}
      {body && !entries.length && <Empty>Noch keine Messung. Trag dein Gewicht oder einen Umfang ein, dann siehst du hier deinen Verlauf.</Empty>}
      {fieldsWithData.length > 0 && (
        <>
          <div class="stat-grid mt-12" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))' }}>
            {fieldsWithData.map((f) => {
              const l = latest(f); const fi = first(f); const d = l && fi && l !== fi ? Math.round((l[f.id] - fi[f.id]) * 10) / 10 : null;
              return (
                <button key={f.id} class="stat" style={{ textAlign: 'left', borderColor: cur?.id === f.id ? 'var(--red)' : undefined }} aria-pressed={cur?.id === f.id ? 'true' : 'false'} onClick={() => setField(f.id)}>
                  <span class="num">{fmtNum(l[f.id])}</span>
                  <span class="small">{f.name} ({f.unit})</span>
                  {d !== null && <span class="small" style={{ color: 'var(--text-3)' }}>{d > 0 ? '+' : ''}{fmtNum(d)} seit {fmtDate(fi.at)}</span>}
                </button>
              );
            })}
          </div>
          {points.length > 0 && (
            <section class="card mt-12" aria-label={`Verlauf ${cur.name}`}>
              <p class="small muted" style={{ marginBottom: '8px' }}>{cur.name} in {cur.unit}</p>
              <LineChart points={points} unit={cur.unit} />
            </section>
          )}
          <h2 class="h2 mt-16" style={{ fontSize: '16px' }}>Messungen</h2>
          <ul class="list mt-8">
            {entries.map((e) => (
              <li key={e.id} class="card tight row">
                <span class="grow">
                  <span style={{ fontWeight: 700, display: 'block' }}>{fmtDate(e.at, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</span>
                  <span class="small muted">{BODY_FIELDS.filter((f) => e[f.id] > 0).map((f) => `${f.name} ${fmtNum(e[f.id])} ${f.unit}`).join(' · ')}</span>
                </span>
                <button class="icon-btn" aria-label="Messung löschen" onClick={() => setDel(e.id)}><IconTrash size={18} color="var(--text-2)" /></button>
              </li>
            ))}
          </ul>
        </>
      )}
      <div class="actionbar"><button class="btn" onClick={open}><IconPlus size={20} color="#fff" /> Messung eintragen</button></div>
      <Sheet open={add} onClose={() => setAdd(false)} title="Messung eintragen">
        <div class="field"><label for="body-date">Datum</label><input id="body-date" class="input" type="date" value={form.date || ''} onInput={(e) => setForm({ ...form, date: e.currentTarget.value })} /></div>
        {BODY_FIELDS.map((f) => (
          <div key={f.id} class="field mt-8">
            <label for={`body-${f.id}`}>{f.name} ({f.unit})</label>
            <input id={`body-${f.id}`} class="input" type="text" inputMode="decimal" placeholder="optional" value={form[f.id] || ''} onInput={(e) => setForm({ ...form, [f.id]: e.currentTarget.value })} />
          </div>
        ))}
        <button class="btn mt-16" onClick={save}>Speichern</button>
      </Sheet>
      <Confirm open={!!del} onClose={() => setDel(null)} title="Messung löschen?" confirm="Löschen" text="Die Messung wird entfernt." onConfirm={async () => { const id = del; setDel(null); try { await deleteBodyEntry(id); } catch { toast('Löschen hat nicht geklappt.'); } }} />
    </main>
  );
}

// ---------- Fortschrittsfotos ----------
export function PhotosScreen() {
  const { user } = useAppState();
  const [list, setList] = useState(null);
  const [error, setError] = useState('');
  const [view, setView] = useState(null);
  const [pair, setPair] = useState({ a: null, b: null });
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);
  const urls = useRef([]);
  const reload = async () => {
    try {
      const items = await listPhotos(user.uid);
      urls.current.forEach((u) => URL.revokeObjectURL(u));
      const withUrl = items.map((p) => ({ ...p, url: URL.createObjectURL(p.blob) }));
      urls.current = withUrl.map((p) => p.url);
      setList(withUrl);
    } catch { setError('Fotos lassen sich hier nicht speichern, z. B. im privaten Modus des Browsers.'); setList([]); }
  };
  useEffect(() => { reload(); return () => urls.current.forEach((u) => URL.revokeObjectURL(u)); }, []);
  const onFile = async (e) => {
    const f = e.currentTarget.files && e.currentTarget.files[0];
    e.currentTarget.value = '';
    if (!f) return;
    setBusy(true);
    try { const blob = await shrinkPhoto(f); await addPhoto(user.uid, blob); await reload(); toast('Foto gespeichert'); }
    catch { toast('Dieses Foto lässt sich nicht speichern.'); }
    setBusy(false);
  };
  const photos = list || [];
  const a = photos.find((p) => p.id === pair.a) || photos[photos.length - 1];
  const b = photos.find((p) => p.id === pair.b) || photos[0];
  const cur = photos.find((p) => p.id === view);
  return (
    <main class="screen has-actionbar">
      <TopBar onBack={back} title="Fortschrittsfotos" />
      <p class="small muted mt-8">Die Fotos bleiben nur auf diesem Handy. Niemand sonst sieht sie, sie werden auch nicht hochgeladen.</p>
      {error && <p class="banner mt-12">{error}</p>}
      {photos.length >= 2 && a && b && (
        <section class="card mt-12" aria-label="Vorher und nachher">
          <div class="compare">
            <figure><img src={a.url} alt={`Vorher, ${fmtDate(a.at)}`} /><figcaption class="small muted">Vorher · {fmtDate(a.at, { day: 'numeric', month: 'short', year: 'numeric' })}</figcaption></figure>
            <figure><img src={b.url} alt={`Nachher, ${fmtDate(b.at)}`} /><figcaption class="small muted">Nachher · {fmtDate(b.at, { day: 'numeric', month: 'short', year: 'numeric' })}</figcaption></figure>
          </div>
          <p class="small muted mt-8">Tippe ein Foto an, um es als Vorher oder Nachher zu wählen.</p>
        </section>
      )}
      {list && !photos.length && !error && <Empty>Noch kein Foto. Mach am besten alle paar Wochen eins, immer am gleichen Ort und im gleichen Licht.</Empty>}
      <div class="photo-grid mt-12">
        {photos.map((p) => <button key={p.id} class="photo-cell" aria-label={`Foto vom ${fmtDate(p.at)}`} onClick={() => setView(p.id)}><img src={p.url} alt="" /><span class="small">{fmtDate(p.at)}</span></button>)}
      </div>
      <input ref={fileRef} type="file" accept="image/*" class="visually-hidden" tabIndex={-1} aria-hidden="true" onChange={onFile} />
      <div class="actionbar"><button class="btn" disabled={busy || !!error} onClick={() => fileRef.current && fileRef.current.click()}><IconCamera size={20} color="#fff" /> {busy ? 'Speichert …' : 'Foto hinzufügen'}</button></div>
      <Sheet open={!!cur} onClose={() => setView(null)} title={cur ? fmtDate(cur.at, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : ''}>
        {cur && <img src={cur.url} alt="" class="photo-full" />}
        <div class="row mt-12">
          <button class="btn secondary" onClick={() => { setPair({ ...pair, a: cur.id }); setView(null); }}>Als Vorher</button>
          <button class="btn secondary" onClick={() => { setPair({ ...pair, b: cur.id }); setView(null); }}>Als Nachher</button>
        </div>
        <button class="btn danger mt-8" onClick={async () => { await deletePhoto(cur.id); setView(null); await reload(); }}><IconTrash size={18} color="var(--red-text)" /> Foto löschen</button>
      </Sheet>
    </main>
  );
}

// ---------- Planbilanz ----------
export function PlanReviewScreen() {
  const { sessions } = useAppState();
  const info = currentPlanInfo();
  const runs = useMemo(() => planRuns(sessions, (id) => { const p = findPlan(id); return !!p && p.kind !== 'single' && id !== FREE_PLAN.id; }, info ? [info.startedAt] : []), [sessions, info && info.startedAt]);
  const options = useMemo(() => {
    const out = [];
    if (info) out.push({ planId: info.plan.id, planName: info.plan.name, from: info.startedAt, to: Date.now(), current: true, weeks: info.weeks, week: Math.min(info.week, info.weeks) });
    for (const r of runs) if (!(info && r.to >= info.startedAt)) out.push({ planId: r.planId, planName: r.planName, from: r.from, to: r.to });
    return out;
  }, [sessions, runs]);
  const [sel, setSel] = useState(0);
  const o = options[sel];
  const rv = useMemo(() => (o ? planReview(o.planId, sessions, o.from, o.to + 1) : null), [o, sessions]);
  if (!o) {
    return (
      <main class="screen">
        <TopBar onBack={back} title="Planbilanz" />
        <Empty>Starte einen Plan und trainiere ein paar Mal, dann siehst du hier, wie viel du zugelegt hast.</Empty>
      </main>
    );
  }
  return (
    <main class="screen">
      <TopBar onBack={back} title="Planbilanz" />
      {options.length > 1 && (
        <div class="chips mt-8">
          {options.map((x, k) => <button key={k} class="chip small" aria-pressed={sel === k ? 'true' : 'false'} onClick={() => setSel(k)}>{x.current ? 'Aktueller Plan' : `${x.planName} · ${fmtDate(x.from, { month: 'short', year: 'numeric' })}`}</button>)}
        </div>
      )}
      <h1 class="display display-m mt-12">{o.planName}</h1>
      <p class="small muted mt-4">{o.current ? `Seit ${fmtDate(o.from, { day: 'numeric', month: 'long' })} · Woche ${o.week} von ${o.weeks}` : `${fmtDate(o.from, { day: 'numeric', month: 'short' })} bis ${fmtDate(o.to, { day: 'numeric', month: 'short', year: 'numeric' })}`}</p>
      <div class="stat-grid mt-12">
        <div class="stat"><span class="num">{rv.count}</span><span class="small">Trainings</span></div>
        <div class="stat"><span class="num">{fmtInt(rv.sets)}</span><span class="small">Sätze</span></div>
        <div class="stat"><span class="num">{fmtNum(rv.volume / 1000, 1)}</span><span class="small">Tonnen bewegt</span></div>
      </div>
      {rv.avg !== null && <p class="banner mt-12">Im Schnitt {rv.avg >= 0 ? '+' : ''}{rv.avg} % über {rv.items.length} {rv.items.length === 1 ? 'Übung' : 'Übungen'}</p>}
      {rv.items.length ? (
        <ul class="list mt-12" aria-label="Übungen">
          {rv.items.map((x) => {
            const ex = exById(x.ex);
            return (
              <li key={x.ex} class="card tight">
                <div class="between" style={{ alignItems: 'flex-start', gap: '12px' }}><span style={{ fontWeight: 700, minWidth: 0 }}>{ex.name}</span><span class={`num nowrap ${x.pct > 0 ? 'red-text' : ''}`} style={{ fontSize: '18px' }}>{x.pct > 0 ? '+' : ''}{x.pct} %</span></div>
                <p class="small muted mt-4">{fmtBest(ex, x.first)} → {fmtBest(ex, x.last)} · {x.count} Einheiten</p>
              </li>
            );
          })}
        </ul>
      ) : <Empty>Noch zu wenige Einheiten zum Vergleichen. Jede Übung braucht mindestens zwei Trainings in diesem Plan.</Empty>}
      <p class="small muted mt-12">Verglichen wird die beste Leistung der ersten und der letzten Einheit, bei Gewichtsübungen über das geschätzte Maximalgewicht.</p>
    </main>
  );
}
