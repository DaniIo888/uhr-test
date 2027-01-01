// Startseite: Blockwelt im Hintergrund und Vorführungen, die dieselben Bausteine benutzen wie die echten Seiten.
import { icon } from "/icons.js";
import { baueBlockwelt, bau, sobaldNah, ohneLeerzeichen } from "/blockwelt.js";
import { WELTEN } from "/welt.js";
import { baueFigur, kleineFigur, holeSpieler, holeCapes, zeigeCapes, ladeBild } from "/figur.js";

const $ = id => document.getElementById(id);
const bewegt = !matchMedia("(prefers-reduced-motion:reduce)").matches;
$("domain").textContent = location.host;

// ---------- Blockwelt ----------
const welt = baueBlockwelt({ boden: $("tiefe"), hoehlen: document.querySelectorAll(".hoehle") });

// Beim Herunterscrollen gleiten die Höhlen sanft herein (siehe film.css)
if (bewegt){
  if (scrollY < innerHeight * 7) document.documentElement.classList.add("im-film");      // solange fehlt die Leiste unten
  const wache = new IntersectionObserver(alle => { for (const e of alle) if (e.isIntersecting || e.boundingClientRect.top < 0){ e.target.classList.remove("warte"); wache.unobserve(e.target); } }, { rootMargin: "0px 0px -12% 0px" });
  for (const h of document.querySelectorAll(".hoehle")) if (h.getBoundingClientRect().top > innerHeight){ h.classList.add("warte"); wache.observe(h); }
}

// ---------- Skin und Capes ----------
const BEISPIEL = "jeb_";                              // bis der Besucher selbst einen Namen eintippt
let vorschlag = "";                                    // Wunschadresse, solange der Besucher selbst nichts eingetippt hat
let auftrag = 0, spieler = null, cape = "", elytra = false;
let nurUnten = false;                                  // das Beispiel gehört nur in die Höhle, nicht zur Figur ganz oben
// Ganz oben läuft der Film als fertiges Video. Erst wenn der Besucher seinen Namen eintippt, malt ihn der Browser selbst, dann mit dem eigenen Skin
const film = $("film");
const video = import("/film/video.js").then(m => m.starteVideo(film));
if (bewegt) import("/pfeiltasten.js").then(m => m.gleite(film));      // Pfeiltaste gedrückt halten
let live = null, videoGeht = true;
function maleSelbst(d){
  const zurueck = () => { live = Promise.reject(new Error("Zu langsam für den eigenen Film")); live.catch(() => {}); film.querySelector(".buehne>canvas").style.opacity = 0; video.then(v => v.weiter(), () => {}); };
  return live ||= import("/film/film.js").then(async m => {
    const f = await m.starteFilm(film, d, videoGeht && zurueck);
    f.aendere(lage); setTimeout(() => video.then(v => v.halt(), () => {}), 600); return f;
  });
}
video.then(v => v.geladen).catch(e => {                // der Browser kann das Video nicht: dann eben selbst malen, und ohne 3D bleiben nur Himmel und Text
  console.warn(e); videoGeht = false;
  return maleSelbst({ datei: "/skin.png", schmal: true, cape: "vanilla:2340c0e03dd24a11b15a8b33c2a7e9e32abb2051b2481d0ba7defd635ca7a933" });
}).catch(e => { console.warn(e); film.classList.add("ohne"); document.documentElement.classList.remove("im-film"); if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView(); });
film.addEventListener("click", e => { if (!e.target.closest("a,button,input,label")) (live || video).then(f => f.winken()).catch(() => {}); });
let laeufer = null;                                    // der kleine, der herumläuft
let hinten = null;                                     // zweite Figur, sie zeigt das Cape

function antwort(text, art = ""){
  for (const e of nurUnten ? [$("capeTitel")] : [document.querySelector(".schild .antwort"), $("capeTitel")]){ e.textContent = text; e.className = "antwort " + art; }
}
async function setzeCape(){
  const id = cape;
  const [, geht] = await Promise.all([nurUnten ? null : live?.then(f => f.cape(id, elytra, false)), hinten?.then(f => f.cape(id, elytra, true))].map(p => p?.catch(() => false)));
  if (id === cape) $("elytraKnopf").hidden = !geht;
}
$("elytraKnopf").onclick = () => { elytra = !elytra; $("elytraKnopf").setAttribute("aria-pressed", elytra); setzeCape(); };

async function zeigeSpieler(name, beispiel = false){
  const nr = ++auftrag;
  nurUnten = beispiel;
  antwort("Sucht " + name + " …");
  let d;
  try { d = await holeSpieler(name); } catch (e){ if (nr === auftrag){ antwort(e.message, "schlecht"); $("capes").replaceChildren(); $("elytraKnopf").hidden = true; } return; }
  if (nr !== auftrag) return;
  spieler = d; cape = ""; setzeCape();                  // das alte Cape sofort abnehmen
  if (!beispiel){
    const schon = live; maleSelbst(d).then(async f => { if (schon) await f.skin(d); f.winken(); }).catch(e => console.warn(e));
    probeSkin("/api/image/" + d.skin, d.schmal); $("probeName").textContent = d.name;
    if ($("wunsch").value === vorschlag){ $("wunsch").value = vorschlag = d.name.toLowerCase(); pruefeWunsch(); }
  }
  hinten?.then(f => f.skin(d)).catch(e => console.warn(e));
  if (!beispiel) laeufer?.then(async w => w.kleide(await ladeBild("/api/image/" + d.skin), d.schmal)).catch(e => console.warn(e));
  $("capes").replaceChildren(); $("elytraKnopf").hidden = true;
  const anrede = beispiel ? `Beispiel: ${d.name}.` : `Hallo ${d.name}!`;
  antwort(anrede + " Sucht Capes …");
  const daten = await holeCapes(d.id);
  if (nr !== auftrag) return;
  const zahl = daten.capes.length;
  if (!zahl && daten.fehlt?.length) antwort(anrede + " Die Cape-Suche klappt gerade nicht.");
  else antwort(`${anrede} ${zahl === 1 ? "1 Cape" : zahl + " Capes"} gefunden.`, "gut");
  cape = daten.capes[0]?.id || "";
  zeigeCapes($("capes"), daten, cape, id => { cape = id; setzeCape(); });
  setzeCape();
}
document.querySelectorAll("input:not([type=file])").forEach(ohneLeerzeichen);
for (const f of document.querySelectorAll("[data-spieler]")) f.onsubmit = e => {
  e.preventDefault();
  const name = f.elements.spieler.value.trim();
  for (const i of document.querySelectorAll("[name=spieler]")) i.value = name;
  zeigeSpieler(name);
};
sobaldNah($("cape-demo"), () => {
  hinten = baueFigur($("capeFigur"), { drehen: false });
  hinten.catch(() => $("capeFigur").replaceChildren());
  if (spieler){ hinten.then(f => f.skin(spieler)).catch(e => console.warn(e)); setzeCape(); }
  else if (!auftrag || $("capeTitel").classList.contains("schlecht")) zeigeSpieler(BEISPIEL, true);
});

// ---------- Was auf der Blockwelt herumläuft ----------
function rufeLaeufer(){
  if (laeufer) return laeufer;
  import("/uhren.js").then(m => m.kleineUhr($("laufuhr"))).catch(e => { console.warn(e); $("laufuhr").remove(); });
  laeufer = Promise.all([import("/leben.js"), import("/laeufer.js")]).then(([leben, m]) => {
    leben.starteLeben(welt.bild, "#laufuhr,#walker .taste");
    return m.zeigeVorfuehrung($("lauf"), box => kleineFigur(box, auftrag && !nurUnten && spieler || { datei: "/skin.png", schmal: true })).then(w => { leben.wuerfle(w); return w; });
  });
  laeufer.then(w => { for (const b of document.querySelectorAll("[data-tu]")){ b.disabled = false; b.onclick = () => w.befiehl(b.dataset.tu); } }).catch(e => console.warn(e));
  return laeufer;
}
sobaldNah($("walker"), rufeLaeufer);
// Die Hotbar: Für den Orbital-Schlag geht es erst zur Vorführung, dort läuft der Skin
import("/leiste.js").then(async l => {
  (await import("/leben.js")).starteLeben(welt.bild, "#laufuhr,#walker .taste");
  l.baueLeiste(async () => {
    const r = $("lauf").getBoundingClientRect();
    if (r.top < 0 || r.bottom > innerHeight){ $("lauf").scrollIntoView({ block: "center", behavior: bewegt ? "smooth" : "instant" }); await new Promise(f => setTimeout(f, bewegt ? 900 : 50)); }
    await rufeLaeufer().catch(() => {});
  });
}).catch(e => console.warn(e));

// ---------- Baukasten: Links und Knöpfe ----------
const LINKS = [["YouTube", "youtube"], ["Twitch", "twitch"], ["Discord", "chat"], ["TikTok", "video"], ["Spotify", "spotify"], ["Shop", "shop"]];
const AKZENTE = [["Gold", "#ffd66b"], ["Orange", "#ff8a4c"], ["Rosa", "#ff9ec4"], ["Lila", "#b79bff"], ["Blau", "#6fb7ff"], ["Grün", "#a4d65e"]];
const an = new Set(["YouTube", "Discord", "Shop"]);
const probeLink = ([name, bild]) => { const z = bau("span", "", icon(bild), name); z.dataset.name = name; return z; };
const schalter = (gedrueckt, tun, ...inhalt) => {
  const b = bau("button", "taste", ...inhalt);
  b.type = "button"; b.setAttribute("aria-pressed", gedrueckt); b.onclick = () => tun(b);
  return b;
};
const waehle = b => { for (const x of b.parentElement.children) x.setAttribute("aria-pressed", x === b); };
$("linkWahl").append(...LINKS.map(l => schalter(an.has(l[0]), b => {
  const war = an.delete(l[0]);
  if (war) $("probeLinks").querySelector(`[data-name="${l[0]}"]`).remove();
  else { an.add(l[0]); $("probeLinks").append(probeLink(l)); }
  b.setAttribute("aria-pressed", !war);
}, icon(l[1]), l[0])));
$("probeLinks").append(...LINKS.filter(l => an.has(l[0])).map(probeLink));
$("probe").dataset.knoepfe = "stein";
for (const [art, name] of [["stein", "Stein"], ["holz", "Holz"]])
  $("knopfWahl").append(schalter(art === "stein", b => { waehle(b); $("probe").dataset.knoepfe = art; }, bau("i", art), name));
for (const [name, farbe] of AKZENTE){
  const b = schalter(false, b => { waehle(b); $("probe").dataset.knoepfe = "farbe"; $("probe").style.setProperty("--akzent", farbe); }, icon("haken"));
  b.classList.add("farbe"); b.style.setProperty("--akzent", farbe); b.setAttribute("aria-label", "Akzentfarbe " + name); b.title = name;
  $("knopfWahl").append(b);
}
// Vorderseite des Skins flach zeichnen, erst die untere Lage, dann die obere
let probeNr = 0;
async function probeSkin(datei, schmal){
  const nr = ++probeNr, bild = await ladeBild(datei).catch(() => null);
  if (!bild || nr !== probeNr) return;
  const c = $("probeSkin").getContext("2d"), alt = bild.naturalHeight === 32, a = schmal ? 3 : 4;
  c.clearRect(0, 0, 16, 32);
  const teil = (x, y, b, h, zx, zy) => c.drawImage(bild, x, y, b, h, zx, zy, b, h);
  teil(8, 8, 8, 8, 4, 0); teil(20, 20, 8, 12, 4, 8); teil(44, 20, a, 12, 4 - a, 8); teil(4, 20, 4, 12, 4, 20);
  if (alt){ teil(44, 20, 4, 12, 12, 8); teil(4, 20, 4, 12, 8, 20); } else { teil(36, 52, a, 12, 12, 8); teil(20, 52, 4, 12, 8, 20); }
  teil(40, 8, 8, 8, 4, 0);
  if (!alt){ teil(20, 36, 8, 12, 4, 8); teil(44, 36, a, 12, 4 - a, 8); teil(52, 52, a, 12, 12, 8); teil(4, 36, 4, 12, 4, 20); teil(4, 52, 4, 12, 8, 20); }
}
probeSkin("/skin.png", true);

// ---------- Welten ----------
const lage = { welt: "wiese", himmel: "auto" };
const HIMMEL = { auto: ["Automatisch", "Der Himmel passt zu deiner Uhrzeit."], tag: ["Tag", "Jetzt ist Tag."], abend: ["Abend", "Jetzt ist Abend."], nacht: ["Nacht", "Jetzt ist Nacht."] };
for (const [id, name] of Object.entries(WELTEN)){
  const b = schalter(id === lage.welt, b => { waehle(b); lage.welt = id; verwandle(b); }, bau("i"), name);
  b.dataset.welt = id; $("weltWahl").append(b);
}
for (const [id, [name]] of Object.entries(HIMMEL)){
  const b = schalter(id === lage.himmel, b => { waehle(b); lage.himmel = id; verwandle(); }, bau("i"), name);
  b.dataset.wahl = id; $("himmelWahl").append(b);
}
function verwandle(knopf){
  if (knopf && bewegt) zerfalle(knopf);
  welt.aendere(lage); live?.then(f => f.aendere(lage)).catch(() => {});
  $("probe").dataset.welt = lage.welt; probeBoden(lage.welt).catch(e => console.warn(e));
  const fest = lage.welt === "nether" || lage.welt === "ende";       // die haben ihren eigenen Himmel
  for (const b of $("himmelWahl").children) b.disabled = fest;
  $("himmelText").textContent = fest ? `${lage.welt === "nether" ? "Der Nether" : "Das Ende"} hat einen eigenen Himmel.` : HIMMEL[lage.himmel][1];
}
// Die Figur im Baukasten steht auf dem Block, der im Bild der Welt unten links ist
async function probeBoden(id){
  const bild = await ladeBild(`/bloecke/welt-${id}.png`), block = document.createElement("canvas");
  block.width = block.height = 16; block.getContext("2d").drawImage(bild, 0, -16);
  if (id === lage.welt) $("probe").style.setProperty("--boden", `url(${block.toDataURL()})`);
}
// Die alte Welt zerfällt vom Knopf aus Block für Block, darunter ist schon die neue
let zerfall;
function zerfalle(knopf){
  zerfall?.remove();
  const bild = $("welt").firstElementChild, alt = document.createElement("canvas"), c = (zerfall = bild.cloneNode()).getContext("2d");
  alt.width = bild.width; alt.height = bild.height; alt.getContext("2d").drawImage(bild, 0, 0); c.drawImage(alt, 0, 0);
  $("welt").append(zerfall);
  const gross = parseFloat(bild.style.width) / bild.width, seite = zerfall.getBoundingClientRect(), k = knopf.getBoundingClientRect();
  const versatz = (($("tiefe").getBoundingClientRect().bottom - seite.top) / gross) % 16 - 16, bloecke = [];
  for (let y = versatz; y < alt.height; y += 16) for (let x = 0; x < alt.width; x += 16){
    const px = seite.left + x * gross, py = seite.top + y * gross;
    if (py < -16 * gross || py > innerHeight) c.clearRect(x, y, 16, 16);
    else bloecke.push([x, y, Math.min(800, Math.hypot(px - k.left - k.width / 2, py - k.top - k.height / 2) * .55) + Math.random() * 160]);
  }
  const mein = zerfall; let start;
  requestAnimationFrame(function bildchen(jetzt){
    start ??= jetzt;
    if (!mein.isConnected) return;
    let offen = false;
    for (const b of bloecke){
      const [x, y, wann] = b, rest = 1 - (jetzt - start - wann) / 200;    // 1 = noch ganz, 0 = weg
      if (rest >= 1 || b.weg){ offen ||= !b.weg; continue; }
      c.clearRect(x, y, 16, 16);
      if (rest <= 0){ b.weg = true; continue; }
      offen = true;
      const g = 16 * rest, r = (16 - g) / 2;
      c.drawImage(alt, x, y, 16, 16, x + r, y + r, g, g);
    }
    if (offen) requestAnimationFrame(bildchen); else mein.remove();
  });
}
verwandle();

// ---------- Uhren und Modelle ----------
sobaldNah($("clocks"), () => import("/uhren.js").then(m => m.baueUhr("spieluhr")).catch(e => console.warn(e)));

// Eigene Modelle bleiben hier im Browser, hochgeladen wird erst auf der Konto-Seite
const BEISPIELE = [["anarchy", "Anarchy Trophy"], ["xp", "XP Trophy"], ["briefkasten", "Briefkasten"], ["hut", "Silvester-Hut 2027"]].map(([id, name]) => ({ id, name }));
let gezeigt = null;
async function zeigeModell(eigenes){
  const { zeigeModelle } = await import("/modelle.js");
  gezeigt?.weg(); $("modellReihe").replaceChildren();
  gezeigt = zeigeModelle(eigenes ? [eigenes] : BEISPIELE, $("modellReihe"));
  $("models").classList.toggle("eigenes", !!eigenes);
  $("modellText").hidden = !!eigenes; $("modellEigen").hidden = !eigenes;
}
const melder = id => (text, art = "") => { $(id).textContent = text; $(id).className = "antwort " + art; };
const modellAntwort = melder("modellAntwort"), wunschAntwort = melder("wunschAntwort");
let modellNr = 0;                                      // es zählt immer die letzte Datei
async function probiereModell(datei){
  if (!datei) return;
  const nr = ++modellNr;
  modellAntwort("Öffnet " + datei.name + " …");
  const helfer = await Promise.all([import("/modell-datei.js"), import("/modelle.js")]).catch(e => console.warn(e));
  if (!helfer) return modellAntwort("Das hat gerade nicht geladen. Versuch es bitte noch einmal.", "schlecht");
  try {
    const { name, modell } = await helfer[0].leseModell(datei);
    if (nr !== modellNr) return;
    await zeigeModell({ id: "eigenes", name, groesse: "gross", daten: modell });
    const da = $("modellReihe").childElementCount;
    modellAntwort(da ? "Da ist es! Dreh es mit der Maus oder dem Finger." : "Dein Browser kann hier leider kein 3D zeigen.", da ? "gut" : "schlecht");
  } catch (e){ if (nr === modellNr) modellAntwort(e.message, "schlecht"); }
}
if (matchMedia("(pointer:coarse)").matches) $("modellDatei").removeAttribute("accept");           // Handys kennen .bbmodel nicht und zeigen die Datei sonst vielleicht grau
$("modellKnopf").onclick = () => $("modellDatei").click();
$("modellDatei").onchange = e => { probiereModell(e.target.files[0]); e.target.value = ""; };   // leeren, damit dieselbe Datei noch einmal geht
$("modellZurueck").onclick = () => { modellNr++; modellAntwort(""); zeigeModell().catch(e => console.warn(e)); $("modellKnopf").focus(); };
// Fallenlassen klappt auf der ganzen Seite, sonst würde der Browser die Datei öffnen
const mitDatei = e => e.dataTransfer?.types.includes("Files");
addEventListener("dragover", e => { if (mitDatei(e)){ e.preventDefault(); $("ablage").classList.add("nah"); } });
addEventListener("dragleave", e => { if (!e.relatedTarget) $("ablage").classList.remove("nah"); });
addEventListener("drop", e => {
  if (!mitDatei(e)) return;
  e.preventDefault(); $("ablage").classList.remove("nah");
  $("models").scrollIntoView({ block: "nearest" }); probiereModell(e.dataTransfer.files[0]);
});
sobaldNah($("models"), () => { if (!gezeigt) zeigeModell().catch(e => console.warn(e)); });

// ---------- Eigene Adresse ----------
let warte;
const BELEGT = "Dieser Name ist leider nicht frei.";
const istFrei = name => fetch("/api/available/" + name, { signal: AbortSignal.timeout(10000) }).then(a => a.json()).then(d => d.frei).catch(() => {});      // undefined: Server antwortet nicht
function pruefeWunsch(){
  clearTimeout(warte);
  const name = $("wunsch").value.trim().toLowerCase();
  if (!/^[a-z0-9_-]{3,20}$/.test(name)) return wunschAntwort("3 bis 20 Zeichen: a–z, Zahlen, _ und -", name.length > 2 ? "schlecht" : "");
  wunschAntwort("Schaut nach …");
  warte = setTimeout(async () => {
    const frei = await istFrei(name);
    if ($("wunsch").value.trim().toLowerCase() !== name) return;
    if (frei === undefined) return wunschAntwort("");
    wunschAntwort(frei ? `${location.host}/${name} ist noch frei.` : BELEGT, frei ? "gut" : "schlecht");
  }, 350);
}
$("wunsch").oninput = pruefeWunsch;
$("adressForm").onsubmit = async e => {
  e.preventDefault();
  const name = $("wunsch").value.trim().toLowerCase();
  if ($("wunschAntwort").classList.contains("schlecht")) return $("wunsch").focus();
  if (!$("wunschAntwort").classList.contains("gut") && await istFrei(name) === false){ clearTimeout(warte); wunschAntwort(BELEGT, "schlecht"); return $("wunsch").focus(); }      // Enter, bevor die Antwort da war
  location.href = "/account#name=" + encodeURIComponent(name);
};
