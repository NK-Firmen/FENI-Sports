import { useEffect } from 'preact/hooks';
import { setSoundPrefs } from './lib/sound.js';
import { useAppState } from './state.js';
import { Toast } from './components/ui.jsx';
import { LogoLockup } from './components/Icons.jsx';
import { AuthScreen } from './screens/Auth.jsx';
import { Home } from './screens/Home.jsx';
import { WarmUp, Stretch } from './screens/Routine.jsx';
import { Workout } from './screens/Workout.jsx';
import { Summary } from './screens/Summary.jsx';
import { ExerciseDetail } from './screens/ExerciseDetail.jsx';
import { Plans, PlanDetail, Library } from './screens/Plans.jsx';
import { PlanEditor } from './screens/PlanEditor.jsx';
import { Progress, Records } from './screens/Progress.jsx';
import { CalendarScreen, MuscleScreen, BodyScreen, PhotosScreen, PlanReviewScreen } from './screens/Insights.jsx';
import { ErfolgeScreen } from './screens/Erfolge.jsx';
import { RueckblickScreen } from './screens/Rueckblick.jsx';
import { PainScreen, PainRoutineScreen, BalanceScreen } from './screens/Koerpercheck.jsx';
import { Leaderboard } from './screens/Leaderboard.jsx';
import { Profile } from './screens/Profile.jsx';

const SCREENS = {
  home: Home, warmup: WarmUp, workout: Workout, summary: Summary, stretch: Stretch,
  exercise: ExerciseDetail, plans: Plans, plan: PlanDetail, editor: PlanEditor, library: Library,
  progress: Progress, records: Records, leaderboard: Leaderboard, profile: Profile,
  calendar: CalendarScreen, muscles: MuscleScreen, body: BodyScreen, photos: PhotosScreen, planreview: PlanReviewScreen,
  erfolge: ErfolgeScreen, rueckblick: RueckblickScreen,
  schmerzen: PainScreen, schmerzuebungen: PainRoutineScreen, balance: BalanceScreen
};

function Loading() {
  return (
    <main class="screen" style={{ minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div class="center"><LogoLockup /><p class="muted mt-16">Lädt …</p></div>
    </main>
  );
}

function UpdateBanner() {
  const { updateReady } = useAppState();
  if (!updateReady) return null;
  return (
    <button class="toast" style={{ bottom: 'auto', top: 'calc(var(--safe-top) + 12px)', border: 0 }} onClick={() => location.reload()}>
      Neue Version da · tippen zum Laden
    </button>
  );
}

export function App() {
  const { boot, nav, profile } = useAppState();
  // Ton, Lautstärke und Dauer der Signaltöne aus dem Profil
  useEffect(() => { setSoundPrefs(profile?.prefs); }, [profile?.prefs]);
  let content;
  if (boot === 'loading') content = <Loading />;
  else if (boot === 'auth') content = <AuthScreen />;
  else {
    const top = nav[nav.length - 1];
    const Screen = SCREENS[top.name] || Home;
    content = <Screen key={`${nav.length}-${top.name}`} {...top.params} />;
  }
  return (
    <div class="app">
      {content}
      <Toast />
      <UpdateBanner />
    </div>
  );
}
