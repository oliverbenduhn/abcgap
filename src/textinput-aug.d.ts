// Augmentiert @astryxdesign/core/TextInputProps um die nativen HTML-<input>-
// Attribute, die der Component über `...rest` durchreicht aber nicht im
// öffentlichen Type deklariert (Stand 0.1.6). Wir brauchen nur maxLength,
// damit der Anzeigename auf 32 Zeichen begrenzt ist — exakt das Limit, das
// der FastAPI-Endpoint per pydantic max_length=32 erzwingt.
//
// ponytail: genau das eine Attribut, das wir brauchen. Wenn die Bibliothek
// die Props erweitert, kann diese Datei weg.
import 'react';

declare module '@astryxdesign/core/TextInput' {
  interface TextInputProps {
    maxLength?: number;
  }
}
