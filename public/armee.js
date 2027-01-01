// Die Armee „Null“ (?secret=null): Am Himmel gehen Netherportale auf, schwarze Soldaten springen heraus. Spoke und der Commander entführen zwei Truthähne,
// solange kämpft der Skin der Seite gegen die Soldaten, danach räumt er die Portale weg. geheimnis.js lädt das erst, wenn die Szene dran ist.
import { bau } from "/blockwelt.js";
import { gaeste, welt, ebene, kisten, zufall, eins, neues, handy, ohneHerzen, FALL } from "/leben.js";
import { warte, mache, luftraum } from "/laeufer.js";
import { schlageEin } from "/blitz.js";
import { ladeBild } from "/figur.js";
import { buehne, zugleich, hole, grund, geh, falle, tu, LILA, DUNKEL } from "/geheimnis.js";

const GLUT = ["#c98bff", "#8b3dff", "#f0dcff", "#b06bff"];
const leinwand = (b, h) => Object.assign(document.createElement("canvas"), { width: b, height: h }).getContext("2d");
function* bis(fertig, hoechstens){ for (let t = 0; t < hoechstens && !fertig();) t += yield; }

// K: alles, was die Szene gerade weiß. phase: ankunft, antreten, kampf, orbital, rueckzug. Jede Figur hat ihren eigenen Ablauf in K.laufend
export function* soldaten(S, A, Z, M){
  const K = { S, A, Z, M, w: S.wirt, bild: yield* hole(ladeBild("/figuren/geheim.png")), phase: "ankunft", leute: [], laufend: new Set() };
  K.portale = plaetze(S, S.hoehle ? (handy.matches ? 4 : 5) : handy.matches ? 6 : 10); K.tor = K.portale[0];
  for (const g of [A, Z]) Object.assign(g, { ruestung: "netherit", waffe: "netherit" });
  maler(K);
  try { yield* zugleich(alle(K), flimmern(K), spiel(K)); }
  finally {
    for (const q of K.portale) q.el.remove();
    for (const s of K.leute){ const i = gaeste.indexOf(s); if (i >= 0) gaeste.splice(i, 1); ohneHerzen(s); s.element.remove(); }
  }
}
// Führt alle Abläufe der Figuren aus, bis die Szene vorbei ist
function* alle(K){
  try { while (!K.ende){ const dt = yield; for (const g of K.laufend) if (g.next(dt).done) K.laufend.delete(g); } } finally { K.laufend.forEach(g => g.return()); }
}
function* spiel(K){
  const { tor } = K;
  for (const q of K.portale.slice(1).sort((a, b) => Math.abs(b.x - tor.x) - Math.abs(a.x - tor.x))){ K.laufend.add(oeffne(K, q)); K.laufend.add(dienst(K, neuerSoldat(K, q))); yield* warte(.2); }
  yield* warte(.25);
  yield* oeffne(K, tor);
  yield* warte(12);
  K.ende = true;
}

// ---------- Portale am Himmel ----------
// q: x Mitte, y Unterkante, n Bildpunkte je Stein, sp mal ze Steine mit dem Rahmen, an: so weit ist die Fläche offen (0 bis 1)
const GROESSEN = [[6, 7], [4, 5], [5, 6], [4, 5], [4, 6], [5, 5], [4, 5], [5, 6], [4, 6], [4, 5]];
const SCHRIFT = "#titel,#kurztext,#datum,header a,header .marke,.worte>:is(h1,p),.kopf h1";
const deckt = (a, b, m) => Math.max(0, Math.min(a.r, b.r + m) - Math.max(a.l, b.l - m)) * Math.max(0, Math.min(a.u, b.u + m) - Math.max(a.o, b.o - m)) / ((a.r - a.l) * (a.u - a.o));
// Sucht freie Stellen: nicht über Schrift, Uhr und Links, nicht übereinander, nicht in einer Reihe und schön verteilt. Das erste ist das große Tor
function plaetze(S, zahl){
  const B = welt.block, [l, r, R] = buehne(S), hier = scrollY - welt.oben, decke = S.hoehle ? luftraum(S.wirt).decke - .9 * B : Math.max(0, scrollY) - welt.oben, unten = (R - (S.hoehle ? 2 : 3)) * B;
  const schrift = [...document.querySelectorAll(SCHRIFT)].map(e => { const g = document.createRange(); g.selectNodeContents(e); const k = g.getBoundingClientRect(); return { l: k.left, r: k.right, o: k.top + hier, u: k.bottom + hier }; }).filter(k => k.r > k.l).concat(kisten);
  const kasten = q => ({ l: q.x - q.b / 2, r: q.x + q.b / 2, o: q.y - q.h, u: q.y });
  const versuche = n => {
    const da = [];
    const preis = (q, statt) => { const k = kasten(q); return schrift.reduce((s, t) => s + deckt(k, t, 6) * 6, 0) + da.reduce((s, a) => a === statt ? s : s + deckt(k, kasten(a), .4 * B) * 9 + (Math.abs(a.x - q.x) < 5 * B ? Math.max(0, 1 - Math.abs(a.y - q.y) / (.6 * B)) * .3 : 0), 0); };
    const nah = (q, statt) => Math.min(6 * B, ...da.map(a => a === statt ? Infinity : Math.hypot(a.x - q.x, (a.y - q.y) * 1.2))) / (6 * B);
    const suche = ([sp, ze], tor, mal, statt) => {
      let beste = statt, wert = statt ? preis(statt, statt) - nah(statt, statt) * .9 : Infinity;
      for (let v = 0; v < mal; v++){
        const b = sp * n, h = ze * n, q = { sp, ze, n, b, h, x: zufall(l + b / 2 + 4, r - b / 2 - 4), y: Math.min(unten, zufall(decke + h + 4, Math.max(decke + h + 5, unten))) }, p = preis(q, statt) - nah(q, statt) * .9 + (tor ? Math.abs(q.x - (l + r) / 2) / (r - l) * 2.4 : 0);
        if (p < wert){ wert = p; beste = q; }
      }
      return beste;
    };
    for (let i = 0; i < zahl; i++) da.push(suche(handy.matches && !i ? [5, 6] : GROESSEN[i], !i, 320));
    for (let runde = 0; runde < 3; runde++) for (let i = 1; i < zahl; i++) da[i] = suche([da[i].sp, da[i].ze], false, 140, da[i]);
    return { da, eng: da.reduce((s, q) => s + preis(q, q), 0) };
  };
  // Lieber große Steine (doppelt so groß gemalt), ist dafür zu wenig Himmel da, kleinere
  let wahl; for (const n of handy.matches ? [16] : S.hoehle ? [24] : [32, 24]){ wahl = versuche(n); if (wahl.eng < .6) break; }
  return wahl.da.map(({ x, y, n, sp, ze, b, h }) => ({ x: Math.round(x - b / 2) + b / 2, y: Math.round(y), n, sp, ze, b, h, an: 0, hell: 0, takt: Math.floor(zufall(0, 8)), el: bau("div", "portal") }));
}
// Die Steine vom Rahmen, von unten in der Mitte nach beiden Seiten hoch
const ring = ({ sp, ze }) => [...Array(sp * ze).keys()].map(i => [i % sp, Math.floor(i / sp)]).filter(([a, b]) => a % (sp - 1) === 0 || b % (ze - 1) === 0)
  .map(([a, b]) => { const m = (sp - 1) / 2, seite = Math.abs(a - m); return [a, b, b === ze - 1 ? seite : b ? m + ze - 1 - b : 2 * m + ze - 1 - seite]; }).sort((a, b) => a[2] - b[2]);
function* oeffne(K, q){
  const gross = q === K.tor, mitte = q.y - q.h / 2; q.c = leinwand(q.sp * 16, q.ze * 16);
  Object.assign(q.el.style, { left: q.x - q.b / 2 + "px", top: welt.oben + q.y - q.h + "px", width: q.b + "px", height: q.h + "px" }); q.el.append(q.c.canvas); ebene.prepend(q.el);
  // Der Rahmen setzt sich Stein für Stein zusammen
  let weit = -1;
  for (const [a, b, w] of ring(q)){
    if (w - weit > .6){ weit = w; welt.klang("setze-stein", q.x, q.y, { laut: .4, abstand: .07 }); yield* warte(gross ? .05 : .035); }
    q.c.drawImage(K.bild, 0, 0, 16, 16, a * 16, b * 16, 16, 16);
  }
  yield* warte(gross ? .35 : .1);
  // Dann geht es an
  q.el.classList.add("an"); q.hell = 1;
  welt.funken(q.x - q.b * .2, mitte, GLUT, 16); welt.funken(q.x + q.b * .2, mitte, LILA, 16);
  welt.klang("perle-da", q.x, mitte, { laut: gross ? 1 : .45, hoch: gross ? .4 : zufall(.5, .62), abstand: .05 });
  if (gross){ welt.klang("donner", q.x, mitte, { laut: .7 }); schlageEin(q.x, mitte, { laut: .5 }); }
  for (let t = 0; t < 1;){ t = Math.min(1, t + (yield) / .28); q.an = 1 - (1 - t) ** 2; }
}
// Die Flächen der offenen Portale bewegen sich, jede in ihrem eigenen Takt
function* flimmern(K){
  const muster = Array.from({ length: 8 }, (_, nr) => { const c = leinwand(64, 80); for (let i = 0; i < 20; i++) c.drawImage(K.bild, 32 + nr * 16, 0, 16, 16, i % 4 * 16, (i >> 2) * 16, 16, 16); return c.canvas; });
  for (let zeit = 0, nr = 0; !K.ende;){
    if ((zeit -= yield) > 0) continue;
    zeit = .09; nr++;
    for (const q of K.portale) if (q.an > 0 && q.c){
      const { c, sp, ze } = q, b = (sp - 2) * 16, h = (ze - 2) * 16, x = Math.round(b * (1 - q.an) / 2), y = Math.round(h * (1 - q.an) / 2), w = b - 2 * x, v = h - 2 * y;
      c.clearRect(16, 16, b, h); c.drawImage(muster[(nr + q.takt) % 8], x, y, w, v, 16 + x, 16 + y, w, v);
      if (q.hell > .05){ c.globalAlpha = q.hell * .85; c.fillStyle = "#f3e4ff"; c.fillRect(16 + x, 16 + y, w, v); c.globalAlpha = 1; q.hell *= .7; }
    }
    const q = eins(K.portale); if (q.an === 1) welt.funken(q.x + zufall(-.4, .4) * q.b, q.y - zufall(.2, .8) * q.h, LILA, 2);
  }
}

// ---------- Die Soldaten ----------
// Alle malt eine einzige 3D-Figur, reihum, jeden in seiner eigenen Haltung auf seine eigene Leinwand. Je Bild nur ein paar, sonst wäre es zu teuer
function maler(K){
  const { M } = K, male = M.male; let dran = 0;
  M.male = () => {
    const da = K.leute.filter(s => !s.element.hidden);
    for (let i = Math.min(3, da.length); i > 0; i--){
      const s = da[dran++ % da.length], c = s.c; male(s);
      if (M.figur.renderPaused) continue;
      M.figur.renderPaused = true; M.figur.render();
      const von = M.figur.canvas, g = von.width;
      if (c.canvas.width !== g) c.canvas.width = c.canvas.height = g; else c.clearRect(0, 0, g, g);
      c.drawImage(von, 0, 0);
    }
  };
}
function neuerSoldat(K, q){
  const { M, A } = K, s = neues("skin soldat", M.breit, M.hoch, { bildBreit: M.bildBreit, bildHoch: M.bildHoch, ruestung: "netherit", waffe: "netherit", von: A.von, bis: A.bis, boden: A.boden, tor: q, gross: 1, phase: zufall(0, 9) }, gaeste);
  s.c = leinwand(1, 1); s.c.canvas.style.transformOrigin = `50% ${50 + 50 * s.hoch / s.bildHoch}%`; s.element.append(s.c.canvas); s.element.hidden = true;
  s.male = () => { s.c.canvas.style.scale = s.gross; };
  K.leute.push(s); return s;
}
// Was ein Soldat nacheinander tut. Fliegt er schlaff herum, bricht das ab, danach geht es von dort aus neu los
function* dienst(K, s){
  yield* bis(() => s.tor.an === 1, 9); yield* warte(zufall(.15, .5));
  yield* komme(K, s, s.tor, s.tor.x);
  while (!K.ende) yield* tu(s, eins(["umsehen", "steht"]), zufall(1, 2));
}
// Aus dem Portal heraus: erst klein in der Fläche, auf dem Weg nach unten wird er groß
function* komme(K, s, q, x){
  const B = welt.block, von = q.y - q.n, klein = Math.min(1, (q.ze - 2) * q.n / (s.hoch * 1.06 * B)), y = grund(x, buehne(K.S)[2] * B), vy = -zufall(5, 7) * B, g = FALL * B, dauer = (-vy + Math.sqrt(vy * vy + 2 * g * Math.max(0, y - von))) / g, rolle = Math.random() < .5;
  Object.assign(s, { x: q.x, y: von, gross: klein, steht: false, geschuetzt: true, tut: "duckt", blickt: 0, dreh: 0, richtung: Math.sign(x - q.x) || eins([-1, 1]) }); s.element.style.opacity = 0; s.element.hidden = false;
  welt.klang("perle-da", q.x, von, { laut: .3, hoch: zufall(1, 1.3) }); welt.funken(q.x, von - .5 * q.h, GLUT, 14); q.hell = .7;
  for (let t = 0; t < 1;){ t = Math.min(1, t + (yield) / .3); s.element.style.opacity = t; }
  s.blickt = undefined; s.tut = "springt"; welt.klang("wurf", q.x, von, { laut: .3, hoch: .8 });
  for (let t = 0; t < dauer;){
    t = Math.min(dauer, t + (yield)); s.x = q.x + (x - q.x) * t / dauer; s.y = von + vy * t + g / 2 * t * t; s.gross = klein + (1 - klein) * Math.min(1, 1.4 * t / dauer);
    if (rolle) s.dreh = s.richtung * 360 * Math.min(1, t / dauer * 1.15); else if (vy + g * t > 6 * B) s.tut = "faellt";
  }
  yield* kommeAn(s, y, dauer > .9);
}
function* kommeAn(s, y, hart){
  Object.assign(s, { y, dreh: 0, gross: 1, steht: true, geschuetzt: false }); s.element.style.opacity = "";
  for (const a of [-.45, .45]) welt.staub(s.x + a * welt.block, s.y);
  welt.klang("sturz", s.x, s.y, { laut: hart ? .6 : .35, hoch: zufall(.7, .85), abstand: .05 });
  yield* mache(s, "duckt", .4); s.tut = "steht";
}
