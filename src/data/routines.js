// Aufwärmen (vor dem Training) und Dehnen (danach), passend zum Trainingstag.
// amount: Anzeige; seconds: falls die Übung auf Zeit läuft

const W = {
  armkreisen: { name: 'Armkreisen vor und zurück', amount: '30 s', seconds: 30, hint: 'Große Kreise, erst vorwärts, dann rückwärts.' },
  pullAparts: { name: 'Band-Pull-Aparts', amount: '15 Wdh.', hint: 'Band vor der Brust auseinanderziehen, Schulterblätter zusammen.' },
  dislocates: { name: 'Schulterkreisen mit Band', amount: '10 Wdh.', hint: 'Band weit greifen, Arme gestreckt über den Kopf nach hinten führen.' },
  liegestuetze: { name: 'Liegestütze, langsam', amount: '10 Wdh.', hint: 'Ruhig und sauber, nicht bis zur Erschöpfung.' },
  rotation: { name: 'Brustkorb-Rotation', amount: '8 je Seite', hint: 'Im Vierfüßlerstand eine Hand hinter den Kopf und den Ellbogen zur Decke drehen.' },
  scapula: { name: 'Schulterblatt-Züge an der Stange', amount: '10 Wdh.', hint: 'Im Hang nur die Schulterblätter nach unten ziehen, Arme bleiben gestreckt.' },
  katzeKuh: { name: 'Katze-Kuh', amount: '10 Wdh.', hint: 'Im Vierfüßlerstand den Rücken abwechselnd rund machen und durchhängen lassen.' },
  hampelmann: { name: 'Hampelmann', amount: '60 s', seconds: 60, hint: 'Locker und gleichmäßig, um warm zu werden.' },
  kniebeugen: { name: 'Kniebeugen ohne Gewicht', amount: '15 Wdh.', hint: 'Tief und kontrolliert, Fersen bleiben am Boden.' },
  ausfall: { name: 'Ausfallschritte im Wechsel', amount: '8 je Seite', hint: 'Große Schritte, aufrechter Oberkörper.' },
  hueftkreisen: { name: 'Hüftkreisen', amount: '10 je Richtung', hint: 'Hände in die Hüfte, große Kreise.' },
  beinpendel: { name: 'Beinpendel', amount: '10 je Bein', hint: 'An der Wand abstützen und das Bein locker vor und zurück schwingen.' },
  bruecke: { name: 'Beckenheben', amount: '15 Wdh.', hint: 'Auf dem Rücken, Füße aufgestellt, Hüfte hoch und Gesäß anspannen.' }
};

export const WARMUPS = {
  push: [W.armkreisen, W.pullAparts, W.dislocates, W.liegestuetze, W.rotation],
  pull: [W.armkreisen, W.pullAparts, W.scapula, W.katzeKuh, W.rotation],
  beine: [W.hampelmann, W.kniebeugen, W.ausfall, W.hueftkreisen, W.beinpendel, W.bruecke],
  ganzkoerper: [W.hampelmann, W.armkreisen, W.kniebeugen, W.pullAparts, W.ausfall, W.liegestuetze],
  oberkoerper: [W.armkreisen, W.pullAparts, W.dislocates, W.scapula, W.liegestuetze],
  unterkoerper: [W.hampelmann, W.kniebeugen, W.ausfall, W.hueftkreisen, W.bruecke]
};

const S = {
  brust: { name: 'Brust an der Wand', amount: '30 s je Seite', seconds: 30, sides: 2, hint: 'Unterarm an die Wand, Körper langsam wegdrehen.' },
  schulter: { name: 'Schulter über Kreuz', amount: '30 s je Seite', seconds: 30, sides: 2, hint: 'Arm vor der Brust zur anderen Seite ziehen.' },
  trizeps: { name: 'Trizeps hinter dem Kopf', amount: '30 s je Seite', seconds: 30, sides: 2, hint: 'Ellbogen hinter dem Kopf mit der anderen Hand nach unten ziehen.' },
  bandBrust: { name: 'Brustkorb öffnen mit Band', amount: '10 Wdh.', hint: 'Band weit greifen und mit gestreckten Armen hinter den Körper führen.' },
  haengen: { name: 'Locker hängen an der Stange', amount: '30 s', seconds: 30, hint: 'Schultern locker lassen und den Rücken lang werden lassen.' },
  kind: { name: 'Kindhaltung, Arme nach vorne', amount: '45 s', seconds: 45, hint: 'Gesäß zu den Fersen, Arme weit nach vorne schieben.' },
  bizeps: { name: 'Bizeps an der Wand', amount: '30 s je Seite', seconds: 30, sides: 2, hint: 'Handfläche auf Schulterhöhe an die Wand, Körper wegdrehen.' },
  nacken: { name: 'Nacken seitlich', amount: '20 s je Seite', seconds: 20, sides: 2, hint: 'Ohr Richtung Schulter, die andere Schulter sinkt nach unten.' },
  quad: { name: 'Oberschenkel vorne im Stehen', amount: '30 s je Seite', seconds: 30, sides: 2, hint: 'Ferse zum Gesäß ziehen, Knie zeigen nach unten.' },
  beinbeuger: { name: 'Beinbeuger im Sitzen', amount: '30 s je Seite', seconds: 30, sides: 2, hint: 'Ein Bein gestreckt, mit geradem Rücken nach vorne lehnen.' },
  gesaess: { name: 'Gesäß über Kreuz', amount: '30 s je Seite', seconds: 30, sides: 2, hint: 'Auf dem Rücken einen Knöchel aufs andere Knie legen und das Bein heranziehen.' },
  waden: { name: 'Waden an der Wand', amount: '30 s je Seite', seconds: 30, sides: 2, hint: 'Hinteres Bein gestreckt, Ferse bleibt am Boden.' },
  hueftbeuger: { name: 'Hüftbeuger im Ausfallschritt', amount: '30 s je Seite', seconds: 30, sides: 2, hint: 'Hinteres Knie am Boden, Hüfte nach vorne schieben.' }
};

export const STRETCHES = {
  push: [S.brust, S.schulter, S.trizeps, S.bandBrust],
  pull: [S.haengen, S.kind, S.bizeps, S.nacken],
  beine: [S.quad, S.beinbeuger, S.gesaess, S.waden, S.hueftbeuger],
  ganzkoerper: [S.brust, S.kind, S.quad, S.beinbeuger, S.gesaess],
  oberkoerper: [S.brust, S.schulter, S.haengen, S.trizeps, S.bizeps],
  unterkoerper: [S.quad, S.beinbeuger, S.gesaess, S.waden, S.hueftbeuger]
};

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
