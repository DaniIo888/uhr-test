// Der Film als fertiges Video. Jedes Bild ist vorher in bester Qualität gerechnet, der Browser muss nur noch vor- und zurückspulen (spuler.js, sonst abspieler.js).
// ruhe: die kleine Schleife ganz am Anfang, da winkt er. Die spielt der Browser einfach ab. flug: der ganze Film, flug-…-klein: derselbe in klein. Am Handy gibt es alles im Hochformat.
import { baueAblauf, ruhig, KNALL, misch, klemme } from "/film/ablauf.js";
import { baueSpuler, kannSpulen } from "/film/spuler.js";
import { baueAbspieler } from "/film/abspieler.js";

const EXPLOSION = 24, SCHACHT = .858;                  // Bilder je Sekunde · ab da fällt er durch das Loch weiter
// Wo sich viel bewegt, hat das Video mehr Bilder. sturz: Bildnummer bei p = 0, .02, .04 … · knall: so viele Bilder hat die Explosion, sie läuft von selbst ab · schacht: Bildnummer danach, bei p = .858, .868 …
const FASSUNG = {
  quer: { masse: [1600, 900], sturz: [0, 4, 8.4, 20.1, 42.5, 73.8, 97.3, 115, 131.2, 137.8, 146.5, 162.8, 174.4, 184.7, 195.7, 206.7, 218.6, 230.5, 240.6, 251.3, 260.7, 274.1, 296.9, 321.7, 338.9, 354.3, 374.4, 394, 418.3, 431.1, 438.7, 446.4, 454.4, 465.1, 479.5, 494.9, 514.7, 535.4, 547.2, 559.2, 571.7, 586.7, 619],
    knall: 86, schacht: [0, 6.4, 18.8, 31.2, 39, 46.1, 54.6, 62.5, 68.2, 72.1, 75.2, 78.2, 81.1, 83] },
  hoch: { masse: [720, 1440], sturz: [0, 2.8, 5.9, 14.3, 30.1, 52.3, 69, 81.5, 93.1, 97.7, 103.9, 115.4, 123.7, 131, 138.8, 146.6, 155, 163.5, 170.6, 178.2, 184.9, 194.4, 210.6, 228.2, 240.3, 251.3, 265.5, 279.4, 296.7, 305.7, 311.1, 316.6, 322.3, 329.8, 340, 351, 365, 379.7, 388.1, 396.6, 405.5, 416.1, 439],
    knall: 72, schacht: [0, 4.5, 13.4, 22.2, 27.7, 32.8, 38.8, 44.5, 48.5, 51.2, 53.5, 55.6, 57.6, 59] }
};
const lies = (tafel, x) => { const i = klemme(Math.floor(x), 0, tafel.length - 2); return misch(tafel[i], tafel[i + 1], klemme(x - i)); };

// Wie schnell eine gehaltene Pfeiltaste an dieser Stelle scrollt, in Bildschirmhöhen je Sekunde: so, dass jeden Takt etwa ein neues Bild kommt. Nach unten wartet sie, bis die Explosion fertig ist
let knallt = 0;                                        // so viele Sekunden dauert die Explosion noch
export function tempo(p, richtung){
  const { sturz, schacht } = FASSUNG.quer; if (p > KNALL && p < SCHACHT) return richtung > 0 && knallt > .1 ? klemme(8 * (SCHACHT - p) / knallt, .01, .15) : .15;
  const [tafel, x, weite] = p < KNALL ? [sturz, p / .02, .02] : [schacht, (p - SCHACHT) / .01, .01], i = klemme(Math.floor(x), 0, tafel.length - 2);
  return klemme(60 * 8 * weite / (tafel[i + 1] - tafel[i]), .4, 1.1);      // der Film ist 8 Bildschirmhöhen lang
}

// Antwortet mit winken(), halt() und weiter(). geladen: fertig, wenn der ganze Film da ist, oder ein Fehler, wenn der Browser ihn nicht zeigen kann
export function starteVideo(film){
  const buehne = film.querySelector(".buehne"), kiste = buehne.querySelector(".video"), hochkant = matchMedia("(max-aspect-ratio:21/20)");
  if (ruhig.matches) return { winken(){}, halt(){ kiste.hidden = true; }, weiter(){ kiste.hidden = false; }, geladen: Promise.resolve() };      // dann bleibt es beim ersten Bild
  const ablauf = baueAblauf(film, [kiste]);
  let fassung, auftrag = 0, dateien = {}, ruhe = null, spieler = null, genau = kannSpulen(), uhr = 0, laeuft = 0, sichtbar = false, angehalten = false, knall = null, maus = [0, 0], wohin = [0, 0];

  // ---------- Laden ----------
  function neuesVideo(){
    const v = document.createElement("video"); let quelle = ""; Object.assign(v, { muted: true, playsInline: true, disablePictureInPicture: true, disableRemotePlayback: true, tabIndex: -1 }); kiste.append(v);
    v.lade = datei => new Promise((gut, schlecht) => { v.onloadeddata = gut; v.onerror = () => schlecht(v.error || new Error("Video kaputt")); v.src = quelle = URL.createObjectURL(datei); v.load(); });
    v.weg = () => { v.onerror = null; v.pause(); v.removeAttribute("src"); v.load(); v.remove(); if (quelle) URL.revokeObjectURL(quelle); };
    return v;
  }
  // Das ganze Video auf einmal: Unser Server kann keine einzelnen Stücke schicken, und so ruckelt später nichts
  const hole = art => dateien[art] ??= fetch(`/film/${art.replace("flug", "flug-" + richtung()).replace("ruhe", "ruhe-" + richtung())}.mp4`).then(a => { if (!a.ok) throw new Error("Video: " + a.status); return a.blob(); });
  const richtung = () => hochkant.matches ? "hoch" : "quer";
  function raeume(){ spieler?.weg(); ruhe?.weg(); spieler = ruhe = null; }
  // Der genaue Weg geht hier nicht: mit denselben Dateien den einfachen nehmen
  function einfach(e){ console.warn(e); genau = false; if (!angehalten) start().catch(e => console.warn(e)); }
  async function start(){
    const nr = ++auftrag, alt = () => nr !== auftrag; raeume(); const r = ruhe = neuesVideo(); r.loop = true;
    await r.lade(await hole("ruhe")); if (alt()) return;
    r.play().then(() => r.classList.add("an")).catch(() => {});
    if (genau) try { spieler = baueSpuler(kiste, e => { if (!alt()) einfach(e); }); } catch (e){ console.warn(e); genau = false; }
    spieler ??= baueAbspieler(kiste, neuesVideo);
    // erst der kleine, dann der große: So kann man sofort losscrollen
    const klein = genau && await hole("flug-klein"); if (alt()) return;
    await spieler.lade(klein, hole("flug"), ...fassung.masse);
  }
  function lade(){ dateien = {}; fassung = FASSUNG[richtung()]; return start(); }

  // ---------- Spulen ----------
  function stelle(p, dt, schritt){
    const { sturz, knall: lang, schacht } = fassung;
    if (p < KNALL){ knall = null; knallt = lang / EXPLOSION; return lies(sturz, p / .02); }
    // Die Explosion läuft von selbst ab, sobald er aufschlägt. Wer weiterscrollt, sieht sie schneller, aber nie mit einem Sprung. Rückwärts läuft sie mit
    const tief = lies(schacht, (p - SCHACHT) / .01), bis = lang + tief;
    if (knall === null) knall = p > KNALL + .03 ? bis : 0;
    knall = schritt < 0 ? Math.min(knall, lang * klemme((p - KNALL) / (SCHACHT - KNALL)) + tief) : Math.min(bis, knall + dt * EXPLOSION * (p > .9 ? 8 : p > .868 ? 3 : 1));
    knallt = Math.max(0, lang - knall) / EXPLOSION;
    return sturz.at(-1) + 1 + knall;
  }
  function bild(jetzt){
    laeuft = requestAnimationFrame(bild);
    const dt = klemme((jetzt - uhr) / 1000, 0, .1), { p, schritt } = ablauf.takt(dt), t = jetzt / 1000, da = !!spieler?.da; uhr = jetzt;
    buehne.classList.toggle("wartet", !da);
    const fliegt = da && p > .003; spieler?.zeige(stelle(p, dt, schritt), dt, fliegt);
    if (ruhe?.src && fliegt !== ruhe.paused) fliegt ? ruhe.pause() : ruhe.play().catch(() => {});
    // Das Bild steht nie ganz still und folgt ein wenig der Maus
    maus = maus.map((w, i) => misch(w, wohin[i], 1 - Math.exp(-dt * 4.5)));
    if (p < .986) kiste.style.transform = `translate(${(Math.sin(t * .43) * .35 - maus[0]).toFixed(3)}%,${(Math.sin(t * .61) * .35 - maus[1] * .8).toFixed(3)}%) scale(1.035)`;
  }
  function sieh(){
    const an = sichtbar && !document.hidden && !angehalten;
    if (!sichtbar && !angehalten) ablauf.neu();
    if (an && !laeuft){ uhr = performance.now(); laeuft = requestAnimationFrame(bild); }
    if (!an){ cancelAnimationFrame(laeuft); laeuft = 0; spieler?.steh(); ruhe?.pause(); }
  }
  if (matchMedia("(hover:hover)").matches) addEventListener("pointermove", e => { wohin = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]; }, { passive: true });
  new IntersectionObserver(e => { sichtbar = e.at(-1).isIntersecting; sieh(); }).observe(film);
  document.addEventListener("visibilitychange", sieh);
  hochkant.addEventListener("change", () => { if (angehalten) dateien = {}; else lade().catch(e => console.warn(e)); });      // Handy gedreht

  if (new URLSearchParams(location.search).has("stats")) import("/film/messung.js").then(m => m.zeigeMessung(() => spieler?.miss?.()));
  const weg = () => { angehalten = true; knallt = 0; auftrag++; sieh(); raeume(); };      // gibt den Speicher frei
  return {
    geladen: lade().catch(e => { weg(); throw e; }),
    winken(){ if (ruhe?.src && !ruhe.paused) ruhe.currentTime = .3; },
    // Solange der Film mit dem eigenen Skin läuft (film.js), macht das Video Pause
    halt(){ weg(); kiste.hidden = true; },
    weiter(){ angehalten = false; kiste.hidden = false; ablauf.neu(); sieh(); fassung = FASSUNG[richtung()]; start().catch(e => console.warn(e)); }
  };
}
