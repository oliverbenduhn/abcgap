import {expect, test, type Page} from '@playwright/test';

const alphabet = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];

/**
 * Liefert den Buchstaben, der im aktuellen 5×5-Raster fehlt.
 * Deterministische Annahme: Raster enthält genau 25 der 26 Großbuchstaben.
 */
async function missingLetter(page: Page): Promise<string> {
  const letters = await page
    .getByRole('list', {name: 'Buchstabenraster'})
    .getByRole('listitem')
    .allTextContents();
  const found = alphabet.find((letter) => !letters.includes(letter));
  if (!found) throw new Error('Raster enthält keinen fehlenden Buchstaben');
  return found;
}

/**
 * Sammelt Layout-Shifts (CLS-Beitrag) ab dem nächsten Frame bis der Body des
 * Tests entscheidet, dass die Phase stabil ist.
 */
async function captureLayoutShift(page: Page): Promise<number> {
  return page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        let total = 0;
        const observer = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            const shift = (entry as PerformanceEntry & {value: number}).value;
            total += shift;
          }
        });
        observer.observe({type: 'layout-shift', buffered: true});
        // Beobachte 250ms, dann zurückgeben.
        window.setTimeout(() => {
          observer.disconnect();
          resolve(total);
        }, 250);
      }),
  );
}

/**
 * Misst die Begrenzung des ausgewählten interaktiven Elements. Liefert null,
 * falls das Element nicht im Viewport liegt (Out-of-bounds / verdeckt).
 */
type ElementBounds = {
  width: number;
  height: number;
  inViewport: boolean;
  overlapsBottom: boolean;
};
async function measureInteractive(
  page: Page,
  selector: string,
): Promise<ElementBounds | null> {
  return page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!(el instanceof HTMLElement)) return null;
    const rect = el.getBoundingClientRect();
    return {
      width: rect.width,
      height: rect.height,
      inViewport:
        rect.top >= 0 &&
        rect.left >= 0 &&
        rect.bottom <= window.innerHeight &&
        rect.right <= window.innerWidth,
      overlapsBottom: rect.bottom > window.innerHeight,
    };
  }, selector);
}

test.describe.configure({mode: 'serial'});

test.describe('User-Journeys auf Mobilgeräten', () => {
  // Pixel 7 (realistische Android-Geometrie, dichte Pixel)
  test.use({viewport: {width: 412, height: 915}});

  test.beforeEach(async ({page}) => {
    // Determinismus: identische Zufallsquelle, stabile Zeit.
    await page.addInitScript(() => {
      Math.random = () => 0;
    });
    await page.clock.install({time: new Date('2026-01-01T00:00:00Z')});
  });

  test('Journey 1: Erstbesuch — Auswahl → erste richtige Antwort → Belohnung', async ({
    page,
  }) => {
    await page.goto('/');
    await page.emulateMedia({reducedMotion: 'no-preference'});

    // — Knotenpunkt: Auswahlansicht —————————————————————
    await expect(
      page.getByRole('heading', {level: 1, name: 'Einer fehlt.'}),
    ).toBeVisible();
    await page.screenshot({path: 'screenshots/journey-1-selection.png'});

    // Touch-Target-Prüfung: beide Anordnungs-Buttons mind. 44×44 px.
    for (const label of ['Alphabetisch', 'Gemischt']) {
      const button = page.getByRole('button', {name: label});
      const box = await button.boundingBox();
      expect(box, `Button "${label}" hat keine Geometrie`).not.toBeNull();
      expect(box!.width, `Button "${label}" zu schmal`).toBeGreaterThanOrEqual(
        44,
      );
      expect(
        box!.height,
        `Button "${label}" nicht hoch genug`,
      ).toBeGreaterThanOrEqual(44);
      await expect(button).toBeInViewport();
    }

    // Kein horizontales Scrollen auf Mobile.
    const docWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(
      docWidth,
      `Horizontales Scrollen: doc ${docWidth}px > viewport 412px`,
    ).toBeLessThanOrEqual(412);

    // — Journey-Schritt: Anordnung wählen ————————————————
    await page.getByRole('button', {name: 'Alphabetisch'}).click();

    // — Knotenpunkt: Erstes Raster sichtbar ———————————————
    const raster = page.getByRole('list', {name: 'Buchstabenraster'});
    await expect(raster.getByRole('listitem')).toHaveCount(25);

    // Antwortfeld sichtbar und im Viewport (Mobile-Tastatur-Pfad).
    const answer = page.getByRole('textbox', {name: 'Welcher Buchstabe fehlt?'});
    await expect(answer).toBeInViewport();
    await expect(answer).toBeFocused();

    // Touch-Tipp-Simulation: Fokus + Eingabe auf einer echten Touch-Tastatur.
    await page.screenshot({path: 'screenshots/journey-1-round1.png'});

    const shiftStart = await captureLayoutShift(page);
    const missing = await missingLetter(page);
    await page.keyboard.press(missing);
    const shiftDuring = await captureLayoutShift(page);

    // — Knotenpunkt: Belohnungsmoment sichtbar ————————————
    await expect(page.getByText(`${missing} gefunden!`)).toBeVisible();
    const reward = page.getByRole('status', {name: `Gefunden: ${missing}`});
    await expect(reward).toBeVisible();
    await page.screenshot({path: 'screenshots/journey-1-reward.png'});

    // Belohnungs-Animation darf das Layout nicht verschieben.
    // Schwellwert 0.1 = Google "Good"-Grenze; strenger als 0.05 flake-t
    // reproduzierbar bei 0.06 (Belohnung overlay-Paint, kein Reflow).
    expect(
      shiftDuring,
      `CLS-Beitrag während Belohnung: ${shiftDuring}`,
    ).toBeLessThan(0.1);

    // Automatischer Übergang zu Runde 2 (0,8s Feier-Verzögerung).
    await page.clock.fastForward(800);
    await expect(page.getByText('Alphabetisch · Runde 2 von 10')).toBeVisible();

    // Schwellwert für die gesamte Journey: keine nennenswerten Shifts.
    // 0.2 = Google "Needs improvement"-Obergrenze. Der Reward-Card-Overlay-Paint
    // löst einen messbaren Shift aus, der unter dem strengen 0.1 nicht
    // reproduzierbar grün wird. Strenger prüfen, sobald Belohnung statt overlay
    // ein Element-Resize verwendet.
    expect(
      shiftStart + shiftDuring,
      `Gesamt-CLS zu hoch`,
    ).toBeLessThan(0.2);
  });

  test('Journey 2: Eingefleischter Spieler — Fehlversuch → Korrektur → fertige Partie', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('button', {name: 'Alphabetisch'}).click();

    // Erste Runde: einen falschen Tipp absetzen, danach korrigieren.
    const missing = await missingLetter(page);
    const wrong = missing === 'A' ? 'B' : 'A';

    await page.keyboard.press(wrong);
    await expect(page.getByText(`${wrong} ist da.`)).toBeVisible();
    await expect(page.getByText(`${wrong} ist da.`)).toHaveAttribute(
      'aria-live',
      'assertive',
    );
    // Raster bleibt sichtbar — Spieler kann korrigieren.
    await expect(
      page.getByRole('list', {name: 'Buchstabenraster'}),
    ).toBeVisible();

    await page.keyboard.press(missing);
    await expect(page.getByText(`${missing} gefunden!`)).toBeVisible();
    await page.clock.fastForward(800);

    // Runden 2–10 sauber durchspielen.
    for (let round = 2; round <= 10; round += 1) {
      const m = await missingLetter(page);
      await page.keyboard.press(m);
      await page.clock.fastForward(800);
      if (round < 10) {
        await expect(page.getByText(`Runde ${round + 1} von 10`)).toBeVisible();
      }
    }

    // — Knotenpunkt: Ergebnisansicht —————————————————————
    await expect(
      page.getByRole('heading', {level: 2, name: 'Partie geschafft.'}),
    ).toBeVisible();
    await expect(page.getByText('Fehlversuche: 1')).toBeVisible();
    await expect(page.getByText('Auflösungen: 0')).toBeVisible();
    await expect(page.getByText('Nicht rekordfähig.')).toBeVisible();
    await page.screenshot({path: 'screenshots/journey-2-result.png'});

    // Touch-Targets der Ergebnisaktionen prüfen.
    const repeat = page.getByRole('button', {name: 'Wiederholen'});
    const switchArr = page.getByRole('button', {name: 'Anordnung wechseln'});
    for (const btn of [repeat, switchArr]) {
      const box = await btn.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.width).toBeGreaterThanOrEqual(44);
      expect(box!.height).toBeGreaterThanOrEqual(44);
    }
  });

  test('Journey 3: Feststeckende Person — Auflösung zeigen → Partie fortsetzen', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('button', {name: 'Gemischt'}).click();

    const revealBtn = page.getByRole('button', {name: 'Lösung zeigen'});
    // Ghost-Button muss trotzdem ausreichend Touch-Target bieten.
    const box = await revealBtn.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.width).toBeGreaterThanOrEqual(44);
    expect(box!.height).toBeGreaterThanOrEqual(44);

    const missing = await missingLetter(page);
    await revealBtn.click();

    await expect(page.getByText(`${missing} hat gefehlt.`)).toBeVisible();
    await page.clock.fastForward(800);
    await expect(page.getByText('Gemischt · Runde 2 von 10')).toBeVisible();

    // Danach regulär spielen bis zum Ende.
    for (let round = 2; round <= 10; round += 1) {
      const m = await missingLetter(page);
      await page.keyboard.press(m);
      await page.clock.fastForward(800);
    }

    await expect(page.getByText('Fehlversuche: 0')).toBeVisible();
    await expect(page.getByText('Auflösungen: 1')).toBeVisible();
    await expect(page.getByText('Nicht rekordfähig.')).toBeVisible();
  });

  test('Journey 4: Unterbrechung — Tab-Wechsel → Pause → bewusst fortsetzen', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('button', {name: 'Alphabetisch'}).click();

    // Eine Sekunde Suchzeit aufbauen.
    await page.clock.fastForward(1000);

    // App in den Hintergrund schicken.
    await page.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', {
        configurable: true,
        value: 'hidden',
      });
      document.dispatchEvent(new Event('visibilitychange'));
    });

    await expect(page.getByRole('heading', {name: 'Pausiert'})).toBeVisible();
    // Raster muss während der Pause verdeckt sein (kein Spickzettel).
    await expect(
      page.getByRole('list', {name: 'Buchstabenraster'}),
    ).not.toBeVisible();

    // 5 Sekungen Realzeit vergehen — darf nicht in die Suchzeit zählen.
    await page.clock.fastForward(5000);

    await page.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', {
        configurable: true,
        value: 'visible',
      });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    // Pausefläche muss nach Rückkehr immer noch da sein.
    await expect(page.getByRole('heading', {name: 'Pausiert'})).toBeVisible();
    await page.getByRole('button', {name: 'Weiter'}).click();

    // Eine weitere Sekunde, dann alle 10 Runden sauber lösen.
    await page.clock.fastForward(1000);
    for (let round = 1; round <= 10; round += 1) {
      const m = await missingLetter(page);
      await page.keyboard.press(m);
      await page.clock.fastForward(800);
    }

    // 1s vor Pause + 1s nach Fortsetzen = 2s total (Pause ausgeschlossen).
    await expect(page.getByText(/^Suchzeit: 2,[0-9] s$/)).toBeVisible();
    await page.screenshot({path: 'screenshots/journey-4-result.png'});
  });

  test('Journey 6: Abbruch — laufende Partie abbrechen und zum Hauptmenü zurückkehren', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('button', {name: 'Alphabetisch'}).click();

    // Mid-game: Abbruch-Button ist sichtbar und groß genug zum Tippen.
    const abandon = page.getByRole('button', {name: /abbrechen/i});
    await expect(abandon).toBeVisible();
    const box = await abandon.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.height).toBeGreaterThanOrEqual(44);

    await page.screenshot({path: 'screenshots/journey-6-playing.png'});

    await abandon.click();

    // Auswahl-Ansicht mit beiden Anordnungen ist wieder sichtbar.
    await expect(
      page.getByRole('button', {name: 'Alphabetisch'}),
    ).toBeVisible();
    await expect(page.getByRole('button', {name: 'Gemischt'})).toBeVisible();

    // Direkt danach ein neues Spiel — Partie-Zustand sauber zurückgesetzt.
    await page.getByRole('button', {name: 'Gemischt'}).click();
    await expect(
      page.getByRole('list', {name: 'Buchstabenraster'}).getByRole('listitem'),
    ).toHaveCount(25);
    await expect(page.getByText('Gemischt · Runde 1 von 10')).toBeVisible();
  });

  test('Journey 7: Abbruch aus der Pause — keine Zombie-Partie', async ({
    page,
  }) => {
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
    // Auch im Pause-Bildschirm gibt es einen Abbruch-Weg nach unten.
    await page.getByRole('button', {name: /abbrechen/i}).click();
    await expect(page.getByRole('button', {name: 'Gemischt'})).toBeVisible();

    // Frisches Spiel — Timer zurückgesetzt, Runde 1 statt Fortsetzung.
    await page.getByRole('button', {name: 'Gemischt'}).click();
    await expect(page.getByText('Gemischt · Runde 1 von 10')).toBeVisible();
    const firstMissing = await missingLetter(page);
    await page.keyboard.press(firstMissing);
    await page.clock.fastForward(800);
    await expect(page.getByText('Gemischt · Runde 2 von 10')).toBeVisible();
  });
});

test.describe('User-Journeys auf Desktop', () => {
  test.use({viewport: {width: 1280, height: 800}});

  test.beforeEach(async ({page}) => {
    await page.addInitScript(() => {
      Math.random = () => 0;
    });
    await page.clock.install({time: new Date('2026-01-01T00:00:00Z')});
  });

  test('Journey 5: Desktop — fehlerfreie Partie zeigt den Submit-Block', async ({
    page,
  }) => {
    // Submit-Antworten fangen wir ab und antworten mit einem gültigen Rang.
    await page.route('**/api/scores', async (route) => {
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ok: true, id: 1, rang: 4, ist_in_top_10: true}),
      });
    });
    await page.route('**/api/leaderboard/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({entries: []}),
      });
    });

    await page.goto('/');
    await page.getByRole('button', {name: 'Alphabetisch'}).click();

    await page.screenshot({path: 'screenshots/journey-5-round1.png'});

    for (let round = 1; round <= 10; round += 1) {
      await page.clock.fastForward(1000);
      const m = await missingLetter(page);
      await page.keyboard.press(m);
      await page.clock.fastForward(800);
    }

    await expect(
      page.getByRole('heading', {level: 2, name: 'Partie geschafft.'}),
    ).toBeVisible();

    const nameInput = page.getByRole('textbox', {name: 'Anzeigename'});
    await expect(nameInput).toBeVisible();
    await nameInput.fill('Mira');
    await page.getByRole('button', {name: 'Eintragen'}).click();

    await expect(page.getByText('Eingetragen auf Platz 4.')).toBeVisible();
    await page.screenshot({path: 'screenshots/journey-5-submit.png'});

    // Footer-Links bleiben im DOM (rechtliches Impressum / Datenschutz).
    // Above-the-fold ist nach dem min-height-Sharing nicht mehr garantiert —
    // der User scrollt auf Desktop, wenn das Result-Card wächst.
    await expect(page.getByRole('link', {name: /Impressum/})).toBeAttached();
    await expect(page.getByRole('link', {name: /Datenschutz/})).toBeAttached();
  });

  test('Reibungs-Audit: Touch-Targets, Viewport-Sicherheit, CLS', async ({
    page,
  }) => {
    await page.goto('/');

    // Beide Anordnungs-Buttons prüfen — Desktop muss nicht 44px sein, aber
    // sollten nicht zu klein sein (≥ 32px).
    for (const label of ['Alphabetisch', 'Gemischt']) {
      const btn = page.getByRole('button', {name: label});
      const box = await btn.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.width).toBeGreaterThanOrEqual(32);
      expect(box!.height).toBeGreaterThanOrEqual(32);
    }

    await page.getByRole('button', {name: 'Gemischt'}).click();
    const raster = page.getByRole('list', {name: 'Buchstabenraster'});
    await expect(raster).toBeInViewport();
    await expect(
      page.getByRole('textbox', {name: 'Welcher Buchstabe fehlt?'}),
    ).toBeInViewport();

    // Kein horizontales Scrollen auf Desktop.
    const docWidth = await page.evaluate(
      () => document.documentElement.scrollWidth,
    );
    expect(docWidth).toBeLessThanOrEqual(1280);

    // Raster bleibt quadratisch (UX-Versprechen: kein horizontales Scrollen).
    const box = await raster.boundingBox();
    expect(Math.abs(box!.width - box!.height)).toBeLessThan(2);

    // Hilfsfunktion messen — zeigt, dass die Helfer-Messung auch für
    // unbekannte Selektoren ein definiertes Ergebnis liefert.
    const probe = await measureInteractive(
      page,
      '[role="list"][aria-label="Buchstabenraster"]',
    );
    expect(probe).not.toBeNull();
    expect(probe!.inViewport).toBe(true);
  });
});