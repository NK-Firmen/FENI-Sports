// Körper-Check: Schmerzkarte, sanfte Übungen je Bereich, Dysbalancen mit Ausgleich
import { useEffect, useMemo, useState } from 'preact/hooks';
import { useAppState, back, navigate, loadPain, savePainEntry, deletePainEntry, toast, currentPlanInfo, ausgleichOn, setAusgleichOn, ausgleichFor, ausgleichstagPlan } from '../state.js';
import { TopBar, Sheet, Empty, Confirm, Switch, Bar } from '../components/ui.jsx';
import { PainSheet } from '../components/PainSheet.jsx';
import { StartSheet } from '../components/StartSheet.jsx';
import { IconPlay, IconTrash, IconInfo } from '../components/Icons.jsx';
import { front, backView, NEUTRAL, Shape } from './Insights.jsx';
import { RoutineList } from './Routine.jsx';
import { PAIN_AREAS, PAIN_SPOTS, RED_FLAGS, PAIN_ROUTINES, MOBI, PAIN_RULE, LEVEL_WARN, NOT_BETTER_DAYS, areaById, painLabel, levelColor, exLoads } from '../data/pain.js';
import { painStatus, painHits } from '../lib/pain.js';
import { balanceReport } from '../lib/balance.js';
import { strengthReport, exName } from '../lib/kraft.js';
import { exById } from '../data/exercises.js';
import { amountText, routineMinutes } from '../data/routines.js';
import { fmtDate, fmtNum, relDay } from '../lib/calc.js';

const warnReasons = (p) => {
  const out = [];
  if (p.flags.length) out.push(RED_FLAGS.filter((f) => p.flags.includes(f.id)).map((f) => f.label).join(', '));
  if (p.latest.level >= LEVEL_WARN) out.push(`Stärke ${p.latest.level} von 10`);
  if (p.notBetter) out.push(`seit über ${NOT_BETTER_DAYS} Tagen nicht besser`);
  return out;
};
// Übungen aus dem aktuellen Plan, die diesen Bereich belasten
function planExercisesFor(area) {
  const info = currentPlanInfo();
  if (!info) return [];
  const ids = new Set(info.plan.days.flatMap((d) => d.items.map((it) => it.ex)));
  return [...ids].filter((id) => exLoads(id).includes(area)).map((id) => exById(id)?.name).filter(Boolean);
}

// ---------- Schmerzkarte ----------
export function PainScreen() {
  const { pain } = useAppState();
  const [sheet, setSheet] = useState(null); // { area, side, level }
  const [del, setDel] = useState(null);
  const [showAll, setShowAll] = useState(false);
  useEffect(() => { loadPain(); }, []);
  const entries = pain?.entries || [];
  const status = useMemo(() => painStatus(entries), [entries]);
  const active = status.filter((p) => p.active);
  const stale = status.filter((p) => p.stale);
  const spotState = (area, side) => active.find((p) => p.area === area && (p.side === side || p.side === 'beide' || !areaById(area).sides));
  const shapes = [...front(10), ...backView(190)];
  const quickFree = async (p) => {
    try { await savePainEntry({ area: p.area, side: p.side, level: 0 }); toast('Als beschwerdefrei eingetragen'); } catch { toast('Speichern hat nicht geklappt.'); }
  };
  return (
    <main class="screen">
      <TopBar onBack={back} title="Schmerzkarte" />
      <p class="small muted mt-8">Trag ein, wo es wehtut. Übungen, die den Bereich belasten, bekommen im Plan und im Training einen Hinweis. Nur du siehst diese Einträge. Die App ersetzt keine Untersuchung.</p>
      {pain?.error === 'rules' && <p class="banner mt-12">Die Schmerzkarte ist noch nicht freigeschaltet: Die Datenbankregeln in Firebase müssen dafür einmal aktualisiert werden.</p>}
      {pain?.error === 'offline' && <p class="banner mt-12">Ohne Netz lässt sich die Schmerzkarte gerade nicht laden.</p>}

      <section class="card mt-12" aria-label="Figur">
        <svg viewBox="0 0 350 280" width="100%" role="group" aria-label="Körper von vorne und hinten, Bereiche antippen">
          {shapes.map((sh, k) => <Shape key={k} shape={sh} fill={NEUTRAL} />)}
          <text x="40" y="276" fill="#9a9ca3" font-size="11" text-anchor="middle">rechts</text>
          <text x="130" y="276" fill="#9a9ca3" font-size="11" text-anchor="middle">links</text>
          <text x="265" y="276" fill="#9a9ca3" font-size="12" text-anchor="middle">Hinten</text>
          {PAIN_SPOTS.map((sp) => {
            const st = spotState(sp.area, sp.side);
            const x = (sp.view === 'vorne' ? 10 : 190) + sp.x;
            const label = painLabel(sp.area, sp.side);
            return (
              <g key={`${sp.area}-${sp.side}`} class="pain-spot" role="button" tabIndex={0} aria-label={`${label}${st ? `, ${st.latest.level} von 10` : ''}`}
                onClick={() => setSheet({ area: sp.area, side: sp.side || 'rechts' })}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSheet({ area: sp.area, side: sp.side || 'rechts' }); } }}>
                <circle cx={x} cy={sp.y} r="14" fill="transparent" />
                <circle cx={x} cy={sp.y} r={st ? 8 : 5.5} fill={st ? levelColor(st.latest.level) : 'transparent'} stroke={st ? '#111214' : '#8e929c'} stroke-width={st ? 2 : 1.5} stroke-dasharray={st ? undefined : '2 2'} />
                {st && <text x={x} y={sp.y + 3.5} font-size="9" font-weight="700" text-anchor="middle" fill={st.latest.level >= LEVEL_WARN ? '#fff' : '#111214'}>{st.latest.level}</text>}
              </g>
            );
          })}
        </svg>
        <p class="small muted mt-8">Tippe auf einen Punkt oder wähle den Bereich:</p>
        <div class="chips mt-8">
          {PAIN_AREAS.map((a) => <button key={a.id} class="chip small" onClick={() => setSheet({ area: a.id, side: 'rechts' })}>{a.name}</button>)}
        </div>
      </section>

      {!pain && <p class="muted mt-16">Lädt …</p>}
      {pain && !active.length && !stale.length && <Empty>Keine Beschwerden eingetragen. Gut so!</Empty>}

      {active.length > 0 && <h2 class="h2 mt-16" style={{ fontSize: '16px' }}>Aktuell</h2>}
      {active.map((p) => {
        const reasons = p.warn ? warnReasons(p) : [];
        const affected = planExercisesFor(p.area);
        const trend = p.list.filter((e) => e.at >= (p.first?.at || 0)).slice(-5).map((e) => e.level);
        return (
          <section key={p.key} class="card mt-8" aria-label={painLabel(p.area, p.side)} style={{ borderColor: p.warn ? 'var(--red-tint-line)' : undefined }}>
            <div class="between">
              <h3 style={{ fontSize: '17px', fontWeight: 700 }}>{painLabel(p.area, p.side)}</h3>
              <span class="pain-level" style={{ background: levelColor(p.latest.level), color: p.latest.level >= LEVEL_WARN ? '#fff' : '#111214' }}>{p.latest.level}/10</span>
            </div>
            <p class="small muted mt-4">{p.days === 0 ? 'seit heute' : `seit ${p.days} ${p.days === 1 ? 'Tag' : 'Tagen'}`}{trend.length > 1 ? ` · Verlauf ${trend.join(' → ')}` : ''} · zuletzt {relDay(p.latest.at)}</p>
            {p.latest.exId && <p class="small muted mt-4">Bei {exById(p.latest.exId)?.name}</p>}
            {p.latest.note && <p class="small mt-4">{p.latest.note}</p>}
            {p.warn ? (
              <div class="warn-banner banner mt-12">
                <p style={{ fontWeight: 700, color: 'var(--text)' }}>Bitte ärztlich oder physiotherapeutisch abklären lassen</p>
                <p class="mt-4">Grund: {reasons.join('; ')}. Bis dahin schont die App den Bereich und schlägt keine Übungen dafür vor.</p>
              </div>
            ) : null}
            {affected.length > 0 && <p class="small mt-8"><span class="muted">Belastet in deinem Plan:</span> {affected.join(', ')}</p>}
            <div class="row mt-12" style={{ flexWrap: 'wrap', gap: '8px' }}>
              {!p.warn && <button class="btn secondary small-btn" onClick={() => navigate('schmerzuebungen', { area: p.area })}><IconPlay size={16} /> Sanfte Übungen</button>}
              <button class="btn secondary small-btn" onClick={() => setSheet({ area: p.area, side: p.side || 'rechts' })}>Neu eintragen</button>
              <button class="btn secondary small-btn" onClick={() => quickFree(p)}>Beschwerdefrei</button>
            </div>
          </section>
        );
      })}

      {stale.length > 0 && (
        <>
          <h2 class="h2 mt-16" style={{ fontSize: '16px' }}>Noch aktuell?</h2>
          <p class="small muted mt-4">Diese Einträge sind älter als 4 Wochen und werden nicht mehr geschont.</p>
          {stale.map((p) => (
            <section key={p.key} class="card tight mt-8 row" aria-label={painLabel(p.area, p.side)}>
              <div class="grow">
                <p style={{ fontWeight: 700 }}>{painLabel(p.area, p.side)}</p>
                <p class="small muted">zuletzt {p.latest.level}/10 am {fmtDate(p.latest.at)}</p>
              </div>
              <button class="btn secondary small-btn" onClick={() => setSheet({ area: p.area, side: p.side || 'rechts' })}>Noch da</button>
              <button class="btn secondary small-btn" onClick={() => quickFree(p)}>Weg</button>
            </section>
          ))}
        </>
      )}

      {entries.length > 0 && (
        <section class="mt-16" aria-label="Alle Einträge">
          <button class="text-btn" onClick={() => setShowAll(!showAll)}>{showAll ? 'Einträge ausblenden' : `Alle Einträge (${entries.length})`}</button>
          {showAll && (
            <ul class="divided mt-4">
              {entries.map((e) => (
                <li key={e.id}>
                  <span class="grow" style={{ display: 'flex', flexDirection: 'column', padding: '6px 0' }}>
                    <span style={{ fontWeight: 600 }}>{painLabel(e.area, e.side)} · {e.level}/10</span>
                    <span class="small muted">{fmtDate(e.at, { day: 'numeric', month: 'short', year: 'numeric' })}{e.exId ? ` · bei ${exById(e.exId)?.name}` : ''}</span>
                  </span>
                  <button class="icon-btn" aria-label="Eintrag löschen" onClick={() => setDel(e.id)}><IconTrash size={18} color="var(--text-2)" /></button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <PainSheet open={!!sheet} onClose={() => setSheet(null)} area={sheet?.area} side={sheet?.side} />
      <Confirm open={!!del} onClose={() => setDel(null)} title="Eintrag löschen?" confirm="Löschen" text="Der Eintrag wird entfernt." onConfirm={async () => { const id = del; setDel(null); try { await deletePainEntry(id); } catch { toast('Löschen hat nicht geklappt.'); } }} />
    </main>
  );
}

// ---------- Sanfte Übungen für einen Bereich ----------
export function PainRoutineScreen({ area }) {
  const { pain, profile } = useAppState();
  const [done, setDone] = useState({});
  const a = areaById(area);
  const items = (PAIN_ROUTINES[area] || []).map((id) => ({ ...MOBI[id], amount: amountText(MOBI[id]) }));
  const st = painStatus(pain?.entries || []).find((p) => p.area === area && p.active && p.warn);
  const count = Object.values(done).filter(Boolean).length;
  if (!a) return <main class="screen"><TopBar onBack={back} /><Empty>Bereich nicht gefunden.</Empty></main>;
  return (
    <main class="screen has-actionbar">
      <TopBar onBack={back} title="Sanfte Übungen" />
      <h1 class="display display-l mt-8">{a.name}</h1>
      <p class="muted mt-4">Mobilisation und Dehnen · ca. {routineMinutes(items)} Min.</p>
      {st ? (
        <section class="banner warn-banner mt-12">
          <p style={{ fontWeight: 700, color: 'var(--text)' }}>Bitte erst abklären lassen</p>
          <p class="mt-4">Für {painLabel(st.area, st.side)} gibt es Warnzeichen. Lass das ärztlich oder physiotherapeutisch anschauen, bevor du hier Übungen machst.</p>
        </section>
      ) : (
        <>
          <section class="card hint mt-12" aria-label="Regel">
            <IconInfo size={22} color="var(--red-text)" />
            <p style={{ lineHeight: 1.4 }}>{PAIN_RULE}</p>
          </section>
          <div class="row mt-12"><div class="grow"><Bar pct={(count / items.length) * 100} /></div><span class="small muted nowrap">{count} von {items.length} erledigt</span></div>
          <RoutineList items={items} done={done} setDone={setDone} sound={profile?.prefs?.sound !== false} />
        </>
      )}
      <div class="actionbar"><button class="btn" onClick={back}>{count === items.length && items.length ? 'Fertig' : 'Zurück'}</button></div>
    </main>
  );
}

// ---------- Dysbalancen ----------
const STATUS_TEXT = { gut: 'Ausgeglichen', leicht: 'Leicht unausgeglichen', stark: 'Unausgeglichen', wenig: 'Zu wenig Daten' };
const trendText = (v) => (v === null ? '–' : `${v >= 0 ? '+' : ''}${v} %`);
const pct = (v) => Math.round(v * 100);
// Verhältnis als Balken: üblicher Bereich hinterlegt, dein Wert als Punkt
const GRADE_TEXT = { gut: 'im Bereich', 'knapp-unter': 'knapp darunter', 'knapp-ueber': 'knapp darüber', unter: 'darunter', ueber: 'darüber' };
const BASE_DAT = { bankdruecken: 'vom Bankdrücken', kniebeuge: 'von der Kniebeuge', beinstrecker: 'vom Beinstrecker' };
function RatioGauge({ it, label }) {
  const top = Math.max(it.hi || it.lo * 1.5, it.ratio) * 1.2;
  const x = (v) => Math.min(100, (v / top) * 100);
  const off = it.grade === 'unter' || it.grade === 'ueber';
  return (
    <div class="gauge mt-8" role="img" aria-label={`${label}: ${pct(it.ratio)} Prozent, üblich ${pct(it.lo)}${it.hi ? ` bis ${pct(it.hi)}` : ' oder mehr'} Prozent`}>
      <div class="gauge-track">
        <i class="gauge-band" style={{ left: `${x(it.lo)}%`, width: `${(it.hi ? x(it.hi) : 100) - x(it.lo)}%` }} />
        <b class="gauge-mark" style={{ left: `${x(it.ratio)}%`, background: off ? 'var(--red)' : it.grade === 'gut' ? '#fff' : 'var(--gold)' }} />
      </div>
    </div>
  );
}
function StrengthCard({ p }) {
  const chip = p.status === 'schwach' ? { cls: 'stark', text: 'Auffällig' }
    : p.status === 'knapp' ? { cls: 'leicht', text: p.near === 'unter' ? 'Knapp darunter' : p.near === 'ueber' ? 'Knapp darüber' : 'Uneinheitlich' }
      : p.status === 'gut' ? { cls: 'gut', text: 'Passt' } : { cls: '', text: 'Daten fehlen' };
  const val = (v) => <span class="nowrap"><span class="num" style={{ fontSize: '18px' }}>{fmtNum(v.value, 0)} kg</span> <span class="small muted">aus {fmtNum(v.w)} × {v.r}</span></span>;
  const watch = p.near === 'unter' ? p.other.name : p.near === 'ueber' ? p.base.name : null;
  return (
    <section class="card mt-8" aria-label={`Kraft: ${p.name}`}>
      <div class="between"><h3 style={{ fontSize: '16px', fontWeight: 700 }}>{p.name}</h3><span class={`status-chip ${chip.cls}`}>{chip.text}</span></div>
      {p.status === 'fehlt' ? (
        <p class="small muted mt-8">{p.missingBase
          ? `Für den Vergleich fehlt ${exName(p.base.ex)} aus den letzten 12 Wochen.`
          : p.options.length > 1 ? `Für den Vergleich fehlt eine dieser Übungen aus den letzten 12 Wochen: ${p.options.map((o) => exName(o.ex)).join(', ')}.` : `Für den Vergleich fehlt ${exName(p.options[0].ex)} aus den letzten 12 Wochen.`}</p>
      ) : (
        <>
          <div class="between mt-8"><span style={{ fontSize: '15px', fontWeight: 600 }}>{exName(p.base.ex)}</span>{val(p.a)}</div>
          {p.items.map((it) => (
            <div key={it.ex} class="kraft-item mt-12">
              <div class="between"><span style={{ fontSize: '15px' }}>{exName(it.ex)}</span>{val(it.b)}</div>
              <RatioGauge it={it} label={exName(it.ex)} />
              <p class="small muted mt-4">{pct(it.ratio)} % {BASE_DAT[p.base.ex] || `von ${exName(p.base.ex)}`}{it.perDumbbell ? ', je Hantel' : ''} · üblich {pct(it.lo)}{it.hi ? `–${pct(it.hi)} %` : ' % oder mehr'} · <span style={{ color: it.grade === 'unter' || it.grade === 'ueber' ? 'var(--red-text)' : it.grade === 'gut' ? undefined : 'var(--gold)' }}>{GRADE_TEXT[it.grade]}</span>{it.machine ? ' · Maschine, grober Anhalt' : ''}</p>
            </div>
          ))}
          {p.weak && <p class="small mt-12"><strong>Mögliche Schwachstelle: {p.weak.name}.</strong> {p.weak.tip}</p>}
          {p.status === 'knapp' && (p.machineOnly
            ? <p class="small mt-12">Deutlich außerhalb, aber nur an einer Maschine gemessen. Maschinen unterscheiden sich stark, deshalb ist das nur ein Hinweis. Mit einer zweiten Übung für {p.other.name === 'Rücken' ? 'den Rücken' : 'die Schultern'} wird die Einschätzung sicherer.</p>
            : <p class="small mt-12">{watch ? `Knapp außerhalb des üblichen Bereichs. Behalte ${watch} im Blick.` : 'Je nach Übung mal darüber, mal darunter. Im Blick behalten.'}</p>)}
          {p.items.length > 1 && !p.weak && p.items.some((it) => it.grade === 'unter' || it.grade === 'ueber') && <p class="small muted mt-4">Eine Schwachstelle meldet die App erst, wenn die meisten Übungen deutlich daneben liegen.</p>}
        </>
      )}
    </section>
  );
}

export function BalanceScreen() {
  const { sessions, profile, pain } = useAppState();
  const report = useMemo(() => balanceReport(sessions), [sessions]);
  const kraft = useMemo(() => strengthReport(sessions), [sessions]);
  const picks = useMemo(() => ausgleichFor([]), [sessions, pain]);
  const day = useMemo(() => ausgleichstagPlan(), [sessions, pain]);
  const on = ausgleichOn();
  const [start, setStart] = useState(false);
  return (
    <main class="screen">
      <TopBar onBack={back} title="Dysbalancen" />
      {kraft.weak.length > 0 && <p class="banner warn-banner mt-8"><strong style={{ color: 'var(--text)' }}>Mögliche Schwachstelle: {kraft.weak.join(', ')}</strong></p>}

      <h2 class="h2 mt-16" style={{ fontSize: '18px' }}>Kraftverhältnisse</h2>
      <p class="small muted mt-4">Geschätztes Maximalgewicht aus deinem besten Satz der letzten 12 Wochen, verglichen mit üblichen Verhältnissen aus dem Kraftsport. Das sind Richtwerte, Körperbau und Hebel sind verschieden.</p>
      {kraft.pairs.map((p) => <StrengthCard key={p.id} p={p} />)}

      <h2 class="h2 mt-20" style={{ fontSize: '18px' }}>Trainingsumfang</h2>
      <p class="small muted mt-4">Aus deinen Trainings der letzten 4 Wochen. Gezählt werden Arbeitssätze: Hauptmuskel voll, mittrainierte Arme und unterer Rücken halb.</p>
      {report.pairs.map((p) => {
        const max = Math.max(p.setsA, p.setsB, 1);
        const row = (side, v, tr) => (
          <div class="balance-row mt-8">
            <span class="small" style={{ fontWeight: 600 }}>{side.name}</span>
            <div class="balance-bar"><i style={{ width: `${(v / max) * 100}%`, background: p.weak && p.weak.id === side.id ? 'var(--red)' : 'var(--text-3)' }} /></div>
            <span class="num nowrap" style={{ fontSize: '17px', textAlign: 'right' }}>{fmtNum(v)}</span>
          </div>
        );
        return (
          <section key={p.id} class="card mt-12" aria-label={p.name}>
            <div class="between"><h2 class="h2" style={{ fontSize: '16px' }}>{p.name}</h2><span class={`status-chip ${p.status}`}>{STATUS_TEXT[p.status]}</span></div>
            {row(p.a, p.setsA)}
            {row(p.b, p.setsB)}
            <p class="small muted mt-8">Sätze in 4 Wochen{p.trendA !== null || p.trendB !== null ? ` · Kraft: ${p.a.name} ${trendText(p.trendA)}, ${p.b.name} ${trendText(p.trendB)}` : ''}</p>
            {p.weak && <p class="small mt-4"><strong>{p.weak.name}</strong> kommt zu kurz.</p>}
          </section>
        );
      })}

      <section class="card mt-12" aria-label="Links und rechts">
        <h2 class="h2" style={{ fontSize: '16px' }}>Links und rechts</h2>
        {report.sides.length ? (
          <ul class="divided mt-8">
            {report.sides.map((x) => (
              <li key={x.ex} style={{ padding: '6px 0', alignItems: 'flex-start' }}>
                <span class="grow" style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontWeight: 600 }}>{exById(x.ex)?.name}</span>
                  <span class="small muted">links {x.l} · rechts {x.r} Wdh. in {x.sets} Sätzen</span>
                  {x.flag && <span class="small" style={{ color: 'var(--red-text)' }}>{x.weak === 'links' ? 'Links' : 'Rechts'} {x.diff} % weniger: mit dieser Seite beginnen und auf beiden Seiten gleich viele Wiederholungen machen.</span>}
                </span>
                <span class={`status-chip ${x.flag ? 'stark' : 'gut'}`}>{x.flag ? `${x.diff} %` : 'gleich'}</span>
              </li>
            ))}
          </ul>
        ) : <p class="small muted mt-8">Noch keine Daten. Bei einseitigen Übungen wie Ausfallschritten oder einarmigem Rudern trägst du jetzt links und rechts getrennt ein.</p>}
      </section>

      <section class="card mt-12" aria-label="Ausgleich">
        <h2 class="h2" style={{ fontSize: '16px' }}>Ausgleich</h2>
        <div class="row mt-8">
          <div class="grow"><p style={{ fontWeight: 600 }}>Ausgleichsübungen am Ende deiner Trainings</p><p class="small muted">Nur wenn etwas zu kurz kommt, 2 Sätze je Übung</p></div>
          <Switch label="Ausgleichsübungen am Ende deiner Trainings" checked={on} onChange={(v) => setAusgleichOn(v)} />
        </div>
        {picks.length ? (
          <ul class="divided mt-8">{picks.map((x) => <li key={x.ex} style={{ padding: '4px 0' }}><span class="grow">{exById(x.ex).name}</span><span class="small muted">{x.why}</span></li>)}</ul>
        ) : <p class="small muted mt-8">Gerade passt alles, es wird nichts angehängt.</p>}
        <button class="btn mt-12" onClick={() => setStart(true)}><IconPlay size={20} color="#fff" /> Ausgleichstag starten</button>
        <p class="small muted mt-8">{day.picks.length} Übungen: {day.picks.map((x) => exById(x.ex).name).join(', ')}</p>
        {(pain?.entries || []).length > 0 && <p class="small muted mt-4">Übungen, die einen schmerzenden Bereich belasten, werden nicht vorgeschlagen.</p>}
      </section>
      <StartSheet open={start} onClose={() => setStart(false)} info={null} preset={{ kind: 'ausgleich' }} />
    </main>
  );
}
