// Fertige Pläne, passend zu den Geräten im Studio.
// Ein Plan läuft höchstens 6 Wochen. Die Trainingstage kommen der Reihe nach, ohne feste Wochentage.
// Eintrag: ex = Übung, sets = Sätze, min/max = Wiederholungsbereich (bei Plank Sekunden), rest = Pause in Sekunden

const e = (ex, sets, min, max, rest) => ({ ex, sets, min, max, rest });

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
  }
];

// Reihenfolge für neue Trainingsreize: nach Ablauf schlägt die App den nächsten Plan vor.
export const ROTATION = ['ganzkoerper-kraft', 'ppl', 'ok-uk', 'pushpull-volumen'];

export const MAX_WEEKS = 6;

export function suggestNextPlanId(currentId) {
  const i = ROTATION.indexOf(currentId);
  return ROTATION[(i + 1) % ROTATION.length];
}
