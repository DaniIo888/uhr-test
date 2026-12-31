# Herkunft der Uhren

Die Uhren in der Tabelle stehen unter der MIT-Lizenz. Der Lizenztext liegt jeweils als `LICENSE.txt` im Ordner und muss dort bleiben.

| Ordner | Quelle | Autor |
|---|---|---|
| `analog` | https://github.com/studiotoolkit/studiotoolkit (`packages/analog-clock` 1.1.4) | Studio Toolkit |
| `nixie` | https://github.com/eetu/glowbox (`@glowbox/nixie` 1.13.2) | Eetu Sutinen |
| `klapptafel` | https://github.com/eetu/glowbox (`@glowbox/split-flap` 1.13.2) | Eetu Sutinen |
| `segment` | https://github.com/eetu/glowbox (`@glowbox/seven-segment` 1.13.2) | Eetu Sutinen |
| `wortuhr` | https://github.com/Snapstromegon/wordclock | Raphael Höser |

Die 3D-Modelle in `3d` stammen von Poly Haven und sind CC0 (gemeinfrei):

| Datei | Quelle | Autoren |
|---|---|---|
| `wecker.glb` | https://polyhaven.com/a/alarm_clock_01 | James Ray Cock, Yann Kervran |
| `standuhr.glb` | https://polyhaven.com/a/vintage_grandfather_clock_01 | James Ray Cock, Yann Kervran |
| `kaminuhr.glb` | https://polyhaven.com/a/mantel_clock_01 | Rico Cilliers, Yann Kervran |

Heruntergeladen über einen GitHub-Spiegel (https://github.com/zhangjiashu210303/cc0-assets-cn). `3d/three.js` ist ein Auszug aus three.js 0.188 (MIT, siehe `three-LICENSE.txt`).

Änderungen gegenüber dem Original:

- `analog`: aus dem React-Quellcode in einzelne SVG-Dateien umgewandelt.
- `wortuhr/wc_main.js`: Fehler behoben, durch den um 4, 5 und 10 Uhr falsche Wörter leuchteten.
- 3D-Modelle: Glas durchsichtig gemacht, Zeiger als eigene, drehbare Teile auf 12 Uhr gestellt.

## Minecraft-Figur

- `skinview3d/skinview3d.js`: [skinview3d](https://github.com/bs-community/skinview3d), MIT-Lizenz (`skinview3d/LICENSE.txt`). Enthält three.js (MIT, siehe `uhren/3d/three-LICENSE.txt`)
- Skins: PlayerDB und Mojang. Capes: capes.dev und NoRisk Client. Die Bilder werden nur weitergereicht und bis zu 7 Tage zwischengespeichert.
