// Alles, was auf der Blockwelt herumläuft: die Truthähne und der Skin der Seite (laeufer.js). Sie fallen, wenn man unter ihnen abbaut,
// und man kann sie mit der Maus oder dem Finger hochheben und werfen. Uhr und Knöpfe sind für sie fest (siehe kisten), Texte nicht.
// x: Mitte, y: Füße, beides in Bildpunkten. y zählt ab der Oberfläche, darüber ist es negativ.
import { bau } from "/blockwelt.js";
import { istFrei } from "/welt.js";
import { icon } from "/icons.js";
import { truthahn } from "/truthaehne.js";

export const ruhig = matchMedia("(prefers-reduced-motion:reduce)"), handy = matchMedia("(max-width:760px)");
export const zufall = (von, bis) => von + Math.random() * (bis - von), eins = liste => liste[Math.floor(Math.random() * liste.length)];
export const FALL = 28, SPRUNG = 8.6;                       // in Blöcken je Sekunde
export const wesen = [];
export let welt, ebene, gehalten = null;
let vorher = 0;
export const nebenbei = new Set();                         // Generatoren, die neben den Wesen laufen (kanone.js), bekommen auch die vergangene Zeit

export function neues(klasse, breit, hoch, werte){          // breit, hoch: Größe in Blöcken
  const element = bau("div", "wesen " + klasse); element.setAttribute("aria-hidden", "true"); ebene.append(element);
  const w = { element, breit, hoch, x: 0, y: 0, vx: 0, vy: 0, dreh: 0, vdreh: 0, richtung: 1, steht: false, liegt: 0, tut: "steht", rest: zufall(.5, 3), unten: 0, phase: 0, ...werte };
  wesen.push(w);
  return w;
}

// ---------- Feste Dinge auf der Seite ----------
// Alles aus der Auswahl von starteLeben(): l, r, o, u sind links, rechts, oben und unten, o und u zählen wie y ab der Oberfläche.
// Eine Uhr besteht aus mehreren Streifen, damit man auch auf einer runden richtig steht.
export let kisten = [];
let auswahl = "", gemessen = 0;
const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
function streifen(bild){                              // [von, bis, oben, unten] in Pixeln des Bildes
  const { width: b, height: h } = bild, liste = [];
  probe.canvas.width = b; probe.canvas.height = h; probe.drawImage(bild, 0, 0);
  const d = probe.getImageData(0, 0, b, h).data, voll = (x, y) => d[(y * b + x) * 4 + 3] > 100;
  for (let x = 0; x < b; x++){
    let o = 0, u = h;
    while (o < h && !voll(x, o)) o++;
    if (o === h) continue;
    while (!voll(x, u - 1)) u--;
    const s = liste.at(-1);
    if (s && s[1] === x && s[2] === o && s[3] === u) s[1]++; else liste.push([x, x + 1, o, u]);
  }
  return liste;
}
// Alle festen Dinge, die gerade heil sind. dazu: noch mehr CSS-Auswahl
export const feste = dazu => { const wahl = [auswahl, dazu].filter(Boolean).join(); return wahl ? [...document.querySelectorAll(wahl)].filter(e => !e.classList.contains("kaputt")) : []; };
export function messe(){
  const neu = [], hier = scrollY - welt.oben;
  for (const element of feste()){
    const r = element.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    if (element instanceof HTMLCanvasElement){
      const mal = r.width / element.width;
      for (const s of streifen(element)) neu.push({ element, l: r.left + s[0] * mal, r: r.left + s[1] * mal, o: r.top + s[2] * mal + hier, u: r.top + s[3] * mal + hier });
      continue;
    }
    neu.push({ element, l: r.left, r: r.right, o: r.top + hier, u: r.bottom + hier });
  }
  kisten = neu;
}
const halb = w => Math.min(.3, w.breit * .3) * welt.block;       // halbe Breite beim Anstoßen
const ueber = (w, x) => k => x + halb(w) > k.l && x - halb(w) < k.r;
const trifft = (w, x, y) => w.geist ? [] : kisten.filter(k => ueber(w, x)(k) && y > k.o + 1 && y - w.hoch * welt.block < k.u - 1);
const hoechste = liste => liste.reduce((a, k) => a && a.o <= k.o ? a : k, null);
// Worauf man bei x steht, wenn man von y aus höchstens eine kleine Stufe steigt
const stufe = (w, x, y = w.y) => hoechste(kisten.filter(k => ueber(w, x)(k) && Math.abs(k.o - y) < .6 * welt.block));
// Wo man landet, wenn man bei x von y herunterfällt. ohne: dieses Element zählt nicht, true: nur Blöcke zählen
export function landung(w, x, y, ohne){
  let r = Math.ceil(y / welt.block - .01);
  while (!welt.fest(spalte(x), r)) r++;
  return hoechste([{ o: r * welt.block }, ...kisten.filter(k => ohne !== true && k.element !== ohne && k.o >= y - 1 && ueber(w, x)(k))]).o;
}

// ---------- Bewegung ----------
export const spalte = x => Math.floor(x / welt.block);
function bewege(w, dt){
  const B = welt.block, rand = B * .3;
  w.x = Math.max(rand, Math.min(welt.breite - rand, w.x));       // das Fenster kann schmaler geworden sein
  // Steckt es in einem Block (zum Beispiel, weil die Seite umgebaut wurde), geht es Block für Block nach oben
  const drin = Math.ceil(w.y / B - .01) - 1;
  if (welt.fest(spalte(w.x), drin)){ w.y = drin * B; w.vy = 0; }
  for (let i = 0; i < 9; i++){                                    // in einer Kiste losgelassen: oben drauf
    const k = hoechste(trifft(w, w.x, w.y));
    if (!k) break;
    w.y = k.o; w.vy = 0;
  }
  const x = Math.max(rand, Math.min(welt.breite - rand, w.x + w.vx * dt)), wand = Math.floor((w.y - 2) / B);
  const vorn = hoechste(trifft(w, x, w.y)), hinauf = vorn && w.steht && w.y - vorn.o < .6 * B && !trifft(w, x, vorn.o).length;      // kleine Stufe
  if (x !== w.x + w.vx * dt || (vorn && !hinauf) || welt.fest(spalte(x + Math.sign(w.vx) * rand), wand)){
    if (w.tut !== "springt"){ w.vx = w.steht ? 0 : w.vx * -.4; w.stoesst = true; }      // beim Springen kommt er oben noch vorbei
  } else {
    w.x = x;
    if (w.steht && (w.auf || hinauf)) w.y = stufe(w, x)?.o ?? w.y;
  }
  w.vy = Math.min(w.vy + FALL * B * dt, 22 * B);
  const y = w.y + w.vy * dt;
  if (w.vy < 0 && welt.fest(spalte(w.x), Math.floor((y - B * .9) / B))){ w.vy = 0; return; }        // Kopf angestoßen
  if (w.vy < 0 && trifft(w, w.x, y).length){ w.vy = 0; return; }
  const k = w.vy >= 0 && !w.geist && hoechste(kisten.filter(k => k.o >= w.y - 1 && k.o <= y && ueber(w, w.x)(k)));
  for (let r = Math.ceil(w.y / B - .01); r * B <= y; r++) if (welt.fest(spalte(w.x), r) && !(k && k.o < r * B)) return lande(w, r * B, null);
  if (k) return lande(w, k.o, k);
  if (w.steht && w.vy > 0){ w.steht = false; w.tut = "faellt"; w.vx *= .3; w.partner = w.ziel = null; }
  if (!w.steht && w.tut === "faellt" && !w.geworfen && w.y > -1) w.x += ((spalte(w.x) + .5) * B - w.x) * Math.min(1, 10 * dt);      // rutscht in die Mitte vom Loch
  w.y = y;
}
function lande(w, y, auf){
  const hart = w.vy / welt.block;
  w.y = y; w.vy = 0; w.auf = auf;                               // auf: die Kiste unter den Füßen, sonst ist es ein Block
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
  if (w.auf) return stufe(w, weiter) || (welt.fest(x, r) && Math.abs(r * B - w.y) < .6 * B) ? "frei" : "kante";
  if (x === hier) return "frei";
  if (welt.fest(x, r - 1)) return !welt.fest(x, r - 2) && !welt.fest(hier, r - 2) ? "hoch" : "um";
  if (welt.fest(x, r) || welt.fest(x, r + 1)) return "frei";
  for (let i = 1; i <= 2; i++) if (welt.fest(x + w.richtung * i, r) && !welt.fest(x + w.richtung * i, r - 1)) return i;       // so breit ist das Loch
  return "um";
}
export function gehe(w, tempo){
  const B = welt.block;
  let vorn = w.stoesst ? "um" : schaue(w);
  w.stoesst = false;
  if (vorn === "kante" && !(w.art === "truthahn" && Math.random() < .8)) vorn = "um";      // Truthähne flattern auch mal herunter
  if (vorn === "um"){ w.richtung *= -1; w.vx = 0; w.tut = "steht"; w.rest = zufall(.3, 1); w.ziel = null; return; }
  w.vx = w.richtung * tempo * B;
  if (vorn === "frei") return;
  w.vy = -SPRUNG * B; w.steht = false; w.tut = "springt";
  w.vx = w.richtung * B * (vorn === "hoch" || vorn === "kante" ? 2.2 : 1.9 + vorn * 1.75);
}
function denke(w, dt){
  if (w.liegt > 0){ w.liegt -= dt; if (w.liegt <= 0) w.dreh = 0; return; }
  w.dreh = 0;
  if (w.partner && w.partner.ziel !== w) w.partner = null;       // der Skin ist wieder weg
  if (ruhig.matches && !w.ziel && !w.wunsch && !w.schaden && (w.tut === "steht" || w.tut === "geht")){ w.vx = 0; w.tut = "steht"; return; }
  w.unten = (w.fort ? w.fort() : w.y > welt.block * .5 && !w.brett) ? w.unten + dt : 0;
  if (w.unten > (w.heim ? 6 : 25)) return hinauf(w);
  w.rest -= dt;
  if (w.partner){ w.vx = 0; w.tut = "steht"; return; }          // wird gerade gefüttert
  if (w.tut === "geht"){ gehe(w, w.tempo); if (w.rest <= 0 && w.tut === "geht" && !w.ziel) w.tut = "steht", w.vx = 0, w.rest = zufall(1, 4); }
  else w.vx = 0;
  if (w.mehr) return w.mehr(w);
  if (w.rest <= 0 && w.tut === "steht"){ w.tut = "geht"; w.richtung = w.auf ? (w.x * 2 < w.auf.l + w.auf.r ? -1 : 1) : eins([-1, 1]); w.rest = zufall(1.5, 5); }      // von oben zum nächsten Rand
}
// Wer lange unten sitzt, kommt wie mit einer Enderperle wieder nach oben
function hinauf(w){
  welt.funken(w.x, w.y - welt.block * .7, ["#b06bff", "#6d2fc4", "#e0b8ff"]);
  if (w.heim) w.heim(); else stelle(w, Math.random());
  welt.funken(w.x, w.y - welt.block * .7, ["#b06bff", "#6d2fc4", "#e0b8ff"]);
}
export function stelle(w, wo){                               // auf die Oberfläche, wo: 0 (links) bis 1 (rechts)
  const zahl = Math.floor(welt.breite / welt.block), start = Math.floor(wo * (zahl - 1));
  let s = start;
  for (let i = 0; i < zahl; i++){ const n = (start + i) % zahl; if (welt.fest(n, 0)){ s = n; break; } }
  Object.assign(w, { x: (s + .5) * welt.block, y: 0, vx: 0, vy: 0, unten: 0, steht: true, auf: null, tut: "steht", rest: zufall(.5, 2), ziel: null, brett: null, von: undefined, bis: undefined });
}

// Längere Auftritte wie das Hochbauen (laeufer.js) sind Generatoren: Sie bekommen bei jedem Bild die vergangene Zeit.
// Solange sie w.schwebt setzen, bewegen sie die Figur selbst. Wird man gestört, räumen sie in ihrem finally auf.
export function unterbrich(w){
  const a = w.ablauf; w.ablauf = null; a?.return();
  w.schwebt = w.geist = false;
}
function fuehreAuf(w, dt){
  if (w.liegt > 0 || (!w.schwebt && !w.steht && w.tut === "faellt")) return unterbrich(w);
  if (w.ablauf.next(dt).done){ w.ablauf = null; w.schwebt = w.geist = false; if (w.steht) Object.assign(w, { tut: "steht", vx: 0, dreh: 0, rest: zufall(.5, 1.5) }); }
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
  if (jetzt - gemessen > 400){ gemessen = jetzt; messe(); }      // Uhr und Fenster können sich ändern
  for (const g of nebenbei) if (g.next(dt).done) nebenbei.delete(g);
  for (const w of wesen){
    w.phase += dt * (w.vx ? Math.abs(w.vx) / welt.block * 5 : 0);
    if (w === gehalten){
      w.dreh += (Math.max(-50, Math.min(50, -w.zug * .06)) - w.dreh) * Math.min(1, 8 * dt); w.zug *= 1 - Math.min(1, 6 * dt);
    } else {
      if (w.ablauf) fuehreAuf(w, dt);
      const mal = w.schwebt ? 0 : Math.ceil(Math.hypot(w.vx, w.vy) * dt / (welt.block * .4)) || 1;      // schnelles in kleinen Schritten, sonst fliegt es durch Blöcke
      for (let i = 0; i < mal; i++) bewege(w, dt / mal);
      if (w.schwebt || (w.ablauf && w.steht)); else if (w.steht) denke(w, dt); else w.dreh += w.vdreh * dt;
    }
    zeichne(w);
  }
}

// ---------- Hochheben und werfen ----------
function treffer(e){
  if (!istFrei(e)) return null;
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
    unterbrich(w);
    e.stopImmediatePropagation(); sperre = true; gehalten = w; letzte = e; spur = [[e.timeStamp, e.clientX, e.clientY + scrollY]];
    versatz = [w.x - e.clientX - scrollX, w.y - e.clientY - scrollY + welt.oben];
    Object.assign(w, { steht: false, auf: null, tut: "gehalten", liegt: 0, vx: 0, vy: 0, vdreh: 0, dreh: 0, zug: 0, ziel: null, partner: null, brett: null, von: undefined, bis: undefined, unten: 0 });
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
    if (w.geworfen) w.beiWurf?.();
  };
  addEventListener("pointerup", los, true); addEventListener("pointercancel", los, true);
  addEventListener("touchstart", e => { if (gehalten) e.preventDefault(); }, { passive: false });       // sonst scrollt die Seite mit
  // Wer etwas hochhebt, baut dabei nichts ab und startet kein Feuerwerk
  for (const art of ["mousedown", "click"]) addEventListener(art, e => { if (sperre){ e.preventDefault(); e.stopImmediatePropagation(); } }, true);
}

// Kleine Zeichen, die über dem Kopf aufsteigen, zum Beispiel Herzen
export function steige(w, name, farbe, zahl = 3){
  for (let i = 0; i < zahl; i++) setTimeout(() => {
    const h = bau("i", "herzchen", icon(name)); h.style.color = farbe; h.style.left = w.x + zufall(-24, 24) + "px"; h.style.top = welt.oben + w.y - w.hoch * welt.block + "px";
    ebene.append(h); setTimeout(() => h.remove(), 1300);
  }, i * 280);
}

// blockwelt: das, was baueBlockwelt() zurückgibt. fest: CSS-Auswahl für alles auf der Seite, worauf man stehen kann
export function starteLeben(blockwelt, fest = ""){
  if (welt) return;
  auswahl = fest;
  welt = blockwelt; ebene = bau("div"); ebene.id = "leben"; document.body.append(ebene);
  greifen(); requestAnimationFrame(t => { vorher = t; schleife(t); });
}

// ---------- Truthähne ----------
export function neuerTruthahn(augen, extra, klein = 1){
  const w = neues("", 1.3 * klein, 1.7 * klein, { art: "truthahn", bildBreit: 2.2 * klein, bildHoch: 1.98 * klein, tempo: zufall(.5, .8) });
  const tier = bau("div", "truthahn"); tier.innerHTML = truthahn(augen, extra); tier.style.setProperty("--d", -zufall(0, 4) + "s"); w.element.append(tier);
  w.male = () => {
    tier.classList.toggle("flattert", !w.steht); tier.classList.toggle("verzaubert", w.glanz > performance.now());
    tier.style.rotate = w.steht && w.vx ? Math.sin(w.phase) * 6 + "deg" : ""; tier.style.scale = `${w.richtung} 1`;
  };
  return w;
}
// Bretter liegen genau im Raster der Blöcke auf dem Boden von eltern. Man kann sie abbauen wie Blöcke.
// wo(r): von welcher Spalte an und wie viele. Antwortet mit einer Funktion, die alle wieder hinlegt.
export function legeBretter(eltern, wo, beiLage, beiAbbau = () => {}){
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
