// Anderer Sport neben dem Training im Studio. Zählt mit seiner Dauer in die aktive Zeit.
export const SPORTS = [
  { id: 'laufen', name: 'Laufen' },
  { id: 'spazieren', name: 'Spazieren' },
  { id: 'padel', name: 'Padel' },
  { id: 'radfahren', name: 'Radfahren' },
  { id: 'schwimmen', name: 'Schwimmen' },
  { id: 'pilates', name: 'Pilates' },
  { id: 'bouldern', name: 'Bouldern' },
  { id: 'sonstiges', name: 'Sonstiges' }
];
export const sportName = (entry) => entry.name || SPORTS.find((s) => s.id === entry.sport)?.name || 'Sport';
