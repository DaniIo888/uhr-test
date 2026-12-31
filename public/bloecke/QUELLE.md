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
- `film.png`: vier Bilder für den Film auf der Startseite (`film/bloecke.js`): Gras von oben, Stamm, Stamm von oben, Laub. Gras und Laub sind grau und wurden grün eingefärbt (Mitte `#7fb84f` und `#5f983c`), auf 64 Farben verkleinert.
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

## `film2.png`

80 Bilder mit 16x16 Pixeln für den Film, acht nebeneinander, mit durchsichtigen Stellen. Die Reihenfolge steht in `FILM2` in `film/bloecke.js`. Dieselbe Quelle und Lizenz wie oben, Stand `24521bf6c99ddfc82bf52a60420a23902282c2a0` der Kopie auf GitLab.

- `LEGAL.md` von Mineclonia: Texturen sind, wenn nichts anderes dabei steht, aus Pixel Perfection oder Pixel Perfection Legacy, CC BY-SA 4.0, manche geändert oder neu gemalt. Das gilt für `mcl_flowers`, `mcl_crimson`, `mcl_doors`, `mcl_torches`, `mcl_lanterns`, `mcl_books`, `mcl_nether`, `mcl_end`, `mcl_amethyst`, `mcl_ocean` und `mcl_lush_caves`, dort steht zu diesen Bildern keine andere Lizenz.
- `mcl_farming`: eigene Angabe CC BY-SA 4.0 für die Bilder. `mcl_blackstone`: CC BY-SA 4.0 für den ganzen Mod.
- `mcl_core`: dort steht noch der alte Satz mit „Faithful 1.11“, siehe oben.
- `mcl_fire`: die README nennt für `fire_basic_flame_animated.png` noch „Muadtralk, CC BY-SA 3.0“ aus dem alten Minetest-Mod. Das Bild ist aber Pixel für Pixel gleich mit `fire_0.png` aus https://github.com/Athemis/PixelPerfectionCE (CC BY-SA 4.0).
- Pixel für Pixel verglichen: die Vorlagen von eichenlaub, kuerbis, kuerbislicht, pfad-oben, pfad-seite, wasser, wasser-grau, nethersprossen, feuer, blaueis sind gleich mit PixelPerfectionCE, die von birke, birke-oben, fichte, fichte-oben, bretter, glas, kaktus, kaktus-oben, toter-busch, netherwarzen, magma, endziegel, endstab, chorus, chorusbluete, packeis, schnee, fichtenbretter, netherziegel mit MineClone 2 von 2019 (nennt als Quelle „Pixel Perfection“ für Minecraft 1.11).
- Bei den übrigen Kacheln weicht Mineclonia ab, oder es gab kein Bild zum Vergleichen (Amethyst, Kaktusblüte, Moos). Für sie gilt die Angabe in `LEGAL.md`.

Was geändert wurde:

- Gras, Farn und Zuckerrohr sind im Original grau, Laub ist graubraun. Sie wurden eingefärbt, die Löcher sind echt durchsichtig. Farben stehen in der Tabelle.
- Von bewegten Bildern (Wasser, Magma, Seelaterne, Laterne, Feuer) ist nur das erste drin.
- Durchsichtige Pixel haben die mittlere Farbe der Kachel statt Schwarz, damit beim Verkleinern keine dunklen Ränder entstehen. Sichtbar ändert das nichts.
- Feuer, Laterne und andere: fast deckende Pixel (Alpha über 250) sind jetzt ganz deckend.
- Alles andere ist unverändert.

| Nr. | Bild | Datei in `mods/ITEMS/` | Änderung |
| --- | --- | --- | --- |
| 0 | gras-kurz | `mcl_flowers/textures/mcl_flowers_tallgrass.png` | grau, eingefärbt (Mitte `#7fb84f`) |
| 1 | gras-unten | `mcl_flowers/textures/mcl_flowers_double_plant_grass_bottom.png` | grau, eingefärbt (Mitte `#7fb84f`) |
| 2 | gras-oben | `mcl_flowers/textures/mcl_flowers_double_plant_grass_top.png` | grau, eingefärbt (Mitte `#7fb84f`) |
| 3 | farn | `mcl_flowers/textures/mcl_flowers_fern.png` | grau, eingefärbt (Mitte `#7fb84f`) |
| 4 | loewenzahn | `mcl_flowers/textures/flowers_dandelion_yellow.png` | unverändert |
| 5 | mohn | `mcl_flowers/textures/mcl_flowers_poppy.png` | unverändert |
| 6 | kornblume | `mcl_flowers/textures/mcl_flowers_cornflower.png` | unverändert |
| 7 | margerite | `mcl_flowers/textures/mcl_flowers_oxeye_daisy.png` | unverändert |
| 8 | tulpe | `mcl_flowers/textures/mcl_flowers_tulip_red.png` | unverändert |
| 9 | birke | `mcl_core/textures/mcl_core_log_birch.png` | unverändert |
| 10 | birke-oben | `mcl_core/textures/mcl_core_log_birch_top.png` | unverändert |
| 11 | birkenlaub | `mcl_core/textures/mcl_core_leaves_birch.png` | eingefärbt (Mitte `#7fa850`) |
| 12 | eichenlaub | `mcl_core/textures/default_leaves.png` | eingefärbt (Mitte `#5f983c`) |
| 13 | fichte | `mcl_core/textures/mcl_core_log_spruce.png` | unverändert |
| 14 | fichte-oben | `mcl_core/textures/mcl_core_log_spruce_top.png` | unverändert |
| 15 | fichtenlaub | `mcl_core/textures/mcl_core_leaves_spruce.png` | eingefärbt (Mitte `#437047`) |
| 16 | kopfstein | `mcl_core/textures/default_cobble.png` | unverändert |
| 17 | kopfstein-moos | `mcl_core/textures/default_mossycobble.png` | unverändert |
| 18 | bretter | `mcl_core/textures/default_wood.png` | unverändert |
| 19 | tuer-oben | `mcl_doors/textures/mcl_doors_door_wood_upper.png` | unverändert |
| 20 | tuer-unten | `mcl_doors/textures/mcl_doors_door_wood_lower.png` | unverändert |
| 21 | glas | `mcl_core/textures/default_glass.png` | unverändert |
| 22 | laterne | `mcl_lanterns/textures/mcl_lanterns_lantern.png` | erstes von drei Bildern, Laterne in die Mitte gerückt, Kette darüber |
| 23 | laterne-teile | `mcl_lanterns/textures/mcl_lanterns_lantern.png` | erstes von drei Bildern, Anordnung wie im Original (für ein 3D-Modell) |
| 24 | fackel | `mcl_torches/textures/default_torch_on_floor.png` | unverändert |
| 25 | heu | `mcl_farming/textures/mcl_farming_hayblock_side.png` | unverändert |
| 26 | heu-oben | `mcl_farming/textures/mcl_farming_hayblock_top.png` | unverändert |
| 27 | kuerbis | `mcl_farming/textures/farming_pumpkin_face.png` | unverändert |
| 28 | kuerbislicht | `mcl_farming/textures/farming_pumpkin_face_light.png` | unverändert |
| 29 | kuerbis-seite | `mcl_farming/textures/farming_pumpkin_side.png` | unverändert |
| 30 | kuerbis-oben | `mcl_farming/textures/farming_pumpkin_top.png` | unverändert |
| 31 | buecherregal | `mcl_books/textures/default_bookshelf.png` | unverändert |
| 32 | pfad-oben | `mcl_core/textures/mcl_core_grass_path_top.png` | unverändert |
| 33 | pfad-seite | `mcl_core/textures/mcl_core_grass_path_side.png` | unverändert |
| 34 | acker | `mcl_farming/textures/mcl_farming_farmland_wet.png` | unverändert |
| 35 | weizen | `mcl_farming/textures/mcl_farming_wheat_stage_7.png` | unverändert |
| 36 | wasser | `mcl_core/textures/default_water_source_animated.png` | erstes von 16 Bildern, halb durchsichtig wie im Original |
| 37 | wasser-grau | `mcl_core/textures/default_water_source_animated.png` | erstes von 16 Bildern, grau, deckend, Kontrast gestreckt (zum Einfärben) |
| 38 | seerose | `mcl_flowers/textures/flowers_waterlily.png` | unverändert |
| 39 | zuckerrohr | `mcl_core/textures/mcl_core_papyrus.png` | grau, eingefärbt (Mitte `#7fb84f`) |
| 40 | kaktus | `mcl_core/textures/mcl_core_cactus_side.png` | unverändert |
| 41 | kaktus-oben | `mcl_core/textures/mcl_core_cactus_top.png` | unverändert |
| 42 | toter-busch | `mcl_core/textures/default_dry_shrub.png` | unverändert |
| 43 | karmesinwurzeln | `mcl_crimson/textures/crimson_roots.png` | unverändert |
| 44 | wirrwurzeln | `mcl_crimson/textures/warped_roots.png` | unverändert |
| 45 | karmesinpilz | `mcl_crimson/textures/farming_crimson_fungus.png` | unverändert |
| 46 | wirrpilz | `mcl_crimson/textures/farming_warped_fungus.png` | unverändert |
| 47 | nethersprossen | `mcl_crimson/textures/nether_sprouts.png` | unverändert |
| 48 | karmesin-oben | `mcl_crimson/textures/crimson_nylium.png` | unverändert |
| 49 | karmesin-seite | `mcl_crimson/textures/crimson_nylium_side.png` | auf `mcl_nether/textures/mcl_nether_netherrack.png` gelegt |
| 50 | karmesinstamm | `mcl_crimson/textures/crimson_hyphae_side.png` | unverändert |
| 51 | karmesinstamm-oben | `mcl_crimson/textures/crimson_hyphae.png` | unverändert |
| 52 | netherwarzen | `mcl_nether/textures/mcl_nether_nether_wart_block.png` | unverändert |
| 53 | shroomlight | `mcl_crimson/textures/shroomlight.png` | unverändert |
| 54 | magma | `mcl_nether/textures/mcl_nether_magma.png` | erstes von vier Bildern |
| 55 | feuer | `mcl_fire/textures/fire_basic_flame_animated.png` | erstes von acht Bildern |
| 56 | seelenfeuer | `mcl_blackstone/textures/soul_fire_basic_flame_animated.png` | erstes von acht Bildern |
| 57 | endziegel | `mcl_end/textures/mcl_end_end_bricks.png` | unverändert |
| 58 | endstab | `mcl_end/textures/mcl_end_end_rod_side.png` | Stab und Fuß ausgeschnitten und mittig gesetzt, Rest durchsichtig |
| 59 | chorus | `mcl_end/textures/mcl_end_chorus_plant.png` | unverändert |
| 60 | chorusbluete | `mcl_end/textures/mcl_end_chorus_flower.png` | unverändert |
| 61 | amethyst | `mcl_amethyst/textures/mcl_amethyst_amethyst_block.png` | unverändert |
| 62 | amethystkristall | `mcl_amethyst/textures/mcl_amethyst_amethyst_cluster.png` | unverändert |
| 63 | seelaterne | `mcl_ocean/textures/mcl_ocean_sea_lantern.png` | erstes von vier Bildern |
| 64 | packeis | `mcl_core/textures/mcl_core_ice_packed.png` | unverändert |
| 65 | blaueis | `mcl_core/textures/mcl_core_ice_blue.png` | unverändert |
| 66 | schnee | `mcl_core/textures/default_snow.png` | unverändert |
| 67 | tulpe-rosa | `mcl_flowers/textures/mcl_flowers_tulip_pink.png` | unverändert |
| 68 | orchidee | `mcl_flowers/textures/mcl_flowers_blue_orchid.png` | unverändert |
| 69 | kaktusbluete | `mcl_core/textures/cactus_flower.png` | unverändert |
| 70 | fichtenbretter | `mcl_core/textures/mcl_core_planks_spruce.png` | unverändert |
| 71 | moos | `mcl_lush_caves/textures/mcl_lush_caves_moss.png` | unverändert |
| 72 | wirr-oben | `mcl_crimson/textures/warped_nylium.png` | unverändert |
| 73 | wirr-seite | `mcl_crimson/textures/warped_nylium_side.png` | unverändert |
| 74 | wirrstamm | `mcl_crimson/textures/warped_hyphae_side.png` | unverändert |
| 75 | wirrwarzen | `mcl_crimson/textures/warped_wart_block.png` | unverändert |
| 76 | trauerranken | `mcl_crimson/textures/mcl_crimson_weeping_vines.png` | unverändert |
| 77 | zwirbelranken | `mcl_crimson/textures/twisting_vines.png` | unverändert |
| 78 | netherziegel | `mcl_nether/textures/mcl_nether_nether_brick.png` | unverändert |
| 79 | amethystknospe | `mcl_amethyst/textures/mcl_amethyst_amethyst_bud_large.png` | unverändert |
