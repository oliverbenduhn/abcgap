# Einer fehlt.

Ein schnelles, deutschsprachiges Buchstaben-Suchspiel: 25 der 26 Großbuchstaben A–Z erscheinen in einem 5×5-Raster, ein Buchstabe fehlt. Spielende tippen den fehlenden Buchstaben — per Tastatur am Desktop, per Bildschirmtastatur am Smartphone. Eine Partie besteht aus zehn Runden; gemessen wird die reine Suchzeit.

Läuft clientseitig als installierbare, offlinefähige Progressive Web App. Kein Backend, kein Konto, keine Serverkomponente.

Siehe [`SPEC.md`](./SPEC.md) für die vollständige Produktspezifikation, [`CONTEXT.md`](./CONTEXT.md) für das Domänenglossar und [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) für die technische Architektur.

## Tech-Stack

| Bereich | Wahl |
|---|---|
| UI-Framework | React 19 + TypeScript |
| Build/Dev-Server | Vite 8 (`@vitejs/plugin-react-swc`) |
| Design-System | ASTRYX Core (`@astryxdesign/core`), neutrales Theme |
| PWA | `vite-plugin-pwa` (Service Worker, Manifest) |
| Fonts | Atkinson Hyperlegible Next, Newsreader (lokal via `@fontsource-variable`) |
| Tests | Playwright (App-Akzeptanztests + separate PWA-Produktionstests), `@axe-core/playwright` |
| Produktions-Hosting | Nginx (unprivilegiert) hinter systemd, Port 2625 |

Kein Router, kein Backend, keine Datenbank — die Anwendung ist eine reine Single-Page-Client-App.

## Voraussetzungen

- Node.js (aktuelle LTS-Version) und npm
- Für Produktionsdeployment: Linux mit systemd und `nginx`-Binary (siehe [`deploy/README.md`](./deploy/README.md))

## Quickstart

```sh
npm install

# Entwicklung
npm run dev          # Vite-Dev-Server mit HMR

# Typprüfung
npm run typecheck

# Produktions-Build
npm run build         # tsc -b && vite build → dist/
npm run preview        # Build lokal unter Vite-Preview-Server ansehen

# Theme-Artefakte nach Änderungen an neutralTheme.ts neu erzeugen
npm run theme:build

# Tests (Playwright, benötigt vorher `npx playwright install`)
npm run test          # App- + PWA-Tests
npm run test:app        # nur Funktions-/Accessibility-Akzeptanztests
npm run test:pwa        # nur Produktions-PWA-Test (Installierbarkeit, Offline)
npm run test:headed      # App-Tests mit sichtbarem Browser
```

## Deployment

Produktionsbuilds werden von einem dedizierten, unprivilegierten Nginx-Prozess unter systemd auf Port `2625` ausgeliefert — kein Docker, kein Reverse-Proxy wie Traefik. Details, Restart- und Log-Befehle: [`deploy/README.md`](./deploy/README.md).

Kurzform nach Codeänderungen:

```sh
npm run build
sudo systemctl restart abcgap.service
```
