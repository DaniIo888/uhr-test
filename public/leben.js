// Alles, was auf der Blockwelt herumläuft: die Truthähne und der Skin der Seite. Sie fallen, wenn man unter ihnen abbaut,
// und man kann sie mit der Maus oder dem Finger hochheben und werfen.
// x: Mitte, y: Füße, beides in Bildpunkten. y zählt ab der Oberfläche, darüber ist es negativ.
import { bau } from "/blockwelt.js";
import { istFrei } from "/welt.js";
import { icon } from "/icons.js";
import { truthahn } from "/truthaehne.js";

const ruhig = matchMedia("(prefers-reduced-motion:reduce)"), handy = matchMedia("(max-width:760px)");
const zufall = (von, bis) => von + Math.random() * (bis - von), eins = liste => liste[Math.floor(Math.random() * liste.length)];
const FALL = 28, SPRUNG = 8.6;                       // in Blöcken je Sekunde
export const wesen = [];
let welt, ebene, gehalten = null, vorher = 0;

function neues(klasse, breit, hoch, werte){          // breit, hoch: Größe in Blöcken
  const element = bau("div", "wesen " + klasse); element.setAttribute("aria-hidden", "true"); ebene.append(element);
  const w = { element, breit, hoch, x: 0, y: 0, vx: 0, vy: 0, dreh: 0, vdreh: 0, richtung: 1, steht: false, liegt: 0, tut: "steht", rest: zufall(.5, 3), unten: 0, phase: 0, ...werte };
  wesen.push(w);
  return w;
}

// ---------- Bewegung ----------
const spalte = x => Math.floor(x / welt.block);
function bewege(w, dt){
  const B = welt.block, rand = B * .3;
  w.x = Math.max(rand, Math.min(welt.breite - rand, w.x));       // das Fenster kann schmaler geworden sein
  // Steckt es in einem Block (zum Beispiel, weil die Seite umgebaut wurde), geht es Block für Block nach oben
  const drin = Math.ceil(w.y / B - .01) - 1;
  if (welt.fest(spalte(w.x), drin)){ w.y = drin * B; w.vy = 0; }
  const x = Math.max(rand, Math.min(welt.breite - rand, w.x + w.vx * dt)), wand = Math.floor((w.y - 2) / B);
  if (x !== w.x + w.vx * dt || welt.fest(spalte(x + Math.sign(w.vx) * rand), wand)){
    if (w.tut !== "springt"){ w.vx = w.steht ? 0 : w.vx * -.4; w.stoesst = true; }      // beim Springen kommt er oben noch vorbei
  } else w.x = x;
  w.vy = Math.min(w.vy + FALL * B * dt, 22 * B);
  const y = w.y + w.vy * dt;
  if (w.vy < 0 && welt.fest(spalte(w.x), Math.floor((y - B * .9) / B))){ w.vy = 0; return; }        // Kopf angestoßen
  for (let r = Math.ceil(w.y / B - .01); r * B <= y; r++) if (welt.fest(spalte(w.x), r)) return lande(w, r * B);
  if (w.steht && w.vy > 0){ w.steht = false; w.tut = "faellt"; w.vx *= .3; w.partner = w.ziel = null; }
  if (!w.steht && w.tut === "faellt" && !w.geworfen) w.x += ((spalte(w.x) + .5) * B - w.x) * Math.min(1, 10 * dt);      // rutscht in die Mitte vom Loch
  w.y = y;
}
function lande(w, y){
  const hart = w.vy / welt.block;
  w.y = y; w.vy = 0;
  if (w.steht) return;
  w.steht = true; w.vx = 0; w.stoesst = false;
  if (w.tut === "springt"){ w.tut = "geht"; return; }
  if (hart > 9) welt.staub(w.x, w.y);
  w.dreh = ((w.dreh + 180) % 360 + 360) % 360 - 180; w.vdreh = 0;
  w.liegt = hart > 13 || Math.abs(w.dreh) > 60 ? 1.3 : 0;       // hart gelandet: kurz liegen bleiben
  if (w.liegt) w.dreh = w.dreh < 0 ? -90 : 90;
  w.geworfen = false; w.tut = "steht"; w.rest = zufall(.4, 1.2);
}

// ---------- Was es gerade tut ----------
// Schaut nach vorne: frei, springen oder umdrehen
function schaue(w){
  const B = welt.block, x = spalte(w.x + w.richtung * B * .55), r = Math.round(w.y / B), hier = spalte(w.x);
  const weiter = w.x + w.richtung * B * .55;
  if (x < 0 || x * B + B > welt.breite || weiter < w.von || weiter > w.bis) return "um";
  if (x === hier) return "frei";
  if (welt.fest(x, r - 1)) return !welt.fest(x, r - 2) && !welt.fest(hier, r - 2) ? "hoch" : "um";
  if (welt.fest(x, r) || welt.fest(x, r + 1)) return "frei";
  for (let i = 1; i <= 2; i++) if (welt.fest(x + w.richtung * i, r) && !welt.fest(x + w.richtung * i, r - 1)) return i;       // so breit ist das Loch
  return "um";
}
function gehe(w, tempo){
  const vorn = w.stoesst ? "um" : schaue(w), B = welt.block;
  w.stoesst = false;
  if (vorn === "um"){ w.richtung *= -1; w.vx = 0; w.tut = "steht"; w.rest = zufall(.3, 1); w.ziel = null; return; }
  w.vx = w.richtung * tempo * B;
  if (vorn === "frei") return;
  w.vy = -SPRUNG * B; w.steht = false; w.tut = "springt";
  w.vx = w.richtung * B * (vorn === "hoch" ? 2.2 : 1.9 + vorn * 1.75);
}
function denke(w, dt){
  if (w.liegt > 0){ w.liegt -= dt; if (w.liegt <= 0) w.dreh = 0; return; }
  w.dreh = 0;
  if (w.partner && w.partner.ziel !== w) w.partner = null;       // der Skin ist wieder weg
  if (ruhig.matches && !w.ziel && (w.tut === "steht" || w.tut === "geht")){ w.vx = 0; w.tut = "steht"; return; }
  w.unten = (w.fort ? w.fort() : w.y > welt.block * .5 && !w.brett) ? w.unten + dt : 0;
  if (w.unten > (w.heim ? 6 : 25)) return hinauf(w);
  w.rest -= dt;
  if (w.partner){ w.vx = 0; w.tut = "steht"; return; }          // wird gerade gefüttert
  if (w.tut === "geht"){ gehe(w, w.tempo); if (w.rest <= 0 && w.tut === "geht" && !w.ziel) w.tut = "steht", w.vx = 0, w.rest = zufall(1, 4); }
  else w.vx = 0;
  if (w.mehr) return w.mehr(w);
  if (w.rest <= 0 && w.tut === "steht"){ w.tut = "geht"; w.richtung = eins([-1, 1]); w.rest = zufall(1.5, 5); }
}
// Wer lange unten sitzt, kommt wie mit einer Enderperle wieder nach oben
function hinauf(w){
  welt.funken(w.x, w.y - welt.block * .7, ["#b06bff", "#6d2fc4", "#e0b8ff"]);
  if (w.heim) w.heim(); else stelle(w, Math.random());
  welt.funken(w.x, w.y - welt.block * .7, ["#b06bff", "#6d2fc4", "#e0b8ff"]);
}
function stelle(w, wo){                               // auf die Oberfläche, wo: 0 (links) bis 1 (rechts)
  const zahl = Math.floor(welt.breite / welt.block), start = Math.floor(wo * (zahl - 1));
  let s = start;
  for (let i = 0; i < zahl; i++){ const n = (start + i) % zahl; if (welt.fest(n, 0)){ s = n; break; } }
  Object.assign(w, { x: (s + .5) * welt.block, y: 0, vx: 0, vy: 0, unten: 0, steht: true, tut: "steht", rest: zufall(.5, 2), ziel: null, brett: null, von: undefined, bis: undefined });
}

function zeichne(w){
  const B = welt.block, winkel = w.dreh * Math.PI / 180, tiefer = Math.abs(Math.sin(winkel)) * (w.hoch - w.breit) * B / 2;      // liegt es, ist die Mitte tiefer
  w.element.style.width = w.bildBreit * B + "px"; w.element.style.height = w.bildHoch * B + "px";
  w.element.style.transform = `translate(${w.x - w.bildBreit * B / 2}px,${welt.oben + w.y - w.hoch * B / 2 - w.bildHoch * B / 2 + tiefer}px) rotate(${w.dreh}deg)`;
  w.male?.(w);
}
function schleife(jetzt){
  requestAnimationFrame(schleife);
  const dt = Math.min(.05, (jetzt - vorher) / 1000); vorher = jetzt;
  for (const w of wesen){
    w.phase += dt * (w.vx ? Math.abs(w.vx) / welt.block * 5 : 0);
    if (w === gehalten){
      w.dreh += (Math.max(-50, Math.min(50, -w.zug * .06)) - w.dreh) * Math.min(1, 8 * dt); w.zug *= 1 - Math.min(1, 6 * dt);
    } else {
      const mal = Math.ceil(Math.hypot(w.vx, w.vy) * dt / (welt.block * .4)) || 1;      // schnelles in kleinen Schritten, sonst fliegt es durch Blöcke
      for (let i = 0; i < mal; i++) bewege(w, dt / mal);
      if (w.steht) denke(w, dt); else w.dreh += w.vdreh * dt;
    }
    zeichne(w);
  }
}

// ---------- Hochheben und werfen ----------
function treffer(e){
  if (!istFrei(e) && !e.target.closest?.("#figur")) return null;       // hinter der großen Figur geht es auch
  const x = e.clientX + scrollX, y = e.clientY + scrollY - welt.oben, B = welt.block, mehr = e.pointerType === "touch" ? .25 : 0;
  return wesen.findLast(w => Math.abs(x - w.x) < (w.breit / 2 + mehr) * B && y < w.y + mehr * B && y > w.y - (w.hoch + mehr) * B);
}
function greifen(){
  const wurzel = document.documentElement;
  let spur = [], versatz, sperre = false, letzte = null;
  const folge = () => {
    if (!gehalten || !letzte) return;
    gehalten.x = Math.max(0, Math.min(welt.breite, letzte.clientX + scrollX + versatz[0]));
    gehalten.y = Math.min(welt.tief, letzte.clientY + scrollY - welt.oben + versatz[1]);
  };
  addEventListener("pointerdown", e => {
    sperre = false;
    const w = !gehalten && !e.button && e.isPrimary && treffer(e);
    if (!w) return;
    e.stopImmediatePropagation(); sperre = true; gehalten = w; letzte = e; spur = [[e.timeStamp, e.clientX, e.clientY + scrollY]];
    versatz = [w.x - e.clientX - scrollX, w.y - e.clientY - scrollY + welt.oben];
    Object.assign(w, { steht: false, tut: "gehalten", liegt: 0, vx: 0, vy: 0, vdreh: 0, dreh: 0, zug: 0, ziel: null, partner: null, brett: null, von: undefined, bis: undefined, unten: 0 });
    wurzel.classList.add("haelt");
  }, true);
  addEventListener("pointermove", e => {
    if (!gehalten){ if (e.pointerType !== "touch") wurzel.classList.toggle("greifbar", !e.buttons && !!treffer(e)); return; }
    if (!e.isPrimary) return;
    if (e.pointerType === "mouse" && !(e.buttons & 1)) return los(e);      // Loslassen außerhalb vom Fenster kommt nicht an
    gehalten.zug += e.clientX - letzte.clientX > 0 ? 60 : e.clientX < letzte.clientX ? -60 : 0;
    letzte = e; folge();
    spur.push([e.timeStamp, e.clientX, e.clientY + scrollY]); spur = spur.filter(s => e.timeStamp - s[0] < 110);
  }, true);
  addEventListener("scroll", folge, { passive: true });
  const los = e => {
    if (!gehalten || !e.isPrimary) return;
    setTimeout(() => { sperre = false; }, 60);
    const w = gehalten, B = welt.block, frisch = spur.filter(s => e.timeStamp - s[0] < 110), a = frisch[0], b = frisch.at(-1), t = a && (b[0] - a[0]) / 1000;
    const tempo = i => t > .01 ? Math.max(-26 * B, Math.min(26 * B, (b[i] - a[i]) / t)) : 0;
    gehalten = null; wurzel.classList.remove("haelt", "greifbar");
    w.vx = tempo(1); w.vy = tempo(2);
    w.geworfen = Math.hypot(w.vx, w.vy) > 2 * B; w.tut = "faellt"; w.vdreh = ruhig.matches || !w.geworfen ? 0 : Math.max(-720, Math.min(720, w.vx / B * 45));
  };
  addEventListener("pointerup", los, true); addEventListener("pointercancel", los, true);
  addEventListener("touchstart", e => { if (gehalten) e.preventDefault(); }, { passive: false });       // sonst scrollt die Seite mit
  // Wer etwas hochhebt, baut dabei nichts ab und startet kein Feuerwerk
  for (const art of ["mousedown", "click"]) addEventListener(art, e => { if (sperre){ e.preventDefault(); e.stopImmediatePropagation(); } }, true);
}

function herzen(w){
  for (let i = 0; i < 3; i++) setTimeout(() => {
    const h = bau("i", "herzchen", icon("herz")); h.style.left = w.x + zufall(-24, 24) + "px"; h.style.top = welt.oben + w.y - w.hoch * welt.block + "px";
    ebene.append(h); setTimeout(() => h.remove(), 1300);
  }, i * 280);
}

// blockwelt: das, was baueBlockwelt() zurückgibt
export function starteLeben(blockwelt){
  if (welt) return;
  welt = blockwelt; ebene = bau("div"); ebene.id = "leben"; document.body.append(ebene);
  greifen(); requestAnimationFrame(t => { vorher = t; schleife(t); });
}

// ---------- Truthähne ----------
function neuerTruthahn(augen, extra, klein = 1){
  const w = neues("", 1.3 * klein, 1.7 * klein, { art: "truthahn", bildBreit: 2.2 * klein, bildHoch: 1.98 * klein, tempo: zufall(.5, .8) });
  const tier = bau("div", "truthahn"); tier.innerHTML = truthahn(augen, extra); tier.style.setProperty("--d", -zufall(0, 4) + "s"); w.element.append(tier);
  w.male = () => {
    tier.classList.toggle("flattert", !w.steht);
    tier.style.rotate = w.steht && w.vx ? Math.sin(w.phase) * 6 + "deg" : ""; tier.style.scale = `${w.richtung} 1`;
  };
  return w;
}
// Bretter liegen genau im Raster der Blöcke auf dem Boden von eltern. Man kann sie abbauen wie Blöcke.
// wo(r): von welcher Spalte an und wie viele. Antwortet mit einer Funktion, die alle wieder hinlegt.
function legeBretter(eltern, wo, beiLage, beiAbbau = () => {}){
  let teile = [];
  const nimm = () => { for (const t of teile){ t.element.remove(); if (t.da) welt.nimmBrett(t.x, t.y); } };
  eltern.classList.add("mit-brett");
  function ausrichten(neu){
    const B = welt.block, alt = teile, r = eltern.getBoundingClientRect(), weg = i => !neu && alt[i] && !alt[i].da;
    nimm();
    if (!r.height) return;                            // Höhle ist noch zu
    const [von, zahl] = wo(r, B), y = Math.ceil((r.bottom + scrollY - welt.oben) / B);
    teile = Array.from({ length: zahl }, (_, i) => {
      const element = bau("div", "brett"), x = von + i, t = { element, x, y, da: !weg(i) };
      if (!t.da) return t;
      Object.assign(element.style, { left: x * B - r.left + "px", top: welt.oben + y * B - r.top - scrollY + "px", width: B + "px", height: B + "px" });
      eltern.append(element);
      welt.legeBrett(x, y, () => { t.da = false; element.remove(); welt.nimmBrett(x, y); beiAbbau(); });
      return t;
    });
    beiLage(von, zahl, y);
  }
  ausrichten();
  new ResizeObserver(() => requestAnimationFrame(() => requestAnimationFrame(() => ausrichten()))).observe(document.querySelector("main"));      // erst nach vermessen() in welt.js
  addEventListener("resize", () => ausrichten());
  return () => ausrichten(true);
}
// hoehlen: dort steht je einer unten auf einem Brett
export function zeigeTruthaehne(hoehlen){
  (handy.matches ? [["offen", "muetze", .1, .85], ["froh", "nichts", .92, .75]] : [["offen", "muetze", .5, 1], ["froh", "nichts", .96, .85], ["zu", "schal", .03, 1]])
    .forEach(([augen, extra, wo, klein]) => stelle(neuerTruthahn(augen, extra, klein), wo));
  const WO = handy.matches ? { worte: .86, capeHoehle: .16, modellHoehle: .84 } : { capeHoehle: .94, modellHoehle: .1 };      // 0: links, 1: rechts
  hoehlen.forEach((h, i) => {
    if (h.id === "worte" && !handy.matches) return;                            // nur am Handy unter der Erde
    const w = neuerTruthahn(...[["froh", "schal"], ["zu", "nichts"], ["offen", "muetze"]][i % 3], .9);
    w.brett = true; w.element.hidden = true; h.classList.add("mit-truthahn");
    legeBretter(h, (r, B) => [Math.round((r.left + r.width * WO[h.id]) / B) - 1, 2], (x, zahl, y) => {
      if (!w.brett) return;                           // schon weggelaufen
      Object.assign(w, { x: (x + 1) * welt.block, y: y * welt.block, vx: 0, vy: 0, steht: true, tut: "steht", von: x * welt.block, bis: (x + 2) * welt.block }); w.element.hidden = false;
    }, () => { w.brett = null; w.von = w.bis = undefined; });
  });
}

// ---------- Der Skin ----------
const EMOTES = { laptop: 5.8, winken: 2.2, ducken: 1.8, huepfen: 1.6, umsehen: 2.4 };
// baue(box): antwortet mit der Figur, siehe kleineFigur() in figur.js
export async function zeigeSkin(baue){
  const w = neues("skin", .75, 1.85, { bildBreit: 2.62, bildHoch: 2.62, tempo: 1.7 });
  w.element.hidden = true;
  let figur;
  try { figur = await baue(w.element); } catch (e){ wesen.splice(wesen.indexOf(w), 1); w.element.remove(); throw e; }
  const { skin } = figur.playerObject, koerper = figur.playerWrapper;
  figur.controls.enabled = false; figur.zoom = .8;
  // Laptop und Körner. Die Bausteine kommen aus der Figur selbst, so braucht es keine zweite 3D-Bibliothek
  const muster = skin.head.innerLayer, Netz = muster.constructor, Form = muster.geometry.constructor, Stoff = muster.material.constructor;
  const klotz = (ziel, farbe, [b, h, t], [x, y, z], leuchtet) => {
    const m = new Netz(new Form(b, h, t), new Stoff({ color: farbe, ...(leuchtet && { emissive: leuchtet }) }));
    m.position.set(x, y, z); ziel.add(m); return m;
  };
  const laptop = klotz(skin, "#9aa3b5", [9.5, .7, 6], [0, -8.4, 7.4]), deckel = klotz(laptop, "#9aa3b5", [9.5, 7, .6], [0, 3.4, 3.3]);
  klotz(laptop, "#2b303d", [8.2, .1, 3.4], [0, .4, -.6]); klotz(deckel, "#0f1a2b", [8.5, 6, .1], [0, .1, -.35], "#12304a");
  [[-1.4, 1.4, 3.6], [-.4, .5, 4.6], [-1.8, -.4, 2.6], [-.8, -1.3, 4]].forEach(([x, y, b], i) => klotz(deckel, "#7fe3ff", [b, .45, .1], [-x - .8, y, -.44], ["#7fe3ff", "#8be0a4", "#ffd66b"][i % 3]));
  deckel.rotation.x = .25;
  const korn = klotz(skin.rightArm, "#e2b84a", [1.2, 5, 1.2], [0, -10.5, 2]); klotz(korn, "#f3d675", [2.2, 2.4, 2.2], [0, 2.4, 0]); korn.rotation.x = 1.4;
  laptop.visible = korn.visible = false;

  const beginne = (tut, rest) => { w.tut = tut; w.rest = w.dauer = rest; w.vx = 0; };
  w.mehr = () => {
    if (w.ziel){                                      // auf dem Weg zum Truthahn
      const t = w.ziel, weit = t.x - w.x, B = welt.block;
      if (t === gehalten || !t.steht || Math.abs(t.y - w.y) > 2 || w.rest < -9){ w.ziel = null; return; }
      if (w.tut === "geht"){ w.richtung = Math.sign(weit) || 1; if (Math.abs(weit) < 2.4 * B) t.partner = w; if (Math.abs(weit) < 1.5 * B){ beginne("fuettert", 3.4); t.richtung = -w.richtung; setTimeout(() => t.partner === w && herzen(t), 1200); } }
      else if (w.tut === "fuettert" && w.rest <= 0){ t.partner = w.ziel = null; t.vy = -5 * B; t.steht = false; t.tut = "springt"; beginne("steht", 1); }
      return;
    }
    if (w.rest > 0 || w.tut === "geht") return;
    if (w.tut !== "steht") return beginne("steht", zufall(.4, 1.2));
    const nah = wesen.filter(t => t.art === "truthahn" && t.steht && !t.liegt && Math.abs(t.y - w.y) < 2);
    const wuerfel = Math.random();
    if (nah.length && wuerfel < .3){ w.ziel = eins(nah); w.tut = "geht"; w.richtung = Math.sign(w.ziel.x - w.x) || 1; w.rest = 0; }
    else if (wuerfel < .62){ const e = eins(["laptop", "laptop", "winken", "ducken", "huepfen", "umsehen"]); beginne(e, EMOTES[e]); }
    else { w.tut = "geht"; w.richtung = eins([-1, 1]); w.rest = zufall(2, 6); }
  };

  let blick = .4;
  w.male = () => {
    const { head, leftArm: links, rightArm: rechts, leftLeg: beinL, rightLeg: beinR } = skin, t = performance.now() / 1000, tut = w.tut;
    const sichtbar = welt.oben + w.y > scrollY - 200 && welt.oben + w.y < scrollY + innerHeight + 300;
    figur.renderPaused = !sichtbar;
    if (!sichtbar) return;
    if (figur.width !== w.element.clientWidth) figur.setSize(w.element.clientWidth, w.element.clientWidth);
    for (const teil of [head, links, rechts, beinL, beinR]) teil.rotation.set(0, 0, 0);
    skin.position.y = 8; skin.body.rotation.x = 0;
    links.rotation.z = .05; rechts.rotation.z = -.05;
    const seite = tut === "geht" || tut === "springt" || tut === "fuettert" ? w.richtung * 1.15 : tut === "laptop" ? w.richtung * .95 : w.richtung * .35;
    blick += (seite - blick) * .18; koerper.rotation.y = blick;
    laptop.visible = tut === "laptop"; korn.visible = tut === "fuettert" || (!!w.ziel && tut === "geht");
    if (w.liegt > 0) return;
    if (tut === "geht"){
      const s = Math.sin(w.phase) * .7;
      beinL.rotation.x = s; beinR.rotation.x = -s; links.rotation.x = -s * .8; rechts.rotation.x = korn.visible ? -.9 : s * .8;
    } else if (tut === "springt"){ beinL.rotation.x = -.6; beinR.rotation.x = .5; links.rotation.x = .7; rechts.rotation.x = -.7; }
    else if (tut === "faellt" || tut === "gehalten"){                            // rudert mit Armen und Beinen
      const r = ruhig.matches ? 0 : Math.sin(t * (tut === "faellt" ? 22 : 11));
      links.rotation.z = 2.3 + r * .5; rechts.rotation.z = -2.3 + r * .5; beinL.rotation.x = r * .6; beinR.rotation.x = -r * .6; beinL.rotation.z = .15; beinR.rotation.z = -.15;
    } else if (tut === "laptop"){
      const auf = Math.min(1, (w.dauer - w.rest) / .4, w.rest / .4), tippt = auf === 1;       // herausholen, 5 Sekunden tippen, wegstecken
      laptop.scale.setScalar(Math.max(.01, auf)); head.rotation.x = .38 * auf;
      links.rotation.x = -1.15 * auf + (tippt ? Math.sin(t * 23) * .1 : 0); rechts.rotation.x = -1.15 * auf + (tippt ? Math.sin(t * 19 + 1) * .1 : 0);
      links.rotation.z = -.2 * auf; rechts.rotation.z = .2 * auf;
    } else if (tut === "fuettert"){ rechts.rotation.x = -1.1 + Math.sin(t * 5) * .15; head.rotation.x = .3; }
    else if (tut === "winken"){ rechts.rotation.z = -2.6 + Math.sin(t * 9) * .35; }
    else if (tut === "ducken"){ if (Math.sin(t * 9) > 0){ skin.position.y = 6.5; skin.body.rotation.x = .3; beinL.rotation.x = beinR.rotation.x = -.25; head.rotation.x = .1; } }
    else if (tut === "huepfen"){ skin.position.y = 8 + Math.abs(Math.sin(t * 7)) * 4; links.rotation.z = 2.5; rechts.rotation.z = -2.5; }
    else if (!ruhig.matches){
      head.rotation.y = Math.sin(t * (tut === "umsehen" ? 2.6 : .7)) * (tut === "umsehen" ? .9 : .25);
      links.rotation.x = Math.sin(t * 1.6) * .05; rechts.rotation.x = -links.rotation.x;
    }
  };
  stelle(w, handy.matches ? .3 : .42); w.element.hidden = false;
  w.befiehl = tut => {                                // für die Knöpfe auf der Startseite
    if (w === gehalten || !w.steht || w.liegt > 0) return;
    const t = tut === "fuettern" && wesen.find(t => t.art === "truthahn" && t.steht && Math.abs(t.y - w.y) < 2);
    w.ziel = t || null;
    if (t) Object.assign(w, { tut: "geht", richtung: Math.sign(t.x - w.x) || 1, rest: 0 });
    else if (EMOTES[tut]) beginne(tut, EMOTES[tut]);
  };
  w.kleide = figur.kleide;
  return w;
}
// Vorführung auf der Startseite: Skin und Truthahn auf einem Boden aus Brettern
export async function zeigeVorfuehrung(eltern, baue){
  const w = await zeigeSkin(baue), t = neuerTruthahn("froh", "muetze", .9);
  let rand = null;
  const neu = legeBretter(eltern, (r, B) => { const x = Math.ceil(r.left / B); return [x, Math.floor(r.right / B) - x]; }, (x, zahl, y) => {
    const B = welt.block, vorher = String(rand); rand = [x * B, (x + zahl) * B, y * B];
    if (vorher !== String(rand)){ setze(w, .3); setze(t, .72); }
  });
  function setze(wer, wo){
    if (wer === gehalten) return;
    Object.assign(wer, { x: rand[0] + (rand[1] - rand[0]) * wo, y: rand[2], von: rand[0], bis: rand[1], vx: 0, vy: 0, steht: true, tut: "steht", rest: 1, unten: 0, ziel: null });
    wer.heim = () => { neu(); setze(wer, wo); };           // dabei wachsen die Bretter nach
    wer.fort = () => Math.abs(wer.y - rand[2]) > welt.block / 2 || wer.x < rand[0] || wer.x > rand[1];
  }
  return w;
}
