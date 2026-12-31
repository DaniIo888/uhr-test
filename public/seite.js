// Baut die Seite eines Nutzers auf: test.danilo888.de/<name>
import { icon } from "/icons.js";
import { baueBlockwelt, rgb, helligkeit, schriftAuf } from "/blockwelt.js";
import { baueFigur, holeSpieler, holeCapes, zeigeCapes } from "/figur.js";

// Steht auf Danilos Seite, solange es dort noch kein Konto gibt
const VORLAGE = { titel: "Danilo888", bio: "", mc: "", cape: "", elytra: false, links: [], akzent: "#ffd66b", hintergrund: "#10141c",
  uhr: "navy", truthaehne: true, welt: "wiese", himmel: "auto", knoepfe: "stein",
  modelle: ["anarchy", "xp", "briefkasten", "hut"].map(id => ({ id, name: "", groesse: "mittel" })) };
const $ = id => document.getElementById(id);
const name = location.pathname.slice(1).toLowerCase(), istDanilo = name === "danilo888";
const handy = matchMedia("(max-width:760px)");          // wie in block.css
for (const e of document.querySelectorAll("[data-icon]")) e.prepend(icon(e.dataset.icon));

// Erst laden, wenn der Besucher in die Nähe kommt
function sobaldNah(element, tun){
  new IntersectionObserver((e, wache) => {
    if (e.some(x => x.isIntersecting)){ wache.disconnect(); tun(); }
  }, { rootMargin: "400px" }).observe(element);
}

// ---------- Farben ----------
function aufhellen(farbe){                               // damit dunkle Akzentfarben auf dunklem Grund zu sehen sind
  let c = rgb(farbe);
  while (helligkeit(c) < .25) c = c.map(w => w + (255 - w) * .15);
  return `rgb(${c.map(Math.round)})`;
}
function farben(p){
  const stil = document.documentElement.style;
  stil.setProperty("--akzent", p.akzent); stil.setProperty("--auf-akzent", schriftAuf(p.akzent));
  stil.setProperty("--akzent-hell", aufhellen(p.akzent));
}

// ---------- Name und Links ----------
function titel(text){
  $("titel").textContent = text;
  $("titel").style.setProperty("--zeichen", Math.max(text.length / 2.2, ...text.split(/[\s-]+/).map(w => w.length)));    // je länger, desto kleiner
}
function links(p){
  const liste = $("linkliste");
  liste.hidden = !p.links.length; liste.dataset.art = p.knoepfe; liste.classList.toggle("viele", p.links.length > 5);
  liste.append(...p.links.map(l => {
    const a = document.createElement("a"), fach = document.createElement("i"), text = document.createElement("span");
    a.className = "taste"; a.href = l.url; a.rel = "noopener nofollow ugc";
    if (!l.url.startsWith("mailto:")) a.target = "_blank";
    fach.append(icon(l.icon)); text.textContent = l.name; a.append(fach, text);
    return a;
  }));
}

// ---------- Figur und Capes ----------
async function figur(p){
  const spieler = p.mc ? holeSpieler(p.mc) : { id: "", datei: "/skin.png", schmal: true };
  const [f, d] = await Promise.all([baueFigur($("figur"), { folgen: true }), spieler]);
  await f.skin(d);
  f.winken(); $("figur").onclick = () => f.winken();
  if (p.cape) f.cape(p.cape, p.elytra, false).catch(e => console.warn(e));
  if (d.id) sobaldNah(document.querySelector(".tipp"), () => capes(p, f, d).catch(e => console.warn(e)));
}
async function capes(p, vorne, spieler){
  const daten = await holeCapes(spieler.id);
  if (!daten.capes.length && !p.cape) return;             // sonst wäre die Höhle leer
  const unten = $("modellHoehle"), vorher = unten.getBoundingClientRect().top;
  $("capeHoehle").hidden = false;
  const hinten = baueFigur($("capeFigur"), { drehen: false });
  let cape = p.cape, elytra = p.elytra;
  async function haengeUm(){
    const id = cape;
    $("elytraKnopf").setAttribute("aria-pressed", elytra);
    vorne.cape(id, elytra, false).catch(() => {});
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
function zeige(p){
  farben(p);
  document.body.classList.toggle("ohne-uhr", !p.uhr); document.body.classList.toggle("ohne-figur", !p.mc && !p.eigenerSkin);
  document.body.classList.remove("laedt");
  baueBlockwelt({
    boden: () => handy.matches ? $("szene") : $("oben"),   // am Handy stehen Name und Links schon unter der Erde
    hoehlen: () => [handy.matches && $("worte"), $("capeHoehle"), $("modellHoehle")].filter(h => h && !h.hidden),
    welt: p.welt, himmel: p.himmel, farbe: p.hintergrund
  });
}
async function start(){
  const antwort = await fetch("/api/profile/" + encodeURIComponent(name), { signal: AbortSignal.timeout(12000) }).catch(() => null);
  let p = antwort?.ok ? (await antwort.json().catch(() => null))?.profil : null;
  if (!p && istDanilo) p = VORLAGE;
  if (!p) return keineSeite(antwort?.status === 404);
  p.eigenerSkin = istDanilo && !p.mc;
  document.title = p.titel; titel(p.titel);
  $("kurztext").textContent = p.bio; $("kurztext").hidden = !p.bio;
  links(p);
  const mitFigur = p.mc || p.eigenerSkin;
  $("figur").hidden = !mitFigur; $("uhr").hidden = $("datum").hidden = $("uhrKnopf").hidden = !p.uhr;      // der Platz ist damit schon frei
  $("modellHoehle").hidden = !p.modelle.length;
  zeige(p);
  if (p.uhr) import("/uhren.js").then(m => m.starteUhr(p.uhr)).catch(e => { console.warn(e); $("uhr").hidden = $("datum").hidden = $("uhrKnopf").hidden = true; });
  if (mitFigur) figur(p).catch(e => { console.warn(e); $("figur").hidden = true; document.body.classList.add("ohne-figur"); });
  $("modellReihe").addEventListener("leer", () => { $("modellHoehle").hidden = true; });      // keins ließ sich laden
  if (p.modelle.length) sobaldNah($("modellHoehle"), () => import("/modelle.js").then(m => { m.zeigeModelle(p.modelle, $("modellReihe")); if (!$("modellReihe").childElementCount) $("modellHoehle").hidden = true; }).catch(e => console.warn(e)));
  if (p.truthaehne) import("/truthaehne.js").then(m => m.zeigeTruthaehne($("szene"), [$("worte"), $("capeHoehle"), $("modellHoehle")])).catch(e => console.warn(e));
}

// ---------- Unbekannte Seite oder Störung ----------
function ausweg(text, ziel, klasse = ""){
  const a = document.createElement("a");
  a.className = "taste " + klasse; a.href = ziel; a.textContent = text;
  return a;
}
async function keineSeite(unbekannt){
  const gueltig = /^[a-z0-9_-]{3,20}$/.test(name);
  const frei = unbekannt && gueltig && await fetch("/api/available/" + name).then(a => a.json()).then(d => d.frei === true).catch(() => false);
  titel(frei ? "Diese Seite gibt es noch nicht" : unbekannt ? "Diese Seite gibt es nicht" : "Die Seite lädt gerade nicht");
  $("kurztext").textContent = !unbekannt ? "Versuch es in einer Minute noch einmal." : frei ? `${location.host}/${name} ist noch frei. Willst du sie haben?` : "Vielleicht ist die Adresse falsch geschrieben.";
  $("kurztext").hidden = $("auswege").hidden = false;
  $("auswege").append(!unbekannt ? ausweg("Noch einmal laden", location.href, "gold") : frei ? ausweg("Diese Adresse nehmen", "/account#name=" + name, "gold") : ausweg("Eigene Seite erstellen", "/account#new", "gold"),
    ausweg("Zur Startseite", "/"));
  document.body.classList.add("verirrt");
  zeige({ ...VORLAGE, uhr: "" });
  import("/truthaehne.js").then(m => m.zeigeVerirrten($("szene"))).catch(e => console.warn(e));
}
start();
