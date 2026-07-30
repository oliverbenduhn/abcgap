import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRundeTimer, type RundeTimerClock} from './runde-timer.ts';

function virtualClock(): {clock: RundeTimerClock; advance: (ms: number) => void} {
  let now = 0;
  return {
    clock: () => now,
    advance: (ms) => {
      now += ms;
    },
  };
}

test('akkumuliert aktive Zeit einer einzelnen Runde', () => {
  const {clock, advance} = virtualClock();
  const t = createRundeTimer({clock});
  t.startRound();
  advance(1000);
  assert.equal(t.insgesamtMs(), 1000);
  t.stopRound();
  assert.equal(t.insgesamtMs(), 1000, 'Stop friert den Endwert');
  advance(9999);
  assert.equal(t.insgesamtMs(), 1000, 'Kein Wachstum nach stop');
});

test('pause friert die laufende Scheibe ein', () => {
  const {clock, advance} = virtualClock();
  const t = createRundeTimer({clock});
  t.startRound();
  advance(1000);
  t.pause();
  advance(5000);
  assert.equal(t.insgesamtMs(), 1000, 'Pause-Zeit zählt nicht');
  t.resume();
  advance(2000);
  assert.equal(t.insgesamtMs(), 3000, 'Nach resume weiter akkumuliert');
});

test('pause und resume sind idempotent', () => {
  const {clock, advance} = virtualClock();
  const t = createRundeTimer({clock});
  t.startRound();
  advance(500);
  t.pause();
  t.pause();
  advance(2000);
  assert.equal(t.insgesamtMs(), 500);
  t.resume();
  t.resume();
  advance(1000);
  assert.equal(t.insgesamtMs(), 1500, 'Doppel-resume adds nicht');
});

test('pause vor startRound ist ein no-op', () => {
  const {clock} = virtualClock();
  const t = createRundeTimer({clock});
  t.pause();
  t.resume();
  assert.equal(t.insgesamtMs(), 0);
});

test('stopRound summiert die aktive Runde aufs Insgesamt und resettet für die nächste', () => {
  const {clock, advance} = virtualClock();
  const t = createRundeTimer({clock});
  t.startRound();
  advance(1500);
  t.stopRound();
  assert.equal(t.insgesamtMs(), 1500);
  t.startRound();
  advance(500);
  assert.equal(t.insgesamtMs(), 2000, 'Neue Runde addiert, ohne alte zu resetten');
  t.stopRound();
  assert.equal(t.insgesamtMs(), 2000);
});

test('pause und resume nach stopRound bleiben no-ops', () => {
  const {clock, advance} = virtualClock();
  const t = createRundeTimer({clock});
  t.startRound();
  advance(1000);
  t.stopRound();
  t.pause();
  t.resume();
  t.stopRound();
  advance(5000);
  assert.equal(t.insgesamtMs(), 1000);
});

test('zwei unabhängige Timer-Instanzen teilen keinen Zustand', () => {
  const {clock, advance} = virtualClock();
  const a = createRundeTimer({clock});
  const b = createRundeTimer({clock});
  a.startRound();
  advance(2000);
  assert.equal(a.insgesamtMs(), 2000);
  assert.equal(b.insgesamtMs(), 0);
});

test('genaue Zeit am Rundenübergang zählt zur ersten Runde', () => {
  const {clock, advance} = virtualClock();
  const t = createRundeTimer({clock});
  t.startRound();
  advance(999);
  t.stopRound();
  t.startRound();
  advance(1);
  assert.equal(t.insgesamtMs(), 1000, 'Off-by-one-Grenze fällt zugunsten der ersten Runde');
});
