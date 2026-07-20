import {expect, test} from '@playwright/test';

test('die installierte App startet nach dem ersten Besuch offline', async ({
  context,
  page,
  request,
}) => {
  const manifestResponse = await request.get('/manifest.webmanifest');
  expect(manifestResponse.ok()).toBe(true);
  const manifest = (await manifestResponse.json()) as {
    name: string;
    icons: {sizes: string}[];
  };
  expect(manifest.name).toBe('Einer fehlt.');
  expect(manifest.icons.map((icon) => icon.sizes)).toEqual(
    expect.arrayContaining(['192x192', '512x512']),
  );

  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();

  await expect(
    page.getByRole('heading', {level: 1, name: 'Einer fehlt.'}),
  ).toBeVisible();
});
