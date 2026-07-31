export const ROUNDS_PER_GAME = 10;

export const copy = {
  title: 'Einer fehlt.',
  introduction: '25 Buchstaben sind da. Einer fehlt.',
  firstHint: 'Tippe den fehlenden Buchstaben.',
  sensoryFeedback: 'Klang und Haptik',
  legal: {
    imprint: {
      label: 'Impressum',
      href: 'https://legal.benduhn.de/impressum/',
    },
    privacy: {
      label: 'Datenschutzhinweise',
      href: 'https://legal.benduhn.de/datenschutz/',
    },
    newTabLabel: '(öffnet in neuem Tab)',
  },
  arrangements: {
    alphabetical: 'Alphabetisch',
    mixed: 'Gemischt',
  },
  pause: {
    title: 'Pausiert',
    description: 'Das Raster bleibt verdeckt, bis du bereit bist.',
    continue: 'Weiter',
  },
  result: {
    title: 'Partie geschafft.',
    failedAttempts: (count: number) => `Fehlversuche: ${count}`,
    revelations: (count: number) => `Auflösungen: ${count}`,
    searchTime: (time: string) => `Suchzeit: ${time}`,
    newBest: 'Neue Bestzeit!',
    notEligible: 'Nicht rekordfähig.',
    repeat: 'Wiederholen',
    switchArrangement: 'Anordnung wechseln',
  },
  round: (arrangement: string, current: number) =>
    `${arrangement} · Runde ${current} von ${ROUNDS_PER_GAME}`,
  gridLabel: 'Buchstabenraster',
  answer: {
    label: 'Welcher Buchstabe fehlt?',
    placeholder: 'Buchstabe eingeben',
    reveal: 'Lösung zeigen',
    wrong: (letter: string) => `${letter} ist da.`,
    correct: (letter: string) => `${letter} gefunden!`,
    revealed: (letter: string) => `${letter} hat gefehlt.`,
    reward: (letter: string) => `Gefunden: ${letter}`,
  },
  bestTime: (arrangement: string, time: string) =>
    `Bestzeit ${arrangement}: ${time}`,
  leaderboard: {
    title: 'Bestenliste',
    empty: 'Noch keine Einträge. Spiel eine fehlerfreie Partie und trag dich ein.',
    row: (rank: number, name: string, time: string) =>
      `${rank}. ${name} · ${time}`,
  },
} as const;
