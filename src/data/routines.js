// Aufwärmen (vor dem Training) und Dehnen (danach), passend zum Trainingstag.
// seconds: Übung auf Zeit (sides: 2 = je Seite); reps: Wiederholungen (per: z. B. „je Seite“).
// Jede Person kann die Listen pro Trainingsart anpassen; gespeichert wird nur die Abweichung vom Standard.

const W = {
  armkreisen: { name: 'Armkreisen vor und zurück', seconds: 30, hint: 'Große Kreise, erst vorwärts, dann rückwärts.' },
  pullAparts: { name: 'Band-Pull-Aparts', reps: 15, hint: 'Band vor der Brust auseinanderziehen, Schulterblätter zusammen.' },
  dislocates: { name: 'Schulterkreisen mit Band', reps: 10, hint: 'Band weit greifen, Arme gestreckt über den Kopf nach hinten führen.' },
  liegestuetze: { name: 'Liegestütze, langsam', reps: 10, hint: 'Ruhig und sauber, nicht bis zur Erschöpfung.' },
  rotation: { name: 'Brustkorb-Rotation', reps: 8, per: 'je Seite', hint: 'Im Vierfüßlerstand eine Hand hinter den Kopf und den Ellbogen zur Decke drehen.' },
  scapula: { name: 'Schulterblatt-Züge an der Stange', reps: 10, hint: 'Im Hang nur die Schulterblätter nach unten ziehen, Arme bleiben gestreckt.' },
  katzeKuh: { name: 'Katze-Kuh', reps: 10, hint: 'Im Vierfüßlerstand den Rücken abwechselnd rund machen und durchhängen lassen.' },
  hampelmann: { name: 'Hampelmann', seconds: 60, hint: 'Locker und gleichmäßig, um warm zu werden.' },
  kniebeugen: { name: 'Kniebeugen ohne Gewicht', reps: 15, hint: 'Tief und kontrolliert, Fersen bleiben am Boden.' },
  ausfall: { name: 'Ausfallschritte im Wechsel', reps: 8, per: 'je Seite', hint: 'Große Schritte, aufrechter Oberkörper.' },
  hueftkreisen: { name: 'Hüftkreisen', reps: 10, per: 'je Richtung', hint: 'Hände in die Hüfte, große Kreise.' },
  beinpendel: { name: 'Beinpendel', reps: 10, per: 'je Bein', hint: 'An der Wand abstützen und das Bein locker vor und zurück schwingen.' },
  bruecke: { name: 'Beckenheben', reps: 15, hint: 'Auf dem Rücken, Füße aufgestellt, Hüfte hoch und Gesäß anspannen.' },
  schattenboxen: { name: 'Schattenboxen', seconds: 60, hint: 'Locker auf den Fußballen, schnelle gerade Schläge und Haken in die Luft. Arme nicht ganz durchstrecken.' },
  medizinball: { name: 'Medizinball zuwerfen', seconds: 60, hint: 'Den 2- oder 3-kg-Ball vor der Brust zum Partner stoßen und wieder fangen. Allein gegen die Wand werfen.' },
  armHinterKopf: { name: 'Arm hinter dem Kopf dehnen', seconds: 20, sides: 2, hint: 'Ellbogen hinter den Kopf und mit der anderen Hand sanft zur Mitte ziehen.' },
  hyperextensions: { name: 'Hyperextensions', reps: 12, hint: 'An der Hyperextension-Bank: Hüfte an der Polsterkante, Füße fixiert. Oberkörper langsam absenken und bis zur geraden Linie aufrichten, nicht ins Hohlkreuz gehen. Ohne Gewicht.' },
  seilspringen: { name: 'Seilspringen', seconds: 60, hint: 'Locker auf den Fußballen springen, Ellbogen nah am Körper, das Seil aus den Handgelenken drehen.' },
  kniehebelauf: { name: 'Kniehebelauf am Platz', seconds: 30, hint: 'Auf der Stelle laufen und die Knie bis etwa Hüfthöhe ziehen, die Arme schwingen mit.' },
  mountainClimbers: { name: 'Mountain Climbers, locker', seconds: 30, hint: 'Im Liegestütz die Knie abwechselnd zur Brust ziehen. Hüfte bleibt unten, ruhiges Tempo.' },
  raupe: { name: 'Raupe', reps: 6, hint: 'Aus dem Stand die Hände zum Boden, mit den Händen nach vorne in den Liegestütz laufen und wieder zurück. Knie dürfen leicht gebeugt sein.' },
  ausfallDrehung: { name: 'Ausfallschritt mit Drehung', reps: 5, per: 'je Seite', hint: 'Großer Ausfallschritt, die gegenüberliegende Hand neben den vorderen Fuß setzen, dann den anderen Arm zur Decke aufdrehen und ihm mit dem Blick folgen.' },
  aussenrotation: { name: 'Außenrotation mit Band', reps: 15, hint: 'Ellbogen am Körper und rechtwinklig gebeugt, das Band mit beiden Händen nach außen auseinanderziehen.' },
  facePulls: { name: 'Face Pulls mit Band', reps: 15, hint: 'Band auf Kopfhöhe an der Stange befestigen und Richtung Stirn ziehen, Ellbogen hoch und nach außen.' },
  wandrutschen: { name: 'Arme an der Wand hochschieben', reps: 10, hint: 'Mit dem Rücken an der Wand, Unterarme und Handrücken an der Wand langsam nach oben schieben und wieder zurück.' },
  handgelenke: { name: 'Handgelenke kreisen', seconds: 30, hint: 'Finger verschränken und die Handgelenke locker in beide Richtungen kreisen lassen.' },
  sprunggelenk: { name: 'Sprunggelenk: Knie zur Wand', reps: 10, per: 'je Seite', hint: 'Fuß eine Handbreit vor der Wand, das Knie über die Zehen zur Wand schieben, die Ferse bleibt am Boden.' }
};

const WARMUP_DEFAULT = {
  push: ['schattenboxen', 'armkreisen', 'pullAparts', 'dislocates', 'armHinterKopf', 'liegestuetze', 'medizinball', 'rotation'],
  pull: ['armkreisen', 'pullAparts', 'scapula', 'armHinterKopf', 'katzeKuh', 'hyperextensions', 'rotation'],
  beine: ['hampelmann', 'kniebeugen', 'ausfall', 'hueftkreisen', 'beinpendel', 'bruecke', 'hyperextensions'],
  ganzkoerper: ['hampelmann', 'schattenboxen', 'armkreisen', 'kniebeugen', 'pullAparts', 'ausfall', 'liegestuetze', 'medizinball'],
  oberkoerper: ['schattenboxen', 'armkreisen', 'pullAparts', 'dislocates', 'armHinterKopf', 'scapula', 'liegestuetze', 'medizinball'],
  unterkoerper: ['hampelmann', 'kniebeugen', 'ausfall', 'hueftkreisen', 'bruecke', 'hyperextensions']
};

const S = {
  brust: { name: 'Brust an der Wand', seconds: 30, sides: 2, hint: 'Unterarm an die Wand, Körper langsam wegdrehen.' },
  schulter: { name: 'Schulter über Kreuz', seconds: 30, sides: 2, hint: 'Arm vor der Brust zur anderen Seite ziehen.' },
  trizeps: { name: 'Trizeps hinter dem Kopf', seconds: 30, sides: 2, hint: 'Ellbogen hinter dem Kopf mit der anderen Hand nach unten ziehen.' },
  bandBrust: { name: 'Brustkorb öffnen mit Band', reps: 10, hint: 'Band weit greifen und mit gestreckten Armen hinter den Körper führen.' },
  haengen: { name: 'Locker hängen an der Stange', seconds: 30, hint: 'Schultern locker lassen und den Rücken lang werden lassen.' },
  kind: { name: 'Kindhaltung, Arme nach vorne', seconds: 45, hint: 'Gesäß zu den Fersen, Arme weit nach vorne schieben.' },
  bizeps: { name: 'Bizeps an der Wand', seconds: 30, sides: 2, hint: 'Handfläche auf Schulterhöhe an die Wand, Körper wegdrehen.' },
  nacken: { name: 'Nacken seitlich', seconds: 20, sides: 2, hint: 'Ohr Richtung Schulter, die andere Schulter sinkt nach unten.' },
  quad: { name: 'Oberschenkel vorne im Stehen', seconds: 30, sides: 2, hint: 'Ferse zum Gesäß ziehen, Knie zeigen nach unten.' },
  beinbeuger: { name: 'Beinbeuger im Sitzen', seconds: 30, sides: 2, hint: 'Ein Bein gestreckt, mit geradem Rücken nach vorne lehnen.' },
  gesaess: { name: 'Gesäß über Kreuz', seconds: 30, sides: 2, hint: 'Auf dem Rücken einen Knöchel aufs andere Knie legen und das Bein heranziehen.' },
  waden: { name: 'Waden an der Wand', seconds: 30, sides: 2, hint: 'Hinteres Bein gestreckt, Ferse bleibt am Boden.' },
  hueftbeuger: { name: 'Hüftbeuger im Ausfallschritt', seconds: 30, sides: 2, hint: 'Hinteres Knie am Boden, Hüfte nach vorne schieben.' },
  kobra: { name: 'Kobra', seconds: 30, hint: 'In Bauchlage den Oberkörper auf die Hände hochdrücken, die Hüfte bleibt am Boden, Schultern weg von den Ohren.' },
  hund: { name: 'Herabschauender Hund', seconds: 30, hint: 'Hände und Füße am Boden, Gesäß nach oben schieben, Fersen Richtung Boden, Rücken lang machen.' },
  latBank: { name: 'Latissimus an der Bank', seconds: 30, hint: 'Vor der Bank knien, Ellbogen auf die Bank, Hände zusammen. Gesäß zu den Fersen schieben, Kopf zwischen die Arme.' },
  seitbeuge: { name: 'Seitbeuge im Stehen', seconds: 20, sides: 2, hint: 'Einen Arm über den Kopf strecken und den Oberkörper zur Seite neigen, die Hüfte bleibt gerade.' },
  taube: { name: 'Taube', seconds: 45, sides: 2, hint: 'Vorderes Bein angewinkelt vor dem Körper, hinteres Bein gestreckt nach hinten, Oberkörper langsam nach vorne sinken lassen.' },
  schmetterling: { name: 'Schmetterling', seconds: 30, hint: 'Im Sitzen die Fußsohlen zusammen, die Knie nach außen sinken lassen, Rücken gerade.' },
  rueckendrehung: { name: 'Rückendrehung im Liegen', seconds: 30, sides: 2, hint: 'Auf dem Rücken ein Knie über den Körper zur anderen Seite legen, die Schultern bleiben am Boden.' },
  unterarme: { name: 'Unterarme', seconds: 20, sides: 2, hint: 'Arm gestreckt vor dem Körper, mit der anderen Hand die Finger sanft nach hinten ziehen, danach nach unten.' },
  tiefeHocke: { name: 'Tiefe Hocke halten', seconds: 45, hint: 'So tief wie möglich in die Hocke, Fersen am Boden, die Ellbogen schieben die Knie sanft nach außen.' },
  hueftSeitlich: { name: 'Hüfte seitlich, Beine über Kreuz', seconds: 30, sides: 2, hint: 'Im Stehen ein Bein hinter das andere kreuzen und die Hüfte zur Seite des hinteren Beins schieben.' }
};

const STRETCH_DEFAULT = {
  push: ['brust', 'schulter', 'trizeps', 'bandBrust'],
  pull: ['haengen', 'kind', 'bizeps', 'nacken'],
  beine: ['quad', 'beinbeuger', 'gesaess', 'waden', 'hueftbeuger'],
  ganzkoerper: ['brust', 'kind', 'quad', 'beinbeuger', 'gesaess'],
  oberkoerper: ['brust', 'schulter', 'haengen', 'trizeps', 'bizeps'],
  unterkoerper: ['quad', 'beinbeuger', 'gesaess', 'waden', 'hueftbeuger']
};

for (const cat of [W, S]) for (const [id, it] of Object.entries(cat)) it.id = id;

export const ROUTINE_CATALOG = { warmup: W, stretch: S };
export const ROUTINE_DEFAULTS = { warmup: WARMUP_DEFAULT, stretch: STRETCH_DEFAULT };
export const ROUTINE_TITLE = { warmup: 'Aufwärmen', stretch: 'Dehnen' };
export const FOCUS_NAME = { push: 'Push', pull: 'Pull', beine: 'Beine', ganzkoerper: 'Ganzkörper', oberkoerper: 'Oberkörper', unterkoerper: 'Unterkörper' };

export const unitText = (it) => (it.seconds ? `s${it.sides > 1 ? ' je Seite' : ''}` : it.per || 'Wdh.');
export const amountText = (it) => `${it.seconds || it.reps} ${unitText(it)}`;
export const baseValue = (it) => it.seconds || it.reps;

export function defaultIds(kind, focus) {
  const d = ROUTINE_DEFAULTS[kind];
  return d[focus] || d.ganzkoerper;
}
// Die Liste einer Person: eigene Anpassung (Liste aus { id, v }) oder Standard
export function routineItems(kind, focus, custom) {
  const cat = ROUTINE_CATALOG[kind];
  const list = Array.isArray(custom) && custom.length ? custom : defaultIds(kind, focus).map((id) => ({ id }));
  return list.filter((x) => cat[x.id]).map((x) => {
    const it = { ...cat[x.id] };
    if (x.v > 0) { if (it.seconds) it.seconds = x.v; else it.reps = x.v; }
    it.amount = amountText(it);
    return it;
  });
}
// Ungefähre Dauer: Zeit je Seite, etwa 3 Sekunden pro Wiederholung, dazu kurze Wechsel
export function routineMinutes(items) {
  const sec = items.reduce((t, it) => t + 15 + (it.seconds ? it.seconds * (it.sides || 1) : it.reps * 3 * (it.per ? 2 : 1)), 0);
  return Math.max(1, Math.round(sec / 60));
}

export const FOCUS_LABEL = {
  push: 'Brust, Schultern, Trizeps',
  pull: 'Rücken, Bizeps',
  beine: 'Beine, Bauch',
  ganzkoerper: 'Ganzer Körper',
  oberkoerper: 'Oberkörper',
  unterkoerper: 'Beine, Gesäß'
};

export function guessFocus(items, exById) {
  const groups = items.map((it) => exById(it.ex).group);
  const count = (g) => groups.filter((x) => x === g).length;
  const legs = count('beine');
  const upper = groups.length - legs - count('rumpf');
  if (legs >= groups.length * 0.6) return 'beine';
  if (legs >= 2 && upper >= 2) return 'ganzkoerper';
  const pull = count('ruecken');
  const push = count('brust') + count('schultern');
  if (pull > push) return 'pull';
  if (push > 0) return 'push';
  return 'oberkoerper';
}
