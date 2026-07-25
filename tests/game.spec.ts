import {expect, test} from '@playwright/test';

const alphabet = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];

async function findMissingLetter(page: import('@playwright/test').Page) {
  const visibleLetters = await page
    .getByRole('list', {name: 'Buchstabenraster'})
    .getByRole('listitem')
    .allTextContents();
  return alphabet.find((letter) => !visibleLetters.includes(letter))!;
}

test('eine Person kann die alphabetische Anordnung beginnen', async ({page}) => {
  await page.goto('/');

  await expect(
    page.getByRole('heading', {level: 1, name: 'Einer fehlt.'}),
  ).toBeVisible();
  await page.getByRole('button', {name: 'Alphabetisch'}).click();

  const raster = page.getByRole('list', {name: 'Buchstabenraster'});
  await expect(raster.getByRole('listitem')).toHaveCount(25);
  const letters = await raster.getByRole('listitem').allTextContents();
  const missingLetter = alphabet.find((letter) => !letters.includes(letter));
  expect(letters).toEqual(
    alphabet.filter((letter) => letter !== missingLetter),
  );
  await expect(page.getByText('Alphabetisch · Runde 1 von 10')).toBeVisible();
});

test('eine Person kann die gemischte Anordnung beginnen', async ({page}) => {
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.goto('/');

  await page.getByRole('button', {name: 'Gemischt'}).click();

  const cards = page
    .getByRole('list', {name: 'Buchstabenraster'})
    .getByRole('listitem');
  await expect(cards).toHaveCount(25);
  const firstRoundLetters = await cards.allTextContents();
  expect(firstRoundLetters).not.toEqual([
    'B',
    'C',
    'D',
    'E',
    'F',
    'G',
    'H',
    'I',
    'J',
    'K',
    'L',
    'M',
    'N',
    'O',
    'P',
    'Q',
    'R',
    'S',
    'T',
    'U',
    'V',
    'W',
    'X',
    'Y',
    'Z',
  ]);
  await page.keyboard.press(await findMissingLetter(page));
  await expect(page.getByText('Gemischt · Runde 2 von 10')).toBeVisible();
  expect(await cards.allTextContents()).not.toEqual(firstRoundLetters);
});

test('ein Fehlversuch bleibt in der Runde und eine richtige Antwort führt weiter', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.goto('/');
  await page.getByRole('button', {name: 'Alphabetisch'}).click();
  const missingLetter = await findMissingLetter(page);
  const wrongLetter = missingLetter === 'A' ? 'B' : 'A';

  await page.keyboard.press(wrongLetter);

  const wrongFeedback = page.getByText(`${wrongLetter} ist da.`);
  await expect(wrongFeedback).toBeVisible();
  await expect(wrongFeedback).toHaveAttribute('aria-live', 'assertive');
  await expect(page.getByText('Runde 1 von 10')).toBeVisible();

  await page
    .getByRole('textbox', {name: 'Welcher Buchstabe fehlt?'})
    .fill(missingLetter.toLowerCase());

  await expect(page.getByText(`${missingLetter} gefunden!`)).toBeVisible();
  const reward = page.getByRole('status', {name: `Gefunden: ${missingLetter}`});
  await expect(reward).toBeVisible();
  expect(
    await reward.locator('.reward-letter').evaluate((element) =>
      getComputedStyle(element).fontFamily.includes('Newsreader'),
    ),
  ).toBe(true);
  await expect(page.getByText('Runde 2 von 10')).toBeVisible();
});

test('das Antwortfeld erhält nach dem automatischen Rundenwechsel wieder Fokus', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.goto('/');
  await page.getByRole('button', {name: 'Alphabetisch'}).click();

  const answer = page.getByRole('textbox', {name: 'Welcher Buchstabe fehlt?'});
  await page.keyboard.press(await findMissingLetter(page));
  await expect(page.getByText('Alphabetisch · Runde 2 von 10')).toBeVisible();
  await expect(answer).toBeFocused();
});

test('sensorisches Feedback bleibt optional, wenn Audio nicht verfügbar ist', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'AudioContext', {
      configurable: true,
      value: class {
        constructor() {
          throw new Error('Audio unavailable');
        }
      },
    });
    Math.random = () => 0;
  });
  await page.goto('/');
  await page.getByRole('button', {name: 'Alphabetisch'}).click();
  const missingLetter = await findMissingLetter(page);
  const wrongLetter = missingLetter === 'A' ? 'B' : 'A';

  await page.keyboard.press(wrongLetter);
  await expect(page.getByText(`${wrongLetter} ist da.`)).toBeVisible();
});

test('eine Partie verwendet zehn unterschiedliche Buchstaben und zeigt ihr Ergebnis', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.goto('/');
  await page.getByRole('button', {name: 'Alphabetisch'}).click();
  const missingLetters = new Set<string>();
  let visibleLetterFromLastRound = '';

  for (let round = 1; round <= 10; round += 1) {
    const missingLetter = await findMissingLetter(page);
    missingLetters.add(missingLetter);
    if (round === 10) {
      visibleLetterFromLastRound = (
        await page
          .getByRole('list', {name: 'Buchstabenraster'})
          .getByRole('listitem')
          .first()
          .textContent()
      )!;
    }
    await page.keyboard.press(missingLetter);
    await expect(page.getByText(`${missingLetter} gefunden!`)).toBeVisible();
    if (round < 10) {
      await expect(page.getByText(`Runde ${round + 1} von 10`)).toBeVisible();
    }
  }

  expect(missingLetters.size).toBe(10);
  await expect(
    page.getByRole('heading', {level: 2, name: 'Partie geschafft.'}),
  ).toBeVisible();
  await expect(page.getByText('Fehlversuche: 0')).toBeVisible();
  await expect(page.getByText('Auflösungen: 0')).toBeVisible();
  await page.keyboard.press(visibleLetterFromLastRound);
  await expect(page.getByText('Fehlversuche: 0')).toBeVisible();
  await page.getByRole('button', {name: 'Wiederholen'}).click();
  await expect(page.getByText('Alphabetisch · Runde 1 von 10')).toBeVisible();
});

test('eine Person kann die Auflösung zeigen und danach weiterspielen', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.goto('/');
  await page.getByRole('button', {name: 'Alphabetisch'}).click();
  const missingLetter = await findMissingLetter(page);

  await page.getByRole('button', {name: 'Lösung zeigen'}).click();

  await expect(page.getByText(`${missingLetter} hat gefehlt.`)).toBeVisible();
  await expect(page.getByText('Runde 2 von 10')).toBeVisible();
});

test('aktive Suchzeit wird als lokale Bestzeit gespeichert', async ({page}) => {
  await page.clock.install({time: new Date('2026-01-01T00:00:00Z')});
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.goto('/');
  await page.getByRole('button', {name: 'Alphabetisch'}).click();

  for (let round = 1; round <= 10; round += 1) {
    await page.clock.fastForward(1000);
    await page.keyboard.press(await findMissingLetter(page));
    await page.clock.fastForward(800);
  }

  const searchTime = page.getByText(/^Suchzeit: 10,[0-9] s$/);
  await expect(searchTime).toBeVisible();
  const formattedTime = (await searchTime.textContent())!.replace('Suchzeit: ', '');
  await expect(page.getByText('Neue Bestzeit!')).toBeVisible();

  await page.reload();

  await expect(page.getByRole('button', {name: 'Alphabetisch'})).toBeVisible();
  await expect(
    page.getByText(`Bestzeit Alphabetisch: ${formattedTime}`),
  ).toBeVisible();
  await expect(page.getByText('Runde 1 von 10')).not.toBeVisible();
});

test('eine Partie mit Fehlversuch ist nicht rekordfähig und kann gewechselt werden', async ({
  page,
}) => {
  await page.clock.install({time: new Date('2026-01-01T00:00:00Z')});
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.goto('/');
  await page.getByRole('button', {name: 'Alphabetisch'}).click();
  const firstMissingLetter = await findMissingLetter(page);
  await page.keyboard.press(firstMissingLetter === 'A' ? 'B' : 'A');

  for (let round = 1; round <= 10; round += 1) {
    await page.keyboard.press(await findMissingLetter(page));
    await page.clock.fastForward(800);
  }

  await expect(page.getByText('Nicht rekordfähig.')).toBeVisible();
  await expect(page.getByText('Neue Bestzeit!')).not.toBeVisible();
  await page.getByRole('button', {name: 'Anordnung wechseln'}).click();
  await expect(page.getByRole('button', {name: 'Gemischt'})).toBeVisible();
});

test('ein Wechsel der Anordnung setzt den Spielstatus zurück', async ({
  page,
}) => {
  await page.clock.install({time: new Date('2026-01-01T00:00:00Z')});
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.goto('/');
  await page.getByRole('button', {name: 'Alphabetisch'}).click();
  await page.keyboard.press(await findMissingLetter(page));
  await page.clock.fastForward(800);

  for (let round = 2; round <= 10; round += 1) {
    await page.keyboard.press(await findMissingLetter(page));
    await page.clock.fastForward(800);
  }
  await expect(page.getByText('Fehlversuche: 0')).toBeVisible();
  await expect(page.getByText('Auflösungen: 0')).toBeVisible();
  await page.getByRole('button', {name: 'Anordnung wechseln'}).click();
  await page.getByRole('button', {name: 'Gemischt'}).click();

  await page.keyboard.press(await findMissingLetter(page));
  await page.clock.fastForward(800);
  await expect(page.getByText('Gemischt · Runde 2 von 10')).toBeVisible();
});

test('eine Unterbrechung verdeckt das Raster und zählt nicht zur Suchzeit', async ({
  page,
}) => {
  await page.clock.install({time: new Date('2026-01-01T00:00:00Z')});
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.goto('/');
  await page.getByRole('button', {name: 'Alphabetisch'}).click();
  await page.clock.fastForward(1000);

  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      value: 'hidden',
    });
    document.dispatchEvent(new Event('visibilitychange'));
  });

  await expect(page.getByRole('heading', {name: 'Pausiert'})).toBeVisible();
  await expect(
    page.getByRole('list', {name: 'Buchstabenraster'}),
  ).not.toBeVisible();
  await page.clock.fastForward(5000);
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      value: 'visible',
    });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(page.getByRole('heading', {name: 'Pausiert'})).toBeVisible();

  await page.getByRole('button', {name: 'Weiter'}).click();
  await page.clock.fastForward(1000);
  for (let round = 1; round <= 10; round += 1) {
    await page.keyboard.press(await findMissingLetter(page));
    await page.clock.fastForward(800);
  }

  await expect(page.getByText(/^Suchzeit: 2,[0-9] s$/)).toBeVisible();
});

test('eine Unterbrechung während der Belohnung pausiert vor der nächsten Runde', async ({
  page,
}) => {
  await page.clock.install({time: new Date('2026-01-01T00:00:00Z')});
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.goto('/');
  await page.getByRole('button', {name: 'Alphabetisch'}).click();
  await page.keyboard.press(await findMissingLetter(page));
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      value: 'hidden',
    });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.getByRole('button', {name: 'Weiter'}).click();
  await expect(
    page.getByRole('status', {name: `Gefunden: ${await findMissingLetter(page)}`}),
  ).toBeVisible();
  await page.keyboard.press(await findMissingLetter(page));
  await expect(page.getByText('Alphabetisch · Runde 1 von 10')).toBeVisible();
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      value: 'hidden',
    });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.clock.fastForward(800);
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      value: 'visible',
    });
    document.dispatchEvent(new Event('visibilitychange'));
  });

  await expect(page.getByRole('heading', {name: 'Pausiert'})).toBeVisible();
  await page.getByRole('button', {name: 'Weiter'}).click();
  await expect(page.getByText('Alphabetisch · Runde 2 von 10')).toBeVisible();
});

test('sensorisches Feedback ist steuerbar und bleibt lokal gespeichert', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'vibrate', {
      configurable: true,
      value: (pattern: number | number[]) => {
        (window as typeof window & {vibrations?: (number | number[])[]})
          .vibrations ??= [];
        (
          window as typeof window & {vibrations: (number | number[])[]}
        ).vibrations.push(pattern);
        return true;
      },
    });
    Math.random = () => 0;
  });
  await page.goto('/');
  const feedbackSwitch = page.getByRole('switch', {
    name: 'Klang und Haptik',
  });
  await expect(feedbackSwitch).toBeChecked();
  expect(await page.evaluate(() => Reflect.get(window, 'vibrations') ?? [])).toEqual(
    [],
  );
  await page.getByRole('button', {name: 'Alphabetisch'}).click();
  const missingLetter = await findMissingLetter(page);
  await page.keyboard.press(missingLetter === 'A' ? 'B' : 'A');
  expect(await page.evaluate(() => Reflect.get(window, 'vibrations'))).toEqual([
    40,
  ]);

  await feedbackSwitch.uncheck();
  await page.reload();

  await expect(feedbackSwitch).not.toBeChecked();
});

test('Bestzeiten werden für beide Anordnungen getrennt angezeigt', async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'einer-fehlt:best-times',
      JSON.stringify({alphabetical: 1000, mixed: 2000}),
    );
  });
  await page.goto('/');

  await expect(page.getByText('Bestzeit Alphabetisch: 1,0 s')).toBeVisible();
  await expect(page.getByText('Bestzeit Gemischt: 2,0 s')).toBeVisible();
});

test('das Antwortfeld akzeptiert genau einen Buchstaben und speichert keinen Hinweisstatus', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.goto('/');
  await page.getByRole('button', {name: 'Alphabetisch'}).click();
  const answer = page.getByRole('textbox', {name: 'Welcher Buchstabe fehlt?'});

  await answer.focus();
  await expect(answer).toBeFocused();
  await page.keyboard.press('1');
  await expect(page.getByText('Alphabetisch · Runde 1 von 10')).toBeVisible();
  await answer.evaluate((input: HTMLInputElement) => {
    input.value = 'AB';
    input.dispatchEvent(new Event('input', {bubbles: true}));
  });
  await expect(page.getByText('A ist da.')).not.toBeVisible();
  await expect(page.getByText('Alphabetisch · Runde 1 von 10')).toBeVisible();

  await page.reload();
  await expect(page.getByText('Tippe den fehlenden Buchstaben.')).toBeVisible();
  expect(await page.evaluate(() => Object.keys(localStorage).sort())).toEqual([]);
});

test('eine Auflösung beendet ihre Suchzeit an derselben Grenze wie eine Antwort', async ({
  page,
}) => {
  await page.clock.install({time: new Date('2026-01-01T00:00:00Z')});
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.goto('/');
  await page.getByRole('button', {name: 'Alphabetisch'}).click();

  for (let round = 1; round <= 10; round += 1) {
    await page.clock.fastForward(1000);
    await page.getByRole('button', {name: 'Lösung zeigen'}).click();
    await page.clock.fastForward(800);
  }

  await expect(page.getByText(/^Suchzeit: 10,[0-9] s$/)).toBeVisible();
});
