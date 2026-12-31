// Der Skin, der auf der Blockwelt herumläuft, und alles, was er dort macht. Laufen, Fallen und Werfen stehen in leben.js.
import { bau } from "/blockwelt.js";
import { wesen, welt, ebene, gehalten, kisten, ruhig, handy, zufall, eins, FALL, spalte, neues, neuerTruthahn, stelle, gehe, landung, messe, steige, unterbrich, legeBretter, setzeBrett } from "/leben.js";
import { zielpunkt, feuere, setzeSchnur, heile, lagen, uebernimm } from "/kanone.js";
import { setzeWind } from "/sounds.js";

const LILA = ["#b06bff", "#6d2fc4", "#e0b8ff"], NASS = ["#5fa8e8", "#2f6fc0", "#bfe4ff"], GOLD = ["#ffd66b", "#f0a92e", "#c98bff"], FEUER = ["#ffb13d", "#ff7a2e", "#fff2c4", "#8d93a3"], WIND = ["#ffffff", "#cfe3ff"], BRUCH = ["#6b4a2f", "#8f6a44", "#e9ecf5"], KRIT = ["#ffffff", "#ffe08a", "#ffb13d", "#c98bff"], SPAENE = ["#a27c4d", "#7d5c36", "#b98f5b"];
// Kurze Emotes an Ort und Stelle, mit ihrer Dauer in Sekunden. Die Haltung dazu steht in male()
const EMOTES = { laptop: 5.8, winken: 2.8, ducken: 1.8, huepfen: 1.6, umsehen: 2.4, tanzen: 4.4, sitzen: 5, verbeugen: 2, klatschen: 2.2, schwert: 2.4, jubeln: 1.3 };
// Lange Auftritte, bei denen er sich bewegt: Generatoren, siehe fuehreAuf() in leben.js. yield antwortet mit der vergangenen Zeit
const AUFTRITTE = { klettern, wasser, salto, schlafen, feuerwerk, perle, elytra, mace, graben, kanone, reparieren, aufstieg };
const HIER = ["laptop", "winken", "winken", "ducken", "huepfen", "umsehen", "tanzen", "sitzen", "verbeugen", "klatschen", "schwert", "salto", "schlafen", "feuerwerk"];

function* warte(sekunden){ while (sekunden > 0) sekunden -= yield; }
function* mache(w, tut, sekunden = EMOTES[tut]){ w.tut = tut; w.vx = 0; w.dauer = w.rest = sekunden; while (w.rest > 0) w.rest -= yield; }
// Springt im Bogen an eine Stelle. unterwegs(t): von 0 bis 1
function* springe(w, x, y, hoch, dauer, unterwegs){
  const x0 = w.x, y0 = w.y;
  w.schwebt = true;
  for (let t = 0; t < 1;){
    t = Math.min(1, t + (yield) / dauer);
    w.x = x0 + (x - x0) * t; w.y = y0 + (y - y0) * t - 4 * hoch * t * (1 - t);
    unterwegs?.(t);
  }
  w.vx = w.vy = 0; w.schwebt = false;
}
// Läuft auf den Beinen zu x. Antwortet mit false, wenn der Weg versperrt ist
function* laufe(w, x){
  w.ziel = null; w.tut = "geht"; w.stoesst = false;
  for (let zeit = 0; zeit < 14;){
    const weit = x - w.x;
    if (w.steht && Math.abs(weit) < welt.block * .12){ w.x = x; w.vx = 0; w.tut = "steht"; return true; }
    if (w.steht){
      w.richtung = Math.sign(weit); gehe(w, w.tempo * 1.25);
      if (w.tut === "steht") return false;
    }
    zeit += yield;
  }
  return false;
}

// ---------- Hochbauen ----------
const imFeld = (w, x) => x > Math.max(welt.block * .3, w.von ?? 0) && x < Math.min(welt.breite - welt.block * .3, w.bis ?? Infinity);
// Ist über dem Boden in Spalte s bis zur Reihe r alles frei? durch: feste Dinge auf der Seite stören nicht
function schacht(w, s, von, r, durch){
  const B = welt.block;
  if (!imFeld(w, (s + .5) * B) || !welt.fest(s, von)) return false;
  for (let i = von - 1; i >= r - 2; i--) if (welt.fest(s, i)) return false;
  return durch || !kisten.some(k => k.r > s * B - 2 && k.l < (s + 1) * B + 2 && k.u > (r - 1.9) * B && k.o < von * B - 2);
}
// Wo er hochklettern kann: am liebsten auf die Uhr, sonst auf die Links
function kletterziel(w){
  const B = welt.block, von = Math.round(w.y / B), hoch = k => w.y - k.o > 1.6 * B && k.o + welt.oben > 1.9 * B;
  const alle = [...new Set(kisten.filter(k => hoch(k) && k.element !== w.auf?.element).map(k => k.element))];
  const uhren = alle.filter(e => e instanceof HTMLCanvasElement);
  for (const element of [...uhren, ...alle.filter(e => !uhren.includes(e)).sort(() => Math.random() - .5)]){
    const teile = kisten.filter(k => k.element === element), l = Math.min(...teile.map(k => k.l)), r = Math.max(...teile.map(k => k.r)), o = Math.min(...teile.map(k => k.o));
    if (r < 0 || l > welt.breite) continue;
    const oben = teile.filter(k => k.o < o + .5 * B), a = Math.min(...oben.map(k => k.l)), b = Math.max(...oben.map(k => k.r)), reihe = Math.floor(o / B);
    const rein = Math.min(.8 * B, (b - a) / 2), nah = x => Math.abs((x + .5) * B - w.x);
    // Oben darf nichts anderes im Weg sein, zum Beispiel der nächste Link
    const platz = x => !kisten.some(k => k.element !== element && k.l < x + .4 * B && k.r > x - .4 * B && k.u > o - 1.9 * B && k.o < o);
    const plaetze = [[Math.floor(l / B) - 1, a + rein], [Math.floor(l / B) - 2, a + rein], [Math.ceil(r / B), b - rein], [Math.ceil(r / B) + 1, b - rein]].filter(([s, x]) => platz(x) && schacht(w, s, von, reihe));
    // Kein Platz daneben (am Handy): dann baut er sich hinter der Uhr hoch
    if (!plaetze.length) for (let s = Math.floor(a / B); s * B < b; s++){ const x = Math.max(a + rein, Math.min(b - rein, (s + .5) * B)); if (platz(x) && schacht(w, s, von, reihe, true)) plaetze.push([s, x, true]); }
    plaetze.sort((p, q) => nah(p[0]) - nah(q[0]));
    if (plaetze.length) return { spalte: plaetze[0][0], x: plaetze[0][1], hinten: plaetze[0][2], y: teile.filter(k => k.l <= plaetze[0][1] && k.r > plaetze[0][1])[0]?.o ?? o, von, reihe };
  }
  return null;
}
function raeume(turm){                                 // von oben nach unten wieder abbauen
  turm.reverse().forEach((t, i) => setTimeout(() => t.weg(), 500 + i * 70));
}
// Baut sich mit Blöcken unter den Füßen hoch, bis er auf der Reihe steht. Man kann sie ihm unter den Füßen abbauen. pause: so viele Sekunden nach jedem Block
function* baueTurm(w, turm, s, von, reihe, beiStufe, pause = 0){
  const B = welt.block, oben = welt.oben, zahl = von - reihe, dauer = pause ? .36 : Math.max(.17, Math.min(.36, 4.2 / zahl));
  for (let r = von - 1; r >= reihe; r--){
    if (B !== welt.block || oben !== welt.oben) return false;       // das Fenster hat sich geändert
    let liegt = false;
    w.tut = "baut";
    yield* springe(w, (s + .5) * B, r * B, .3 * B, dauer, t => {
      if (liegt || t < .55) return;
      liegt = true;
      turm.push(setzeBrett(s, r));
    });
    beiStufe?.(r);
    if (pause){ w.tut = "steht"; yield* warte(pause * zufall(.7, 1.3)); }
    if (!turm.at(-1).da) return false;                 // gerade abgebaut, jetzt fällt er
  }
  return true;
}
function* klettern(w){
  const B = welt.block, ziel = kletterziel(w), turm = [];
  if (!ziel) return yield* wasser(w);
  if (!(yield* laufe(w, (ziel.spalte + .5) * B))) return;
  try {
    w.geist = !!ziel.hinten;
    if (!(yield* baueTurm(w, turm, ziel.spalte, ziel.von, ziel.reihe))) return;
    yield* warte(.15);
    w.richtung = Math.sign(ziel.x - w.x) || 1; w.tut = "springt";
    yield* springe(w, ziel.x, ziel.y, .5 * B, .3 + Math.abs(ziel.x - w.x) / B * .12, t => { if (ziel.hinten && t > .4) turm.at(-1).weg(); });      // sonst steckt er im obersten Block
    w.geist = false; w.tut = "steht";
  } finally { raeume(turm); }
  yield* mache(w, "jubeln");
  yield* mache(w, eins(["winken", "winken", "sitzen", "tanzen"]));
}

// ---------- Sprung mit dem Wassereimer ----------
function sprungstelle(w){                              // neben dem, worauf er steht
  const B = welt.block, element = w.auf?.element, teile = element ? kisten.filter(k => k.element === element) : [{ l: spalte(w.x) * B, r: (spalte(w.x) + 1) * B }];
  const l = Math.min(...teile.map(k => k.l)), r = Math.max(...teile.map(k => k.r)), stellen = [];
  for (const [x, rand] of [[l - .7 * B, l + .7 * B], [r + .7 * B, r - .7 * B]]){
    const y = landung(w, x, w.y);
    if (imFeld(w, x) && y - w.y > 2.2 * B) stellen.push({ x, y, rand: element ? rand : w.x });
  }
  if (!stellen.length && element){                     // Am Handy ist daneben kein Platz: dann hinter der Uhr herunter
    const x = Math.max(B * .5, Math.min(welt.breite - B * .5, w.x)), y = landung(w, x, w.y, true);
    if (y - w.y > 2.2 * B) stellen.push({ x, y, rand: w.x, hinten: true });
  }
  return stellen.sort((a, b) => Math.abs(a.x - w.x) - Math.abs(b.x - w.x))[0];
}
function* wasser(w){
  const B = welt.block, turm = [];
  try {
    if (!w.auf){                                       // erst einmal hoch hinaus
      const hier = spalte(w.x), von = Math.round(w.y / B), hoch = handy.matches ? 6 : 5;
      const s = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6].map(i => hier + i).find(s => schacht(w, s, von, von - hoch) && [s - 1, s + 1].some(n => schacht(w, n, von, von - hoch)));
      if (s === undefined) return yield* mache(w, "umsehen");
      if (!(yield* laufe(w, (s + .5) * B)) || !(yield* baueTurm(w, turm, s, von, von - hoch))) return;
    }
    const stelle = sprungstelle(w);
    if (!stelle) return yield* mache(w, "umsehen");
    if (Math.abs(stelle.rand - w.x) > 4 && !(yield* laufe(w, stelle.rand)) && !(w.steht && w.auf && Math.abs(stelle.x - w.x) < 3 * B)) return;      // steile Stufe kurz vor dem Rand: dann von hier
    yield* mache(w, "zielt", .7);
    w.richtung = Math.sign(stelle.x - w.x) || w.richtung; w.geist = !!stelle.hinten;
    yield* stuerze(w, stelle, { hoch: 5, dauer: .33 });
  } finally { raeume(turm); }
}
// Fällt zur Stelle und gießt kurz vor dem Boden das Wasser aus. hoch: Schwung nach oben, klappt: false = das Wasser landet daneben
function* stuerze(w, stelle, { hoch, dauer, klappt = true, salto: dreht, vor = ebene }){
  const B = welt.block, x0 = w.x;
  dauer ??= (hoch + Math.sqrt(hoch * hoch + 2 * FALL * Math.max(0, stelle.y - w.y) / B)) / FALL;
  let see = null, vy = -hoch * B, zeit = 0;
  const giesse = x => {
    see = bau("div", "wasser"); w.eimer = "leer";
    Object.assign(see.style, { left: x - B / 2 + "px", top: welt.oben + stelle.y - B * .9 + "px", width: B + "px", height: B * .9 + "px" }); see.style.setProperty("--b", B + "px");
    vor.append(see); welt.klang("wasser-hin", x, stelle.y);
  };
  try {
    w.eimer = "voll"; w.schwebt = true; w.tut = "wasser";
    while (w.y < stelle.y || vy < 0){
      const dt = yield;
      zeit += dt; vy = Math.min(vy + FALL * B * dt, 20 * B);
      if (see && klappt) vy = Math.min(vy, 7 * B);      // im Wasser bremst es
      w.x = x0 + (stelle.x - x0) * Math.min(1, zeit / (dauer || .1)); w.y = Math.min(stelle.y, w.y + vy * dt);
      if (dreht){ const t = Math.min(1, 1 + vy / (hoch * B)); w.tut = t < 1 ? "salto" : "wasser"; w.dreh = t < 1 && !ruhig.matches ? -360 * w.richtung * t : 0; }
      if (!see && vy > 0 && stelle.y - w.y < (klappt ? 2 : 1.2) * B){
        const daneben = [w.richtung, -w.richtung].map(s => stelle.x + s * B).find(x => imFeld(w, x) && landung(w, x, stelle.y - B * .5, true) === stelle.y);
        if (klappt) giesse(stelle.x); else if (daneben) giesse(daneben);
      }
    }
    Object.assign(w, { vx: 0, vy: 0, dreh: 0, schwebt: false, geist: false, auf: null });
    if (klappt){ welt.funken(w.x, w.y - B * .4, NASS); welt.klang("platsch", w.x, w.y, { laut: .8 }); }
    else {                                             // Platsch, daneben: kurz liegen bleiben
      welt.staub(w.x - B * .4, w.y); welt.staub(w.x + B * .4, w.y); welt.klang("sturz", w.x, w.y); welt.klang("weh", w.x, w.y, { laut: .7 });
      w.dreh = 90 * w.richtung; w.tut = "platt"; yield* warte(1.5); w.dreh = 0;
      if (see) w.richtung = Math.sign(parseFloat(see.style.left) + B / 2 - w.x) || 1;
    }
    if (see) yield* mache(w, "schoepft", .7);
    see?.remove(); w.eimer = "voll";
    yield* mache(w, klappt ? "jubeln" : "umsehen");
  } finally { see?.remove(); w.dreh = 0; }
}

// ---------- Was sonst noch passiert ----------
function* salto(w){
  const nach = -360 * w.richtung;
  yield* mache(w, "duckt", .25);
  w.tut = "salto";
  yield* springe(w, w.x, w.y, 1.4 * welt.block, .75, t => { w.dreh = ruhig.matches ? 0 : nach * t * t * (3 - 2 * t); });
  w.dreh = 0;
  yield* mache(w, "jubeln", .9);
}
function* schlafen(w){
  const nach = 90 * w.richtung, legen = function* (von, bis){ for (let t = 0; t < 1;){ t = Math.min(1, t + (yield) / .4); w.dreh = von + (bis - von) * t; } };
  w.tut = "schlaeft";
  try {
    yield* legen(0, nach);
    for (let i = 0; i < 3; i++){ steige(w, "schlafen", "#bfe4ff", 1); yield* warte(1.5); }
    yield* legen(nach, 0);
  } finally { w.dreh = 0; }
}
function* feuerwerk(w){
  w.tut = "feuerwerk";
  for (let i = 0; i < 3; i++){
    yield* warte(.6);
    welt.feuerwerk(w.x - scrollX + zufall(-1.5, 1.5) * welt.block, welt.oben + w.y - scrollY - zufall(4.5, 6.5) * welt.block);
  }
  yield* mache(w, "jubeln");
}
// Wirft eine Enderperle und steht dann dort: am liebsten oben auf der Uhr
function* perle(w){
  const B = welt.block, hoch = Math.random() < .6 && kletterziel(w), orte = [];
  let ort = hoch && { x: hoch.x, y: hoch.y };
  if (!ort){
    const r = Math.round((w.y - (w.auf ? 0 : 1)) / B);
    for (let s = 0; s * B < welt.breite; s++){
      const x = (s + .5) * B, y = landung(w, x, w.auf ? w.y : r * B);
      if (imFeld(w, x) && Math.abs(x - w.x) > 3 * B && Math.abs(x - w.x) < 14 * B && y <= Math.max(w.y, w.boden ?? 0) + 2) orte.push({ x, y });
    }
    ort = eins(orte);
  }
  if (!ort) return yield* mache(w, "umsehen");
  yield* wirf(w, ort);
  yield* mache(w, "winken");
}
function* wirf(w, ort){
  const B = welt.block;
  w.richtung = Math.sign(ort.x - w.x) || 1;
  yield* mache(w, "wirft", .5);
  const kugel = bau("div", "perle"), x0 = w.x, y0 = w.y - 1.5 * B;
  ebene.append(kugel); w.tut = "steht";
  try {
    for (let t = 0; t < 1;){
      t = Math.min(1, t + (yield) / .8);
      kugel.style.translate = `${x0 + (ort.x - x0) * t}px ${welt.oben + y0 + (ort.y - y0) * t - 4 * 1.6 * B * t * (1 - t)}px`;
    }
  } finally { kugel.remove(); }
  perlenstaub(w, "perle-weg");
  Object.assign(w, { x: ort.x, y: ort.y - 1, vx: 0, vy: 0, auf: null });
  perlenstaub(w, "perle-da");
}

// ---------- Flug mit der Elytra ----------
// Wo er fliegen darf: links, rechts und oben am Rand, tief ist die niedrigste Höhe für seine Mitte
function luftraum(w){
  const B = welt.block, grund = w.boden ?? 0;
  return { grund, links: Math.max(0, w.von ?? 0) + B, rechts: Math.min(welt.breite, w.bis ?? Infinity) - B, tief: grund - 1.8 * B,
    decke: Math.max(Math.max(0, scrollY) - welt.oben + 1.4 * B, grund - (w.boden === undefined ? 13 : 8) * B) };
}
const imWeg = (x, y) => kisten.some(k => k.l < x + .4 * welt.block && k.r > x - .4 * welt.block && k.u > y - 1.9 * welt.block && k.o < y - 2);
// Freie Stellen auf den Blöcken, die von bis bis Blöcke neben x liegen. seite: 1 rechts, -1 links, 0 egal
function landeplaetze(w, { grund }, x, von, bis, seite = 0){
  const B = welt.block, orte = [];
  for (let s = 0; s * B < welt.breite; s++){
    const ort = (s + .5) * B, weit = seite ? (ort - x) * seite : Math.abs(ort - x), y = landung(w, ort, Math.min(w.y, grund) - 1, true);
    if (imFeld(w, ort) && weit > von * B && weit < bis * B && y <= grund + 2 && !imWeg(ort, y)) orte.push({ x: ort, y });
  }
  return orte;
}
// Truthähne, über denen der Himmel frei ist
const opferliste = (w, { grund, decke }) => wesen.filter(t => t.art === "truthahn" && t.steht && !(t.liegt > 0) && t !== gehalten && !t.element.hidden && imFeld(w, t.x)
  && t.y <= grund + 3.2 * welt.block && t.y > decke + 3 * welt.block && landung(t, t.x, decke, true) >= t.y - 2);
// Der ganze Weg wird vorher ausgewürfelt (Punkte für seine Mitte): Start, ein paar Figuren in beliebiger Reihenfolge, dann Landung oder Angriff
function flugplan(w, angriff){
  const B = welt.block, H = w.hoch * B / 2, raum = luftraum(w), { grund, links, rechts, decke, tief } = raum;
  if (w.y > grund + 2 || tief - decke < 2 * B || rechts - links < 5 * B) return null;
  const punkte = [{ x: w.x, y: w.y - H }], ende = () => punkte.at(-1), nachRechts = rechts - w.x, nachLinks = w.x - links;
  let d = Math.min(nachRechts, nachLinks) > 5 * B ? eins([-1, 1]) : nachRechts > nachLinks ? 1 : -1;
  const start = d, vorn = () => d > 0 ? rechts - ende().x : ende().x - links, hinten = () => d > 0 ? ende().x - links : rechts - ende().x;
  const bogen = (a, b, c, schub) => {                  // Bézierkurve vom letzten Punkt nach c
    const p = ende();
    for (let i = 1; i <= 40; i++){
      const t = i / 40, u = 1 - t, m = k => u * u * u * p[k] + 3 * u * u * t * a[k] + 3 * u * t * t * b[k] + t * t * t * c[k], n = { x: m("x"), y: m("y"), schub: schub && t < schub };
      if ((n.x - ende().x) * d < -.01){ d = -d; n.rolle = true; }        // es geht zurück: er rollt sich auf den Bauch
      punkte.push(n);
    }
  };
  // hoch: 1 fliegt nach oben herum, -1 nach unten. teil: 1 ist ein ganzer Looping, .5 eine Kehre
  const kreis = (hoch, teil) => {
    const p = ende(), r = Math.min(zufall(.9, 2.6) * B, (hoch > 0 ? p.y - decke : tief - p.y) / 2, vorn() + .4 * B, teil === 1 ? hinten() + .4 * B : Infinity);
    if (r < .8 * B) return false;
    for (let i = 1; i <= 60 * teil; i++){ const a = i / 60 * 2 * Math.PI; punkte.push({ x: p.x + d * r * Math.sin(a), y: p.y - hoch * r * (1 - Math.cos(a)), schub: hoch > 0 && i < 22 }); }
    if (teil < 1){ d = -d; ende().rolle = true; }
    return true;
  };
  const strecke = (von, bis) => { const l = Math.min(zufall(von, bis) * B, vorn()); return l < 2 * B ? 0 : l; };
  const welle = () => {                                // auf eine andere Höhe
    const p = ende(), l = strecke(3, 6.5), y = zufall(decke, tief);
    if (l) bogen({ x: p.x + d * l * .5, y: p.y }, { x: p.x + d * l * .5, y }, { x: p.x + d * l, y }, y < p.y && .6);
    return l;
  };
  const FIGUREN = {
    looping: () => kreis(1, 1), abwaerts: () => kreis(-1, 1), kehre: () => kreis(eins([1, -1]), .5), welle,
    acht: () => kreis(1, 1) && (kreis(-1, 1), true),
    schraube(){                                        // dreht sich um sich selbst
      const p = ende(), l = strecke(3, 6), mal = eins([1, 1, 2]) * eins([1, -1]);
      for (let i = 1; l && i <= 30; i++) punkte.push({ x: p.x + d * l * i / 30, y: p.y, schub: i < 18, schraube: mal * 2 * Math.PI * i / 30 });
      return l;
    },
    huepfer(){                                         // steil hoch und wieder herunter
      const p = ende(), l = strecke(4, 7), y = decke + Math.random() * .25 * (tief - decke), unten = zufall((decke + tief) / 2, tief);
      if (!l || p.y - y < 1.5 * B) return false;
      bogen({ x: p.x + d * l * .3, y: p.y }, { x: p.x + d * l * .25, y }, { x: p.x + d * l * .5, y }, .8);
      bogen({ x: p.x + d * l * .75, y }, { x: p.x + d * l * .7, y: unten }, { x: p.x + d * l, y: unten });
      return true;
    }
  };
  const hoehe = zufall(decke, tief), x1 = w.x + d * Math.max(B, Math.min(zufall(1.4, 3.6) * B, vorn() - B));
  bogen({ x: w.x + d * .3 * B, y: w.y - H - 2.4 * B }, { x: w.x + (x1 - w.x) * .5, y: hoehe }, { x: x1, y: hoehe }, .7);
  let davor = "";
  for (let i = ruhig.matches ? 1 : eins([2, 3, 3, 4, 5]); i > 0; i--){
    const namen = ruhig.matches ? ["welle"] : Object.keys(FIGUREN).filter(n => n !== davor).sort(() => Math.random() - .5);
    davor = namen.find(n => FIGUREN[n]());
    if (!davor) break;
  }
  const p = ende(), t = angriff && eins(opferliste(w, raum));
  if (t){                                              // hoch hinaus, von der Seite über den Truthahn
    const y = decke + Math.random() * .12 * (tief - decke), wahl = [-1, 1].map(s => ({ s, x: t.x - s * zufall(1.2, 3) * B })).filter(o => o.x > links && o.x < rechts), o = eins(wahl);
    if (!o) return null;
    bogen({ x: p.x + d * Math.min(2.5 * B, vorn()), y: p.y }, { x: Math.max(links, Math.min(rechts, o.x - o.s * 2.2 * B)), y }, { x: o.x, y }, .85);
    return { start, punkte, opfer: t };
  }
  let ort = Math.random() < .6 && eins(landeplaetze(w, raum, p.x, 4, 13, d));
  if (!ort && !ruhig.matches && landeplaetze(w, raum, p.x, 4, 13, -d).length && (kreis(1, .5) || kreis(-1, .5))) ort = eins(landeplaetze(w, raum, p.x, 4, 13, d));
  ort ||= eins(landeplaetze(w, raum, ende().x, 4, 13, d));
  if (!ort) return null;
  const e = ende(), weit = Math.abs(ort.x - e.x), y = ort.y - H;
  bogen({ x: e.x + d * weit * .45, y: e.y }, { x: ort.x - d * weit * .4, y: y - .15 * B }, { x: ort.x, y });
  return { start, punkte, y: ort.y };
}
// Stellt ihn mit seiner Mitte an eine Stelle. winkel: wohin der Kopf zeigt, 0 ist nach oben
function halte(w, x, y, winkel){
  const B = welt.block;
  w.dreh = winkel; w.x = x; w.y = y + w.hoch * B / 2 - Math.abs(Math.sin(winkel * Math.PI / 180)) * (w.hoch - w.breit) * B / 2;
}
const rund = grad => ((grad % 360) + 540) % 360 - 180;
// Fliegt die Punkte ab. Antwortet mit Stelle und Tempo am Ende, oder mit nichts, wenn sich das Fenster geändert hat
function* fliege(w, punkte, landet){
  const { block: B, oben, breite } = welt, laenge = punkte.map((p, i) => i ? Math.hypot(p.x - punkte[i - 1].x, p.y - punkte[i - 1].y) : 0), ganz = laenge.reduce((a, b) => a + b), flott = zufall(8.5, 12);
  let i = 1, rest = 0, weg = 0, tempo = 7 * B, funke = 0;
  while (i < punkte.length){
    const dt = yield;
    if (B !== welt.block || oben !== welt.oben || breite !== welt.breite) return null;
    const p = punkte[i], q = punkte[i - 1], nx = (p.x - q.x) / (laenge[i] || 1), ny = (p.y - q.y) / (laenge[i] || 1), bleibt = (ganz - weg) / B;
    w.schub = !!p.schub; w.schraube = p.schraube ?? 0;
    tempo += (B * Math.min(flott + 3.5 * ny + (p.schub ? 3 : 0), landet ? 3.5 + bleibt * 1.6 : Infinity) - tempo) * Math.min(1, 6 * dt);
    let schritt = tempo * dt; weg += schritt;
    while (i < punkte.length && rest + schritt >= laenge[i]){
      schritt -= laenge[i] - rest; rest = 0;
      if (punkte[i].rolle) w.richtung *= -1;
      i++;
    }
    rest += i < punkte.length ? schritt : 0;
    const a = punkte[Math.min(i, punkte.length - 1)], v = punkte[i - 1], t = i < punkte.length ? rest / (laenge[i] || 1) : 0, x = v.x + (a.x - v.x) * t, y = v.y + (a.y - v.y) * t;
    // Der Kopf zeigt in Flugrichtung, kurz vor dem Boden richtet er sich auf
    const soll = landet && bleibt < 1.3 ? 0 : Math.atan2(nx, -ny) * 180 / Math.PI;
    halte(w, x, y, w.dreh + rund(soll - w.dreh) * Math.min(1, 14 * dt));
    const winkel = w.dreh * Math.PI / 180;
    if (w.schub && (funke += dt) > .035){ funke = 0; welt.funken(x - Math.sin(winkel) * B * .9, y + Math.cos(winkel) * B * .9 + B * .2, FEUER, 5); }
  }
  w.schub = false; w.schraube = 0;
  return { x: punkte.at(-1).x, y: punkte.at(-1).y, tempo };
}
// Stürzt sich mit dem Mace auf den Truthahn. Antwortet mit true, wenn er getroffen hat
function* sturzflug(w, t, { x, y, tempo }){
  const B = welt.block;
  let grad = w.dreh;
  w.tut = "stuerzt"; w.ziel = t; t.partner = w;         // so bleibt der Truthahn stehen
  for (let zeit = 0; zeit < 3;){
    const dt = yield;
    if (B !== welt.block || t === gehalten || !t.steht || t.partner !== w){ w.ziel = null; return false; }      // weggetragen oder heruntergefallen
    zeit += dt; tempo = Math.min(24 * B, tempo + 40 * B * dt);
    const zx = t.x - x, zy = t.y - t.hoch * B * .85 - y, weit = Math.hypot(zx, zy), schritt = Math.min(weit, tempo * dt);
    grad += rund(Math.atan2(zx, -zy) * 180 / Math.PI - grad) * Math.min(1, (5 + 25 * zeit) * dt);
    x = Math.max(.6 * B, Math.min(welt.breite - .6 * B, x + Math.sin(grad * Math.PI / 180) * schritt)); y = Math.min(y - Math.cos(grad * Math.PI / 180) * schritt, t.y - .5 * B);
    halte(w, x, y, grad);
    w.fluegel = weit > 3 * B; w.schlag = Math.max(0, 1 - weit / (3 * B));
    welt.funken(x, y, WIND, 2);
    if (weit < .7 * B + schritt) break;
  }
  const weg = Math.sign(t.x - x) || w.richtung, wild = ruhig.matches ? 0 : 1;
  w.ziel = null; w.fluegel = false; w.schlag = 1;
  Object.assign(t, { partner: null, steht: false, auf: null, tut: "faellt", geworfen: true, vx: weg * zufall(4, 8) * B, vy: -zufall(10, 13) * B, vdreh: weg * wild * zufall(380, 620) });
  welt.klang("mace", t.x, t.y); welt.klang("huhn-weh", t.x, t.y, { laut: .8, hoch: .8 });
  welt.funken(t.x, t.y - B * .7, KRIT, 40); welt.staub(t.x - B * .5, t.y); welt.staub(t.x + B * .5, t.y);
  if (wild){
    const ring = bau("div", "druckwelle"); Object.assign(ring.style, { left: t.x + "px", top: welt.oben + t.y - B * .4 + "px" }); ring.style.setProperty("--b", B + "px");
    ebene.append(ring); setTimeout(() => ring.remove(), 500);
  }
  return true;
}
// Zieht die Elytra an, startet mit einer Rakete und führt dann tun() vor. Danach ist alles wieder wie vorher
function* mitFluegeln(w, tun){
  const vorne = bau("div"), zurueck = w.element.parentNode;
  vorne.className = "vorne"; vorne.setAttribute("aria-hidden", "true");
  try {
    w.fluegel = true; welt.funken(w.x, w.y - welt.block, LILA, 14);
    yield* mache(w, "breitet", .8);
    yield* mache(w, "zuendet", .35);
    w.tut = "fliegt"; w.schwebt = w.geist = true;
    zurueck.after(vorne); vorne.append(w.element);
    yield* tun(vorne);
  } finally {
    w.fluegel = w.schub = false; w.schraube = w.schlag = 0; w.ziel = null;
    if (vorne.isConnected){ zurueck.append(w.element); vorne.remove(); }
  }
}
function* elytra(w, angriff = Math.random() < .6){      // in 6 von 10 Flügen greift er einen Truthahn an, wenn einer da ist
  const B = welt.block;
  let plan = null;
  for (let i = 0; i < 8 && !plan; i++) plan = flugplan(w, angriff);
  if (!plan) return yield* mache(w, "umsehen");
  w.richtung = plan.start;
  yield* mitFluegeln(w, function* (vorne){
    const da = yield* fliege(w, plan.punkte, !plan.opfer);
    if (!da) return;
    if (plan.opfer){
      const t = plan.opfer, { grund, decke } = luftraum(w), getroffen = yield* sturzflug(w, t, da);
      if (B !== welt.block) return;
      // Der Schlag wirft ihn wieder hoch. Dann hilft nur noch der Wassereimer, und das klappt nicht immer
      const weg = getroffen ? Math.sign(t.vx) : w.richtung, plaetze = s => landeplaetze(w, { grund }, w.x, 1.2, 5, s), unten = Math.min(w.y, grund) - 1;
      const stelle = eins(plaetze(-weg)) ?? eins(plaetze(0)) ?? { x: w.x, y: landung(w, w.x, unten) };
      const hoch = getroffen ? Math.sqrt(2 * FALL * Math.max(1.5, Math.min(zufall(4.5, 6), (w.y - decke) / B - w.hoch))) : 0;
      w.richtung = Math.sign(stelle.x - w.x) || w.richtung; w.fluegel = false; w.dreh = 0;
      yield* stuerze(w, stelle, { hoch, klappt: Math.random() < .75, salto: getroffen, vor: vorne });
      return;
    }
    Object.assign(w, { y: plan.y, dreh: 0, vx: 0, vy: 0, auf: null, schwebt: false, geist: false });
    welt.staub(w.x, w.y);
    yield* mache(w, "jubeln");
    welt.funken(w.x, w.y - B, LILA, 14);
  });
}
function mace(w){ return elytra(w, true); }

// ---------- Graben ----------
// Risse wie beim Abbauen im Spiel, selbst gemalt: laufen von der Mitte aus los, stufe 1 bis 5
function maleRiss(c, stufe, saat){
  c.clearRect(0, 0, 16, 16); c.fillStyle = "rgba(0,0,0,.62)";
  for (let ast = 0; ast < 6; ast++){
    let x = 7 + ast % 2, y = 7 + (ast >> 1) % 2;
    for (let i = 0; i < stufe * 2.4; i++){
      const wurf = Math.abs(Math.sin(saat + ast * 12.9 + i * 78.2) * 43758.5) % 1, winkel = ast * Math.PI / 3 + saat + (wurf - .5) * 2.4;
      c.fillRect(Math.round(x), Math.round(y), 1, 1); x += Math.cos(winkel); y += Math.sin(winkel);
    }
  }
}
// Was er abgebaut hat, wächst nach einer Weile wieder zu, sonst wäre die Welt irgendwann leer
function wachse(x, y, nach = zufall(45, 75)){
  setTimeout(() => {
    // Wer genau in dem Loch steht, wird vom neuen Block hochgehoben. Steckt jemand tiefer im Schacht, wächst zuerst der Block unter ihm
    const B = welt.block, stoert = wesen.some(t => {
      if (Math.abs(t.x - (x + .5) * B) >= .9 * B || t.y <= y * B + 2) return false;
      if (t.y <= (y + 1) * B + 2) return !t.steht || t.ablauf || spalte(t.x) !== x || welt.fest(x, y - 1);
      for (let r = y + 1; r < t.y / B - .1; r++) if (welt.fest(x, r)) return false;       // sitzt in einer Höhle weiter unten
      return true;
    });
    if (stoert) return wachse(x, y, 4);
    if (wesen.some(t => t.zerstoert) && ![[0, 1], [-1, 0], [1, 0]].some(([a, b]) => welt.fest(x + a, y + b))) return;      // mitten im Krater hängt es sonst in der Luft
    welt.fuelle(x, y);
  }, nach * 1000);
}
function* graben(w){
  if (w.auf) return yield* mache(w, "umsehen");
  const riss = bau("canvas", "riss"), c = riss.getContext("2d"); riss.width = riss.height = 16;
  let brett = false, schatz = false;
  try {
    for (let i = eins([2, 3, 3, 4, 5]); i > 0; i--){
      const B = welt.block, s = spalte(w.x), r = Math.round(w.y / B), wahl = [];
      for (let x = s - 2; x <= s + 2; x++) for (let y = r - 2; y <= r + 1; y++){
        const seite = Math.sign(s - x);
        if (welt.abbaubar(x, y) && (w.flicke || !welt.istBrett(x, y)) && x !== s && (!welt.fest(x, y - 1) || !welt.fest(x + seite, y)) && (Math.abs(x - s) < 2 || !welt.fest(x + seite, Math.min(y, r - 1)))) wahl.push([x, y]);
      }
      if (i === 1 && Math.random() < .3 && welt.abbaubar(s, r) && (w.flicke || !welt.istBrett(s, r)) && welt.fest(s, r + 1)) wahl.splice(0, wahl.length, [s, r]);      // manchmal unter sich selbst
      if (!wahl.length) break;
      const [x, y] = eins(wahl), dauer = zufall(.8, 1.5), saat = Math.random() * 9;
      Object.assign(riss.style, { left: x * B + "px", top: welt.oben + y * B + "px", width: B + "px", height: B + "px" });
      ebene.append(riss);
      if (x !== s) w.richtung = Math.sign(x - s);
      w.tut = "graebt"; w.vx = 0; w.tiefer = y - r + 1;
      for (let zeit = 0, stufe = 0; zeit < dauer; zeit += yield){
        const n = Math.ceil(zeit / dauer * 5);
        if (B !== welt.block || !welt.abbaubar(x, y)) break;                     // der Besucher war schneller
        if (n > stufe){ stufe = n; maleRiss(c, n, saat); welt.broesel(x, y); }
      }
      riss.remove();
      if (B !== welt.block) return;
      const wert = welt.grabe(x, y);
      if (wert === "brett") brett = true; else if (wert) wachse(x, y);
      schatz ||= wert > 2;
      yield* warte(.25);
    }
  } finally { riss.remove(); if (brett && w.flicke) setTimeout(w.flicke, 12000); }
  yield* mache(w, schatz ? "jubeln" : "umsehen", schatz ? 1.6 : 1);
}

// ---------- Orbital Strike Cannon ----------
// Zu oft geworfen: Er wirft die Angel aus, holt sie ein, dabei zerbricht sie, und dann kommt TNT vom Himmel
function* kanone(w){
  if (w.schaden && !w.schaden.bereit) return yield* mache(w, "umsehen");      // es kracht noch
  const B = welt.block, ziel = zielpunkt(w), ab = [w.x, w.y];
  w.richtung = Math.sign(ziel.x - w.x) || w.richtung;
  const spitze = () => { const zieht = w.tut === "holtein"; return { x0: w.x + w.richtung * (zieht ? .9 : 1.25) * B, y0: w.y - (zieht ? 2.45 : 2.15) * B }; };
  // hin: von 0 (an der Rute) bis 1 (am Ziel)
  const wurf = (hin, hoch, hang) => { const { x0, y0 } = spitze(); setzeSchnur({ x0, y0, x: x0 + (ziel.x - x0) * hin, y: y0 + (ziel.y - y0) * hin - 4 * hoch * B * hin * (1 - hin), hang }); };
  let schuss = false;
  try {
    yield* mache(w, "holtaus", .5);
    w.tut = "angelt"; w.rest = w.dauer = 9;
    for (let t = 0; t < 1;){ t = Math.min(1, t + (yield) / .6); wurf(t, 2, 4 * t); }
    for (let t = 0; t < .6;){ t += yield; wurf(1, 0, 6); setzeRuhe(t); }
    w.tut = "holtein";
    for (let t = 1; t > 0;){ t = Math.max(0, t - (yield) / .45); wurf(t, .8, 0); }
    setzeSchnur(null);
    welt.funken(w.x + w.richtung * .9 * B, w.y - 1.6 * B, BRUCH, 30); welt.klang("knack", w.x, w.y);
    schuss = true; w.wuetend = false; w.wuerfe = [];
    yield* mache(w, "schaut", .35);
    const schaden = w.schaden = feuere(w, ziel);
    w.tut = "schaut"; w.rest = w.dauer = 9;
    while (!schaden.bereit) yield;
  } finally {
    setzeSchnur(null);
    if (!schuss && w.wuetend) w.wunsch = "kanone";     // festgehalten: dann eben gleich noch einmal
  }
  function setzeRuhe(t){ if (t > .3 && t < .36){ welt.staub(ziel.x, ziel.y); welt.klang("blubb", ziel.x, ziel.y, { abstand: .5 }); } }
}
// ---------- Die Plattform nach dem Einschlag ----------
// Der Boden bleibt kaputt. Er baut nur in der Mitte eine Plattform aus Holz, Brett für Brett, darauf stehen er, die Truthähne und die Uhr.
// Wird er gestört, macht er danach dort weiter, wo er aufgehört hat
function* reparieren(w){
  const s = w.schaden, B = welt.block, R = Math.round((w.boden ?? 0) / B);
  yield* mache(w, "umsehen", 1.1);
  if (w.y > R * B + 2 || w.fort?.()) yield* aufstieg(w);
  if (B !== welt.block || w.y > R * B + 2) return;
  const [von, bis] = bereich(w), mitte = Math.floor((von + bis) / 2), uhr = e => e instanceof HTMLCanvasElement || e.id === "datum", kaputt = lagen(s.dinge.filter(e => uhr(e) && e.classList.contains("kaputt"))), bild = kaputt.find(k => k.e instanceof HTMLCanvasElement);
  const unterUhr = bild && spalte((bild.l + bild.r) / 2);
  let a = Math.max(von, Math.min(mitte - 4, unterUhr ?? mitte)), b = Math.min(bis, Math.max(mitte + 4, unterUhr ?? mitte));
  const frei = (l, r) => Array.from({ length: Math.max(0, r - l + 1) }, (_, i) => l + i).filter(i => !welt.fest(i, R)), haelt = i => i >= von && i <= bis && welt.fest(i, R);
  if (frei(a, b).length && !frei(a, b).some(i => haelt(i - 1) || haelt(i + 1))){                      // hängt nirgends dran: erst eine Brücke vom Rand her
    const links = a - von, rechts = bis - b, l = Array.from({ length: links }, (_, i) => a - 1 - i).find(haelt), r = Array.from({ length: rechts }, (_, i) => b + 1 + i).find(haelt);
    if (l !== undefined && a - l < 8 && (r === undefined || a - l <= r - b)) a = l + 1; else if (r !== undefined && r - b < 8) b = r - 1;
    else if (!(yield* stuetze(w, mitte, R))) return;
  }
  for (let runde = 0, pech = 0; runde < 60; runde++){
    const naechste = frei(a, b).flatMap(i => [i - 1, i + 1].filter(haelt).map(n => [i, n])).sort((p, q) => Math.abs((p[1] + .5) * B - w.x) - Math.abs((q[1] + .5) * B - w.x))[0];
    if (!naechste) break;
    const [i, n] = naechste, x = (n + .5) * B;
    if (Math.abs(w.y - R * B) > 2 || Math.abs(w.x - x) > 6 * B || !(yield* laufe(w, x))) yield* wirf(w, { x, y: R * B });       // zu weit oder ein Loch dazwischen
    if (B !== welt.block) return;
    if (!welt.fest(n, R) || !(yield* setze(w, i, R))) if (++pech > 4) return;
  }
  if (kaputt.length) yield* baueUhr(w, kaputt, s, R);
  if (B !== welt.block || (kaputt.some(k => s.dinge.includes(k.e)) && (s.pech = (s.pech ?? 0) + 1) < 5)) return;      // gestört: gleich noch mal
  yield* ruf(w, a, b, R);
  if (w.schaden === s) w.schaden = null;               // die Links und der Rest bleiben kaputt
  yield* mache(w, "winken");
}
// Von welcher bis zu welcher Spalte er etwas bauen darf
const bereich = w => { const [l, r] = w.rahmen?.() ?? [0, welt.breite]; return [Math.ceil(l / welt.block - .01), Math.floor(r / welt.block + .01) - 1]; };
// Setzt ein Brett neben sich, wie beim Brückenbauen im Spiel: ducken, bis an die Kante, Brett hin
function* setze(w, s, r){
  const B = welt.block, d = Math.sign((s + .5) * B - w.x) || 1, kante = (spalte(w.x) + .5 + .32 * d) * B;
  w.richtung = d; w.tut = "setzt"; w.vx = 0; w.rest = w.dauer = zufall(1.05, 1.55);
  while (w.rest > .4){ const dt = yield, weg = kante - w.x; w.rest -= dt; w.x += Math.sign(weg) * Math.min(Math.abs(weg), 1.1 * B * dt); }
  if (B !== welt.block) return false;
  if (!welt.fest(s, r)) setzeBrett(s, r);
  while (w.rest > 0) w.rest -= yield;
  return yield* laufe(w, (s + .5) * B);
}
// Weit und breit kein Rand: Er baut sich vom Grund aus hoch, und wenn es zu tief ist, setzt er sich im Flug ein Brett unter die Füße
function* stuetze(w, s, R){
  const B = welt.block, x = (s + .5) * B, y = landung(w, x, R * B, true), von = Math.round(y / B);
  if (von === R) return true;
  if (von - R <= 8){
    yield* wirf(w, { x, y });
    w.y = y; w.geist = true;
    const da = yield* baueTurm(w, [], s, von, R, null, .45);
    w.geist = false;
    return da;
  }
  setzeBrett(s, R); yield* wirf(w, { x, y: R * B });
  return true;
}
// Baut sich unter der Uhr hoch und klopft sie wieder zusammen. Der Pfosten darunter bleibt stehen
function* baueUhr(w, kaputt, s, R){
  const B = welt.block, turm = [], fertig = k => { if (s.dinge.includes(k.e)){ s.dinge.splice(s.dinge.indexOf(k.e), 1); heile(k.e); welt.klang("setze-stein", (k.l + k.r) / 2, k.o); } };
  const l = Math.min(...kaputt.map(k => k.l)), r = Math.max(...kaputt.map(k => k.r)), o = Math.min(...kaputt.map(k => k.o)), reihe = Math.floor(o / B), bild = kaputt.find(k => k.e instanceof HTMLCanvasElement) ?? kaputt[0], m = spalte((bild.l + bild.r) / 2);
  const stellen = [];
  for (let i = Math.floor(l / B) - 2; i <= Math.ceil(r / B) + 1; i++) if (welt.fest(i, R) && schacht(w, i, R, reihe, true)) stellen.push(i);
  const i = stellen.sort((p, q) => Math.abs(p - m) - Math.abs(q - m))[0];
  try {
    if (i === undefined){ yield* mache(w, "setzt", 1.5); kaputt.forEach(fertig); messe(); return yield* mache(w, "jubeln"); }
    const x = (i + .5) * B;
    if (Math.abs(w.y - R * B) > 2 || !(yield* laufe(w, x))) yield* wirf(w, { x, y: R * B });
    w.y = R * B; w.geist = true;
    if (!(yield* baueTurm(w, turm, i, R, reihe, stufe => kaputt.filter(k => k.e.id === "datum" && stufe * B < k.o).forEach(fertig), .5))) return;
    for (let n = 0; n < 4; n++){ yield* mache(w, "haemmert", .42); welt.klang("hacke-holz", w.x, w.y); welt.funken(w.x + w.richtung * B * .6, w.y - B * .4, SPAENE, 8); }
    kaputt.forEach(fertig); messe();
    yield* warte(.5);
    // Oben drauf und jubeln
    const rein = Math.min(.8 * B, (bild.r - bild.l) / 2), zx = Math.max(bild.l + rein, Math.min(bild.r - rein, w.x)), auf = kisten.find(k => k.element === bild.e && k.l <= zx && k.r > zx)?.o;
    if (auf !== undefined){
      w.richtung = Math.sign(zx - w.x) || 1; w.tut = "springt";
      yield* springe(w, zx, auf, .5 * B, .35, t => { if (t > .4) turm.at(-1)?.weg(); });
    }
    w.geist = false;
  } finally { raeume(turm.filter(t => t.r * B < bild.u - B * .5)); }
  yield* mache(w, "jubeln");
}
// Pfeift die Truthähne auf die Plattform. Die in den Höhlen bleiben, wo sie sind
function* ruf(w, a, b, R){
  const B = welt.block, tiere = wesen.filter(t => t.art === "truthahn" && !t.tot && !t.brett && t !== gehalten && !t.element.hidden), plaetze = [];
  for (let i = a; i <= b; i++) if (welt.fest(i, R) && !welt.fest(i, R - 1)) plaetze.push(i);
  if (!tiere.length || !plaetze.length) return;
  yield* mache(w, "pfeift", .9);
  tiere.forEach((t, nr) => {
    const x = (plaetze[Math.floor((nr + .5) / tiere.length * plaetze.length)] + .5) * B, y = R * B;
    if (t === gehalten || t.tot || (Math.abs(t.y - y) < 2 && t.x > a * B && t.x < (b + 1) * B)) return;       // ist schon da
    unterbrich(t); Object.assign(t, { liegt: 0, dreh: 0, vdreh: 0, vx: 0, vy: 0, geworfen: false, auf: null, partner: null, ziel: null });
    if (t.y > y + 4 * B){ perlenstaub(t, "perle-weg"); Object.assign(t, { x, y: y - 2 * B, steht: false, tut: "faellt" }); return perlenstaub(t, "perle-da"); }       // von ganz unten kommt er wie mit einer Enderperle
    t.ablauf = flattere(t, x, y); t.ablauf.next();
  });
  yield* warte(1.4);
}
function* flattere(t, x, y){
  t.richtung = Math.sign(x - t.x) || 1; t.steht = false; t.tut = "springt";
  yield* springe(t, x, y, 2.5 * welt.block, .7 + Math.abs(x - t.x) / welt.block * .07);
  t.steht = true;
}
const perlenstaub = (w, name) => { welt.funken(w.x, w.y - welt.block * .7, LILA); welt.klang(name, w.x, w.y, { laut: .6 }); };

// ---------- Aus der Tiefe wieder hoch ----------
// Der kürzeste Weg durch die Löcher bis über die Oberfläche, Block für Block. Antwortet mit nichts, wenn alles zu ist
function findeWeg(w, R){
  const B = welt.block, zahl = Math.floor(welt.breite / B), oben = R - 3, [von, bis] = bereich(w), start = [Math.min(zahl - 1, spalte(w.x)), Math.round(w.y / B) - 1], woher = new Map([[start.join(), null]]);
  for (const liste = [start], weg = []; liste.length;){
    const [x, y] = liste.shift();
    if (y <= oben && x >= von && x <= bis){ for (let p = [x, y]; p; p = woher.get(p.join())) weg.unshift(p); return weg; }
    for (const [i, j] of [[x, y - 1], [x - 1, y], [x + 1, y], [x, y + 1]]){
      if (i < 0 || i >= zahl || j < oben || j * B > welt.tief || woher.has(i + "," + j) || welt.fest(i, j)) continue;
      woher.set(i + "," + j, [x, y]); liste.push([i, j]);
    }
  }
  return null;
}
function* aufstieg(w){
  const B = welt.block, H = w.hoch * B / 2, R = Math.round((w.boden ?? 0) / B), weg = findeWeg(w, R), [von, bis] = bereich(w), aus = weg?.at(-1)[0] ?? spalte(w.x), orte = [];
  for (let i = von; i <= bis; i++) if (welt.fest(i, R) && !welt.fest(i, R - 1) && !imWeg((i + .5) * B, R * B)) orte.push(i);
  const nah = orte.sort((a, b) => Math.abs(a - aus) - Math.abs(b - aus)).slice(0, 3), s = eins(nah) ?? Math.floor((von + bis) / 2), ort = { x: (s + .5) * B, y: R * B };
  const lande = () => { if (!welt.fest(s, R)) setzeBrett(s, R); };       // oben ist gar nichts mehr da: dann eben ein Brett unter die Füße
  if (!weg){ lande(); yield* wirf(w, ort); }           // eingemauert
  else yield* mitFluegeln(w, function* (){
    let p = [{ x: w.x, y: w.y - H }, ...weg.slice(1).map(([x, y]) => ({ x: (x + .5) * B, y: (y + .5) * B }))];
    const misch = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    for (let i = 0; i < 2; i++) p = p.map((q, i) => i && i < p.length - 1 ? misch(misch(p[i - 1], p[i + 1], .5), q, .4) : q);
    for (let i = 0; i < 3; i++) p = [p[0], ...p.slice(1).flatMap((q, i) => [misch(p[i], q, .25), misch(p[i], q, .75)]), p.at(-1)];      // Ecken rund machen
    const e = p.at(-1), hoch = w.flicke ? 1.6 : 3;
    for (let i = 1; i <= 40; i++){ const t = i / 40, u = 1 - t, m = (a, b, c, d) => u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; p.push({ x: m(e.x, e.x, ort.x, ort.x), y: m(e.y, e.y - hoch * B, ort.y - H - hoch * B, ort.y - H) }); }
    let d = w.richtung;
    p.forEach((q, i) => {
      if (!i) return;
      const dx = q.x - p[i - 1].x, dy = q.y - p[i - 1].y;
      q.schub = dy < 0 && Math.floor(i / 34) % 2 === 0;
      if (dx * d < 0 && Math.abs(dx) > .6 * Math.abs(dy)){ d = -d; q.rolle = true; }
    });
    if (!(yield* fliege(w, p, true))) return;
    lande();
    Object.assign(w, { x: ort.x, y: ort.y, dreh: 0, vx: 0, vy: 0, auf: null, steht: true, schwebt: false, geist: false, unten: 0 });
    welt.staub(w.x, w.y); welt.klang("schritt-holz", w.x, w.y);
  });
  if (B !== welt.block) return;
  if (w.rahmen){ const [l, r] = w.rahmen(); w.von = l; w.bis = r; w.flicke(); }
  if (!w.schaden) yield* mache(w, "jubeln");
}

// ---------- Die Figur ----------
const RAND = 1.75;                                     // so viel größer als die Figur ist ihre Zeichenfläche, sonst wären Flügel und Schwert abgeschnitten
// baue(box): antwortet mit der Figur, siehe kleineFigur() in figur.js
export async function zeigeSkin(baue){
  const w = neues("skin", .75, 1.85, { bildBreit: 2.62 * RAND, bildHoch: 2.62 * RAND, tempo: 1.7 });
  w.element.hidden = true;
  let figur;
  try { figur = await baue(w.element); } catch (e){ wesen.splice(wesen.indexOf(w), 1); w.element.remove(); throw e; }
  const { skin } = figur.playerObject, koerper = figur.playerWrapper;
  figur.controls.enabled = false; figur.zoom = 35.38 / (48.73 * RAND - 4.5);
  // Die Bausteine kommen aus der Figur selbst, so braucht es keine zweite 3D-Bibliothek
  const muster = skin.head.innerLayer, Netz = muster.constructor, Form = muster.geometry.constructor, Stoff = muster.material.constructor, haut = muster.material.map, Bild = haut.constructor;
  const klotz = (ziel, farbe, [b, h, t], [x, y, z], leuchtet) => {
    const m = new Netz(new Form(b, h, t), new Stoff({ color: farbe, ...(leuchtet && { emissive: leuchtet }) }));
    m.position.set(x, y, z); ziel.add(m); return m;
  };
  const laptop = klotz(skin, "#9aa3b5", [9.5, .7, 6], [0, -8.4, 7.4]), deckel = klotz(laptop, "#9aa3b5", [9.5, 7, .6], [0, 3.4, 3.3]);
  klotz(laptop, "#2b303d", [8.2, .1, 3.4], [0, .4, -.6]); klotz(deckel, "#0f1a2b", [8.5, 6, .1], [0, .1, -.35], "#12304a");
  [[-1.4, 1.4, 3.6], [-.4, .5, 4.6], [-1.8, -.4, 2.6], [-.8, -1.3, 4]].forEach(([x, y, b], i) => klotz(deckel, "#7fe3ff", [b, .45, .1], [-x - .8, y, -.44], ["#7fe3ff", "#8be0a4", "#ffd66b"][i % 3]));
  deckel.rotation.x = .25;
  const holz = klotz(skin.rightArm, "#a27c4d", [5, 5, 5], [0, -12, 1.5]); klotz(holz, "#7d5c36", [5.1, .6, 5.1], [0, 0, 0]);
  // Gegenstände aus gegenstaende.png: ein paar dünne Schichten hintereinander, das sieht aus wie im Spiel
  const blatt = new Image(); blatt.src = "/figuren/gegenstaende.png";
  const gegenstand = (nr, gross, [x, y, z], glanz) => {
    const c = document.createElement("canvas").getContext("2d"); c.canvas.width = c.canvas.height = 16;
    const bild = new Bild(c.canvas); bild.magFilter = haut.magFilter; bild.minFilter = haut.magFilter; bild.generateMipmaps = false; bild.colorSpace = haut.colorSpace;
    const stoff = new Stoff({ map: bild, alphaTest: .5, transparent: false }), form = new Form(gross, gross, .01), dinge = [0, 1, 2, 3].map(i => { const m = new Netz(form, stoff); m.position.z = i * gross / 60; return m; });
    dinge[0].position.set(0, 0, 0);
    const ding = dinge[0]; ding.add(...dinge.slice(1)); ding.position.set(x, y, z); skin.rightArm.add(ding);
    let gemalt = -1;
    ding.male = zeit => {                              // glanz: der lila Schimmer von verzauberten Gegenständen
      const schritt = glanz && !ruhig.matches ? Math.floor(zeit * 14) : 0;
      if (schritt === gemalt || !blatt.complete || !blatt.naturalWidth) return;
      gemalt = schritt;
      c.globalCompositeOperation = "source-over"; c.clearRect(0, 0, 16, 16); c.drawImage(blatt, nr * 16, 0, 16, 16, 0, 0, 16, 16);
      if (glanz){
        c.globalCompositeOperation = "source-atop"; c.fillStyle = "rgba(150,70,255,.1)"; c.fillRect(0, 0, 16, 16); c.fillStyle = "rgba(200,120,255,.5)";
        for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) if ((i + j * 2 + schritt) % 13 < 3) c.fillRect(i, j, 1, 1);
      }
      bild.needsUpdate = true;
    };
    return ding;
  };
  const apfel = gegenstand(0, 11, [0, -12.5, 2], true), voll = gegenstand(1, 9, [0, -13, 1]), leer = gegenstand(2, 9, [0, -13, 1]), schwert = gegenstand(3, 15, [0, -13, 2]), kugel = gegenstand(4, 7, [0, -12, 1]), rakete = gegenstand(5, 9, [0, -14, 1]), keule = gegenstand(6, 17, [0, -13, 2], true), hacke = gegenstand(7, 13, [0, -13, 2]);
  const angel = gegenstand(8, 16, [0, -13, 2]);
  const dinge = [apfel, voll, leer, schwert, kugel, rakete, keule, hacke, angel];
  // Die Elytra: Trägt er keine eigene, bekommt er für den Flug eine graue
  const spieler = figur.playerObject, elytren = new Bild(maleFluegel());
  elytren.magFilter = elytren.minFilter = haut.magFilter; elytren.generateMipmaps = false; elytren.colorSpace = haut.colorSpace; elytren.needsUpdate = true;
  let vorher = null, auf = 0;
  const zeigeFluegel = () => {
    const e = spieler.elytra;
    if (w.fluegel){
      if (e.map !== elytren && spieler.backEquipment !== "elytra"){ vorher = { art: spieler.backEquipment, bild: e.map }; e.map = elytren; spieler.backEquipment = "elytra"; }
    } else if (vorher){
      if (e.map === elytren){ e.map = vorher.bild; spieler.backEquipment = vorher.art; }      // sonst hat er inzwischen etwas anderes an
      vorher = null;
    }
    if (!w.fluegel && !auf) return;
    auf = w.fluegel ? auf + ((w.tut === "jubeln" ? .3 : 1) - auf) * .16 : 0;
    const l = e.leftWing.rotation; l.x = .26 + .1 * auf; l.y = .01 + .12 * auf; l.z = .26 + 1.15 * auf + ((w.tut === "fliegt" || w.tut === "stuerzt") && !ruhig.matches ? Math.sin(performance.now() / 90) * .04 : 0);
    e.updateRightWing();
  };
  const inDerHand = () => {                            // Laptop und Holz sind keine Bilder
    const t = w.tut;
    if (t === "holtaus" || t === "angelt" || t === "holtein") return angel;
    return t === "fuettert" || (w.ziel && t === "geht") ? apfel : t === "zielt" ? voll : t === "wasser" || t === "schoepft" ? (w.eimer === "voll" ? voll : leer) : t === "schwert" ? schwert : t === "wirft" ? kugel : t === "feuerwerk" || t === "zuendet" || (t === "fliegt" && w.schub) ? rakete : t === "stuerzt" ? keule : t === "graebt" ? hacke : null;
  };

  const beginne = (tut, rest) => { w.tut = tut; w.rest = w.dauer = rest; w.vx = 0; };
  const starte = tut => {
    w.ziel = null; w.vx = 0; w.dreh = 0;
    if (tut === "tanzen") steige(w, "musik", "#ffd66b", 9);
    if (AUFTRITTE[tut]){ messe(); w.rest = 0; w.ablauf = AUFTRITTE[tut](w); w.ablauf.next(); } else beginne(tut, EMOTES[tut]);
  };
  const hungrig = () => wesen.filter(t => t.art === "truthahn" && t.steht && !t.liegt && t !== gehalten && Math.abs(t.y - w.y) < 2);
  const fuettere = t => { w.ziel = t; w.tut = "geht"; w.richtung = Math.sign(t.x - w.x) || 1; w.rest = 0; };
  function fuettern(){                                 // auf dem Weg zum Truthahn, dann gibt es einen verzauberten Goldapfel
    const t = w.ziel, weit = t.x - w.x, B = welt.block;
    if (t === gehalten || !t.steht || Math.abs(t.y - w.y) > 2 || w.rest < -9){ w.ziel = null; return; }
    if (w.tut === "geht"){
      w.richtung = Math.sign(weit) || 1;
      if (Math.abs(weit) < 2.4 * B) t.partner = w;
      if (Math.abs(weit) < 1.5 * B){ beginne("fuettert", 3.4); t.richtung = -w.richtung; w.bissen = 0; }
    } else if (w.tut === "fuettert"){
      if (w.dauer - w.rest > .7 * (w.bissen + 1) && w.bissen < 4){ w.bissen++; welt.funken(t.x + t.richtung * B * .4, t.y - B * 1.1, GOLD); }
      if (w.rest > 0) return;
      t.partner = w.ziel = null; t.vy = -7 * B; t.steht = false; t.tut = "springt"; t.glanz = performance.now() + 9000;
      steige(t, "herz", "#ffd66b", 5); beginne("jubeln", EMOTES.jubeln);
    }
  }
  // 10 Mal in einer Minute geworfen: Jetzt reicht es ihm
  w.beiWurf = () => {
    const jetzt = performance.now(); w.wuerfe = (w.wuerfe || []).filter(t => jetzt - t < 60000); w.wuerfe.push(jetzt);
    if (w.wuerfe.length >= 10) aergere();
  };
  const kracht = () => w.schaden && !w.schaden.bereit;
  const aergere = () => { if (!kracht()){ w.wuetend = true; w.wunsch = "kanone"; } };
  w.beiSchlag = aergere;                              // mit dem Schwert getroffen
  w.loese = () => {                                   // der Knopf in der Leiste. Kann er gerade nicht angeln, kommt das TNT von allein
    if (kracht()) return;
    if (!w.steht || w.schwebt || w.liegt > 0 || w === gehalten || w.y > (w.boden ?? 0) + 2) return feuere(w, zielpunkt(w));
    unterbrich(w); aergere();
  };
  uebernimm(w);
  w.hinauf = () => starte("aufstieg");
  w.mehr = () => {
    if (kracht()) return;
    if (w.wunsch === "kanone"){
      w.wunsch = null;
      if (w.y <= (w.boden ?? 0) + 2) return starte("kanone");
      w.wuetend = false; w.wuerfe = []; return feuere(w, zielpunkt(w));               // sitzt in einem Loch
    }
    if (w.schaden && w.tut !== "fuettert") return starte("reparieren");
    if (w.wunsch && w.tut !== "fuettert"){             // Knopf auf der Startseite
      const tut = w.wunsch; w.wunsch = null;
      if (tut !== "fuettern") return starte(tut);
      const t = hungrig().sort((a, b) => Math.abs(a.x - w.x) - Math.abs(b.x - w.x))[0];
      if (t) return fuettere(t);
      if (w.auf){ w.wunsch = tut; return starte("wasser"); }        // erst herunter, dann füttern
      return starte("umsehen");
    }
    if (w.ziel) return fuettern();
    if (w.rest > 0 || w.tut === "geht") return;
    if (w.tut !== "steht") return beginne("steht", zufall(.4, 1.2));
    if (!w.gegruesst){ w.gegruesst = true; return starte("winken"); }
    const nah = hungrig(), wuerfel = Math.random();
    if (w.auf && wuerfel < .65) starte(eins(["wasser", "wasser", "elytra", "perle"]));
    else if (nah.length && wuerfel < .25) fuettere(eins(nah));
    else if (!w.auf && wuerfel < .55) starte(eins(["klettern", "wasser", "perle", "perle", "elytra", "elytra", "graben", "graben"]));
    else if (wuerfel < .8) starte(eins(HIER));
    else { w.tut = "geht"; w.richtung = eins([-1, 1]); w.rest = zufall(2, 6); }
  };

  const SEITLICH = { geht: 1.15, springt: 1.15, fuettert: 1.15, wirft: 1.15, wasser: .8, zielt: .9, schoepft: .8, laptop: .95, schwert: .8, verbeugen: .75, baut: .7, setzt: 1.05, haemmert: .8, duckt: 1.15, salto: 1.15, breitet: 2.5, zuendet: 1.3, fliegt: 1.9, stuerzt: 1.4, graebt: .95, holtaus: 1.15, angelt: 1.15, holtein: 1.15, schaut: .5 };
  const VORNE = new Set(["winken", "tanzen", "sitzen", "klatschen", "jubeln", "schlaeft", "pfeift"]);      // schaut den Besucher an
  let blick = .4;
  w.male = () => {
    const { head, leftArm: links, rightArm: rechts, leftLeg: beinL, rightLeg: beinR } = skin, t = performance.now() / 1000, tut = w.tut;
    const sichtbar = welt.oben + w.y > scrollY - 200 && welt.oben + w.y < scrollY + innerHeight + 300;
    figur.renderPaused = !sichtbar;
    if (!sichtbar) return;
    if (figur.width !== w.element.clientWidth) figur.setSize(w.element.clientWidth, w.element.clientWidth);
    for (const teil of [head, links, rechts, beinL, beinR, skin]) teil.rotation.set(0, 0, 0);
    skin.position.y = 8; skin.position.z = 0; skin.body.rotation.x = 0;
    links.rotation.z = .05; rechts.rotation.z = -.05;
    const seite = VORNE.has(tut) ? 0 : w.richtung * (SEITLICH[tut] ?? .35);
    blick += (seite - blick) * .18;
    const dreh = blick + (w.schraube || 0); koerper.rotation.y = dreh;
    laptop.visible = tut === "laptop"; holz.visible = tut === "baut" || (tut === "setzt" && w.rest > .4);
    const ding = inDerHand();
    for (const d of dinge) d.visible = d === ding;
    ding?.male(t);
    zeigeFluegel();
    if (w.liegt > 0) return;
    const zeigeVor = winkel => { rechts.rotation.x = winkel; };
    if (tut === "geht"){
      const s = Math.sin(w.phase) * .7;
      beinL.rotation.x = s; beinR.rotation.x = -s; links.rotation.x = -s * .8; rechts.rotation.x = ding ? -.9 : s * .8;
    } else if (tut === "springt"){ beinL.rotation.x = -.6; beinR.rotation.x = .5; links.rotation.x = .7; rechts.rotation.x = -.7; }
    else if (tut === "faellt" || tut === "gehalten"){                            // rudert mit Armen und Beinen
      const r = ruhig.matches ? 0 : Math.sin(t * (tut === "faellt" ? 22 : 11));
      links.rotation.z = 2.3 + r * .5; rechts.rotation.z = -2.3 + r * .5; beinL.rotation.x = r * .6; beinR.rotation.x = -r * .6; beinL.rotation.z = .15; beinR.rotation.z = -.15;
    } else if (tut === "laptop"){
      const auf = Math.min(1, (w.dauer - w.rest) / .4, w.rest / .4), tippt = auf === 1;       // herausholen, 5 Sekunden tippen, wegstecken
      laptop.scale.setScalar(Math.max(.01, auf)); head.rotation.x = .38 * auf;
      links.rotation.x = -1.15 * auf + (tippt ? Math.sin(t * 23) * .1 : 0); rechts.rotation.x = -1.15 * auf + (tippt ? Math.sin(t * 19 + 1) * .1 : 0);
      links.rotation.z = -.2 * auf; rechts.rotation.z = .2 * auf;
    } else if (tut === "fuettert"){ zeigeVor(-1.1 + Math.sin(t * 5) * .15); head.rotation.x = .3; }
    else if (tut === "winken"){ rechts.rotation.z = -2.6 + Math.sin(t * 9) * .35; head.rotation.z = Math.sin(t * 4.5) * .1; }
    else if (tut === "ducken"){ if (Math.sin(t * 9) > 0) hocke(); }
    else if (tut === "duckt" || tut === "schoepft"){ hocke(); if (ding) zeigeVor(-.7); }
    else if (tut === "huepfen"){ skin.position.y = 8 + Math.abs(Math.sin(t * 7)) * 4; links.rotation.z = 2.5; rechts.rotation.z = -2.5; }
    else if (tut === "jubeln"){ const s = Math.abs(Math.sin(t * 8)); skin.position.y = 8 + s * 3; links.rotation.z = 2.4 + s * .4; rechts.rotation.z = -2.4 - s * .4; }
    else if (tut === "baut"){ zeigeVor(-.55 + Math.sin(t * 20) * .35); head.rotation.x = .55; beinL.rotation.x = .15; beinR.rotation.x = -.15; }
    else if (tut === "setzt"){                                                   // geduckt an der Kante, dann schnellt der Arm nach vorn
      const s = w.rest > .4 ? 0 : 1 - w.rest / .4; hocke(); head.rotation.x = .6; links.rotation.x = -.25; zeigeVor(-.75 - Math.sin(s * Math.PI) * 1.1);
    }
    else if (tut === "haemmert"){ zeigeVor(-2.5 + Math.sin(Math.min(1, (1 - w.rest / w.dauer) * 1.3) * Math.PI / 2) * 1.6); head.rotation.x = .35; }
    else if (tut === "pfeift"){ rechts.rotation.x = -2.3; rechts.rotation.z = .75; head.rotation.x = -.15; }
    else if (tut === "zielt"){ zeigeVor(-1); head.rotation.x = .6; }
    else if (tut === "wasser"){ zeigeVor(-.8); links.rotation.z = 1.9; head.rotation.x = .6; beinL.rotation.x = -.35; beinR.rotation.x = .3; }
    else if (tut === "wirft"){ const s = 1 - w.rest / w.dauer; zeigeVor(s < .6 ? -2.8 * s / .6 : -2.8 + (s - .6) * 4); }
    else if (tut === "holtaus"){ const s = 1 - w.rest / w.dauer; zeigeVor(s < .6 ? -1.2 - 1.7 * s / .6 : -2.9 + (s - .6) * 4); }
    else if (tut === "angelt"){ zeigeVor(-1.25); head.rotation.x = .1; }
    else if (tut === "holtein"){ zeigeVor(-1.7 + Math.sin(t * 40) * .15); links.rotation.x = -1.1 + Math.sin(t * 30) * .3; beinR.rotation.x = .3; beinL.rotation.x = -.3; }
    else if (tut === "schaut"){ head.rotation.x = -.6; links.rotation.z = .3; rechts.rotation.z = -.3; }
    else if (tut === "breitet"){ links.rotation.z = .5; rechts.rotation.z = -.5; }
    else if (tut === "zuendet"){ hocke(); zeigeVor(-2.4); }
    else if (tut === "fliegt"){                                                  // liegt in der Luft und schaut nach vorn
      head.rotation.x = -.75; links.rotation.z = .3; rechts.rotation.z = -.3; beinL.rotation.x = .08; beinR.rotation.x = -.04;
      if (ding) zeigeVor(-2.5);
    }
    else if (tut === "stuerzt"){                                                 // holt weit aus und schlägt zu
      head.rotation.x = -.6; links.rotation.z = 1.2; beinL.rotation.x = .3; beinR.rotation.x = -.2; zeigeVor(-2.9 + 1.7 * (w.schlag || 0));
    }
    else if (tut === "platt"){ links.rotation.z = 1.4; rechts.rotation.z = -1.4; beinL.rotation.z = .3; beinR.rotation.z = -.3; }
    else if (tut === "graebt"){ zeigeVor(-1.5 + Math.sin(t * 17) * .55 + (w.tiefer > 0 ? .5 : 0)); head.rotation.x = .25 + .2 * w.tiefer; links.rotation.x = .2; beinL.rotation.x = -.2; beinR.rotation.x = .2; }
    else if (tut === "feuerwerk"){ zeigeVor(-2.7); head.rotation.x = -.35; }
    else if (tut === "salto"){ beinL.rotation.x = beinR.rotation.x = -1.1; links.rotation.x = rechts.rotation.x = -1; }
    else if (tut === "schlaeft"){ links.rotation.z = .1; rechts.rotation.z = -.1; head.rotation.x = .1 + Math.sin(t * 2) * .04; }
    else if (tut === "schwert"){
      const s = (t * 2.6) % 1, hieb = s < .35 ? s / .35 : 1 - (s - .35) / .65;
      zeigeVor(-2.3 + hieb * 1.7); links.rotation.x = .4; beinL.rotation.x = -.35; beinR.rotation.x = .35;
    } else if (tut === "klatschen"){ const s = Math.abs(Math.sin(t * 10)) * .4; links.rotation.x = rechts.rotation.x = -1.35; links.rotation.z = -.42 + s; rechts.rotation.z = .42 - s; }
    else if (tut === "verbeugen"){                                              // dreht sich um die Hüfte, die Beine bleiben stehen
      const tief = Math.min(1, (w.dauer - w.rest) / .5, w.rest / .5), a = .95 * Math.max(0, tief);
      skin.rotation.x = a; skin.position.y = 8 - 12 + 12 * Math.cos(a); skin.position.z = 12 * Math.sin(a); beinL.rotation.x = beinR.rotation.x = -a; rechts.rotation.x = -.9 * tief; rechts.rotation.z = .35 * tief;
    } else if (tut === "sitzen"){
      const tief = Math.max(0, Math.min(1, (w.dauer - w.rest) / .3, w.rest / .3));
      skin.position.y = 8 - (w.auf ? 9.5 : 8) * tief; beinL.rotation.x = -1.4 * tief + Math.sin(t * 3) * .14 * tief; beinR.rotation.x = -1.4 * tief - Math.sin(t * 3) * .14 * tief; beinL.rotation.z = .18; beinR.rotation.z = -.18;
      links.rotation.x = rechts.rotation.x = -.35 * tief; head.rotation.y = Math.sin(t * .9) * .35;
    } else if (tut === "tanzen"){
      const s = Math.sin(t * 7.5), auf = Math.sin(t * 1.9) > 0;
      koerper.rotation.y = s * .45; skin.position.y = 8 + Math.abs(s) * 1.6; beinL.rotation.x = s * .45; beinR.rotation.x = -s * .45; head.rotation.z = -s * .16;
      if (auf){ links.rotation.z = 2.5 + s * .5; rechts.rotation.z = -2.5 + s * .5; } else { links.rotation.x = -1.3 + s * .7; rechts.rotation.x = -1.3 - s * .7; }
    } else if (!ruhig.matches){
      head.rotation.y = Math.sin(t * (tut === "umsehen" ? 2.6 : .7)) * (tut === "umsehen" ? .9 : .25);
      links.rotation.x = Math.sin(t * 1.6) * .05; rechts.rotation.x = -links.rotation.x;
    }
    // Der Gegenstand zeigt immer flach zum Besucher, egal wie der Arm steht
    if (ding) ding.rotation.set(-rechts.rotation.x, -dreh, ding === schwert || ding === keule || ding === hacke || ding === angel ? (w.richtung > 0 ? -1 : 1) * (.9 + rechts.rotation.x * .8) + (w.richtung > 0 ? 0 : 1.57) : 0);
    if (ding === keule || ding === hacke || ding === angel) ding.position.set(1, 1, 0).multiplyScalar(ding === hacke ? 4 : 6).applyEuler(ding.rotation).add({ x: 0, y: -11, z: 1 });      // am Stiel festhalten
    function hocke(){ skin.position.y = 7.6; skin.body.rotation.x = .3; beinL.rotation.x = beinR.rotation.x = -.25; head.rotation.x = .1; }
  };
  // Was man dabei hört. TAKT: immer wieder nach so vielen Sekunden, EINMAL: wenn es losgeht
  const TAKT = { laptop: ["tippen", .11, .3], klatschen: ["klatsch", .314, .6], schwert: ["hieb", .385, .45], tanzen: ["tanz", .21, .5], schlaeft: ["schnarch", 2.4, .4], fuettert: ["essen", .7, .6], huepfen: ["", .449, .4], ducken: ["", .7, .15], wasser: ["", 9, 0] };
  const EINMAL = { breitet: ["fluegel", .8], zuendet: ["lunte", .35], wirft: ["wurf", .4], angelt: ["wurf", .5], holtein: ["rolle", .6], schoepft: ["wasser-weg", .7], salto: ["wurf", .4], pfeift: ["pfiff", .7] };
  let davor = "", bis = 0, brennt = false, weht = 0;
  w.klinge = dt => {
    const hier = (name, laut) => welt.klang(name || "schritt-gras", w.x, w.y, { laut }), wechsel = w.tut !== davor;
    if (wechsel){ davor = w.tut; bis = w.tut === "laptop" ? .5 : .05; const e = EINMAL[davor]; if (e) hier(...e); }
    const t = TAKT[davor];
    if (t && (bis -= dt) <= 0){ bis = t[1] * (davor === "laptop" ? zufall(.6, 1.6) : 1); if (t[2]) hier(t[0], t[2]); }
    if (!!w.schub !== brennt){ brennt = !!w.schub; if (brennt) hier("rakete", .6); }
    const y = w.y + welt.oben - scrollY, wind = (davor === "fliegt" ? .5 : davor === "stuerzt" ? .9 : 0) * (y > -100 && y < innerHeight + 200);
    if (wind !== weht) setzeWind(weht = wind);
  };
  stelle(w, handy.matches ? .3 : .42); w.element.hidden = false;
  w.befiehl = tut => {                                // für die Knöpfe auf der Startseite: kommt dran, sobald er Zeit hat
    w.wunsch = tut;
    if (w.ablauf && w.steht && !w.schwebt && (w.tut === "schlaeft" || EMOTES[w.tut])) unterbrich(w);
  };
  w.kleide = figur.kleide; w.haenge = figur.haenge;
  return w;
}
// Flügel selbst gemalt, im Format von Minecraft: vorne ab (24, 2), hinten ab (36, 2), je 10x20 Pixel, dazu die schmalen Kanten
function maleFluegel(){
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
// Vorführung auf der Startseite: Skin und Truthahn auf einem Boden aus Brettern
export async function zeigeVorfuehrung(eltern, baue){
  const w = await zeigeSkin(baue), t = neuerTruthahn("froh", "muetze", .9);
  let rand = null;
  const neu = legeBretter(eltern, (r, B) => { const x = Math.ceil(r.left / B); return [x, Math.floor(r.right / B) - x]; }, (x, zahl, y) => {
    const B = welt.block, vorher = String(rand); rand = [x * B, (x + zahl) * B, y * B];
    if (vorher !== String(rand)){ setze(w, .3); setze(t, .72); }
  });
  w.flicke = () => { if (!w.zerstoert) neu(); };       // Bretter, die er selbst abgebaut hat. Nach einem Einschlag bleiben sie weg
  w.rahmen = () => rand;
  function setze(wer, wo){
    if (wer === gehalten) return;
    unterbrich(wer);
    Object.assign(wer, { x: rand[0] + (rand[1] - rand[0]) * wo, y: rand[2], von: rand[0], bis: rand[1], boden: rand[2], vx: 0, vy: 0, dreh: 0, steht: true, auf: null, tut: "steht", rest: 1, unten: 0, ziel: null });
    wer.heim = () => {                                 // dabei wachsen die Bretter nach
      if (!w.zerstoert){ neu(); return setze(wer, wo); }
      const B = welt.block, orte = []; for (let i = Math.round(rand[0] / B); i < Math.round(rand[1] / B); i++) if (welt.fest(i, Math.round(rand[2] / B))) orte.push((i + .5) * B);
      if (orte.length) setze(wer, (eins(orte) - rand[0]) / (rand[1] - rand[0])); else wer.unten = 0;
    };
    wer.fort = () => wer.y > rand[2] + welt.block / 2 || wer.x < rand[0] || wer.x > rand[1];
  }
  return w;
}
