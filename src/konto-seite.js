// Baut die Seite zum Bearbeiten fertig auf (public/account.html). Sie geht nur an den, dem das Konto gehört.
// Im Browser bleibt übrig, was sich beim Bearbeiten bewegt (public/konto.js).
import { esc, icon, angaben, fuelle } from "./html.js";
import { UHREN, WELTEN, HIMMEL, KNOEPFE, GROESSEN, ICONS, DANILOS_MODELLE, DANILO } from "./profil.js";
import { schriftAuf } from "../public/farben.js";

const auswahl = (liste, gewaehlt) => `<select>${optionen(liste, gewaehlt)}</select>`;
const optionen = (liste, gewaehlt) => Object.entries(liste).map(([id, text]) => `<option value="${id}"${id === gewaehlt ? " selected" : ""}>${text}</option>`).join("");
const knopf = (tu, text) => `<button class="taste" type="button" data-tu="${tu}" aria-label="${text}" title="${text}">${icon(tu)}</button>`;
const SCHIEBEN = knopf("hoch", "Nach oben") + knopf("runter", "Nach unten");
// Kacheln zum Anklicken. bild(id) ist die kleine Vorschau darin
const kacheln = (name, liste, gewaehlt, bild) => Object.entries(liste).map(([id, text]) =>
  `<label><input class="nur-vorlesen" type="radio" name="${name}" value="${id}"${id === gewaehlt ? " checked" : ""}><span class="taste">${bild(id)}${text}</span></label>`).join("");
const probe = (id, innen = "") => `<i class="bild ${id}" aria-hidden="true">${innen}</i>`;

const linkZeile = ({ name, url, icon: bild }) => `<div class="link" role="group" aria-label="Link ${esc(name)}">
<label>Name<input value="${esc(name)}" maxlength="40" required placeholder="Mein YouTube"></label><label>Symbol${auswahl(ICONS, bild)}</label>
<label class="adresse">Adresse<input value="${esc(url)}" maxlength="1000" required placeholder="https://…" inputmode="url" autocapitalize="none" spellcheck="false"></label>
<div class="tasten">${SCHIEBEN}${knopf("weg", "Link löschen")}</div></div>`;

// vorgabe: heißt so ohne eigenen Namen. an: steht auf der Seite
const modellZeile = ({ id, name, vorgabe, groesse, an, eigen }) => `<div role="group" data-id="${id}" data-vorgabe="${esc(vorgabe)}"${eigen ? " data-eigen" : ""}${an ? "" : ' class="aus"'} aria-label="${esc(name || vorgabe)}">
<div class="vorschau"></div><div><b${an ? " hidden" : ""}>${esc(name || vorgabe)}</b><label class="haken"><input type="checkbox"${an ? " checked" : ""}> Auf der Seite zeigen</label>
<div class="felder"${an ? "" : " hidden"}><label>Name<input value="${esc(name)}" placeholder="${esc(vorgabe)}" maxlength="40"></label><label>Größe${auswahl(GROESSEN, groesse)}</label></div>
<div class="tasten">${SCHIEBEN}${eigen ? knopf("weg", "Modell löschen") : ""}</div></div></div>`;

// eigene: die hochgeladenen Modelle dieses Kontos
function modelle(konto, p, eigene){
  const alle = eigene.map(({ id, name }) => ({ id, name, vorgabe: name, eigen: true }));
  if (konto.name === DANILO) for (const [id, vorgabe] of Object.entries(DANILOS_MODELLE)) alle.push({ id, name: "", vorgabe });
  const rest = new Map(alle.map(m => [m.id, m]));        // erst die Modelle, die auf der Seite stehen, dann der Rest
  const oben = p.modelle.filter(m => rest.has(m.id)).map(m => { const zeile = { ...rest.get(m.id), ...m, an: true }; rest.delete(m.id); return zeile; });
  return [...oben, ...[...rest.values()].map(m => ({ ...m, groesse: "mittel" }))].map(modellZeile).join("");
}

export function kontoSeite(html, url, konto, p, eigene, ausgeblendet){
  const wert = value => ({ value }), haken = an => ({ checked: an });
  return fuelle(html, {
    "#ansehen": { href: "/" + konto.name, danach: esc(`${url.host}/${konto.name}`) },
    "#admin": { hidden: konto.name !== DANILO }, "#ausgeblendet": { hidden: !ausgeblendet },
    "#weltWahl": { innen: kacheln("welt", WELTEN, p.welt, probe) },
    "#himmelWahl": { innen: kacheln("himmel", HIMMEL, p.himmel, probe), style: "--eigene:" + p.hintergrund },
    "#knopfWahl": { innen: kacheln("knoepfe", KNOEPFE, p.knoepfe, id => probe(id, `<span>${icon("link")}</span>Mein Link`)), style: `--akzent:${p.akzent};--auf-akzent:${schriftAuf(p.akzent)}` },
    "#uhrWahl": { innen: optionen({ "": "Keine Uhr", ...UHREN }, p.uhr) },
    "#titel": wert(p.titel), "#mc": wert(p.mc), "#akzent": wert(p.akzent), "#hintergrund": wert(p.hintergrund), "#kurztext": { text: p.bio },
    "#elytra": haken(p.elytra), "#truthaehne": haken(p.truthaehne),
    "#linkListe": { innen: p.links.map(linkZeile).join("") }, "#modelle": { innen: modelle(konto, p, eigene) },
    body: { danach: `<template id="linkVorlage">${linkZeile({ name: "", url: "", icon: "link" })}</template><template id="modellVorlage">${modellZeile({ id: "", name: "", vorgabe: "", groesse: "mittel", an: true, eigen: true })}</template>`
      + angaben({ name: konto.name, email: konto.email, cape: p.cape, ausgeblendet }) }
  });
}
