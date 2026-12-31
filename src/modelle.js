// Prüft hochgeladene 3D-Modelle. Gespeichert wird nur, was hier Feld für Feld übernommen wird,
// alles andere (Dateipfade, unbekannte Felder, fremde Adressen) fällt weg.
// Muss schnell bleiben: Cloudflare gibt pro Anfrage nur etwa 10 ms Rechenzeit.
export const MODELL_GROESSE = 400 * 1024;                  // Zeichen im gespeicherten Text
const ELEMENTE = 1500, TEXTUREN = 8, PIXEL = 512, GRUPPEN = 32, ZAHL = 2000, UV = 4096;
const SEITEN = ["north", "south", "east", "west", "up", "down"], PNG = "data:image/png;base64,";
const TEILE = ["IHDR", "PLTE", "tRNS", "IDAT", "IEND"];
const KAPUTT = "Das Modell ist kaputt oder hat ein falsches Format.";
const stopp = (text = KAPUTT) => { throw new Error(text); };

function zahl(v, grenze){
  if (typeof v !== "number" || !(v <= grenze && v >= -grenze)) stopp(typeof v === "number" ? "Im Modell ist eine Zahl zu groß." : KAPUTT);
  return (v | 0) === v ? v : Math.round(v * 1e4) / 1e4;
}
function zahlen(liste, anzahl, grenze){
  if (!Array.isArray(liste) || liste.length !== anzahl) stopp();
  for (let i = 0; i < anzahl; i++) liste[i] = zahl(liste[i], grenze);
  return liste;
}
const punkt = p => zahlen(p, 3, ZAHL);
const breite = v => { const b = zahl(v, UV); return b >= 1 ? b : stopp(); };

function textur(t){
  const quelle = t?.source;
  if (typeof quelle !== "string" || !quelle.startsWith(PNG)) stopp("Die Texturen im Modell müssen PNG-Bilder sein.");
  let bild = "";
  const daten = quelle.slice(PNG.length);
  try { bild = atob(daten); } catch {}                     // viel schneller als ein Muster über den ganzen Text
  // Kopf eines PNG: 8 feste Zeichen, Länge 13, "IHDR", dann Breite und Höhe mit je 4 Byte
  const wert = i => [0, 1, 2, 3].reduce((w, k) => w * 256 + bild.charCodeAt(i + k), 0);
  if (Math.ceil(bild.length / 3) * 4 !== daten.length ||
      !bild.startsWith("\x89PNG\r\n\x1a\n\0\0\0\rIHDR") || !wert(16) || !wert(20)) stopp("Eine Textur im Modell ist kaputt.");
  if (wert(16) > PIXEL || wert(20) > PIXEL) stopp(`Eine Textur ist zu groß. Erlaubt sind höchstens ${PIXEL} × ${PIXEL} Pixel.`);
  // Nur was das Bild ausmacht. Textfelder (Namen, Pfade, Orte) und angehängte Dateien fallen weg
  let nur = bild.slice(0, 8);
  for (let i = 8, art = ""; art !== "IEND";){
    const ende = i + 12 + wert(i);
    if (!(ende <= bild.length)) stopp("Eine Textur im Modell ist kaputt.");
    art = bild.slice(i + 4, i + 8);
    if (TEILE.includes(art)) nur += bild.slice(i, ende);
    i = ende;
  }
  const neu = { source: PNG + btoa(nur) };
  if (t.uv_width) neu.uv_width = breite(t.uv_width);
  if (t.uv_height) neu.uv_height = breite(t.uv_height);
  return neu;
}
function element(e, texturen){
  const neu = { from: punkt(e?.from), to: punkt(e.to) }, dick = e.inflate ? zahl(e.inflate, ZAHL) : 0;
  let seiten = 0, richtungen = 0;
  for (let i = 0; i < 3; i++) if (Math.abs(neu.to[i] - neu.from[i] + 2 * dick) > 1e-4) richtungen++;
  if (e.origin) neu.origin = punkt(e.origin);
  if (e.rotation) neu.rotation = punkt(e.rotation);
  if (dick) neu.inflate = dick;
  if (e.gruppen){
    if (!Array.isArray(e.gruppen) || e.gruppen.length > GRUPPEN) stopp("Im Modell sind zu viele Gruppen ineinander.");
    if (e.gruppen.length) neu.gruppen = e.gruppen.map(g => ({ origin: punkt(g?.origin), rotation: punkt(g.rotation) }));
  }
  neu.faces = {};
  for (const name of SEITEN){
    const s = e.faces?.[name];
    if (s?.texture === undefined || s.texture === null) continue;
    if (!Number.isInteger(s.texture) || s.texture < 0 || s.texture >= texturen) stopp("Im Modell fehlt eine Textur.");
    const seite = neu.faces[name] = { uv: zahlen(s.uv, 4, UV), texture: s.texture };
    if (s.rotation) seite.rotation = [90, 180, 270].includes(s.rotation) ? s.rotation : stopp();
    seiten++;
  }
  return seiten && richtungen > 1 ? neu : null;            // Unsichtbares wird weggelassen
}

// Gibt das Modell als fertigen JSON-Text zurück oder wirft einen Fehler mit einfachem Text
export function pruefeModell(m){
  if (!Array.isArray(m?.elements) || !Array.isArray(m.textures)) stopp();
  if (m.elements.length > ELEMENTE) stopp(`Das Modell hat zu viele Teile. Erlaubt sind höchstens ${ELEMENTE}.`);
  if (m.textures.length > TEXTUREN) stopp(`Das Modell hat zu viele Texturen. Erlaubt sind höchstens ${TEXTUREN}.`);
  const resolution = { width: breite(m.resolution?.width), height: breite(m.resolution.height) };
  const textures = m.textures.map(textur), elements = [];
  for (const e of m.elements){ const neu = element(e, textures.length); if (neu) elements.push(neu); }
  if (!elements.length) stopp("In diesem Modell ist nichts zu sehen. Es braucht mindestens ein Teil mit Textur.");
  const text = JSON.stringify({ resolution, textures, elements });
  if (text.length > MODELL_GROESSE) stopp(`Das Modell ist zu groß. Erlaubt sind höchstens ${MODELL_GROESSE / 1024} KB.`);
  return text;
}
