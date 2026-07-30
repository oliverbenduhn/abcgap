import {test} from 'node:test';
import assert from 'node:assert/strict';
import {shuffle} from './shuffle.ts';

test('random: () => 0 liefert eine deterministische Permutation', () => {
  assert.deepEqual(shuffle([1, 2, 3, 4, 5], () => 0), [2, 3, 4, 5, 1]);
});

test('behält alle Elemente und die Länge', () => {
  const input = ['A', 'B', 'C', 'D', 'E'];
  let calls = 0;
  const random = () => {
    calls += 1;
    return Math.random();
  };
  const result = shuffle(input, random);
  assert.equal(result.length, input.length);
  assert.deepEqual([...result].sort(), [...input].sort());
  assert.ok(calls >= input.length - 1, `Erwartete ≥${input.length - 1} Fisher-Yates-Aufrufe, sah ${calls}`);
});

test('leere Liste bleibt leer', () => {
  assert.deepEqual(shuffle([], () => 0), []);
});

test('mutiert die Eingabe nicht', () => {
  const input = [1, 2, 3];
  shuffle(input, () => 0.9);
  assert.deepEqual(input, [1, 2, 3]);
});
