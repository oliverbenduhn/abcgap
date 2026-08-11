// Kontrakttests gegen die echte FastAPI-Instanz aus playwright.api.config.ts.
// Testen das Backend unabhängig vom Frontend — nur HTTP + sqlite-Reset pro Test.
import {test, expect, request} from '@playwright/test';
import {execFileSync} from 'node:child_process';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(__dirname, '..');
const TEST_DB = join(repoRoot, 'backend', 'state', 'scores.test.db');

const BASE = 'http://127.0.0.1:2628';

function resetDb() {
  // Der Server hält für die gesamte Testlaufzeit eine offene sqlite3.Connection
  // (eine Connection pro Prozess, siehe backend/app.py:_connect). Würden wir
  // die Datei stattdessen löschen (unlink), bliebe die offene Connection am
  // verwaisten Inode hängen und würde weiter dort schreiben/lesen — die Tabelle
  // scheint dann nie leer. Ein DELETE über eine zweite Connection auf denselben
  // Pfad respektiert WAL-Locking korrekt und trifft dieselbe Datei wie der Server.
  execFileSync('sqlite3', [TEST_DB, 'DELETE FROM score_entries;']);
}

function validPayload(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    name: 'Mira',
    anordnung: 'alphabetical',
    suchzeit_ms: 12_345,
    fehlversuche: 0,
    aufloesungen: 0,
    ...overrides,
  };
}

test.beforeEach(() => {
  resetDb();
  // Server sieht die gelöschte DB nicht — beim nächsten Request versucht sqlite
  // erneut zu öffnen. Da `state/` existiert und `_connect()` `connect()` macht,
  // entsteht die Datei beim ersten Hit wieder.
});

test('GET liefert leere Liste ohne Eintrag', async () => {
  const api = await request.newContext({baseURL: BASE});
  const res = await api.get('/api/leaderboard/alphabetical');
  expect(res.status()).toBe(200);
  expect(await res.json()).toEqual({entries: []});
  await api.dispose();
});

test('POST schreibt Eintrag und liefert Rang + Top-10-Flag', async () => {
  const api = await request.newContext({baseURL: BASE});
  const res = await api.post('/api/scores', {data: validPayload()});
  expect(res.status()).toBe(201);
  const body = await res.json();
  expect(body.ok).toBe(true);
  expect(body.id).toBeGreaterThan(0);
  expect(body.rang).toBe(1);
  expect(body.ist_in_top_10).toBe(true);
  await api.dispose();
});

test('GET liefert geschriebenen Eintrag sortiert nach suchzeit_ms', async () => {
  const api = await request.newContext({baseURL: BASE});
  await api.post('/api/scores', {data: validPayload({name: 'Spätzünder', suchzeit_ms: 30_000})});
  await api.post('/api/scores', {data: validPayload({name: 'Fix', suchzeit_ms: 7_500})});
  const res = await api.get('/api/leaderboard/alphabetical');
  expect(res.status()).toBe(200);
  const {entries} = await res.json();
  expect(entries).toEqual([
    {name: 'Fix', suchzeit_ms: 7_500},
    {name: 'Spätzünder', suchzeit_ms: 30_000},
  ]);
  await api.dispose();
});

test('GET capped bei 10 Einträgen', async () => {
  const api = await request.newContext({baseURL: BASE});
  for (let i = 0; i < 12; i += 1) {
    await api.post('/api/scores', {
      data: validPayload({name: `P${i}`, suchzeit_ms: 1_000 + i * 100}),
    });
  }
  const res = await api.get('/api/leaderboard/alphabetical');
  const {entries} = await res.json();
  expect(entries).toHaveLength(10);
  expect(entries[0].suchzeit_ms).toBe(1_000);
  await api.dispose();
});

test('POST lehnt Eintrag mit fehlversuchen > 0 ab (422)', async () => {
  const api = await request.newContext({baseURL: BASE});
  const res = await api.post('/api/scores', {
    data: validPayload({fehlversuche: 1}),
  });
  expect(res.status()).toBe(422);
  await api.dispose();
});

test('POST lehnt Eintrag unter 500 ms ab', async () => {
  const api = await request.newContext({baseURL: BASE});
  const res = await api.post('/api/scores', {
    data: validPayload({suchzeit_ms: 100}),
  });
  expect(res.status()).toBe(422);
  await api.dispose();
});

test('POST lehnt Eintrag über 300000 ms ab', async () => {
  const api = await request.newContext({baseURL: BASE});
  const res = await api.post('/api/scores', {
    data: validPayload({suchzeit_ms: 350_000}),
  });
  expect(res.status()).toBe(422);
  await api.dispose();
});

test('POST lehnt leeren Namen ab', async () => {
  const api = await request.newContext({baseURL: BASE});
  const res = await api.post('/api/scores', {
    data: validPayload({name: ''}),
  });
  expect(res.status()).toBe(422);
  await api.dispose();
});

test('POST lehnt unbekannte Anordnung ab', async () => {
  const api = await request.newContext({baseURL: BASE});
  const res = await api.post('/api/scores', {
    data: validPayload({anordnung: 'random'}),
  });
  expect(res.status()).toBe(422);
  await api.dispose();
});

test('Tie-Breaker: gleiche Zeit → älterer Eintrag bekommt besseren Rang', async () => {
  const api = await request.newContext({baseURL: BASE});
  await api.post('/api/scores', {data: validPayload({name: 'Erste', suchzeit_ms: 5_000})});
  await new Promise((r) => setTimeout(r, 50));
  await api.post('/api/scores', {data: validPayload({name: 'Zweite', suchzeit_ms: 5_000})});
  const res = await api.get('/api/leaderboard/alphabetical');
  const {entries} = await res.json();
  expect(entries[0].name).toBe('Erste');
  expect(entries[1].name).toBe('Zweite');
  await api.dispose();
});

test('GET /api/leaderboard/{anordnung} trennt Anordnungen', async () => {
  const api = await request.newContext({baseURL: BASE});
  await api.post('/api/scores', {data: validPayload({name: 'A', anordnung: 'alphabetical', suchzeit_ms: 5_000})});
  await api.post('/api/scores', {data: validPayload({name: 'M', anordnung: 'mixed', suchzeit_ms: 6_000})});
  const a = await (await api.get('/api/leaderboard/alphabetical')).json();
  const m = await (await api.get('/api/leaderboard/mixed')).json();
  expect(a.entries).toEqual([{name: 'A', suchzeit_ms: 5_000}]);
  expect(m.entries).toEqual([{name: 'M', suchzeit_ms: 6_000}]);
  await api.dispose();
});
