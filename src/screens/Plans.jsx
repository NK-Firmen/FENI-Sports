import { useState } from 'preact/hooks';
import { useAppState, navigate, back, allPlans, singleDays, findPlan, currentPlanInfo, startPlan, deletePlan, goTab, currentPains } from '../state.js';
import { painHits, avoidAreas } from '../lib/pain.js';
import { alternativesFor } from '../lib/balance.js';
import { painLabel } from '../data/pain.js';
import { TabBar, TopBar, Bar, Confirm, Avatar } from '../components/ui.jsx';
import { IconPlus, IconNext, IconBook, IconSearch, IconPlay } from '../components/Icons.jsx';
import { StartSheet } from '../components/StartSheet.jsx';
import { exById, EXERCISES, GROUPS, EQUIPMENT } from '../data/exercises.js';
import { hasCircuit, estimateDayMinutes } from '../data/plans.js';
import { firstName } from '../lib/calc.js';

function planMeta(p) {
  if (p.kind === 'single') { const d = p.days[0]; return d.circuit ? `Zirkel · ${d.items.length} Stationen · ca. ${estimateDayMinutes(d)} Min.` : `${d.items.length} ${d.items.length === 1 ? 'Übung' : 'Übungen'} · ca. ${estimateDayMinutes(d)} Min.`; }
  const n = p.days.length;
  return `${n} ${n === 1 ? 'Tag' : 'Tage'} · ${p.weeks} Wochen${p.freq ? ` · ${p.freq}` : ''}`;
}

export function Plans() {
  const { members, user } = useAppState();
  const [filter, setFilter] = useState('all');
  const info = currentPlanInfo();
  const plans = allPlans().filter((p) => filter === 'all' || (filter === 'builtin' ? p.builtin : !p.builtin));
  const singles = singleDays();
  const samePlan = info ? members.filter((m) => m.uid !== user.uid && m.currentPlan?.id === info.plan.id) : [];
  return (
    <main class="screen has-tabbar">
      <div class="between">
        <h1 class="display display-l">Pläne</h1>
        <button class="btn small" onClick={() => navigate('editor', {})}><IconPlus size={18} color="#fff" /> Eigener Plan</button>
      </div>

      {info && (
        <button class="card accent mt-16" style={{ width: '100%', textAlign: 'left', color: '#fff' }} onClick={() => navigate('plan', { id: info.plan.id })}>
          <p class="small red-text" style={{ fontWeight: 600 }}>Dein aktueller Plan</p>
          <h2 class="mt-4" style={{ fontSize: '22px', fontWeight: 700 }}>{info.plan.name}</h2>
          <p class="muted mt-4" style={{ fontSize: '14px' }}>Woche {Math.min(info.week, info.weeks)} von {info.weeks} · {info.changeText}</p>
          <div class="mt-8"><Bar pct={(Math.min(info.week, info.weeks) / info.weeks) * 100} /></div>
          <div class="between mt-12">
            <span class="small muted">{info.plan.days.map((d) => d.name).join(' → ')}</span>
            {samePlan.length > 0 && <span class="row" style={{ gap: '6px', fontSize: '14px' }}><Avatar name={samePlan[0].name} photo={samePlan[0].photo} size="s" />mit {samePlan.slice(0, 2).map((m) => firstName(m.name)).join(', ')}{samePlan.length > 2 ? ` +${samePlan.length - 2}` : ''}</span>}
          </div>
        </button>
      )}

      <div class="chips mt-16">
        <button class="chip" aria-pressed={filter === 'all' ? 'true' : 'false'} onClick={() => setFilter('all')}>Alle</button>
        <button class="chip" aria-pressed={filter === 'builtin' ? 'true' : 'false'} onClick={() => setFilter('builtin')}>Fertige</button>
        <button class="chip" aria-pressed={filter === 'own' ? 'true' : 'false'} onClick={() => setFilter('own')}>Von euch</button>
      </div>

      <ul class="list mt-12">
        {plans.map((p) => (
          <li key={p.id}>
            <button class="list-item" onClick={() => navigate('plan', { id: p.id })}>
              <span class="grow" style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <span class="li-title">{p.name}</span>
                <span class="li-sub">{p.builtin ? planMeta(p) : `von ${p.ownerUid === user.uid ? 'dir' : firstName(p.ownerName || '')} · ${planMeta(p)}`}</span>
              </span>
              <span class={`tag ${p.builtin ? '' : 'red'}`}>{p.builtin ? 'Fertig' : 'Eigener'}</span>
            </button>
          </li>
        ))}
        {!plans.length && <li class="empty">Noch keine eigenen Pläne. Bau den ersten!</li>}
      </ul>

      <div class="between mt-20">
        <h2 class="h2">Einzeltage</h2>
        <button class="btn small secondary" onClick={() => navigate('editor', { single: true })}><IconPlus size={18} /> Neuer Einzeltag</button>
      </div>
      <p class="small muted mt-4">Einzelne Trainingstage ohne 6-Wochen-Plan. Sie zählen nicht zu deinem Plan.</p>
      <ul class="list mt-8">
        {singles.map((p) => (
          <li key={p.id}>
            <button class="list-item" onClick={() => navigate('plan', { id: p.id })}>
              <span class="grow" style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <span class="li-title">{p.name}</span>
                <span class="li-sub">{p.builtin ? (p.days[0].home ? 'Für zu Hause, ohne Geräte' : 'Fertiger Tag') : `von ${p.ownerUid === user.uid ? 'dir' : firstName(p.ownerName || '')}`} · {planMeta(p)}</span>
              </span>
              <IconNext size={18} color="var(--text-2)" />
            </button>
          </li>
        ))}
        {!singles.length && <li class="empty">Noch keine Einzeltage. Bau einen oder speichere ein freies Training.</li>}
      </ul>

      <button class="btn secondary mt-16" onClick={() => navigate('library')}><IconBook size={20} /> Alle Übungen und Anleitungen</button>
      <TabBar active="plans" />
    </main>
  );
}

export function PlanDetail({ id }) {
  const { user, profile, pain } = useAppState();
  const pains = pain ? currentPains() : [];
  // Übung belastet einen schmerzenden Bereich: Hinweis und Tauschvorschlag
  const schonung = (exId) => {
    const h = painHits(exId, pains);
    if (!h.length) return null;
    const alt = alternativesFor(exId, avoidAreas(pains))[0];
    return <span class="small schonung-text">Belastet {h.map((x) => painLabel(x.area, x.side)).join(', ')}{alt ? ` · Tauschvorschlag: ${exById(alt).name}` : ''}</span>;
  };
  const plan = findPlan(id);
  const [ask, setAsk] = useState(false);
  const [del, setDel] = useState(false);
  const [startOpen, setStartOpen] = useState(false);
  if (!plan) return <main class="screen"><TopBar onBack={back} /><p class="empty">Diesen Plan gibt es nicht mehr.</p></main>;
  const info = currentPlanInfo();
  const isCurrent = info?.plan.id === plan.id;
  const own = !plan.builtin && plan.ownerUid === user.uid;
  const single = plan.kind === 'single';
  const copy = () => navigate('editor', single ? { copyOf: plan.id, single: true } : { copyOf: plan.id });
  const title = single ? (plan.builtin ? 'Fertiger Einzeltag' : own ? 'Dein Einzeltag' : `Einzeltag von ${firstName(plan.ownerName || '')}`) : plan.builtin ? 'Fertiger Plan' : own ? 'Dein Plan' : `Plan von ${firstName(plan.ownerName || '')}`;
  return (
    <main class="screen has-actionbar">
      <TopBar onBack={back} title={title} />
      <h1 class="display display-m mt-12">{plan.name}</h1>
      <p class="muted mt-4">{planMeta(plan)}{plan.goal ? ` · ${plan.goal}` : ''}</p>
      {plan.description && <p class="mt-8" style={{ fontSize: '15px' }}>{plan.description}</p>}
      {isCurrent && <p class="banner mt-12">Läuft gerade · Woche {Math.min(info.week, info.weeks)} von {info.weeks}</p>}

      {plan.days.map((d, k) => (
        <section key={d.id} class="card mt-12" aria-label={d.name}>
          {single ? <h2 class="h2">Übungen</h2> : <h2 class="h2"><span class="red-text">Tag {String.fromCharCode(65 + k)}</span> · {d.name}</h2>}
          {d.circuit ? (
            <>
              <p class="small muted mt-4">Zirkel · {d.items.length} Stationen · {d.circuit.rounds} Runden · {d.circuit.work} s Arbeit, {d.circuit.switch} s Wechsel · ca. {estimateDayMinutes(d)} Min.</p>
              <ol class="divided mt-8">
                {d.items.map((it, n) => (
                  <li key={n}>
                    <button class="row grow" style={{ border: 0, background: 'transparent', color: '#fff', padding: '6px 0', textAlign: 'left', minHeight: '44px' }} onClick={() => navigate('exercise', { id: it.ex })}>
                      <span class="num red-text" style={{ width: '24px', fontSize: '17px' }}>{n + 1}</span>
                      <span class="grow" style={{ fontSize: '15px', display: 'flex', flexDirection: 'column' }}><span>{exById(it.ex).name}</span>{schonung(it.ex)}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </>
          ) : (
          <ul class="divided mt-8">
            {d.items.map((it, n) => {
              const ex = exById(it.ex);
              return (
                <li key={n}>
                  <button class="row grow" style={{ border: 0, background: 'transparent', color: '#fff', padding: '6px 0', textAlign: 'left', minHeight: '44px' }} onClick={() => navigate('exercise', { id: it.ex })}>
                    <span class="grow" style={{ fontSize: '15px', display: 'flex', flexDirection: 'column' }}><span>{ex.name}</span>{schonung(it.ex)}</span>
                    <span class="small muted nowrap">{it.sets} × {it.min}–{it.max}{ex.type === 'time' ? ' s' : ''}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          )}
        </section>
      ))}

      {(!hasCircuit(plan) || own) && (
        <div class="row mt-16">
          {!hasCircuit(plan) && <button class="btn secondary" onClick={copy}>Kopieren & anpassen</button>}
          {own && <button class="btn secondary" onClick={() => navigate('editor', { id: plan.id })}>Bearbeiten</button>}
        </div>
      )}
      {own && <button class="btn danger mt-8" onClick={() => setDel(true)}>{single ? 'Einzeltag löschen' : 'Plan löschen'}</button>}

      <div class="actionbar">
        {single
          ? <button class="btn" onClick={() => setStartOpen(true)}><IconPlay /> Diesen Tag trainieren</button>
          : isCurrent
          ? <button class="btn" onClick={() => goTab('home')}>Zum nächsten Training</button>
          : <button class="btn" onClick={() => (profile?.currentPlan ? setAsk(true) : startPlan(plan.id).then(() => goTab('home')))}>Diesen Plan starten</button>}
      </div>
      <Confirm open={ask} onClose={() => setAsk(false)} title="Plan wechseln?" confirm="Plan starten"
        text={`Dein aktueller Plan endet. „${plan.name}“ startet mit Woche 1 und läuft ${plan.weeks} Wochen.`}
        onConfirm={() => startPlan(plan.id).then(() => goTab('home'))} />
      <Confirm open={del} onClose={() => setDel(false)} title={single ? 'Einzeltag löschen?' : 'Plan löschen?'} confirm="Löschen" text={`${single ? 'Der Einzeltag' : 'Der Plan'} verschwindet für alle. Deine Trainings bleiben gespeichert.`}
        onConfirm={() => deletePlan(plan.id).then(() => back())} />
      {single && <StartSheet open={startOpen} onClose={() => setStartOpen(false)} info={info} preset={{ kind: 'single', id: plan.id }} />}
    </main>
  );
}

export function Library() {
  const [q, setQ] = useState('');
  const needle = q.trim().toLowerCase();
  return (
    <main class="screen">
      <TopBar onBack={back} title="Übungen" />
      <div class="row mt-12" style={{ position: 'relative' }}>
        <span style={{ position: 'absolute', left: '12px', top: '13px' }}><IconSearch size={20} color="var(--text-3)" /></span>
        <label for="lib-q" class="visually-hidden">Übung suchen</label>
        <input id="lib-q" class="input" style={{ paddingLeft: '42px' }} placeholder="Übung suchen" value={q} onInput={(e) => setQ(e.currentTarget.value)} />
      </div>
      {GROUPS.map((g) => {
        const list = EXERCISES.filter((e) => e.group === g.id && (!needle || e.name.toLowerCase().includes(needle)));
        if (!list.length) return null;
        return (
          <section key={g.id} class="mt-16" aria-label={g.name}>
            <h2 class="label">{g.name}</h2>
            <ul class="list mt-8">
              {list.map((e) => (
                <li key={e.id}>
                  <button class="list-item" style={{ minHeight: '56px' }} onClick={() => navigate('exercise', { id: e.id })}>
                    <span class="grow" style={{ display: 'flex', flexDirection: 'column' }}>
                      <span class="li-title" style={{ fontSize: '15px' }}>{e.name}</span>
                      <span class="li-sub">{EQUIPMENT[e.equipment]}{e.setup ? ` · ${e.setup}` : ''}</span>
                    </span>
                    <IconNext size={18} color="var(--text-2)" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </main>
  );
}
