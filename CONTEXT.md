# Einer fehlt.

Ein schnelles Suchspiel, in dem Spielende den fehlenden Buchstaben eines Alphabets in einem 5×5-Raster erkennen.

## Sprache

**Alphabet**:
Die 26 lateinischen Großbuchstaben A bis Z. Umlaute und ß gehören in diesem Spiel nicht zum Alphabet.
_Vermeiden_: deutsches Alphabet, Zeichensatz

**Fehlender Buchstabe**:
Der einzige Buchstabe des Alphabets, der in einem Raster nicht erscheint. Innerhalb einer Partie ist jeder fehlende Buchstabe eindeutig.
_Vermeiden_: gesuchter Buchstabe, Lösungsbuchstabe

**Anordnung**:
Die gewählte Verteilung der 25 sichtbaren Buchstaben im Raster: entweder alphabetisch oder gemischt.
_Vermeiden_: Modus, Schwierigkeit

**Alphabetische Anordnung**:
Die sichtbaren Buchstaben stehen von links nach rechts und oben nach unten in alphabetischer Reihenfolge; an der Stelle des fehlenden Buchstabens rücken die folgenden Buchstaben auf.

**Gemischte Anordnung**:
Die sichtbaren Buchstaben werden in jeder Runde zufällig auf die 25 Felder verteilt.
_Vermeiden_: zufälliger Modus

**Antwort**:
Der einzelne Buchstabe, den Spielende als fehlenden Buchstaben einer Runde nennen.
_Vermeiden_: Lösung, Eingabe, Tipp

**Runde**:
Eine einzelne Suche in einem neu erzeugten 5×5-Raster, die mit einer richtigen Antwort oder einer Auflösung endet.
_Vermeiden_: Level, Aufgabe

**Partie**:
Eine Folge von zehn Runden mit derselben gewählten Anordnung. Die benötigte Zeit wird ohne Zeitlimit gemessen.
_Vermeiden_: Session, Durchlauf, Spiel

**Fehlversuch**:
Eine falsche Antwort innerhalb einer Runde. Fehlversuche werden gezählt; die Runde endet erst mit der richtigen Antwort.
_Vermeiden_: Fehler, falsche Lösung

**Bestzeit**:
Lokal: entfällt in Version 2. Global: kürzeste Suchzeit einer fehlerfreien Partie in der Server-Bestenliste, getrennt nach Anordnung.
_Vermeiden_: Rekordpunktzahl. „Highscore“ und „Rangliste“ sind seit der globalen Bestenliste tolerierte Synonyme.

**Suchzeit**:
Die Zeit, in der ein vollständig sichtbares Raster aktiv nach seinem fehlenden Buchstaben durchsucht werden kann. Pausen, Auflösungen und Übergänge zählen nicht dazu; während eines Fehlversuchs läuft sie weiter.
_Vermeiden_: Spielzeit, Stoppuhr, Timer

**Auflösung**:
Das Anzeigen des fehlenden Buchstabens ohne richtige Antwort. Die sichtbare Aktion heißt „Lösung zeigen“; eine Partie mit Auflösung ist nicht rekordfähig.
_Vermeiden_: Aufgabe, Überspringen, Tipp
