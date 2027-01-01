# Icons

- Keine Emojis in der Oberfläche verwenden. Stattdessen Icons aus Material Design Icons nehmen: https://pictogrammers.com/library/mdi/
- Icons als Inline-SVG mit `class="icon"` und `viewBox="0 0 24 24"` einbauen. Den Pfad unverändert aus dem npm-Paket `@mdi/svg` (`svg/<name>.svg`) übernehmen, nicht selbst zeichnen.
- Icons neben Text bekommen `aria-hidden="true"`. Knöpfe nur mit Icon brauchen ein `aria-label`.

# Startseite

- `/` ist die Startseite (`public/index.html`), sie erklärt die Funktionen zum Ausprobieren. Die Seiten der Nutzer sind `/<name>` (`public/profile.html`).
- Zu jeder neuen Funktion, die Besucher oder Nutzer bemerken, gehört im selben Pull Request ein neuer Eintrag ganz oben in `NEUES` in `public/neues.js`.
- Große neue Funktionen bekommen zusätzlich eine eigene Höhle zum Ausprobieren (`<section class="hoehle">` in `public/index.html`), kleine einen Eintrag in `AUSSERDEM`. Wird eine Funktion entfernt oder geändert, die Texte dort anpassen.
- Texte kurz und in einfachem Deutsch.

# Adressen

- Adressen sind englisch, zum Beispiel `/account`, `/privacy`, `/api/me` und Sprungmarken wie `/#news`. Die Texte auf der Seite bleiben deutsch.
- Neue Seiten in `VERBOTENE_NAMEN` in `src/profil.js` eintragen, sonst kann jemand den Namen als Nutzerseite belegen. Wird eine Adresse umbenannt, kommt die alte in `public/_redirects`.

# Aufbau

- `public/` ist der Quelltext der Seiten. `bauen.mjs` macht daraus `dist/`, nur das bekommen die Besucher: Code klein und ohne Kommentare, Icons aus `data-icon="<name>"` und die Neuigkeiten schon eingesetzt. `wrangler` ruft es selbst auf. `dist/` nie von Hand ändern.
- Der Browser bekommt nur, was er braucht. Nutzerseiten und Konto-Seite füllt der Server aus (`src/nutzer-seite.js`, `src/konto-seite.js`). Texte von Nutzern dort nur über `esc()` oder `fuelle()` einsetzen.
- Danilos Modelle liegen in `modelle/`, nicht in `public/`. Neue brauchen einen Eintrag in `DANILOS_MODELLE` in `src/profil.js`.
- Der Film oben auf der Startseite ist ein fertiges Video (`public/film/*.mp4`). Wird er in `public/film/` geändert, muss auch das Video neu gerechnet werden. Die Videos brauchen alle 10 Bilder ein ganzes Bild und keine B-Bilder (x264: `-g 10 -bf 0`), sonst kann `arbeiter.js` sie nicht Bild für Bild zeigen. Dazu gehört immer derselbe Film in klein (`flug-…-klein.mp4`, jedes zweite Bild, 480 × 270 oder 240 × 480, x264: `-g 250 -bf 0`): Der liegt ganz im Speicher und ist zu sehen, wenn der Rechner mit den scharfen Bildern nicht nachkommt.
- Ausgepackt und gemalt wird der Film in `public/film/arbeiter.js`, einem Worker neben der Seite. Ob er irgendwo ruckelt, zeigt `/?stats`. Beim Testen immer auch schnell scrollen und den Prozessor bremsen.
- Treffer: `verletze(w, herzen)` nimmt Herzen weg (Spieler haben 10, Truthähne 3), `schleudere(w, vx, vy, vdreh)` lässt ihn schlaff herumfliegen, bis er wieder aufsteht. Beides steht in `public/leben.js` und gilt für alle: Skin, Truthähne und geheime Besucher.
- Haltungen und Übergänge der Figur stehen in `public/gestalt.js`, die Tänze in `public/tanz.js`, das schlaffe Herumfliegen rechnet `public/puppe.js`.
- Geräusche: Jede Sache hat ihre eigenen, nie ein Geräusch für etwas anderes mitbenutzen. Sie liegen fertig gemischt in `public/sounds/<gruppe>/<name>-<nummer>.mp3`, die Rezepte in `klaenge/`, woher sie kommen in `public/sounds/QUELLEN.md`. `bauen.mjs` packt jede Gruppe in eine Datei. Gruppen, die nicht jeder braucht (`geheim`, `musik`, `film`), holt erst `hole()` aus `public/sounds.js`.
- Die geheimen Besuche (Unstable SMP, Chance 1 zu 100) stehen in `public/geheimnis.js`, die Null-Soldaten in `public/armee.js`, Eggs Buch in `public/buch.js`, sein Stuhl in `public/leseplatz.js`, Rüstung und Totem in `public/ruestung.js`. Gewürfelt wird in `wuerfle()` in `public/leben.js`. Zum Testen `?secret=wemmbu`, `egg`, `parrot` oder `null` an die Adresse hängen. Skins anderer Spieler nie ins Repo legen, sie kommen über `/api/player/<name>`.

# Admin-Seite

- Die Admin-Seite geht nur mit Danilos Konto und einem zweiten Faktor (`src/zweifaktor.js`). Neue Befehle kommen in `ADMIN` in `src/admin.js`, dort ist beides schon geprüft.
- Sind Handy und Notfallcodes weg: die Zeile des Kontos in der Tabelle `zweifaktor` löschen, dann lässt er sich neu einrichten.
