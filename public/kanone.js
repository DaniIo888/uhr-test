// Orbital Strike Cannon: TNT vom Himmel oder ein Krater bis ganz unten. Blöcke, Uhr und Links bleiben kaputt, bis man neu lädt oder in der Leiste
// auf den Knopf zum Wiederherstellen drückt. Nur die Uhr baut der Skin selbst wieder auf (reparieren() in laeufer.js).
// Kaputte Links sind nur unsichtbar: Mit der Tastatur kommt man weiter hin.
import { bau } from "/blockwelt.js";
import { rahmen } from "/welt.js";
import { wesen, gaeste, welt, gehalten, ruhig, zufall, eins, landung, spalte, messe, feste, nebenbei, schleudere, verletze, schrei, allesHeil } from "/leben.js";
import { ton } from "/sounds.js";

const blatt = new Image(); blatt.src = "/figuren/gegenstaende.png";
const RAUCH = ["#ffffff", "#e4e4e4", "#bdbdbd", "#8a8a8a"], GLUT = ["#fff6c9", "#ffd66b", "#ff9a2e"];
const HOLZ = ["#a27c4d", "#7d5c36", "#b98f5b"], STEIN = ["#747a88", "#5b606d", "#8d93a1"];
let tnt = [], wolken = [], brocken = [], schnur = null, blitz = 0, spielt = false;

// ---------- Zeichnen ----------
// Alles auf einer Zeichenfläche über dem Fenster, die Stellen zählen wie bei den Wesen. Sie ist nur da, solange etwas passiert
function* buehne(){
  const c = bau("canvas", "schlag").getContext("2d"), leer = () => !tnt.length && !wolken.length && !brocken.length && !schnur && blitz <= 0;
  c.canvas.setAttribute("aria-hidden", "true"); document.body.append(c.canvas);
  for (let ruhe = 0; ruhe < 3;){                        // nicht zwischen zwei Teilen abbauen
    const dt = yield, S = welt.block / 16, b = Math.ceil(innerWidth / S), h = Math.ceil(innerHeight / S);
    ruhe = leer() ? ruhe + 1 : 0;
    if (c.canvas.width !== b || c.canvas.height !== h){ c.canvas.width = b; c.canvas.height = h; }
    c.canvas.style.width = b * S + "px"; c.canvas.style.height = h * S + "px";
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, b, h); c.imageSmoothingEnabled = false;
    const X = x => Math.round((x - scrollX) / S), Y = y => Math.round((y + welt.oben - scrollY) / S);
    if (blitz > 0){ c.globalAlpha = Math.min(.45, blitz); c.fillStyle = "#fff"; c.fillRect(0, 0, b, h); c.globalAlpha = 1; blitz -= dt; }
    if (schnur) maleSchnur(c, X, Y, S);
    brocken = brocken.filter(t => (t.leben -= dt) > 0);
    for (const t of brocken){
      t.vy += 26 * welt.block * dt; t.x += t.vx * dt; t.y += t.vy * dt; t.dreh += t.vdreh * dt;
      c.setTransform(Math.cos(t.dreh), Math.sin(t.dreh), -Math.sin(t.dreh), Math.cos(t.dreh), X(t.x), Y(t.y)); c.globalAlpha = Math.min(1, t.leben * 3);
      if (t.bild) c.drawImage(t.bild, ...t.teil, -t.b / S / 2, -t.h / S / 2, t.b / S, t.h / S); else { c.fillStyle = t.farbe; c.fillRect(-t.b / S / 2, -t.h / S / 2, t.b / S, t.h / S); }
    }
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1;
    for (const t of tnt) if (!(t.warte > 0)){
      const g = t.liegt && t.lunte < .2 && !ruhig.matches ? 20 : 16, x = X(t.x) - g / 2, y = Y(t.y) - g;      // kurz vor dem Knall bläht es sich auf
      if (blatt.naturalWidth) c.drawImage(blatt, 160, 0, 16, 16, x, y, g, g);
      if (!ruhig.matches && (t.alter * 2 + t.takt * .15) % 1 < .5){ c.globalAlpha = .55; c.fillStyle = "#fff"; c.fillRect(x, y, g, g); c.globalAlpha = 1; }
    }
    wolken = wolken.filter(t => (t.alter += dt) < t.dauer);
    for (const t of wolken) if (t.alter > 0){
      const a = t.alter / t.dauer, g = Math.max(1, Math.round(t.gross * (a < .25 ? .5 + a * 2 : 1.1 - .7 * a)));
      t.x += t.vx * dt; t.y += t.vy * dt; t.vx *= 1 - 3 * dt; t.vy *= 1 - 3 * dt;
      c.globalAlpha = a < .6 ? .95 : (1 - a) * 2.3; c.fillStyle = t.farbe; c.fillRect(X(t.x) - (g >> 1), Y(t.y) - (g >> 1), g, g);
    }
    c.globalAlpha = 1;
  }
  c.canvas.remove(); spielt = false; blitz = 0;
}
function zeige(){ if (!spielt){ spielt = true; const g = buehne(); g.next(); nebenbei.add(g); } }
// Die Angelschnur mit dem Schwimmer. s: von x0, y0 nach x, y oder null
export function setzeSchnur(s){ schnur = s; if (s) zeige(); }
function maleSchnur(c, X, Y){
  const a = X(schnur.x0), b = Y(schnur.y0), x = X(schnur.x), y = Y(schnur.y), n = Math.max(Math.abs(x - a), Math.abs(y - b), 1), hang = schnur.hang ?? 0;
  c.fillStyle = "#e9ecf5";
  for (let i = 0; i <= n; i++){ const t = i / n; c.fillRect(Math.round(a + (x - a) * t), Math.round(b + (y - b) * t + 4 * hang * t * (1 - t)), 1, 1); }
  if (blatt.naturalWidth) c.drawImage(blatt, 147, 1, 8, 13, x - 4, y - 2, 8, 13);
}

// ---------- Zielen ----------
const lageVon = e => { const r = rahmen(e), hier = scrollY - welt.oben; return { e, l: r.left, r: r.right, o: r.top + hier, u: r.bottom + hier }; };
export const lagen = liste => liste.filter(e => e.isConnected).map(lageVon).filter(k => k.r > k.l && k.u > k.o);
// Uhr, Datum und Links. Die Knöpfe auf der Startseite bleiben heil, die braucht man noch
const ziele = () => lagen(feste("[data-sprengbar]").filter(e => e.localName !== "button"));
// Davon alles, was man gerade sieht
function sichtbare(){
  const o = scrollY - welt.oben, u = o + innerHeight;
  return ziele().filter(k => k.u > o && k.o < u && k.r > 0 && k.l < welt.breite);
}
// Sucht sich aus, was es trifft: nuke ist ein großer Teppich aus Ringen, stab bohrt sich an einer Stelle nach unten, krater (in 3 von 10 Fällen) geht bis ganz unten
export function zielpunkt(w, art = Math.random() < .3 ? "krater" : eins(["nuke", "stab"])){
  const B = welt.block, da = sichtbare(), l = Math.min(...da.map(k => k.l)), r = Math.max(...da.map(k => k.r));
  let x = w ? w.x + w.richtung * 5 * B : welt.breite / 2, weit = 7 * B;
  if (da.length && art === "nuke"){ x = (l + r) / 2; weit = Math.max(6 * B, Math.min(14 * B, (r - l) / 2 + B)); }
  if (da.length && art !== "nuke"){ const uhr = da.filter(k => k.e instanceof HTMLCanvasElement), k = eins(uhr.length && Math.random() < .6 ? uhr : da); x = (k.l + k.r) / 2; }
  x = Math.max(B, Math.min(welt.breite - B, x));
  return { art, x, weit, y: landung(w, x, (w?.flicke ? w.boden : Math.min(w?.y ?? 0, 0)) - 1, !w?.flicke && !(w?.y > 1)) };
}

// ---------- Einschlag ----------
const LUNTE = 2, TIEF = 5;                             // Sekunden bis zum Knall, halbe Breite vom Krater in Blöcken
let aktiv = null;                                      // der letzte Einschlag: { schaden, g }
export const beschaedigt = () => !!aktiv;               // seit dem letzten Wiederherstellen hat es gekracht
// Der Skin war beim Einschlag noch nicht geladen: Jetzt kümmert er sich darum
export const uebernimm = w => { if (aktiv){ w.schaden = aktiv.schaden; w.zerstoert = true; } };
export const laeuft = () => !!aktiv && !aktiv.schaden.bereit;
// Der Knopf in der Leiste: Ist der Skin da, holt er die Angel raus, sonst kommt der Einschlag von allein
export function orbital(){
  if (laeuft()) return;
  const w = wesen.find(w => w.loese);
  if (w) w.loese(); else feuere(null, zielpunkt(null));
}
// Antwortet mit dem Schaden. dinge: was kaputt ist (Uhr, Datum, Links). bereit: Es ist vorbei. Die Blöcke bleiben weg. schone: Das TNT fällt an Uhr und Links vorbei, sie bleiben heil
export function feuere(w, { art, x, weit, schone = false }){
  const B = welt.block, oben = scrollY - welt.oben, schaden = { dinge: [...(w?.schaden?.dinge ?? [])], bereit: false, schone, demo: !!w?.flicke, boden: w?.boden ?? 0 };
  const ab = schaden.demo ? w.boden - 7.5 * B : -Infinity;      // in der Höhle auf der Startseite trifft es erst dort etwas
  if (w){ w.schaden = schaden; w.zerstoert = true; }
  if (art === "nuke") for (let ring = 0; ring < 6; ring++) for (let i = 0, n = ring ? 3 + ring * 4 : 1; i < n; i++){
    const winkel = (i + ring * .37) / n * 2 * Math.PI;
    tnt.push({ mitte: x, x, y: oben - B * zufall(.2, 1), ab, weit: Math.cos(winkel) * ring / 5 * weit, warte: ring * .13 + Math.sin(winkel) * .05 + .05, vy: 9 * B, kraft: zufall(2, 2.7), lunte: LUNTE });
  } else if (art === "stab") for (let i = 0; i < 18; i++) tnt.push({ mitte: x, x, y: oben - B * .2, ab, weit: zufall(-.35, .35) * B, warte: i * .09, vy: 16 * B, kraft: i < 2 ? 2.4 : 1.4, lunte: LUNTE + i * .1 });      // eins nach dem anderen, so bohrt es sich hinunter
  for (const t of tnt) Object.assign(t, { alter: 0, takt: Math.random(), breit: 1 });
  if (art === "nuke" && !ruhig.matches) blitz = .25;
  zeige();
  const g = (art === "krater" ? krater(schaden, x) : falle(schaden)); aktiv = { schaden, g }; g.next(); nebenbei.add(g);
  return schaden;
}
const beben = an => document.documentElement.classList.toggle("bebt", an && !ruhig.matches);
// Das TNT fällt, bleibt liegen, blinkt und geht zwei Sekunden später hoch
function* falle(schaden){
  const B = welt.block;
  try {
    while (tnt.length){
      const dt = yield;
      if (B !== welt.block){ tnt = []; break; }          // das Fenster hat sich geändert
      let kaputt = false, datum = !schaden.schone && ziele().find(k => k.e.id === "datum");
      for (const t of [...tnt]){
        if ((t.warte -= dt) > 0) continue;
        t.alter += dt; t.vy = Math.min(30 * B, t.vy + 22 * B * dt);
        if (!t.liegt) t.x = Math.max(.5 * B, Math.min(welt.breite - .5 * B, t.mitte + t.weit * Math.min(1, 1.15 * Math.sin(Math.min(1.571, t.alter * 2.6)))));
        const y = t.y + t.vy * dt, grund = y < t.ab ? Infinity : landung(t, t.x, Math.max(t.y, t.ab), schaden.schone);
        if (datum && t.x > datum.l && t.x < datum.r && t.y < datum.u && y > datum.o){ zerbrich(datum); schaden.dinge.push(datum.e); datum = null; }       // es ist nicht fest, das TNT fällt durch
        if (t.liegt && (t.lunte -= dt) <= 0){ tnt.splice(tnt.indexOf(t), 1); beben(true); kaputt = knall(t.x, t.y + .3 * B, t.kraft, schaden) || kaputt; continue; }
        if (y < grund){
          t.y = y;
          if (!t.liegt && y > scrollY - welt.oben + innerHeight + 6 * B) tnt.splice(tnt.indexOf(t), 1);      // weit unter dem Fenster sieht es keiner mehr
          continue;
        }
        t.y = grund; t.vy = 0;
        if (!t.liegt){ t.liegt = true; welt.klang("tnt-landung", t.x, t.y, { laut: .7 }); welt.klang("lunte", t.x, t.y, { laut: .5, abstand: .3 }); }
      }
      if (kaputt) messe();                              // was weg ist, hält das nächste TNT nicht mehr auf
    }
    for (let zeit = 0; zeit < 1.4;) zeit += yield;
  } finally { beben(false); schaden.bereit = true; }
}
// Ohne TNT: zwei Sekunden Stille, dann ein Loch bis zum Grundgestein
function* krater(schaden, x){
  const B = welt.block, R = TIEF * B;
  x = welt.breite > 2 * R ? Math.max(R, Math.min(welt.breite - R, x)) : welt.breite / 2;
  const s = Math.round(x / B), mitte = s * B, von = Math.round(schaden.boden / B), unten = Math.ceil(welt.tief / B), sicht = scrollY - welt.oben;
  try {
    welt.klang("lade", mitte, sicht + innerHeight / 2);
    for (let zeit = 0; zeit < LUNTE;) zeit += yield;
    if (!ruhig.matches) blitz = .45;
    zeige();                                            // die Zeichenfläche hat sich in der Stille abgebaut
    beben(true); welt.klang("tief", mitte, sicht + innerHeight / 2);
    for (const k of ziele()) if (k.l < mitte + R && k.r > mitte - R && k.u > sicht - 2 * B && (!schaden.demo || k.u > schaden.boden - 9 * B)){ zerbrich(k); schaden.dinge.push(k.e); }
    messe(); stosse(mitte, von * B, R, 9);
    for (let r = von, bis = von; r < unten;){
      bis += 75 * (yield);
      if (B !== welt.block) break;
      for (; r < Math.min(unten, bis); r++){
        const l = s - TIEF - (r > von && Math.random() < .3), n = s + TIEF + (r > von && Math.random() < .3);      // der Rand ist ein bisschen zackig
        for (let i = l; i < n; i++) sprenge(i, r, schaden, true);
        if (r % 2 === 0) rauche(mitte + zufall(-.7, .7) * R, (r + .5) * B, 2.6 * B, 8);
        if (r % 4 === 0) welt.klang("explosion", mitte, r * B, { hoch: zufall(.6, .95), laut: .7, abstand: .05 }); else if (r % 4 === 2) welt.klang("brocken", mitte, r * B, { laut: .8, abstand: .1 });
      }
    }
    for (let zeit = 0; zeit < .5;) zeit += yield;
    beben(false);
    for (let zeit = 0; zeit < 1.2;) zeit += yield;
  } finally { beben(false); schaden.bereit = true; }
}
// Ein Block weg, in der Vorführung auf der Startseite auch die Bretter
const sprenge = (i, j, schaden, alles) => welt.sprenge(i, j, alles) || (welt.istBrett(i, j) && welt.grabe(i, j));
function knall(x, y, kraft, schaden){
  const B = welt.block, r = kraft * B, s = spalte(x), z = Math.floor(y / B), n = Math.ceil(kraft);
  welt.klang("explosion", x, y, { hoch: zufall(.85, 1.1), laut: .85, abstand: .07 }); welt.klang("brocken", x, y, { laut: .9, abstand: .18 });
  for (let j = z - n; j <= z + n; j++) for (let i = s - n; i <= s + n; i++) if (Math.hypot((i + .5) * B - x, (j + .5) * B - y) <= r * zufall(.85, 1.05)) sprenge(i, j, schaden);
  let kaputt = false;
  for (const k of schaden.schone ? [] : ziele()) if (Math.hypot(Math.max(k.l - x, 0, x - k.r), Math.max(k.o - y, 0, y - k.u)) < r * .75){ zerbrich(k); schaden.dinge.push(k.e); kaputt = true; }
  stosse(x, y, r, 6); rauche(x, y, r, 11);
  return kaputt;
}
// Die Druckwelle schleudert alle weg, auch Gäste. Je näher, desto weiter fliegen sie und desto mehr Herzen kostet es. herzen: genau in der Mitte, Truthähne verlieren nur halb so viele
function stosse(x, y, r, herzen){
  const B = welt.block, jetzt = performance.now();
  for (const t of [...wesen, ...gaeste]){
    const dx = t.x - x, dy = t.y - t.hoch * B / 2 - y, fern = Math.hypot(dx, dy) || 1, nah = 1 - fern / (r + 2 * B);
    if (nah <= 0 || t === gehalten || t.geschuetzt || t.element.hidden || t.flog > jetzt) continue;
    t.flog = jetzt + 250;                              // der nächste Knall wirft ihn gleich noch einmal herum
    const tempo = (9 + 12 * nah) * B, d = Math.sign(dx) || eins([-1, 1]), grenze = v => Math.max(-20 * B, Math.min(20 * B, v));
    if (!(t.verschont > jetzt)) schrei(t, .6);
    verletze(t, Math.max(1, herzen * nah * (t.art ? .5 : 1)));
    schleudere(t, grenze(t.vx * .4 + d * tempo * Math.max(.3, Math.abs(dx / fern)) * zufall(.5, .9)), grenze(-tempo * (.75 + .25 * Math.max(0, -dy / fern)) * zufall(.8, 1.1)), d * zufall(250, 620));
  }
}
function rauche(x, y, r, zahl){
  if (ruhig.matches) return;
  for (let i = 0; i < zahl && wolken.length < 420; i++){
    const w = Math.random() * 2 * Math.PI, v = Math.random() * r;
    wolken.push({ x: x + Math.cos(w) * v * .5, y: y + Math.sin(w) * v * .5, vx: Math.cos(w) * v * 2, vy: Math.sin(w) * v * 2 - welt.block, alter: -Math.random() * .08, dauer: zufall(.35, .9), gross: zufall(5, 15), farbe: eins(i < 4 ? GLUT : RAUCH) });
  }
}
// Lässt ein Ding in Stücken wegfliegen. Eine Uhr zerbricht in ihre eigenen Bildteile
function zerbrich({ e, l, r, o, u }){
  const B = welt.block, stueck = Math.max(B * .35, Math.min(B * .7, (u - o) / 3)), sp = Math.max(1, Math.round((r - l) / stueck)), re = Math.max(1, Math.round((u - o) / stueck)), b = (r - l) / sp, h = (u - o) / re;
  let bild = null;
  if (e instanceof HTMLCanvasElement){ bild = document.createElement("canvas"); bild.width = e.width; bild.height = e.height; bild.getContext("2d").drawImage(e, 0, 0); }
  const art = e.closest("[data-art]")?.dataset.art, farben = art === "farbe" ? [getComputedStyle(e).backgroundColor] : art === "holz" ? HOLZ : e.id === "datum" ? ["#e9ecf5", "#10121a"] : STEIN;
  if (!ruhig.matches) for (let i = 0; i < sp * re && brocken.length < 260; i++){
    const x = l + (i % sp + .5) * b, y = o + (Math.floor(i / sp) + .5) * h;
    brocken.push({ x, y, b, h, bild, farbe: eins(farben), teil: bild && [(i % sp) / sp * bild.width, Math.floor(i / sp) / re * bild.height, bild.width / sp, bild.height / re],
      vx: ((x - (l + r) / 2) / (r - l) * 9 + zufall(-3, 3)) * B, vy: -zufall(3, 11) * B, dreh: 0, vdreh: zufall(-9, 9), leben: zufall(.8, 1.5) });
  }
  if (bild) welt.klang("uhr-kaputt", (l + r) / 2, o); else if (e.id !== "datum") welt.klang("link-kaputt", (l + r) / 2, o);
  e.classList.remove("heil"); e.classList.add("kaputt");
}

// ---------- Wieder heil ----------
export function heile(e){
  e.classList.remove("kaputt"); e.classList.add("heil");
  e.addEventListener("animationend", () => e.classList.remove("heil"), { once: true });
}
// Der andere Knopf in der Leiste: Blöcke, Uhr, Links und Truthähne sind wieder da, als wäre nichts gewesen
export function stelleHer(){
  tnt = []; schnur = null;
  if (aktiv){ nebenbei.delete(aktiv.g); aktiv.g.return(); aktiv = null; }
  for (const w of wesen) Object.assign(w, { schaden: null, zerstoert: false, wunsch: null, wuetend: false, wuerfe: [] });
  allesHeil();
  document.querySelectorAll(".kaputt").forEach(heile);
  messe(); ton("heil");
  for (const w of wesen) if (!w.element.hidden) welt.funken(w.x, w.y - w.hoch * welt.block / 2, ["#a4f04b", "#d8ff6b", "#ffffff"], 16);
}
