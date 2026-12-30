// Startseite: Blockwelt im Hintergrund und Vorführungen, die dieselben Bausteine benutzen wie die echten Seiten.
import { icon } from "/icons.js";
import { starteWelt, himmelJetzt } from "/welt.js";
import { baueFigur, holeSpieler, holeCapes, zeigeCapes, ladeBild } from "/figur.js";
import { NEUES, AUSSERDEM } from "/neues.js";

const $ = id => document.getElementById(id);
const neu = (art, klasse, ...inhalt) => { const e = document.createElement(art); if (klasse) e.className = klasse; e.append(...inhalt); return e; };
const bewegt = !matchMedia("(prefers-reduced-motion:reduce)").matches;
for (const e of document.querySelectorAll("[data-icon]")) e.prepend(icon(e.dataset.icon), " ");
$("domain").textContent = location.host;

// Erst laden, wenn der Besucher in die Nähe kommt
function sobaldNah(element, tun){
  new IntersectionObserver((e, wache) => {
    if (e.some(x => x.isIntersecting)){ wache.disconnect(); tun(); }
  }, { rootMargin: "500px" }).observe(element);
}

// ---------- Blockwelt und Punkte ----------
let stufe = 1, punkte = 0, ausblenden;
const brauche = () => 6 + stufe * 6;
function punkt(){
  punkte++;
  $("xp").classList.add("an"); clearTimeout(ausblenden);          // verschwindet wieder, wenn man aufhört zu graben
  ausblenden = setTimeout(() => $("xp").classList.remove("an"), 3500);
  if (punkte >= brauche()){
    punkte = 0; stufe++;
    $("xp").classList.remove("hoch"); void $("xp").offsetWidth; $("xp").classList.add("hoch");
    for (let i = 0; i < 3; i++) setTimeout(() => welt.feuerwerk(innerWidth * (.3 + .2 * i), innerHeight * (.35 + .1 * (i % 2))), i * 180);
  }
  $("xp").querySelector("b").textContent = "Stufe " + stufe;
  $("xp").querySelector("i").style.width = punkte / brauche() * 100 + "%";
}
function himmel(){
  document.documentElement.dataset.himmel = himmelJetzt();
  $("himmel").style.height = $("oben").getBoundingClientRect().bottom + scrollY + "px";
}
himmel(); setInterval(himmel, 60000); new ResizeObserver(himmel).observe($("oben"));
const welt = starteWelt({
  canvas: $("welt").firstElementChild, boden: $("oben"), hoehlen: document.querySelectorAll(".hoehle"),
  ziel: () => ({ x: innerWidth / 2, y: innerHeight - 24 }), beiPunkt: punkt
});

// ---------- Skin und Capes ----------
const BEISPIEL = "jeb_";                              // bis der Besucher selbst einen Namen eintippt
let auftrag = 0, spieler = null, cape = "", elytra = false;
const held = baueFigur($("held"), { folgen: true });
held.then(async f => { await f.skin({ datei: "/skin.png", schmal: true }); f.winken(); $("held").onclick = () => f.winken(); })
  .catch(e => { console.warn(e); $("held").replaceChildren(); });
let hinten = null;                                     // zweite Figur, sie zeigt das Cape
const beide = tun => Promise.all([held, hinten].map(f => f?.then(tun).catch(e => console.warn(e))));

function antwort(text, art = ""){
  for (const e of [document.querySelector(".schild .antwort"), $("capeTitel")]){ e.textContent = text; e.className = "antwort " + art; }
}
async function setzeCape(){
  const id = cape;
  const [, geht] = await Promise.all([held.then(f => f.cape(id, elytra, false)), hinten?.then(f => f.cape(id, elytra, true))].map(p => p?.catch(() => false)));
  if (id === cape) $("elytraKnopf").hidden = !geht;
}
$("elytraKnopf").onclick = () => { elytra = !elytra; $("elytraKnopf").setAttribute("aria-pressed", elytra); setzeCape(); };

async function zeigeSpieler(name, beispiel){
  const nr = ++auftrag;
  antwort("Sucht " + name + " …");
  let d;
  try { d = await holeSpieler(name); } catch (e){ if (nr === auftrag) antwort(e.message, "schlecht"); return; }
  if (nr !== auftrag) return;
  spieler = d; cape = "";
  if (!beispiel){
    held.then(f => f.skin(d).then(() => f.winken())).catch(e => console.warn(e));
    probeSkin("/api/bild/" + d.skin, d.schmal); $("probeName").textContent = d.name;
    if (!$("wunsch").value){ $("wunsch").value = d.name.toLowerCase(); pruefeWunsch(); }
  }
  hinten?.then(f => f.skin(d)).catch(e => console.warn(e));
  $("capes").replaceChildren(); $("elytraKnopf").hidden = true;
  antwort(`Hallo ${d.name}! Sucht deine Capes …`);
  if (beispiel) antwort(`Beispiel: ${d.name}. Sucht Capes …`);
  const daten = await holeCapes(d.id);
  if (nr !== auftrag) return;
  const zahl = daten.capes.length, gefunden = zahl === 1 ? "1 Cape gefunden." : zahl + " Capes gefunden.";
  antwort(beispiel ? `Beispiel: ${d.name}, ${gefunden}` : `Hallo ${d.name}! ${gefunden}`, "gut");
  if (beispiel) document.querySelector(".schild .antwort").textContent = "";
  cape = daten.capes[0]?.id || "";
  zeigeCapes($("capes"), daten, cape, id => { cape = id; setzeCape(); });
  setzeCape();
}
for (const f of document.querySelectorAll("[data-spieler]")) f.onsubmit = e => {
  e.preventDefault();
  const name = f.elements.spieler.value.trim();
  for (const i of document.querySelectorAll("[name=spieler]")) i.value = name;
  zeigeSpieler(name);
};
sobaldNah($("capes-hoehle"), () => {
  hinten = baueFigur($("capeFigur"), { drehen: false });
  hinten.catch(() => $("capeFigur").replaceChildren());
  if (spieler){ hinten.then(f => f.skin(spieler)).catch(e => console.warn(e)); setzeCape(); }
  else if (!auftrag) zeigeSpieler(BEISPIEL, true);
});

// ---------- Baukasten: Links und Farben ----------
const LINKS = [["YouTube", "youtube"], ["Twitch", "twitch"], ["Discord", "chat"], ["TikTok", "video"], ["Spotify", "spotify"], ["Shop", "shop"]];
const FARBEN = [["Nacht", "#10141c", "#ffd66b", "#e8edf5"], ["Sand", "#f3e9d2", "#c0392b", "#10141c"], ["Kirsche", "#3b1226", "#ff9ec4", "#ffeef5"],
  ["Moos", "#17301f", "#a4d65e", "#edf7e6"], ["Eis", "#dff1f7", "#2b7fa3", "#10141c"], ["Lava", "#2a0f0a", "#ff7a3c", "#ffeee6"]];
const an = new Set(["YouTube", "Discord"]);
const probeLink = ([name, bild]) => { const z = neu("span", "", icon(bild), name); z.dataset.name = name; return z; };
for (const l of LINKS){
  const b = neu("button", "taste", icon(l[1]), l[0]);
  b.type = "button"; b.setAttribute("aria-pressed", an.has(l[0]));
  b.onclick = () => {
    const war = an.delete(l[0]);
    if (war) $("probeLinks").querySelector(`[data-name="${l[0]}"]`).remove();
    else { an.add(l[0]); $("probeLinks").append(probeLink(l)); }
    b.setAttribute("aria-pressed", !war);
  };
  $("linkWahl").append(b);
}
$("probeLinks").append(...LINKS.filter(l => an.has(l[0])).map(probeLink));
for (const [name, grund, akzent, schrift] of FARBEN){
  const probe = neu("i"), b = neu("button", "taste", probe, name);
  probe.style.cssText = `--a:${grund};--b:${akzent}`;
  b.type = "button"; b.setAttribute("aria-pressed", name === "Nacht");
  b.onclick = () => {
    for (const x of $("farbWahl").children) x.setAttribute("aria-pressed", x === b);
    $("probe").style.cssText = `--grund:${grund};--akzent:${akzent};--schrift:${schrift}`;
  };
  $("farbWahl").append(b);
}
// Vorderseite des Skins flach zeichnen: [x, y im Skin, zweite Lage, Breite, Höhe, Ziel x, Ziel y]
async function probeSkin(datei, schmal){
  const bild = await ladeBild(datei).catch(() => null);
  if (!bild) return;
  const c = $("probeSkin").getContext("2d"), alt = bild.naturalHeight === 32, a = schmal ? 3 : 4;
  c.clearRect(0, 0, 16, 32);
  const teil = (x, y, b, h, zx, zy) => c.drawImage(bild, x, y, b, h, zx, zy, b, h);
  teil(8, 8, 8, 8, 4, 0); teil(20, 20, 8, 12, 4, 8); teil(44, 20, a, 12, 4 - a, 8); teil(4, 20, 4, 12, 4, 20);
  if (alt){ teil(44, 20, 4, 12, 12, 8); teil(4, 20, 4, 12, 8, 20); } else { teil(36, 52, a, 12, 12, 8); teil(20, 52, 4, 12, 8, 20); }
  teil(40, 8, 8, 8, 4, 0);
  if (!alt){ teil(20, 36, 8, 12, 4, 8); teil(44, 36, a, 12, 4 - a, 8); teil(52, 52, a, 12, 12, 8); teil(4, 36, 4, 12, 4, 20); teil(4, 52, 4, 12, 8, 20); }
}
probeSkin("/skin.png", true);
if (bewegt) $("bau-hoehle").addEventListener("pointermove", e => {       // kippt leicht zur Maus
  if (e.pointerType !== "touch") $("probe").style.rotate = ((e.clientX / innerWidth - .5) * 7).toFixed(1) + "deg";
});

// ---------- Uhren und Modelle ----------
sobaldNah($("uhren-hoehle"), () => import("/uhren.js").then(m => m.baueUhr("kaminuhr")));
sobaldNah($("modelle-hoehle"), () => import("/modelle.js").then(m => m.zeigeModelle(["anarchy", "xp", "briefkasten", "hut"], $("modellReihe"))));

// ---------- Neuigkeiten ----------
const zeile = e => {
  const titel = e.ort ? Object.assign(neu("a", "", e.titel), { href: e.ort }) : e.titel;
  return neu("li", "", icon(e.icon), neu("b", "", titel), e.text);
};
let tag, liste;
for (const e of NEUES){
  if (e.datum !== tag){
    tag = e.datum; liste = neu("ul");
    $("neues").append(neu("h3", "", new Date(tag + "T12:00").toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" })), liste);
  }
  liste.append(zeile(e));
}
$("ausserdem").append(...AUSSERDEM.map(zeile));

// ---------- Eigene Adresse ----------
let warte;
function wunschAntwort(text, art = ""){ $("wunschAntwort").textContent = text; $("wunschAntwort").className = "antwort " + art; }
function pruefeWunsch(){
  clearTimeout(warte);
  const name = $("wunsch").value.trim().toLowerCase();
  if (!/^[a-z0-9_-]{3,20}$/.test(name)) return wunschAntwort("3 bis 20 Zeichen: a–z, Zahlen, _ und -", name.length > 2 ? "schlecht" : "");
  wunschAntwort("Schaut nach …");
  warte = setTimeout(async () => {
    const a = await fetch("/api/frei/" + name).catch(() => null), d = a?.ok ? await a.json().catch(() => null) : null;
    if ($("wunsch").value.trim().toLowerCase() !== name) return;
    if (!d) return wunschAntwort("");
    wunschAntwort(d.frei ? `${location.host}/${name} ist noch frei.` : "Dieser Name ist leider schon vergeben.", d.frei ? "gut" : "schlecht");
  }, 350);
}
$("wunsch").oninput = pruefeWunsch;
$("adressForm").onsubmit = e => { e.preventDefault(); location.href = "/konto#name=" + encodeURIComponent($("wunsch").value.trim().toLowerCase()); };
