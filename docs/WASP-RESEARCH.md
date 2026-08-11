# Wasp – Faktenbericht zur Migrationsentscheidung

> Recherchedatum: 2026-07-31 · Alle URLs am 2026-07-31 abgerufen
> Repository: [/home/oliver/abcgap](file:///home/oliver/abcgap) (Spiel „Einer fehlt.")
> Primärquellen: [wasp.sh](https://wasp.sh/) (offizielle Doku & Blog), [github.com/wasp-lang/wasp](https://github.com/wasp-lang/wasp) (Repo, Releases, Issues), Quellcode-Belege innerhalb der Docs.

## 0. Aktueller Stack des Projekts (Ist-Zustand)

Aus `/home/oliver/abcgap/package.json`, `SPEC.md`, `docs/ARCHITECTURE.md`, `backend/app.py`, `vite.config.ts` und `deploy/`:

| Bereich | Tatsächlich vorhanden |
|---|---|
| Frontend | React 19.2 + TypeScript 5.9, Vite 8 (`@vitejs/plugin-react-swc`), PWA (`vite-plugin-pwa`) |
| Backend | **Minimal**: FastAPI 0.115.5 + Uvicorn; nur zwei Bestenlisten-Endpunkte |
| Datenbank | **SQLite** via Python-`sqlite3` (`backend/state/scores.db`), ausschließlich für globale Bestzeiten |
| Auth | **keine** – kein Login, keine User-Entity, kein Account-Konzept |
| Tests | Node-Test-Runner für Pure-TypeScript; Playwright für App, echte API und Produktions-PWA; Axe für Accessibility |
| Deployment | Statischer Client per unprivilegiertem Nginx/systemd; FastAPI separat per Uvicorn/systemd; kein Docker |

Das Spiel ist eine **clientseitige SPA/PWA mit einem sehr schmalen Backend-Modul (Bestenliste)**. Es ist keine typische daten- und accountlastige Full-Stack-Anwendung. Genau dort automatisiert Wasp am meisten; hier ist dieser Hebel klein.

## 1. Was Wasp ist (Definition & Kernmodell)

- Wasp ist „ein opinionated full-stack JS/TS Web-App-Framework, das React, Node.js und Prisma unter der Haube nutzt“ — Zitat: *„It takes care of all three major parts of a web application: client (front-end), server (back-end) and database.“* ([wasp.sh/docs](https://wasp.sh/docs), Zugriff 2026-07-31)
- **Architektur**: Die Wasp-Dokumentation beschreibt einen Compiler, der die App-Spec (`*.wasp.ts`) plus User-JS/TS liest und Client-, Server- und Deployment-Code erzeugt. Der aktuelle Compiler-Quellbaum ist überwiegend Haskell; das ist für die Nutzung aber Implementierungsdetail. ([Einführung](https://wasp.sh/docs), [Repository](https://github.com/wasp-lang/wasp), Zugriff 2026-07-31)
- **Stack-Realität** (Doku-Originaltext): „Wasp is using **React**, **Node.js** and **Prisma** under the hood“ — gleiche Quelle [wasp.sh/docs](https://wasp.sh/docs).
- Spec wird seit v0.24 in **TypeScript** geschrieben (`main.wasp.ts` mit `@wasp.sh/spec`); vorher eigene DSL. Begründung und Migrationspfad: [wasp.sh/blog/2026/05/13/new-language-for-web-dev-was-a-mistake](https://wasp.sh/blog/2026/05/13/new-language-for-web-dev-was-a-mistake) und [wasp.sh/blog/2026/06/15/wasp-typescript-spec](https://wasp.sh/blog/2026/06/15/wasp-typescript-spec) (Zugriff 2026-07-31).

## 2. Aktuelle Stabilität & Reife

- **Version**: `v0.25.0` ist die aktuelle Latest-Version laut [github.com/wasp-lang/wasp/releases](https://github.com/wasp-lang/wasp/releases), Zugriff 2026-07-31.
- **Breaking Changes** in 0.25.0 (gleiche Quelle):
  - Vite v8 (passt zum aktuellen Repo)
  - TypeScript v6
  - React Router v7 → v8
  - Entfernung interner `wasp/...`-Pfade außerhalb des dokumentierten Public API (PR #4351)
- **GitHub-Sichtbarkeit**: 18,6k Stars, 1,5k Forks laut Repo-Banner auf [github.com/wasp-lang/wasp](https://github.com/wasp-lang/wasp), Zugriff 2026-07-31.
- **Beta-Status** explizit bestätigt im Blogpost „What’s next?“: *„we are still keeping Wasp in Beta till we fully flesh out the spec side of the story and also bring all the parts of it to the level we are satisfied with.“* ([wasp.sh/blog/2026/06/15/wasp-typescript-spec](https://wasp.sh/blog/2026/06/15/wasp-typescript-spec), Zugriff 2026-07-31). Wasp 1.0 ist im Roadmap-Projekt unter „In development / Planned“ ([github.com/orgs/wasp-lang/projects/5](https://github.com/orgs/wasp-lang/projects/5), Zugriff 2026-07-31: 0 Items „Ready for development“).
- **Fazit Reife**: Aktiv, große Community, dokumentiert, aber **nicht 1.0**, jede Minor-Version darf Breaking Changes enthalten. Akzeptabel für Greenfield-Produkte mit klarer Roadmap-Begleitung; riskant als Fundament für ein wartungsarmes Bestandsprojekt.

## 3. Unterstützter Stack (was passt, was nicht)

| Bereich | Wasp-Support | Passt zum Repo? |
|---|---|---|
| Frontend React | Ja, **React 19 + Vite 8 + React Router 8** (genau die Versionen, die 0.25.0 nutzt – [Releases](https://github.com/wasp-lang/wasp/releases)) | ✅ exakte Übereinstimmung |
| Backend Node.js | Ja, **Express-basiert**, vom Compiler generiert ([wasp.sh/docs](https://wasp.sh/docs)) | ⚠ Repo hat aktuell **Python/FastAPI**, nicht Node |
| Datenbank | **SQLite (Dev only)** + **PostgreSQL (Production)** via Prisma ([wasp.sh/docs/data-model/databases](https://wasp.sh/docs/data-model/databases), Zugriff 2026-07-31) | ⚠ SQLite vorhanden, aber nur Dev; **Postgres in Prod erzwungen** |
| ORM | **Prisma ausschließlich** (gleiche Quelle); Roadmap erwähnt Drizzle als mögliche künftige Option ([wasp.sh/blog/2026/06/15/wasp-typescript-spec](https://wasp.sh/blog/2026/06/15/wasp-typescript-spec)) | ❌ Repo nutzt Raw `sqlite3` |
| Auth | Eingebaut: Email, Username+Pass, Google, GitHub, Slack, Discord, Keycloak ([wasp.sh/docs/auth/overview](https://wasp.sh/docs/auth/overview), Zugriff 2026-07-31) | ➖ Repo hat aktuell keine Auth |
| E-Mail | Provider Email/Resend; Resend neu in 0.25.0 ([Releases](https://github.com/wasp-lang/wasp/releases)) | ➖ irrelevant |
| Jobs/Cron | „Async processing jobs out-of-the-box“ ([wasp.sh/docs](https://wasp.sh/docs)) | ➖ irrelevant |

**Quellen-Belege**:
- *„Wasp supports multiple database backends. … The default database Wasp uses is SQLite. … When you use the SQLite database, Wasp sets the DATABASE_URL environment variable for you. SQLite is a great way to get started with a new project because it doesn't require any configuration, but Wasp can only use it in development. Once you want to deploy your Wasp app to production, you'll need to switch to PostgreSQL and stick with it.“* ([wasp.sh/docs/data-model/databases](https://wasp.sh/docs/data-model/databases))
- Postgres-Switch-Doku ist explizit für Production *„To run your Wasp app in production, you'll need to switch from SQLite to PostgreSQL“* (gleiche Quelle).

## 4. Python/FastAPI – die kritische Inkompatibilität

Wichtigste Erkenntnis für die Migrationsentscheidung:

- **Wasp-Server ist Node.js/Express**, generiert vom Compiler. Es gibt *keinen* offiziellen Pfad, einen Python-Backend innerhalb der Wasp-Spec zu betreiben.
- Offizielles Issue [wasp-lang/wasp#1940 „Add support for Python backend“](https://github.com/wasp-lang/wasp/issues/1940), Zugriff 2026-07-31: **Status „Open“**, gelabelt `idea / major feature / research`. Maintainer-Kommentar (Zitat): *„Right now, Python can already be used, even though it is not supported directly by Wasp. One way is to run a Python server as a (micro)service, on your own, and then call its API from Wasp's JS/TS code. But you have to spin and manage that service on your own.“*
- Community-Workaround (zitiert im selben Issue): „I have a separate Dockerfile for FastAPI deployment … I call the FastAPI routes from node code. One can host the FastAPI docker either in same machine as node or in a separate machine as per their need. **This is the approach which is currently working for me**.“ — das ist eine *Insellösung*, nicht der Wasp-Weg.
- Verwandte Roadmap-Issues sind offen: [#1074 „Transparent support for different languages and runtimes“](https://github.com/wasp-lang/wasp/issues/1074) und [#2894 „Polyglot (spec, server)“](https://github.com/wasp-lang/wasp/issues/2894) (verlinkt aus #1940).

**Konsequenz für das Repo**: Das bestehende FastAPI+SQLite-Backend für die globale Bestenliste müsste **entweder** in Node/Prisma-Code portiert werden (zwei Endpunkte, ~150 LoC – kleiner Aufwand) **oder** als externer Microservice neben Wasp weiterlaufen. Variante 1 ist im Wasp-Geist; Variante 2 entspricht dem dokumentierten Workaround, verliert aber die meisten Wasp-Vorteile (Auth, Types, ORM-Integration).

## 5. Testbarkeit / E2E

- Wasp 0.25 integriert Client-Tests über **Vitest 4.1** (`wasp test client`).
- Die offizielle Doku sagt zugleich ausdrücklich: **Für serverseitigen Anwendungscode bietet Wasp derzeit keinen eigenen Testweg**. Das ist für dieses Projekt relevant, weil seine echten FastAPI-Kontrakttests heute eine besonders starke Grenze bilden. ([Testing](https://wasp.sh/docs/project/testing), Zugriff 2026-07-31)
- Playwright wird durch Wasp nicht ausgeschlossen. Die Wasp-CI-Doku zeigt Playwright für End-to-End-Tests, und die vorhandenen browserbasierten Spiel-, Accessibility- und PWA-Journeys können grundsätzlich weiterverwendet werden. ([CI/CD](https://wasp.sh/docs/deployment/ci-cd), Zugriff 2026-07-31)
- **Konsequenz für das Repo**: Die UI- und PWA-Tests sind portabel. Für die portierte Node/Prisma-Bestenliste müsste man den heutigen externen HTTP-Kontrakttest gegen einen gestarteten Wasp-Server bewusst beibehalten; Wasp nimmt diese Arbeit nicht ab. Außerdem dürfen `wasp test` und `wasp start` laut Doku nicht parallel auf dasselbe `.wasp/out` zugreifen.

## 6. Self-hosted Deployment

- Vollständig dokumentiert in [Self-hosted](https://wasp.sh/docs/deployment/deployment-methods/self-hosted), Zugriff 2026-07-31.
- `wasp build` erzeugt die deploybare Anwendung unter `.wasp/out`; der statische Client liegt unter `.wasp/out/web-app`, für den Node-Server wird ein Dockerfile erzeugt. Das genaue Verzeichnislayout ist generatorabhängig und sollte nicht als eigene stabile API behandelt werden.
- Die dokumentierte Produktionsarchitektur besteht aus **statischem Client + Node/Express-Server + PostgreSQL**. Self-hosting ist mit oder ohne Docker möglich; ohne Docker muss man den generierten Docker-Aufbau selbst nachbilden.
- **Konsequenz für Repo**: Nginx und Reverse Proxy können bleiben. Docker ist nicht technisch erzwungen, aber die bestehende kleine systemd-Lösung müsste um einen Node-Dienst und zwingend um PostgreSQL erweitert werden; der aktuelle SQLite-Backup-Pfad entfällt. Das ist mehr Ops-Komplexität als heute.

## 7. Migration vs. Greenfield

Die offizielle Doku enthält Migrationsanleitungen **zwischen Wasp-Versionen** und von JavaScript zu TypeScript, aber keinen dokumentierten Brownfield-Importer für eine bestehende React/FastAPI-Anwendung. Der praktische Weg wäre daher ein **neues Wasp-Gerüst mit selektiv übernommenem Code**:

- React-Komponenten, CSS, Pure-TypeScript-Domänenmodule, Assets und Copy können weitgehend übernommen werden.
- `src/main.tsx` entfällt als eigener Bootstrap; die App muss als Wasp-Page/Route registriert und der Theme-Provider ggf. über Root-Component oder Page angebunden werden.
- `vite.config.ts` braucht `wasp()` als ersten Plugin-Eintrag. `vite-plugin-pwa` akzeptiert Vite 8 als Peer; Wasp erlaubt zusätzliche Plugins. Es gibt aber **keine Wasp-spezifische PWA-Doku oder Starter-Vorlage**, daher sind Service Worker, Manifest und Offline-Akzeptanz neu zu verifizieren.
- Wasp erzwingt bestimmte Vite-Werte, insbesondere `build.outDir = .wasp/out/web-app/build`, `base` und `envPrefix`. Das jetzige `dist/`-Deployment und die PWA-Tests müssen angepasst werden. ([Custom Vite Config](https://wasp.sh/docs/project/custom-vite-config), Zugriff 2026-07-31)
- Das FastAPI-Backend wird nicht eingebettet: Entweder bleiben zwei Server bestehen, oder die zwei Endpunkte werden nach Node/Express bzw. Wasp-Operations portiert.
- Die Produktionsdaten müssen von SQLite nach PostgreSQL übertragen werden. Die Wasp-Doku zur SQLite→PostgreSQL-Umstellung löscht alte SQLite-Migrationen und startet eine neue PostgreSQL-Historie; sie migriert vorhandene Datensätze nicht automatisch.
- Das bestehende DB-Schema hat mehrere `CHECK`-Constraints. Prisma/Wasp kann dafür bei Bedarf eine `--create-only`-Migration erzeugen, deren SQL man manuell ergänzt; dieser Schutz entsteht nicht allein durch TypeScript-Typen.
- Der Host erfüllt Node 24 bereits, Wasp 0.25 verlangt aber Node `>=24.14.1`, TypeScript 6.0.3 und von Wasp verwaltete Versionen u. a. für React/Vite/Prisma. Das Projekt liegt nah dran, übernimmt damit aber Wasp als zusätzlichen Versions-Gatekeeper.

## 8. Stärken von Wasp (relativ zu diesem Repo)

1. **Stack-Konsistenz**: React + Node + Prisma + Postgres aus einem Guss, weniger Lib-Jonglieren ([wasp.sh/docs](https://wasp.sh/docs)).
2. **Full-Stack-Typsicherheit**: „full-stack type safety“ als Feature beworben ([wasp.sh/docs](https://wasp.sh/docs)).
3. **Schneller Onboarding-Pfad für neue Apps**: Auth, CRUD, Jobs in Minuten statt Tagen.
4. **Aktive Community** (~18,6k Stars, Discord), gute Doku, ehrliche „mistake“-Posts ([wasp.sh/blog/2026/05/13/new-language-for-web-dev-was-a-mistake](https://wasp.sh/blog/2026/05/13/new-language-for-web-dev-was-a-mistake)).
5. **Moderne Defaults**: React 19, Vite 8, TS 6, React Router 8 – passt 1:1 zum aktuellen Repo.

## 9. Schwächen / Risiken (relativ zu diesem Repo)

1. **0.25.0 ist nicht 1.0**; jede Minor-Version kann Breaking Changes enthalten (Belege: Release Notes, s. Abschnitt 2).
2. **Python-Backend nicht unterstützt** – erzwingt entweder Portierung der Bestenlisten-API auf Node/Express+Prisma oder einen unintegrierten Dual-Stack (Issue #1940, offen seit 2024).
3. **SQLite nur Development, PostgreSQL in Production erzwungen** – das aktuelle Production-Setup hat keine PostgreSQL-Instanz; die Migration schafft einen neuen DB-Dienst.
4. **Brownfield-Aufwand**: FastAPI wird nicht importiert, die PWA-Buildgrenze muss neu integriert und die Daten müssen separat übertragen werden.
5. **Framework-/Compiler-Abhängigkeit**: `main.wasp.ts`, generierte SDK-Imports, Build-Pfade und Wasp-CLI werden Teil jedes Entwicklungs-, Test- und Deploymentpfads. Ejecting ist möglich, aber danach besitzt man den generierten React/Node-Code selbst.
6. **Dependency-Gatekeeping**: React, Prisma, Vite und weitere Kernabhängigkeiten sind von Wasp in getesteten Versionen vorgegeben; Overrides sind möglich, laut Doku aber für Produktion nicht empfohlen.
7. **Fehlender Nutzen im Produktumfang**: Auth, Jobs und E-Mail sind bewusst nicht gefordert. Die bloße Verfügbarkeit dieser Funktionen ist kein Migrationsgrund.

## 10. Bewertungsmatrix

Bewertung: `++` klar besser, `+` leicht besser, `0` neutral, `-` schlechter, `--` klar schlechter – jeweils **für den heutigen Projektumfang**.

| Kriterium | Heute | Nach Wasp | Urteil |
|---|---|---|---|
| Frontend/PWA | React/Vite/PWA läuft und ist E2E geprüft | React/Vite bleiben; Bootstrap, Output und Offline-Pfad müssen neu integriert werden | `-` |
| API-Boilerplate | 99 Zeilen Client-Wrapper + 174 Zeilen FastAPI | Generierte Operations/RPC könnten etwas Glue sparen | `+` |
| Runtime-Validierung | Pydantic + SQL-`CHECK`s | Muss in Node weiter explizit gebaut werden; Type Safety ersetzt keine Trust-Boundary-Validierung | `0` bis `-` |
| Produktionsdatenbank | Eine SQLite-Datei, WAL, simpler Backup-Pfad | PostgreSQL ist Pflicht | `--` |
| Betrieb | Zwei kleine systemd-Dienste, kein Container | Statischer Client + Node-Server + PostgreSQL; Docker optional | `--` |
| Auth/Jobs/E-Mail | Nicht benötigt und ausdrücklich out of scope | Stark eingebaut | `0` – ungenutzter Nutzen |
| Tests | Echte UI-, API-, PWA- und A11y-Grenzen vorhanden | UI/E2E portabel; keine eingebaute Server-Test-Unterstützung | `-` |
| Framework-Risiko | Direkte Mainstream-Bausteine | Aktives, aber Beta-/0.x-Framework; nur aktueller Major erhält Security-Updates | `--` |
| Full-Stack-Typen | Client/Server-Vertrag manuell doppelt | Wasp generiert Typfluss | `++` |
| Änderungsbedarf heute | Kein Architekturproblem erkennbar | Rewrite/Portierung ohne aktuelle Produktanforderung | `--` |

**Gesamturteil: derzeit nicht umstellen.** Der eine echte Gewinn – generierte Full-Stack-Typen – rechtfertigt weder PostgreSQL noch Node-Backend-Port, PWA-Neuintegration und zusätzliche Framework-Abhängigkeit.

## 11. Entscheidungsschwelle

Wasp sollte erst neu bewertet werden, wenn mindestens zwei dieser Punkte konkrete, finanzierte Anforderungen sind:

1. Benutzerkonten/Autorisierung werden wirklich Teil des Produkts.
2. Es entstehen mehrere datenlastige CRUD-Bereiche statt nur zwei Bestenlisten-Endpunkte.
3. E-Mail, wiederkehrende Jobs oder WebSockets werden gebraucht.
4. Das Team will Python bewusst verlassen und PostgreSQL ohnehin betreiben.
5. Die aktuelle manuelle Client/Server-Vertragsarbeit verursacht messbar wiederkehrende Fehler oder Entwicklungszeit.
6. Wasp erreicht 1.0 bzw. der Beta-/Upgrade-Aufwand ist für das Projekt ausdrücklich akzeptiert.

Dann: kein Big-Bang-Umbau. Zuerst ein **wegwerfbarer Spike außerhalb des Produktcodes**: bestehende `App` als eine Wasp-Page, beide Score-Endpunkte in Node/Postgres, `vite-plugin-pwa`, bestehende Playwright-API- und Offline-Suite, anschließend Build und self-hosted Preview. Nur wenn alle heutigen Akzeptanztests unverändert grün werden und der Betrieb tatsächlich einfacher ist, lohnt die Migration.

## 12. Empfehlung

**Nicht migrieren und auch keinen Hybrid einführen.** Der aktuelle Stack ist bereits die Ponytail-Lösung: statischer, offlinefähiger React-Client; zwei API-Endpunkte; eine SQLite-Datei; direkte systemd-Dienste. Wasp löst hier überwiegend Probleme, die laut `SPEC.md` bewusst nicht existieren.

Wasp ist dagegen eine gute Kandidatin für ein **neues** auth-/CRUD-lastiges Produkt im React/Node/Postgres-Stack. Falls die Produktgrenze von „Einer fehlt.“ später dorthin kippt, die Entscheidung mit dem Spike aus Abschnitt 11 wieder öffnen – nicht vorher.

## 13. Quellenverzeichnis (alle Zugriffsdatum 2026-07-31)

- https://wasp.sh/docs – Framework-Übersicht und Stack
- https://wasp.sh/docs/general/spec – Wasp-Spec und Referenzimporte
- https://wasp.sh/docs/project/custom-vite-config – Vite-Plugin, erzwungene Optionen, zusätzliche Plugins
- https://wasp.sh/docs/project/dependencies – Wasp-verwaltete Dependency-Versionen und Overrides
- https://wasp.sh/docs/project/testing – Client-/Server-Testunterstützung
- https://wasp.sh/docs/data-model/databases – SQLite nur Development, PostgreSQL in Production
- https://wasp.sh/docs/data-model/prisma-file – Prisma-Anbindung und unterstützte Provider
- https://wasp.sh/docs/data-model/operations/overview – Queries und Actions
- https://wasp.sh/docs/advanced/apis – benutzerdefinierte HTTP-Endpunkte als Node/Express-Code
- https://wasp.sh/docs/auth/overview – optionale Auth-Funktionen
- https://wasp.sh/docs/deployment/deployment-methods/self-hosted – Self-hosting
- https://wasp.sh/docs/deployment/ci-cd – Playwright in CI/CD
- https://wasp.sh/docs/migration-guide – Wasp-0.24→0.25-Migration
- https://github.com/wasp-lang/wasp – Repo, Beta-/Projektstatus und Security Policy
- https://github.com/wasp-lang/wasp/releases/tag/v0.25.0 – aktuelle Release Notes
- https://github.com/wasp-lang/wasp/issues/1940 – Python-Backend-Support (offen)
- https://github.com/wasp-lang/wasp/issues/1074 – mehrere Sprachen/Runtimes (offen)
- https://github.com/wasp-lang/wasp/issues/2894 – Polyglot-Experiment (offen)
- https://www.prisma.io/docs/orm/prisma-migrate/workflows/customizing-migrations – manuell angepasste SQL-Migrationen

---

**Verifizierbarer Handle**: `/home/oliver/abcgap/docs/WASP-RESEARCH.md`
