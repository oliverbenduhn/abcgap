import AxeBuilder from '@axe-core/playwright';
import {expect, test} from '@playwright/test';

test('die mobile Spieloberfläche ist responsiv und barrierefrei', async ({
  page,
}) => {
  await page.setViewportSize({width: 320, height: 700});
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/');

  await expect(page.getByText('Tippe den fehlenden Buchstaben.')).toBeVisible();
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

  const results = await new AxeBuilder({page}).analyze();
  expect(
    results.violations.filter((violation) =>
      ['serious', 'critical'].includes(violation.impact ?? ''),
    ),
  ).toEqual([]);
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
