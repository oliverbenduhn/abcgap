# Einer fehlt. — Produktspezifikation

## Problem Statement

Menschen ab etwa acht Jahren fehlt ein kurzes, hochwertig gestaltetes Spiel, mit dem sie ihre Kenntnis der Buchstaben A bis Z und ihre visuelle Aufmerksamkeit ohne Anmeldung, Werbung oder unnötigen Leistungsdruck spielerisch fordern können. Bestehende Buchstabenspiele wirken häufig wie Lernsoftware für Kleinkinder oder wie hektische Arcade-Spiele. Gesucht ist stattdessen eine ruhige, unmittelbar verständliche Erfahrung, die auf Smartphone und Desktop gleichermaßen gut funktioniert.

## Solution

„Einer fehlt.“ ist ein responsives, installierbares Offline-Webspiel. In jeder Runde erscheinen 25 der 26 Buchstaben A bis Z als vollständig gefülltes 5×5-Raster. Spielende nennen den fehlenden Buchstaben direkt per Tastatur. Eine Partie besteht aus zehn Runden mit zehn unterschiedlichen fehlenden Buchstaben und wahlweise alphabetischer oder gemischter Anordnung.

Das Spiel misst ausschließlich die aktive Suchzeit, zeigt während der Partie jedoch keinen laufenden Zeitwert. Fehlversuche werden freundlich zurückgewiesen und gezählt. Eine globale, anonyme Bestenliste führt die schnellsten fehlerfreien Partien je Anordnung. Die Gestaltung folgt einer hellen, typografischen Editorial-Ästhetik aus warmem Papierweiß, dunkler Tinte und Kobaltblau mit zurückhaltender Bewegung, Klang und Haptik.

## User Stories

1. Als erstmals spielende Person möchte ich sofort verstehen, dass von 26 Buchstaben einer fehlt, damit ich ohne Anleitung beginnen kann.
2. Als spielende Person möchte ich vor einer Partie zwischen alphabetischer und gemischter Anordnung wählen, damit ich die gewünschte Herausforderung erhalte.
3. Als spielende Person möchte ich die gewählte Anordnung deutlich erkennen, damit ich weiß, welche Variante ich spiele.
4. Als spielende Person möchte ich 25 vollständig gefüllte Buchstabenkarten in einem 5×5-Raster sehen, damit die Position des fehlenden Buchstabens nicht durch ein leeres Feld verraten wird.
5. Als spielende Person möchte ich ausschließlich die Großbuchstaben A bis Z durchsuchen, damit Umlaute und ß keine unklaren Sonderfälle erzeugen.
6. Als spielende Person der alphabetischen Anordnung möchte ich die vorhandenen Buchstaben lückenlos in alphabetischer Reihenfolge sehen, damit ich den Sprung zwischen zwei Buchstaben suchen kann.
7. Als spielende Person der gemischten Anordnung möchte ich die vorhandenen Buchstaben in jeder Runde neu gemischt sehen, damit die Suche abwechslungsreich bleibt.
8. Als spielende Person möchte ich in einer Partie zehn unterschiedliche fehlende Buchstaben erhalten, damit keine Runde wie eine Wiederholung wirkt.
9. Als spielende Person möchte ich meinen gefundenen Buchstaben direkt über die Tastatur nennen, damit keine zusätzliche Auswahlliste die Lösung erleichtert.
10. Als Person am Desktop möchte ich einen einzelnen Buchstabentastendruck unmittelbar als Antwort verwenden, damit der Spielfluss schnell bleibt.
11. Als Person am Smartphone möchte ich ein deutlich bezeichnetes Antwortfeld antippen und die Bildschirmtastatur verwenden, damit keine winzigen eigenen Tasten erforderlich sind.
12. Als spielende Person möchte ich eine Antwort ohne zusätzlichen Absende-Button prüfen lassen, damit jede Runde direkt reagiert.
13. Als spielende Person möchte ich, dass Eingaben außerhalb von A bis Z ignoriert werden, damit versehentliche Sondertasten das Ergebnis nicht beeinflussen.
14. Als spielende Person möchte ich bei einem Fehlversuch eine kurze, freundliche und eindeutige Reaktion erhalten, damit ich den Fehler verstehe, ohne aus dem Spielfluss zu fallen.
15. Als spielende Person möchte ich nach einem Fehlversuch dasselbe Raster weiter durchsuchen, damit ich meine Antwort korrigieren kann.
16. Als spielende Person möchte ich, dass ein Fehlversuch die Antwort nicht verrät, damit die Suche eine eigene Leistung bleibt.
17. Als spielende Person möchte ich keine künstliche Strafzeit erhalten, damit die tatsächlich zusätzlich benötigte Suchzeit die natürliche Folge des Fehlversuchs ist.
18. Als feststeckende Person möchte ich jederzeit „Lösung zeigen“ wählen können, damit ich eine Partie ohne Sackgasse fortsetzen kann.
19. Als spielende Person möchte ich erkennen, dass eine Auflösung die Partie nicht rekordfähig macht, damit die Wertung nachvollziehbar bleibt.
20. Als spielende Person möchte ich nach einer richtigen Antwort den fehlenden Buchstaben in einem kurzen Belohnungsmoment sehen, damit sich das Finden befriedigend anfühlt.
21. Als spielende Person möchte ich nach etwa 0,8 Sekunden automatisch zur nächsten Runde gelangen, damit kein unnötiger Klick den Rhythmus unterbricht.
22. Als spielende Person möchte ich während einer Partie nur den Fortschritt von eins bis zehn sehen, damit ich weiß, wie viel noch vor mir liegt.
23. Als spielende Person möchte ich während der Suche weder laufende Zeit noch Fehlversuchszahl sehen, damit ich ruhig und ohne selbst erzeugten Zeitdruck spiele.
24. Als wettbewerbsorientierte Person möchte ich meine gesamte Suchzeit nach zehn Runden sehen, damit ich meine Leistung einschätzen kann.
25. Als spielende Person möchte ich im Ergebnis meine Fehlversuche und Auflösungen erkennen, damit das Resultat transparent ist.
26. Als fehlerfrei spielende Person möchte ich eine persönliche Bestzeit erreichen können, damit sich wiederholte Partien lohnen.
27. Als spielende Person möchte ich getrennte Bestzeiten für alphabetische und gemischte Anordnung haben, damit unterschiedlich schwere Varianten fair verglichen werden.
28. Als spielende Person möchte ich, dass eine Partie mit Fehlversuch oder Auflösung keine Bestzeit setzt, damit schnelles Raten nicht belohnt wird.
29. Als spielende Person möchte ich nach dem Ergebnis dieselbe Anordnung erneut spielen können, damit ich meine Bestzeit direkt angreifen kann.
30. Als spielende Person möchte ich nach dem Ergebnis zur Auswahl zurückkehren und die Anordnung wechseln können, damit beide Varianten leicht erreichbar bleiben.
31. Als unterbrochene Person möchte ich, dass die Suchzeit beim Wechsel in den Hintergrund automatisch pausiert, damit eine Benachrichtigung meine Partie nicht verfälscht.
32. Als zurückkehrende Person möchte ich das Raster zunächst verdeckt sehen und bewusst auf „Weiter“ drücken, damit ich es nicht während der Pause studieren kann.
33. Als spielende Person möchte ich, dass nur die Zeit zwischen einem vollständig sichtbaren Raster und seiner richtigen Antwort zählt, damit Animationen und Übergänge meine Leistung nicht verfälschen.
34. Als wiederkehrende Person möchte ich meine Bestzeit in der globalen Bestenliste wiederfinden, damit Fortschritt ohne Konto sichtbar bleibt.
35. Als wiederkehrende Person möchte ich meine Klang- und Haptikeinstellung behalten, damit ich sie nicht bei jedem Besuch neu setzen muss.
36. Als datenschutzbewusste Person möchte ich ohne Konto und ohne personenbezogene Datenerfassung spielen, damit meine Nutzung privat bleibt. Ein leichtgewichtiges FastAPI-Backend speichert ausschließlich freiwillige, namentliche Bestenlisten-Einträge ohne Geräte-IDs, IPs oder Sitzungsbezug (siehe § Architektur-Backend).
37. Als mobile Person möchte ich das Spiel zum Startbildschirm hinzufügen, damit es sich wie eine eigenständige App öffnen lässt.
38. Als Person ohne Netzverbindung möchte ich ein bereits geladenes Spiel weiterhin öffnen und spielen, damit es unterwegs verfügbar bleibt.
39. Als Person mit kurzer Browserunterbrechung möchte ich meine pausierte Partie fortsetzen, damit ein App-Wechsel nicht zum Neustart zwingt.
40. Als Person nach einem Neuladen oder echten Verlassen möchte ich mit einer neuen Partie beginnen, damit keine veralteten oder manipulierbaren Zwischenstände fortgesetzt werden.
41. Als spielende Person möchte ich dezente Töne bei richtigen Antworten und Fehlversuchen hören, damit das Spiel physisch und hochwertig wirkt.
42. Als Person an einem unterstützten Smartphone möchte ich leichte haptische Rückmeldung erhalten, damit Antworten auch taktil bestätigt werden.
43. Als geräuschempfindliche Person möchte ich Klang und Haptik jederzeit gemeinsam deaktivieren können, damit ich ungestört spielen kann.
44. Als erstmals spielende Person möchte ich, dass Ton erst nach meinem bewussten Start abgespielt wird, damit die Seite beim Laden still bleibt.
45. Als tastaturnutzende Person möchte ich alle Funktionen mit sichtbarem Fokus bedienen können, damit ich keine Maus benötige.
46. Als Person mit eingeschränktem Sehvermögen möchte ich ausreichend große, kontrastreiche Buchstaben erkennen, damit ich das Raster sicher lesen kann.
47. Als farbfehlsichtige Person möchte ich Antworten und Zustände nicht nur anhand von Farbe unterscheiden, damit alle Rückmeldungen verständlich bleiben.
48. Als Screenreader-Nutzerin oder -Nutzer möchte ich Runde, Fortschritt, Antwortstatus, Pause und Ergebnis verständlich angesagt bekommen, damit ich den Ablauf nachvollziehen kann.
49. Als bewegungsempfindliche Person möchte ich bei aktivierter reduzierter Bewegung eine ruhige Alternative zu Kartenbewegungen sehen, damit das Spiel angenehm bleibt.
50. Als deutschsprachige Person möchte ich eine vollständig deutsche Oberfläche sehen, damit das Spiel sprachlich geschlossen wirkt.
51. Als Person auf Smartphone oder Desktop möchte ich ein ausgewogenes quadratisches Raster ohne horizontales Scrollen sehen, damit die Kernaufgabe auf jeder Zielgröße funktioniert.
52. Als gestaltungsbewusste Person möchte ich eine ruhige Papier-und-Tinte-Ästhetik statt einer kindlichen Lern-App sehen, damit das Spiel auch für Erwachsene attraktiv ist.

## Implementation Decisions

- Die Spiel-Anwendung selbst ist eine clientseitige Single-Page-App mit React 19, TypeScript und Vite ohne Router. Für die globale Bestenliste existiert zusätzlich ein schlankes FastAPI-Backend (siehe § Architektur-Backend); die Spiellogik bleibt vollständig im Browser.
- ASTRYX Core stellt zugängliche Oberflächen-, Typografie-, Aktions- und Layoutkomponenten bereit. Das neutrale ASTRYX-Theme bildet die Basis für ein eigenes helles Erscheinungsbild.
- Die globalen ASTRYX-Reset- und Basisstile werden einmalig am App-Einstieg geladen. Layout und Abstände verwenden ASTRYX-Komponenten sowie Design-Tokens statt roher Layout-Container oder ungebundener Farb- und Pixelwerte.
- Der sichtbare Produktname lautet „Einer fehlt.“; `abcgap` bleibt lediglich der interne Projektname.
- Das Alphabet besteht unveränderlich aus den 26 lateinischen Großbuchstaben A bis Z. Umlaute und ß sind ausgeschlossen.
- Ein Raster enthält genau 25 gefüllte Felder und genau einen fehlenden Buchstaben. Es gibt kein optisch leeres Lösungsfeld.
- In alphabetischer Anordnung bleiben die sichtbaren Buchstaben von links nach rechts und oben nach unten sortiert; nach dem fehlenden Buchstaben rücken alle folgenden Buchstaben auf.
- In gemischter Anordnung werden die 25 sichtbaren Buchstaben für jede Runde neu zufällig verteilt.
- Eine Partie wählt zehn unterschiedliche fehlende Buchstaben ohne Zurücklegen und behält dieselbe Anordnung für alle Runden bei.
- Die Anwendung besitzt klar getrennte Zustände für Anordnungsauswahl, aktive Runde, Antwortreaktion, Pause und Ergebnis. Diese Zustände sind keine separaten URLs.
- Die Anordnungsauswahl verwendet zwei gleichwertige große Auswahlflächen. Die gewählte Anordnung bleibt bis zur Ergebnisansicht aktiv.
- Eine einzelne Eingabe von A bis Z wird sofort geprüft. Es gibt keinen Absende-Button. Nicht alphabetische Eingaben werden ignoriert.
- Am Smartphone fokussiert ein explizites Antwortfeld eine auf einzelne Buchstaben optimierte Bildschirmtastatur; am Desktop funktionieren Buchstabentasten unmittelbar.
- Ein Fehlversuch erhöht den Fehlversuchszähler, lässt Raster und Runde aktiv, verrät den fehlenden Buchstaben nicht und fügt keine künstliche Strafzeit hinzu.
- Die Aktion „Lösung zeigen“ ist während jeder aktiven Runde erreichbar. Sie zeigt den fehlenden Buchstaben, beendet die Runde und macht die Partie nicht rekordfähig.
- Eine richtige Antwort zeigt den fehlenden Buchstaben ungefähr 0,8 Sekunden lang als großen Belohnungsmoment und wechselt danach automatisch zur nächsten Runde beziehungsweise zum Ergebnis.
- Die Suchzeit beginnt erst, wenn das Raster vollständig sichtbar und bedienbar ist, und endet mit der richtigen Antwort. Belohnungsanimationen, Auflösungen, Übergänge und Pausen werden nicht gemessen; nach einem Fehlversuch läuft sie weiter.
- Während einer Partie werden nur aktuelle Runde und Gesamtzahl der Runden angezeigt. Suchzeit und Fehlversuchszahl bleiben bis zum Ergebnis verborgen.
- Das Verbergen des Dokuments pausiert die Partie automatisch. Bei Rückkehr bleibt das Raster hinter einer Pausefläche verdeckt, bis die spielende Person bewusst fortsetzt.
- Die Ergebnisansicht zeigt Suchzeit, Fehlversuche, verwendete Auflösungen und gegebenenfalls eine neue Bestzeit. Sie bietet Aktionen zum Wiederholen derselben Anordnung und zum Wechseln der Anordnung.
- Eine Partie ist nur rekordfähig, wenn sie weder Fehlversuch noch Auflösung enthält. Der Server validiert `rekord_faehig` aus `fehlversuche = 0 ∧ aufloesungen = 0` selbst und lehnt andernfalls ab (siehe `backend/app.py`). Alphabetische und gemischte Anordnung besitzen getrennte globale Bestzeiten, die im Backend verwaltet werden.
- Persistiert werden ausschließlich die Einstellung für sensorisches Feedback und Bestenlisten-Einträge auf dem Server (siehe § Architektur-Backend). Lokale `Bestzeit` je Gerät entfällt; eine unterbrochene Partie wird nicht fortgesetzt.
- Klang und Haptik sind beim ersten Besuch aktiviert, beginnen jedoch erst nach dem bewussten Start einer Partie. Ein sichtbarer gemeinsamer Schalter deaktiviert beide; nicht unterstützte Haptik wird still toleriert.
- Die Anwendung wird als installierbare Progressive Web App mit statischem App-Shell-Caching umgesetzt und funktioniert nach dem ersten erfolgreichen Laden offline.
- Die sichtbare Oberfläche ist in Version 1 ausschließlich deutsch. Alle Oberflächentexte werden zentral gehalten, damit spätere Übersetzungen keine Komponentenstruktur ändern müssen.
- Die Gestaltung ist ausschließlich hell: warmes gebrochenes Weiß, fast schwarze Tinte und tiefes Kobaltblau als Markenakzent. Rot wird nur für Fehlversuche verwendet; Rückmeldung bleibt unabhängig von Farbe verständlich.
- Spielbuchstaben verwenden eine kräftige, hoch lesbare Groteskschrift. Titel und große Belohnungsmomente verwenden eine charaktervolle Serifenschrift. Beide Schriften werden lokal ausgeliefert.
- Animationen wirken weich und physisch, folgen jedoch `prefers-reduced-motion`. Der reduzierte Modus ersetzt Bewegung durch ruhige Zustandswechsel.
- Die Oberfläche ist Mobile First und zugleich vollständig per Desktop-Tastatur bedienbar. Zielbasis sind moderne Evergreen-Browser und Safari/iOS ab Version 16.4.
- Barrierefreiheit ist ein verbindliches Akzeptanzkriterium: Tastaturbedienung, sichtbarer Fokus, ausreichender Kontrast, nichtfarbliche Zustandsanzeige und passende Screenreader-Ansagen.
- Es gibt kein separates Tutorial. Die Startansicht erklärt das Spiel mit „25 Buchstaben sind da. Einer fehlt.“ und beim ersten Start mit „Tippe den fehlenden Buchstaben.“

## Testing Decisions

- Der einzige primäre Test-Seam ist die gerenderte Anwendung in einem echten Browser. Tests bedienen ausschließlich sichtbare beziehungsweise zugängliche Nutzeroberflächen und prüfen beobachtbares Verhalten statt interner Komponenten-, Hook- oder Reducer-Strukturen.
- Die Browser-Testumgebung kontrolliert Uhr und Zufallsquelle am App-Rand. Dadurch bleiben Zeittests reproduzierbar und alle relevanten fehlenden Buchstaben sowie Rasteranordnungen können deterministisch erreicht werden, ohne interne Spielmodule direkt zu testen.
- Akzeptanztests decken Auswahl und Beibehaltung beider Anordnungen, vollständig gefüllte Raster, alphabetische Sortierung, gemischte Verteilung und zehn eindeutige fehlende Buchstaben ab.
- Akzeptanztests decken direkte Buchstabeneingabe, Ignorieren anderer Tasten, sofortige Prüfung, Fehlversuche, richtige Antworten, Auflösung und automatische Rundenübergänge ab.
- Akzeptanztests beweisen die Grenzen der Suchzeit: Start nach sichtbarem Raster, Weiterlaufen nach Fehlversuch und Ausschluss von Pause, Auflösung, Belohnung und Übergang.
- Akzeptanztests prüfen automatische Pause beim Verbergen, verdeckte Rückkehr und bewusstes Fortsetzen ohne messbaren Zeitverlust.
- Akzeptanztests prüfen Ergebnisdaten, Rekordfähigkeit, getrennte Bestzeiten je Anordnung, Bestenlisten-Persistenz auf dem Server und den Ausschluss laufender Partien von der Persistenz.
- Die Bestenliste selbst wird auf zwei Ebenen getestet: `tests/leaderboard.spec.ts` prüft Rendering und Submit-Flow gegen gemockte `/api/*`-Antworten; `tests/api.spec.ts` prüft den Backend-Vertrag gegen eine echte, während des Testlaufs gestartete FastAPI-Instanz (`playwright.api.config.ts`, siehe § Architektur-Backend).
- Akzeptanztests prüfen Klang-/Haptikschalter anhand des auslösenden Verhaltens und stellen sicher, dass vor dem ersten bewussten Start kein Ton abgespielt wird.
- Akzeptanztests prüfen Responsive-Verhalten an repräsentativen Smartphone- und Desktop-Viewports ohne horizontales Scrollen oder abgeschnittene Kernaktionen.
- Akzeptanztests prüfen vollständige Tastaturbedienung, Fokusreihenfolge, zugängliche Namen, Live-Ansagen, nichtfarbliche Rückmeldung und reduzierte Bewegung. Automatisierte Accessibility-Prüfungen ergänzen, ersetzen aber keine konkreten Bedienpfade.
- Ein Produktions-Browserlauf prüft Installationseigenschaften, Manifest, Service-Worker-Aktivierung und erneutes Starten der bereits geladenen App ohne Netzwerk.
- Gute Tests bleiben robust gegen rein visuelle Umgestaltung: Sie selektieren nach zugänglichen Rollen, Namen und sichtbaren Zuständen und vermeiden Snapshots von Markup oder ASTRYX-Interna.
- Es gibt keinen bestehenden Anwendungscode und keine Testhistorie als Prior Art. Der neue Browser-Seam ist daher die erste und bewusst höchste Testgrenze des Projekts.

## Out of Scope

- Benutzerkonten, Anmeldung, Synchronisation zwischen Geräten
- Soziale Funktionen, Teilen oder Mehrspielermodus jenseits der anonymen Bestenliste
- Umlaute, ß, andere Alphabete oder frei konfigurierbare Zeichensätze
- Weitere Anordnungen, Schwierigkeitsstufen, Rundenzahlen oder Zeitlimits
- Sichtbarer Countdown oder sichtbare laufende Suchzeit
- Punkte, kombinierte Scores, Serien, Verläufe, Fehleranalysen oder umfangreiche Statistiken
- Wiederaufnahme einer Partie nach Neuladen oder vollständigem Verlassen
- Dunkelmodus oder alternative Farbschemata
- Weitere Oberflächensprachen in Version 1
- Separates Tutorial, Onboarding-Ablauf oder redaktionelle Begleitwebsite
- Unterstützung sehr alter Browser vor der definierten modernen Zielbasis
- Native iOS- oder Android-Anwendungen
- Festlegung eines Hosting-Anbieters oder einer Produktionsdomain

## Further Notes

- Das Projekt besitzt bereits ASTRYX Core, das neutrale Theme und die ASTRYX CLI in Version 0.1.6. React, React DOM, Vite, TypeScript, PWA- und Testwerkzeuge müssen beim Aufbau des App-Gerüsts ergänzt werden.
- Die kanonischen Domänenbegriffe stehen im Projektglossar. Spezifikation und Implementierung sollen insbesondere „Alphabet“, „Anordnung“, „Runde“, „Partie“, „Fehlversuch“, „Auflösung“, „Suchzeit“ und „Bestzeit“ konsistent verwenden.
- Die ASTRYX-Konvention lautet „entdecken, nicht raten“: Vor der UI-Implementierung werden passende Komponenten und ihre Props mit der CLI untersucht. ASTRYX hat für diese spezielle Spieloberfläche kein direkt passendes Seitentemplate; das Raster wird daher aus den vorgesehenen Layout-, Typografie- und Aktionskomponenten komponiert.
- Ein ADR ist derzeit nicht erforderlich. Die bisher getroffenen Entscheidungen sind entweder leicht umkehrbar, für den Projektkontext nicht überraschend oder nicht das Ergebnis eines schwerwiegenden Architekturkonflikts.
- Die Spezifikation ist inhaltlich bereit für die Kennzeichnung `ready-for-agent`, sobald ein Projekt-Issue-Tracker verbunden oder angelegt ist.
