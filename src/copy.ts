export const ROUNDS_PER_GAME = 10;

export const copy = {
  title: 'Einer fehlt.',
  introduction: '25 Buchstaben sind da. Einer fehlt.',
  firstHint: 'Tippe den fehlenden Buchstaben.',
  sensoryFeedback: 'Klang und Haptik',
  game: {
    // Mid-Game-Abbruch: führt zur Auswahl zurück, ohne die laufende Partie zu werten.
    abandon: 'Abbrechen',
    abandonLabel: 'Partie abbrechen und zur Auswahl zurückkehren',
  },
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
  leaderboard: {
    title: 'Bestenliste',
    empty: 'Noch keine Einträge in dieser Liste verfügbar.',
    error: 'Bestenliste gerade nicht erreichbar, versuche es später.',
    row: (rank: number, name: string, time: string) =>
      `${rank}. ${name} · ${time}`,
  },
  submit: {
    nameLabel: 'Anzeigename',
    namePlaceholder: 'Wie sollen dich andere sehen?',
    button: 'Eintragen',
    submitting: 'Wird eingetragen …',
    submitted: (rang: number) => `Eingetragen auf Platz ${rang}.`,
    retry: 'Erneut versuchen',
    error422: 'Eintrag nicht möglich. Bitte Name und Anordnung prüfen.',
    errorNetwork: 'Eintrag fehlgeschlagen. Bitte später erneut versuchen.',
    errorOffline: 'Du bist offline. Der Eintrag wird nicht gespeichert.',
  },
} as const;
