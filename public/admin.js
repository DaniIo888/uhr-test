// Admin-Seite. Der Server prüft bei jeder Abfrage selbst, ob Danilo angemeldet ist (siehe src/server.js).
import qrcode from "qrcode-generator";
import { icon } from "/icons.js";
import { holeSpieler, ladeBild } from "/figur.js";
import { zeigeModelle } from "/modelle.js";
import { baueBlockwelt, bau, sobaldNah } from "/blockwelt.js";
import { beimSenden } from "/zugang.js";

const $ = id => document.getElementById(id);
const hoehlen = [...document.querySelectorAll(".hoehle")];
const welt = baueBlockwelt({ boden: document.querySelector(".kopf"), hoehlen: () => hoehlen.filter(h => !h.hidden) });
const wache = new ResizeObserver(() => welt.aendere({}));       // die Höhlen wachsen mit ihrem Inhalt
for (const h of hoehlen) wache.observe(h);

async function api(weg, daten){
  let a;
  try {
    a = await fetch("/api/admin/" + weg, daten && { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(daten) });
  } catch { throw new Error("Keine Verbindung zum Server."); }
  const antwort = await a.json().catch(() => ({}));
  if (a.status === 404) throw new Error("Du bist nicht mehr angemeldet. Melde dich unter „Deine Seite“ wieder an.");
  if (!a.ok) throw new Error(antwort.fehler || "Da ist etwas schiefgelaufen.");
  return antwort;
}
function melde(e, text, gut){ e.textContent = text; e.className = "antwort " + (gut ? "gut" : "schlecht"); }
const tag = new Intl.DateTimeFormat("de-DE", { dateStyle: "medium" }), zeit = new Intl.DateTimeFormat("de-DE", { dateStyle: "medium", timeStyle: "short" });
const anzahl = (n, eins, viele) => `${n} ${n === 1 ? eins : viele}`;
const groesse = b => b < 1e6 ? Math.ceil(b / 1000).toLocaleString("de-DE") + " KB" : (b / 1e6).toLocaleString("de-DE", { maximumFractionDigits: 1 }) + " MB";
function knopf(bild, text, tun, klasse = ""){
  const b = bau("button", "taste " + klasse, ...(bild ? [icon(bild), " "] : []), text);
  b.type = "button"; b.onclick = () => tun(b);
  return b;
}

// ---------- Übersicht ----------
async function uebersicht(){
  const z = await api("overview");
  $("zahlen").replaceChildren(...[["Konten", z.konten], ["Neu heute", z.heute], ["Neu in 7 Tagen", z.woche], ["3D-Modelle", z.modelle], ["Speicher der Modelle", groesse(z.bytes)]]
    .map(([was, wert]) => bau("div", "", bau("dt", "", was), bau("dd", "", String(wert)))));
}

// ---------- Protokoll ----------
const AKTIONEN = { email: "E-Mail angesehen", ausgeblendet: "Seite ausgeblendet", eingeblendet: "Seite wieder eingeblendet", link: "Link entfernt",
  modell: "Modell entfernt", abgemeldet: "Überall abgemeldet", geloescht: "Konto gelöscht",
  faktorAn: "Zweiter Faktor eingerichtet", faktorAus: "Zweiter Faktor entfernt", notfallcode: "Notfallcode benutzt" };
let letzter = 0;
async function protokoll(weiter){
  const { eintraege, mehr } = await api("log", { vor: weiter ? letzter : 0 });
  if (!weiter) $("protokoll").replaceChildren();
  $("protokoll").append(...eintraege.map(e => bau("li", "", Object.assign(bau("time", "", zeit.format(e.zeit)), { dateTime: new Date(e.zeit).toISOString() }),
    `${AKTIONEN[e.aktion] || e.aktion}: ${e.konto}${e.was ? " – " + e.was : ""}`)));
  letzter = eintraege.at(-1)?.id ?? 0;
  $("protokollMehr").hidden = !mehr; $("protokollLeer").hidden = $("protokoll").childElementCount > 0;
}
$("protokollMehr").onclick = () => protokoll(true).catch(e => melde($("kontenMeldung"), e.message));
// Nach jeder Aktion. Klappt das Nachladen nicht, war die Aktion trotzdem erfolgreich
const frisch = () => Promise.all([uebersicht(), protokoll()]).catch(e => console.warn(e));

// ---------- Konten ----------
async function maleKopf(canvas, mc){
  try {
    const bild = await ladeBild("/api/image/" + (await holeSpieler(mc)).skin), s = bild.naturalWidth / 64, stift = canvas.getContext("2d");
    stift.imageSmoothingEnabled = false;
    stift.drawImage(bild, 8 * s, 8 * s, 8 * s, 8 * s, 0, 0, 8, 8);
    stift.drawImage(bild, 40 * s, 8 * s, 8 * s, 8 * s, 0, 0, 8, 8);       // Hut und Haare liegen auf einer zweiten Schicht
  } catch (e){ console.warn(e); }                                         // dann bleibt das Kästchen leer
}
function zeile(k){
  const karte = bau("article", "konto"), kopf = Object.assign(bau("canvas", "kopfbild"), { width: 8, height: 8 }), meldung = bau("p", "antwort");
  kopf.setAttribute("aria-hidden", "true"); meldung.setAttribute("role", "status");
  const name = Object.assign(bau("a", "", k.name), { href: "/" + k.name, target: "_blank" }), marke = bau("span", "aus", "Ausgeblendet"), daten = bau("p", "klein");
  const verwalten = bau("div", "verwalten"); verwalten.hidden = true;
  const zahlen = () => { marke.hidden = !k.ausgeblendet; daten.textContent = `${k.mc ? "Minecraft: " + k.mc : "Kein Minecraft-Name"} · ${anzahl(k.links, "Link", "Links")} · ${anzahl(k.modelle, "Modell", "Modelle")} · erstellt: ${k.erstellt > 0 ? tag.format(k.erstellt) : "unbekannt"}`; };
  zahlen();
  // Führt etwas aus, sperrt solange den Knopf und zeigt das Ergebnis an
  const mach = async (b, tun) => {
    b.disabled = true; melde(meldung, "Moment …", true);
    try { melde(meldung, await tun() || "", true); } catch (e){ melde(meldung, e.message); }
    b.disabled = false; if (b.isConnected && document.activeElement === document.body) b.focus({ preventScroll: true });
  };
  const mail = bau("p", "mail"), zeigen = knopf("auge", "Anzeigen", b => mach(b, async () => {
    const { email } = await api("email", { name: k.name }), zu = knopf("verstecken", "Verstecken", () => { versteckt(); zeigen.focus(); });
    mail.replaceChildren("E-Mail: " + email, zu); zu.focus();
    frisch();
  }));
  const versteckt = () => mail.replaceChildren("E-Mail:", zeigen);
  versteckt();
  const auf = knopf("stift", "Verwalten", b => {
    verwalten.hidden = !verwalten.hidden; b.setAttribute("aria-expanded", !verwalten.hidden);
    if (verwalten.hidden){ modelle?.weg(); verwalten.replaceChildren(); } else mach(b, oeffne);
  });
  auf.setAttribute("aria-expanded", "false"); auf.setAttribute("aria-label", k.name + " verwalten");
  let modelle;
  async function oeffne(){
    const d = await api("account", { name: k.name });
    k.links = d.links.length; k.modelle = d.modelle.length; zahlen();
    modelle?.weg();
    const weg = (text, tun) => { const b = knopf("weg", "", tun, "rot"); b.setAttribute("aria-label", text); b.title = text; return b; };
    const links = d.links.map((l, nummer) => bau("li", "", bau("div", "", bau("b", "", l.name), bau("small", "", l.url)), weg(`Link ${l.name} entfernen`, b => {
      if (confirm(`Link „${l.name}“ von ${k.name} entfernen?`)) mach(b, async () => {
        await api("remove-link", { name: k.name, nummer, link: l.name, url: l.url }); await oeffne(); frisch(); return "Link entfernt.";
      });
    })));
    const eigene = d.modelle.map(m => bau("li", "modell", bau("div"), bau("div", "", bau("b", "", m.name), bau("small", "", groesse(m.groesse))), weg(`Modell ${m.name} entfernen`, b => {
      if (confirm(`Modell „${m.name}“ von ${k.name} endgültig löschen?`)) mach(b, async () => {
        await api("remove-model", { name: k.name, id: m.id }); await oeffne(); frisch(); return "Modell entfernt.";
      });
    })));
    const liste = (titel, punkte, leer) => [bau("h3", "", titel), punkte.length ? bau("ul", "", ...punkte) : bau("p", "klein", leer)];
    const abmelden = knopf("abmelden", "Überall abmelden", b => {
      if (confirm(`${k.name} auf allen Geräten abmelden?${k.eigen ? " Ist das dein Konto hier, musst du dich neu anmelden." : ""}`)) mach(b, async () => {
        const { selbst } = await api("logout", { name: k.name });
        if (selbst) location.href = "/account"; else frisch();
        return "Überall abgemeldet.";
      });
    });
    const aktionen = bau("div", "tasten", abmelden);
    verwalten.replaceChildren(...liste("Links", links, "Keine Links."), ...liste("Hochgeladene Modelle", eigene, "Keine Modelle."), aktionen);
    if (!k.eigen){
      aktionen.prepend(knopf(k.ausgeblendet ? "auge" : "verstecken", k.ausgeblendet ? "Seite einblenden" : "Seite ausblenden", b => mach(b, async () => {
        await api(k.ausgeblendet ? "show" : "hide", { name: k.name });
        k.ausgeblendet = !k.ausgeblendet; await oeffne(); frisch();
        return k.ausgeblendet ? "Besucher sehen die Seite jetzt nicht mehr." : "Die Seite ist wieder zu sehen.";
      })));
      const eingabe = Object.assign(bau("input"), { autocomplete: "off", autocapitalize: "none", spellcheck: false, maxLength: 20 });
      const loeschen = knopf("weg", "Konto endgültig löschen", b => mach(b, async () => {
        await api("delete", { name: k.name, bestaetigung: eingabe.value });
        modelle?.weg(); karte.remove(); melde($("kontenMeldung"), `Das Konto ${k.name} ist gelöscht.`, true); geladen--; frisch();
      }), "rot");
      (eingabe.oninput = () => { loeschen.disabled = eingabe.value !== k.name; })();
      verwalten.append(bau("div", "loeschen", bau("label", "", `Zum Löschen „${k.name}“ eintippen`, eingabe,
        bau("small", "", "Löscht die Seite, die Modelle und alle Daten. Das lässt sich nicht rückgängig machen.")), loeschen));
    }
    const halter = document.createElement("div");
    modelle = zeigeModelle(d.modelle.map(({ id, name }) => ({ id, name })), halter);
    [...halter.children].forEach((bild, i) => eigene[i].firstChild.append(bild));
  }
  karte.append(bau("div", "wer", kopf, bau("div", "", bau("div", "name", name, marke), daten), auf), mail, meldung, verwalten);
  if (k.mc) sobaldNah(kopf, () => maleKopf(kopf, k.mc), 100);
  return karte;
}
let geladen = 0, auftrag = 0;
async function konten(weiter){
  const nr = ++auftrag;
  try {
    const d = await api("accounts", { suche: $("suche").value, sortieren: $("sortieren").value, ab: weiter ? geladen : 0 });
    if (nr !== auftrag) return;                          // inzwischen wurde weitergetippt
    if (!weiter){ $("konten").replaceChildren(); geladen = 0; }
    $("konten").append(...d.konten.map(zeile));
    geladen += d.konten.length; $("kontenMehr").hidden = !d.mehr;
    melde($("kontenMeldung"), geladen ? "" : "Kein Konto gefunden.", true);
  } catch (e){ if (nr === auftrag) melde($("kontenMeldung"), e.message); }
}
let warte;
$("suche").oninput = () => { clearTimeout(warte); warte = setTimeout(konten, 300); };
$("sortieren").onchange = () => konten();
$("filter").onsubmit = e => { e.preventDefault(); clearTimeout(warte); konten(); };
$("kontenMehr").onclick = () => konten(true);

// ---------- Zweiter Faktor ----------
function zeige(...namen){
  $("laden").hidden = true;
  for (const h of hoehlen) h.hidden = !namen.includes(h.id);
  welt.aendere({});
}
// Der Code wird hier im Browser gemalt. Das Geheimnis darin darf an keine fremde Seite gehen
function maleQr(text){
  const qr = qrcode(0, "M"); qr.addData(text); qr.make();
  const n = qr.getModuleCount(), rand = 4, c = $("qr"), stift = c.getContext("2d");
  c.width = c.height = n + 2 * rand;
  stift.fillStyle = "#fff"; stift.fillRect(0, 0, c.width, c.height); stift.fillStyle = "#000";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) stift.fillRect(x + rand, y + rand, 1, 1);
}
$("faktorStart").onclick = async e => {
  e.target.disabled = true;
  try {
    const { geheimnis, adresse } = await api("2fa/start", {});
    maleQr(adresse); $("geheimnis").textContent = geheimnis.match(/.{4}/g).join(" ");
    $("schrittStart").hidden = true; $("schrittCode").hidden = false; $("neuerCode").focus();
  } catch (f){ melde($("startMeldung"), f.message); }
  e.target.disabled = false;
};
beimSenden("schrittCode", "codeMeldung", async () => {
  const { notfallcodes } = await api("2fa/confirm", { code: $("neuerCode").value });
  $("notfallcodes").replaceChildren(...notfallcodes.map(c => bau("li", "", c)));
  $("schrittCode").hidden = true; $("schrittFertig").hidden = false; $("fertigTitel").focus();
  $("kopieren").onclick = () => navigator.clipboard.writeText(notfallcodes.join("\n"))
    .then(() => melde($("kopierMeldung"), "Kopiert.", true), () => melde($("kopierMeldung"), "Kopieren geht hier nicht. Schreib sie bitte ab."));
});
$("gespeichert").onclick = () => location.reload();
beimSenden("faktorWeg", "wegMeldung", async () => {
  await api("2fa/remove", { code: $("alterCode").value });
  location.reload();
  return new Promise(() => {});
});

try {
  const faktor = await api("2fa");
  if (!faktor.aktiv) zeige("einrichten");
  else {
    $("codesUebrig").textContent = anzahl(faktor.notfallcodes, "Notfallcode", "Notfallcodes");
    await Promise.all([uebersicht(), protokoll()]);
    zeige("uebersicht", "kontenHoehle", "protokollHoehle", "faktorHoehle");
    await konten();
  }
} catch (e){ $("laden").textContent = e.message; }
