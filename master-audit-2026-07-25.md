

---

## Fix-Status nach Charge C (2026-07-25)

Die im Audit vorgeschlagenen Code-/Konfigurationsänderungen wurden umgesetzt und erneut geprüft:

- **#2 Dependencies/Theme:** `@astryxdesign/theme-neutral` entfernt; `@astryxdesign/cli` nach `devDependencies` verschoben und auf `0.1.6` gepinnt; `lucide-react` als tatsächlich direkt importierte Dependency ergänzt; reproduzierbares `npm run theme:build` ergänzt und erfolgreich ausgeführt.
- **#3 Button-Gewichtung:** Ergebnisaktionen sind jetzt gleichwertig `secondary`.
- **#4 Fokus:** Das Antwortfeld wird über `key={roundIndex}` pro neuer Runde neu gemountet und erhält dadurch wieder Autofokus.
- **#5 Audio/Haptik:** Ein gemeinsamer `AudioContext` verhindert Context-Leaks bei schnellen Antworten; Vibrationsfehler werden separat toleriert.
- **#6 Theme-Dokumentation:** Light-only-Entscheidung ist direkt in der Theme-Quelle dokumentiert; generierte Artefakte wurden neu erzeugt.
- **#7 Icon-Registry:** Nicht entfernt: `IconRegistry` ist ein vollständiger `Record<IconName, ReactNode>`-Vertrag von ASTRYX Core. Die Einträge sind daher API-Vertragsdaten und nicht gefahrlos lokal löschbarer Dead Code.
- **#8 Test-Lücken:** Fokus nach Rundenwechsel, Audio-Ausfall und Reset nach Anordnungswechsel sind jetzt abgedeckt. App-Suite: 20/20.
- **#9 Magic Number:** `ROUNDS_PER_GAME` zentralisiert.
- **#10 nginx-Caching:** Gehashte `/assets/` erhalten `public, max-age=31536000, immutable`.
- **#1 CVE-Kette:** bewusst nicht auf `vite-plugin-pwa@1.2.0` downgradiert: diese Version akzeptiert Vite 8 nicht (`ERESOLVE`, Peerbereich nur bis Vite 7), während das Projekt Vite 8 verwendet. `npm audit --omit=dev` bleibt sauber (0); der Produktionspfad ist statisches Nginx-Serving. Das verbleibende Build-Tooling-Risiko ist dokumentiert und upgradebereit, sobald ein Vite-8-kompatibler Fix verfügbar ist.

**Re-Verification:** `npm run typecheck` ✓; `npm run build` ✓; `npm run test:app` ✓ 20/20; `npm run test:pwa` ✓ 1/1; `npm audit --omit=dev` ✓ 0; `nginx -t` ✓.
