// Runde-Timer: akkumuliert Suchzeit pro Runde und summiert aufs Insgesamt.
// Phasen-unwissend — der Caller entscheidet, wann startRound/pause/resume/stopRound
// aufgerufen wird. pause/resume sind idempotent.

export type RundeTimerClock = () => number; // injizierbar (Tests)

export type RundeTimer = {
  startRound(): void;
  pause(): void;
  resume(): void;
  stopRound(): void; // summiert die aktuelle Runde aufs Insgesamt
  insgesamtMs(): number;
};

export function createRundeTimer({clock}: {clock: RundeTimerClock}): RundeTimer {
  let letzteStartMs = 0;
  let aktuelleRundeMs = 0;
  let insgesamtMs = 0;
  let istAktiv = false;
  let istPausiert = false;

  function laufendeScheibeMs(): number {
    return istAktiv && !istPausiert ? clock() - letzteStartMs : 0;
  }

  return {
    startRound() {
      letzteStartMs = clock();
      aktuelleRundeMs = 0;
      istAktiv = true;
      istPausiert = false;
    },
    pause() {
      if (!istAktiv || istPausiert) return; // idempotent
      aktuelleRundeMs += laufendeScheibeMs();
      istPausiert = true;
    },
    resume() {
      if (!istAktiv || !istPausiert) return; // idempotent
      letzteStartMs = clock();
      istPausiert = false;
    },
    stopRound() {
      if (!istAktiv) return;
      aktuelleRundeMs += laufendeScheibeMs();
      insgesamtMs += aktuelleRundeMs;
      aktuelleRundeMs = 0;
      istAktiv = false;
      istPausiert = false;
    },
    insgesamtMs() {
      return insgesamtMs + aktuelleRundeMs + laufendeScheibeMs();
    },
  };
}

// ponytail: Monouhr-Annahme; reicht für ein einzelnes in-Memory-Spiel, das nicht
// auf eine andere Wand springt. Bei verteilten Quellen oder Spiel-Pausen über
// Mitternacht hinaus: cumulative Clock mit Epoch-Anker einsetzen.

if (import.meta.main) {
  // Self-Check via `node --experimental-strip-types src/runde-timer.ts`.
  // Clock ist nicht-zustandsbehaftet, damit Test-Aufrufer keine ungewollten Reads erzeugen.
  let virtualNow = 0;
  const clock = () => virtualNow;
  const eq = (actual: number, expected: number, label: string) => {
    if (actual !== expected) {
      throw new Error(`runde-timer self-check failed: ${label}: ${actual} !== ${expected}`);
    }
  };

  const r = createRundeTimer({clock});
  r.startRound();
  virtualNow = 1000;
  eq(r.insgesamtMs(), 1000, 'nach 1s aktiv');
  r.pause();
  eq(r.insgesamtMs(), 1000, 'freeze nach 1s');
  r.pause(); // idempotent
  eq(r.insgesamtMs(), 1000, 'pause idempotent');
  virtualNow = 5000;
  r.resume();
  eq(r.insgesamtMs(), 1000, 'Pause-Zeit zählt nicht');
  r.resume(); // idempotent
  eq(r.insgesamtMs(), 1000, 'resume idempotent');
  virtualNow = 6000;
  r.stopRound();
  eq(r.insgesamtMs(), 2000, 'Runde total 2s');
  r.pause();
  r.resume();
  r.stopRound(); // No-ops nach stop
  eq(r.insgesamtMs(), 2000, 'no-op nach stop');

  virtualNow = 6000;
  const r2 = createRundeTimer({clock});
  r2.startRound();
  virtualNow = 8000;
  r2.stopRound();
  eq(r2.insgesamtMs(), 2000, 'zweite Instanz');

  console.log('runde-timer self-check ok');
}
