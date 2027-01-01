# Klänge

Hier stehen die Rezepte für alle Geräusche der Webseite. Fertig gemischt liegen sie in `public/sounds/<gruppe>/`. Woher die Aufnahmen kommen, steht in `public/sounds/QUELLEN.md`.

- `r_<gruppe>.py`: die Rezepte. `@klang(name, lautheit)` gibt mehrere Fassungen zurück, damit man nie zweimal dieselbe hört.
- `klang.py`, `rezept.py`: Werkzeug zum Schneiden, Filtern, Mischen und für den Nachhall.
- `synth.py`, `natur.py`, `stimme.py`, `kehle.py`: selbst erzeugte Töne (Trommeln, Kuhglocke, Wind, Feuer, Stimmen).

## Ändern

Gebraucht werden Python mit `numpy`, `scipy` und `numba` und dazu `ffmpeg`.

```bash
bash klaenge/quellen.sh                       # einmal: holt die Aufnahmen
python klaenge/lauf.py welt schwert-raus      # mischt einen Klang neu
python klaenge/lauf.py                        # mischt alle neu
```

Ein neuer Klang braucht nur ein Rezept. Abgespielt wird er mit `ton("<name>")` oder `welt.klang("<name>", x, y)`. Was im Kreis läuft, steht mit seiner Länge in `RUNDE` in `public/sounds.js`.
