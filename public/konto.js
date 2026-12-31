// Die eigene Seite bearbeiten. Der Server füllt sie fertig aus (src/konto-seite.js), hier steht nur, was sich beim Bearbeiten bewegt.
import { zeigeModelle } from "/modelle.js";
import { baueFigur, holeSpieler, holeCapes, zeigeCapes, zeigeVanilla, gleichesCape } from "/figur.js";
import { baueBlockwelt, bau, ohneLeerzeichen } from "/blockwelt.js";
import { schriftAuf } from "/farben.js";
import { api, schluessel, melde, beimSenden } from "/zugang.js";

const $ = id => document.getElementById(id);
const MAX_EIGENE = 6, MAX_GEZEIGT = 8;
const konto = JSON.parse($("angaben").textContent);

const hoehlen = document.querySelectorAll(".hoehle");
const welt = baueBlockwelt({ boden: document.querySelector(".kopf"), hoehlen });
const wache = new ResizeObserver(() => welt.aendere({}));       // die Höhlen wachsen mit ihrem Inhalt
for (const e of hoehlen) wache.observe(e);

const abgemeldet = f => f.status === 401 ? "Du bist abgemeldet. Melde dich in einem neuen Tab wieder an und versuch es hier noch einmal." : f.message;

// ---------- Bearbeiten ----------
let cape = konto.cape, figur, ungespeichert = false, laedtHoch = false, mcAuftrag = 0, mcSuche = null;
const OFFEN = "Geändert. Speichern nicht vergessen!";
const geaendert = () => { ungespeichert = true; if ($("meldung").textContent !== OFFEN) melde("meldung", OFFEN, true); };
$("profilForm").addEventListener("input", geaendert);
addEventListener("beforeunload", e => { if (ungespeichert || laedtHoch) e.preventDefault(); });

// Neue Zeile aus einer der Vorlagen am Ende der Seite
const vorlage = id => $(id).content.firstElementChild.cloneNode(true);
// Die Knöpfe einer Zeile. tun: { hoch(), runter(), weg() }
const knoepfe = (zeile, tun) => { for (const b of zeile.querySelectorAll("[data-tu]")) b.onclick = () => tun[b.dataset.tu](b); };
function linkPlatz(){ $("linkVoll").hidden = !($("linkNeu").disabled = $("linkListe").childElementCount >= 20); }
function belebeLink(zeile){
  const [name, url] = zeile.querySelectorAll("input"), wahl = zeile.querySelector("select");
  name.oninput = () => zeile.setAttribute("aria-label", "Link " + name.value);
  // "youtube.com/…" ohne https:// automatisch ergänzen
  url.onchange = () => { const t = url.value.trim(); url.value = !t || /^(https?:\/\/|mailto:)/i.test(t) ? t : /^[^\s@/]+@[^\s@/]+$/.test(t) ? "mailto:" + t : "https://" + t; };
  const schiebe = tun => b => {
    const davor = zeile.previousElementSibling;
    tun(); if (!zeile.isConnected || zeile.previousElementSibling !== davor) geaendert();
    (zeile.isConnected ? b : $("linkNeu")).focus();
  };
  knoepfe(zeile, {
    hoch: schiebe(() => zeile.previousElementSibling?.before(zeile)), runter: schiebe(() => zeile.nextElementSibling?.after(zeile)),
    weg: schiebe(() => { zeile.remove(); linkPlatz(); })
  });
  zeile.lies = () => { url.onchange(); return { name: name.value, url: url.value, icon: wahl.value }; };
  return name;
}
for (const z of $("linkListe").children) belebeLink(z);
linkPlatz();
$("linkNeu").onclick = () => {
  const zeile = vorlage("linkVorlage");
  $("linkListe").append(zeile); linkPlatz(); belebeLink(zeile).focus(); geaendert();
};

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
ohneLeerzeichen($("mc"));
$("mcLaden").onclick = () => $("mc").reportValidity() && ladeMinecraft(false);
$("mc").onchange = () => $("mc").checkValidity() && ladeMinecraft(true);
$("mc").onkeydown = e => { if (e.key === "Enter"){ e.preventDefault(); $("mc").blur(); } };

// ---------- Aussehen ----------
const gewaehlt = $("profilForm").elements;             // gewaehlt.welt.value ist die angeklickte Kachel
function maleWelt(){
  const w = gewaehlt.welt.value, himmel = gewaehlt.himmel.value, farbe = $("hintergrund").value;
  $("farbFeld").hidden = himmel !== "farbe";
  $("himmelWahl").style.setProperty("--eigene", farbe);
  $("himmelHinweis").textContent = himmel === "farbe" ? "" : w === "nether" || w === "ende" ? `${w === "nether" ? "Der Nether" : "Das Ende"} hat einen eigenen Himmel. Nur „Eigene Farbe“ ändert ihn.`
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
function belebeModell(zeile, daten){
  const { id, vorgabe, eigen } = zeile.dataset, [an, name] = zeile.querySelectorAll("input"), groesse = zeile.querySelector("select"), titel = zeile.querySelector("b");
  const m = zeile.modell = { id, vorgabe, eigen: eigen !== undefined, name: name.value, groesse: groesse.value, an: an.checked, daten };
  name.oninput = () => { m.name = name.value.trim(); titel.textContent = m.name || m.vorgabe; zeile.setAttribute("aria-label", titel.textContent); };
  groesse.oninput = () => { m.groesse = groesse.value; zeile.figur && (zeile.figur.className = m.groesse); };
  an.oninput = () => { m.an = an.checked; modellPlatz(); };
  // Nur Modelle, die auf der Seite stehen, haben dort eine Reihenfolge
  const schiebe = (wohin, setze) => b => {
    let z = zeile[wohin];
    while (z && !z.modell.an) z = z[wohin];
    if (z){ z[setze](zeile); geaendert(); }
    b.focus();
  };
  knoepfe(zeile, { hoch: schiebe("previousElementSibling", "before"), runter: schiebe("nextElementSibling", "after"), weg: () => loescheModell(zeile) });
  zeile.stelle = () => {
    zeile.classList.toggle("aus", !m.an); titel.hidden = m.an;
    for (const e of zeile.querySelectorAll(".felder,[data-tu=hoch],[data-tu=runter]")) e.hidden = !m.an;
    an.disabled = !m.an && gezeigte().length >= MAX_GEZEIGT;
  };
}
// Ein frisch gewähltes Modell. Es kommt direkt hinter die anderen auf der Seite
function neuesModell(name, daten){
  const zeile = vorlage("modellVorlage"), [an, feld] = zeile.querySelectorAll("input"), davor = gezeigte().at(-1);
  an.checked = gezeigte().length < MAX_GEZEIGT; zeile.dataset.vorgabe = feld.placeholder = feld.value = name;
  belebeModell(zeile, daten); feld.oninput();
  if (an.checked) davor ? davor.after(zeile) : $("modelle").prepend(zeile); else $("modelle").append(zeile);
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
        neue.push(neuesModell(name, modell));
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
  const weg = gesendet.filter(z => !profil.modelle.some(m => m.id === z.modell.id));      // in einem anderen Tab gelöscht
  if (weg.length){ weg.forEach(z => z.remove()); modellPlatz(); }
  const suche = mcSuche?.then(() => false, e => /gibt es nicht/.test(e.message));
  const falsch = await Promise.race([suche, new Promise(r => setTimeout(r, 2000))]);      // die Suche dauert manchmal lange
  if (ungespeichert) return OFFEN;                         // inzwischen wieder etwas geändert
  melde("modellMeldung", "", true);
  if (falsch) return "Gespeichert. Diesen Minecraft-Namen gibt es aber nicht, deshalb fehlt deine Figur.";
  return konto.ausgeblendet ? "Gespeichert. Deine Seite ist aber gerade ausgeblendet." : "Gespeichert. Jeder mit deinem Link sieht es jetzt.";
}, abgemeldet);

$("abmelden").onclick = async () => {
  if (ungespeichert && !confirm("Du hast noch nicht gespeichert. Trotzdem abmelden?")) return;
  await api("logout", "POST").catch(() => {}); ungespeichert = false; location.reload();
};
beimSenden("passwortForm", "pwMeldung", async () => {
  await api("password", "POST", { alt: await schluessel(konto.email, $("pwAlt").value), neu: await schluessel(konto.email, $("pwNeu").value) });
  $("passwortForm").reset();
  return "Passwort geändert. Andere Geräte sind jetzt abgemeldet.";
}, abgemeldet);
beimSenden("loeschForm", "loeschMeldung", async () => {
  if (!confirm("Konto und Seite wirklich endgültig löschen?")) return;
  await api("delete", "POST", { schluessel: await schluessel(konto.email, $("pwLoeschen").value) });
  ungespeichert = false; location.href = "/";
}, abgemeldet);

for (const z of zeilen()) belebeModell(z);
modellPlatz(); maleWelt(); ladeMinecraft(false); zeichneModelle();
