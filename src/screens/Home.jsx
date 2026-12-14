import { useState, useMemo, useEffect } from 'preact/hooks';
import { useAppState, navigate, goTab, currentPlanInfo, startWorkout, findPlan, loadBoard, weeklyRecapDue, markWeeklySeen } from '../state.js';
import { TabBar, Sheet, Avatar, Bar } from '../components/ui.jsx';
import { IconPlans, IconChart, IconTrophy, IconMedal, IconPlay, IconFlame, IconRun } from '../components/Icons.jsx';
import { SportSheet } from '../components/SportSheet.jsx';
import { WeeklyRecap, buildRecap } from '../components/WeeklyRecap.jsx';
import { exById, exType } from '../data/exercises.js';
import { FOCUS_LABEL } from '../data/routines.js';
import { suggestNextPlanId } from '../data/plans.js';
import { fmtDay, firstName, fmtNum, fmtClock, weeklySeries, DAY, fmtBest } from '../lib/calc.js';

export function estimateMinutes(day) {
  const sec = day.items.reduce((s, it) => s + it.sets * (45 + (it.rest || 90)), 0);
  return Math.max(15, Math.round(sec / 60 / 5) * 5);
}

function progressTeaser(sessions) {
  const since = Date.now() - 56 * DAY;
  const count = {};
  sessions.filter((s) => s.startedAt >= since).forEach((s) => s.exercises.forEach((e) => { if (exType(exById(e.ex)) === 'weight') count[e.ex] = (count[e.ex] || 0) + 1; }));
  const top = Object.entries(count).sort((a, b) => b[1] - a[1])[0];
  if (!top) return null;
  const series = weeklySeries(top[0], sessions, 'weight', since);
  if (series.length < 2) return null;
  const diff = series[series.length - 1].y - series[0].y;
  return `${exById(top[0]).name.replace(/ \(.*\)/, '')} ${diff >= 0 ? '+' : ''}${fmtNum(diff)} kg`;
}

export function Home() {
  const { profile, sessions, sports, workout, mode, members, user } = useAppState();
  const info = currentPlanInfo();
  const [sheet, setSheet] = useState(false);
  const [sportOpen, setSportOpen] = useState(false);
  const [recap, setRecap] = useState(null);
  // Einmal pro Woche, beim ersten Öffnen ab Montag: Zwischenstand als Ansporn
  useEffect(() => {
    if (!weeklyRecapDue()) return undefined;
    let alive = true;
    loadBoard().then((b) => {
      if (!alive) return;
      markWeeklySeen();
      setRecap(buildRecap(b, user.uid, sessions, sports));
    }).catch(() => { /* ohne Netz beim nächsten Öffnen */ });
    return () => { alive = false; };
  }, []);
  const latestPr = useMemo(() => {
    for (const s of sessions) if (s.prs && s.prs.length) return s.prs[0];
    return null;
  }, [sessions]);
  const teaser = useMemo(() => progressTeaser(sessions), [sessions]);
  const name = firstName(profile?.name || user?.name || '');
  const nextDay = info ? info.plan.days[info.nextIdx] : null;
  const lastPartner = sessions.find((s) => s.partnerName)?.partnerName;

  return (
    <main class="screen has-tabbar">
      <header class="between" style={{ alignItems: 'flex-start' }}>
        <div>
          <p class="muted" style={{ fontSize: '15px', fontWeight: 500 }}>{fmtDay(Date.now())}</p>
          <h1 class="display display-xl red mt-4">Hey {name}!</h1>
        </div>
        <button class="icon-btn" aria-label="Profil" onClick={() => navigate('profile')}><Avatar name={profile?.name} /></button>
      </header>

      {mode === 'demo' && <p class="banner mt-16">Testversion mit Beispieldaten. Alles bleibt nur auf diesem Gerät.</p>}

      {workout ? (
        <section class="card accent mt-20" aria-label="Laufendes Training">
          <p class="label red-text">Training läuft</p>
          <h2 class="display display-l mt-4">{workout.dayName}</h2>
          <p class="muted mt-4">{workout.planName} · seit {fmtClock((Date.now() - workout.startedAt) / 1000)}</p>
          <button class="btn mt-16" onClick={() => navigate('workout')}><IconPlay /> Training fortsetzen</button>
        </section>
      ) : info && nextDay ? (
        <section class="card mt-20" aria-label="Nächstes Training">
          <div class="between"><p class="label">Nächstes Training</p><p class="small red-text" style={{ fontWeight: 600 }}>Tag {info.nextIdx + 1} von {info.plan.days.length}</p></div>
          <h2 class="display display-l mt-4">{nextDay.name}</h2>
          <p class="muted mt-4" style={{ fontSize: '15px' }}>{FOCUS_LABEL[nextDay.focus] || ''} · ca. {estimateMinutes(nextDay)} Min.</p>
          <div class="mt-12">
            <div class="between small muted" style={{ alignItems: 'flex-start' }}><span style={{ minWidth: 0 }}>{info.plan.name}</span><span class="nowrap">Woche {Math.min(info.week, info.weeks)} von {info.weeks}</span></div>
            <div class="mt-4"><Bar pct={(Math.min(info.week, info.weeks) / info.weeks) * 100} /></div>
          </div>
          {info.expired && (
            <div class="card hint mt-12">
              <span>Dein Plan ist durch. Zeit für neue Trainingsreize: Wie wäre es mit <strong>{findPlan(suggestNextPlanId(info.plan.id))?.name}</strong>?</span>
            </div>
          )}
          {lastPartner && <div class="row mt-12"><Avatar name={lastPartner} size="s" /><span style={{ fontSize: '14px' }}>Zuletzt mit {lastPartner} trainiert</span></div>}
          <button class="btn mt-16" onClick={() => setSheet(true)}><IconPlay /> Training starten</button>
          <button class="btn secondary mt-8" onClick={() => setSportOpen(true)}><IconRun size={20} /> Anderen Sport eintragen</button>
          {info.expired && <button class="btn secondary mt-8" onClick={() => goTab('plans')}>Neuen Plan wählen</button>}
        </section>
      ) : (
        <section class="card accent mt-20">
          <p class="label red-text">Los geht's</p>
          <h2 class="display display-m mt-4">Wähle deinen ersten Plan</h2>
          <p class="muted mt-8">Es gibt fertige Pläne für eure Geräte. Du kannst auch einen eigenen bauen.</p>
          <button class="btn mt-16" onClick={() => goTab('plans')}>Pläne ansehen</button>
          <button class="btn secondary mt-8" onClick={() => setSportOpen(true)}><IconRun size={20} /> Anderen Sport eintragen</button>
        </section>
      )}

      <div class="tiles mt-16">
        <button class="tile" onClick={() => goTab('plans')}>
          <span class="tile-icon"><IconPlans size={20} color="var(--red-text)" /></span>
          <span class="tile-title">Pläne</span>
          <span class="tile-sub">{info ? info.changeText : 'Plan wählen'}</span>
        </button>
        <button class="tile" onClick={() => goTab('progress')}>
          <span class="tile-icon"><IconChart size={20} color="var(--red-text)" /></span>
          <span class="tile-title">Fortschritt</span>
          <span class="tile-sub">{teaser || 'Noch keine Daten'}</span>
        </button>
        <button class="tile" onClick={() => goTab('leaderboard')}>
          <span class="tile-icon"><IconTrophy size={20} color="var(--red-text)" /></span>
          <span class="tile-title">Bestenliste</span>
          <span class="tile-sub">{members.length} {members.length === 1 ? 'Person' : 'Personen'}</span>
        </button>
        <button class="tile" onClick={() => navigate('records')}>
          <span class="tile-icon gold"><IconMedal size={20} color="var(--gold)" /></span>
          <span class="tile-title">{latestPr ? 'Neuer Rekord' : 'Rekorde'}</span>
          <span class="tile-sub" style={latestPr ? { color: 'var(--gold)' } : null}>{latestPr ? `${exById(latestPr.ex).name.replace(/ \(.*\)/, '')} ${fmtBest(exById(latestPr.ex), latestPr)}` : 'Noch keine Rekorde'}</span>
        </button>
      </div>

      {info && nextDay && <StartSheet open={sheet} onClose={() => setSheet(false)} info={info} />}
      <SportSheet open={sportOpen} onClose={() => setSportOpen(false)} />
      <WeeklyRecap recap={recap} onClose={() => setRecap(null)} />
      <TabBar active="home" />
    </main>
  );
}

function StartSheet({ open, onClose, info }) {
  const { members, user, sessions } = useAppState();
  const others = members.filter((m) => m.uid !== user.uid);
  const lastPartnerUid = sessions.find((s) => s.partnerUid)?.partnerUid || '';
  const [partner, setPartner] = useState(lastPartnerUid);
  const [dayIdx, setDayIdx] = useState(info.nextIdx);
  const go = (withWarmup) => {
    const p = others.find((m) => m.uid === partner);
    startWorkout({ plan: info.plan, dayIndex: dayIdx, partner: p ? { uid: p.uid, name: firstName(p.name) } : null });
    onClose();
    navigate(withWarmup ? 'warmup' : 'workout');
  };
  return (
    <Sheet open={open} onClose={onClose} title="Training starten">
      <p class="label">Mit wem trainierst du?</p>
      <div class="chips mt-8">
        <button class="chip" aria-pressed={!partner ? 'true' : 'false'} onClick={() => setPartner('')}>Allein</button>
        {others.map((m) => <button key={m.uid} class="chip" aria-pressed={partner === m.uid ? 'true' : 'false'} onClick={() => setPartner(m.uid)}>{firstName(m.name)}</button>)}
      </div>
      <p class="label mt-16">Trainingstag</p>
      <p class="small muted">Wenn ihr gemeinsam trainiert, wählt denselben Tag.</p>
      <ul class="list mt-8">
        {info.plan.days.map((d, i) => (
          <li key={d.id}>
            <button class="list-item" style={{ minHeight: '56px', borderColor: dayIdx === i ? 'var(--red)' : undefined }} aria-pressed={dayIdx === i ? 'true' : 'false'} onClick={() => setDayIdx(i)}>
              <span class="grow" style={{ display: 'flex', flexDirection: 'column' }}>
                <span class="li-title">{d.name}</span>
                <span class="li-sub">{d.items.length} Übungen · ca. {estimateMinutes(d)} Min.{i === info.nextIdx ? ' · als Nächstes dran' : ''}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <button class="btn mt-16" onClick={() => go(true)}><IconFlame size={20} color="#fff" /> Mit Aufwärmen starten</button>
      <button class="btn secondary mt-8" onClick={() => go(false)}>Direkt loslegen</button>
    </Sheet>
  );
}
