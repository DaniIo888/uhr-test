// Startseite: Wer die Pfeiltaste nach unten oder oben gedrückt hält, gleitet ganz gleichmäßig durch den Film und die Seite. Von selbst macht der Browser daraus viele kleine Sprünge.
// Wieder entfernen: diese Datei löschen, dazu die Zeile mit „pfeiltasten" in start.js und den Eintrag in neues.js. Dann scrollt wieder der Browser.
import { tempo } from "/film/video.js";

const TASTEN = { ArrowDown: 1, ArrowUp: -1 };
export function gleite(film){
  let richtung = 0, schnell = 0, ort = 0, uhr = 0, laeuft = 0;
  function takt(jetzt){
    const dt = Math.min(.05, Math.max(0, jetzt - uhr) / 1000), hoch = innerHeight, r = film.getBoundingClientRect(), p = -r.top / Math.max(1, r.height - hoch); uhr = jetzt;
    schnell += (richtung * hoch * (p < 1 ? tempo(Math.max(0, p), richtung) : 1.1) - schnell) * (1 - Math.exp(-dt * (richtung ? 6 : 9)));
    if (Math.abs(scrollY - ort) > 2) ort = scrollY;      // zwischendurch am Mausrad gedreht
    ort = Math.max(0, Math.min(document.documentElement.scrollHeight - hoch, ort + schnell * dt));
    scrollTo({ top: ort, behavior: "instant" });
    laeuft = richtung || Math.abs(schnell) > 4 ? requestAnimationFrame(takt) : 0;
  }
  addEventListener("keydown", e => {
    const wohin = TASTEN[e.key];
    if (!wohin || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.target instanceof Element && e.target.closest("input,textarea,select,[contenteditable]")) return;
    e.preventDefault(); richtung = wohin;
    if (!laeuft){ ort = scrollY; schnell = 0; uhr = performance.now(); laeuft = requestAnimationFrame(takt); }
  });
  addEventListener("keyup", e => { if (TASTEN[e.key] === richtung) richtung = 0; });
  addEventListener("blur", () => { richtung = 0; });
}
