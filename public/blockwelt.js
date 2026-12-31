// Himmel, Blockwelt und Punkteleiste. Gleich für die Startseite, die Nutzerseiten und die Konto-Seite.
// Die Seite braucht dafür <body class="block"> mit #himmel, #welt (mit <canvas>) und #xp, siehe index.html.
import { starteWelt, himmelArt } from "/welt.js";
import { ton } from "/sounds.js";

const $ = id => document.getElementById(id);
// Neues Element mit Klasse und Inhalt
export const bau = (art, klasse, ...inhalt) => { const e = document.createElement(art); if (klasse) e.className = klasse; e.append(...inhalt); return e; };
// Erst laden, wenn der Besucher in die Nähe kommt
export function sobaldNah(element, tun, rand = 500){
  new IntersectionObserver((e, wache) => {
    if (e.some(x => x.isIntersecting)){ wache.disconnect(); tun(); }
  }, { rootMargin: rand + "px" }).observe(element);
}
// Handy-Tastaturen hängen gern ein Leerzeichen an, in Namen gibt es aber keine
export const ohneLeerzeichen = feld => feld.addEventListener("input", () => { if (/\s/.test(feld.value)) feld.value = feld.value.replace(/\s/g, ""); });
const wert = w => typeof w === "function" ? w() : w;

// Welche Schrift auf einer Farbe besser zu lesen ist. helligkeit: 0 (schwarz) bis 1 (weiß), farbe: zum Beispiel "#10141c"
export const rgb = farbe => [1, 3, 5].map(i => parseInt(farbe.slice(i, i + 2), 16));
export const helligkeit = c => c.map(w => (w /= 255) <= .04045 ? w / 12.92 : ((w + .055) / 1.055) ** 2.4).reduce((s, w, i) => s + w * [.2126, .7152, .0722][i], 0);
export const schriftAuf = farbe => helligkeit(rgb(farbe)) > .179 ? "#000" : "#fff";

// boden: Element, an dessen Unterkante die Erde anfängt. hoehlen: Kästen, um die herum frei gegraben ist.
// Beides darf auch eine Funktion sein, wenn es am Handy ein anderes Element ist.
// welt: siehe WELTEN in welt.js. himmel: auto, morgen, tag, abend, nacht oder farbe (dann zählt farbe, zum Beispiel "#10141c").
export function baueBlockwelt({ boden, hoehlen, welt = "wiese", himmel = "auto", farbe = "#10141c" }){
  const lage = { welt, himmel, farbe };
  let stufe = 1, punkte = 0, ausblenden;
  const brauche = () => 6 + stufe * 6;
  function punkt(){
    punkte++;
    ton("punkt", { laut: .3, hoch: .9 + punkte / brauche() * .5 });
    $("xp").classList.add("an"); clearTimeout(ausblenden);          // verschwindet wieder, wenn man aufhört zu graben
    ausblenden = setTimeout(() => $("xp").classList.remove("an"), 3500);
    if (punkte >= brauche()){
      punkte = 0; stufe++; ton("stufe", { laut: .7 });
      $("xp").classList.remove("hoch"); void $("xp").offsetWidth; $("xp").classList.add("hoch");
      for (let i = 0; i < 3; i++) setTimeout(() => bild.feuerwerk(innerWidth * (.3 + .2 * i), innerHeight * (.35 + .1 * (i % 2))), i * 180);
    }
    $("xp").querySelector("b").textContent = "Stufe " + stufe;
    $("xp").querySelector("i").style.width = punkte / brauche() * 100 + "%";
  }
  function maleHimmel(){
    const wurzel = document.documentElement, art = himmelArt(lage.welt, lage.himmel);
    wurzel.dataset.himmel = art; wurzel.style.setProperty("--himmelfarbe", lage.farbe); wurzel.style.setProperty("--auf-himmelfarbe", schriftAuf(lage.farbe));
    wurzel.toggleAttribute("data-hell", art === "tag" || (art === "farbe" && schriftAuf(lage.farbe) === "#000"));
    $("himmel").style.height = wert(boden).getBoundingClientRect().bottom + scrollY + "px";
  }
  maleHimmel(); new ResizeObserver(maleHimmel).observe(document.querySelector("main"));
  const bild = starteWelt({
    canvas: $("welt").firstElementChild, boden: () => wert(boden), hoehlen: () => wert(hoehlen), welt, himmel,
    ziel: () => ({ x: innerWidth / 2, y: innerHeight - 24 }), beiPunkt: punkt
  });
  setInterval(() => { maleHimmel(); bild.male(); }, 60000);
  return {
    bild,                                                            // die Welt selbst, siehe starteWelt()
    aendere(neu){ Object.assign(lage, neu); maleHimmel(); bild.aendere(neu); }      // zum Beispiel aendere({ welt: "nether" })
  };
}
