// Übungen für die Geräte im Studio.
// type: 'weight' (Gewicht × Wiederholungen), 'bodyweight' (Wiederholungen, optional Zusatzgewicht), 'time' (Sekunden)
// pair: Gewicht wird je Kurzhantel eingetragen (für das Volumen doppelt gezählt)
// perSide: Wiederholungen je Seite
// inc: Gewichtsschritt in kg für den Hinweis zur Gewichtserhöhung (0 = Steigerung über Wiederholungen)
// settings: Einstellungen am Gerät, die jede Person für sich speichern kann

export const EQUIPMENT = {
  langhantel: 'Langhantel',
  sz: 'SZ-Stange',
  kurzhantel: 'Kurzhanteln',
  maschine: 'Maschine',
  kabel: 'Latzug',
  koerper: 'Körpergewicht',
  medizinball: 'Medizinball',
  band: 'Band',
  kettlebell: 'Kettlebell',
  box: 'Sprungbox',
  seil: 'Springseil'
};

export const GROUPS = [
  { id: 'brust', name: 'Brust' },
  { id: 'ruecken', name: 'Rücken' },
  { id: 'schultern', name: 'Schultern' },
  { id: 'arme', name: 'Arme' },
  { id: 'beine', name: 'Beine' },
  { id: 'rumpf', name: 'Bauch & Rumpf' },
  { id: 'ganzkoerper', name: 'Ganzkörper & Kondition' }
];

export const DEFAULT_INC = { langhantel: 2, sz: 2, kurzhantel: 2.5, maschine: 5, kabel: 5, koerper: 2.5, medizinball: 0, band: 0, kettlebell: 4, box: 0, seil: 0 };

const SPOTTER = 'Schwere Sätze nur mit Partner als Spotter oder mit Sicherheitsablage.';

export const EXERCISES = [
  // ---------- Langhantel ----------
  {
    id: 'bankdruecken', name: 'Bankdrücken', equipment: 'langhantel', group: 'brust', setup: 'Hantelbank flach',
    muscles: ['Brust', 'Vordere Schulter', 'Trizeps'], settings: ['Ablage', 'Sicherheitsablage'],
    steps: [
      'Leg dich so auf die Bank, dass deine Augen unter der Stange sind. Füße fest auf den Boden.',
      'Schulterblätter zusammen- und nach unten ziehen, die Brust bleibt oben.',
      'Etwas breiter als schulterbreit greifen und die Stange aus der Ablage heben.',
      'Kontrolliert zur unteren Brust senken, kurz berühren und kraftvoll hochdrücken.'
    ],
    mistakes: ['Ellbogen 90° vom Körper abgespreizt, besser 45 bis 70°.', 'Po hebt von der Bank ab.', 'Stange federt von der Brust ab.'],
    safety: SPOTTER
  },
  {
    id: 'schraegbank_lh', name: 'Schrägbankdrücken (Langhantel)', equipment: 'langhantel', group: 'brust', setup: 'Hantelbank 30–45°',
    muscles: ['Obere Brust', 'Vordere Schulter', 'Trizeps'], settings: ['Lehne', 'Ablage'],
    steps: [
      'Lehne auf 30 bis 45 Grad stellen.',
      'Schulterblätter zurück und nach unten ziehen, Füße fest auf den Boden.',
      'Stange zur oberen Brust senken, die Unterarme bleiben senkrecht.',
      'Gerade nach oben drücken, ohne die Ellbogen ganz zu blockieren.'
    ],
    mistakes: ['Lehne zu steil, dann arbeitet vor allem die Schulter.', 'Stange zu weit unten absetzen.'],
    safety: SPOTTER
  },
  {
    id: 'kniebeuge', name: 'Kniebeuge', equipment: 'langhantel', group: 'beine', setup: 'Kniebeugenständer',
    muscles: ['Oberschenkel vorne', 'Gesäß', 'Rücken'], settings: ['Ablage', 'Sicherheitsablage'],
    steps: [
      'Stange auf Höhe der oberen Brust einhängen, darunter gehen und auf den oberen Rücken legen.',
      'Schulterbreit stehen, Fußspitzen leicht nach außen.',
      'Hüfte nach hinten und unten, die Knie folgen den Fußspitzen, der Rücken bleibt gerade.',
      'Mindestens bis die Oberschenkel waagerecht sind, dann kraftvoll hochdrücken.'
    ],
    mistakes: ['Knie fallen nach innen.', 'Fersen heben ab.', 'Runder Rücken am tiefsten Punkt.'],
    safety: 'Sicherheitsablage knapp unter deiner tiefsten Position einstellen.'
  },
  {
    id: 'kreuzheben', name: 'Kreuzheben', equipment: 'langhantel', group: 'ruecken', setup: 'vom Boden',
    muscles: ['Rücken', 'Gesäß', 'Beinbeuger'], settings: [],
    steps: [
      'Hüftbreit stehen, die Stange ist über der Fußmitte.',
      'Schulterbreit greifen, Schienbeine an die Stange, Rücken gerade, Brust raus.',
      'Bauch fest anspannen und die Stange dicht am Körper hochziehen, bis du aufrecht stehst.',
      'Kontrolliert in umgekehrter Reihenfolge absetzen.'
    ],
    mistakes: ['Runder Rücken beim Anheben.', 'Die Stange entfernt sich vom Körper.', 'Hüfte schießt zuerst hoch.'],
    safety: 'Lieber eine Wiederholung weniger als eine mit rundem Rücken.'
  },
  {
    id: 'rdl_lh', name: 'Rumänisches Kreuzheben (Langhantel)', equipment: 'langhantel', group: 'beine', setup: 'im Stehen',
    muscles: ['Beinbeuger', 'Gesäß', 'Unterer Rücken'], settings: [],
    steps: [
      'Aufrecht stehen, die Stange schulterbreit vor den Oberschenkeln.',
      'Knie leicht gebeugt lassen und die Hüfte weit nach hinten schieben.',
      'Stange dicht an den Beinen bis knapp unter die Knie senken, bis du hinten in den Oberschenkeln Zug spürst.',
      'Hüfte nach vorne bringen und aufrichten.'
    ],
    mistakes: ['Der Rücken rundet sich.', 'Knie zu stark gebeugt, dann wird es eine Kniebeuge.']
  },
  {
    id: 'lh_rudern', name: 'Rudern vorgebeugt (Langhantel)', equipment: 'langhantel', group: 'ruecken', setup: 'im Stehen',
    muscles: ['Oberer Rücken', 'Latissimus', 'Bizeps'], settings: [],
    steps: [
      'Stange schulterbreit greifen und die Knie leicht beugen.',
      'Oberkörper mit geradem Rücken weit nach vorne neigen.',
      'Stange zum unteren Brustbein ziehen, Schulterblätter zusammen.',
      'Kontrolliert ablassen, der Oberkörper bleibt ruhig.'
    ],
    mistakes: ['Schwung aus dem Oberkörper.', 'Runder Rücken.', 'Schultern ziehen hoch zu den Ohren.']
  },
  {
    id: 'lh_schulterdruecken', name: 'Schulterdrücken stehend (Langhantel)', equipment: 'langhantel', group: 'schultern', setup: 'aus dem Kniebeugenständer',
    muscles: ['Schultern', 'Trizeps', 'Rumpf'], settings: ['Ablage'],
    steps: [
      'Stange auf Schulterhöhe einhängen und etwas breiter als schulterbreit greifen.',
      'Gesäß und Bauch anspannen, die Stange liegt vorne auf den Schultern.',
      'Gerade nach oben drücken, den Kopf kurz zurücknehmen und dann unter die Stange bringen.',
      'Kontrolliert zurück auf die Schultern senken.'
    ],
    mistakes: ['Hohlkreuz, besser Bauch und Gesäß fest anspannen.', 'Stange endet vor dem Gesicht statt über dem Kopf.']
  },
  {
    id: 'hip_thrust', name: 'Hip Thrust (Langhantel)', equipment: 'langhantel', group: 'beine', setup: 'Rücken an der Hantelbank',
    muscles: ['Gesäß', 'Beinbeuger'], settings: [],
    steps: [
      'Oberen Rücken an die Bank lehnen, Stange mit Polster oder Matte über die Hüfte legen.',
      'Füße hüftbreit aufstellen, sodass die Schienbeine oben senkrecht stehen.',
      'Hüfte hochdrücken, bis Oberkörper und Oberschenkel eine Linie bilden, oben das Gesäß anspannen.',
      'Kontrolliert absenken.'
    ],
    mistakes: ['Hohlkreuz oben statt Gesäß anspannen.', 'Füße zu nah oder zu weit weg.']
  },
  // ---------- SZ-Stange ----------
  {
    id: 'sz_curls', name: 'SZ-Curls', equipment: 'sz', group: 'arme', setup: 'im Stehen',
    muscles: ['Bizeps', 'Unterarme'], settings: [],
    steps: [
      'Aufrecht stehen, die SZ-Stange im Untergriff an den schrägen Griffen halten.',
      'Die Ellbogen bleiben seitlich am Körper.',
      'Stange bis zur Brust hochbeugen und oben kurz anspannen.',
      'Langsam ganz ablassen.'
    ],
    mistakes: ['Schwung aus dem Rücken.', 'Ellbogen wandern nach vorne.']
  },
  {
    id: 'french_press', name: 'French Press (SZ-Stange)', equipment: 'sz', group: 'arme', setup: 'liegend auf der Hantelbank',
    muscles: ['Trizeps'], settings: [],
    steps: [
      'Auf die Bank legen und die SZ-Stange mit gestreckten Armen über der Brust halten.',
      'Die Oberarme bleiben ruhig, nur die Ellbogen beugen.',
      'Stange langsam Richtung Stirn senken.',
      'Mit dem Trizeps wieder strecken.'
    ],
    mistakes: ['Ellbogen gehen weit auseinander.', 'Die Oberarme bewegen sich mit.'],
    safety: 'Mit leichtem Gewicht starten, die Stange kommt nah an den Kopf.'
  },
  // ---------- Kurzhanteln ----------
  {
    id: 'kh_bankdruecken', name: 'Bankdrücken (Kurzhantel)', equipment: 'kurzhantel', group: 'brust', setup: 'Hantelbank flach', pair: true,
    muscles: ['Brust', 'Vordere Schulter', 'Trizeps'], settings: [],
    steps: [
      'Mit den Hanteln auf den Oberschenkeln hinsetzen und dich zurücklegen.',
      'Hanteln neben der Brust, Ellbogen leicht schräg nach unten.',
      'Nach oben drücken, bis die Arme fast gestreckt sind.',
      'Langsam bis auf Brusthöhe senken.'
    ],
    mistakes: ['Hanteln schlagen oben gegeneinander.', 'Ellbogen weit abgespreizt.']
  },
  {
    id: 'kh_schraegbank', name: 'Schrägbankdrücken (Kurzhantel)', equipment: 'kurzhantel', group: 'brust', setup: 'Hantelbank 30–45°', pair: true,
    muscles: ['Obere Brust', 'Vordere Schulter', 'Trizeps'], settings: ['Lehne'],
    steps: [
      'Lehne auf 30 bis 45 Grad stellen und dich mit den Hanteln hinlegen.',
      'Hanteln neben der oberen Brust, Schulterblätter zusammen.',
      'Nach oben drücken, bis die Arme fast gestreckt sind.',
      'Kontrolliert zurück auf Brusthöhe.'
    ],
    mistakes: ['Lehne zu steil.', 'Hohlkreuz, der Po bleibt auf der Bank.']
  },
  {
    id: 'kh_fliegende', name: 'Fliegende (Kurzhantel)', equipment: 'kurzhantel', group: 'brust', setup: 'Hantelbank flach', pair: true,
    muscles: ['Brust'], settings: [],
    steps: [
      'Auf die flache Bank legen, Hanteln über der Brust, Handflächen zueinander.',
      'Die Ellbogen bleiben leicht gebeugt.',
      'Arme in einem weiten Bogen seitlich senken, bis du eine Dehnung in der Brust spürst.',
      'Im gleichen Bogen wieder zusammenführen.'
    ],
    mistakes: ['Arme ganz gestreckt, das belastet die Ellbogen.', 'Zu tief absenken.']
  },
  {
    id: 'kh_schulterdruecken', name: 'Schulterdrücken (Kurzhantel)', equipment: 'kurzhantel', group: 'schultern', setup: 'Hantelbank aufrecht', pair: true,
    muscles: ['Schultern', 'Trizeps'], settings: ['Lehne'],
    steps: [
      'Lehne fast senkrecht stellen und den Rücken anlehnen.',
      'Hanteln auf Schulterhöhe, Handflächen nach vorne.',
      'Nach oben drücken, bis die Arme fast gestreckt sind.',
      'Kontrolliert zurück auf Schulterhöhe.'
    ],
    mistakes: ['Hohlkreuz.', 'Zu tief absenken.']
  },
  {
    id: 'seitheben', name: 'Seitheben (Kurzhantel)', equipment: 'kurzhantel', group: 'schultern', setup: 'im Stehen', pair: true,
    muscles: ['Seitliche Schulter'], settings: [],
    steps: [
      'Aufrecht stehen, Hanteln seitlich neben dem Körper.',
      'Die Ellbogen bleiben leicht gebeugt.',
      'Arme seitlich bis auf Schulterhöhe heben, die Ellbogen führen.',
      'Langsam ablassen.'
    ],
    mistakes: ['Schwung aus dem Oberkörper.', 'Schultern ziehen hoch zu den Ohren.', 'Zu schweres Gewicht.']
  },
  {
    id: 'vorgebeugtes_seitheben', name: 'Vorgebeugtes Seitheben', equipment: 'kurzhantel', group: 'schultern', setup: 'im Stehen oder auf der Schrägbank', pair: true,
    muscles: ['Hintere Schulter', 'Oberer Rücken'], settings: [],
    steps: [
      'Oberkörper mit geradem Rücken weit nach vorne beugen oder bäuchlings auf die Schrägbank legen.',
      'Die Arme hängen, Ellbogen leicht gebeugt.',
      'Hanteln seitlich nach oben führen, bis die Arme etwa waagerecht sind.',
      'Langsam ablassen.'
    ],
    mistakes: ['Schwung holen.', 'Mit zu viel Gewicht arbeitet der Rücken statt der Schulter.']
  },
  {
    id: 'kh_rudern', name: 'Einarmiges Rudern (Kurzhantel)', equipment: 'kurzhantel', group: 'ruecken', setup: 'an der Hantelbank', perSide: true,
    muscles: ['Latissimus', 'Oberer Rücken', 'Bizeps'], settings: [],
    steps: [
      'Knie und Hand einer Seite auf die Bank, der Rücken ist gerade.',
      'Die Hantel hängt unter der Schulter.',
      'Hantel Richtung Hüfte ziehen, der Ellbogen bleibt dicht am Körper.',
      'Kontrolliert ablassen. Nach allen Wiederholungen die Seite wechseln.'
    ],
    mistakes: ['Der Oberkörper dreht mit auf.', 'Nur mit dem Arm ziehen statt mit dem Rücken.']
  },
  {
    id: 'kh_curls', name: 'Bizepscurls (Kurzhantel)', equipment: 'kurzhantel', group: 'arme', setup: 'im Stehen', pair: true,
    muscles: ['Bizeps'], settings: [],
    steps: [
      'Aufrecht stehen, Hanteln neben dem Körper, Handflächen nach vorne.',
      'Die Ellbogen bleiben am Körper.',
      'Hanteln zur Schulter beugen und oben kurz anspannen.',
      'Langsam ganz ablassen.'
    ],
    mistakes: ['Schwung aus dem Rücken.', 'Nur halbe Bewegung.']
  },
  {
    id: 'hammercurls', name: 'Hammercurls', equipment: 'kurzhantel', group: 'arme', setup: 'im Stehen', pair: true,
    muscles: ['Bizeps', 'Unterarme'], settings: [],
    steps: [
      'Hanteln mit den Handflächen zueinander halten, wie einen Hammer.',
      'Die Ellbogen bleiben am Körper.',
      'Hanteln Richtung Schulter beugen.',
      'Langsam ablassen.'
    ],
    mistakes: ['Ellbogen wandern nach vorne.', 'Schwung holen.']
  },
  {
    id: 'kh_french_press', name: 'French Press (Kurzhantel)', equipment: 'kurzhantel', group: 'arme', setup: 'liegend auf der Hantelbank, eine Hantel',
    muscles: ['Trizeps'], settings: [],
    steps: [
      'Auf die Bank legen und eine Hantel mit beiden Händen am oberen Gewicht über der Brust halten, die Arme gestreckt.',
      'Die Oberarme bleiben senkrecht und ruhig, nur die Ellbogen beugen.',
      'Die Hantel langsam hinter den Kopf senken, bis die Unterarme etwa waagerecht sind.',
      'Mit dem Trizeps wieder nach oben strecken.'
    ],
    mistakes: ['Die Oberarme kippen nach hinten mit, dann wird es zu Überzügen.', 'Die Ellbogen gehen weit auseinander.'],
    safety: 'Die Hantel kommt nah an den Kopf: mit leichtem Gewicht starten und die Hände fest um das obere Gewicht legen.'
  },
  {
    id: 'kh_ueberzuege', name: 'Überzüge (Kurzhantel)', equipment: 'kurzhantel', group: 'brust', setup: 'liegend auf der Hantelbank, eine Hantel',
    muscles: ['Latissimus', 'Brust', 'Trizeps', 'Rumpf'], settings: [],
    steps: [
      'Der Länge nach auf die Bank legen, der Kopf liegt am Ende der Bank, die Füße stehen fest am Boden.',
      'Eine Hantel mit beiden Händen am oberen Gewicht über der Brust halten, die Ellbogen leicht gebeugt.',
      'Die Hantel im Bogen langsam hinter den Kopf führen, bis du eine Dehnung in Brust und Rücken spürst. Der Winkel im Ellbogen bleibt gleich.',
      'Im gleichen Bogen wieder über die Brust ziehen.'
    ],
    mistakes: ['Die Ellbogen beugen und strecken sich mit, dann wird es zur French Press.', 'Hohlkreuz: der untere Rücken hebt von der Bank ab.'],
    safety: 'Nur so weit nach hinten gehen, wie es in der Schulter angenehm bleibt. Die Hände fest um das obere Gewicht legen.'
  },
  {
    id: 'kh_trizeps_ueberkopf', name: 'Trizepsdrücken über Kopf', equipment: 'kurzhantel', group: 'arme', setup: 'sitzend, eine Hantel',
    muscles: ['Trizeps'], settings: [],
    steps: [
      'Aufrecht sitzen und eine Hantel mit beiden Händen über dem Kopf halten.',
      'Die Oberarme bleiben nah am Kopf.',
      'Hantel hinter dem Kopf senken, bis die Unterarme etwa waagerecht sind.',
      'Wieder nach oben strecken.'
    ],
    mistakes: ['Ellbogen gehen weit auseinander.', 'Hohlkreuz.']
  },
  {
    id: 'goblet_squat', name: 'Goblet Squat', equipment: 'kurzhantel', group: 'beine', setup: 'eine Hantel vor der Brust',
    muscles: ['Oberschenkel vorne', 'Gesäß'], settings: [],
    steps: [
      'Eine Hantel senkrecht vor der Brust halten.',
      'Schulterbreit stehen, Fußspitzen leicht nach außen.',
      'Tief in die Hocke gehen, Ellbogen zwischen die Knie, der Rücken bleibt gerade.',
      'Über die ganze Fußsohle hochdrücken.'
    ],
    mistakes: ['Fersen heben ab.', 'Knie fallen nach innen.']
  },
  {
    id: 'sumo_squat', name: 'Sumo-Kniebeuge (Kurzhantel)', equipment: 'kurzhantel', group: 'beine', setup: 'eine Hantel zwischen den Beinen',
    muscles: ['Oberschenkel innen', 'Gesäß', 'Oberschenkel vorne'], settings: [],
    steps: [
      'Deutlich breiter als schulterbreit stehen, die Fußspitzen zeigen schräg nach außen.',
      'Eine Hantel senkrecht am oberen Ende greifen und mit gestreckten Armen zwischen den Beinen hängen lassen.',
      'Mit geradem Rücken tief in die Hocke gehen, die Knie zeigen in Richtung der Fußspitzen.',
      'Über die Fersen hochdrücken und oben das Gesäß anspannen.'
    ],
    mistakes: ['Knie fallen nach innen.', 'Der Rücken rundet sich unten.']
  },
  {
    id: 'split_squat', name: 'Bulgarische Split Squats', equipment: 'kurzhantel', group: 'beine', setup: 'hinterer Fuß auf der Bank', pair: true, perSide: true,
    muscles: ['Oberschenkel vorne', 'Gesäß'], settings: [],
    steps: [
      'Hinteren Fuß auf die Bank legen, der vordere Fuß steht gut einen großen Schritt davor.',
      'Hanteln seitlich halten, Oberkörper leicht nach vorne.',
      'Gerade nach unten senken, bis der vordere Oberschenkel etwa waagerecht ist.',
      'Über die vordere Ferse hochdrücken. Erst alle Wiederholungen, dann Seite wechseln.'
    ],
    mistakes: ['Vorderes Knie fällt nach innen.', 'Stand zu kurz, die vordere Ferse hebt ab.']
  },
  {
    id: 'ausfallschritte', name: 'Ausfallschritte (Kurzhantel)', equipment: 'kurzhantel', group: 'beine', setup: 'im Stehen', pair: true, perSide: true,
    muscles: ['Oberschenkel vorne', 'Gesäß'], settings: [],
    steps: [
      'Aufrecht stehen, Hanteln seitlich neben dem Körper.',
      'Einen großen Schritt nach vorne machen.',
      'Das hintere Knie Richtung Boden senken, beide Knie etwa 90°.',
      'Kraftvoll zurück in den Stand drücken und die Seite wechseln.'
    ],
    mistakes: ['Das vordere Knie schiebt weit über die Zehen.', 'Oberkörper kippt nach vorne.']
  },
  {
    id: 'rdl_kh', name: 'Rumänisches Kreuzheben (Kurzhantel)', equipment: 'kurzhantel', group: 'beine', setup: 'im Stehen', pair: true,
    muscles: ['Beinbeuger', 'Gesäß', 'Unterer Rücken'], settings: [],
    steps: [
      'Aufrecht stehen, Hanteln vor den Oberschenkeln.',
      'Knie leicht gebeugt lassen und die Hüfte weit nach hinten schieben.',
      'Hanteln dicht an den Beinen bis knapp unter die Knie senken.',
      'Hüfte nach vorne bringen und aufrichten.'
    ],
    mistakes: ['Der Rücken rundet sich.', 'Hanteln entfernen sich von den Beinen.']
  },
  // ---------- Maschinen ----------
  {
    id: 'schulterpresse', name: 'Schulterpresse', equipment: 'maschine', group: 'schultern',
    muscles: ['Schultern', 'Trizeps'], settings: ['Sitzhöhe', 'Griff'],
    steps: [
      'Sitz so einstellen, dass die Griffe auf Schulterhöhe sind.',
      'Rücken fest an die Lehne, Füße flach auf den Boden.',
      'Griffe nach oben drücken, bis die Arme fast gestreckt sind.',
      'Langsam zurück bis auf Schulterhöhe.'
    ],
    mistakes: ['Hohlkreuz, der Rücken bleibt an der Lehne.', 'Arme ganz durchstrecken.', 'Schwung holen.']
  },
  {
    id: 'butterfly', name: 'Butterfly', equipment: 'maschine', group: 'brust',
    muscles: ['Brust'], settings: ['Sitzhöhe', 'Armposition'],
    steps: [
      'Sitz so einstellen, dass die Griffe auf Brusthöhe sind.',
      'Rücken an die Lehne, Ellbogen leicht gebeugt.',
      'Arme vor der Brust zusammenführen und kurz anspannen.',
      'Langsam öffnen, bis du eine leichte Dehnung spürst.'
    ],
    mistakes: ['Schultern rollen nach vorne.', 'Gewicht zurückfallen lassen.']
  },
  {
    id: 'beinpresse', name: 'Beinpresse', equipment: 'maschine', group: 'beine',
    muscles: ['Oberschenkel vorne', 'Gesäß'], settings: ['Rückenlehne', 'Fußposition'],
    steps: [
      'Rücken und Gesäß fest an die Lehne.',
      'Füße schulterbreit mittig auf die Platte.',
      'Beine beugen, bis die Knie etwa 90° haben.',
      'Über die ganze Fußsohle zurückdrücken, ohne die Knie ganz durchzustrecken.'
    ],
    mistakes: ['Gesäß hebt von der Lehne ab.', 'Knie fallen nach innen.', 'Knie ganz durchgedrückt.']
  },
  {
    id: 'wadenheben_bp', name: 'Wadenheben an der Beinpresse', equipment: 'maschine', group: 'beine',
    muscles: ['Waden'], settings: ['Rückenlehne'],
    steps: [
      'Fußballen auf die untere Kante der Platte, die Fersen sind frei.',
      'Beine fast gestreckt, die Knie bleiben ruhig.',
      'Platte mit den Fußballen so weit wie möglich wegdrücken.',
      'Langsam zurück, bis die Waden gedehnt sind.'
    ],
    mistakes: ['Bewegung aus den Knien.', 'Zu kleine Bewegung.'],
    safety: 'Leichter starten, damit die Füße nicht von der Platte rutschen.'
  },
  {
    id: 'bizepsmaschine', name: 'Bizepscurls (Maschine)', equipment: 'maschine', group: 'arme',
    muscles: ['Bizeps'], settings: ['Sitzhöhe'],
    steps: [
      'Sitz so einstellen, dass die Oberarme flach auf dem Polster liegen.',
      'Die Ellbogen sind auf Höhe der Drehachse.',
      'Griffe zur Schulter beugen und oben kurz anspannen.',
      'Langsam ganz ablassen.'
    ],
    mistakes: ['Gesäß hebt vom Sitz ab.', 'Arme unten nicht ganz strecken.']
  },
  {
    id: 'beinbeuger', name: 'Beinbeuger', equipment: 'maschine', group: 'beine',
    muscles: ['Beinbeuger'], settings: ['Polster', 'Rückenlehne'],
    steps: [
      'Knie auf Höhe der Drehachse ausrichten.',
      'Das Polster liegt knapp über den Fersen.',
      'Fersen kraftvoll Richtung Gesäß ziehen.',
      'Langsam zurück, ohne das Gewicht abzulegen.'
    ],
    mistakes: ['Hüfte hebt ab oder rutscht.', 'Schwung holen.']
  },
  {
    id: 'beinstrecker', name: 'Beinstrecker', equipment: 'maschine', group: 'beine',
    muscles: ['Oberschenkel vorne'], settings: ['Rückenlehne', 'Polster'],
    steps: [
      'Rückenlehne so einstellen, dass die Knie auf Höhe der Drehachse sind.',
      'Das Polster liegt vorne über den Knöcheln.',
      'Beine strecken und oben kurz halten.',
      'Langsam absenken.'
    ],
    mistakes: ['Schwung holen.', 'Gesäß hebt vom Sitz ab.']
  },
  {
    id: 'rudermaschine', name: 'Rudern an der Maschine', equipment: 'maschine', group: 'ruecken',
    muscles: ['Oberer Rücken', 'Latissimus', 'Bizeps'], settings: ['Sitzhöhe', 'Brustpolster'],
    steps: [
      'Sitz so einstellen, dass die Griffe auf Brusthöhe sind.',
      'Brust fest an das Polster.',
      'Griffe zum Körper ziehen, Schulterblätter zusammen.',
      'Langsam nach vorne, bis die Arme gestreckt sind.'
    ],
    mistakes: ['Oberkörper löst sich vom Polster.', 'Schultern ziehen hoch.']
  },
  // ---------- Latzug ----------
  {
    id: 'latzug_breit', name: 'Latzug breit', equipment: 'kabel', group: 'ruecken',
    muscles: ['Latissimus', 'Oberer Rücken', 'Bizeps'], settings: ['Knie-Polster'],
    steps: [
      'Knie-Polster so einstellen, dass die Oberschenkel fest darunter sind.',
      'Stange weiter als schulterbreit greifen.',
      'Brust raus und die Stange zur oberen Brust ziehen, Ellbogen nach unten.',
      'Langsam nach oben führen, bis die Arme gestreckt sind.'
    ],
    mistakes: ['Weit nach hinten lehnen.', 'Stange hinter den Nacken ziehen.', 'Schwung holen.']
  },
  {
    id: 'latzug_eng', name: 'Latzug eng (Untergriff)', equipment: 'kabel', group: 'ruecken',
    muscles: ['Latissimus', 'Bizeps'], settings: ['Knie-Polster'],
    steps: [
      'Stange schulterbreit im Untergriff greifen oder den engen Griff einhängen.',
      'Brust raus und leicht zurücklehnen.',
      'Zur Brust ziehen, die Ellbogen bleiben dicht am Körper.',
      'Kontrolliert nach oben führen.'
    ],
    mistakes: ['Schwung aus dem Oberkörper.', 'Arme oben nicht ganz strecken.']
  },
  {
    id: 'trizeps_seil', name: 'Trizepsdrücken am Seil', equipment: 'kabel', group: 'arme', setup: 'Seil am Latzug',
    muscles: ['Trizeps'], settings: [],
    steps: [
      'Seil am Latzug einhängen und aufrecht davor stehen.',
      'Ellbogen seitlich am Körper fixieren.',
      'Seil nach unten drücken und unten die Enden leicht auseinanderziehen.',
      'Langsam zurück bis etwa auf Brusthöhe.'
    ],
    mistakes: ['Ellbogen wandern nach vorne.', 'Der Oberkörper drückt mit.']
  },
  {
    id: 'face_pulls', name: 'Face Pulls', equipment: 'kabel', group: 'schultern', setup: 'Seil am Latzug, im Sitzen oder Knien',
    muscles: ['Hintere Schulter', 'Oberer Rücken'], settings: [],
    steps: [
      'Seil am Latzug einhängen und dich davor setzen oder knien.',
      'Seil mit den Daumen nach hinten greifen, die Arme sind gestreckt.',
      'Seil Richtung Stirn ziehen, Ellbogen hoch und nach außen.',
      'Kurz halten und langsam zurück.'
    ],
    mistakes: ['Zu schwer, dann kommt Schwung aus dem Rücken.', 'Ellbogen sinken ab.']
  },
  // ---------- Körpergewicht ----------
  {
    id: 'klimmzuege', name: 'Klimmzüge', equipment: 'koerper', group: 'ruecken', type: 'bodyweight', assist: true, setup: 'Klimmzugstange, Obergriff',
    muscles: ['Latissimus', 'Bizeps', 'Oberer Rücken'], settings: [],
    steps: [
      'Stange etwas breiter als schulterbreit im Obergriff greifen.',
      'Aus dem gestreckten Hang die Schultern nach unten ziehen.',
      'Hochziehen, bis das Kinn über der Stange ist.',
      'Kontrolliert ganz ablassen.'
    ],
    mistakes: ['Schwung mit den Beinen.', 'Nur halbe Wiederholungen.'],
    tip: 'Noch zu schwer? Ein Band um die Stange schlingen und Knie oder Fuß hineinstellen.'
  },
  {
    id: 'chinups', name: 'Klimmzüge Untergriff', equipment: 'koerper', group: 'ruecken', type: 'bodyweight', assist: true, setup: 'Klimmzugstange, Untergriff',
    muscles: ['Latissimus', 'Bizeps'], settings: [],
    steps: [
      'Stange schulterbreit im Untergriff greifen.',
      'Schultern nach unten ziehen, der Bauch ist fest.',
      'Hochziehen, bis das Kinn über der Stange ist.',
      'Kontrolliert ganz ablassen.'
    ],
    mistakes: ['Schwung holen.', 'Unten nicht ganz strecken.'],
    tip: 'Noch zu schwer? Mit einem Band unterstützen.'
  },
  {
    id: 'beinheben', name: 'Hängendes Beinheben', equipment: 'koerper', group: 'rumpf', type: 'bodyweight', setup: 'Klimmzugstange',
    muscles: ['Bauch', 'Hüftbeuger'], settings: [],
    steps: [
      'An die Klimmzugstange hängen, die Schultern sind aktiv.',
      'Beine gestreckt oder angewinkelt nach oben heben.',
      'Dabei das Becken leicht einrollen.',
      'Langsam absenken, ohne zu schwingen.'
    ],
    mistakes: ['Schwingen.', 'Becken nicht einrollen, dann arbeiten nur die Hüftbeuger.']
  },
  {
    id: 'liegestuetze', name: 'Liegestütze', equipment: 'koerper', group: 'brust', type: 'bodyweight',
    muscles: ['Brust', 'Trizeps', 'Rumpf'], settings: [],
    steps: [
      'Hände etwas breiter als schulterbreit, der Körper bildet eine Linie.',
      'Bauch und Gesäß anspannen.',
      'Brust bis knapp über den Boden senken.',
      'Kraftvoll hochdrücken.'
    ],
    mistakes: ['Hüfte hängt durch.', 'Ellbogen 90° abgespreizt.']
  },
  {
    id: 'bankdips', name: 'Dips an der Bank', equipment: 'koerper', group: 'arme', type: 'bodyweight', setup: 'Hantelbank',
    muscles: ['Trizeps', 'Brust'], settings: [],
    steps: [
      'Hände schulterbreit hinter dir auf die Bank, die Finger zeigen nach vorne.',
      'Beine angewinkelt oder gestreckt, das Gesäß bleibt dicht an der Bank.',
      'Ellbogen nach hinten beugen, bis die Oberarme etwa waagerecht sind.',
      'Wieder hochdrücken.'
    ],
    mistakes: ['Zu tief, das belastet die Schultern.', 'Ellbogen gehen weit nach außen.']
  },
  {
    id: 'plank', name: 'Unterarmstütz (Plank)', equipment: 'koerper', group: 'rumpf', type: 'time',
    muscles: ['Rumpf', 'Bauch'], settings: [],
    steps: [
      'Unterarme schulterbreit aufstellen, Ellbogen unter den Schultern.',
      'Der Körper bildet eine gerade Linie von Kopf bis Fersen.',
      'Bauch und Gesäß fest anspannen und ruhig weiteratmen.',
      'Position halten.'
    ],
    mistakes: ['Hüfte hängt durch.', 'Po zu hoch.']
  },
  {
    id: 'seitstuetz', name: 'Seitstütz', equipment: 'koerper', group: 'rumpf', type: 'time', perSide: true, setup: 'auf der Matte',
    muscles: ['Seitliche Bauchmuskeln', 'Rumpf', 'Gesäß'], settings: [],
    steps: [
      'Auf die Seite legen, der Ellbogen steht genau unter der Schulter.',
      'Die Beine liegen gestreckt übereinander.',
      'Die Hüfte anheben, bis Kopf, Hüfte und Füße eine Linie bilden.',
      'Position halten, dann die Seite wechseln.'
    ],
    mistakes: ['Die Hüfte sinkt ab.', 'Die Schulter rutscht Richtung Ohr.'],
    tip: 'Zu schwer? Die Knie anwinkeln und auf dem Boden lassen.'
  },
  {
    id: 'crunches', name: 'Crunches', equipment: 'koerper', group: 'rumpf', type: 'bodyweight', setup: 'auf der Matte',
    muscles: ['Gerader Bauch'], settings: [],
    steps: [
      'Auf den Rücken legen, die Beine anwinkeln, die Füße stehen hüftbreit.',
      'Die Hände locker an die Schläfen legen oder vor der Brust kreuzen.',
      'Den Bauch anspannen und Kopf und Schultern langsam vom Boden einrollen.',
      'Oben kurz halten und langsam zurückrollen, ohne ganz abzulegen.'
    ],
    mistakes: ['Mit den Händen am Kopf ziehen.', 'Mit Schwung hochkommen.'],
    tip: 'Zu leicht? Eine Hantelscheibe vor der Brust halten.'
  },
  {
    id: 'kickbacks', name: 'Kickbacks im Vierfüßlerstand', equipment: 'koerper', group: 'beine', type: 'bodyweight', perSide: true, setup: 'auf der Matte',
    muscles: ['Gesäß', 'Beinbeuger'], settings: [],
    steps: [
      'In den Vierfüßlerstand gehen, die Hände unter den Schultern, die Knie unter der Hüfte.',
      'Ein Bein angewinkelt lassen und die Fußsohle Richtung Decke drücken.',
      'Oben das Gesäß fest anspannen, der Rücken bleibt gerade.',
      'Langsam zurück, ohne das Knie abzulegen. Erst alle Wiederholungen, dann Seite wechseln.'
    ],
    mistakes: ['Hohlkreuz, weil das Bein zu hoch geht.', 'Mit Schwung arbeiten.'],
    tip: 'Zu leicht? Eine kleine Kurzhantel in die Kniekehle klemmen.'
  },
  {
    id: 'bird_dog', name: 'Bird Dog (Vierfüßlerstand)', equipment: 'koerper', group: 'rumpf', type: 'bodyweight', perSide: true, setup: 'auf der Matte',
    muscles: ['Unterer Rücken', 'Rumpf', 'Gesäß'], settings: [],
    steps: [
      'In den Vierfüßlerstand gehen, die Hände unter den Schultern, die Knie unter der Hüfte.',
      'Den rechten Arm nach vorne und das linke Bein nach hinten strecken, bis beide waagerecht sind.',
      'Kurz halten. Der Rücken bleibt gerade, das Becken kippt nicht zur Seite.',
      'Langsam zurück und die Seite wechseln. Jede Seite zählt einzeln.'
    ],
    mistakes: ['Hohlkreuz, weil das Bein zu hoch geht.', 'Das Becken dreht sich zur Seite.', 'Zu schnell.'],
    tip: 'Stell dir ein Glas Wasser auf deinem unteren Rücken vor, das nicht umfallen darf.'
  },
  {
    id: 'superman', name: 'Rückenstrecken am Boden (Superman)', equipment: 'koerper', group: 'rumpf', type: 'bodyweight', setup: 'auf der Matte',
    muscles: ['Unterer Rücken', 'Gesäß', 'Oberer Rücken'], settings: [],
    steps: [
      'Auf den Bauch legen, die Arme nach vorne strecken, die Stirn zeigt zum Boden.',
      'Arme, Brust und Beine gleichzeitig ein paar Zentimeter anheben.',
      'Zwei Sekunden halten, der Blick bleibt zum Boden gerichtet.',
      'Langsam ablegen und kurz entspannen.'
    ],
    mistakes: ['Den Kopf in den Nacken legen.', 'Zu hoch heben und ins Hohlkreuz gehen.', 'Mit Schwung arbeiten.'],
    tip: 'Eine kleine Bewegung reicht. Wenn der untere Rücken dabei zwickt, nimm lieber Bird Dog.'
  },
  {
    id: 'dead_bug', name: 'Dead Bug (Käfer)', equipment: 'koerper', group: 'rumpf', type: 'bodyweight', setup: 'auf der Matte',
    muscles: ['Gerader Bauch', 'Rumpf', 'Hüftbeuger'], settings: [],
    steps: [
      'Auf den Rücken legen, die Arme senkrecht nach oben strecken, Hüfte und Knie im rechten Winkel anheben.',
      'Den unteren Rücken sanft in die Matte drücken.',
      'Den rechten Arm nach hinten und das linke Bein nach vorne strecken, bis beide knapp über dem Boden sind.',
      'Langsam zurück und die Seiten abwechseln. Jede Seite zählt einzeln.'
    ],
    mistakes: ['Der untere Rücken hebt von der Matte ab.', 'Zu schnell.', 'Luft anhalten.'],
    tip: 'Je weiter Arm und Bein gestreckt sind, desto schwerer. Zum Einstieg nur die Beine bewegen.'
  },
  {
    id: 'beinheben_liegend', name: 'Beinheben im Liegen', equipment: 'koerper', group: 'rumpf', type: 'bodyweight', setup: 'auf der Matte',
    muscles: ['Gerader Bauch', 'Hüftbeuger'], settings: [],
    steps: [
      'Auf den Rücken legen, die Hände flach neben oder unter das Gesäß.',
      'Die gestreckten Beine langsam anheben, bis sie senkrecht stehen.',
      'Langsam wieder absenken, kurz vor dem Boden stoppen.',
      'Der untere Rücken bleibt die ganze Zeit an der Matte.'
    ],
    mistakes: ['Hohlkreuz beim Absenken.', 'Die Beine fallen lassen.', 'Mit Schwung hochziehen.'],
    tip: 'Zu schwer? Die Knie leicht beugen oder die Beine nicht so tief absenken.'
  },
  {
    id: 'fahrrad_crunches', name: 'Fahrrad-Crunches', equipment: 'koerper', group: 'rumpf', type: 'bodyweight', setup: 'auf der Matte',
    muscles: ['Seitliche Bauchmuskeln', 'Gerader Bauch'], settings: [],
    steps: [
      'Auf den Rücken legen, die Hände locker an den Kopf, die Beine angehoben.',
      'Den rechten Ellbogen zum linken Knie drehen und dabei das rechte Bein strecken.',
      'Ohne Pause die Seite wechseln, wie beim Radfahren.',
      'Ruhig weiteratmen, jede Seite zählt einzeln.'
    ],
    mistakes: ['Am Kopf ziehen.', 'Nur die Ellbogen bewegen, statt den Oberkörper zu drehen.', 'Zu hastig.'],
    tip: 'Langsam ist schwerer als schnell: Die Drehung kurz halten.'
  },
  // ---------- Medizinball & Band ----------
  {
    id: 'russian_twists', name: 'Russian Twists', equipment: 'medizinball', group: 'rumpf', setup: 'Medizinball 2, 3 oder 7 kg',
    muscles: ['Seitliche Bauchmuskeln', 'Bauch'], settings: [],
    steps: [
      'Hinsetzen und den Oberkörper leicht zurücklehnen, Füße am Boden oder leicht angehoben.',
      'Den Medizinball vor der Brust halten.',
      'Oberkörper abwechselnd nach links und rechts drehen, Ball neben die Hüfte.',
      'Der Rücken bleibt gerade.'
    ],
    mistakes: ['Nur die Arme bewegen sich.', 'Runder Rücken.']
  },
  {
    id: 'holzhacker', name: 'Holzhacker', equipment: 'medizinball', group: 'rumpf', perSide: true, setup: 'Medizinball',
    muscles: ['Seitliche Bauchmuskeln', 'Schultern'], settings: [],
    steps: [
      'Schulterbreit stehen und den Ball mit beiden Händen halten.',
      'Ball diagonal von oben neben dem Kopf zur gegenüberliegenden Hüfte führen.',
      'Dabei in die Knie gehen und den Oberkörper drehen.',
      'Kontrolliert zurück. Nach allen Wiederholungen die Seite wechseln.'
    ],
    mistakes: ['Runder Rücken beim Runtergehen.', 'Bewegung nur aus den Armen.']
  },
  {
    id: 'partner_paesse', name: 'Brustpässe mit Partner', equipment: 'medizinball', group: 'brust', setup: 'Medizinball, zu zweit',
    muscles: ['Brust', 'Schultern', 'Rumpf'], settings: [],
    steps: [
      'Gegenüber stehen, etwa drei Meter Abstand.',
      'Den Ball vor der Brust halten.',
      'Explosiv zum Partner stoßen, wie ein Brustpass im Basketball.',
      'Ball fangen, abfedern und sofort zurückpassen.'
    ],
    mistakes: ['Zu schwerer Ball, hier zählt Tempo.']
  },
  {
    id: 'band_pull_aparts', name: 'Band-Pull-Aparts', equipment: 'band', group: 'schultern', type: 'bodyweight',
    muscles: ['Hintere Schulter', 'Oberer Rücken'], settings: [],
    steps: [
      'Band schulterbreit greifen, die Arme sind gestreckt vor der Brust.',
      'Band auseinanderziehen, bis es die Brust berührt.',
      'Dabei die Schulterblätter zusammenziehen.',
      'Langsam zurück.'
    ],
    mistakes: ['Schultern ziehen hoch.', 'Arme beugen sich.']
  },
  // ---------- Zirkel: freie Übungen ----------
  {
    id: 'seilspringen', name: 'Seilspringen', equipment: 'seil', group: 'ganzkoerper', type: 'time', setup: 'Springseil',
    muscles: ['Waden', 'Ausdauer', 'Koordination'], settings: [],
    steps: [
      'Seillänge prüfen: Stehst du in der Mitte, reichen die Griffe etwa bis unter die Achseln.',
      'Ellbogen nah am Körper halten und das Seil nur aus den Handgelenken drehen.',
      'Klein und locker auf den Fußballen springen, die Knie bleiben leicht gebeugt.',
      'Gleichmäßig atmen und das Tempo halten.'
    ],
    mistakes: ['Zu hoch springen.', 'Mit den ganzen Armen kreisen statt aus den Handgelenken.'],
    tip: 'Verheddert sich das Seil, kurz ohne Seil auf der Stelle weiterspringen.'
  },
  {
    id: 'thruster', name: 'Thruster (Kurzhanteln)', equipment: 'kurzhantel', group: 'ganzkoerper', pair: true, setup: 'Zwei Kurzhanteln',
    muscles: ['Oberschenkel', 'Gesäß', 'Schultern', 'Trizeps'], settings: [],
    steps: [
      'Die Kurzhanteln auf Schulterhöhe halten, Füße schulterbreit.',
      'Tief in die Kniebeuge gehen, Rücken gerade, Fersen am Boden.',
      'Kraftvoll aufstehen und den Schwung nutzen, um die Hanteln in einer Bewegung über den Kopf zu drücken.',
      'Die Hanteln zurück auf die Schultern führen und direkt in die nächste Kniebeuge gehen.'
    ],
    mistakes: ['Der Rücken rundet sich unten.', 'Erst aufstehen, dann drücken statt einer fließenden Bewegung.', 'Hohlkreuz beim Drücken.']
  },
  {
    id: 'box_jumps', name: 'Box Jumps', equipment: 'box', group: 'beine', type: 'bodyweight', setup: 'Sprungbox',
    muscles: ['Oberschenkel', 'Gesäß', 'Waden', 'Sprungkraft'], settings: ['Boxhöhe'],
    steps: [
      'Etwa eine Fußlänge vor der Box stehen, Füße hüftbreit.',
      'Arme nach hinten schwingen und kurz in die Hocke gehen.',
      'Explosiv abspringen und mit beiden Füßen ganz auf der Box landen, weich in den Knien.',
      'Oben aufrichten und vorsichtig heruntersteigen.'
    ],
    mistakes: ['Nur mit den Fußspitzen auf der Kante landen.', 'Von der Box herunterspringen.', 'Die Knie knicken bei der Landung nach innen.'],
    safety: 'Mit einer niedrigen Box anfangen und immer heruntersteigen. Das schont Knie und Achillessehne.'
  },
  {
    id: 'kb_swing', name: 'Kettlebell-Swing', equipment: 'kettlebell', group: 'ganzkoerper', setup: 'Kettlebell',
    muscles: ['Gesäß', 'Beinbeuger', 'Unterer Rücken', 'Rumpf'], settings: [],
    steps: [
      'Füße etwas breiter als schulterbreit, die Kettlebell steht ein Stück vor dir.',
      'Mit geradem Rücken in der Hüfte nach vorne beugen und die Kugel mit beiden Händen greifen.',
      'Die Kugel zwischen den Beinen nach hinten schwingen und dann die Hüfte kraftvoll nach vorne strecken.',
      'Die Kugel schwingt bis auf Brusthöhe, die Arme führen nur. Oben Gesäß und Bauch fest anspannen.'
    ],
    mistakes: ['Die Kugel mit den Armen hochheben statt aus der Hüfte.', 'In die Kniebeuge gehen statt in der Hüfte zu beugen.', 'Der Rücken rundet sich.']
  },
  {
    id: 'wall_balls', name: 'Medizinball an die Wand', equipment: 'medizinball', group: 'ganzkoerper', setup: 'Medizinball 3 oder 7 kg, freie Wand',
    muscles: ['Oberschenkel', 'Gesäß', 'Schultern'], settings: [],
    steps: [
      'Etwa einen halben Meter vor der Wand stehen und den Ball vor der Brust halten.',
      'In die Kniebeuge gehen, der Rücken bleibt gerade.',
      'Aus den Beinen aufstehen und den Ball in einer Bewegung hoch an die Wand werfen, etwa drei Meter.',
      'Den Ball fangen, abfedern und direkt in die nächste Kniebeuge gehen.'
    ],
    mistakes: ['Nur aus den Armen werfen.', 'Zu flache Kniebeuge.'],
    safety: 'Vorher prüfen, ob die Wand und der Bereich darüber frei sind.'
  },
  {
    id: 'renegade_rows', name: 'Renegade Rows', equipment: 'kurzhantel', group: 'ruecken', pair: true, perSide: true, setup: 'Zwei Kurzhanteln, am besten sechseckige',
    muscles: ['Rücken', 'Rumpf', 'Schultern'], settings: [],
    steps: [
      'In die Liegestützposition gehen, die Hände an den Kurzhanteln, die Füße etwas breiter als hüftbreit.',
      'Den Körper gerade halten, Bauch und Gesäß fest anspannen.',
      'Eine Hantel zur Hüfte ziehen, ohne dass sich das Becken dreht.',
      'Ablegen und die andere Seite ziehen.'
    ],
    mistakes: ['Das Becken kippt zur Seite.', 'Die Hüfte hängt durch.']
  },
  {
    id: 'burpees', name: 'Burpees', equipment: 'koerper', group: 'ganzkoerper', type: 'bodyweight',
    muscles: ['Ganzer Körper', 'Ausdauer'], settings: [],
    steps: [
      'Aus dem Stand in die Hocke gehen und die Hände vor die Füße setzen.',
      'Die Beine nach hinten in die Liegestützposition springen.',
      'Die Füße zurück zu den Händen springen.',
      'Aufrichten und mit gestreckten Armen nach oben springen.'
    ],
    mistakes: ['Die Hüfte hängt in der Liegestützposition durch.', 'Harte Landung.'],
    tip: 'Leichter geht es ohne Sprung oben und mit einzeln zurückgesetzten Beinen.'
  },
  // ---------- Zirkel: Optionen zum Tauschen ----------
  {
    id: 'mountain_climbers', name: 'Mountain Climbers', equipment: 'koerper', group: 'ganzkoerper', type: 'time',
    muscles: ['Rumpf', 'Schultern', 'Ausdauer'], settings: [],
    steps: [
      'In die Liegestützposition gehen, die Hände unter den Schultern.',
      'Ein Knie zügig Richtung Brust ziehen.',
      'Die Beine im Wechsel tauschen, wie beim Laufen auf der Stelle.',
      'Die Hüfte bleibt tief und der Rücken gerade.'
    ],
    mistakes: ['Der Po geht nach oben.', 'Die Hände stehen nicht unter den Schultern.']
  },
  {
    id: 'hampelmann', name: 'Hampelmann', equipment: 'koerper', group: 'ganzkoerper', type: 'time',
    muscles: ['Ausdauer', 'Beine', 'Schultern'], settings: [],
    steps: [
      'Aufrecht stehen, die Arme hängen seitlich am Körper.',
      'Die Beine grätschen und gleichzeitig die Arme über den Kopf führen.',
      'Zurück in die Ausgangsposition springen.',
      'Locker und gleichmäßig im Takt bleiben.'
    ],
    mistakes: ['Auf den ganzen Füßen landen statt auf den Fußballen.']
  },
  {
    id: 'schattenboxen', name: 'Schattenboxen', equipment: 'koerper', group: 'ganzkoerper', type: 'time',
    muscles: ['Schultern', 'Rumpf', 'Ausdauer'], settings: [],
    steps: [
      'Leichte Schrittstellung, die Hände vor dem Gesicht, die Knie locker.',
      'Schnelle gerade Schläge und Haken in die Luft, links und rechts im Wechsel.',
      'Aus der Hüfte mitdrehen und die Arme nicht ganz durchstrecken.',
      'Nach jedem Schlag die Hand zurück vors Gesicht nehmen und locker auf den Fußballen bleiben.'
    ],
    mistakes: ['Die Arme bei den Schlägen ganz durchstrecken.', 'Die Deckung fallen lassen.']
  },
  {
    id: 'strecksprunge', name: 'Strecksprünge', equipment: 'koerper', group: 'beine', type: 'bodyweight',
    muscles: ['Oberschenkel', 'Gesäß', 'Waden', 'Sprungkraft'], settings: [],
    steps: [
      'Füße schulterbreit, in die halbe Kniebeuge gehen.',
      'Die Arme mitschwingen und explosiv nach oben springen, der Körper streckt sich ganz.',
      'Weich auf den Fußballen landen und direkt in die nächste Kniebeuge abfedern.'
    ],
    mistakes: ['Harte Landung mit gestreckten Beinen.', 'Die Knie fallen nach innen.']
  },
  {
    id: 'step_ups', name: 'Step-ups auf die Box', equipment: 'kurzhantel', group: 'beine', pair: true, perSide: true, setup: 'Sprungbox und zwei Kurzhanteln',
    muscles: ['Oberschenkel', 'Gesäß'], settings: ['Boxhöhe'],
    steps: [
      'Mit einer Kurzhantel in jeder Hand vor der Box stehen.',
      'Einen Fuß ganz auf die Box stellen.',
      'Über das vordere Bein hochdrücken, bis du aufrecht auf der Box stehst.',
      'Kontrolliert zurücksteigen und die Seite wechseln.'
    ],
    mistakes: ['Mit dem hinteren Bein abstoßen.', 'Der Oberkörper kippt nach vorne.']
  },
  {
    id: 'kb_clean_press', name: 'Kettlebell Clean & Press', equipment: 'kettlebell', group: 'schultern', perSide: true, setup: 'Kettlebell, einarmig im Wechsel',
    muscles: ['Schultern', 'Gesäß', 'Rumpf', 'Trizeps'], settings: [],
    steps: [
      'Die Kettlebell steht zwischen den Füßen, mit einer Hand greifen.',
      'Aus der Hüfte in einer fließenden Bewegung an die Schulter holen, die Kugel liegt außen am Unterarm.',
      'Kurz stabilisieren und gerade über den Kopf drücken.',
      'Zurück an die Schulter und nach unten führen. Nach jeder Wiederholung die Seite wechseln.'
    ],
    mistakes: ['Die Kugel schlägt hart auf den Unterarm.', 'Hohlkreuz beim Drücken.']
  },
  {
    id: 'medball_seitwurf', name: 'Seitliche Medizinballwürfe an die Wand', equipment: 'medizinball', group: 'rumpf', perSide: true, setup: 'Medizinball 2 oder 3 kg, freie Wand',
    muscles: ['Seitlicher Bauch', 'Rumpf', 'Schultern'], settings: [],
    steps: [
      'Seitlich zur Wand stehen, etwa einen Meter Abstand, den Ball auf Hüfthöhe halten.',
      'Den Oberkörper von der Wand wegdrehen, die Knie leicht gebeugt.',
      'Aus Hüfte und Rumpf explosiv zurückdrehen und den Ball gegen die Wand werfen.',
      'Fangen, abfedern und weiterwerfen. Nach der Hälfte der Zeit die Seite wechseln.'
    ],
    mistakes: ['Nur aus den Armen werfen.', 'Zu schwerer Ball, hier zählt Tempo.']
  }
];

const BY_ID = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));

export const isExercise = (id) => !!BY_ID[id];

export function exById(id) {
  return BY_ID[id] || { id, name: id, equipment: 'maschine', group: 'brust', muscles: [], settings: [], steps: [], mistakes: [] };
}

export function exType(ex) {
  return ex.type || 'weight';
}

export function exInc(ex, mySettings) {
  const own = mySettings && mySettings[ex.id] && mySettings[ex.id].inc;
  if (own !== undefined && own !== null && own !== '') return Number(own);
  return DEFAULT_INC[ex.equipment] ?? 2.5;
}

export function exSubtitle(ex) {
  return [EQUIPMENT[ex.equipment], ex.setup].filter(Boolean).join(' · ');
}
