// Minecraft-Figur in 3D (skinview3d) und die Cape-Auswahl. Wird von der Profilseite und der Konto-Seite benutzt.
import { icon } from "/icons.js";
import { VANILLA } from "/capes.js";

const capeBild = id => "/api/image/" + id.replace(":", "/");
const frist = () => ({ signal: AbortSignal.timeout(30000) });      // nicht ewig warten
export async function holeSpieler(name){
  const a = await fetch("/api/player/" + encodeURIComponent(name), frist()).catch(() => null), d = await a?.json().catch(() => null);
  if (a?.ok && d) return d;
  throw new Error(a?.status === 404 ? "Diesen Minecraft-Namen gibt es nicht." : d?.fehler || "Der Skin kann gerade nicht geladen werden.");
}

export async function holeCapes(id){
  const a = await fetch("/api/capes/" + id, frist()).catch(() => null), d = a?.ok && await a.json().catch(() => null);
  return d || { capes: [], fehlt: ["die Cape-Suche"] };
}

let bibliothek;
const ladeBibliothek = () => bibliothek ??= new Promise((fertig, fehler) => {
  const s = document.createElement("script");
  s.src = "/skinview3d/skinview3d.js"; s.onload = () => fertig(window.skinview3d); s.onerror = e => { bibliothek = null; s.remove(); fehler(e); };
  document.head.append(s);
});

// folgen: Der Kopf schaut zum Mauszeiger. drehen: Die Figur dreht sich langsam von selbst.
export async function baueFigur(box, { folgen = false, drehen = !folgen } = {}){
  const { SkinViewer, IdleAnimation, WaveAnimation } = await ladeBibliothek();
  const canvas = document.createElement("canvas");
  canvas.setAttribute("role", "img"); canvas.setAttribute("aria-label", "Minecraft-Figur, drehbar");
  box.replaceChildren(canvas);
  const v = new SkinViewer({ canvas, width: box.clientWidth || 300, height: box.clientHeight || 360, zoom: .85 });
  v.controls.enableZoom = false; canvas.style.touchAction = "pan-y";     // Scrollen bleibt möglich
  const bewegt = !matchMedia("(prefers-reduced-motion:reduce)").matches;
  if (bewegt){ v.autoRotate = drehen; v.autoRotateSpeed = .6; v.animation = new IdleAnimation(); }
  v.playerWrapper.rotation.y = folgen ? -.35 : .5;
  new IntersectionObserver(e => { v.renderPaused = !e.at(-1).isIntersecting; }).observe(canvas);
  if (folgen) addEventListener("pointermove", e => {
    const r = canvas.getBoundingClientRect(), grenze = (w, max) => Math.max(-max, Math.min(max, w));
    const kopf = v.playerObject.skin.head.rotation;
    kopf.order = "YXZ";                                                    // erst zur Seite, dann nicken
    kopf.y = grenze((e.clientX - r.left - r.width / 2) / 500 - v.playerWrapper.rotation.y - v.controls.getAzimuthalAngle(), .9);
    kopf.x = grenze((e.clientY - r.top - r.height * .25) / 900, .45);
  });
  new ResizeObserver(() => { if (box.clientWidth && box.clientHeight) v.setSize(box.clientWidth, box.clientHeight); }).observe(box);   // Handy gedreht
  let auftrag = 0, skinAuftrag = 0;
  return {
    winken(){
      if (!bewegt) return;
      const winkt = v.animation = new WaveAnimation();
      setTimeout(() => { if (v.animation === winkt) v.animation = new IdleAnimation(); }, 2200);
    },
    async skin(d){
      const nr = ++skinAuftrag, bild = await ladeBild(d.datei || "/api/image/" + d.skin);
      if (nr === skinAuftrag) v.loadSkin(bild, { model: d.schmal ? "slim" : "default" });
    },
    // Antwortet mit true, wenn es das Cape auch als Elytra gibt
    async cape(id, elytra, zeigen){
      const nr = ++auftrag;
      if (!id){ v.loadCape(null); return false; }
      const bild = await ladeBild(capeBild(id)), f = format(bild), geht = f.breite !== 22;
      if (nr !== auftrag) return geht;               // inzwischen wurde ein anderes gewählt
      v.loadCape(f.bild, { backEquipment: elytra && geht ? "elytra" : "cape" });
      if (zeigen) v.playerWrapper.rotation.y = Math.PI * .85 + v.controls.getAzimuthalAngle();   // Rücken nach vorne drehen
      return geht;
    }
  };
}

// Kleine Figur für leben.js, dort bekommt sie auch ihre Bewegungen. d: Antwort von holeSpieler()
export async function kleineFigur(box, d, cape, elytra, canvas = document.createElement("canvas")){
  const { SkinViewer } = await ladeBibliothek(), skin = d.bild ?? await ladeBild(d.datei || "/api/image/" + d.skin);      // bild: selbst gemalt
  if (!canvas.isConnected) box.replaceChildren(canvas);
  const v = new SkinViewer({ canvas, width: 126, height: 126, zoom: .74 });
  v.controls.enabled = false;
  v.kleide = async (bild, schmal, cape, elytra) => {
    v.loadSkin(bild, { model: schmal ? "slim" : "default" });
    return v.haenge(cape, elytra);
  };
  let auftrag = 0;
  v.haenge = async (cape, elytra) => {
    const nr = ++auftrag, c = cape && await ladeBild(capeBild(cape)).then(format).catch(e => console.warn(e));
    if (nr !== auftrag) return;                      // inzwischen wurde ein anderes gewählt
    const geht = !!c && c.breite !== 22;             // gibt es das Cape auch als Elytra?
    v.loadCape(c ? c.bild : null, { backEquipment: elytra && geht ? "elytra" : "cape" });
    return geht;
  };
  v.kleide(skin, d.schmal, cape, elytra);
  return v;
}

// Flügel selbst gemalt, im Format von Minecraft: vorne ab (24, 2), hinten ab (36, 2), je 10x20 Pixel, dazu die schmalen Kanten
export function maleFluegel(){
  const c = document.createElement("canvas").getContext("2d"), farben = ["#8f8fa8", "#a3a3bd", "#b6b6cf", "#c8c8dc"];
  c.canvas.width = 64; c.canvas.height = 32;
  c.fillStyle = "#6d6d86"; c.fillRect(24, 0, 10, 2);
  for (let y = 0; y < 20; y++) for (let x = 0; x < 10; x++){                     // x = 9 ist die Kante vorne am Flügel
    const ab = y < 7 ? 0 : (y - 7) * .55 + (y % 4 === 3 ? 1 : 0);                // unten laufen die Federn spitz zu
    if (x < ab) continue;
    c.fillStyle = x > 7 ? "#6d6d86" : y % 4 === 3 || x < ab + 1 ? "#77778f" : farben[(x + (y >> 2)) % 4];
    c.fillRect(24 + x, 2 + y, 1, 1); c.fillRect(45 - x, 2 + y, 1, 1);
    if (x === 9) c.fillRect(34, 2 + y, 2, 1);
  }
  return c.canvas;
}

export async function ladeBild(url){
  for (let versuch = 0; ; versuch++){
    const a = await fetch(url, frist()).catch(() => null);
    if (a?.ok){
      const bild = new Image(), adresse = URL.createObjectURL(await a.blob());
      bild.src = adresse;
      try { await bild.decode(); return bild; } finally { URL.revokeObjectURL(adresse); }
    }
    if (a?.status === 404 || versuch === 2) throw new Error("Bild fehlt: " + url);
    await new Promise(r => setTimeout(r, 1200 * (versuch + 1)));
  }
}
// Capes gibt es in den Formaten 64x32, 46x22 und 22x17 (ohne Elytra), auch vergrößert.
// Manche LabyMod-Capes sind ein paar Pixel zu groß, die werden passend gemacht.
function format(bild){
  const { naturalWidth: b, naturalHeight: h } = bild;
  if (b === 2 * h) return { bild, breite: 64, s: b / 64 };
  if (b * 11 === h * 23) return { bild, breite: 46, s: b / 46 };
  const s = Math.max(1, Math.round(b / 22));
  if (b === 22 * s && h === 17 * s) return { bild, breite: 22, s };
  const canvas = Object.assign(document.createElement("canvas"), { width: 22 * s, height: 17 * s });
  canvas.getContext("2d").drawImage(bild, 0, 0, canvas.width, canvas.height);
  return { bild: canvas, breite: 22, s };
}
// Ein Cape für den Film: auf das Format 64x32 gebracht. elytra: Es gibt auch Flügel in diesem Design
export async function ladeCape(id){
  const { bild, breite, s } = format(await ladeBild(capeBild(id))), c = Object.assign(document.createElement("canvas"), { width: 64 * s, height: 32 * s });
  c.getContext("2d").drawImage(bild, 0, 0); return { bild: c, elytra: breite !== 22 };
}
// Vorderseite des Capes ausschneiden
function vorschau(canvas, original){
  const { bild, s } = format(original);
  canvas.width = Math.max(10, 10 * s); canvas.height = Math.max(16, 16 * s);
  canvas.getContext("2d").drawImage(bild, s, s, 10 * s, 16 * s, 0, 0, canvas.width, canvas.height);
}

// Name eines Vanilla-Capes. Dasselbe Cape hat bei Mojang und bei capes.dev verschiedene Kennungen
const capeName = id => { const [art, h] = id.split(":"); return VANILLA.find(v => art === "vanilla" ? v.hash === h : art === "capes" && h.startsWith(v.datei))?.name; };
export const gleichesCape = (a, b) => a === b || !!capeName(a) && capeName(a) === capeName(b);

function capeKnopf(id, bild, texte, gedrueckt, beiWahl){
  const b = document.createElement("button");
  b.type = "button"; b.dataset.id = id; b.setAttribute("aria-pressed", gedrueckt); b.onclick = () => beiWahl(b.dataset.id);
  b.append(bild, ...texte.map(t => Object.assign(document.createElement("span"), { textContent: t })));
  return b;
}
const leeresCape = name => { const e = Object.assign(document.createElement("span"), { className: "leer" }); e.append(icon(name)); return e; };

// Zeigt alle Capes als Knöpfe. beiWahl(id) wird beim Anklicken aufgerufen, "" heißt ohne Cape.
export function zeigeCapes(ziel, daten, gewaehlt, beiWahl){
  const wahl = id => {
    for (const b of ziel.querySelectorAll("button")) b.setAttribute("aria-pressed", b.dataset.id === id);
    beiWahl(id);
  };
  const knopf = (id, bild, ...texte) => capeKnopf(id, bild, texte, id === gewaehlt, wahl);
  const hinweis = t => Object.assign(document.createElement("p"), { className: "hinweis", textContent: t });
  ziel.replaceChildren(knopf("", leeresCape("kein"), "Ohne Cape"));
  const offen = [];
  const capes = daten.capes.map(c => gleichesCape(c.id, gewaehlt) ? { ...c, id: gewaehlt } : c);         // das gespeicherte Cape bleibt wählbar, auch wenn es niemand mehr meldet
  if (gewaehlt && !capes.some(c => c.id === gewaehlt)) capes.push({ id: gewaehlt, quelle: ({ nrc: "NoRisk Client", laby: "Vanilla", vanilla: "Vanilla", optifine: "OptiFine" })[gewaehlt.split(":")[0]] || "Dein Cape", zusatz: capeName(gewaehlt) && "Vanilla" });
  for (const c of capes){
    const canvas = document.createElement("canvas");
    offen.push([canvas, c.id]);
    ziel.append(knopf(c.id, canvas, c.quelle.replace("Vanilla", capeName(c.id) || "Vanilla"), c.zusatz || (c.aktuell ? "gerade an" : "früher")));
  }
  if (!capes.length && !daten.fehlt?.length) ziel.append(hinweis("Zu diesem Minecraft-Namen wurde kein Cape gefunden."));
  if (daten.fehlt?.length) ziel.append(hinweis("Gerade nicht erreichbar: " + new Intl.ListFormat("de").format(daten.fehlt) + "."));
  (async () => {                          // nacheinander, damit die Cape-Dienste nicht bremsen
    const bilder = new Map();
    for (const [canvas, id] of offen){
      const b = canvas.closest("button");
      try { vorschau(canvas, await ladeBild(capeBild(id))); } catch { b.remove(); continue; }        // Bild gibt es nicht mehr
      const bild = canvas.toDataURL(), gleich = bilder.get(bild);
      // Das gespeicherte Cape kann unter einer alten Kennung noch einmal dabei sein: Dann bleibt der Knopf mit der richtigen Beschriftung
      if (gleich && id === gewaehlt){ gleich.dataset.id = id; gleich.setAttribute("aria-pressed", b.getAttribute("aria-pressed")); b.remove(); }
      else if (!gleich) bilder.set(bild, b);
    }
  })();
}

// Alle Vanilla-Capes zum Aussuchen. ziel liegt in einem <details>, die Bilder kommen erst beim Aufklappen und höchstens vier zugleich.
export function zeigeVanilla(ziel, beiWahl){
  const klapp = ziel.closest("details");
  let laedt = false;
  ziel.replaceChildren(...VANILLA.map(v => capeKnopf("vanilla:" + v.hash, leeresCape("umhang"), [v.name], false, beiWahl)));
  klapp.ontoggle = async () => {
    if (!klapp.open || laedt) return;
    laedt = true;
    const offen = [...ziel.querySelectorAll(".leer")];       // was beim letzten Mal nicht geklappt hat, ist wieder dabei
    await Promise.all([1, 2, 3, 4].map(async () => {
      for (let leer; klapp.open && (leer = offen.shift());){
        const canvas = document.createElement("canvas");
        try { vorschau(canvas, await ladeBild(capeBild(leer.parentElement.dataset.id))); leer.replaceWith(canvas); } catch (e){ console.warn(e); }
      }
    }));
    laedt = false;
  };
}
