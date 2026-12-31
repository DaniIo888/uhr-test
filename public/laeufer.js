// Der Skin, der auf der Blockwelt herumläuft, und alles, was er dort macht. Laufen, Fallen und Werfen stehen in leben.js.
import { bau } from "/blockwelt.js";
import { wesen, welt, ebene, gehalten, kisten, ruhig, handy, zufall, eins, FALL, spalte, neues, neuerTruthahn, stelle, gehe, landung, messe, steige, unterbrich, legeBretter } from "/leben.js";

const LILA = ["#b06bff", "#6d2fc4", "#e0b8ff"], NASS = ["#5fa8e8", "#2f6fc0", "#bfe4ff"], GOLD = ["#ffd66b", "#f0a92e", "#c98bff"], FEUER = ["#ffb13d", "#ff7a2e", "#fff2c4", "#8d93a3"];
// Kurze Emotes an Ort und Stelle, mit ihrer Dauer in Sekunden. Die Haltung dazu steht in male()
const EMOTES = { laptop: 5.8, winken: 2.8, ducken: 1.8, huepfen: 1.6, umsehen: 2.4, tanzen: 4.4, sitzen: 5, verbeugen: 2, klatschen: 2.2, schwert: 2.4, jubeln: 1.3 };
// Lange Auftritte, bei denen er sich bewegt: Generatoren, siehe fuehreAuf() in leben.js. yield antwortet mit der vergangenen Zeit
const AUFTRITTE = { klettern, wasser, salto, schlafen, feuerwerk, perle, elytra };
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
// Baut sich mit Blöcken unter den Füßen hoch, bis er auf der Reihe steht. Man kann sie ihm unter den Füßen abbauen
function* baueTurm(w, turm, s, von, reihe){
  const B = welt.block, oben = welt.oben, zahl = von - reihe, dauer = Math.max(.17, Math.min(.36, 4.2 / zahl));
  for (let r = von - 1; r >= reihe; r--){
    if (B !== welt.block || oben !== welt.oben) return false;       // das Fenster hat sich geändert
    let liegt = false;
    w.tut = "baut";
    yield* springe(w, (s + .5) * B, r * B, .3 * B, dauer, t => {
      if (liegt || t < .55) return;
      liegt = true;
      const element = bau("div", "brett"); Object.assign(element.style, { left: s * B + "px", top: oben + r * B + "px", width: B + "px", height: B + "px" });
      ebene.append(element);
      const teil = { weg(){ if (!teil.da) return; teil.da = false; element.remove(); welt.nimmBrett(s, r); }, da: true };
      welt.legeBrett(s, r, teil.weg); turm.push(teil);
    });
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
  let see = null;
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
    w.richtung = Math.sign(stelle.x - w.x) || w.richtung; w.tut = "wasser"; w.eimer = "voll"; w.schwebt = true; w.geist = !!stelle.hinten;
    let vy = -5 * B, zeit = 0;
    const x0 = w.x;
    while (w.y < stelle.y){
      const dt = yield;
      zeit += dt; vy = Math.min(vy + FALL * B * dt, 20 * B);
      if (see) vy = Math.min(vy, 7 * B);                // im Wasser bremst es
      w.x = x0 + (stelle.x - x0) * Math.min(1, zeit / .33); w.y = Math.min(stelle.y, w.y + vy * dt);
      if (!see && vy > 0 && stelle.y - w.y < 2 * B){
        see = bau("div", "wasser"); w.eimer = "leer";
        Object.assign(see.style, { left: stelle.x - B / 2 + "px", top: welt.oben + stelle.y - B * .9 + "px", width: B + "px", height: B * .9 + "px" }); see.style.setProperty("--b", B + "px");
        ebene.append(see);
      }
    }
    w.vx = w.vy = 0; w.schwebt = w.geist = false; w.auf = null;
    welt.funken(w.x, w.y - B * .4, NASS);
    yield* mache(w, "schoepft", .7);
    see?.remove(); w.eimer = "voll";
    yield* mache(w, "jubeln");
  } finally { see?.remove(); raeume(turm); }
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
  welt.funken(w.x, w.y - B * .7, LILA);
  Object.assign(w, { x: ort.x, y: ort.y - 1, vx: 0, vy: 0 });
  welt.funken(w.x, w.y - B * .7, LILA);
  yield* mache(w, "winken");
}

// ---------- Flug mit der Elytra ----------
// Erst wird der ganze Weg geplant (Punkte für seine Mitte), dann fliegt er ihn ab: Start, Loopings, vielleicht eine Wende, Landung.
function flugplan(w){
  const B = welt.block, H = w.hoch * B / 2, grund = w.boden ?? 0, links = Math.max(0, w.von ?? 0) + B, rechts = Math.min(welt.breite, w.bis ?? Infinity) - B;
  const decke = Math.max(Math.max(0, scrollY) - welt.oben + 1.4 * B, grund - (w.boden === undefined ? 13 : 8) * B), tief = grund - 1.8 * B;
  const R = Math.min(2.2 * B, (tief - decke) / 2, (rechts - links) * .2);
  if (w.y > grund + 2 || R < .9 * B) return null;
  const d = rechts - w.x > w.x - links ? 1 : -1, weite = d > 0 ? rechts - w.x : w.x - links, hoehe = tief - Math.random() * (tief - decke - 2 * R);
  const zahl = ruhig.matches ? 0 : eins([2, 2, 3]), anlauf = Math.max(1.2 * B, Math.min(3.2 * B, weite - R)), abstand = Math.max(0, Math.min(3.6 * B, (weite - anlauf - R) / Math.max(1, zahl - 1)));
  const punkte = [{ x: w.x, y: w.y - H }], ende = () => punkte.at(-1);
  const bogen = (a, b, c, schub) => {                  // Bézierkurve vom letzten Punkt nach c
    const p = ende();
    for (let i = 1; i <= 40; i++){ const t = i / 40, u = 1 - t, m = k => u * u * u * p[k] + 3 * u * u * t * a[k] + 3 * u * t * t * b[k] + t * t * t * c[k]; punkte.push({ x: m("x"), y: m("y"), schub: schub && t < schub }); }
  };
  const kreis = (r, teil) => {                         // nach oben herum. teil: 1 ist ein ganzer Looping
    const p = ende();
    for (let i = 1; i <= 60 * teil; i++){ const a = i / 60 * 2 * Math.PI; punkte.push({ x: p.x + d * r * Math.sin(a), y: p.y - r * (1 - Math.cos(a)), schub: i < 22 }); }
  };
  const x1 = w.x + d * anlauf;
  bogen({ x: w.x + d * .3 * B, y: w.y - H - 2.4 * B }, { x: x1 - d * 1.6 * B, y: hoehe }, { x: x1, y: hoehe }, .7);
  for (let i = 0; i < zahl; i++){
    if (i && abstand > 4) punkte.push({ x: ende().x + d * abstand, y: hoehe });
    kreis(R * (i % 2 ? .8 : 1), 1);
  }
  // Landen: weiter geradeaus, oder nach einem halben Looping auf dem Rückweg
  const suche = (nach, von) => {
    const orte = [];
    for (let s = 0; s * B < welt.breite; s++){
      const x = (s + .5) * B, y = landung(w, x, Math.min(w.y, grund) - 1, true), weit = (x - von) * nach;
      if (imFeld(w, x) && weit > 4 * B && weit < 13 * B && y <= grund + 2 && !kisten.some(k => k.l < x + .4 * B && k.r > x - .4 * B && k.u > y - 1.9 * B && k.o < y - 2)) orte.push({ x, y });
    }
    return eins(orte);
  };
  let nach = d, ort = Math.random() < .5 && suche(d, ende().x);
  if (!ort && !ruhig.matches && (ort = suche(-d, ende().x))){ kreis(R * .9, .5); ende().rolle = true; nach = -d; }
  ort ||= suche(d, ende().x);
  if (!ort) return null;
  const weit = Math.abs(ort.x - ende().x), ziel = { x: ort.x, y: ort.y - H };
  bogen({ x: ende().x + nach * weit * .45, y: ende().y }, { x: ort.x - nach * weit * .4, y: ziel.y - .15 * B }, ziel);
  return { d, punkte, y: ort.y };
}
function* elytra(w){
  const B = welt.block, oben = welt.oben, plan = flugplan(w);
  if (!plan) return yield* mache(w, "umsehen");
  const { punkte } = plan, schief = w.hoch - w.breit, laenge = punkte.map((p, i) => i ? Math.hypot(p.x - punkte[i - 1].x, p.y - punkte[i - 1].y) : 0), ganz = laenge.reduce((a, b) => a + b);
  w.richtung = plan.d;
  const vorne = bau("div"), zurueck = w.element.parentNode;
  vorne.className = "vorne"; vorne.setAttribute("aria-hidden", "true");
  try {
    w.fluegel = true; welt.funken(w.x, w.y - B, LILA, 14);
    yield* mache(w, "breitet", .8);
    yield* mache(w, "zuendet", .35);
    w.tut = "fliegt"; w.schwebt = w.geist = true;
    zurueck.after(vorne); vorne.append(w.element);
    let i = 1, rest = 0, weg = 0, tempo = 7 * B, funke = 0;
    while (i < punkte.length){
      const dt = yield;
      if (B !== welt.block || oben !== welt.oben) return;       // das Fenster hat sich geändert
      const p = punkte[i], q = punkte[i - 1], nx = (p.x - q.x) / (laenge[i] || 1), ny = (p.y - q.y) / (laenge[i] || 1), bleibt = (ganz - weg) / B;
      w.schub = !!p.schub;
      tempo += (B * Math.min(9.5 + 3.5 * ny + (p.schub ? 3 : 0), 3.5 + bleibt * 1.6) - tempo) * Math.min(1, 6 * dt);
      let schritt = tempo * dt; weg += schritt;
      while (i < punkte.length && rest + schritt >= laenge[i]){
        schritt -= laenge[i] - rest; rest = 0;
        if (punkte[i].rolle) w.richtung *= -1;         // rollt sich wieder auf den Bauch
        i++;
      }
      rest += i < punkte.length ? schritt : 0;
      const a = punkte[Math.min(i, punkte.length - 1)], v = punkte[i - 1], t = i < punkte.length ? rest / (laenge[i] || 1) : 0, x = v.x + (a.x - v.x) * t, y = v.y + (a.y - v.y) * t;
      // Der Kopf zeigt in Flugrichtung, kurz vor dem Boden richtet er sich auf
      const soll = bleibt < 1.3 ? 0 : Math.atan2(nx, -ny) * 180 / Math.PI;
      w.dreh += (((soll - w.dreh) % 360 + 540) % 360 - 180) * Math.min(1, 14 * dt);
      const winkel = w.dreh * Math.PI / 180;
      w.x = x; w.y = y + w.hoch * B / 2 - Math.abs(Math.sin(winkel)) * schief * B / 2;
      if (w.schub && (funke += dt) > .035){ funke = 0; welt.funken(x - Math.sin(winkel) * B * .9, y + Math.cos(winkel) * B * .9 + B * .2, FEUER, 5); }
    }
    Object.assign(w, { y: plan.y, dreh: 0, vx: 0, vy: 0, auf: null, schwebt: false, geist: false, schub: false });
    welt.staub(w.x, w.y);
    yield* mache(w, "jubeln");
    welt.funken(w.x, w.y - B, LILA, 14);
  } finally { w.fluegel = w.schub = false; if (vorne.isConnected){ zurueck.append(w.element); vorne.remove(); } }
}

// ---------- Die Figur ----------
// baue(box): antwortet mit der Figur, siehe kleineFigur() in figur.js
export async function zeigeSkin(baue){
  const w = neues("skin", .75, 1.85, { bildBreit: 2.62, bildHoch: 2.62, tempo: 1.7 });
  w.element.hidden = true;
  let figur;
  try { figur = await baue(w.element); } catch (e){ wesen.splice(wesen.indexOf(w), 1); w.element.remove(); throw e; }
  const { skin } = figur.playerObject, koerper = figur.playerWrapper;
  figur.controls.enabled = false; figur.zoom = .8;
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
  const apfel = gegenstand(0, 11, [0, -12.5, 2], true), voll = gegenstand(1, 9, [0, -13, 1]), leer = gegenstand(2, 9, [0, -13, 1]), schwert = gegenstand(3, 15, [0, -13, 2]), kugel = gegenstand(4, 7, [0, -12, 1]), rakete = gegenstand(5, 9, [0, -14, 1]);
  const dinge = [apfel, voll, leer, schwert, kugel, rakete];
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
    const l = e.leftWing.rotation; l.x = .26 + .1 * auf; l.y = .01 + .12 * auf; l.z = .26 + 1.15 * auf + (w.tut === "fliegt" && !ruhig.matches ? Math.sin(performance.now() / 90) * .04 : 0);
    e.updateRightWing();
  };
  const inDerHand = () => {                            // Laptop und Holz sind keine Bilder
    const t = w.tut;
    return t === "fuettert" || (w.ziel && t === "geht") ? apfel : t === "zielt" ? voll : t === "wasser" || t === "schoepft" ? (w.eimer === "voll" ? voll : leer) : t === "schwert" ? schwert : t === "wirft" ? kugel : t === "feuerwerk" || t === "zuendet" || (t === "fliegt" && w.schub) ? rakete : null;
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
  w.mehr = () => {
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
    else if (!w.auf && wuerfel < .5) starte(eins(["klettern", "klettern", "wasser", "perle", "perle", "elytra"]));
    else if (wuerfel < .8) starte(eins(HIER));
    else { w.tut = "geht"; w.richtung = eins([-1, 1]); w.rest = zufall(2, 6); }
  };

  const SEITLICH = { geht: 1.15, springt: 1.15, fuettert: 1.15, wirft: 1.15, wasser: .8, zielt: .9, schoepft: .8, laptop: .95, schwert: .8, verbeugen: .75, baut: .7, duckt: 1.15, salto: 1.15, breitet: 2.5, zuendet: 1.3, fliegt: 1.9 };
  const VORNE = new Set(["winken", "tanzen", "sitzen", "klatschen", "jubeln", "schlaeft"]);      // schaut den Besucher an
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
    blick += (seite - blick) * .18; koerper.rotation.y = blick;
    laptop.visible = tut === "laptop"; holz.visible = tut === "baut";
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
    else if (tut === "zielt"){ zeigeVor(-1); head.rotation.x = .6; }
    else if (tut === "wasser"){ zeigeVor(-.8); links.rotation.z = 1.9; head.rotation.x = .6; beinL.rotation.x = -.35; beinR.rotation.x = .3; }
    else if (tut === "wirft"){ const s = 1 - w.rest / w.dauer; zeigeVor(s < .6 ? -2.8 * s / .6 : -2.8 + (s - .6) * 4); }
    else if (tut === "breitet"){ links.rotation.z = .5; rechts.rotation.z = -.5; }
    else if (tut === "zuendet"){ hocke(); zeigeVor(-2.4); }
    else if (tut === "fliegt"){                                                  // liegt in der Luft und schaut nach vorn
      head.rotation.x = -.75; links.rotation.z = .3; rechts.rotation.z = -.3; beinL.rotation.x = .08; beinR.rotation.x = -.04;
      if (ding) zeigeVor(-2.5);
    }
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
    if (ding) ding.rotation.set(-rechts.rotation.x, -blick, ding === schwert ? (w.richtung > 0 ? -1 : 1) * (.9 + rechts.rotation.x * .8) + (w.richtung > 0 ? 0 : 1.57) : 0);
    function hocke(){ skin.position.y = 7.6; skin.body.rotation.x = .3; beinL.rotation.x = beinR.rotation.x = -.25; head.rotation.x = .1; }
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
  function setze(wer, wo){
    if (wer === gehalten) return;
    unterbrich(wer);
    Object.assign(wer, { x: rand[0] + (rand[1] - rand[0]) * wo, y: rand[2], von: rand[0], bis: rand[1], boden: rand[2], vx: 0, vy: 0, dreh: 0, steht: true, auf: null, tut: "steht", rest: 1, unten: 0, ziel: null });
    wer.heim = () => { neu(); setze(wer, wo); };           // dabei wachsen die Bretter nach
    wer.fort = () => wer.y > rand[2] + welt.block / 2 || wer.x < rand[0] || wer.x > rand[1];
  }
  return w;
}
