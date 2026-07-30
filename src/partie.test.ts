import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createPartie, type Partie, type PartieOptions, type PartieResultat} from './partie.ts';
import type {RundeTimer} from './runde-timer.ts';

const alphabet = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];

type TimerCalls = Array<'startRound' | 'stopRound' | 'pause' | 'resume'>;

class RecordingTimer implements RundeTimer {
  readonly calls: TimerCalls = [];
  private ms = 0;
  startRound(): void {
    this.calls.push('startRound');
  }
  stopRound(): void {
    this.calls.push('stopRound');
  }
  pause(): void {
    this.calls.push('pause');
  }
  resume(): void {
    this.calls.push('resume');
  }
  insgesamtMs(): number {
    return this.ms;
  }
  setFixedMs(value: number): void {
    this.ms = value;
  }
}

function makePartie(overrides: Partial<PartieOptions> = {}): {
  partie: Partie;
  timer: RecordingTimer;
} {
  const timer = new RecordingTimer();
  const fehlendeBuchstaben = (overrides.fehlendeBuchstaben as readonly string[] | undefined) ?? alphabet.slice(0, 10);
  const opts: PartieOptions = {
    anordnung: 'alphabetical',
    fehlendeBuchstaben,
    vorherigeBestzeitMs: undefined,
    timer,
    alphabet,
    random: () => 0,
    ...overrides,
  };
  // ponytail: Timer kommt aus `overrides` oder RecordingTimer — bewusst nur eine Quelle.
  return {partie: createPartie(opts), timer};
}

function finished(result: PartieResultat): Extract<PartieResultat, {phase: 'finished'}> {
  assert.equal(result.phase, 'finished');
  return result as Extract<PartieResultat, {phase: 'finished'}>;
}

test('alphabetische Anordnung lässt das Raster alphabetisch und ohne fehlenden Buchstaben', () => {
  const {partie} = makePartie({fehlendeBuchstaben: ['A']});
  const z = partie.zustand();
  assert.deepEqual(z.rasterBuchstaben, alphabet.filter((l) => l !== 'A'));
  assert.equal(z.rasterBuchstaben?.length, 25);
  assert.equal(z.fehlenderBuchstabe, 'A');
});

test('gemischte Anordnung ruft random für jedes Tauschpaar auf und liefert alle 25 Buchstaben', () => {
  let randomCalls = 0;
  const {partie} = makePartie({
    anordnung: 'mixed',
    fehlendeBuchstaben: ['M'],
    random: () => {
      randomCalls += 1;
      return 0;
    },
  });
  const grid = partie.zustand().rasterBuchstaben!;
  assert.equal(grid.length, 25);
  assert.deepEqual([...grid].sort(), alphabet.filter((l) => l !== 'M').sort());
  assert.ok(randomCalls >= 24, `Erwartete ≥24 Fisher-Yates-Aufrufe, sah ${randomCalls}`);
});

test('fehlversuche zählen ohne Phasenwechsel', () => {
  const {partie} = makePartie({fehlendeBuchstaben: ['A']});
  const r = partie.step({art: 'wrongAnswer', buchstabe: 'B'});
  assert.equal(r.phase, 'playing');
  assert.equal((r as Extract<PartieResultat, {phase: 'playing'}>).feedback, 'wrong');
  assert.equal(partie.zustand().fehlversuche, 1);
  assert.equal(partie.zustand().fehlenderBuchstabe, 'A');
});

test('richtige Antwort wechselt in celebrating und stoppt den Timer', () => {
  const {partie, timer} = makePartie({fehlendeBuchstaben: ['A']});
  const r = partie.step({art: 'correctAnswer', buchstabe: 'A'});
  assert.equal(r.phase, 'celebrating');
  assert.equal((r as Extract<PartieResultat, {phase: 'celebrating'}>).fehlenderBuchstabe, 'A');
  assert.deepEqual(timer.calls, ['stopRound']);
});

test('revealedSolution wechselt in celebrating, stoppt den Timer und zählt Auflösung', () => {
  const {partie, timer} = makePartie({fehlendeBuchstaben: ['A']});
  const r = partie.step({art: 'revealedSolution', buchstabe: 'A'});
  assert.equal(r.phase, 'celebrating');
  assert.equal(partie.zustand().aufloesungen, 1);
  assert.deepEqual(timer.calls, ['stopRound']);
});

test('celebrateDone fortschreitet in die nächste Runde und startet den Timer neu', () => {
  const {partie, timer} = makePartie({fehlendeBuchstaben: ['A', 'B']});
  partie.step({art: 'correctAnswer', buchstabe: 'A'});
  const done = partie.step({art: 'celebrateDone'});
  assert.equal(done.phase, 'playing');
  const z = partie.zustand();
  assert.equal(z.runde, 2);
  assert.equal(z.fehlenderBuchstabe, 'B');
  assert.deepEqual(z.rasterBuchstaben?.slice().sort(), alphabet.filter((l) => l !== 'B').sort());
  assert.deepEqual(timer.calls, ['stopRound', 'startRound']);
});

test('eine fehlerfreie Partie nach zehn Runden ist rekordfähig und setzt neue Bestzeit', () => {
  const fehlendeBuchstaben = alphabet.slice(0, 10);
  const {partie, timer} = makePartie({fehlendeBuchstaben});
  timer.setFixedMs(12345);
  let last: PartieResultat = {} as PartieResultat;
  for (let i = 0; i < 10; i += 1) {
    partie.step({art: 'correctAnswer', buchstabe: fehlendeBuchstaben[i]!});
    last = partie.step({art: 'celebrateDone'});
  }
  const f = finished(last);
  assert.equal(f.rekordFaehig, true);
  assert.equal(f.neueBestzeit, 12345);
  assert.equal(f.partSuchzeitMs, 12345);
  const z = partie.zustand();
  assert.equal(z.phase, 'finished');
  assert.equal(z.fehlenderBuchstabe, undefined);
  assert.equal(z.rasterBuchstaben, undefined);
});

test('eine Partie mit nur Fehlversuchen ist nicht rekordfähig und setzt keine Bestzeit', () => {
  const fehlendeBuchstaben = alphabet.slice(0, 10);
  const {partie, timer} = makePartie({fehlendeBuchstaben, vorherigeBestzeitMs: 1000});
  timer.setFixedMs(2000);
  let last: PartieResultat = {} as PartieResultat;
  for (let i = 0; i < 10; i += 1) {
    partie.step({art: 'wrongAnswer', buchstabe: 'Z'});
    partie.step({art: 'correctAnswer', buchstabe: fehlendeBuchstaben[i]!});
    last = partie.step({art: 'celebrateDone'});
  }
  const f = finished(last);
  assert.equal(f.rekordFaehig, false);
  assert.equal(f.neueBestzeit, undefined);
});

test('eine Auflösung innerhalb der Partie disqualifiziert die Bestzeit', () => {
  const fehlendeBuchstaben = alphabet.slice(0, 10);
  const {partie} = makePartie({fehlendeBuchstaben});
  let last: PartieResultat = {} as PartieResultat;
  for (let i = 0; i < 10; i += 1) {
    const useSolution = i === 3;
    if (useSolution) {
      partie.step({art: 'revealedSolution', buchstabe: fehlendeBuchstaben[i]!});
    } else {
      partie.step({art: 'correctAnswer', buchstabe: fehlendeBuchstaben[i]!});
    }
    last = partie.step({art: 'celebrateDone'});
  }
  const f = finished(last);
  assert.equal(f.rekordFaehig, false);
  assert.equal(partie.zustand().aufloesungen, 1);
});

test('rekordfähige Zeit wird nur gesetzt, wenn sie unter der vorherigen Bestzeit liegt', () => {
  const fehlendeBuchstaben = alphabet.slice(0, 10);
  const {partie, timer} = makePartie({fehlendeBuchstaben, vorherigeBestzeitMs: 5000});
  timer.setFixedMs(6000);
  let last: PartieResultat = {} as PartieResultat;
  for (let i = 0; i < 10; i += 1) {
    partie.step({art: 'correctAnswer', buchstabe: fehlendeBuchstaben[i]!});
    last = partie.step({art: 'celebrateDone'});
  }
  const f = finished(last);
  assert.equal(f.rekordFaehig, true);
  assert.equal(f.neueBestzeit, undefined);
});

test('bessere Zeit als vorherige Bestzeit setzt neue Bestzeit exakt gleich der PartSuchzeit', () => {
  const fehlendeBuchstaben = alphabet.slice(0, 10);
  const {partie, timer} = makePartie({fehlendeBuchstaben, vorherigeBestzeitMs: 9999});
  timer.setFixedMs(1234);
  let last: PartieResultat = {} as PartieResultat;
  for (let i = 0; i < 10; i += 1) {
    partie.step({art: 'correctAnswer', buchstabe: fehlendeBuchstaben[i]!});
    last = partie.step({art: 'celebrateDone'});
  }
  const f = finished(last);
  assert.equal(f.neueBestzeit, 1234);
});

test('snapshot behält eine funktionierende 1-basierte Rundenanzeige', () => {
  const {partie} = makePartie({fehlendeBuchstaben: ['A', 'B', 'C']});
  assert.equal(partie.zustand().runde, 1);
  partie.step({art: 'correctAnswer', buchstabe: 'A'});
  partie.step({art: 'celebrateDone'});
  assert.equal(partie.zustand().runde, 2);
  partie.step({art: 'correctAnswer', buchstabe: 'B'});
  partie.step({art: 'celebrateDone'});
  assert.equal(partie.zustand().runde, 3);
});
