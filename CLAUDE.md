# Icons

- Keine Emojis in der Oberfläche verwenden. Stattdessen Icons aus Material Design Icons nehmen: https://pictogrammers.com/library/mdi/
- Icons als Inline-SVG mit `class="icon"` und `viewBox="0 0 24 24"` einbauen. Den Pfad unverändert aus dem npm-Paket `@mdi/svg` (`svg/<name>.svg`) übernehmen, nicht selbst zeichnen.
- Icons neben Text bekommen `aria-hidden="true"`. Knöpfe nur mit Icon brauchen ein `aria-label`.
