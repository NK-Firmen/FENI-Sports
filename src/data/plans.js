// Fertige Pläne, passend zu den Geräten im Studio.
// Ein Plan läuft höchstens 6 Wochen. Die Trainingstage kommen der Reihe nach, ohne feste Wochentage.
// Eintrag: ex = Übung, sets = Sätze, min/max = Wiederholungsbereich (bei Plank Sekunden), rest = Pause in Sekunden

const e = (ex, sets, min, max, rest) => ({ ex, sets, min, max, rest });

// Zirkel: Stationen auf Zeit. work = Arbeit, switch = Wechsel zur nächsten Station, pause = Pause nach jeder Runde (Sekunden)
export const CIRCUIT_DEFAULT = { work: 45, switch: 15, rounds: 4, pause: 120 };
const ZIRKEL_DAY = {
  id: 'zirkel', name: 'Zirkel', focus: 'ganzkoerper', circuit: { ...CIRCUIT_DEFAULT },
  items: ['seilspringen', 'thruster', 'klimmzuege', 'box_jumps', 'liegestuetze', 'kb_swing', 'wall_balls', 'renegade_rows', 'burpees', 'beinheben'].map((ex) => ({ ex }))
};

export const BUILTIN_PLANS = [
  {
    id: 'ganzkoerper-kraft', builtin: true, name: 'Ganzkörper Kraft', weeks: 6, freq: '3–4× pro Woche',
    goal: 'Kraft', description: 'Zwei Ganzkörper-Tage im Wechsel mit schweren Grundübungen und wenigen Wiederholungen.',
    days: [
      { id: 'a', name: 'Ganzkörper A', focus: 'ganzkoerper', items: [
        e('kniebeuge', 4, 5, 6, 180), e('bankdruecken', 4, 5, 6, 180), e('lh_rudern', 4, 6, 8, 120),
        e('kh_schulterdruecken', 3, 8, 10, 90), e('beinbeuger', 3, 8, 10, 60), e('plank', 3, 30, 60, 60)
      ] },
      { id: 'b', name: 'Ganzkörper B', focus: 'ganzkoerper', items: [
        e('kreuzheben', 3, 4, 6, 180), e('schraegbank_lh', 4, 6, 8, 150), e('klimmzuege', 4, 5, 8, 120),
        e('split_squat', 3, 8, 10, 90), e('bankdips', 3, 8, 12, 60), e('russian_twists', 3, 16, 20, 60)
      ] }
    ]
  },
  {
    id: 'ppl', builtin: true, name: 'Push/Pull/Beine', weeks: 6, freq: '3–6× pro Woche',
    goal: 'Muskelaufbau', description: 'Drücken, Ziehen und Beine an eigenen Tagen. Passt zu 3 bis 6 Trainings pro Woche.',
    days: [
      { id: 'push', name: 'Push', focus: 'push', items: [
        e('bankdruecken', 4, 6, 8, 120), e('schulterpresse', 3, 8, 10, 90), e('kh_schraegbank', 3, 8, 10, 90),
        e('butterfly', 3, 10, 12, 60), e('seitheben', 3, 12, 15, 60), e('trizeps_seil', 3, 10, 12, 60), e('french_press', 3, 10, 12, 60)
      ] },
      { id: 'pull', name: 'Pull', focus: 'pull', items: [
        e('klimmzuege', 3, 6, 10, 120), e('lh_rudern', 4, 6, 8, 120), e('rudermaschine', 3, 8, 10, 90),
        e('latzug_eng', 3, 10, 12, 90), e('face_pulls', 3, 12, 15, 60), e('sz_curls', 3, 8, 10, 60), e('hammercurls', 3, 10, 12, 60)
      ] },
      { id: 'beine', name: 'Beine', focus: 'beine', items: [
        e('kniebeuge', 4, 6, 8, 150), e('rdl_lh', 3, 8, 10, 120), e('beinpresse', 3, 10, 12, 90),
        e('beinbeuger', 3, 10, 12, 60), e('beinstrecker', 3, 12, 15, 60), e('wadenheben_bp', 4, 12, 15, 60), e('beinheben', 3, 10, 15, 60)
      ] }
    ]
  },
  {
    id: 'ok-uk', builtin: true, name: 'Oberkörper/Unterkörper', weeks: 6, freq: '4–6× pro Woche',
    goal: 'Muskelaufbau', description: 'Vier Tage im Wechsel: zweimal Oberkörper, zweimal Unterkörper, mit anderen Übungen als bei Push/Pull/Beine.',
    days: [
      { id: 'ok-a', name: 'Oberkörper A', focus: 'oberkoerper', items: [
        e('kh_bankdruecken', 4, 8, 10, 90), e('latzug_breit', 4, 8, 10, 90), e('schulterpresse', 3, 10, 12, 90),
        e('rudermaschine', 3, 10, 12, 90), e('bizepsmaschine', 3, 10, 12, 60), e('trizeps_seil', 3, 10, 12, 60)
      ] },
      { id: 'uk-a', name: 'Unterkörper A', focus: 'unterkoerper', items: [
        e('beinpresse', 4, 8, 12, 120), e('rdl_kh', 3, 10, 12, 90), e('beinstrecker', 3, 12, 15, 60),
        e('beinbeuger', 3, 12, 15, 60), e('wadenheben_bp', 4, 12, 15, 60), e('beinheben', 3, 10, 15, 60)
      ] },
      { id: 'ok-b', name: 'Oberkörper B', focus: 'oberkoerper', items: [
        e('schraegbank_lh', 4, 6, 8, 120), e('kh_rudern', 4, 8, 10, 90), e('lh_schulterdruecken', 3, 6, 8, 120),
        e('chinups', 3, 6, 10, 120), e('seitheben', 3, 12, 15, 60), e('french_press', 3, 10, 12, 60), e('hammercurls', 3, 10, 12, 60)
      ] },
      { id: 'uk-b', name: 'Unterkörper B', focus: 'unterkoerper', items: [
        e('kniebeuge', 4, 6, 8, 150), e('hip_thrust', 3, 8, 12, 90), e('split_squat', 3, 8, 10, 90),
        e('beinbeuger', 3, 10, 12, 60), e('wadenheben_bp', 3, 12, 15, 60), e('holzhacker', 3, 10, 12, 60)
      ] }
    ]
  },
  {
    id: 'pushpull-volumen', builtin: true, name: 'Push/Pull Volumen', weeks: 5, freq: '4–6× pro Woche',
    goal: 'Muskelaufbau', description: 'Zwei Tage im Wechsel mit mehr Wiederholungen und kürzeren Pausen. Gut nach einem schweren Kraftblock.',
    days: [
      { id: 'push', name: 'Push', focus: 'push', items: [
        e('kh_bankdruecken', 4, 10, 12, 75), e('schulterpresse', 3, 12, 15, 60), e('butterfly', 3, 12, 15, 60),
        e('beinpresse', 4, 12, 15, 90), e('beinstrecker', 3, 15, 20, 60), e('seitheben', 3, 15, 20, 45), e('kh_trizeps_ueberkopf', 3, 12, 15, 60)
      ] },
      { id: 'pull', name: 'Pull', focus: 'pull', items: [
        e('latzug_breit', 4, 10, 12, 75), e('rudermaschine', 4, 10, 12, 75), e('face_pulls', 3, 15, 20, 45),
        e('rdl_kh', 3, 10, 12, 90), e('beinbeuger', 3, 12, 15, 60), e('kh_curls', 3, 12, 15, 45), e('beinheben', 3, 12, 15, 45)
      ] }
    ]
  },
  {
    id: 'bauch-beine-po', builtin: true, name: 'Bauch, Beine, Po', weeks: 6, freq: '2–4× pro Woche',
    goal: 'Straffen und Formen', description: 'Der Klassiker für Frauen: zwei Tage im Wechsel für Po, Beine und Bauch. Hip Thrust, Kniebeugen und Ausfallschritte formen Po und Beine, zum Schluss kommt der Bauch dran.',
    days: [
      { id: 'a', name: 'Bauch, Beine, Po A', focus: 'unterkoerper', items: [
        e('hip_thrust', 4, 10, 12, 90), e('goblet_squat', 3, 10, 12, 90), e('rdl_kh', 3, 10, 12, 90),
        e('ausfallschritte', 3, 10, 12, 60), e('kickbacks', 3, 15, 20, 45), e('crunches', 3, 15, 20, 45), e('plank', 3, 30, 45, 45)
      ] },
      { id: 'b', name: 'Bauch, Beine, Po B', focus: 'unterkoerper', items: [
        e('beinpresse', 4, 12, 15, 90), e('sumo_squat', 3, 12, 15, 75), e('split_squat', 3, 8, 12, 75),
        e('beinbeuger', 3, 12, 15, 60), e('kb_swing', 3, 15, 20, 60), e('seitstuetz', 3, 20, 40, 45), e('russian_twists', 3, 16, 20, 45)
      ] }
    ]
  },
  {
    id: 'ganzkoerper-straffen', builtin: true, name: 'Ganzkörper Straffen', weeks: 6, freq: '2–3× pro Woche',
    goal: 'Straffen und Kraft', description: 'Für Frauen, die den ganzen Körper trainieren möchten: zwei Ganzkörper-Tage im Wechsel mit 10 bis 15 Wiederholungen. Schwerpunkt Po und Beine, dazu Rücken, Schultern, Arme und Bauch.',
    days: [
      { id: 'a', name: 'Ganzkörper A', focus: 'ganzkoerper', items: [
        e('goblet_squat', 3, 10, 12, 90), e('latzug_breit', 3, 10, 12, 75), e('hip_thrust', 3, 10, 12, 90),
        e('kh_schulterdruecken', 3, 10, 12, 75), e('rudermaschine', 3, 12, 15, 60), e('trizeps_seil', 3, 12, 15, 45), e('plank', 3, 30, 45, 45)
      ] },
      { id: 'b', name: 'Ganzkörper B', focus: 'ganzkoerper', items: [
        e('beinpresse', 3, 12, 15, 90), e('kh_bankdruecken', 3, 10, 12, 75), e('rdl_kh', 3, 10, 12, 90),
        e('kh_rudern', 3, 10, 12, 60), e('seitheben', 3, 12, 15, 45), e('kh_curls', 3, 12, 15, 45), e('crunches', 3, 15, 20, 45)
      ] }
    ]
  }
];

const PPL = BUILTIN_PLANS.find((p) => p.id === 'ppl');
BUILTIN_PLANS.push(
  {
    id: 'zirkel', builtin: true, name: 'Zirkel', weeks: 6, freq: '2–4× pro Woche',
    goal: 'Kraftausdauer', description: '10 Stationen mit freien Übungen auf Zeit: 45 Sekunden Arbeit, 15 Sekunden Wechsel, 4 Runden. Mit Aufwärmen und Dehnen etwa eine Stunde.',
    days: [ZIRKEL_DAY]
  },
  {
    id: 'push-pull-zirkel', builtin: true, name: 'Push-Pull-Zirkel', weeks: 6, freq: '3–6× pro Woche',
    goal: 'Muskelaufbau und Kondition', description: 'Push, Pull und Zirkel im Wechsel. Push und Pull wie bei Push/Pull/Beine, der Zirkel bringt Beine und Kondition.',
    days: [PPL.days[0], PPL.days[1], ZIRKEL_DAY]
  }
);

// Optionen zum Tauschen einzelner Zirkel-Stationen
export const CIRCUIT_OPTIONS = [
  { name: 'Ausdauer', ids: ['mountain_climbers', 'hampelmann', 'schattenboxen'] },
  { name: 'Beine', ids: ['strecksprunge', 'step_ups'] },
  { name: 'Oberkörper', ids: ['kb_clean_press', 'bankdips', 'kh_rudern'] },
  { name: 'Rumpf', ids: ['medball_seitwurf', 'russian_twists'] }
];

// Tauschoptionen fürs Homeworkout: nur Übungen ohne Geräte
export const HOME_CIRCUIT_OPTIONS = [
  { name: 'Rumpf', ids: ['crunches', 'fahrrad_crunches', 'dead_bug', 'beinheben_liegend', 'plank', 'seitstuetz', 'bird_dog', 'superman'] },
  { name: 'Ausdauer', ids: ['mountain_climbers', 'hampelmann'] }
];

// Feste Einzeltage für alle (ohne 6-Wochen-Plan)
// Homeworkout: ohne Geräte, als Zirkel auf Zeit: 8 Übungen × 40 Sek., 20 Sek. Wechsel, 3 Runden, 1 Min. Pause = 25 Min.
export const BUILTIN_SINGLES = [
  {
    id: 'home-bauch-rumpf', builtin: true, kind: 'single', name: 'Homeworkout Bauch und Rumpf', weeks: 1, visibility: 'all',
    description: 'Für zu Hause, ohne Geräte, nur mit Matte. Acht Übungen für Bauch, seitliche Bauchmuskeln und unteren Rücken, je 40 Sekunden, drei Runden.',
    days: [{
      id: 'home-bauch-rumpf', name: 'Homeworkout Bauch und Rumpf', focus: 'rumpf', home: true,
      circuit: { work: 40, switch: 20, rounds: 3, pause: 60 },
      items: ['crunches', 'superman', 'fahrrad_crunches', 'dead_bug', 'seitstuetz', 'beinheben_liegend', 'bird_dog', 'plank'].map((ex) => ({ ex }))
    }]
  }
];

export const isCircuitDay = (day) => !!day?.circuit;
export const hasCircuit = (plan) => plan.days.some(isCircuitDay);
export function circuitSeconds(c, n) {
  return c.rounds * (n * c.work + Math.max(0, n - 1) * c.switch) + Math.max(0, c.rounds - 1) * c.pause;
}
// Ungefähre Dauer eines Trainingstages in Minuten (ohne Aufwärmen und Dehnen)
export function estimateDayMinutes(day) {
  if (day.circuit) return Math.max(5, Math.round(circuitSeconds(day.circuit, day.items.length) / 60));
  const sec = day.items.reduce((s, it) => s + it.sets * (45 + (it.rest || 90)), 0);
  return Math.max(15, Math.round(sec / 60 / 5) * 5);
}

// Reihenfolge für neue Trainingsreize: nach Ablauf schlägt die App den nächsten Plan vor.
export const ROTATION = ['ganzkoerper-kraft', 'ppl', 'ok-uk', 'pushpull-volumen'];
// Die beiden Pläne für Frauen wechseln sich untereinander ab
const ROTATION_FRAUEN = ['bauch-beine-po', 'ganzkoerper-straffen'];

export const MAX_WEEKS = 6;

export function suggestNextPlanId(currentId) {
  const list = ROTATION_FRAUEN.includes(currentId) ? ROTATION_FRAUEN : ROTATION;
  const i = list.indexOf(currentId);
  return list[(i + 1) % list.length];
}
