import {test, beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {localGameStorage} from './persistence.ts';

function freshStorage(): Storage {
  const store = new Map<string, string>();
  const fake = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(k: string) {
      return store.has(k) ? store.get(k)! : null;
    },
    key(i: number) {
      return Array.from(store.keys())[i] ?? null;
    },
    removeItem(k: string) {
      store.delete(k);
    },
    setItem(k: string, v: string) {
      store.set(k, String(v));
    },
  };
  return fake as unknown as Storage;
}

beforeEach(() => {
  (globalThis as {localStorage?: Storage}).localStorage = freshStorage();
});

test('bestTimes.read liefert {} bei leerem Storage', () => {
  assert.deepEqual(localGameStorage.bestTimes.read(), {});
});

test('bestTimes roundtrippt beide Anordnungen', () => {
  localGameStorage.bestTimes.write({alphabetical: 1234, mixed: 5678});
  assert.deepEqual(localGameStorage.bestTimes.read(), {alphabetical: 1234, mixed: 5678});
});

test('bestTimes toleriert kaputtes JSON mit Fallback {}', () => {
  localStorage.setItem(localGameStorage.keys.bestTimes, '{nicht json');
  assert.deepEqual(localGameStorage.bestTimes.read(), {});
});

test('sensory.read ist true by default', () => {
  assert.equal(localGameStorage.sensory.read(), true);
});

test('sensory roundtrip respektiert false', () => {
  localGameStorage.sensory.write(false);
  assert.equal(localGameStorage.sensory.read(), false);
  localGameStorage.sensory.write(true);
  assert.equal(localGameStorage.sensory.read(), true);
});

test('sensory.read behandelt jeden Wert ≠ "false" als aktiviert', () => {
  localStorage.setItem(localGameStorage.keys.sensory, 'garbage');
  assert.equal(localGameStorage.sensory.read(), true);
  localStorage.setItem(localGameStorage.keys.sensory, '');
  assert.equal(localGameStorage.sensory.read(), true);
});
