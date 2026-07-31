import {expect, test, type Page} from '@playwright/test';

const alphabet = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];

async function missingLetter(page: Page): Promise<string> {
  const letters = await page
    .getByRole('listitem')
    .filter({hasText: /^[A-Z]$/})
    .allTextContents();
  const present = new Set(letters);
  const missing = alphabet.find((l) => !present.has(l));
  if (!missing) throw new Error('kein fehlender Buchstabe im Raster');
  return missing;
}

async function playCleanPartie(page: Page, anordnung: 'Alphabetisch' | 'Gemischt') {
  await page.getByRole('button', {name: anordnung}).click();
  for (let round = 1; round <= 10; round += 1) {
    await page.clock.fastForward(1000);
    await page.keyboard.press(await missingLetter(page));
    await page.clock.fastForward(800);
  }
  await expect(
    page.getByRole('heading', {level: 2, name: 'Partie geschafft.'}),
  ).toBeVisible();
}

test.beforeEach(async ({page}) => {
  await page.clock.install({time: new Date('2026-01-01T00:00:00Z')});
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
});

test('Startseite ruft GET /api/leaderboard/{anordnung} für beide Anordnungen ab', async ({
  page,
}) => {
  const requests = new Set<string>();
  page.on('request', (req) => {
    if (req.url().includes('/api/leaderboard/')) requests.add(req.url());
  });
  await page.route('**/api/leaderboard/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({entries: []}),
    });
  });
  await page.goto('/');
  await expect(page.getByRole('heading', {name: 'Bestenliste'})).toBeVisible();
  const urls = [...requests].sort();
  expect(urls).toHaveLength(2);
  expect(urls[0]).toContain('/api/leaderboard/alphabetical');
  expect(urls[1]).toContain('/api/leaderboard/mixed');
});

test('gefüllte Liste rendert Top-10 mit Rang, Name und Suchzeit', async ({page}) => {
  const entries = Array.from({length: 10}, (_, i) => ({
    name: `Spieler${i + 1}`,
    suchzeit_ms: 10_000 + i * 100,
  }));
  await page.route('**/api/leaderboard/alphabetical', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({entries}),
    });
  });
  await page.route('**/api/leaderboard/mixed', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({entries: []}),
    });
  });
  await page.goto('/');
  await expect(page.getByText('1. Spieler1 · 10,0 s')).toBeVisible();
  await expect(page.getByText('10. Spieler10 · 10,9 s')).toBeVisible();
});

test('leere Liste rendert den Hinweistext statt Einträgen', async ({page}) => {
  await page.route('**/api/leaderboard/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({entries: []}),
    });
  });
  await page.goto('/');
  await expect(
    page.getByText('Noch keine Einträge in dieser Liste verfügbar.'),
  ).toHaveCount(2);
});

test('Netzwerkfehler beim Laden rendert den Fehlertext ohne Spinner', async ({
  page,
}) => {
  await page.route('**/api/leaderboard/**', async (route) => route.abort());
  await page.goto('/');
  await expect(page.getByText('Bestenliste gerade nicht erreichbar, versuche es später.')).toHaveCount(2);
});

test('rekordfähige Partie zeigt das Submit-Formular mit Anzeigename + Eintragen', async ({
  page,
}) => {
  await page.route('**/api/leaderboard/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({entries: []}),
    });
  });
  await page.goto('/');
  await playCleanPartie(page, 'Alphabetisch');
  const input = page.getByRole('textbox', {name: 'Anzeigename'});
  const button = page.getByRole('button', {name: 'Eintragen'});
  await expect(input).toBeVisible();
  await expect(button).toBeVisible();
  await expect(button).toBeDisabled();
  await input.fill('Mira');
  await expect(button).toBeEnabled();
});

test('erfolgreicher Submit zeigt den Rang aus der Server-Antwort', async ({
  page,
}) => {
  await page.route('**/api/leaderboard/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({entries: []}),
    });
  });
  await page.route('**/api/scores', async (route) => {
    await route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify({ok: true, id: 42, rang: 4, ist_in_top_10: true}),
    });
  });
  await page.goto('/');
  await playCleanPartie(page, 'Alphabetisch');
  await page.getByRole('textbox', {name: 'Anzeigename'}).fill('Mira');
  await page.getByRole('button', {name: 'Eintragen'}).click();
  await expect(page.getByText('Eingetragen auf Platz 4.')).toBeVisible();
});

test('422 vom Server zeigt den Fehlertext, kein Submit-Erfolg', async ({
  page,
}) => {
  await page.route('**/api/leaderboard/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({entries: []}),
    });
  });
  await page.route('**/api/scores', async (route) => {
    await route.fulfill({
      status: 422,
      contentType: 'application/json',
      body: JSON.stringify({detail: {ok: false, grund: 'nicht_rekordfaehig'}}),
    });
  });
  await page.goto('/');
  await playCleanPartie(page, 'Alphabetisch');
  await page.getByRole('textbox', {name: 'Anzeigename'}).fill('Mira');
  await page.getByRole('button', {name: 'Eintragen'}).click();
  await expect(
    page.getByText('Eintrag nicht möglich. Bitte Name und Anordnung prüfen.'),
  ).toBeVisible();
  await expect(page.getByText(/Eingetragen auf Platz/)).not.toBeVisible();
});

test('Netzwerkfehler beim Submit zeigt den Netzwerk-Fehlertext', async ({
  page,
}) => {
  await page.route('**/api/leaderboard/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({entries: []}),
    });
  });
  let scored = false;
  await page.route('**/api/scores', async (route) => {
    scored = true;
    await route.abort();
  });
  await page.goto('/');
  await playCleanPartie(page, 'Alphabetisch');
  await page.getByRole('textbox', {name: 'Anzeigename'}).fill('Mira');
  await page.getByRole('button', {name: 'Eintragen'}).click();
  await expect(page.getByText('Eintrag fehlgeschlagen. Bitte später erneut versuchen.')).toBeVisible();
  expect(scored).toBe(true);
});

test('eine Partie mit Fehlversuch zeigt das Submit-Formular nicht', async ({
  page,
}) => {
  await page.route('**/api/leaderboard/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({entries: []}),
    });
  });
  await page.goto('/');
  await page.getByRole('button', {name: 'Alphabetisch'}).click();
  await page.keyboard.press('A'); // Fehlversuch
  for (let round = 1; round <= 10; round += 1) {
    await page.clock.fastForward(1000);
    await page.keyboard.press(await missingLetter(page));
    await page.clock.fastForward(800);
  }
  await expect(page.getByText('Nicht rekordfähig.')).toBeVisible();
  await expect(page.getByRole('textbox', {name: 'Anzeigename'})).not.toBeVisible();
});
