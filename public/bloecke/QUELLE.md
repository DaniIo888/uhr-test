# Woher die Blöcke kommen

Alle Bilder in diesem Ordner sind aus „Pixel Perfection“, keine Dateien von Mojang.

- **Pixel Perfection** von XSSheep: https://www.planetminecraft.com/texture_pack/131pixel-perfection/
- **Pixel Perfection Legacy** von Nova Wostra (Fortsetzung): https://www.curseforge.com/minecraft/texture-packs/pixel-perfection-legacy
- Übernommen aus dem Spiel **Mineclonia** (dort teils angepasst oder ergänzt): https://codeberg.org/mineclonia/mineclonia, benutzt wurde diese Kopie: https://gitlab.com/EnesOzyurt/mineclonia
- Lizenz: **CC BY-SA 4.0**, https://creativecommons.org/licenses/by-sa/4.0/deed.de. Sie gilt auch für die geänderten Bilder hier.

Nicht von Mojang oder Microsoft gemacht oder geprüft.

Im Mineclonia-Ordner `mcl_core` steht noch der alte Satz, die Texturen seien aus „Faithful 1.11“. Er stand 2019 schon wortgleich im Vorgänger MineClone 2, dessen Hauptseite „Pixel Perfection“ nennt. Erde, Sand, Sandstein und Lava sind Pixel für Pixel gleich mit https://github.com/Athemis/PixelPerfectionCE.

## Was geändert wurde

- `bloecke.png`: 46 Bilder mit 16x16 Pixeln in einem Bild, acht nebeneinander. Die Reihenfolge steht in `BLOECKE` in `welt.js`.
  - Gras: graue Halme grün eingefärbt (Mitte `#7fb84f`) und auf die Erde gelegt.
  - Kupfer-Erz: auf den Stein gelegt. Eis: war halb durchsichtig, liegt jetzt auf Hellblau.
  - Lava: acht der 16 Bilder der Bewegung (jedes zweite).
- `film.png`: vier Bilder für den Film auf der Startseite (`film.js`): Gras von oben, Stamm, Stamm von oben, Laub. Gras und Laub sind grau und wurden grün eingefärbt (Mitte `#7fb84f` und `#5f983c`), auf 64 Farben verkleinert.
- `stein.png`, `bretter.png`, `erde.png`: unverändert, nur kleiner gespeichert.
- `welt-*.png`: aus den Blöcken zusammengesetzt. Himmel, Sonne, Wolken, Schnee, Funken und Sterne sind selbst gemalt.

## Welche Datei woher

Ordner in Mineclonia: `mods/ITEMS/`

| Blöcke | Dateien |
| --- | --- |
| gras | `mcl_core/textures/default_dirt.png`, `mcl_core_grass_block_side_overlay.png` |
| erde, stein, kies, sand, schnee, eis, obsidian | `mcl_core/textures/default_dirt.png`, `default_stone.png`, `default_gravel.png`, `default_sand.png`, `default_snow.png`, `default_ice.png`, `default_obsidian.png` |
| grund, sandstein, schneegras | `mcl_core/textures/mcl_core_bedrock.png`, `mcl_core_sandstone_normal.png`, `mcl_core_grass_side_snowed.png` |
| kohle, eisen, gold, redstone, lapis, smaragd, diamant | `mcl_core/textures/mcl_core_<coal, iron, gold, redstone, lapis, emerald, diamond>_ore.png` |
| kupfer | `mcl_core/textures/default_stone.png`, `mcl_copper/textures/mcl_copper_ore.png` |
| tiefe und alle mit `t-` | `mcl_deepslate/textures/mcl_deepslate.png`, `mcl_deepslate_<coal, copper, iron, gold, redstone, lapis, emerald, diamond>_ore.png` |
| netherrack, seelensand, glowstone, quarz, nethergold | `mcl_nether/textures/mcl_nether_<netherrack, soul_sand, glowstone, quartz_ore, gold_ore>.png` |
| schwarzstein, basalt | `mcl_blackstone/textures/mcl_blackstone_side.png`, `mcl_blackstone_basalt_side.png` |
| endstein, purpur | `mcl_end/textures/mcl_end_end_stone.png`, `mcl_end_purpur_block.png` |
| fackel | `mcl_torches/textures/default_torch_on_floor.png` |
| lava | `mcl_core/textures/default_lava_source_animated.png` |
| `film.png` | `mcl_core/textures/mcl_core_grass_block_top.png`, `default_tree.png`, `default_tree_top.png`, `default_leaves.png` |
| `bretter.png` | `mcl_core/textures/default_wood.png` |
