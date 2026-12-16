// Training starten: ein Tag aus dem Plan, ein Einzeltag oder ein freies Training
import { useEffect, useState } from 'preact/hooks';
import { useAppState, navigate, startWorkout, singleDays, FREE_PLAN, ausgleichOn, setAusgleichOn, ausgleichFor, ausgleichstagPlan } from '../state.js';
import { exById } from '../data/exercises.js';
import { Sheet, Switch } from './ui.jsx';
import { IconFlame } from './Icons.jsx';
import { estimateDayMinutes } from '../data/plans.js';
import { firstName } from '../lib/calc.js';

const dayInfo = (d) => (d.circuit ? `Zirkel · ${d.items.length} Stationen · ca. ${estimateDayMinutes(d)} Min.` : `${d.items.length} ${d.items.length === 1 ? 'Übung' : 'Übungen'} · ca. ${estimateDayMinutes(d)} Min.`);

function Option({ selected, title, sub, onClick }) {
  return (
    <li>
      <button class="list-item" style={{ minHeight: '56px', borderColor: selected ? 'var(--red)' : undefined }} aria-pressed={selected ? 'true' : 'false'} onClick={onClick}>
        <span class="grow" style={{ display: 'flex', flexDirection: 'column' }}>
          <span class="li-title">{title}</span>
          <span class="li-sub">{sub}</span>
        </span>
      </button>
    </li>
  );
}

// info: aktueller Plan (oder null); preset: { kind: 'single', id } wählt einen Einzeltag vor
export function StartSheet({ open, onClose, info, preset }) {
  const { members, user, sessions } = useAppState();
  const others = members.filter((m) => m.uid !== user.uid);
  const singles = singleDays();
  const lastPartnerUid = sessions.find((s) => s.partnerUid)?.partnerUid || '';
  const ownSingles = singles.filter((d) => !d.builtin);
  const initial = () => preset || (info ? { kind: 'plan', idx: info.nextIdx } : ownSingles.length ? { kind: 'single', id: ownSingles[0].id } : { kind: 'free' });
  const [partner, setPartner] = useState(lastPartnerUid);
  const [pMode, setPMode] = useState(() => { try { return localStorage.getItem('feni.partnermode') === '1'; } catch { return false; } });
  const [sel, setSel] = useState(initial);
  useEffect(() => { if (open) setSel(initial()); }, [open]);

  const go = (withWarmup) => {
    const p = others.find((m) => m.uid === partner);
    const single = sel.kind === 'single' ? singles.find((x) => x.id === sel.id) : null;
    const plan = sel.kind === 'plan' ? info.plan : sel.kind === 'ausgleich' ? ausgleichstagPlan() : single || FREE_PLAN;
    startWorkout({ plan, dayIndex: sel.kind === 'plan' ? sel.idx : 0, partner: p ? { uid: p.uid, name: firstName(p.name) } : null, partnerMode: !!p && pMode, ausgleich: addOn.length > 0 && aOn });
    onClose();
    navigate(withWarmup ? 'warmup' : 'workout');
  };
  const isSel = (kind, key) => sel.kind === kind && (kind === 'free' || kind === 'ausgleich' || (kind === 'plan' ? sel.idx === key : sel.id === key));
  const partnerName = firstName(others.find((m) => m.uid === partner)?.name || '');
  const changeMode = (v) => { setPMode(v); try { localStorage.setItem('feni.partnermode', v ? '1' : '0'); } catch { /* egal */ } };
  // Ausgleichsübungen am Ende: nur für Tage aus dem Plan und Einzeltage, nicht für Zirkel, freies Training und den Ausgleichstag
  const [aOn, setAOn] = useState(ausgleichOn);
  useEffect(() => { if (open) setAOn(ausgleichOn()); }, [open]);
  const selDay = sel.kind === 'plan' ? info?.plan?.days?.[sel.idx] : sel.kind === 'single' ? singles.find((x) => x.id === sel.id)?.days?.[0] : null;
  const isCircuitSel = !!selDay?.circuit;
  const addOn = open && selDay && !selDay.circuit && selDay.items.length ? ausgleichFor(selDay.items.map((it) => it.ex)) : [];
  const dayAus = open ? ausgleichstagPlan() : null;

  return (
    <Sheet open={open} onClose={onClose} title="Training starten">
      <p class="label">Mit wem trainierst du?</p>
      <div class="chips mt-8">
        <button class="chip" aria-pressed={!partner ? 'true' : 'false'} onClick={() => setPartner('')}>Allein</button>
        {others.map((m) => <button key={m.uid} class="chip" aria-pressed={partner === m.uid ? 'true' : 'false'} onClick={() => setPartner(m.uid)}>{firstName(m.name)}</button>)}
      </div>
      {partner && !isCircuitSel && (
        <section class="card tight row mt-12" aria-label="Partner-Modus">
          <div class="grow">
            <p style={{ fontWeight: 700 }}>Sätze von {partnerName} mit erfassen</p>
            <p class="small muted">Sein Training landet danach automatisch in seinem FENI.</p>
          </div>
          <Switch label={`Sätze von ${partnerName} mit erfassen`} checked={pMode} onChange={changeMode} />
        </section>
      )}
      {partner && isCircuitSel && (
        <section class="card tight row mt-12" aria-label="Partner-Modus">
          <div class="grow">
            <p style={{ fontWeight: 700 }}>Zirkel auch für {partnerName} speichern</p>
            <p class="small muted">Stationen, Runden und Dauer landen automatisch in seinem FENI. Wiederholungen trägst nur du ein.</p>
          </div>
          <Switch label={`Zirkel auch für ${partnerName} speichern`} checked={pMode} onChange={changeMode} />
        </section>
      )}

      {info && (
        <>
          <p class="label mt-16">Trainingstag aus deinem Plan</p>
          <p class="small muted">Wenn ihr gemeinsam trainiert, wählt denselben Tag.</p>
          <ul class="list mt-8">
            {info.plan.days.map((d, i) => (
              <Option key={d.id} selected={isSel('plan', i)} title={d.name} sub={`${dayInfo(d)}${i === info.nextIdx ? ' · als Nächstes dran' : ''}`} onClick={() => setSel({ kind: 'plan', idx: i })} />
            ))}
          </ul>
        </>
      )}

      <p class="label mt-16">Einzelnen Tag trainieren</p>
      <p class="small muted">Zählt nicht zu deinem Plan.</p>
      <ul class="list mt-8">
        {singles.map((d) => (
          <Option key={d.id} selected={isSel('single', d.id)} title={d.name} sub={`${dayInfo(d.days[0])}${d.builtin ? (d.days[0].home ? ' · ohne Geräte' : '') : d.ownerUid === user.uid ? '' : ` · von ${firstName(d.ownerName || '')}`}`} onClick={() => setSel({ kind: 'single', id: d.id })} />
        ))}
        <Option selected={isSel('ausgleich')} title="Ausgleichstag" sub={dayAus ? `${dayAus.picks.length} Übungen für deine schwächeren Seiten und den Rumpf` : ''} onClick={() => setSel({ kind: 'ausgleich' })} />
        <Option selected={isSel('free')} title="Freies Training" sub="Leer starten und die Übungen im Training hinzufügen" onClick={() => setSel({ kind: 'free' })} />
      </ul>

      {addOn.length > 0 && (
        <section class="card tight row mt-12" aria-label="Ausgleich am Ende">
          <div class="grow">
            <p style={{ fontWeight: 700 }}>Ausgleich am Ende</p>
            <p class="small muted">{addOn.map((x) => exById(x.ex).name).join(', ')}</p>
          </div>
          <Switch label="Ausgleichsübungen am Ende" checked={aOn} onChange={(v) => { setAOn(v); setAusgleichOn(v); }} />
        </section>
      )}

      <button class="btn mt-16" onClick={() => go(true)}><IconFlame size={20} color="#fff" /> Mit Aufwärmen starten</button>
      <button class="btn secondary mt-8" onClick={() => go(false)}>Direkt loslegen</button>
    </Sheet>
  );
}
