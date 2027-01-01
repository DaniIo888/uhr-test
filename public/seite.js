// Bringt Leben in die Seite eines Nutzers: test.danilo888.de/<name>. Name, Text, Links und Farben stehen schon da, die füllt der Server aus (src/nutzer-seite.js).
import { baueBlockwelt, sobaldNah } from "/blockwelt.js";
import { baueFigur, kleineFigur, holeSpieler, holeCapes, zeigeCapes } from "/figur.js";

const $ = id => document.getElementById(id);
const p = JSON.parse($("angaben").textContent);
const handy = matchMedia("(max-width:760px)");          // wie in block.css

// ---------- Capes ----------
// laeufer: der Skin, der oben herumläuft
async function capes(laeufer, spieler){
  const daten = await holeCapes(spieler.id);
  if (!daten.capes.length && !p.cape) return;             // sonst wäre die Höhle leer
  const unten = $("modellHoehle"), vorher = unten.getBoundingClientRect().top;
  $("capeHoehle").hidden = false;
  const hinten = baueFigur($("capeFigur"), { drehen: false });
  let cape = p.cape, elytra = p.elytra;
  async function haengeUm(){
    const id = cape;
    $("elytraKnopf").setAttribute("aria-pressed", elytra);
    laeufer.then(w => w?.haenge(id, elytra)).catch(() => {});
    const geht = await hinten.then(f => f.cape(id, elytra, true)).catch(() => false);
    if (id === cape) $("elytraKnopf").hidden = !geht;
  }
  zeigeCapes($("capes"), daten, cape, id => { cape = id; haengeUm(); });
  // Wer schon bei den Modellen ist, soll dort bleiben, wenn die Höhle darüber aufgeht
  if (!unten.hidden && vorher < innerHeight / 2) scrollBy({ top: unten.getBoundingClientRect().top - vorher, behavior: "instant" });
  $("elytraKnopf").onclick = () => { elytra = !elytra; haengeUm(); };
  await (await hinten).skin(spieler);
  haengeUm();
}

// ---------- Aufbau ----------
// Der Hinweis zum Graben klappt 10 Sekunden, nachdem man ihn zum ersten Mal sieht, wieder zu
const tipp = document.querySelector(".tipp");
sobaldNah(tipp, () => setTimeout(() => tipp.classList.add("zu"), 10000), 0);
const blockwelt = baueBlockwelt({
  boden: () => handy.matches ? $("szene") : $("oben"),   // am Handy stehen Name und Links schon unter der Erde
  hoehlen: () => [handy.matches && $("worte"), $("capeHoehle"), $("modellHoehle")].filter(h => h && !h.hidden),
  welt: p.welt, himmel: p.himmel, farbe: p.farbe
});
if (p.verirrt) import("/truthaehne.js").then(m => m.zeigeVerirrten($("szene"))).catch(e => console.warn(e));
else {
  const mitFigur = !!p.mc, spieler = mitFigur && holeSpieler(p.mc);
  if (p.uhr) import("/uhren.js").then(m => m.baueUhr(p.uhr)).catch(e => { console.warn(e); $("uhr").hidden = $("datum").hidden = true; });
  try { localStorage.removeItem("uhr:" + location.pathname); } catch {}       // früher konnten Besucher die Uhr wechseln
  $("modellReihe").addEventListener("leer", () => { $("modellHoehle").hidden = true; });      // keins ließ sich laden
  if (p.modelle.length) sobaldNah($("modellHoehle"), () => import("/modelle.js").then(m => { m.zeigeModelle(p.modelle, $("modellReihe")); if (!$("modellReihe").childElementCount) $("modellHoehle").hidden = true; }).catch(e => console.warn(e)), 400);
  // Was oben herumläuft: der Skin und die Truthähne
  const laeufer = import("/leben.js").then(m => {
    m.starteLeben(blockwelt.bild, "#uhr canvas,#linkliste .taste");
    import("/leiste.js").then(l => l.baueLeiste()).catch(e => console.warn(e));
    if (p.truthaehne) m.zeigeTruthaehne([$("worte"), $("capeHoehle"), $("modellHoehle")]);
    const skin = mitFigur && import("/laeufer.js").then(l => l.zeigeSkin(async box => kleineFigur(box, await spieler, p.cape, p.elytra)));
    Promise.resolve(skin).then(m.wuerfle, () => m.wuerfle());
    return skin;
  }).catch(e => console.warn(e));
  if (mitFigur) spieler.then(d => { sobaldNah(tipp, () => capes(laeufer, d).catch(e => console.warn(e)), 400); }).catch(e => console.warn(e));
}
