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
