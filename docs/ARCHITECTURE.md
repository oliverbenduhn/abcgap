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

`phase: GamePhase` in `src/App.tsx` treibt die gesamte UI. Übergänge:

```mermaid
stateDiagram-v2
    [*] --> selection
    selection --> playing: Anordnung gewählt (startGame)
    playing --> celebrating: richtige Antwort (submitAnswer/revealSolution)
    playing --> paused: Dokument verborgen
    celebrating --> paused: Dokument verborgen
    celebrating --> playing: nächste Runde (nach ~800ms)
    celebrating --> finished: Runde 10 abgeschlossen (nach ~800ms)
    paused --> playing: Weiter (resumeGame)
    paused --> celebrating: Weiter (resumeGame)
    paused --> finished: Weiter (resumeGame)
    finished --> playing: Wiederholen (startGame)
    finished --> selection: Anordnung wechseln (switchArrangement)
    playing --> playing: Fehlversuch (Antwort falsch)
```

Wichtige Invarianten (siehe `completeRound`, `stopRoundClock` in `src/App.tsx`):

- **Suchzeit** läuft nur während `playing`, akkumuliert in `currentRoundSearchTime`/`totalSearchTime` (Refs, nicht State — vermeidet Re-Render-Overhead beim Ticken). Pausen, Belohnungsanimation (`celebrating`) und Übergänge zählen nicht mit.
- **Pause** wird ausschließlich über `document.visibilitychange` ausgelöst, nie manuell. Beim Wiedereinstieg bleibt das Raster hinter der Pausefläche verdeckt, bis `resumeGame()` bewusst aufgerufen wird; `resumePhase` merkt sich, wohin zurückgekehrt wird (`playing`, `celebrating` oder `finished`).
- **Rekordfähigkeit** einer Partie erfordert `failedAttempts === 0 && revelations === 0` und keine Auflösung in der letzten Runde.
- Ein Neuladen der Seite verwirft den laufenden Zustand vollständig — es gibt bewusst keine Wiederaufnahme über einen Reload hinaus (siehe *Out of Scope* in `SPEC.md`).

## Persistenz (lokale „Datenschicht“)

Es gibt keine Datenbank und keinen Server-State. Die einzige Persistenz ist `localStorage` mit zwei Schlüsseln (`src/App.tsx`):

| Schlüssel | Inhalt | Form |
|---|---|---|
| `einer-fehlt:best-times` | Bestzeiten je Anordnung | JSON `{ alphabetical?: number, mixed?: number }` (Millisekunden) |
| `einer-fehlt:sensory-feedback` | Klang-/Haptik-Einstellung | String `"true"` / `"false"` |

Laufende Partien, Verläufe und Statistiken werden nicht gespeichert (bewusste Produktentscheidung, siehe `SPEC.md`).

> **Datenbank: nicht zutreffend.** Diese Tabelle ist der vollständige Ersatz für ein Datenbankschema in diesem Projekt — es existiert keine weitere Datenhaltung.

## Backend / API

> **Nicht zutreffend.** Es gibt keinen Anwendungsserver, keine API-Endpunkte und keine Authentifizierung. Alle Spiellogik läuft im Browser. Die einzige Netzwerkkommunikation ist das initiale Laden statischer Assets (HTML/JS/CSS/Icons) sowie das Service-Worker-Caching für Offlinebetrieb.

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
| `tests/game.spec.ts` | Anordnungsauswahl, Rasterinhalt, Runden-/Fehlversuchslogik, Suchzeitgrenzen, Pause/Resume, Ergebnis & Bestzeiten |
| `tests/accessibility.spec.ts` | Tastaturbedienung, Fokus, ARIA-Live-Ansagen, automatisierte Axe-Checks, reduzierte Bewegung |
| `tests/pwa.spec.ts` | Produktionsbuild: Manifest, Service-Worker-Registrierung, Offline-Neustart |

`playwright.config.ts` deckt die Funktions-/Accessibility-Suite ab, `playwright.pwa.config.ts` läuft separat gegen einen echten Produktionsbuild.

## Hermes / LLM-Systemprompts

> **Nicht zutreffend.** Das Projekt enthält keine LLM-Integration, keine Prompt-Chains und keine KI-gestützte Laufzeitlogik. Dieser Abschnitt existiert nur als bewusster Platzhalter für den Fall künftiger Erweiterung.
