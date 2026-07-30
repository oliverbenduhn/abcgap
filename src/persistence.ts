// localGameStorage: alle `localStorage`-Zugriffe des Spiels an einer Stelle.
// KEY-Konstante + symmetrische read/write für jeden persistierten Wert.
// ASCII-Werte für Booleans (localStorage hält nur Strings), JSON für strukturierte.
type Arrangement = 'alphabetical' | 'mixed';
type BestTimes = Partial<Record<Arrangement, number>>;

const KEY = {
  bestTimes: 'einer-fehlt:best-times',
  sensory: 'einer-fehlt:sensory-feedback',
} as const;

function readBestTimes(): BestTimes {
  try {
    return JSON.parse(localStorage.getItem(KEY.bestTimes) ?? '{}') as BestTimes;
  } catch {
    return {};
  }
}

function writeBestTimes(times: BestTimes): void {
  localStorage.setItem(KEY.bestTimes, JSON.stringify(times));
}

function readSensory(): boolean {
  return localStorage.getItem(KEY.sensory) !== 'false';
}

function writeSensory(enabled: boolean): void {
  localStorage.setItem(KEY.sensory, String(enabled));
}

export const localGameStorage = {
  bestTimes: {read: readBestTimes, write: writeBestTimes},
  sensory: {read: readSensory, write: writeSensory},
  keys: KEY,
} as const;

// ponytail: Kein Interface, kein zweiter Adapter — wenn Tests das später
// gegen ein Double laufen lassen, wird eine Interface-Trennung gezogen.
// Bis dahin: einfach.
