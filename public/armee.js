// Die Armee „Null“ (?secret=null): Am Himmel gehen Netherportale auf, schwarze Soldaten springen heraus. Spoke und der Commander leinen zwei Truthähne an und fliegen mit ihnen davon.
// Solange kämpft der Skin der Seite gegen die Soldaten: erst mit dem Mace aus der Luft, dann mit dem Schwert, zum Schluss mit einem Orbital-Schlag. Danach baut er die Portale ab.
// geheimnis.js lädt das erst, wenn die Szene dran ist.
import { bau } from "/blockwelt.js";
import { gaeste, welt, ebene, gehalten, kisten, ruhig, handy, zufall, eins, neues, gehe, stelle, landung, unterbrich, schleudere, verletze, ohneHerzen, FALL } from "/leben.js";
import { warte, mache, wirf, luftraum, landeplaetze, fliege, halte, sturzflug, mitFluegeln, angle, maleRiss, perlenstaub } from "/laeufer.js";
import { feuere, laeuft } from "/kanone.js";
import { schlageEin, welle } from "/blitz.js";
import { ladeBild } from "/figur.js";
import { STEHT_AUF } from "/puppe.js";
import { buehne, tiere, mitte, zugleich, hole, grund, geh, falle, tu, flugweg, LILA, DUNKEL } from "/geheimnis.js";

const GLUT = ["#c98bff", "#8b3dff", "#f0dcff", "#b06bff"], WIND = ["#ffffff", "#cfe3ff"], HIEB = ["#ffffff", "#ffe08a", "#c9f4ff"];
const leinwand = (b, h) => Object.assign(document.createElement("canvas"), { width: b, height: h }).getContext("2d");
const klemme = (x, von, bis) => Math.max(von, Math.min(bis, x)), nach = (g, x) => Math.sign(x - g.x) || 1;
// Ist der Boden bei x heil und flach? eben() sucht die nächste solche Stelle
const flach = (K, x) => { const B = welt.block, y = buehne(K.S)[2] * B; return [-.35, 0, .35].every(d => grund(x + d * B, y) === y); };
function eben(K, x){ const B = welt.block, [l, r] = buehne(K.S); for (let i = 0; i < 40; i++){ const o = x + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * B / 2; if (o > l + B / 2 && o < r - B / 2 && flach(K, o)) return o; } return x; }
function* bis(fertig, hoechstens){ for (let t = 0; t < hoechstens && !fertig();) t += yield; }
function* solange(ablauf, darf){ try { for (let dt; darf() && !ablauf.next(dt).done;) dt = yield; } finally { ablauf.return(); } }

// K: alles, was die Szene gerade weiß. phase: ankunft, antreten, kampf, orbital, rueckzug, ende. zeit: Sekunden seit dem Angriff. laufend: Jede Figur und jedes Portal hat seinen eigenen Ablauf.
// maces: so oft stürzt sich der Skin noch herunter, zugabe: und so oft beim zweiten Flug, reserve: so viele Soldaten kommen noch nach, hand: so viele Portale baut er selbst ab, auf: auf diesem steht er
export function* soldaten(S, A, Z, M){
  const w = S.wirt, eng = S.hoehle || handy.matches, K = { S, A, Z, M, w, phase: "ankunft", zeit: 0, leute: [], laufend: new Set(), portale: [], geraubt: [], maces: eng ? 3 : 4, zugabe: 2, reserve: eng ? 7 : 6, hand: 3, get weg(){ return [A, Z].every(g => g.weg || g.tot); } };
  try {
    if (w){ w.vorhaben = () => K.held = held(K); w.element.style.zIndex = 2; }      // vor den Soldaten
    K.bild = yield* hole(ladeBild("/figuren/geheim.png"));
    K.portale = plaetze(S, ruhig.matches ? 5 : S.hoehle ? (handy.matches ? 4 : 5) : handy.matches ? 6 : 10); K.tor = K.portale[0];
    for (const g of [A, Z]){ g.element.style.zIndex = 1; Object.assign(g, { ruestung: "netherit", waffe: "netherit", gross: 1, einzug: 0 }); }
    Object.assign(A, { links: "totem", rettung: () => { if (A.links !== "totem") return 0; A.rettetSich(); welt.klang("totem", A.x, A.y); return 10; } });
    yield* maler(K);
    yield* zugleich(alle(K), funkeln(K), ruhig.matches ? still(K) : spiel(K));
  } finally {
    K.phase = "ende"; K.laufend.forEach(g => g.return());
    for (const q of K.portale) q.el.remove();
    for (const s of K.leute){ const i = gaeste.indexOf(s); if (i >= 0) gaeste.splice(i, 1); s.tot = null; ohneHerzen(s); s.element.remove(); }
    if (w){ w.waffe = undefined; w.element.style.zIndex = ""; if (w.ablauf && w.ablauf === K.held) unterbrich(w); }
    if (K.geraubt.length) setTimeout(() => K.geraubt.forEach(t => bringe(K, t)), 40000);
  }
}
function* alle(K){
  while (!K.ende){ const dt = yield; if (K.phase !== "ankunft" && K.phase !== "antreten") K.zeit += dt; for (const g of K.laufend) if (g.next(dt).done) K.laufend.delete(g); }
}
// Der Ablauf im Großen. Was jeder dabei tut, steht weiter unten
function* spiel(K){
  const { w, tor, A, Z } = K, B = welt.block;
  A.platz = eben(K, tor.x - 1.5 * B); Z.platz = eben(K, A.platz + 3 * B);
  for (const q of K.portale.slice(1).sort((a, b) => Math.abs(b.x - tor.x) - Math.abs(a.x - tor.x))){ K.laufend.add(oeffne(K, q)); K.laufend.add(dienst(K, neuerSoldat(K, q), soldat, q)); yield* warte(.28); }
  yield* warte(.25); yield* oeffne(K, tor);
  K.laufend.add(dienst(K, A, anfuehrer, tor, A.platz)); yield* warte(.45); K.laufend.add(dienst(K, Z, anfuehrer, tor, Z.platz));
  yield* bis(() => A.da && Z.da, 5);
  K.phase = "antreten"; yield* bis(() => K.los, 3);       // der Commander gibt das Zeichen
  K.phase = "kampf"; A.platz = Z.platz = undefined; K.laufend.add(nachschub(K));
  // Der Skin ruft zum Schluss den Orbital-Schlag. Ist er nicht da, ziehen sie ab, sobald die beiden mit den Truthähnen weg sind
  yield* bis(() => w ? K.phase !== "kampf" : K.weg, 45);
  if (K.phase === "orbital") yield* bis(() => K.schlag.bereit, 12);
  K.phase = "rueckzug";
  // Wer noch lebt, flieht durch die Portale. Eins nach dem anderen erlischt, ein paar baut der Skin selbst ab
  for (let t = 0, pause = 2.6; t < 24 && K.portale.some(q => !q.fort);){
    const dt = yield, offen = K.portale.filter(q => !q.zu), leer = offen.filter(q => q !== K.auf && !K.leute.some(s => s.flucht === q && !s.weg));
    t += dt; if ((pause -= dt) > 0 || !leer.length || offen.length <= (w && t < 15 ? K.hand : t < 7 && K.leute.some(s => !s.weg) ? 1 : 0)) continue;
    geheZu(K, w ? leer.sort((a, b) => frei(K, a) - frei(K, b) || Math.abs(b.x - w.x) - Math.abs(a.x - w.x))[0] : eins(leer)); pause = zufall(.4, .65);
  }
  if (w) yield* bis(() => K.fertig, 6);
  K.ende = true;
}
// Fällt einer, springt der nächste aus einem Portal
function* nachschub(K){
  for (const soll = K.leute.length; K.reserve > 0; yield){
    if (K.phase !== "kampf" || K.leute.filter(s => !s.tot && !s.weg).length >= soll) continue;
    const q = eins(K.portale.filter(q => q.an && !q.zu && q !== K.tor)); if (!q) return;
    K.reserve--; K.laufend.add(dienst(K, neuerSoldat(K, q), soldat, q)); yield* warte(zufall(.3, .6));
  }
}
// Wer Bewegungen abgeschaltet hat, sieht nur ein ruhiges Bild: Sie stehen da, und dann sind sie mit den Truthähnen weg
function* still(K){
  const { S, A, Z, tor } = K, B = welt.block, y = buehne(S)[2] * B, beute = tiere(S).slice(0, 2), teile = [];
  const blende = function* (an){ for (let t = 0; t < 1;){ t = Math.min(1, t + (yield) / 1.2); for (const e of teile) e.style.opacity = an ? t : 1 - t; } };
  for (const q of K.portale){ rahme(K, q); for (const [a, b] of ring(q)) setzeStein(K, q, a, b); q.el.classList.add("an"); q.el.style.opacity = 0; teile.push(q.el); if (q !== tor) neuerSoldat(K, q); }
  for (const g of [A, Z, ...K.leute]){ g.x = (K.w ?? tor).x + (g === Z ? -2 : 2) * B; g.x = platz(K, g, 1.6); }
  for (const g of [A, Z, ...K.leute]){ Object.assign(g, { y: grund(g.x, y), steht: true, da: true, richtung: nach(g, K.w?.x ?? tor.x) }); g.element.style.opacity = 0; g.element.hidden = false; teile.push(g.element); }
  yield* blende(true); yield* warte(5);
  teile.push(...beute.map(t => t.element)); yield* blende(false);
  for (const t of beute){ t.element.style.opacity = ""; if (tiere(S).includes(t)) raube(K, t); }
  for (const g of [A, Z]){ g.element.hidden = true; g.element.style.opacity = ""; }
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
// Der Rahmen, dahinter ein Streifen mit acht Bildern der Fläche untereinander: Den schiebt leben.css weiter, das kostet fast nichts
function rahme(K, q){
  const b = q.sp - 2, h = q.ze - 2, flaeche = bau("div", "flaeche"), c = leinwand(b * 16, h * 128); q.c = leinwand(q.sp * 16, q.ze * 16);
  for (let i = 0; i < b * h * 8; i++) c.drawImage(K.bild, 32 + Math.floor(i / b / h) * 16, 0, 16, 16, i % b * 16, Math.floor(i / b) * 16, 16, 16);
  c.canvas.style.animationDelay = -q.takt * .09 + "s"; flaeche.append(c.canvas);
  Object.assign(q.el.style, { left: q.x - q.b / 2 + "px", top: welt.oben + q.y - q.h + "px", width: q.b + "px", height: q.h + "px" }); q.el.style.setProperty("--n", q.n + "px");
  q.el.append(q.c.canvas, flaeche); ebene.prepend(q.el);
}
const setzeStein = (K, q, a, b) => q.c.drawImage(K.bild, 0, 0, 16, 16, a * 16, b * 16, 16, 16);
const blitze = (q, stark = .7) => { if (!ruhig.matches) q.el.animate([{ opacity: stark }, { opacity: 0 }], { duration: 400, pseudoElement: "::after" }); };
function* oeffne(K, q){
  const gross = q === K.tor, mitte = q.y - q.h / 2; rahme(K, q); K.neu = q;
  // Der Rahmen setzt sich Stein für Stein zusammen
  let weit = -1;
  for (const [a, b, w] of ring(q)){
    if (w - weit > .6){ weit = w; welt.klang("portal-stein", q.x, q.y, { laut: gross ? .6 : .4, abstand: .07 }); yield* warte(gross ? .05 : .035); }
    setzeStein(K, q, a, b);
  }
  yield* warte(gross ? .35 : .1);
  // Dann geht es an
  q.el.classList.add("an"); blitze(q, .9);
  welt.funken(q.x - q.b * .2, mitte, GLUT, 16); welt.funken(q.x + q.b * .2, mitte, LILA, 16);
  welt.klang("portal-auf", q.x, mitte, { laut: gross ? 1 : .45, hoch: gross ? .75 : zufall(.95, 1.15), abstand: .05 });
  if (gross){ welt.klang("donner", q.x, mitte, { laut: .7 }); schlageEin(q.x, mitte, { laut: .5 }); }
  yield* warte(.28); q.an = 1;
}
// Die offenen Portale summen, und ab und zu fliegen Funken heraus
function* funkeln(K){
  for (let t = 0; !K.ende; t -= yield){
    const offen = K.portale.filter(q => q.an && !q.zu), q = eins(offen); if (!q) continue;
    welt.halteKlang("portal", K.tor.x, K.tor.y, { laut: Math.min(1, .4 + offen.length * .1) });
    if (t > 0) continue;
    t = .3; welt.funken(q.x + zufall(-.4, .4) * q.b, q.y - zufall(.2, .8) * q.h, LILA, 3);
    for (const q of K.portale) q.el.classList.toggle("lahm", K.lahm && q !== K.tor);      // auf langsamen Rechnern bewegt sich nur noch die Fläche vom großen Tor
  }
}
// Die Fläche flackert und geht aus, dann bricht der Rahmen Stein für Stein weg, der oben in der Mitte zuletzt: Auf dem steht vielleicht noch der Skin
const geheZu = (K, q) => { q.zu = true; K.laufend.add(schliesse(K, q)); };
function* schliesse(K, q){
  const steine = ring(q), mitte = q.y - q.h / 2;
  if (!ruhig.matches) for (let i = 0; i < 4; i++){ q.el.classList.toggle("an"); yield* warte(.07); }
  q.el.classList.remove("an"); q.an = 0; blitze(q);
  welt.klang("portal-zu", q.x, mitte, { laut: q === K.tor ? .9 : .6, abstand: .05 }); welt.funken(q.x, mitte, GLUT, 24);
  for (const [a, b] of steine){
    yield* warte(.95 / steine.length); q.c.clearRect(a * 16, b * 16, 16, 16);
    welt.funken(q.x - q.b / 2 + (a + .5) * q.n, q.y - q.h + (b + .5) * q.n, DUNKEL, 4); welt.klang("bruch-stein", q.x, q.y, { laut: .3, abstand: .09 });
  }
  q.el.remove(); q.fort = true;
}

// ---------- Wie die Soldaten gemalt werden ----------
// Sie sehen alle gleich aus. Deshalb malt eine einzige 3D-Figur jedes Bild nur einmal, danach zeigen alle nur noch diese Bilder, nach links gespiegelt.
// Je Haltung: wie viele Bilder es gibt, wie viele je Sekunde, wie weit er sich zur Seite dreht, und ob es beim letzten stehen bleibt (ende) oder hin und her geht (hin)
const BILDER = { steht: [10, 4, .45, "hin"], geht: [12, 20, 1.15], springt: [1, 1, 1.1], faellt: [10, 24, .6], duckt: [1, 1, 1.1], umsehen: [19, 8, .3, "ende"], schaut: [4, 12, .5, "ende"], schwert: [24, 15, .95, "ende"], wirft: [6, 1, 1.05] };
// Schlaff schlenkern sie wie eine Stoffpuppe (puppe.js). Das rechnet er für drei Flüge einmal richtig aus, und jeder Soldat fliegt wie in einem davon. FLUEGE: Blöcke und Grad je Sekunde.
// FILM: das erste Bild und wie viele es sind. luft: bis zum Aufprall, hopp: danach, boden: bis er liegt, auf: steht wieder auf
const FLUEGE = [[7, 300], [4, 430], [10, 210]], FILM = { luft: [0, 10], hopp: [10, 4], boden: [14, 5], auf: [19, 8] }, TAKT = 14;
const AUS = .67;                                       // so viel aus der Mitte vom Bild braucht ein Soldat
function* maler(K){
  const { A, Z, M } = K, male = M.male, fertig = new Map(), ganz = Math.round(M.bildBreit * welt.block), rand = Math.round(ganz * (1 - AUS) / 2), g = ganz - 2 * rand;
  const vorbild = () => ({ breit: M.breit, hoch: M.hoch, bildBreit: M.bildBreit, bildHoch: M.bildHoch, ruestung: "netherit", waffe: "netherit", richtung: 1, dreh: 0, liegt: 0, x: -1e5, y: scrollY - welt.oben + 300, element: { hidden: false, clientWidth: ganz } }), wer = vorbild();
  let frei = 0, zuletzt = 0, bildzeit = .02, nr = 0;      // frei: so viele Bilder darf er noch malen, bis das nächste auf den Bildschirm muss
  const knipse = () => { M.figur.renderPaused = true; M.figur.render(); frei--; const c = leinwand(g, g); c.drawImage(M.figur.canvas, rand, rand, g, g, 0, 0, g, g); return c.canvas; };
  // von: die Haltung davor, dann ist es ein Bild auf halbem Weg. vorne: er schaut den Besucher an
  const malNeu = (tut, vorne, nr, von) => {
    const [, takt, blick] = BILDER[tut] ?? BILDER.steht, m = { blick: vorne ? 0 : blick, davor: tut, beginn: 100, zuletzt: 0, von, jetzt: null, uebergang: von ? .5 : 1, hell: 0, auf: 0, spur: [], puppe: null, lose: 0 };
    Object.assign(wer, { tut, y: scrollY - welt.oben + 300, blickt: m.blick, phase: nr * Math.PI / 6, dauer: tut === "wirft" ? 1 : 9, rest: tut === "wirft" ? 1 - nr / 6 : 9, merkt: m });
    for (let i = tut === "schwert" ? 3 : 0; i >= 0; i--){ wer.uhr = m.zuletzt = 100 + Math.max(0, nr - i * .6) / takt; male(wer); }      // beim Hieb auch kurz davor, das gibt den Schweif
    return { bild: knipse(), haltung: m.jetzt };
  };
  const hole = (name, darf, ...was) => { let b = fertig.get(name); if (!b && darf) fertig.set(name, b = malNeu(...was)); return b; };
  function* drehe(film, [vx, vdreh]){
    const B = welt.block, f = Object.assign(vorbild(), { tut: "steht", uhr: 200 }); male(f); f.schlaff = true;
    const teile = { luft: { vx, vy: -10, prall: 12 }, hopp: { vx: vx * .7, vy: -4, prall: 10 }, boden: { steht: true, vx: vx * .3, vy: 0, liegt: 1, prall: 4 }, auf: { vx: 0 } };
    for (const teil in FILM){
      const t = Object.assign(f, teile[teil]), n = FILM[teil][1]; t.vx *= B; t.vy *= B;
      if (teil === "boden"){ f.dreh = ((f.dreh + 180) % 360 + 360) % 360 - 180; film.seite = f.dreh < 0 ? -1 : 1; }
      for (let i = 1; i <= n; i++){
        f.uhr += 1 / TAKT; f.y = scrollY - welt.oben + 300;
        if (teil === "auf"){ f.liegt = STEHT_AUF * (1 - i / n); const u = Math.min(1, f.liegt / .3); f.dreh = film.seite * 90 * u * u * (3 - 2 * u); }
        else if (f.steht){ f.vx *= .6; f.dreh += (film.seite * 90 - f.dreh) * .85; } else { f.vy += FALL / TAKT * B; f.dreh += (teil === "luft" ? vdreh : vdreh * .3 + vx * 45) / TAKT; }
        male(f); film.bilder.push({ bild: knipse(), haltung: f.merkt.jetzt }); yield;
      }
    }
  }
  const filme = FLUEGE.map(f => { const film = { bilder: [], seite: 1 }; film.weiter = drehe(film, f); return film; });
  // Solange die Portale aufgehen, ist Zeit: Da malt er schon alles vor, was sie gleich brauchen
  const vorrat = [["geht", "duckt", "springt", "faellt", "steht"], 0, ["umsehen", "schaut", "schwert"], 1, 2].flatMap(was => Array.isArray(was) ? was.flatMap(tut => Array.from({ length: BILDER[tut][0] }, (_, i) => () => hole(`${tut} ${i}`, true, tut, false, i, null))) : Array(27).fill(() => filme[was].weiter.next()));
  M.male = () => {
    const t = performance.now() / 1000; bildzeit += (Math.min(.1, t - zuletzt) - bildzeit) * .1; zuletzt = t; nr++; frei = bildzeit > .021 ? 1 : 2; K.lahm = bildzeit > (K.lahm ? .024 : .032);
    while (frei > (K.phase === "ankunft" || K.phase === "antreten" ? 0 : 1) && vorrat.length) vorrat.shift()();
  };
  // Schlaff: Der Film läuft weiter, bis etwas passiert. Fliegt er länger, geht es in der Luft hin und her
  const fliegt = (s, jetzt) => {
    const stoss = s.prall; s.prall = 0;
    const teil = s.steht || !s.schlaff ? s.schlaff && !s.tot && s.liegt < STEHT_AUF ? "auf" : "boden" : stoss ? s.vy < -5.5 * welt.block ? "luft" : "hopp" : s.teil === "luft" ? "luft" : "hopp";
    if (teil !== s.teil || (stoss && !s.steht)){ s.teil = teil; s.seit = jetzt; if (teil === "luft" || !s.film) s.film = eins(filme.filter(f => f.bilder.length === 27)) ?? filme[0]; }
    const f = s.film, [ab, n] = FILM[teil], i = Math.floor(teil === "auf" ? (1 - s.liegt / STEHT_AUF) * n : (jetzt - s.seit) * TAKT), k = ab + (i < n ? i : n - 1 - (teil === "luft" || teil === "hopp" ? 3 - Math.abs((i - n + 1) % 6 - 3) : 0));
    if (f.bilder.length <= k && (frei > 0 || !f.bilder.length)) f.weiter.next();
    s.seite = (Math.sign(s.steht ? s.dreh : s.vdreh || s.vx) || 1) * (s.steht ? f.seite : 1); s.haltung = "schlaff";
    return f.bilder[Math.min(k, f.bilder.length - 1)];
  };
  const bewegt = (s, jetzt) => {
    const tut = s.liegt > 0 ? "duckt" : s.tut, [zahl, takt,, art] = BILDER[tut] ?? BILDER.steht, vorne = s.blickt === 0;
    if (tut !== s.haltung){ s.davor = s.haltung && s.bild; s.war = s.haltung; s.haltung = tut; s.seit = jetzt; }
    s.teil = s.film = null; s.seite = vorne ? 1 : s.richtung;
    const seit = jetzt - s.seit, n = Math.floor(tut === "geht" ? s.phase / Math.PI * 6 : tut === "wirft" ? (1 - s.rest / s.dauer) * zahl : (seit + (art === "ende" ? 0 : s.takt)) * takt), m = zahl > 1 ? n % (2 * zahl - 2) : 0;
    const nr = art === "ende" ? Math.min(zahl - 1, n) : art ? (m < zahl ? m : 2 * zahl - 2 - m) : n % zahl;
    return (s.davor && seit < .1 && hole(`${s.war}>${tut}`, frei > 1, tut, vorne, nr, s.davor.haltung)) || hole(`${tut} ${nr}${vorne ? " vorne" : ""}`, frei > 0 || !s.bild, tut, vorne, nr, null);
  };
  K.zeige = s => {
    if (s.element.hidden || (K.lahm && s.bild && (nr + s.nr) % 2)) return;      // auf langsamen Rechnern bekommt jeder nur jedes zweite Mal ein neues Bild
    const b = (s.schlaff || s.liegt > .3 ? fliegt : bewegt)(s, performance.now() / 1000), { canvas } = s.c, mass = `${s.seite * s.gross} ${s.gross}`;
    if (mass !== s.mass) canvas.style.scale = s.mass = mass;
    if (!b || b === s.bild) return;
    s.bild = b; if (canvas.width !== g) canvas.width = canvas.height = g; else s.c.clearRect(0, 0, g, g);
    s.c.drawImage(b.bild, 0, 0);
  };
  // Das erste Bild dauert am längsten. Deshalb kommt es, bevor sich etwas bewegt
  for (const g of [A, Z]){ yield; g.male(Object.assign(vorbild(), { tut: "steht", links: g.links })); g.figur.renderPaused = true; g.figur.render(); }
  // Spoke und der Commander sind echte 3D-Figuren. Ist der Rechner langsam, kommen sie abwechselnd dran
  [A, Z].forEach((g, i) => { const { male, figur } = g; g.male = () => { figur.canvas.style.scale = g.gross; if (bildzeit > .021 && (nr + i) % 2 && g.war === g.element.hidden) return; g.war = g.element.hidden; male(); const an = !figur.renderPaused; figur.renderPaused = true; if (an) figur.render(); }; });
}
function neuerSoldat(K, q){
  const { M, A } = K, s = neues("skin soldat", M.breit, M.hoch, { bildBreit: M.bildBreit, bildHoch: M.bildHoch, voll: 5, von: A.von, bis: A.bis, boden: A.boden, gross: 1, phase: zufall(0, 9), takt: zufall(0, 9), nr: K.leute.length }, gaeste);
  s.c = leinwand(1, 1); s.element.append(s.c.canvas); s.element.hidden = true; s.male = () => K.zeige(s);
  s.punkt = () => [s.x + s.richtung * .45 * welt.block, s.y - 1.3 * welt.block];
  K.leute.push(s); return s;
}

// ---------- Was alle Gäste tun ----------
const greifbar = g => g.da && g.steht && !g.schlaff && !g.tot && !g.weg && !g.geschuetzt && !g.fluegel && !g.element.hidden;
// Was eine Figur nacheinander tut: Erst springt sie aus dem Portal q zur Stelle x, dann sagt befehl(), was gerade dran ist.
// Ändert sich die Lage oder fliegt sie schlaff herum, bricht das ab, und es geht von dort aus neu los
function* dienst(K, g, befehl, q, x = eben(K, q.x)){
  let tun = komme(K, g, q, x), phase = K.phase;
  try {
    for (let dt = 0; !g.tot && !g.weg; dt = yield){
      if (g.schlaff){ tun?.return(); tun = null; Object.assign(g, { da: true, gross: 1, blickt: undefined }); continue; }
      if (g.da && phase !== K.phase){ tun?.return(); tun = null; }
      if (!tun){ phase = K.phase; tun = befehl(K, g); }
      if (tun.next(dt).done) tun = null;
      // Die Schritte von so vielen Soldaten wären zu laut, es klappert nur ab und zu eine Rüstung
      if (g.c && g.vx){ const n = Math.floor(g.phase / Math.PI); g.phase += dt * Math.abs(g.vx) / welt.block * 5; g.vx = 0; if (n !== Math.floor(g.phase / Math.PI) && Math.random() < .3) welt.klang("ruestung", g.x, g.y, { laut: .14, abstand: .12 }); }
    }
  } finally { tun?.return(); }
}
// Aus dem Portal heraus: erst in der Fläche, dann im Sprung hinunter. Ist die Fläche klein, wächst er auf dem Weg
function* komme(K, g, q, x){
  yield* bis(() => q.an || q.zu, 9); yield* warte(zufall(.15, .45));
  const B = welt.block, von = q.y - q.n, klein = Math.min(1, (q.ze - 2) * q.n / (g.hoch * 1.06 * B)), y = grund(x, buehne(K.S)[2] * B), vy = -zufall(5, 7) * B, zug = FALL * B, dauer = (-vy + Math.sqrt(vy * vy + 2 * zug * Math.max(0, y - von))) / zug, rolle = g.c && Math.random() < .5;
  const stell = (zx, zy, gross) => { g.gross = gross; g.x = zx; g.y = zy + g.hoch * B / 2 * (1 - gross); };
  stell(q.x, von, klein); Object.assign(g, { steht: false, geschuetzt: true, tut: "duckt", blickt: 0, dreh: 0, richtung: Math.sign(x - q.x) || eins([-1, 1]) }); g.element.style.opacity = 0; g.element.hidden = false;
  welt.klang("portal-raus", q.x, von, { laut: g.c ? .45 : .9, abstand: .06 }); welt.funken(q.x, von - .5 * q.h, GLUT, 14); blitze(q);
  for (let t = 0; t < 1;){ t = Math.min(1, t + (yield) / .3); g.element.style.opacity = t; }
  g.element.style.opacity = ""; g.blickt = undefined; g.tut = "springt";
  for (let t = 0; t < dauer;){
    t = Math.min(dauer, t + (yield)); stell(q.x + (x - q.x) * t / dauer, von + vy * t + zug / 2 * t * t, klein + (1 - klein) * Math.min(1, 1.4 * t / dauer));
    if (rolle) g.dreh = g.richtung * 360 * Math.min(1, t / dauer * 1.15); else if (g.c && vy + zug * t > 6 * B) g.tut = "faellt";
  }
  Object.assign(g, { y, dreh: 0, gross: 1, steht: true, geschuetzt: false, da: true });
  for (const a of g.c ? [-.45, .45] : [-1, -.5, .5, 1]) welt.staub(g.x + a * B, g.y);
  welt.klang("sturz", g.x, g.y, { laut: g.c ? .35 : .8, hoch: zufall(.7, .85), abstand: .05 }); welt.klang("ruestung", g.x, g.y, { laut: g.c ? .35 : .7, abstand: .05 });
  if (!g.c) welle(g.x, g.y - .1 * B);
  yield* mache(g, "duckt", .4); g.tut = "steht";
}

// ---------- Die Soldaten ----------
function* soldat(K, s){
  yield* falle(s);
  yield* (K.phase === "kampf" ? kaempfe : K.phase === "orbital" ? fluechte : K.phase === "rueckzug" ? ziehAb : tritAn)(K, s);
}
// Jeder sucht sich den nächsten freien Platz um den Skin herum. ab: so weit weg steht der erste
function platz(K, s, ab){
  const B = welt.block, [l, r] = buehne(K.S), x = (K.w ?? K.tor).x, eng = (handy.matches ? .85 : 1.3) * B, orte = [], besetzt = [...K.leute, K.A, K.Z].filter(z => z !== s && !z.tot && !z.weg && z.platz).map(z => z.platz);
  for (let i = 0; i < 60 && orte.length < besetzt.length + 3; i++){ const o = x + (i % 2 ? 1 : -1) * (ab * B + (i >> 1) * eng); if (o > l + .6 * B && o < r - .6 * B && flach(K, o)) orte.push(o); }
  return s.platz = orte.filter(o => !besetzt.some(b => Math.abs(b - o) < .9 * eng)).sort((a, b) => Math.abs(a - s.x) - Math.abs(b - s.x))[0] ?? s.x;
}
function* tritAn(K, s){
  const x = platz(K, s, 3.2);
  if (Math.abs(x - s.x) > .5 * welt.block) yield* geh(s, x, zufall(3, 4.2));
  s.richtung = nach(s, (K.w ?? K.tor).x); yield* tu(s, eins(["steht", "steht", "umsehen"]), zufall(.7, 1.5));
}
// Sie laufen unter ihm her und schauen hinauf. Ist er am Boden, greifen die nächsten drei an
function* kaempfe(K, s){
  const { w } = K, B = welt.block;
  if (!w || w.tot || w === gehalten) return yield* tu(s, eins(["umsehen", "steht", "schwert"]), zufall(.5, 1.1));
  const gezielt = () => w.ziel === s, unten = w.steht && !w.schwebt && Math.abs(w.y - s.y) < 1.5 * B, vorn = unten && K.leute.filter(z => greifbar(z) && Math.abs(z.x - w.x) < Math.abs(s.x - w.x)).length < 3;
  if (gezielt()){ for (s.tut = "schaut"; gezielt();){ s.richtung = nach(s, w.x); yield; } return; }
  if (vorn && Math.abs(w.x - s.x) < 1.5 * B) return yield* schlage(K, s);
  const ende = K.zeit + zufall(.7, 1.3), ort = platz(K, s, unten ? 2.2 : 1);
  if (Math.abs((vorn ? w.x : ort) - s.x) > .7 * B) yield* geh(s, () => gezielt() || K.zeit > ende ? null : vorn ? w.x + nach(w, s.x) * 1.15 * B : ort, zufall(4, 5.4));
  s.richtung = nach(s, w.x); yield* solange(tu(s, unten ? eins(["steht", "schwert"]) : eins(["schaut", "schaut", "schwert", "umsehen"]), zufall(.3, .9)), () => !gezielt());
}
// Ein Hieb. Hat der Skin nur noch wenige Herzen, wehrt er ihn ab
function* schlage(K, s){
  const { w } = K, B = welt.block; s.richtung = nach(s, w.x);
  const hieb = mache(s, "schwert", .8); hieb.next();
  for (let t = 0, traf = false; w.ziel !== s;){
    const dt = yield; t += dt;
    if (!traf && t > .42){
      traf = true; welt.klang("hieb", s.x, s.y, { laut: .35, abstand: .06 });
      if (Math.abs(w.x - s.x) < 1.7 * B && Math.abs(w.y - s.y) < 1.3 * B && !w.schlaff && !w.tot && !w.schwebt && w !== gehalten){ if ((w.leben ?? 10) > 4) verletze(w, 1); welt.klang("klirr", w.x, w.y, { laut: .5, abstand: .08 }); welt.funken((w.x + s.x) / 2, w.y - 1.1 * B, HIEB, 8); }
    }
    if (hieb.next(dt).done) break;
  }
  yield* solange(tu(s, "steht", zufall(.15, .7)), () => w.ziel !== s);
}
// Das TNT kommt: Erst schauen sie hoch, dann rennen sie durcheinander. Nur ein paar bringen sich in Sicherheit
function* fluechte(K, s){
  const B = welt.block, [l, r] = buehne(K.S), rein = x => klemme(x, l + .5 * B, r - .5 * B), weg = nach({ x: K.einschlag }, s.x);
  yield* tu(s, "schaut", zufall(.6, 1.3));
  if (Math.random() < .3) yield* geh(s, rein(K.einschlag + weg * (K.weit + zufall(3, 7)) * B), 5.5);
  else for (let i = 0; i < 3; i++) yield* geh(s, rein(K.einschlag + zufall(-.85, .85) * K.weit * B), zufall(4.5, 6));
  for (;;) yield* tu(s, "duckt", 1);
}
// Mit einer Enderperle ins nächste Portal
function* ziehAb(K, s){
  const B = welt.block, offen = K.portale.filter(q => q.an && !q.zu && q !== K.auf); yield* tu(s, "umsehen", zufall(.2, .9));
  const q = s.flucht = offen.filter(q => !q.zu).sort((a, b) => Math.abs(a.x - s.x) - Math.abs(b.x - s.x))[0];
  if (q){ yield* wirf(s, { x: q.x, y: q.y - q.n + 1 }); blitze(q); for (let t = 0; t < 1;){ t = Math.min(1, t + (yield) / .3); s.gross = 1 - .6 * t; s.element.style.opacity = 1 - t; } } else perlenstaub(s, "perle-weg");
  s.element.hidden = true; s.weg = true;
}

// ---------- Spoke und der Commander ----------
function* anfuehrer(K, g){
  const { w, tor, A, Z } = K; yield* falle(g);
  if (K.phase !== "ankunft" && K.phase !== "antreten") return yield* entfuehre(K, g);
  g.richtung = nach(g, (w ?? tor).x);
  if (g === A || K.phase === "ankunft") return yield* tu(g, "steht", .5);
  yield* tu(Z, "umsehen", .8); yield* tu(Z, "schwert", .45); K.los = true; yield* tu(Z, "schwert", 1);
}
// Jeder holt sich einen Truthahn, leint ihn an und zieht ihn zum Tor. Wird er dabei getroffen, ist der Truthahn wieder frei, und er versucht es noch einmal. Ist keiner da, fliegt er ohne davon
function* entfuehre(K, g){
  const B = welt.block, { S, tor, A, Z } = K, mit = g === A ? Z : A, [l, r] = buehne(S), frei = tiere(S), da = t => tiere(S).includes(t);
  const t = K.zeit < 22 && K.phase !== "rueckzug" && (frei.includes(g.opfer) ? g.opfer : frei.filter(t => t !== mit.opfer || mit.weg).sort((a, b) => Math.abs(a.x - g.x) - Math.abs(b.x - g.x))[0]);
  // Für ihn ist keiner mehr da: Er wartet auf den anderen
  if (!t && K.zeit < (mit.opfer && !mit.weg && !mit.fluegel ? 22 : 3)){ g.richtung = nach(g, mit.x); return yield* tu(g, eins(["umsehen", "steht", "schwert"]), .7); }
  try {
    if (t){
      g.opfer = t;
      if (!(yield* geh(g, () => da(t) ? t.x - nach(g, t.x) * B : null, 5))) return;
      g.richtung = nach(g, t.x); yield* tu(g, "setzt", .4);
      if (!da(t) || Math.abs(t.x - g.x) > 2.5 * B) return;
      unterbrich(t); t.partner = t.ziel = null; t.ablauf = anDerLeine(t, g); t.ablauf.next();
      welt.klang("leine", g.x, g.y); welt.klang("huhn-weh", t.x, t.y, { hoch: .8 });
      const ab = (g === A ? 1.7 : 2.8) * B, seite = nach(tor, g.x), x = klemme(tor.x + (Math.abs(g.x - tor.x - seite * ab) < 2.5 * B ? -seite : seite) * ab, l + .6 * B, r - .6 * B);
      yield* geh(g, () => g.fang ? x : null, g === A ? 2.6 : 3.2);
      if (g === A && K.w && K.maces > 0 && A.links === "totem") yield* solange(tu(g, "jubeln", 5), () => g.fang && K.maces > 0 && K.zeit < 9);      // Spoke freut sich zu früh
      if (!g.fang) return;
    }
    yield* durchsTor(K, g);
  } finally { if (g.fang) unterbrich(g.fang); }
}
// Mit Elytra und Raketen im Bogen hinauf ins Tor, der Truthahn baumelt darunter
function* durchsTor(K, g){
  const B = welt.block, { tor } = K, ziel = { x: tor.x, y: tor.y - tor.h / 2 }, [l, r] = buehne(K.S), d = -nach(g, ziel.x);
  g.richtung = d;
  yield* mitFluegeln(g, function* (){
    const p = mitte(g);
    if (!(yield* fliege(g, flugweg(p, d).nach({ x: p.x + d * .4 * B, y: p.y - 2.4 * B }, { x: klemme(ziel.x + d * 5 * B, l + B, r - B), y: ziel.y + .8 * B }, ziel, 1).punkte, false, 7))) return;
    g.klein = true; blitze(tor); welt.klang("perle-weg", ziel.x, ziel.y); welt.funken(ziel.x, ziel.y, GLUT, 30);
    for (let t = 0; t < 1;){ t = Math.min(1, t + (yield) / .5); g.einzug = t; g.gross = 1 - .65 * t; g.element.style.opacity = 1 - t * t; }
    g.element.hidden = true; g.element.style.opacity = ""; Object.assign(g, { weg: true, gross: 1, einzug: 0 });
    if (g.fang) raube(K, g.fang);
  });
  if (K.weg && !tor.zu) geheZu(K, tor);
}
// Der Truthahn hängt mit dem Hals am Strick: Am Boden wird er gezogen und hüpft hinterher, in der Luft baumelt er
function* anDerLeine(t, g){
  const B = welt.block, leine = bau("div", "leine"), tier = t.element.firstChild, { male } = t, hals = .53 * t.hoch * B, oy = t.hoch * B / 2 - hals;
  let x = t.x + t.richtung * .2 * B, y = t.y - hals, vx = 0, vy = 0, hopp = .1, grad = 0, seil = 1.45 * B, [ax, ay] = g.punkt("holz", [0, 0, 0]);
  g.fang = t; t.element.style.zIndex = leine.style.zIndex = 1; Object.assign(t, { schwebt: true, liegt: 0, vx: 0 }); t.male = () => { male(); if (g.gross < 1) tier.style.scale = `${t.richtung * g.gross} ${g.gross}`; };
  try {
    for (;;){
      const bei = g.element.parentNode; if (leine.parentNode !== bei) bei.append(leine, t.element);      // beim Fliegen vor den Links
      leine.style.width = Math.hypot(x - ax, y - ay) + "px"; leine.style.transform = `translate(${ax}px,${welt.oben + ay}px) rotate(${Math.atan2(y - ay, x - ax)}rad)`; leine.style.opacity = t.element.style.opacity = g.element.style.opacity;
      const dt = yield, [hx, hy] = g.punkt("holz", [0, 0, 0]), m = mitte(g), e = g.einzug, zx = hx + (m.x - hx) * e - ax, zy = hy + (m.y - hy) * e - ay; seil += ((g.tut === "jubeln" ? 2.7 : g.steht ? 1.5 : 2.1) * B - seil) * Math.min(1, 9 * dt);
      const lang = seil * (1 - e), tief = grund(t.x, t.y) - hals, n = Math.max(1, Math.ceil(dt / .012)), h = dt / n || .001;
      let unten = false, straff = false; const flott = (g.steht ? 4.5 : 12) * B;      // am Boden reißt ihn keiner in die Luft
      for (let i = 0; i < n; i++){
        const x0 = x, y0 = y; ax += zx / n; ay += zy / n; vy += 30 * B * h; x += vx * h; y += vy * h;
        const d = Math.hypot(x - ax, y - ay); if (d > lang){ straff = true; x = ax + (x - ax) * lang / d; y = ay + (y - ay) * lang / d; }
        if (y > tief){ y = tief; unten = true; }
        vx = klemme((x - x0) / h, -flott, flott) * (unten ? .92 : .985); vy = klemme((y - y0) / h, -flott, 14 * B) * .985;
      }
      if ((hopp -= dt) < 0){ hopp = zufall(.18, .42); if (unten){ vy = -zufall(2.5, 4.5) * B; if (!straff) vx = nach({ x: ax }, x) * zufall(3, 4.5) * B; } else vx += zufall(-2.5, 2.5) * B; }      // er will weg
      if (unten && Math.abs(ax - x) > .3 * B) t.richtung = Math.sign(ax - x);
      grad += ((unten ? 0 : Math.atan2(ax - x, Math.max(.1, y - ay)) * 50 + Math.sin(performance.now() / 70) * 5) - grad) * Math.min(1, 12 * dt);
      const a = grad * Math.PI / 180, ox = t.richtung * .2 * B; t.steht = unten; t.tut = "steht";
      halte(t, x - ox * Math.cos(a) + oy * Math.sin(a), y - ox * Math.sin(a) - oy * Math.cos(a), grad);
    }
  } finally { leine.remove(); ebene.append(t.element); t.male = male; t.element.style.opacity = t.element.style.zIndex = ""; t.tut = t.steht ? "steht" : "faellt"; g.fang = null; }
}
// Weg ist er. „Alles wieder heil“ holt ihn sofort zurück, sonst kommt er eine Weile nach der Szene von allein wieder
function raube(K, t){ unterbrich(t); ohneHerzen(t); Object.assign(t, { tot: K, steht: false, vx: 0 }); t.element.hidden = true; K.geraubt.push(t); }
function bringe(K, t){
  if (t.tot !== K) return;
  Object.assign(t, { tot: false, leben: undefined }); if (t.heim) t.heim(); else stelle(t, Math.random());
  t.element.hidden = false; perlenstaub(t, "perle-da");
}

// ---------- Der Skin der Seite ----------
// Wird er gestört, geworfen oder getroffen, fängt das hier von vorn an. Wie weit er ist, steht in K, deshalb macht er dort weiter
function* held(K){
  const { w } = K;
  for (; !K.ende && K.phase !== "ende"; yield){
    const davor = K.phase === "ankunft" || K.phase === "antreten";
    if (K.phase === "kampf" && K.weg && !K.reserve && K.leute.every(s => s.tot || s.weg)) K.phase = "rueckzug";      // alle besiegt
    if (davor) yield* staune(K); else if (K.phase !== "kampf") yield* K.fertig ? mache(w, "steht", .3) : raeumeAuf(K);
    else if (K.maces > 0) yield* luftkampf(K);
    else if (K.zugabe && K.zeit - K.gelandet > 5.5) Object.assign(K, { maces: K.zugabe, zugabe: 0, anlauf: 0, gelandet: undefined });      // noch einmal hoch
    else if ((K.weg && !K.zugabe && K.zeit - K.gelandet > 1.5) || K.zeit > 38) yield* rufeOrbital(K); else yield* bodenkampf(K);
  }
}
// Er sieht sie kommen und zieht sein Schwert
function* staune(K){
  const { w, phase, A } = K; if (A.da && w.waffe !== "schwert"){ w.waffe = "schwert"; welt.klang("schwert-raus", w.x, w.y, { laut: .8 }); }
  w.richtung = nach(w, (A.da ? A : K.neu ?? w).x); yield* solange(mache(w, A.da ? "steht" : "schaut", .6), () => K.phase === phase);
}
// Auf wen er sich stürzt: einmal auf Spoke, solange der sein Totem hat, sonst dorthin, wo viele stehen, aber nicht zweimal an dieselbe Stelle
function opfer(K, x){
  const { A, w } = K, B = welt.block, { links, rechts } = luftraum(w), da = K.leute.filter(s => greifbar(s) && s.x > links - .5 * B && s.x < rechts + .5 * B);
  if (K.getroffen > 0 && A.links === "totem" && greifbar(A)) return A;
  const wert = s => da.filter(z => Math.abs(z.x - s.x) < 2.5 * B).length + Math.min(5, Math.abs(s.x - x) / B) * .6;
  return da.sort((a, b) => wert(b) - wert(a))[0];
}
// Hoch mit der Elytra und mit dem Mace herunter. Der Schlag wirft alle daneben um und ihn selbst wieder in die Luft, dann kommt der nächste dran
function* luftkampf(K){
  const { w } = K, B = welt.block, raum = luftraum(w), { links, rechts, decke } = raum, H = w.hoch * B / 2, rein = x => klemme(x, links, rechts);
  if ((K.anlauf = (K.anlauf ?? 0) + 1) > 4) K.maces = 0;
  w.waffe = undefined; w.richtung = w.x * 2 > links + rechts ? -1 : 1;
  yield* mitFluegeln(w, function* (vorne){
    let p = mitte(w), v = w.richtung;
    for (let runde = 0; runde < 10 && K.maces > 0 && K.phase === "kampf" && (K.reserve || K.leute.some(s => !s.tot && !s.weg)); runde++){
      const t = opfer(K, p.x), seite = nach(p, (t ?? { x: p.x + v * B }).x), x = rein(t ? t.x - seite * 1.4 * B : p.x + v * 4 * B), y = decke + zufall(.2, 1.4) * B;
      const da = yield* fliege(w, flugweg(p, v).nach(runde ? { x: p.x + v * 2.2 * B, y: p.y } : { x: p.x + v * .3 * B, y: p.y - 3 * B }, { x: x - seite * 2.5 * B, y }, { x, y }, .8).punkte, false, 14);
      if (!da) return;
      const z = t && greifbar(t) ? t : opfer(K, w.x);
      if (z && (yield* sturzflug(w, z, da, z === K.A ? 10 : Math.random() < .7 ? 6 : 4))){
        K.maces--; K.getroffen = (K.getroffen ?? 0) + 1;
        for (const s of K.leute) if (greifbar(s) && Math.abs(s.x - z.x) < 2.8 * B && Math.abs(s.y - z.y) < 2 * B){ const d = nach(z, s.x); verletze(s, 1); schleudere(s, d * zufall(4, 8) * B, -zufall(6, 10) * B, d * zufall(200, 420)); }
        welle(w.x, w.y, vorne); welt.funken(w.x, w.y, WIND, 24);
        const von = mitte(w), grad = w.dreh, weg = w.richtung, hoch = decke + zufall(.4, 2.6) * B; w.tut = "salto";
        for (let t = 0; t < 1;){ t = Math.min(1, t + (yield) / .55); halte(w, rein(von.x - weg * 2 * B * t), von.y + (hoch - von.y) * (1 - (1 - t) ** 2), grad - weg * (grad * weg + 270) * t); }
        w.richtung = -weg; w.dreh = -90 * weg;
      } else if (z?.partner === w) z.partner = null;
      w.tut = "fliegt"; w.fluegel = true; p = mitte(w); v = w.richtung;
    }
    // Landen, am liebsten mitten zwischen den Soldaten
    const da = K.leute.filter(s => !s.tot && !s.weg), x = da.length ? da.reduce((a, s) => a + s.x, 0) / da.length : p.x, orte = landeplaetze(w, raum, p.x, 1.5, 99).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x)), ort = eins(orte.slice(0, 3)) ?? { x: rein(x), y: landung(w, rein(x), raum.grund - 1, true) }, s = nach(p, ort.x);
    if (!(yield* fliege(w, flugweg(p, v).nach({ x: p.x + v * 2 * B, y: p.y }, { x: ort.x - s * 2.5 * B, y: ort.y - H - .3 * B }, { x: ort.x, y: ort.y - H }).punkte, true, 12))) return;
    Object.assign(w, { x: ort.x, y: ort.y, dreh: 0, vx: 0, vy: 0, auf: null, steht: true, schwebt: false, geist: false }); welt.staub(w.x, w.y);
  });
}
// Am Boden mit dem Schwert: immer auf den nächsten zu, jeder Hieb wirft bis zu zwei um
function* bodenkampf(K){
  const { w } = K, B = welt.block; w.waffe = "schwert"; K.gelandet ??= K.zeit;
  const da = () => K.leute.filter(s => greifbar(s) && Math.abs(s.y - w.y) < 1.5 * B).sort((a, b) => Math.abs(a.x - w.x) - Math.abs(b.x - w.x)), s = da()[0];
  if (!s) return yield* mache(w, "umsehen", .3);
  for (let t = 0; t < 1 && greifbar(s) && Math.abs(s.x - w.x) > 1.4 * B; t += yield) if (w.steht){ w.richtung = nach(w, s.x); w.tut = "geht"; gehe(w, 4); if (w.tut === "steht") break; }
  w.vx = 0; if (!w.steht) return; w.richtung = nach(w, s.x);
  const hieb = mache(w, "schwert", .7); hieb.next();
  for (let t = 0, traf = false;;){
    const dt = yield; t += dt;
    if (!traf && t > .4){ traf = true; for (const z of da().filter(z => (z.x - w.x) * w.richtung > -.3 * B && Math.abs(z.x - w.x) < 2 * B).slice(0, 2)){ verletze(z, 2); schleudere(z, w.richtung * zufall(6, 10) * B, -zufall(6, 9) * B, w.richtung * zufall(200, 420)); welt.funken(z.x, z.y - B, HIEB, 18); welt.klang("klirr", z.x, z.y, { abstand: .05 }); } }
    if (hieb.next(dt).done) break;
  }
}
// Er wirft die Angel in die Menge und bringt sich auf einem Portal in Sicherheit, dann kracht es
function* rufeOrbital(K){
  const { w, S } = K, B = welt.block, { links, rechts, grund: y } = luftraum(w), da = K.leute.filter(s => !s.tot && !s.weg), menge = da.length ? da.reduce((a, s) => a + s.x, 0) / da.length : w.x;
  const x = klemme(Math.abs(menge - w.x) < 2.2 * B ? w.x + nach(w, menge) * 2.6 * B : menge, links, rechts); w.waffe = undefined;
  if (laeuft()) return yield* mache(w, "schaut", .5);
  yield* angle(w, { x, y: landung(w, x, y - 1, true) });
  if (K.phase !== "kampf" || laeuft()) return;
  K.einschlag = x; K.weit = S.hoehle || handy.matches ? 2.6 : 4.4; K.schlag = feuere(w, { art: "nuke", x, weit: K.weit * B, schone: true }); K.phase = "orbital";
  const q = naechstes(K); if (q) yield* aufPortal(K, q);
  while (!K.schlag.bereit){ w.richtung = nach(w, x); yield* mache(w, "umsehen", .4); }
}
// Steht er auf diesem Portal, sieht man ihn: Darüber ist noch Himmel, und in der Höhle sind da keine Knöpfe
const frei = (K, q) => K.S.hoehle ? buehne(K.S)[2] - (q.y - q.h) / welt.block < 6.8 : welt.oben + q.y - q.h - scrollY > 2.2 * welt.block;
const naechstes = K => K.portale.filter(q => q.an && !q.zu).sort((a, b) => frei(K, b) - frei(K, a) || Math.abs(a.x - K.w.x) - Math.abs(b.x - K.w.x))[0];
const stein = q => Math.floor(q.sp / 2), steinX = q => q.x - q.b / 2 + (stein(q) + .5) * q.n;      // der oben in der Mitte
function* aufPortal(K, q){
  const { w } = K, ort = { x: steinX(q), y: q.y - q.h }; K.auf = q;
  yield* wirf(w, ort); Object.assign(w, { y: ort.y, schwebt: true, steht: true, dreh: 0 });
}
// Mit Enderperlen von Portal zu Portal. Während der Rahmen unter ihm zerfällt, fliegt schon die nächste Perle
function* raeumeAuf(K){
  const { w } = K;
  if (!K.gewonnen){ K.gewonnen = true; yield* mache(w, "jubeln", 2.4); }
  for (; K.hand > 0 && K.phase !== "ende"; K.hand--){
    const steht = K.auf && !K.auf.zu && w.schwebt && Math.abs(w.x - steinX(K.auf)) < 2, q = steht ? K.auf : naechstes(K);
    if (!q || (K.hand < 3 && !frei(K, q))){ K.hand = 0; break; }
    if (!steht) yield* aufPortal(K, q);
    const riss = bau("canvas", "riss"), c = riss.getContext("2d"), saat = Math.random() * 9; riss.width = riss.height = 16;
    Object.assign(riss.style, { left: steinX(q) - q.n / 2 + "px", top: welt.oben + q.y - q.h + "px", width: q.n + "px", height: q.n + "px" }); ebene.append(riss);
    Object.assign(w, { tut: "graebt", tiefer: 1, vx: 0 });
    try { for (let t = 0, stufe = 0; t < .85 && !q.zu; t += yield){ const n = Math.ceil(t / .85 * 5); if (n > stufe){ stufe = n; maleRiss(c, n, saat); welt.klang("hacke-stein", w.x, w.y, { laut: .6 }); welt.funken(w.x, w.y, DUNKEL, 4); } } } finally { riss.remove(); }
    if (!q.zu) geheZu(K, q);
  }
  const raum = luftraum(w), ort = landeplaetze(w, raum, (K.tor.x + w.x) / 2, 0, 99).sort((a, b) => Math.abs(a.x - w.x) - Math.abs(b.x - w.x))[0] ?? { x: w.x, y: landung(w, w.x, raum.grund - 1, true) };
  yield* wirf(w, ort); Object.assign(w, { schwebt: false, steht: true, y: ort.y }); K.auf = null; welt.staub(w.x, w.y);
  yield* mache(w, "jubeln", 1.6); K.fertig = true;
}
