// Baut die Seite eines Nutzers fertig auf (public/profile.html). public/seite.js macht daraus im Browser nur noch die Blockwelt und die Figuren.
import { esc, icon, angaben, fuelle } from "./html.js";
import { DANILOS_MODELLE } from "./profil.js";
import { schriftAuf, aufhellen } from "../public/farben.js";

const taste = (text, ziel, klasse = "") => `<a class="taste ${klasse}" href="${esc(ziel)}">${text}</a>`;
const zeichen = titel => Math.max(titel.length / 2.2, ...titel.split(/[\s-]+/).map(w => w.length));      // je länger, desto kleiner
const link = l => `<a class="taste" href="${esc(l.url)}" rel="noopener nofollow ugc"${l.url.startsWith("mailto:") ? "" : ' target="_blank"'}><i>${icon(l.icon)}</i><span>${esc(l.name)}</span></a>`;

export function nutzerSeite(html, p){
  return fuelle(html, {
    title: { text: p.titel }, "meta[property='og:title']": { content: p.titel },          // Vorschau, wenn jemand den Link verschickt
    ...(p.bio && { "meta[name='description'],meta[property='og:description']": { content: p.bio } }),
    html: { style: `--akzent:${p.akzent};--auf-akzent:${schriftAuf(p.akzent)};--akzent-hell:${aufhellen(p.akzent)}` },
    body: { class: "block" + (p.uhr ? "" : " ohne-uhr"), danach: angaben({ mc: p.mc, cape: p.cape, elytra: p.elytra, uhr: p.uhr, truthaehne: p.truthaehne, welt: p.welt, himmel: p.himmel, farbe: p.hintergrund,
      modelle: p.modelle.map(m => ({ ...m, name: m.name || DANILOS_MODELLE[m.id] || "" })) }) },
    "#titel": { text: p.titel, style: "--zeichen:" + zeichen(p.titel) }, "#kurztext": { text: p.bio, hidden: !p.bio },
    "#linkliste": { innen: p.links.map(link).join(""), hidden: !p.links.length, "data-art": p.knoepfe, ...(p.links.length > 5 && { class: "viele" }) },
    "#uhr": { hidden: !p.uhr }, "#datum": { hidden: !p.uhr }, "#modellHoehle": { hidden: !p.modelle.length }
  }, 200, { "cache-control": "no-cache" });
}

// art: frei (der Name ist noch zu haben), unbekannt oder gestoert
export function keineSeite(html, url, name, art){
  const titel = { frei: "Diese Seite gibt es noch nicht", unbekannt: "Diese Seite gibt es nicht", gestoert: "Die Seite lädt gerade nicht" }[art];
  return fuelle(html, {
    title: { text: art === "gestoert" ? "Seite lädt gerade nicht" : "Seite nicht gefunden" },
    body: { class: "block ohne-uhr verirrt", danach: angaben({ verirrt: true }) },
    "#titel": { text: titel, style: "--zeichen:" + zeichen(titel) },
    "#kurztext": { hidden: false, text: { frei: `${url.host}/${name} ist noch frei. Willst du sie haben?`, unbekannt: "Vielleicht ist die Adresse falsch geschrieben.", gestoert: "Versuch es in einer Minute noch einmal." }[art] },
    "#auswege": { hidden: false, innen: { frei: taste("Diese Adresse nehmen", "/account#name=" + name, "gold"), unbekannt: taste("Eigene Seite erstellen", "/account#new", "gold"),
      gestoert: taste("Noch einmal laden", url.pathname, "gold") }[art] + taste("Zur Startseite", "/") }
  }, art === "gestoert" ? 503 : 404, { "cache-control": "no-cache" });
}
