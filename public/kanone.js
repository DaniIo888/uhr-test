// Orbital Strike Cannon: TNT vom Himmel. Es zerstört Blöcke, Uhr und Links, danach baut der Skin alles wieder auf (reparieren() in laeufer.js).
// Kaputte Links sind nur unsichtbar: Mit der Tastatur kommt man weiter hin, und nach spätestens 90 Sekunden ist von allein alles heil.
import { bau } from "/blockwelt.js";
import { wesen, welt, gehalten, ruhig, zufall, eins, landung, spalte, messe, feste, nebenbei, unterbrich } from "/leben.js";

const blatt = new Image(); blatt.src = "/figuren/gegenstaende.png";
const RAUCH = ["#ffffff", "#e4e4e4", "#bdbdbd", "#8a8a8a"], GLUT = ["#fff6c9", "#ffd66b", "#ff9a2e"];
const HOLZ = ["#a27c4d", "#7d5c36", "#b98f5b"], STEIN = ["#747a88", "#5b606d", "#8d93a1"];
let tnt = [], wolken = [], brocken = [], schnur = null, blitz = 0, spielt = false;

// ---------- Zeichnen ----------
// Alles auf einer Zeichenfläche über dem Fenster, die Stellen zählen wie bei den Wesen. Sie ist nur da, solange etwas passiert
function* buehne(){
  const c = bau("canvas", "schlag").getContext("2d"), leer = () => !tnt.length && !wolken.length && !brocken.length && !schnur;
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
      const x = X(t.x) - 8, y = Y(t.y) - 16;
      if (blatt.naturalWidth) c.drawImage(blatt, 160, 0, 16, 16, x, y, 16, 16);
      if (!ruhig.matches && (t.alter * 3 + t.takt) % 1 < .4){ c.globalAlpha = .55; c.fillStyle = "#fff"; c.fillRect(x, y, 16, 16); c.globalAlpha = 1; }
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
const lageVon = e => { const r = e.getBoundingClientRect(), hier = scrollY - welt.oben; return { e, l: r.left, r: r.right, o: r.top + hier, u: r.bottom + hier }; };
export const lagen = liste => liste.filter(e => e.isConnected).map(lageVon).filter(k => k.r > k.l && k.u > k.o);
// Uhr, Datum und Links. Die Knöpfe auf der Startseite bleiben heil, die braucht man noch
const ziele = () => lagen(feste("[data-sprengbar]").filter(e => e.localName !== "button"));
// Davon alles, was man gerade sieht
function sichtbare(){
  const o = scrollY - welt.oben, u = o + innerHeight;
  return ziele().filter(k => k.u > o && k.o < u && k.r > 0 && k.l < welt.breite);
}
// Sucht sich aus, was es trifft: nuke ist ein großer Teppich aus Ringen, stab bohrt sich an einer Stelle nach unten
export function zielpunkt(w, art = eins(["nuke", "stab"])){
  const B = welt.block, da = sichtbare(), l = Math.min(...da.map(k => k.l)), r = Math.max(...da.map(k => k.r));
  let x = w.x + w.richtung * 5 * B, weit = 7 * B;
  if (da.length && art === "nuke"){ x = (l + r) / 2; weit = Math.max(6 * B, Math.min(14 * B, (r - l) / 2 + B)); }
  if (da.length && art === "stab"){ const uhr = da.filter(k => k.e instanceof HTMLCanvasElement), k = eins(uhr.length && Math.random() < .6 ? uhr : da); x = (k.l + k.r) / 2; }
  x = Math.max(B, Math.min(welt.breite - B, x));
  return { art, x, weit, y: landung(w, x, (w.flicke ? w.boden : Math.min(w.y, 0)) - 1, !w.flicke && w.y <= 1) };
}

// ---------- Einschlag ----------
// Antwortet mit dem Schaden: bloecke und dinge, die kaputt sind. bereit: Es ist vorbei, jetzt darf aufgebaut werden
export function feuere(w, { art, x, weit }){
  const B = welt.block, oben = scrollY - welt.oben, schaden = { bloecke: [], dinge: [], bretter: false, bereit: false, von: w };
  const ab = w.flicke ? w.boden - 7.5 * B : -Infinity;  // in der Höhle auf der Startseite trifft es erst dort etwas
  if (art === "nuke") for (let ring = 0; ring < 6; ring++) for (let i = 0, n = ring ? 3 + ring * 4 : 1; i < n; i++){
    const winkel = (i + ring * .37) / n * 2 * Math.PI;
    tnt.push({ mitte: x, x, y: oben - B * zufall(.2, 1), ab, weit: Math.cos(winkel) * ring / 5 * weit, warte: ring * .13 + Math.sin(winkel) * .05 + .05, vy: 9 * B, kraft: zufall(2, 2.7) });
  } else for (let i = 0; i < 18; i++) tnt.push({ mitte: x, x, y: oben - B * .2, ab, weit: zufall(-.12, .12) * B, warte: i * .09, vy: 16 * B, kraft: i < 2 ? 2.4 : 1.4 });
  for (const t of tnt) Object.assign(t, { alter: 0, takt: Math.random(), schaden, breit: 1 });
  if (art === "nuke" && !ruhig.matches) blitz = .25;
  zeige();
  const g = falle(schaden); g.next(); nebenbei.add(g);
  setTimeout(() => { if (w.schaden !== schaden) return; tnt = tnt.filter(t => t.schaden !== schaden); unterbrich(w); heileAlles(schaden); w.schaden = null; }, 90000);
  return schaden;
}
function* falle(schaden){
  const B = welt.block, wurzel = document.documentElement;
  try {
    while (tnt.some(t => t.schaden === schaden)){
      const dt = yield;
      if (B !== welt.block){ tnt = []; break; }          // das Fenster hat sich geändert
      let kaputt = false, datum = ziele().find(k => k.e.id === "datum");
      for (const t of [...tnt]){
        if ((t.warte -= dt) > 0) continue;
        t.alter += dt; t.vy = Math.min(30 * B, t.vy + 22 * B * dt);
        t.x = Math.max(.5 * B, Math.min(welt.breite - .5 * B, t.mitte + t.weit * Math.min(1, 1.15 * Math.sin(Math.min(1.571, t.alter * 2.6)))));
        const y = t.y + t.vy * dt, grund = y < t.ab ? Infinity : landung(t, t.x, Math.max(t.y, t.ab), false);
        const tief = y > scrollY - welt.oben + innerHeight + 6 * B;           // weit unter dem Fenster sieht es keiner mehr
        if (datum && t.x > datum.l && t.x < datum.r && t.y < datum.u && y > datum.o){ zerbrich(datum); schaden.dinge.push(datum.e); datum = null; }       // es ist nicht fest, das TNT fällt durch
        if (y < grund && !tief){ t.y = y; continue; }
        tnt.splice(tnt.indexOf(t), 1);
        if (tief) continue;
        if (!ruhig.matches) wurzel.classList.add("bebt");
        kaputt = knall(t.x, grund + .3 * B, t.kraft, schaden) || kaputt;
      }
      if (kaputt) messe();                              // was weg ist, hält das nächste TNT nicht mehr auf
    }
    for (let zeit = 0; zeit < 1.4;) zeit += yield;
  } finally { wurzel.classList.remove("bebt"); schaden.bereit = true; }
}
function knall(x, y, kraft, schaden){
  const B = welt.block, S = B / 16, r = kraft * B, s = spalte(x), z = Math.floor(y / B), n = Math.ceil(kraft);
  for (let j = z - n; j <= z + n; j++) for (let i = s - n; i <= s + n; i++){
    if (Math.hypot((i + .5) * B - x, (j + .5) * B - y) > r * zufall(.85, 1.05)) continue;
    if (welt.sprenge(i, j)) schaden.bloecke.push([i, j]);
    else if (schaden.von.flicke && welt.abbaubar(i, j) && welt.grabe(i, j)) schaden.bretter = true;       // Vorführung auf der Startseite
  }
  let kaputt = false;
  for (const k of ziele()) if (Math.hypot(Math.max(k.l - x, 0, x - k.r), Math.max(k.o - y, 0, y - k.u)) < r * .75){ zerbrich(k); schaden.dinge.push(k.e); kaputt = true; }
  for (const t of wesen){
    const weit = Math.hypot(t.x - x, t.y - B - y);
    if (t === gehalten || t.brett || t.element.hidden || weit > r + 1.6 * B || t.flog > performance.now()) continue;
    unterbrich(t); t.flog = performance.now() + 1500;
    const d = Math.sign(t.x - x) || eins([-1, 1]);
    Object.assign(t, { steht: false, auf: null, tut: "faellt", geworfen: true, partner: null, ziel: null, liegt: 0, vx: d * zufall(3, 7) * B, vy: -zufall(8, 13) * B, vdreh: ruhig.matches ? 0 : d * zufall(200, 500) });
  }
  if (ruhig.matches) return kaputt;
  for (let i = 0; i < 11 && wolken.length < 420; i++){
    const w = Math.random() * 2 * Math.PI, v = Math.random() * r;
    wolken.push({ x: x + Math.cos(w) * v * .5, y: y + Math.sin(w) * v * .5, vx: Math.cos(w) * v * 2, vy: Math.sin(w) * v * 2 - B, alter: -Math.random() * .08, dauer: zufall(.35, .9), gross: zufall(5, 15), farbe: eins(i < 4 ? GLUT : RAUCH) });
  }
  return kaputt;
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
  e.classList.remove("heil"); e.classList.add("kaputt");
}

// ---------- Wieder heil ----------
export function heile(e){
  e.classList.remove("kaputt"); e.classList.add("heil");
  e.addEventListener("animationend", () => e.classList.remove("heil"), { once: true });
}
function heileAlles(schaden){
  for (const b of schaden.bloecke.splice(0)) welt.fuelle(...b);
  schaden.dinge.splice(0).forEach(heile);
  if (schaden.bretter){ schaden.bretter = false; schaden.von.flicke(); }
  messe();
}
