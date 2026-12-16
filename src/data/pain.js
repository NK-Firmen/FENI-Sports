// Schmerzkarte: Bereiche (mit Seite), Warnzeichen, welche Übungen welchen Bereich belasten
// und sanfte Übungen je Bereich (Mobilisation und Dehnen, nur im schmerzfreien Bereich).

export const PAIN_AREAS = [
  { id: 'nacken', name: 'Nacken', sides: false },
  { id: 'schulter', name: 'Schulter', sides: true },
  { id: 'ellbogen', name: 'Ellbogen', sides: true },
  { id: 'handgelenk', name: 'Handgelenk', sides: true },
  { id: 'oberer_ruecken', name: 'Oberer Rücken', sides: false },
  { id: 'unterer_ruecken', name: 'Unterer Rücken', sides: false },
  { id: 'huefte', name: 'Hüfte', sides: true },
  { id: 'knie', name: 'Knie', sides: true },
  { id: 'sprunggelenk', name: 'Sprunggelenk', sides: true }
];
export const areaById = (id) => PAIN_AREAS.find((a) => a.id === id);
export const SIDE_NAME = { links: 'links', rechts: 'rechts', beide: 'beidseitig', '': '' };
export const painLabel = (area, side) => {
  const a = areaById(area);
  if (!a) return '';
  return a.sides && side ? `${a.name} ${SIDE_NAME[side]}` : a.name;
};

// Punkte auf der Figur. Vorne ist die Figur gespiegelt: ihre rechte Seite ist links im Bild.
export const PAIN_SPOTS = [
  { area: 'schulter', side: 'rechts', view: 'vorne', x: 45, y: 51 }, { area: 'schulter', side: 'links', view: 'vorne', x: 105, y: 51 },
  { area: 'ellbogen', side: 'rechts', view: 'vorne', x: 36, y: 94 }, { area: 'ellbogen', side: 'links', view: 'vorne', x: 114, y: 94 },
  { area: 'handgelenk', side: 'rechts', view: 'vorne', x: 32, y: 129 }, { area: 'handgelenk', side: 'links', view: 'vorne', x: 118, y: 129 },
  { area: 'huefte', side: 'rechts', view: 'vorne', x: 60, y: 131 }, { area: 'huefte', side: 'links', view: 'vorne', x: 90, y: 131 },
  { area: 'knie', side: 'rechts', view: 'vorne', x: 64, y: 200 }, { area: 'knie', side: 'links', view: 'vorne', x: 86, y: 200 },
  { area: 'sprunggelenk', side: 'rechts', view: 'vorne', x: 64, y: 246 }, { area: 'sprunggelenk', side: 'links', view: 'vorne', x: 86, y: 246 },
  { area: 'nacken', side: '', view: 'hinten', x: 75, y: 36 },
  { area: 'oberer_ruecken', side: '', view: 'hinten', x: 75, y: 62 },
  { area: 'unterer_ruecken', side: '', view: 'hinten', x: 75, y: 104 }
];

export const PAIN_WHEN = [
  { id: 'ruhe', label: 'In Ruhe' },
  { id: 'belastung', label: 'Bei Belastung' },
  { id: 'uebung', label: 'Bei einer Übung' }
];
// Warnzeichen: dann keine Übungen vorschlagen, sondern zum Abklären raten
export const RED_FLAGS = [
  { id: 'stechend', label: 'Stechend oder einschießend' },
  { id: 'ausstrahlend', label: 'Strahlt aus, z. B. in Arm oder Bein' },
  { id: 'taub', label: 'Taubheit oder Kribbeln' },
  { id: 'schwellung', label: 'Schwellung, Rötung oder Wärme' },
  { id: 'unfall', label: 'Nach einem Sturz oder Unfall' }
];
export const LEVEL_WARN = 7; // ab dieser Stärke keine Übungen, sondern abklären lassen
export const STALE_DAYS = 28; // ältere Einträge gelten nicht mehr als aktuell
export const NOT_BETTER_DAYS = 14; // so lange nicht besser: abklären lassen
export const levelColor = (l) => (l >= LEVEL_WARN ? 'var(--red)' : l >= 4 ? '#f0802a' : 'var(--gold)');

// Welche Bereiche eine Übung belastet (für die Schonung)
export const EX_LOAD = {
  bankdruecken: ['schulter', 'ellbogen', 'handgelenk'],
  schraegbank_lh: ['schulter', 'ellbogen', 'handgelenk'],
  kniebeuge: ['knie', 'huefte', 'unterer_ruecken', 'oberer_ruecken', 'nacken', 'sprunggelenk'],
  kreuzheben: ['unterer_ruecken', 'oberer_ruecken', 'huefte', 'knie', 'handgelenk'],
  rdl_lh: ['unterer_ruecken', 'huefte'],
  lh_rudern: ['unterer_ruecken', 'oberer_ruecken', 'schulter', 'ellbogen'],
  lh_schulterdruecken: ['schulter', 'ellbogen', 'handgelenk', 'nacken', 'unterer_ruecken'],
  hip_thrust: ['huefte'],
  sz_curls: ['ellbogen', 'handgelenk'],
  french_press: ['ellbogen', 'schulter'],
  kh_bankdruecken: ['schulter', 'ellbogen', 'handgelenk'],
  kh_schraegbank: ['schulter', 'ellbogen', 'handgelenk'],
  kh_fliegende: ['schulter', 'ellbogen'],
  kh_schulterdruecken: ['schulter', 'ellbogen', 'nacken'],
  seitheben: ['schulter'],
  vorgebeugtes_seitheben: ['schulter', 'unterer_ruecken'],
  kh_rudern: ['schulter', 'ellbogen'],
  kh_curls: ['ellbogen', 'handgelenk'],
  hammercurls: ['ellbogen', 'handgelenk'],
  kh_french_press: ['ellbogen', 'schulter'],
  kh_ueberzuege: ['schulter', 'ellbogen'],
  kh_trizeps_ueberkopf: ['ellbogen', 'schulter'],
  goblet_squat: ['knie', 'huefte', 'sprunggelenk'],
  sumo_squat: ['knie', 'huefte'],
  split_squat: ['knie', 'huefte', 'sprunggelenk'],
  ausfallschritte: ['knie', 'huefte', 'sprunggelenk'],
  rdl_kh: ['unterer_ruecken', 'huefte'],
  schulterpresse: ['schulter', 'ellbogen', 'nacken'],
  butterfly: ['schulter'],
  beinpresse: ['knie', 'huefte'],
  wadenheben_bp: ['sprunggelenk'],
  bizepsmaschine: ['ellbogen'],
  beinbeuger: ['knie'],
  beinstrecker: ['knie'],
  rudermaschine: ['schulter', 'ellbogen'],
  latzug_breit: ['schulter', 'ellbogen'],
  latzug_eng: ['schulter', 'ellbogen'],
  trizeps_seil: ['ellbogen'],
  face_pulls: ['schulter'],
  klimmzuege: ['schulter', 'ellbogen'],
  chinups: ['schulter', 'ellbogen'],
  beinheben: ['schulter', 'unterer_ruecken', 'huefte'],
  liegestuetze: ['schulter', 'ellbogen', 'handgelenk'],
  bankdips: ['schulter', 'ellbogen', 'handgelenk'],
  plank: ['schulter', 'unterer_ruecken'],
  seitstuetz: ['schulter'],
  crunches: ['nacken'],
  kickbacks: ['knie', 'handgelenk'],
  bird_dog: ['knie', 'handgelenk'],
  superman: ['unterer_ruecken', 'nacken'],
  dead_bug: [],
  beinheben_liegend: ['unterer_ruecken', 'huefte'],
  fahrrad_crunches: ['nacken'],
  russian_twists: ['unterer_ruecken'],
  holzhacker: ['unterer_ruecken', 'schulter'],
  partner_paesse: ['schulter', 'ellbogen', 'handgelenk'],
  band_pull_aparts: ['schulter'],
  seilspringen: ['sprunggelenk', 'knie'],
  thruster: ['knie', 'huefte', 'schulter', 'ellbogen', 'handgelenk'],
  box_jumps: ['knie', 'sprunggelenk', 'huefte'],
  kb_swing: ['unterer_ruecken', 'huefte', 'schulter'],
  wall_balls: ['knie', 'huefte', 'schulter'],
  renegade_rows: ['schulter', 'handgelenk', 'unterer_ruecken'],
  burpees: ['schulter', 'handgelenk', 'knie', 'sprunggelenk', 'unterer_ruecken'],
  mountain_climbers: ['schulter', 'handgelenk', 'huefte'],
  hampelmann: ['knie', 'sprunggelenk', 'schulter'],
  schattenboxen: ['schulter', 'ellbogen'],
  strecksprunge: ['knie', 'sprunggelenk'],
  step_ups: ['knie', 'huefte'],
  kb_clean_press: ['schulter', 'ellbogen', 'handgelenk', 'unterer_ruecken'],
  medball_seitwurf: ['unterer_ruecken', 'schulter']
};
export const exLoads = (exId) => EX_LOAD[exId] || [];

// ---------- Sanfte Übungen je Bereich ----------
// Gleiches Format wie Aufwärmen und Dehnen: seconds (sides: je Seite) oder reps (per)
const M = {
  kinn: { name: 'Kinn einziehen', reps: 10, hint: 'Aufrecht sitzen und das Kinn waagerecht nach hinten schieben, als würdest du ein Doppelkinn machen. 2 Sekunden halten.' },
  nackenSeite: { name: 'Nacken seitlich dehnen', seconds: 20, sides: 2, hint: 'Das Ohr sanft Richtung Schulter neigen, die andere Schulter sinkt nach unten. Nicht ziehen.' },
  schulterKreisen: { name: 'Schultern kreisen', reps: 10, per: 'je Richtung', hint: 'Langsam große Kreise mit den Schultern, die Arme hängen locker.' },
  schulterblatt: { name: 'Schulterblätter zusammenführen', reps: 10, hint: 'Die Schulterblätter nach hinten unten ziehen, kurz halten und wieder lösen.' },
  pendeln: { name: 'Arm pendeln lassen', seconds: 45, hint: 'Mit der freien Hand an der Bank abstützen, den betroffenen Arm locker hängen lassen und kleine Kreise pendeln.' },
  wandRutschen: { name: 'Arme an der Wand hochschieben', reps: 8, hint: 'Die Unterarme an die Wand legen und langsam nach oben schieben, nur so weit es schmerzfrei geht.' },
  querDehnung: { name: 'Schulter über Kreuz', seconds: 20, sides: 2, hint: 'Den Arm vor der Brust zur anderen Seite ziehen, ohne Druck auf das Gelenk.' },
  aussenrotation: { name: 'Unterarm nach außen drehen', reps: 10, hint: 'Ellbogen am Körper, 90 Grad gebeugt. Den Unterarm langsam nach außen drehen und zurück, ohne Gewicht.' },
  streckerDehnen: { name: 'Unterarm-Strecker dehnen', seconds: 20, sides: 2, hint: 'Arm gestreckt nach vorne, Handrücken oben. Mit der anderen Hand die Finger sanft nach unten ziehen.' },
  beugerDehnen: { name: 'Unterarm-Beuger dehnen', seconds: 20, sides: 2, hint: 'Arm gestreckt nach vorne, Handfläche zeigt nach vorne. Die Finger sanft zu dir ziehen.' },
  faust: { name: 'Faust öffnen und schließen', reps: 15, hint: 'Langsam zur Faust schließen und die Finger danach weit spreizen.' },
  unterarmDrehen: { name: 'Unterarm drehen', reps: 10, hint: 'Ellbogen am Körper, die Handfläche abwechselnd nach oben und nach unten drehen.' },
  handKreisen: { name: 'Handgelenke kreisen', reps: 10, per: 'je Richtung', hint: 'Langsam und ohne Druck in beide Richtungen kreisen.' },
  katzeKuh: { name: 'Katze-Kuh', reps: 10, hint: 'Im Vierfüßlerstand den Rücken langsam rund machen und wieder durchhängen lassen.' },
  bwsRotation: { name: 'Brustkorb drehen', reps: 8, per: 'je Seite', hint: 'Im Vierfüßlerstand eine Hand an den Hinterkopf legen und den Ellbogen Richtung Decke drehen.' },
  tuerDehnung: { name: 'Brust im Türrahmen', seconds: 30, hint: 'Die Unterarme an den Türrahmen legen und einen kleinen Schritt nach vorne machen.' },
  kind: { name: 'Kindhaltung', seconds: 45, hint: 'Gesäß zu den Fersen, die Arme nach vorne, ruhig atmen.' },
  knieZurBrust: { name: 'Knie zur Brust', seconds: 30, hint: 'Auf dem Rücken liegen und beide Knie sanft zur Brust ziehen.' },
  beckenKippen: { name: 'Becken kippen', reps: 10, hint: 'Auf dem Rücken, Füße aufgestellt. Den unteren Rücken sanft in die Matte drücken und wieder lösen.' },
  birdDog: { name: 'Vierfüßlerstand: Arm und Bein strecken', reps: 6, per: 'je Seite', hint: 'Den gegenüberliegenden Arm und das Bein langsam strecken, der Rücken bleibt ruhig.' },
  hueftbeuger: { name: 'Hüftbeuger dehnen', seconds: 30, sides: 2, hint: 'Ein Knie am Boden, die Hüfte sanft nach vorne schieben, der Oberkörper bleibt aufrecht.' },
  gesaessDehnen: { name: 'Gesäß über Kreuz', seconds: 30, sides: 2, hint: 'Auf dem Rücken einen Knöchel auf das andere Knie legen und das Bein sanft heranziehen.' },
  muschel: { name: 'Muschel', reps: 12, per: 'je Seite', hint: 'In Seitenlage mit gebeugten Knien das obere Knie öffnen, die Füße bleiben zusammen.' },
  beckenheben: { name: 'Beckenheben', reps: 12, hint: 'Auf dem Rücken, Füße aufgestellt. Die Hüfte langsam anheben und wieder senken.' },
  fersenGleiten: { name: 'Ferse gleiten lassen', reps: 10, per: 'je Bein', hint: 'Auf dem Rücken die Ferse langsam zum Gesäß ziehen und wieder strecken, nur so weit es schmerzfrei geht.' },
  quadAnspannen: { name: 'Oberschenkel anspannen', reps: 10, hint: 'Im Sitzen mit gestrecktem Bein den Oberschenkel anspannen, die Kniescheibe zieht nach oben. 5 Sekunden halten.' },
  beinHeben: { name: 'Gestrecktes Bein heben', reps: 10, per: 'je Bein', hint: 'Auf dem Rücken, ein Bein aufgestellt. Das gestreckte Bein langsam bis auf Kniehöhe heben.' },
  beinbeugerDehnen: { name: 'Beinbeuger im Sitzen', seconds: 30, sides: 2, hint: 'Ein Bein gestreckt, mit geradem Rücken leicht nach vorne lehnen.' },
  waden: { name: 'Waden an der Wand', seconds: 30, sides: 2, hint: 'Das hintere Bein gestreckt, die Ferse bleibt am Boden.' },
  fussKreisen: { name: 'Fuß kreisen', reps: 10, per: 'je Richtung', hint: 'Im Sitzen den Fuß langsam in großen Kreisen bewegen.' },
  fussPumpen: { name: 'Fuß auf und ab', reps: 20, hint: 'Die Fußspitze im Wechsel zu dir ziehen und wegstrecken.' },
  einbeinstand: { name: 'Auf einem Bein stehen', seconds: 30, sides: 2, hint: 'Neben einer Wand zum Festhalten. Nur, wenn das Stehen schmerzfrei geht.' }
};
for (const [id, it] of Object.entries(M)) it.id = id;
export const MOBI = M;
export const PAIN_ROUTINES = {
  nacken: ['kinn', 'nackenSeite', 'schulterKreisen', 'schulterblatt'],
  schulter: ['pendeln', 'schulterKreisen', 'wandRutschen', 'querDehnung', 'aussenrotation'],
  ellbogen: ['streckerDehnen', 'beugerDehnen', 'unterarmDrehen', 'faust'],
  handgelenk: ['handKreisen', 'streckerDehnen', 'beugerDehnen', 'faust'],
  oberer_ruecken: ['katzeKuh', 'bwsRotation', 'tuerDehnung', 'kind'],
  unterer_ruecken: ['beckenKippen', 'knieZurBrust', 'katzeKuh', 'kind', 'birdDog'],
  huefte: ['hueftbeuger', 'gesaessDehnen', 'muschel', 'beckenheben'],
  knie: ['fersenGleiten', 'quadAnspannen', 'beinHeben', 'beinbeugerDehnen', 'waden'],
  sprunggelenk: ['fussKreisen', 'fussPumpen', 'waden', 'einbeinstand']
};
export const PAIN_RULE = 'Nur im schmerzfreien Bereich bewegen, langsam und ohne Schwung. Wird der Schmerz stärker, hör auf.';
