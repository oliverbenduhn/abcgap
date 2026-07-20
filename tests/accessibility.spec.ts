import AxeBuilder from '@axe-core/playwright';
import {expect, test} from '@playwright/test';

test('Impressum und Datenschutz sind dauerhaft extern verlinkt', async ({
  page,
}) => {
  await page.goto('/');

  await expect(page.getByRole('link', {name: /Impressum/})).toHaveAttribute(
    'href',
    'https://legal.benduhn.de/impressum/',
  );
  await expect(page.getByRole('link', {name: /Datenschutz/})).toHaveAttribute(
    'href',
    'https://legal.benduhn.de/datenschutz/',
  );

  await page.getByRole('button', {name: 'Alphabetisch'}).click();
  await expect(page.getByRole('link', {name: /Impressum/})).toBeVisible();
  await expect(page.getByRole('link', {name: /Datenschutz/})).toBeVisible();
});

test('die mobile Spieloberfläche ist responsiv und barrierefrei', async ({
  page,
}) => {
  await page.setViewportSize({width: 320, height: 700});
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/');

  await expect(page.getByText('Tippe den fehlenden Buchstaben.')).toBeVisible();
  const alphabeticalButton = page.getByRole('button', {name: 'Alphabetisch'});
  const mixedButton = page.getByRole('button', {name: 'Gemischt'});
  expect(await alphabeticalButton.getAttribute('class')).toBe(
    await mixedButton.getAttribute('class'),
  );
  await page.getByRole('button', {name: 'Gemischt'}).click();

  const raster = page.getByRole('list', {name: 'Buchstabenraster'});
  const bounds = await raster.boundingBox();
  expect(bounds).not.toBeNull();
  expect(Math.abs(bounds!.width - bounds!.height)).toBeLessThan(2);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await expect(
    page.getByRole('textbox', {name: 'Welcher Buchstabe fehlt?'}),
  ).toBeVisible();
  await expect(page.getByRole('heading', {name: 'Einer fehlt.'})).toBeInViewport();
  await expect(page.getByRole('button', {name: 'Lösung zeigen'})).toBeInViewport();
  const firstCard = raster.getByRole('listitem').first();
  await expect(firstCard).toHaveCSS('animation-name', 'none');
  await expect(firstCard).toHaveCSS('opacity', '1');

  const results = await new AxeBuilder({page}).analyze();
  expect(
    results.violations.filter((violation) =>
      ['serious', 'critical'].includes(violation.impact ?? ''),
    ),
  ).toEqual([]);
});

test('die Auswahl und eine Antwort sind vollständig per Tastatur bedienbar', async ({
  page,
}) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', {name: 'Alphabetisch'})).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', {name: 'Gemischt'})).toBeFocused();
  await page.keyboard.press('Enter');

  const visibleLetters = await page
    .getByRole('list', {name: 'Buchstabenraster'})
    .getByRole('listitem')
    .allTextContents();
  const missingLetter = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].find(
    (letter) => !visibleLetters.includes(letter),
  )!;
  await page.keyboard.type(missingLetter);
  await expect(
    page.getByRole('status', {name: `Gefunden: ${missingLetter}`}),
  ).toBeVisible();
});

test('das Raster bleibt auch auf einem Desktop vollständig bedienbar', async ({
  page,
}) => {
  await page.setViewportSize({width: 1280, height: 800});
  await page.goto('/');
  await page.getByRole('button', {name: 'Alphabetisch'}).click();

  await expect(
    page.getByRole('list', {name: 'Buchstabenraster'}),
  ).toBeInViewport();
  await expect(
    page.getByRole('textbox', {name: 'Welcher Buchstabe fehlt?'}),
  ).toBeInViewport();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(1280);
});
