// Der Film als fertiges Video. Jedes Bild ist vorher in bester Qualität gerechnet, der Browser muss nur noch vor- und zurückspulen.
// ruhe: die kleine Schleife ganz am Anfang, da winkt er. flug: der ganze Film. Am Handy gibt es beides im Hochformat.
import { baueAblauf, ruhig, KNALL, misch, klemme } from "/film/ablauf.js";

const BILDER = 30, EXPLOSION = 24;                     // Bilder je Sekunde
// Wo sich viel bewegt, hat das Video mehr Bilder. sturz: Bildnummer bei p = 0, .02, .04 … · knall: so viele Bilder hat die Explosion, sie läuft von selbst ab · schacht: Bildnummer danach, bei p = .858, .868 …
const FASSUNG = {
  quer: { sturz: [0, 4, 8.4, 20.1, 42.5, 73.8, 97.3, 115, 131.2, 137.8, 146.5, 162.8, 174.4, 184.7, 195.7, 206.7, 218.6, 230.5, 240.6, 251.3, 260.7, 274.1, 296.9, 321.7, 338.9, 354.3, 374.4, 394, 418.3, 431.1, 438.7, 446.4, 454.4, 465.1, 479.5, 494.9, 514.7, 535.4, 547.2, 559.2, 571.7, 586.7, 619],
    knall: 86, schacht: [0, 6.4, 18.8, 31.2, 39, 46.1, 54.6, 62.5, 68.2, 72.1, 75.2, 78.2, 81.1, 83] },
  hoch: { sturz: [0, 2.8, 5.9, 14.3, 30.1, 52.3, 69, 81.5, 93.1, 97.7, 103.9, 115.4, 123.7, 131, 138.8, 146.6, 155, 163.5, 170.6, 178.2, 184.9, 194.4, 210.6, 228.2, 240.3, 251.3, 265.5, 279.4, 296.7, 305.7, 311.1, 316.6, 322.3, 329.8, 340, 351, 365, 379.7, 388.1, 396.6, 405.5, 416.1, 439],
    knall: 72, schacht: [0, 4.5, 13.4, 22.2, 27.7, 32.8, 38.8, 44.5, 48.5, 51.2, 53.5, 55.6, 57.6, 59] }
};
const lies = (tafel, x) => { const i = klemme(Math.floor(x), 0, tafel.length - 2); return misch(tafel[i], tafel[i + 1], klemme(x - i)); };

// Antwortet mit winken(), halt() und weiter(). geladen: fertig, wenn der ganze Film da ist, oder ein Fehler, wenn der Browser ihn nicht zeigen kann
export function starteVideo(film){
  const buehne = film.querySelector(".buehne"), kiste = buehne.querySelector(".video"), [ruhe, flug] = kiste.querySelectorAll("video"), hochkant = matchMedia("(max-aspect-ratio:21/20)");
  if (ruhig.matches) return { winken(){}, halt(){ kiste.hidden = true; }, weiter(){ kiste.hidden = false; }, geladen: Promise.resolve() };      // dann bleibt es beim ersten Bild
  const ablauf = baueAblauf(film, [kiste]);
  let fassung, auftrag = 0, quellen = [], da = false, uhr = 0, laeuft = 0, sichtbar = false, angehalten = false, knall = null, spielt = true, maus = [0, 0], wohin = [0, 0];

  // ---------- Laden ----------
  // Das ganze Video auf einmal: Unser Server kann keine einzelnen Stücke schicken, und so ruckelt später nichts
  const hole = async (art, nr) => {
    const antwort = await fetch(`/film/${art}-${hochkant.matches ? "hoch" : "quer"}.mp4`); if (!antwort.ok) throw new Error("Video: " + antwort.status);
    const datei = await antwort.blob(); if (nr !== auftrag) return; return URL.createObjectURL(datei);
  };
  const bereit = (v, quelle) => new Promise((gut, schlecht) => { v.onloadeddata = gut; v.onerror = () => schlecht(v.error || new Error("Video kaputt")); v.src = quelle; v.load(); });
  async function lade(){
    if (!flug.canPlayType('video/mp4; codecs="avc1.640028"')) throw new Error("Der Browser kann das Video nicht abspielen");
    const nr = ++auftrag; leere(); for (const q of quellen) URL.revokeObjectURL(q); quellen = []; fassung = FASSUNG[hochkant.matches ? "hoch" : "quer"];
    for (const [i, art] of ["ruhe", "flug"].entries()){ const quelle = await hole(art, nr); if (nr !== auftrag) return; quellen[i] = quelle; if (!angehalten) await zeige(i); }
  }
  async function zeige(i){
    const nr = auftrag, v = [ruhe, flug][i]; await bereit(v, quellen[i]); if (nr !== auftrag || angehalten) return;
    if (i){ da = true; await v.play().then(() => v.pause()).catch(() => { spielt = false; }); }      // manche Handys zeigen erst etwas, wenn das Video einmal lief
    else v.play().then(() => ruhe.classList.add("an")).catch(() => {});
  }
  function leere(){ da = false; for (const v of [ruhe, flug]){ v.classList.remove("an"); v.pause(); v.removeAttribute("src"); v.load(); } }      // gibt den Speicher frei

  // ---------- Spulen ----------
  function stelle(p, dt){
    const { sturz, knall: lang, schacht } = fassung;
    if (p < KNALL){ knall = null; return lies(sturz, p / .02); }
    if (knall === null) knall = p > KNALL + .03 ? lang : 0;      // die Explosion läuft von selbst ab, sobald er aufschlägt. Wer weiterscrollt, sieht sie schneller
    knall += dt * EXPLOSION * (p > .9 ? 8 : p > .868 ? 3 : 1);
    return sturz.at(-1) + 1 + (knall < lang ? knall : lang + lies(schacht, (p - .858) / .01));
  }
  function spule(soll, zurueck){
    const weit = soll + .5 - flug.currentTime * BILDER;
    if (spielt && weit > 1 && weit < 60){              // nach vorn: abspielen, so schnell es gerade passt. Das ist am flüssigsten
      flug.playbackRate = klemme(weit / 4, .25, 8); if (flug.paused) flug.play().catch(e => { if (e.name === "NotAllowedError") spielt = false; });
      return;
    }
    if (!flug.paused) flug.pause();
    if ((weit > .6 || weit < (zurueck || !spielt ? -.6 : -2.5)) && !flug.seeking) flug.currentTime = (soll + .5) / BILDER;
  }
  function bild(jetzt){
    laeuft = requestAnimationFrame(bild);
    const dt = Math.min(.1, (jetzt - uhr) / 1000), { p, schritt } = ablauf.takt(dt), t = jetzt / 1000, fliegt = da && p > .003; uhr = jetzt;
    buehne.classList.toggle("wartet", !da);
    if (da) spule(stelle(p, dt), schritt < 0);
    flug.classList.toggle("an", fliegt);
    if (fliegt !== ruhe.paused && ruhe.src) fliegt ? ruhe.pause() : ruhe.play().catch(() => {});
    // Das Bild steht nie ganz still und folgt ein wenig der Maus
    maus = maus.map((w, i) => misch(w, wohin[i], 1 - Math.exp(-dt * 4.5)));
    if (p < .986) kiste.style.transform = `translate(${(Math.sin(t * .43) * .35 - maus[0]).toFixed(3)}%,${(Math.sin(t * .61) * .35 - maus[1] * .8).toFixed(3)}%) scale(1.035)`;
  }
  function sieh(){
    const an = sichtbar && !document.hidden && !angehalten;
    if (!sichtbar && !angehalten) ablauf.neu();
    if (an && !laeuft){ uhr = performance.now(); laeuft = requestAnimationFrame(bild); }
    if (!an){ cancelAnimationFrame(laeuft); laeuft = 0; ruhe.pause(); flug.pause(); }
  }
  if (matchMedia("(hover:hover)").matches) addEventListener("pointermove", e => { wohin = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]; }, { passive: true });
  new IntersectionObserver(e => { sichtbar = e.at(-1).isIntersecting; sieh(); }).observe(film);
  document.addEventListener("visibilitychange", sieh);
  hochkant.addEventListener("change", () => lade().catch(e => console.warn(e)));      // Handy gedreht

  return {
    geladen: lade().catch(e => { angehalten = true; sieh(); leere(); throw e; }),
    winken(){ if (ruhe.src && !ruhe.paused) ruhe.currentTime = .3; },
    // Solange der Film mit dem eigenen Skin läuft (film.js), macht das Video Pause
    halt(){ angehalten = true; sieh(); leere(); kiste.hidden = true; },
    weiter(){ angehalten = false; kiste.hidden = false; ablauf.neu(); sieh(); (quellen[1] ? Promise.all([zeige(0), zeige(1)]) : lade()).catch(e => console.warn(e)); }
  };
}
