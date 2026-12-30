// Minecraft-Figur in 3D (skinview3d) und die Cape-Auswahl. Wird von der Profilseite und der Konto-Seite benutzt.
import { icon } from "/icons.js";

export const capeBild = id => "/api/bild/" + id.replace(":", "/");
export async function holeSpieler(name){
  const a = await fetch("/api/spieler/" + encodeURIComponent(name)).catch(() => null), d = await a?.json().catch(() => null);
  if (a?.ok && d) return d;
  throw new Error(a?.status === 404 ? "Diesen Minecraft-Namen gibt es nicht." : d?.fehler || "Der Skin kann gerade nicht geladen werden.");
}

export async function holeCapes(id){
  const a = await fetch("/api/capes/" + id).catch(() => null), d = a?.ok && await a.json().catch(() => null);
  return d || { capes: [], fehlt: ["die Cape-Suche"] };
}

let bibliothek;
const ladeBibliothek = () => bibliothek ??= new Promise((fertig, fehler) => {
  const s = document.createElement("script");
  s.src = "/skinview3d/skinview3d.js"; s.onload = () => fertig(window.skinview3d); s.onerror = fehler;
  document.head.append(s);
});

export async function baueFigur(box){
  const { SkinViewer, IdleAnimation } = await ladeBibliothek();
  const canvas = document.createElement("canvas");
  canvas.setAttribute("role", "img"); canvas.setAttribute("aria-label", "Minecraft-Figur, drehbar");
  box.replaceChildren(canvas);
  const v = new SkinViewer({ canvas, width: box.clientWidth || 300, height: box.clientHeight || 360, zoom: .85 });
  v.controls.enableZoom = false; canvas.style.touchAction = "pan-y";     // Scrollen bleibt möglich
  if (!matchMedia("(prefers-reduced-motion:reduce)").matches){ v.autoRotate = true; v.autoRotateSpeed = .6; v.animation = new IdleAnimation(); }
  v.playerWrapper.rotation.y = .5;
  let auftrag = 0, skinAuftrag = 0;
  return {
    async skin(d){
      const nr = ++skinAuftrag, bild = await ladeBild(d.datei || "/api/bild/" + d.skin);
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

async function ladeBild(url){
  for (let versuch = 0; ; versuch++){
    const a = await fetch(url).catch(() => null);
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
// Vorderseite des Capes ausschneiden
function vorschau(canvas, original){
  const { bild, s } = format(original);
  canvas.width = Math.max(10, 10 * s); canvas.height = Math.max(16, 16 * s);
  canvas.getContext("2d").drawImage(bild, s, s, 10 * s, 16 * s, 0, 0, canvas.width, canvas.height);
}

// Zeigt alle Capes als Knöpfe. beiWahl(id) wird beim Anklicken aufgerufen, "" heißt ohne Cape.
export function zeigeCapes(ziel, daten, gewaehlt, beiWahl){
  const wahl = id => {
    for (const b of ziel.querySelectorAll("button")) b.setAttribute("aria-pressed", b.dataset.id === id);
    beiWahl(id);
  };
  const knopf = (id, bild, ...texte) => {
    const b = document.createElement("button");
    b.type = "button"; b.dataset.id = id; b.setAttribute("aria-pressed", id === gewaehlt); b.onclick = () => wahl(id);
    b.append(bild, ...texte.map(t => Object.assign(document.createElement("span"), { textContent: t })));
    return b;
  };
  const hinweis = t => Object.assign(document.createElement("p"), { className: "hinweis", textContent: t });
  const leer = Object.assign(document.createElement("span"), { className: "leer" }); leer.append(icon("kein"));
  ziel.replaceChildren(knopf("", leer, "Ohne Cape"));
  const offen = [];
  const capes = [...daten.capes];         // das gespeicherte Cape bleibt wählbar, auch wenn es niemand mehr meldet
  if (gewaehlt && !capes.some(c => c.id === gewaehlt)) capes.push({ id: gewaehlt, quelle: gewaehlt.startsWith("nrc:") ? "NoRisk Client" : "Dein Cape" });
  for (const c of capes){
    const canvas = document.createElement("canvas");
    offen.push([canvas, c.id]);
    ziel.append(knopf(c.id, canvas, c.quelle, c.aktuell ? "gerade an" : "früher"));
  }
  if (!capes.length && !daten.fehlt?.length) ziel.append(hinweis("Für diesen Account wurde kein Cape gefunden."));
  if (daten.fehlt?.length) ziel.append(hinweis("Gerade nicht erreichbar: " + daten.fehlt.join(" und ") + "."));
  (async () => {                          // nacheinander, damit die Cape-Dienste nicht bremsen
    for (const [canvas, id] of offen) try { vorschau(canvas, await ladeBild(capeBild(id))); }
      catch { canvas.closest("button").remove(); }        // Bild gibt es nicht mehr
  })();
}
