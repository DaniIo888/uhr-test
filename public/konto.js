// Anmelden, Konto erstellen und die eigene Seite bearbeiten
import { icon } from "/icons.js";
import { MODELLE } from "/modelle.js";
import { baueFigur, holeSpieler, holeCapes, zeigeCapes } from "/figur.js";

const $ = id => document.getElementById(id);
const UHREN = { "": "Keine Uhr", wecker: "Wecker 3D", standuhr: "Standuhr 3D", kaminuhr: "Kaminuhr 3D", navy: "Nachtblau", gold: "Gold", blush: "Roségold",
  ocean: "Ozean", roman: "Römisch", nixie: "Nixie-Röhren", klapptafel: "Klapptafel", vfd: "Leuchtziffern", led: "Radiowecker", wort: "Wortuhr" };
const LINK_ICONS = { link: "Link", web: "Webseite", youtube: "YouTube", twitch: "Twitch", instagram: "Instagram", video: "TikTok / Video",
  chat: "Discord / Chat", github: "GitHub", twitter: "Twitter / X", reddit: "Reddit", steam: "Steam", spotify: "Spotify", minecraft: "Minecraft",
  musik: "Musik", email: "E-Mail", spiel: "Spiel", herz: "Herz", shop: "Shop" };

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
function melde(id, text, gut){ $(id).textContent = text; $(id).className = "meldung " + (gut ? "gut" : "schlecht"); }
function beimSenden(form, meldung, tun){
  $(form).onsubmit = async e => {
    e.preventDefault();
    const knopf = $(form).querySelector("button:not([type=button])");
    knopf.disabled = true; melde(meldung, "Moment …", true);
    try { melde(meldung, await tun() || "", true); }
    catch (f){
      if (f.status === 401 && form !== "zugangForm") f.message = "Du bist abgemeldet. Melde dich in einem neuen Tab wieder an und speichere hier noch einmal.";
      melde(meldung, f.message);
    }
    knopf.disabled = false;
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
  await start();
});

// ---------- Bearbeiten ----------
let konto, cape = "", figur, ungespeichert = false, mcAuftrag = 0, mcSuche = null;
const geaendert = () => { ungespeichert = true; melde("meldung", ""); };
$("profilForm").addEventListener("input", geaendert);
addEventListener("beforeunload", e => { if (ungespeichert) e.preventDefault(); });

function iconKnopf(name, text, tun){
  const b = document.createElement("button");
  b.type = "button"; b.setAttribute("aria-label", text); b.title = text; b.append(icon(name)); b.onclick = () => { tun(); geaendert(); (b.isConnected ? b : $("linkNeu")).focus(); };
  return b;
}
function linkPlatz(){ $("linkVoll").hidden = !($("linkNeu").disabled = $("linkListe").childElementCount >= 20); }
function linkZeile(l = { name: "", url: "", icon: "link" }){
  const zeile = document.createElement("div"); zeile.className = "link";
  const feld = (label, element, klasse) => {
    const e = document.createElement("label"); e.append(label, element); e.className = klasse || ""; e.style.margin = 0; return e;
  };
  const name = Object.assign(document.createElement("input"), { value: l.name, maxLength: 40, required: true, placeholder: "Mein YouTube" });
  const url = Object.assign(document.createElement("input"), { value: l.url, maxLength: 1000, required: true, placeholder: "https://…", inputMode: "url", autocapitalize: "none", spellcheck: false });
  const wahl = document.createElement("select");
  for (const [id, text] of Object.entries(LINK_ICONS)) wahl.add(new Option(text, id, false, id === l.icon));
  // "youtube.com/…" ohne https:// automatisch ergänzen
  url.onchange = () => { const t = url.value.trim(); url.value = !t || /^(https?:\/\/|mailto:)/i.test(t) ? t : /^[^\s@/]+@[^\s@/]+$/.test(t) ? "mailto:" + t : "https://" + t; };
  const knoepfe = document.createElement("div"); knoepfe.className = "knoepfe";
  knoepfe.append(iconKnopf("hoch", "Nach oben", () => zeile.previousElementSibling?.before(zeile)),
    iconKnopf("runter", "Nach unten", () => zeile.nextElementSibling?.after(zeile)),
    iconKnopf("weg", "Link löschen", () => { zeile.remove(); linkPlatz(); }));
  zeile.append(feld("Name", name), feld("Symbol", wahl), feld("Adresse", url, "adresse"), knoepfe);
  zeile.lies = () => { url.onchange(); return { name: name.value, url: url.value, icon: wahl.value }; };
  $("linkListe").append(zeile);
  linkPlatz();
  return name;
}
$("linkNeu").append(icon("plus"), " Link hinzufügen");
$("linkNeu").onclick = () => { linkZeile().focus(); geaendert(); };

async function zeigeCape(zeigen){
  const id = cape;
  try {
    const geht = await figur?.cape(id, $("elytra").checked, zeigen);
    if (id === cape) $("elytraFeld").hidden = !geht;
  } catch { if (id === cape){ $("elytraFeld").hidden = true; melde("mcMeldung", "Dieses Cape kann gerade nicht angezeigt werden."); } }
}
$("elytra").onchange = () => zeigeCape(true);
async function ladeMinecraft(neuerName){
  const name = $("mc").value.trim(), nr = ++mcAuftrag;
  if (neuerName) cape = "";
  mcSuche = null;
  $("capes").replaceChildren(); $("elytraFeld").hidden = true;
  if (!name){ $("figur").hidden = true; melde("mcMeldung", ""); return; }
  melde("mcMeldung", "Sucht Skin und Capes …", true);
  try {
    const daten = await (mcSuche = holeSpieler(name));
    if (nr !== mcAuftrag) return;
    melde("mcMeldung", "Sucht Capes …", true);
    holeCapes(daten.id).then(gefunden => {
      if (nr !== mcAuftrag) return;
      zeigeCapes($("capes"), gefunden, cape, id => { cape = id; zeigeCape(true); geaendert(); });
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
$("mcLaden").onclick = () => $("mc").reportValidity() && ladeMinecraft(false);
$("mc").onchange = () => $("mc").checkValidity() && ladeMinecraft(true);
$("mc").onkeydown = e => { if (e.key === "Enter"){ e.preventDefault(); $("mc").blur(); } };

for (const [id, name] of Object.entries(UHREN)) $("uhrWahl").add(new Option(name, id));
for (const [id, [, name]] of Object.entries(MODELLE)){
  const l = document.createElement("label"); l.className = "haken";
  l.append(Object.assign(document.createElement("input"), { type: "checkbox", value: id }), name);
  $("modelle").append(l);
}
$("speichern").append(icon("speichern"), " Speichern");
beimSenden("profilForm", "meldung", async () => {
  ungespeichert = false;             // was ab jetzt geändert wird, zählt wieder als ungespeichert
  const { profil } = await api("me", "PUT", {
    name: konto.name, titel: $("titel").value, bio: $("kurztext").value, mc: $("mc").value, cape: $("mc").value.trim() ? cape : "", elytra: $("elytra").checked,
    links: [...$("linkListe").children].map(z => z.lies()), akzent: $("akzent").value, hintergrund: $("hintergrund").value,
    uhr: $("uhrWahl").value, truthaehne: $("truthaehne").checked,
    modelle: [...$("modelle").querySelectorAll("input:checked")].map(e => e.value) })
    .catch(e => { ungespeichert = true; throw e; });
  konto.profil = profil;
  if (await mcSuche?.then(() => false, e => /gibt es nicht/.test(e.message))) return "Gespeichert. Diesen Minecraft-Namen gibt es aber nicht, deshalb fehlt deine Figur.";
  return "Gespeichert. Jeder mit deinem Link sieht es jetzt.";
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
  try { konto = await api("me"); }
  catch (e){
    $("laden").hidden = e.status === 401; $("laden").textContent = e.message;
    $("zugang").hidden = e.status !== 401; return;
  }
  const p = konto.profil;
  $("laden").hidden = $("zugang").hidden = true; $("bearbeiten").hidden = false;
  $("ansehen").href = "/" + konto.name; $("ansehen").replaceChildren(icon("auge"), ` ${location.host}/${konto.name}`);
  for (const id of ["titel", "mc", "akzent", "hintergrund"]) $(id).value = p[id];
  $("kurztext").value = p.bio; $("uhrWahl").value = p.uhr;
  $("elytra").checked = p.elytra; $("truthaehne").checked = p.truthaehne; cape = p.cape;
  for (const e of $("modelle").querySelectorAll("input")) e.checked = p.modelle.includes(e.value);
  $("linkListe").replaceChildren(); p.links.forEach(l => linkZeile(l));
  ladeMinecraft(false);
}
start();
