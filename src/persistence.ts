// localGameStorage: alle `localStorage`-Zugriffe des Spiels an einer Stelle.
// KEY-Konstante + symmetrische read/write für jeden persistierten Wert.
// ASCII-Werte für Booleans (localStorage hält nur Strings).
const KEY = {
  sensory: 'einer-fehlt:sensory-feedback',
} as const;

function readSensory(): boolean {
  return localStorage.getItem(KEY.sensory) !== 'false';
}

function writeSensory(enabled: boolean): void {
  localStorage.setItem(KEY.sensory, String(enabled));
}

export const localGameStorage = {
  sensory: {read: readSensory, write: writeSensory},
  keys: KEY,
} as const;
