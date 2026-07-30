// Partie-Modul: reine Transition-Logik für eine Folge von `ROUNDS_PER_GAME` Runden.
// Phasen, die hier leben: 'playing' | 'celebrating' | 'finished'.
// Pause ('paused') und Vorauswahl ('selection') bleiben in App — die Partie
// versteht nur Spieler-Inputs (richtige Antwort, Fehlversuch, Auflösung).
//
// Timer lebt außen: App erzeugt ihn, ruft `rundeTimer.startRound()` zum
// Partie-Start, und das Partie-Modul ruft nur stopRound/startRound an den
// passenden Stellen. Keine zweite Source-of-Truth für die Suchzeit.
import type {RundeTimer} from './runde-timer';

export type Arrangement = 'alphabetical' | 'mixed';
export type PartiePhase = 'playing' | 'celebrating' | 'finished';

export type PartieEvent =
  | {art: 'wrongAnswer'; buchstabe: string}
  | {art: 'correctAnswer'; buchstabe: string}
  | {art: 'revealedSolution'; buchstabe: string}
  | {art: 'celebrateDone'};

export type PartieZustand = {
  phase: PartiePhase;
  anordnung: Arrangement;
  runde: number;             // 1-basiert für Anzeige (1..ROUNDS_PER_GAME)
  fehlendeBuchstaben: readonly string[];
  fehlversuche: number;
  aufloesungen: number;
  fehlenderBuchstabe: string | undefined;  // undefined in finished
  rasterBuchstaben: string[] | undefined;   // undefined in finished
};

export type PartieResultat =
  | {phase: 'playing'; feedback: 'wrong' | 'correct'; zustand: PartieZustand}
  | {phase: 'celebrating'; fehlenderBuchstabe: string; zustand: PartieZustand}
  | {phase: 'finished'; partSuchzeitMs: number; rekordFaehig: boolean; neueBestzeit: number | undefined; zustand: PartieZustand};

export type PartieOptions = {
  anordnung: Arrangement;
  fehlendeBuchstaben: readonly string[];
  vorherigeBestzeitMs?: number;
  timer: RundeTimer;
  alphabet: readonly string[];
  random: () => number;
};

export type Partie = {
  zustand(): PartieZustand;
  step(event: PartieEvent): PartieResultat;
};

function shuffleMit<T>(items: readonly T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

function rasterFuer(fehlenderBuchstabe: string, anordnung: Arrangement, alphabet: readonly string[], random: () => number): string[] {
  const sichtbar = alphabet.filter((l) => l !== fehlenderBuchstabe);
  return anordnung === 'mixed' ? shuffleMit(sichtbar, random) : sichtbar;
}

export function createPartie(opts: PartieOptions): Partie {
  const {anordnung, fehlendeBuchstaben, vorherigeBestzeitMs, timer, alphabet, random} = opts;
  let runde = 0;
  let fehlversuche = 0;
  let aufloesungen = 0;
  let fehlenderBuchstabe: string | undefined = fehlendeBuchstaben[0];
  let rasterBuchstaben: string[] | undefined = fehlenderBuchstabe
    ? rasterFuer(fehlenderBuchstabe, anordnung, alphabet, random)
    : undefined;

  function snapshot(phase: PartiePhase): PartieZustand {
    return {
      phase,
      anordnung,
      runde: runde + 1,
      fehlendeBuchstaben,
      fehlversuche,
      aufloesungen,
      fehlenderBuchstabe: phase === 'finished' ? undefined : fehlenderBuchstabe,
      rasterBuchstaben: phase === 'finished' ? undefined : rasterBuchstaben,
    };
  }

  function step(event: PartieEvent): PartieResultat {
    if (event.art === 'wrongAnswer') {
      fehlversuche += 1;
      return {phase: 'playing', feedback: 'wrong', zustand: snapshot('playing')};
    }
    if (event.art === 'correctAnswer') {
      timer.stopRound();
      return {phase: 'celebrating', fehlenderBuchstabe: fehlenderBuchstabe!, zustand: snapshot('celebrating')};
    }
    if (event.art === 'revealedSolution') {
      timer.stopRound();
      aufloesungen += 1;
      return {phase: 'celebrating', fehlenderBuchstabe: fehlenderBuchstabe!, zustand: snapshot('celebrating')};
    }
    // celebrateDone: nächste Runde, oder Partie zu Ende.
    runde += 1;
    const naechster = fehlendeBuchstaben[runde];
    if (naechster !== undefined) {
      timer.startRound();
      fehlenderBuchstabe = naechster;
      rasterBuchstaben = rasterFuer(naechster, anordnung, alphabet, random);
      return {phase: 'playing', feedback: 'correct', zustand: snapshot('playing')};
    }
    // Partie beendet.
    const partSuchzeitMs = timer.insgesamtMs();
    const rekordFaehig = fehlversuche === 0 && aufloesungen === 0;
    fehlenderBuchstabe = undefined;
    rasterBuchstaben = undefined;
    const neueBestzeit =
      rekordFaehig && (vorherigeBestzeitMs === undefined || partSuchzeitMs < vorherigeBestzeitMs)
        ? partSuchzeitMs
        : undefined;
    return {phase: 'finished', partSuchzeitMs, rekordFaehig, neueBestzeit, zustand: snapshot('finished')};
  }

  function aktuellerZustand(): PartieZustand {
    return snapshot(rasterBuchstaben === undefined ? 'finished' : 'playing');
  }

  return {
    zustand: aktuellerZustand,
    step,
  };
}
// ponytail: Synchrones Modell ohne setTimeout — die 800ms-Belohnung lebt in App.
// Wenn künftig Timer-getriebene Autoübergänge gewünscht sind: 'celebrateDone'
// wird dann von einem Pending-Set-Timer injiziert.
