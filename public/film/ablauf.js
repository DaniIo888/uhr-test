// Der Ablauf des Films beim Scrollen. Er gilt für das fertige Video (video.js) und für den Film, den der Browser selbst malt (film.js).
import { ton, halte, hole } from "/sounds.js";

export const KNALL = .84, ENDE = .92;                  // hier schlägt er auf, ab hier wird der Film durchsichtig
export const misch = (a, b, t) => a + (b - a) * t, klemme = (w, von = 0, bis = 1) => Math.max(von, Math.min(bis, w));
export const weich = (von, bis, w) => { const t = klemme((w - von) / (bis - von)); return t * t * (3 - 2 * t); };
export const zwischen = (p, von, bis, rand = .02) => weich(von, von + rand, p) * (1 - weich(bis - rand, bis, p));
// Eine Kurve durch die Punkte [p, Wert]. Sie schießt nie darüber hinaus und hat keine Knicke
export function spur(...punkte){
  const steil = punkte.slice(1).map(([x, y], i) => (y - punkte[i][1]) / (x - punkte[i][0]));
  const m = punkte.map((_, i) => !i || i === punkte.length - 1 || steil[i - 1] * steil[i] <= 0 ? 0 : 2 * steil[i - 1] * steil[i] / (steil[i - 1] + steil[i]));
  return p => {
    if (p <= punkte[0][0]) return punkte[0][1];
    const i = punkte.findIndex(q => q[0] > p) - 1;
    if (i < 0) return punkte.at(-1)[1];
    const [a, ya] = punkte[i], [b, yb] = punkte[i + 1], h = b - a, t = (p - a) / h, u = 1 - t;
    return ya * (1 + 2 * t) * u * u + yb * t * t * (3 - 2 * t) + h * t * u * (m[i] * u - m[i + 1] * t);
  };
}

// Wie hoch der Skin fliegt, in Blöcken
export const HOEHE = spur([.098, 0], [.106, 1.15], [.118, .45], [.131, .8], [.145, 5], [.165, 15], [.185, 26], [.202, 36], [.213, 44], [.228, 47.5], [.25, 49.5], [.268, 54], [.292, 92], [.45, 200], [.47, 228], [.53, 560], [.55, 626], [.565, 639], [.6, 640], [.71, 641.5], [.733, 642.4], [.75, 600], [.775, 405], [.795, 192], [.807, 92], [.814, 52], [.8205, 31], [.829, 17], [.835, 8], [KNALL, 0], [.872, 0], [.884, -5], [.9, -16], [.92, -30], [.95, -43], [.985, -53], [1, -55]);
export const ALL = p => weich(.268, .375, p) * (1 - weich(.765, .822, p));          // 0: unser Himmel, 1: Weltall
// Was die Höhenanzeige sagt
const hoeheFuer = p => 64 + HOEHE(p) * (p > .26 && p < .83 ? misch(1, 15.5, ALL(p)) : 1);

export const ruhig = matchMedia("(prefers-reduced-motion:reduce)"), handy = matchMedia("(max-width:760px)");
const KLAENGE = [[.102, "film-start"], [.455, "film-schub"], [.68, "film-hammer"], [KNALL, "film-einschlag"], [KNALL + .012, "film-truemmer"]];

// bilder: Was beim Fall durch den Schacht durchsichtig wird, darunter kommt die Blockwelt der Seite
export function baueAblauf(film, bilder){
  const buehne = film.querySelector(".buehne"), hoehe = buehne.querySelector(".hoehe b"), balken = buehne.querySelector(".hoehe i"), wurzel = document.documentElement;
  const szenen = [...buehne.querySelectorAll("[data-von]")].map(e => ({ e, von: +e.dataset.von, bis: +e.dataset.bis, war: -1 }));
  let ist = null, vorher = null, zuletzt = 0, weite = innerWidth, saust = 0, still = 0;
  if (!ruhig.matches) hole("film");
  function schrift(p){
    for (const s of szenen){ const an = zwischen(p, s.von, s.bis, .018); if (an !== s.war){ s.war = an; s.e.style.opacity = an; s.e.style.translate = `0 ${(1 - an) * (p < (s.von + s.bis) / 2 ? 26 : -26)}px`; } }
    for (const b of bilder) b.style.opacity = 1 - weich(ENDE, .985, p);
    hoehe.textContent = "Höhe " + Math.round(hoeheFuer(p)).toLocaleString("de-DE"); balken.style.width = p * 100 + "%";
    buehne.classList.toggle("los", p > .025); buehne.classList.toggle("vorbei", p > .95); buehne.classList.toggle("leise", p > .455 && p < .56 || p > .79 && p < .9);
    wurzel.classList.toggle("im-film", !ruhig.matches && p < .95);
  }
  const ziel = () => ruhig.matches ? 0 : klemme(-film.getBoundingClientRect().top / Math.max(1, film.offsetHeight - buehne.offsetHeight));
  return {
    // Einmal je Bild. Gleitet weich dorthin, wo gerade gescrollt ist. dt in Sekunden. schritt: so weit ging es seit dem letzten Bild
    takt(dt){
      if (innerWidth !== weite){                       // Handy gedreht: an derselben Stelle im Film bleiben
        weite = innerWidth;
        if (zuletzt > 0 && zuletzt < 1) scrollTo({ top: film.offsetTop + zuletzt * (film.offsetHeight - buehne.offsetHeight), behavior: "instant" });
      }
      const z = zuletzt = ziel(); ist = ist === null ? z : Math.abs(z - ist) < .0002 ? z : misch(ist, z, 1 - Math.exp(-dt * 5.5));
      if (vorher !== null && ist > vorher && ist - vorher < .05) for (const [wann, name] of KLAENGE) if (vorher < wann && ist >= wann) ton(name);
      const schritt = vorher === null ? 0 : ist - vorher, schnell = Math.abs(schritt) / Math.max(dt, .004); schrift(ist); vorher = ist;
      // Der Wind saust so schnell, wie gescrollt wird. Im Weltall summt es, und ein paar Sekunden nach dem Scrollen wird es still
      saust += (schnell - saust) * Math.min(1, dt * 6); still = schnell > .002 ? 0 : still + dt;
      const wind = (zwischen(ist, .745, KNALL, .008) + .5 * zwischen(ist, .104, .27, .03)) * weich(.008, .1, saust), all = ALL(ist) * weich(7, 3, still);
      if (wind > .02) halte("film-wind", { laut: wind, hoch: .8 + Math.min(.5, saust * 2), hell: Math.min(1, .6 + saust * 2) });
      if (all > .02) halte("film-all", { laut: all });
      return { p: ist, schritt };
    },
    neu(){ ist = vorher = null; weite = innerWidth; schrift(ziel()); },      // nach einer Pause: beim nächsten Mal gleich an der richtigen Stelle
    get p(){ return ist; }
  };
}
