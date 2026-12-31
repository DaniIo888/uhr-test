// Liest eine Blockbench-Datei (.bbmodel) und macht daraus das Format, das die Seite speichert:
// nur Würfel, Flächen und Texturen. Pfade, Namen und alles andere aus der Datei bleiben draußen.
const GRENZE = { datei: 20e6, modell: 400_000, wuerfel: 1500, texturen: 8, pixel: 512, zahl: 2000, uv: 4096, gruppen: 32 };
const SEITEN = ["north", "east", "south", "west", "up", "down"];
// Diese Blockbench-Formate kennen nur eine Textur für alles und nur eine gemeinsame Texturgröße
const NUR_EINE = ["bedrock", "bedrock_old", "bedrock_block", "modded_entity", "skin"];

const fehler = text => Object.assign(new Error(text), { klar: true });
const KAPUTT = "Diese Datei ist beschädigt. Öffne das Modell in Blockbench, speichere es noch einmal und versuch es dann wieder.";
const FALSCH = "Das ist keine Blockbench-Datei. Öffne dein Modell in Blockbench und speichere es als Projekt. Die richtige Datei endet auf .bbmodel.";

const rund = v => Math.round(v * 1e4) / 1e4 || 0;   // || 0 macht aus -0 und NaN eine 0
const drei = v => [0, 1, 2].map(i => Number(v?.[i]) || 0);
const gedreht = v => v.some(x => rund(x) !== 0);
const aelterAls = (m, a, b) => { const [x, y = 0] = String(m.meta?.format_version || "0").split(".").map(Number); return x < a || (x === a && y < b); };

export async function leseModell(datei){
  if (datei.size > GRENZE.datei) throw fehler(`Diese Datei ist mit ${Math.ceil(datei.size / 1e6)} MB zu groß, höchstens 20 MB gehen. Mach die Texturen in Blockbench kleiner und speichere noch einmal.`);
  const text = await datei.text().catch(() => { throw fehler("Die Datei lässt sich nicht lesen. Wähl sie bitte noch einmal aus."); });
  try {
    const modell = wandle(liesText(text, datei.name)), texturen = [];
    for (const t of modell.textures) texturen.push(await neuesPng(t));
    modell.textures = texturen;
    const groesse = JSON.stringify(modell).length;
    if (groesse > GRENZE.modell) throw fehler(`Das Modell ist mit ${Math.ceil(groesse / 1000)} KB zu groß, höchstens 400 KB gehen. Mach die Texturen in Blockbench kleiner, zum Beispiel 128 mal 128 Pixel, oder lösche Teile.`);
    return { name: nameAus(datei.name), modell };
  } catch (e){
    if (e.klar) throw e;
    console.warn(e); throw fehler(KAPUTT);
  }
}

export const nameAus = datei => [...String(datei).normalize().replace(/\.[^.]*$/, "").replace(/[_\-\s]+/g, " ").trim()].slice(0, 40).join("").trim() || "Modell";

export function liesText(text, datei = ""){
  let m;
  try { m = JSON.parse(text); } catch { throw fehler(/\.bbmodel$/i.test(datei) ? KAPUTT : FALSCH); }
  if (m?.meta && m.skin_model && !m.elements) throw fehler("Das ist ein Skin-Projekt, darin sind keine Würfel gespeichert. Deinen Skin zeigt die Seite über deinen Minecraft-Namen.");
  if (!m?.meta || !Array.isArray(m.elements || m.cubes)) throw fehler(FALSCH);
  return m;
}

// Blockbench-Projekt → gespeichertes Format. Die Texturen sind hier noch die Bilder aus der Datei.
export function wandle(m){
  const alle = (m.elements || m.cubes).filter(e => e && typeof e === "object"), wuerfel = alle.filter(e => (e.type || "cube") === "cube" && e.from && e.to);
  if (!wuerfel.length) throw fehler(alle.some(e => e.type === "mesh")
    ? "Dieses Modell besteht nur aus Netzen (Meshes). Hier gehen nur Modelle aus Würfeln. Bau es in Blockbench mit Würfeln nach."
    : "In dieser Datei sind keine Würfel. Bau in Blockbench zuerst etwas und speichere dann noch einmal.");

  const eltern = sucheEltern(m), nurEine = NUR_EINE.includes(m.meta?.model_format);
  const bilder = Array.isArray(m.textures) ? m.textures : [], nummern = new Map();   // alte Nummer → neue Nummer
  const standard = Math.max(0, bilder.findIndex(t => t?.use_as_default));
  const breit = Number(m.resolution?.width) || 16, hoch = Number(m.resolution?.height) || 16, elements = [];
  let ohneBild = false, zuWeit = false;
  const punkt = v => { if (v.some(x => Math.abs(x) > GRENZE.zahl)) zuWeit = true; return v.map(rund); };

  for (const e of wuerfel){
    const gruppen = eltern.get(e.uuid) || [];
    if (e.visibility === false || e.export === false || gruppen.some(g => g.export === false)) continue;
    const boxUv = e.box_uv ?? m.meta?.box_uv ?? false;
    const spiegel = e.mirror_uv || (e.shade === false && m.meta?.box_uv && aelterAls(m, 4, 5));   // so stand es in alten Dateien
    const gruppenBild = gruppen[0]?.texture ? bilder.findIndex(t => t?.uuid === gruppen[0].texture) : -1;   // OptiFine: Textur je Gruppe
    const flaechen = seitenVon(e, boxUv, spiegel), faces = {};
    for (const seite of SEITEN){
      const f = flaechen[seite];
      if (!f || f.texture === null) continue;
      let nr = gruppenBild >= 0 ? gruppenBild : f.texture;
      if (!Number.isInteger(nr) && (nurEine || f.standard)) nr = standard;
      const bild = Number.isInteger(nr) ? bilder[nr] : null;
      if (!bild) continue;
      if (!/^data:image\//.test(bild.source)){ ohneBild = true; continue; }
      if (!nummern.has(nr)) nummern.set(nr, nummern.size);
      const uv = [0, 1, 2, 3].map(i => Math.max(-GRENZE.uv, Math.min(GRENZE.uv, Number(f.uv?.[i]) || 0)));
      if (boxUv) for (const i of [0, 1]){ const rand = uv[i] > uv[i + 2] ? -1 / 64 : 1 / 64; uv[i] += rand; uv[i + 2] -= rand; }   // wie Blockbench: sonst schaut die Nachbarfläche hervor
      const drehung = ((Math.round((Number(f.rotation) || 0) / 90) % 4) + 4) % 4 * 90;
      faces[seite] = { uv: uv.map(rund), ...(drehung && { rotation: drehung }), texture: nr };
    }
    if (!Object.keys(faces).length) continue;

    const { from, to, inflate } = grenzen(e), neu = { from: punkt(from), to: punkt(to) }, rotation = drei(e.rotation);
    if (gedreht(rotation)){ neu.origin = punkt(drei(e.origin)); neu.rotation = punkt(rotation); }
    if (rund(inflate)) neu.inflate = punkt([inflate])[0];
    const drehungen = gruppen.filter(g => gedreht(drei(g.rotation))).map(g => ({ origin: punkt(drei(g.origin)), rotation: punkt(drei(g.rotation)) }));
    if (drehungen.length > GRENZE.gruppen) throw fehler(`In dem Modell stecken mehr als ${GRENZE.gruppen} gedrehte Gruppen ineinander. Lös in Blockbench ein paar davon auf.`);
    if (drehungen.length) neu.gruppen = drehungen;
    elements.push({ ...neu, faces });
  }

  if (!elements.length) throw fehler(ohneBild
    ? "Die Textur steckt nicht in der Datei. Stell in Blockbench ein, dass Texturen mitgespeichert werden, und speichere noch einmal."
    : "Von diesem Modell ist nichts zu sehen. Gib ihm in Blockbench eine Textur, blende die Teile ein und speichere noch einmal.");
  if (elements.length > GRENZE.wuerfel) throw fehler(`Das Modell hat ${elements.length} Würfel, höchstens ${GRENZE.wuerfel} gehen. Lösche in Blockbench Teile oder mach aus vielen kleinen Würfeln wenige große.`);
  if (nummern.size > GRENZE.texturen) throw fehler(`Das Modell hat ${nummern.size} Texturen, höchstens ${GRENZE.texturen} gehen. Leg in Blockbench mehrere Texturen zu einer zusammen.`);
  if (zuWeit) throw fehler("Das Modell ist zu groß oder ein Teil liegt sehr weit weg. Schieb in Blockbench alles in die Mitte und speichere noch einmal.");

  if (Math.max(breit, hoch) > GRENZE.uv) throw fehler(`Die Texturgröße im Projekt ist zu groß, höchstens ${GRENZE.uv} gehen. Ändere sie in Blockbench in den Projekt-Einstellungen.`);

  const alt = [...nummern.keys()].sort((a, b) => a - b);        // Reihenfolge wie in der Datei
  for (const e of elements) for (const f of Object.values(e.faces)) f.texture = alt.indexOf(f.texture);
  const eigeneGroesse = ["free", "optifine_entity"].includes(m.meta?.model_format) || m.multi_file_ruleset;      // sonst zählt nur die Projektgröße
  const textures = alt.map(nr => ({ uv_width: rund(eigeneGroesse && Number(bilder[nr].uv_width) || breit), uv_height: rund(eigeneGroesse && Number(bilder[nr].uv_height) || hoch), source: bilder[nr].source }));
  return { resolution: { width: breit, height: hoch }, textures, elements };
}

// uuid eines Würfels → seine Gruppen von innen nach außen.
// Bis Format 4 stehen die Gruppen ganz im outliner, ab Format 5 nur ihre uuid und der Rest in groups.
function sucheEltern(m){
  const liste = new Map((Array.isArray(m.groups) ? m.groups : []).map(g => [g?.uuid, g])), eltern = new Map();
  const zDreh = aelterAls(m, 3, 2) ? -1 : 1;                    // ganz alte Dateien drehen Gruppen um Z andersherum
  (function geh(kinder, gruppen){
    for (const k of Array.isArray(kinder) ? kinder : []){
      if (typeof k === "string") eltern.set(k, gruppen);
      else if (k && typeof k === "object"){
        const g = liste.get(k.uuid) || k, [x, y, z] = drei(g.rotation);
        geh(k.children, [{ origin: g.origin, rotation: [x, y, z * zDreh], export: g.export, texture: g.texture }, ...gruppen]);
      }
    }
  })(m.outliner, []);
  return eltern;
}

// Flächen eines Würfels. Bei Box-UV ohne brauchbare Angaben werden sie wie bei einem Minecraft-Skin ausgerechnet.
function seitenVon(e, boxUv, spiegel){
  const da = e.faces && typeof e.faces === "object" ? e.faces : {};
  if (!boxUv || SEITEN.some(s => Array.isArray(da[s]?.uv) && da[s].uv.some(v => Number(v)))) return da;
  const [b, h, t] = [0, 1, 2].map(i => Math.floor(e.to[i] - e.from[i] + 1e-7)), [u, v] = drei(e.uv_offset);
  // links, oben, Breite, Höhe
  let s = { east: [0, t, t, h], west: [t + b, t, t, h], up: [t + b, t, -b, -t], down: [t + 2 * b, 0, -b, t], south: [2 * t + b, t, b, h], north: [t, t, b, h] };
  if (spiegel){
    for (const k of SEITEN){ const [x, y, w, hh] = s[k]; s[k] = [x + w, y, -w, hh]; }
    s = { ...s, east: s.west, west: s.east };
  }
  return Object.fromEntries(SEITEN.map(k => { const [x, y, w, hh] = s[k];
    return [k, { texture: da[k]?.texture, standard: true, uv: [u + x, v + y, u + x + w, v + y + hh] }]; }));
}

// Ecken des Würfels. „stretch“ und „rescale“ kennt das gespeicherte Format nicht, sie werden gleich eingerechnet.
function grenzen(e){
  let from = drei(e.from), to = drei(e.to), inflate = Number(e.inflate) || 0;
  if (Array.isArray(e.stretch) || e.rescale === true){
    const zug = e.stretch ? [0, 1, 2].map(i => Number(e.stretch[i] ?? 1)) : [1, 1, 1], o = drei(e.origin);
    const f = drei(e.rotation).map(w => { w = Math.abs(w); return e.rescale === true ? 1 / Math.cos((w > 45 ? 90 - w : w) * Math.PI / 180) : 1; });
    const mal = [f[1] * f[2], f[0] * f[2], f[0] * f[1]];
    const ecke = seite => [0, 1, 2].map(i => o[i] + ((from[i] + to[i]) / 2 + seite * ((to[i] - from[i]) / 2 + inflate) * zug[i] - o[i]) * mal[i]);
    [from, to, inflate] = [ecke(-1), ecke(1), 0];
  }
  to = to.map((v, i) => v === from[i] && !inflate ? v + .001 : v);   // flache Teile: Vorder- und Rückseite dürfen nicht aufeinander liegen
  return { from, to, inflate };
}

// Neu gezeichnet verliert das Bild alle Zusatzangaben, und zu große Bilder werden kleiner
async function neuesPng({ uv_width, uv_height, source }){
  const bild = new Image(); bild.src = source;
  await bild.decode().catch(() => { throw fehler("Eine Textur in der Datei ist beschädigt. Lade sie in Blockbench neu und speichere noch einmal."); });
  const b = bild.naturalWidth;
  let h = bild.naturalHeight;
  // Animierte Textur: Die Einzelbilder stehen untereinander, gezeigt wird das erste
  const einzelbilder = Math.ceil((uv_width / uv_height) / (b / h) - .05);
  if (einzelbilder > 1) h /= einzelbilder;
  const faktor = Math.min(1, GRENZE.pixel / Math.max(b, h)), c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(b * faktor)); c.height = Math.max(1, Math.round(h * faktor));
  const stift = c.getContext("2d"); stift.imageSmoothingEnabled = false;
  stift.drawImage(bild, 0, 0, b, h, 0, 0, c.width, c.height);
  return { uv_width, uv_height, source: c.toDataURL("image/png") };
}
