// Anmelden, Konto erstellen und die eigene Seite bearbeiten
import { icon } from "/icons.js";
import { MODELLE, zeigeModelle } from "/modelle.js";
import { baueFigur, holeSpieler, holeCapes, zeigeCapes, zeigeVanilla, gleichesCape } from "/figur.js";
import { baueBlockwelt, schriftAuf, bau, ohneLeerzeichen } from "/blockwelt.js";
import { WELTEN } from "/welt.js";
import { UHREN } from "/uhren.js";

const $ = id => document.getElementById(id);
const LINK_ICONS = { link: "Link", web: "Webseite", youtube: "YouTube", twitch: "Twitch", instagram: "Instagram", video: "TikTok / Video",
  chat: "Discord / Chat", github: "GitHub", twitter: "Twitter / X", reddit: "Reddit", steam: "Steam", spotify: "Spotify", minecraft: "Minecraft",
  musik: "Musik", email: "E-Mail", spiel: "Spiel", herz: "Herz", shop: "Shop" };
const HIMMEL = { auto: "Automatisch", morgen: "Morgen", tag: "Tag", abend: "Abend", nacht: "Nacht", farbe: "Eigene Farbe" };
const KNOEPFE = { stein: "Stein", holz: "Holz", farbe: "Akzentfarbe" };
const GROESSEN = { klein: "Klein", mittel: "Mittel", gross: "Groß" };
const MAX_EIGENE = 6, MAX_GEZEIGT = 8;

for (const e of document.querySelectorAll("[data-icon]")) e.prepend(icon(e.dataset.icon), " ");
const sichtbar = e => e.getClientRects().length > 0;
const welt = baueBlockwelt({
  boden: () => [...document.querySelectorAll(".kopf")].find(sichtbar) || document.querySelector("header"),
  hoehlen: () => [...document.querySelectorAll(".hoehle")].filter(sichtbar)
});
const wache = new ResizeObserver(() => welt.aendere({}));       // die Höhlen wachsen mit ihrem Inhalt
for (const e of document.querySelectorAll(".hoehle")) wache.observe(e);

async function api(weg, methode = "GET", daten){
  let a;
  try {
    a = await fetch("/api/" + weg, { method: methode, ...(daten && { headers: { "content-type": "application/json" }, body: JSON.stringify(daten) }) });
  } catch { throw new Error("Keine Verbindung zum Server."); }
  const antwort = await a.json().catch(() => ({}));
  if (!a.ok) throw Object.assign(new Error(antwort.fehler || "Da ist etwas schiefgelaufen."), { status: a.status });
  return antwort;
}
// Rechnet das Passwort absichtlich langsam in einen Schlüssel um. Das Passwort selbst verlässt den Browser nie.
// Nicht ändern: Sonst passen die gespeicherten Passwörter nicht mehr.
async function schluessel(email, passwort){
  const text = t => new TextEncoder().encode(t);
  const roh = await crypto.subtle.importKey("raw", text(passwort.normalize("NFKC")), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", iterations: 600000,
    salt: text("danilo888.de:" + email.trim().toLowerCase()) }, roh, 256);
  return [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, "0")).join("");
}
function melde(id, text, gut){ $(id).textContent = text; $(id).className = "antwort " + (gut ? "gut" : "schlecht"); }
const abgemeldet = f => f.status === 401 ? "Du bist abgemeldet. Melde dich in einem neuen Tab wieder an und versuch es hier noch einmal." : f.message;
function beimSenden(form, meldung, tun){
  $(form).onsubmit = async e => {
    e.preventDefault();
    const knopf = $(form).querySelector("button:not([type=button])");
    const fokus = document.activeElement === knopf;
    knopf.disabled = true; melde(meldung, "Moment …", true);
    try { melde(meldung, await tun() || "", true); }
    catch (f){ melde(meldung, form === "zugangForm" ? f.message : abgemeldet(f)); }
    knopf.disabled = false; if (fokus && document.activeElement === document.body) knopf.focus({ preventScroll: true });      // beim Sperren geht er verloren
  };
}

// ---------- Anmelden und Registrieren ----------
let neu = false;
// Von der Startseite kommt /account#name=…, bei reservierten Namen zusätzlich mit &code=…
const geheim = new URLSearchParams(location.hash.slice(1));
function modus(istNeu){
  neu = istNeu;
  $("zugangTitel").textContent = $("zugangLos").textContent = neu ? "Konto erstellen" : "Anmelden";
  $("zuNeu").setAttribute("aria-pressed", neu); $("zuAnmelden").setAttribute("aria-pressed", !neu);
  $("namensFeld").hidden = $("passwortHinweis").hidden = !neu; $("neuName").required = neu; $("neuName").disabled = !neu;
  $("passwort").autocomplete = neu ? "new-password" : "current-password";
  melde("zugangMeldung", "");
}
$("zuNeu").onclick = () => modus(true); $("zuAnmelden").onclick = () => modus(false);
$("neuName").oninput = () => $("adresse").textContent = location.host + "/" + ($("neuName").value.toLowerCase() || "name");
addEventListener("hashchange", () => location.reload());
if (location.hash === "#new") modus(true);
if (geheim.has("name")){ modus(true); $("neuName").value = geheim.get("name") ?? ""; }
$("neuName").oninput();
beimSenden("zugangForm", "zugangMeldung", async () => {
  const email = $("email").value, daten = { email, schluessel: await schluessel(email, $("passwort").value) };
  await api(neu ? "register" : "login", "POST", neu ? { ...daten, name: $("neuName").value, code: geheim.get("code") ?? undefined } : daten);
  $("passwort").value = "";
  history.replaceState(null, "", location.pathname);      // sonst steht hier nach dem Abmelden wieder „Konto erstellen“
  await start(); scrollTo(0, 0);
});

// ---------- Bearbeiten ----------
let konto, cape = "", figur, ungespeichert = false, laedtHoch = false, mcAuftrag = 0, mcSuche = null;
const OFFEN = "Geändert. Speichern nicht vergessen!";
const geaendert = () => { ungespeichert = true; if ($("meldung").textContent !== OFFEN) melde("meldung", OFFEN, true); };
$("profilForm").addEventListener("input", geaendert);
addEventListener("beforeunload", e => { if (ungespeichert || laedtHoch) e.preventDefault(); });

function iconKnopf(name, text, tun){
  const b = bau("button", "taste", icon(name));
  b.type = "button"; b.setAttribute("aria-label", text); b.title = text; b.onclick = tun;
  return b;
}
function feld(label, element, klasse){ return bau("label", klasse, label, element); }
function auswahl(liste, gewaehlt){
  const wahl = bau("select");
  for (const [id, text] of Object.entries(liste)) wahl.add(new Option(text, id, false, id === gewaehlt));
  return wahl;
}
function linkPlatz(){ $("linkVoll").hidden = !($("linkNeu").disabled = $("linkListe").childElementCount >= 20); }
function linkZeile(l = { name: "", url: "", icon: "link" }){
  const zeile = bau("div", "link");
  zeile.setAttribute("role", "group");
  const name = Object.assign(bau("input"), { value: l.name, maxLength: 40, required: true, placeholder: "Mein YouTube" });
  (name.oninput = () => zeile.setAttribute("aria-label", "Link " + name.value))();
  const url = Object.assign(bau("input"), { value: l.url, maxLength: 1000, required: true, placeholder: "https://…", inputMode: "url", autocapitalize: "none", spellcheck: false });
  const wahl = auswahl(LINK_ICONS, l.icon);
  // "youtube.com/…" ohne https:// automatisch ergänzen
  url.onchange = () => { const t = url.value.trim(); url.value = !t || /^(https?:\/\/|mailto:)/i.test(t) ? t : /^[^\s@/]+@[^\s@/]+$/.test(t) ? "mailto:" + t : "https://" + t; };
  const knopf = (bild, text, tun) => iconKnopf(bild, text, e => {
    const davor = zeile.previousElementSibling;
    tun(); if (!zeile.isConnected || zeile.previousElementSibling !== davor) geaendert();
    (zeile.isConnected ? e.currentTarget : $("linkNeu")).focus();
  });
  zeile.append(feld("Name", name), feld("Symbol", wahl), feld("Adresse", url, "adresse"), bau("div", "tasten",
    knopf("hoch", "Nach oben", () => zeile.previousElementSibling?.before(zeile)),
    knopf("runter", "Nach unten", () => zeile.nextElementSibling?.after(zeile)),
    knopf("weg", "Link löschen", () => { zeile.remove(); linkPlatz(); })));
  zeile.lies = () => { url.onchange(); return { name: name.value, url: url.value, icon: wahl.value }; };
  $("linkListe").append(zeile);
  linkPlatz();
  return name;
}
$("linkNeu").append(icon("plus"), " Link hinzufügen");
$("linkNeu").onclick = () => { linkZeile().focus(); geaendert(); };

const CAPE_FEHLT = "Dieses Cape kann gerade nicht angezeigt werden.";
async function zeigeCape(zeigen){
  const id = cape;
  try {
    const geht = await figur?.cape(id, $("elytra").checked, zeigen);
    if (id !== cape) return;
    $("elytraFeld").hidden = !geht;
    if ($("mcMeldung").textContent === CAPE_FEHLT) melde("mcMeldung", "");
  } catch { if (id === cape){ $("elytraFeld").hidden = true; melde("mcMeldung", CAPE_FEHLT); } }
}
$("elytra").onchange = () => zeigeCape(true);
// Ein Cape kann oben und in der Liste aller Vanilla-Capes stehen, dann ist es an beiden Stellen markiert
function markiereCape(){ for (const b of document.querySelectorAll(".mc .capes button")) b.setAttribute("aria-pressed", gleichesCape(b.dataset.id, cape)); }
function waehleCape(id){ if (id !== cape) geaendert(); cape = id; markiereCape(); zeigeCape(true); }
zeigeVanilla($("vanilla"), waehleCape);
async function ladeMinecraft(neuerName){
  const name = $("mc").value.trim(), nr = ++mcAuftrag;
  if (neuerName) cape = "";
  mcSuche = null;
  $("capes").replaceChildren(); $("elytraFeld").hidden = $("vanillaFeld").hidden = true;
  markiereCape();
  if (!name){ $("figur").hidden = true; melde("mcMeldung", ""); return; }
  melde("mcMeldung", "Sucht Skin und Capes …", true);
  try {
    const daten = await (mcSuche = holeSpieler(name));
    if (nr !== mcAuftrag) return;
    melde("mcMeldung", "Sucht Capes …", true);
    $("vanillaFeld").hidden = false;
    holeCapes(daten.id).then(gefunden => {
      if (nr !== mcAuftrag) return;
      zeigeCapes($("capes"), gefunden, cape, waehleCape);
      markiereCape();
      if ($("mcMeldung").textContent === "Sucht Capes …")
        melde("mcMeldung", gefunden.capes.length && !cape ? "Such dir ein Cape aus und speichere dann." : "", true);
    });
    $("figur").hidden = false;
    try {                                // ohne 3D (alte Geräte) kann man trotzdem ein Cape wählen
      figur ??= await baueFigur($("figur"));
      if (nr !== mcAuftrag) return;
      await figur.skin(daten);
      if (nr === mcAuftrag) zeigeCape(false);
    } catch (e){
      console.warn(e);
      if (nr === mcAuftrag){ $("figur").hidden = true; melde("mcMeldung", "Die 3D-Figur kann gerade nicht angezeigt werden. Ein Cape kannst du trotzdem wählen."); }
    }
  } catch (e){ if (nr === mcAuftrag){ $("figur").hidden = true; melde("mcMeldung", e.message); } }
}
[$("mc"), $("neuName")].forEach(ohneLeerzeichen);
$("mcLaden").onclick = () => $("mc").reportValidity() && ladeMinecraft(false);
$("mc").onchange = () => $("mc").checkValidity() && ladeMinecraft(true);
$("mc").onkeydown = e => { if (e.key === "Enter"){ e.preventDefault(); $("mc").blur(); } };

$("uhrWahl").add(new Option("Keine Uhr", ""));
for (const [id, [name]] of Object.entries(UHREN)) $("uhrWahl").add(new Option(name, id));

// ---------- Aussehen ----------
// Kacheln zum Anklicken. bild(id) ist die kleine Vorschau darin
function kacheln(ziel, name, liste, bild){
  for (const [id, text] of Object.entries(liste))
    $(ziel).append(bau("label", "", Object.assign(bau("input", "nur-vorlesen"), { type: "radio", name, value: id }), bau("span", "taste", bild(id), text)));
}
const probe = id => { const e = bau("i", "bild " + id); e.setAttribute("aria-hidden", "true"); return e; };
kacheln("weltWahl", "welt", WELTEN, probe);
kacheln("himmelWahl", "himmel", HIMMEL, probe);
kacheln("knopfWahl", "knoepfe", KNOEPFE, id => {
  const e = probe(id); e.append(bau("span", "", icon("link")), "Mein Link"); return e;
});
const gewaehlt = $("profilForm").elements;             // gewaehlt.welt.value ist die angeklickte Kachel
function maleWelt(){
  const w = gewaehlt.welt.value, himmel = gewaehlt.himmel.value, farbe = $("hintergrund").value;
  $("farbFeld").hidden = himmel !== "farbe";
  $("himmelWahl").style.setProperty("--eigene", farbe);
  $("himmelHinweis").textContent = himmel === "farbe" ? "" : w === "nether" || w === "ende" ? `${w === "nether" ? "Der " : ""}${WELTEN[w]} hat einen eigenen Himmel. Nur „Eigene Farbe“ ändert ihn.`
    : himmel === "auto" ? "Passt sich der Uhrzeit deiner Besucher an." : "";
  welt.aendere({ welt: w, himmel, farbe });
}
const maleAkzent = () => $("knopfWahl").style.cssText = `--akzent:${$("akzent").value};--auf-akzent:${schriftAuf($("akzent").value)}`;
$("weltWahl").oninput = $("himmelWahl").oninput = $("hintergrund").oninput = maleWelt;
$("akzent").oninput = maleAkzent;

// ---------- 3D-Modelle ----------
// Jede Zeile kennt ihr Modell: { id, name, vorgabe, groesse, an, eigen, daten }. an: auf der Seite zu sehen. vorgabe: heißt so ohne eigenen Namen.
// daten: das Modell selbst, wenn es gerade erst von diesem Gerät kommt. id fehlt, bis der Server es hat.
let vorschau = null;
const zeilen = () => [...$("modelle").children];
const eigene = () => zeilen().filter(z => z.modell.eigen);
const gezeigte = () => zeilen().filter(z => z.modell.an);
function modellZeile(m){
  const zeile = bau("div"), box = bau("div", "vorschau"), titel = bau("b", "", m.name);
  const name = Object.assign(bau("input"), { value: m.name, placeholder: m.vorgabe, maxLength: 40 });
  const groesse = auswahl(GROESSEN, m.groesse), an = Object.assign(bau("input"), { type: "checkbox", checked: m.an });
  const nenne = () => { titel.textContent = m.name || m.vorgabe; zeile.setAttribute("aria-label", titel.textContent); };
  zeile.modell = m; zeile.setAttribute("role", "group");
  name.oninput = () => { m.name = name.value.trim(); nenne(); };
  groesse.oninput = () => { m.groesse = groesse.value; zeile.figur && (zeile.figur.className = m.groesse); };
  an.oninput = () => { m.an = an.checked; modellPlatz(); };
  // Nur Modelle, die auf der Seite stehen, haben dort eine Reihenfolge
  const schiebe = (wohin, setze) => e => {
    let z = zeile[wohin];
    while (z && !z.modell.an) z = z[wohin];
    if (z){ z[setze](zeile); geaendert(); }
    e.currentTarget.focus();
  };
  const felder = bau("div", "felder", feld("Name", name), feld("Größe", groesse));
  const hoch = iconKnopf("hoch", "Nach oben", schiebe("previousElementSibling", "before"));
  const runter = iconKnopf("runter", "Nach unten", schiebe("nextElementSibling", "after"));
  const knoepfe = bau("div", "tasten", hoch, runter);
  if (m.eigen) knoepfe.append(iconKnopf("weg", "Modell löschen", () => loescheModell(zeile)));
  zeile.append(box, bau("div", "", titel, feld(an, " Auf der Seite zeigen", "haken"), felder, knoepfe));
  zeile.stelle = () => {
    zeile.classList.toggle("aus", !m.an); titel.hidden = m.an; felder.hidden = hoch.hidden = runter.hidden = !m.an;
    an.disabled = !m.an && gezeigte().length >= MAX_GEZEIGT;
  };
  nenne();
  const davor = gezeigte().at(-1);                     // neue Modelle kommen direkt hinter die anderen auf der Seite
  if (m.an) davor ? davor.after(zeile) : $("modelle").prepend(zeile); else $("modelle").append(zeile);
  return zeile;
}
function modellPlatz(){
  const frei = MAX_EIGENE - eigene().length;
  for (const z of zeilen()) z.stelle();
  $("modellPlatz").textContent = frei > 0 ? `Noch ${frei} frei.` : "Alle Plätze sind belegt. Lösch erst ein Modell.";
  $("modellDatei").disabled = laedtHoch || frei <= 0;
  $("modellVoll").hidden = gezeigte().length < MAX_GEZEIGT;
  $("modellSpeichern").hidden = !zeilen().length;
}
// Alle Vorschauen zusammen brauchen nur eine 3D-Fläche. Danach kommt jede Figur in ihre Zeile.
function zeichneModelle(){
  vorschau?.weg();
  const alle = zeilen(), regal = bau("div");
  for (const z of alle){ z.figur = null; z.querySelector(".vorschau").replaceChildren(); }
  vorschau = alle.length ? zeigeModelle(alle.map(({ modell: m }) => ({ id: m.id, name: m.name || m.vorgabe, groesse: m.groesse, daten: m.daten })), regal) : null;
  [...regal.children].forEach((figur, i) => alle[i]?.querySelector(".vorschau").append(alle[i].figur = figur));
}
// In einem alten Tab kann noch die Seite eines anderen Kontos offen sein
async function gleichesKonto(){
  if ((await api("me")).name !== konto.name) throw new Error("Du bist inzwischen mit einem anderen Konto angemeldet. Lade die Seite neu.");
}
async function ladeHoch(dateien){
  const liste = [...dateien], fertig = [], fehler = [];
  if (!liste.length || $("modellDatei").disabled) return;
  const passt = MAX_EIGENE - eigene().length;
  laedtHoch = $("modellDatei").disabled = true; melde("modellMeldung", "Liest die Datei …", true);
  if (liste.length > passt) fehler.push(`Nur ${passt} ${passt === 1 ? "Modell passt" : "Modelle passen"} noch dazu.`);
  const neue = [];
  try {
    await gleichesKonto();
    const { leseModell } = await import("/modell-datei.js");
    for (const datei of liste.slice(0, passt)){
      try {
        const { name, modell } = await leseModell(datei);
        neue.push(modellZeile({ name, vorgabe: name, groesse: "mittel", an: gezeigte().length < MAX_GEZEIGT, eigen: true, daten: modell }));
      } catch (f){ fehler.push(`${datei.name}: ${f.message}`); }
    }
  } catch (f){ fehler.push(f instanceof TypeError ? "Keine Verbindung zum Server." : abgemeldet(f)); }
  if (neue.length){ modellPlatz(); zeichneModelle(); }
  for (const zeile of neue){
    const m = zeile.modell;
    melde("modellMeldung", `Lädt „${m.vorgabe}“ hoch …`, true);
    try { m.id = (await api("models", "POST", { name: m.vorgabe, modell: m.daten })).id; fertig.push(m); }
    catch (f){ zeile.remove(); fehler.push(`${m.vorgabe}: ${abgemeldet(f)}`); }
  }
  laedtHoch = false; modellPlatz();
  if (fertig.some(m => m.an)) geaendert();
  const was = fertig.length > 1 ? fertig.length + " Modelle sind" : fertig.length ? `„${fertig[0].vorgabe}“ ist` : "";
  melde("modellMeldung", "", true);
  if (was) $("modellMeldung").append(bau("span", "gut", was + (fertig.some(m => m.an)
    ? " hochgeladen. Klick jetzt auf „Speichern“, damit deine Besucher das sehen." : " hochgeladen." + (gezeigte().length >= MAX_GEZEIGT ? " Auf deiner Seite ist aber kein Platz mehr frei." : ""))));
  $("modellMeldung").append(...fehler.map(f => bau("span", "schlecht", f)));
}
async function loescheModell(zeile){
  const m = zeile.modell, name = m.name || m.vorgabe;
  if (!m.id || !confirm(`„${name}“ wirklich löschen? Es verschwindet sofort, auch von deiner Seite.`)) return;
  try { await gleichesKonto(); await api("models/" + m.id, "DELETE"); }
  catch (f){ if (f.status !== 404) return melde("modellMeldung", abgemeldet(f)); }      // 404: schon in einem anderen Tab gelöscht
  zeile.remove(); modellPlatz();
  melde("modellMeldung", `„${name}“ ist gelöscht.`, true);
  $("modellDatei").focus();
}
$("modellDatei").oninput = e => e.stopPropagation();       // die Dateiwahl allein ändert noch nichts
$("modellDatei").onchange = async e => { await ladeHoch(e.target.files); e.target.value = ""; };
if (matchMedia("(pointer:coarse)").matches) $("modellDatei").removeAttribute("accept");      // Handys kennen .bbmodel nicht und zeigen die Datei sonst grau
const mitDatei = e => e.dataTransfer?.types.includes("Files");
const ablage = e => e.target instanceof Element && e.target.closest("#ablage");
addEventListener("dragover", e => {
  if (!mitDatei(e)) return;
  e.preventDefault();                                  // sonst öffnet der Browser die Datei und die Seite ist weg
  $("ablage").classList.toggle("drueber", !!ablage(e));
  if (!ablage(e)) e.dataTransfer.dropEffect = "none";
});
addEventListener("dragleave", e => { if (!e.relatedTarget) $("ablage").classList.remove("drueber"); });
addEventListener("drop", e => {
  if (!mitDatei(e)) return;
  e.preventDefault(); $("ablage").classList.remove("drueber");
  if (ablage(e)) ladeHoch(e.dataTransfer.files);
});

// ---------- Speichern ----------
$("speichern").append(icon("speichern"), " Speichern");
beimSenden("profilForm", "meldung", async () => {
  const gesendet = gezeigte().filter(z => z.modell.id);
  ungespeichert = false;             // was ab jetzt geändert wird, zählt wieder als ungespeichert
  const { profil } = await api("me", "PUT", {
    name: konto.name, titel: $("titel").value, bio: $("kurztext").value, mc: $("mc").value, cape: $("mc").value.trim() ? cape : "", elytra: $("elytra").checked,
    links: [...$("linkListe").children].map(z => z.lies()), akzent: $("akzent").value, hintergrund: $("hintergrund").value,
    uhr: $("uhrWahl").value, truthaehne: $("truthaehne").checked,
    welt: gewaehlt.welt.value, himmel: gewaehlt.himmel.value, knoepfe: gewaehlt.knoepfe.value,
    modelle: gesendet.map(({ modell: { id, name, groesse, eigen, vorgabe } }) => ({ id, name: name || (eigen ? vorgabe : ""), groesse })) })
    .catch(e => { ungespeichert = true; throw e; });
  konto.profil = profil;
  const weg = gesendet.filter(z => !profil.modelle.some(m => m.id === z.modell.id));      // in einem anderen Tab gelöscht
  if (weg.length){ weg.forEach(z => z.remove()); modellPlatz(); }
  const suche = mcSuche?.then(() => false, e => /gibt es nicht/.test(e.message));
  const falsch = await Promise.race([suche, new Promise(r => setTimeout(r, 2000))]);      // die Suche dauert manchmal lange
  if (ungespeichert) return OFFEN;                         // inzwischen wieder etwas geändert
  melde("modellMeldung", "", true);
  if (falsch) return "Gespeichert. Diesen Minecraft-Namen gibt es aber nicht, deshalb fehlt deine Figur.";
  return konto.ausgeblendet ? "Gespeichert. Deine Seite ist aber gerade ausgeblendet." : "Gespeichert. Jeder mit deinem Link sieht es jetzt.";
});

$("abmelden").replaceChildren(icon("abmelden"), " Abmelden");
$("abmelden").onclick = async () => {
  if (ungespeichert && !confirm("Du hast noch nicht gespeichert. Trotzdem abmelden?")) return;
  await api("logout", "POST").catch(() => {}); ungespeichert = false; location.reload();
};
beimSenden("passwortForm", "pwMeldung", async () => {
  await api("password", "POST", { alt: await schluessel(konto.email, $("pwAlt").value), neu: await schluessel(konto.email, $("pwNeu").value) });
  $("passwortForm").reset();
  return "Passwort geändert. Andere Geräte sind jetzt abgemeldet.";
});
beimSenden("loeschForm", "loeschMeldung", async () => {
  if (!confirm("Konto und Seite wirklich endgültig löschen?")) return;
  await api("delete", "POST", { schluessel: await schluessel(konto.email, $("pwLoeschen").value) });
  ungespeichert = false; location.href = "/";
});

async function start(){
  try {
    konto = await api("me");
    if (!konto.eigeneModelle) throw new Error("Lade die Seite bitte neu.");      // Seite und Server passen gerade nicht zusammen
  }
  catch (e){
    $("laden").hidden = e.status === 401; $("laden").textContent = e.message;
    $("zugang").hidden = e.status !== 401; return;
  }
  const p = konto.profil;
  $("laden").hidden = $("zugang").hidden = true; $("bearbeiten").hidden = false;
  $("ansehen").href = "/" + konto.name; $("ansehen").replaceChildren(icon("auge"), ` ${location.host}/${konto.name}`);
  $("admin").hidden = !konto.admin; $("ausgeblendet").hidden = !konto.ausgeblendet;
  for (const id of ["titel", "mc", "akzent", "hintergrund"]) $(id).value = p[id];
  $("kurztext").value = p.bio; $("uhrWahl").value = p.uhr;
  $("elytra").checked = p.elytra; $("truthaehne").checked = p.truthaehne; cape = p.cape;
  gewaehlt.welt.value = p.welt; gewaehlt.himmel.value = p.himmel; gewaehlt.knoepfe.value = p.knoepfe;
  // Erst die Modelle, die auf der Seite stehen, dann der Rest
  const alle = konto.eigeneModelle.map(({ id, name }) => ({ id, name, vorgabe: name, eigen: true }));
  if (konto.danilosModelle) for (const [id, [, vorgabe]] of Object.entries(MODELLE)) alle.push({ id, name: "", vorgabe, eigen: false });
  const rest = new Map(alle.map(m => [m.id, { ...m, groesse: "mittel", an: false }]));
  $("modelle").replaceChildren();
  for (const { id, name, groesse } of p.modelle) if (rest.has(id)){ modellZeile({ ...rest.get(id), name, groesse, an: true }); rest.delete(id); }
  for (const m of rest.values()) modellZeile(m);
  modellPlatz(); maleWelt(); maleAkzent();
  $("linkListe").replaceChildren(); p.links.forEach(l => linkZeile(l));
  ladeMinecraft(false); zeichneModelle();
}
start();
