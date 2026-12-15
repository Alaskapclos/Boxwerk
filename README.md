# Boxwerk Free · Alpha

Parametrische Boxen im Browser entwerfen und als STL exportieren. Die Berechnung läuft in Web Workern mit Pyodide und OpenSCAD. Die optionale lokale Ablage verwendet das Browserprofil.

## Lokaler Test

Mit Node.js, npm und Python ab 3.10 im entpackten Verzeichnis ausführen.

```sh
npm ci --ignore-scripts
python3 build.py
python3 -m http.server 8779 --bind 127.0.0.1 --directory dist
```

[Lokale Vorschau](http://127.0.0.1:8779/) öffnen. Der Build benötigt ein leeres Zielverzeichnis und verwendet ohne weitere Angaben Beispieldaten. Für eine eigene Website Impressum und Datenschutzhinweise an die konkreten Dienste und Rechtsgrundlagen anpassen. Mit `python3 build.py ../operator.json` werden die vier JSON-Felder `name`, `street`, `town` und `email` in die Website eingesetzt. Betreiberdateien außerhalb des Projekts aufbewahren. Nur den Inhalt von dist über HTTPS ausliefern. Beim Hinzufügen neuer Quelldateien manifest.json ergänzen.

## Lizenz

Boxwerk Free steht unter AGPL-3.0-only. Für die verwendeten Bibliotheken und Bilder gelten die jeweiligen [Lizenzhinweise](THIRD_PARTY.md).

## Freiwillige Rückmeldung

Du nutzt Boxwerk gewerblich oder bietest eine eigene Version an? Wir freuen uns über eine kurze [Nachricht über die Boxwerk-Website](https://boxwerk.klaus-winklbauer.de/#feedback). Die Rückmeldung ist freiwillig und keine Voraussetzung für die Nutzung. Die Lizenzbedingungen bleiben unverändert.
