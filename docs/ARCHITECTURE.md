# Architektur

Technische Tiefe für „Einer fehlt.“ — ergänzt [`SPEC.md`](../SPEC.md) (Produktentscheidungen) und [`CONTEXT.md`](../CONTEXT.md) (Domänenglossar). Begriffe wie *Anordnung*, *Runde*, *Partie*, *Fehlversuch*, *Auflösung*, *Suchzeit* und *Bestzeit* werden hier wie dort verwendet.

## Überblick

Reine Client-Anwendung: React 19 + TypeScript, gebaut mit Vite, gestylt über ASTRYX Core. Der gesamte Spielzustand lebt in einer einzigen Komponente (`src/App.tsx`), es gibt keinen Router, keine globale State-Library und keinen Server. Persistenz beschränkt sich auf `localStorage` (siehe unten).

```mermaid
flowchart LR
    subgraph Client["Browser (einzige Laufzeitumgebung)"]
        UI["App.tsx — Zustand + Rendering"]
        LS[("localStorage")]
        SW["Service Worker\n(vite-plugin-pwa)"]
    end
    UI <--> LS
    SW -. cached App-Shell .-> UI
    Nginx["Nginx :2625\n(dist/ statisch)"] --> Client
```

## Zustandsmaschine

Der Spielzustand lebt in zwei Pure-TypeScript-Modulen unter `src/`. Die Übergänge liegen beim `partie`-Modul; App macht nur React-Reflection und orchestriert die 800ms-Belohnung.

```mermaid
stateDiagram-v2
    [*] --> selection
    selection --> playing: Anordnung gewählt (App.startGame erzeugt createPartie)
    playing --> celebrating: richtige Antwort (partie.step 'correctAnswer')
    playing --> celebrating: Auflösung (partie.step 'revealedSolution')
    playing --> paused: Dokument verborgen
    celebrating --> paused: Dokument verborgen
    celebrating --> playing: nächste Runde (nach ~800ms, App-Timeout → partie.step 'celebrateDone')
    celebrating --> finished: Runde 10 abgeschlossen (nach ~800ms)
    paused --> playing: Weiter (App.resumeGame + rundeTimer.resume)
    paused --> celebrating: Weiter
    paused --> finished: Weiter
    finished --> playing: Wiederholen (App.startGame wirft alte createPartie weg)
    finished --> selection: Anordnung wechseln
    playing --> playing: Fehlversuch (partie.step 'wrongAnswer')
```

Wichtige Invarianten (Implementierung in `src/partie.ts` und `src/runde-timer.ts`):

- **Suchzeit** läuft nur während `playing`. Akkumulation lebt im `createRundeTimer()`-Factory-Lebenszyklus (Refs wären verstreut — eine Datei statt drei). Pausen frieren die laufende Scheibe ein (`pause()` ist idempotent), Belohnung (`celebrating`) und Übergänge zählen nicht mit, weil der Timer explizit gestoppt und mit `startRound()` neu initialisiert wird.
- **Pause** wird ausschließlich über `document.visibilitychange` ausgelöst, nie manuell. Beim Wiedereinstieg bleibt das Raster hinter der Pausefläche verdeckt, bis `App.resumeGame()` bewusst aufgerufen wird; `resumePhase` merkt sich, wohin zurückgekehrt wird (`playing`, `celebrating` oder `finished`). Beim Resume ruft App `rundeTimer.resume()` — die Partie selbst hat keine Pause-Phase.
- **Rekordfähigkeit** wird im Partie-Modul beim letzten `celebrateDone` entschieden (`rekordFaehig: boolean`). `fehlversuche === 0 && aufloesungen === 0` ergibt true; App vergleicht mit `vorherigeBestzeitMs`, schreibt aber selbst ins `localStorage`.
- Ein Neuladen der Seite verwirft den laufenden Zustand vollständig — es gibt bewusst keine Wiederaufnahme über einen Reload hinaus (siehe *Out of Scope* in `SPEC.md`).

## Persistenz (lokale „Datenschicht“)

Der Browser persistiert nur noch die sensorische Einstellung, angebunden über das Modul `src/persistence.ts` (`localGameStorage.sensory.read/write`). Tabelle:

| Schlüssel | Inhalt | Form |
|---|---|---|
| `einer-fehlt:sensory-feedback` | Klang-/Haptik-Einstellung | String `"true"` / `"false"` |

Der frühere Schlüssel `einer-fehlt:best-times` (Bestzeiten je Anordnung) entfällt seit der globalen Bestenliste — Bestzeiten leben ausschließlich serverseitig (siehe § Backend / API). Neue persistierte Werte gehören in `src/persistence.ts` (Konstante `KEY` + symmetrische Lese-/Schreib-Helfer). `App.tsx` greift nicht mehr direkt auf `localStorage` zu.

Laufende Partien, Verläufe und Statistiken werden nicht gespeichert (bewusste Produktentscheidung, siehe `SPEC.md`).

> **Datenbank: nicht zutreffend.** Diese Tabelle ist der vollständige Ersatz für ein `localStorage`-Schema in diesem Projekt — serverseitige Datenhaltung ist im nächsten Abschnitt beschrieben.

## Backend / API

Ein leichtgewichtiges FastAPI-Backend (`backend/app.py`, Python 3.12, uvicorn) verwaltet die globale, anonyme Bestenliste in SQLite (`backend/state/scores.db`, WAL-Modus, eine `sqlite3.Connection` pro Prozess via Lifespan-Hook, kein Connection-Pool). Es speichert ausschließlich freiwillige, namentliche Einträge — keine Konten, Cookies, Sessions, Geräte-IDs oder IP-Logs.

| Endpoint | Request | Antwort |
|---|---|---|
| `POST /api/scores` | `{name, anordnung, suchzeit_ms, fehlversuche, aufloesungen}` | 201 `{ok, id, rang, ist_in_top_10}`; 422 `{detail: {ok: false, grund}}` bei ungültigem Submit (z. B. `fehlversuche/aufloesungen > 0`, Zeit außerhalb 500–300000 ms); 503 bei Server-Fehler |
| `GET /api/leaderboard/{anordnung}` | `anordnung` ∈ `{alphabetical, mixed}` | 200 `{entries: [{name, suchzeit_ms}, …]}`, maximal 10 Einträge, sortiert nach `(suchzeit_ms ASC, posted_at ASC)` |

Server-seitige Validierung: `rekord_faehig` wird aus den rohen Zählern (`fehlversuche = 0 ∧ aufloesungen = 0`) neu geprüft, nicht aus einem vom Client gesendeten Bit übernommen. `CHECK`-Constraints im Schema erzwingen Namenslänge (1–32), gültige `anordnung`-Werte und den Zeitrahmen 500–300000 ms (5 Min Obergrenze).

Frontend spricht das Backend ausschließlich relativ über `/api/*` an (`src/api.ts`); ein Reverse-Proxy routet auf Port 2627. Deployment: systemd-Unit `abcgap-api.service` unter `deploy/`, dokumentiert in `backend/README.md`.

## PWA / Offline-Verhalten

`vite-plugin-pwa` (`vite.config.ts`) generiert Manifest und Service Worker:

- `registerType: 'autoUpdate'` — neue Versionen werden automatisch übernommen, ohne Nutzerinteraktion.
- `navigateFallback: '/index.html'` (Workbox) — jede Navigation liefert die gecachte App-Shell aus, passend zur Single-Page-Charakteristik.
- Manifest: `display: 'standalone'`, deutsches `lang: 'de'`, eigenes Farbschema (`background_color`/`theme_color` passend zum Papierweiß/Kobaltblau-Theme), Icons in 192/512px + SVG.
- Nach dem ersten erfolgreichen Laden funktioniert das Spiel vollständig offline (geprüft durch `tests/pwa.spec.ts` gegen einen echten Produktionsbuild).

## ASTRYX-Integration

Die UI komponiert ausschließlich ASTRYX-Core-Komponenten (`AppShell`, `Grid`, `VStack`/`HStack`, `Button`, `TextInput`, `Switch`, `Text`, `Heading`, `Link`, `Center`) — kein rohes `<div>`. Ein eigenes neutrales Theme (`src/theme/neutralTheme.ts`, `einer-fehlt.theme.css`) liefert das Papierweiß/Tinte/Kobaltblau-Erscheinungsbild über Design-Tokens, nicht über rohe Hex-/Pixelwerte. Vor jeder UI-Änderung gilt die ASTRYX-Konvention „entdecken, nicht raten“ (`astryx build`/`component`/`docs` — siehe [`.claude/CLAUDE.md`](../.claude/CLAUDE.md)).

## Infrastructure-as-Code

> **Nicht zutreffend als IaC.** Es gibt kein Docker, kein Traefik, kein Terraform/Ansible. Deployment ist ein einzelner systemd-Unit (`deploy/abcgap.service`), der einen unprivilegierten Nginx-Prozess (`deploy/nginx.conf`) auf Port 2625 startet und `dist/` statisch ausliefert. Details und Betriebsbefehle: [`deploy/README.md`](../deploy/README.md).

## Teststrategie

Einziger Test-Seam ist die gerenderte App im echten Browser (Playwright) — keine Unit-Tests auf Komponenten-/Hook-/Reducer-Ebene. Uhr und Zufallsquelle werden am App-Rand kontrolliert, damit Zeit- und Anordnungstests deterministisch bleiben, ohne interne Module zu mocken.

| Datei | Deckt ab |
|---|---|
| `tests/game.spec.ts` | Anordnungsauswahl, Rasterinhalt, Runden-/Fehlversuchslogik, Suchzeitgrenzen, Pause/Resume, Ergebnis |
| `tests/journey.spec.ts` | Mobile-/Desktop-End-zu-End-Journeys inkl. Submit-Block, Touch-Targets, CLS |
| `tests/leaderboard.spec.ts` | Bestenliste-Rendering und Submit-Flow gegen gemockte `/api/*`-Antworten (`page.route()`) |
| `tests/api.spec.ts` | Backend-Kontrakttests gegen die echte FastAPI-Instanz (Validierung, Rang, Top-10-Cap, Tie-Breaker) |
| `tests/accessibility.spec.ts` | Tastaturbedienung, Fokus, ARIA-Live-Ansagen, automatisierte Axe-Checks, reduzierte Bewegung |
| `tests/pwa.spec.ts` | Produktionsbuild: Manifest, Service-Worker-Registrierung, Offline-Neustart |

`playwright.config.ts` deckt die Funktions-/Accessibility-/Leaderboard-Suite ab (Vite-Dev-Server als `webServer`), `playwright.api.config.ts` startet zusätzlich einen FastAPI-Testserver für `tests/api.spec.ts`, `playwright.pwa.config.ts` läuft separat gegen einen echten Produktionsbuild.

## Hermes / LLM-Systemprompts

> **Nicht zutreffend.** Das Projekt enthält keine LLM-Integration, keine Prompt-Chains und keine KI-gestützte Laufzeitlogik. Dieser Abschnitt existiert nur als bewusster Platzhalter für den Fall künftiger Erweiterung.
