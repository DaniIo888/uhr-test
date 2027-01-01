// Seltene Besuche aus dem Unstable SMP: Bei einem von hundert Besuchen passiert eine der vier Szenen. Gewürfelt wird in wuerfle() in leben.js.
// Zum Ausprobieren: ?secret=wemmbu, egg, parrot oder null. Die Skins kommen über /api/player, hier liegen keine.
// Gäste sind Figuren wie der Skin der Seite, aber ohne Schwerkraft: Sie stehen in gaeste und machen nur, was ihre Szene sagt.
// Nur wen etwas trifft (Orbital, Schwert, Hammer), der fliegt erst einmal schlaff herum (leben.js). Was die Szene dann macht, steht bei standhaft().
import { bau } from "/blockwelt.js";
import { wesen, gaeste, welt, ebene, gehalten, kisten, lager, nebenbei, zufall, eins, spalte, unterbrich, nimm, ohneHerzen, setzeBrett } from "/leben.js";
import { neueFigur, warte, mache, springe, wirf, luftraum, landeplaetze, fliege, halte, sturzflug, mitFluegeln, angle, maleRiss, wachse, perlenstaub } from "/laeufer.js";
import { feuere, laeuft } from "/kanone.js";
import { kleineFigur, holeSpieler, ladeBild } from "/figur.js";

const LILA = ["#b06bff", "#6d2fc4", "#e0b8ff"], DUNKEL = ["#1a1030", "#2c1c4d", "#0d0818", "#b48cff"], FEDERN = ["#37d6c8", "#7af0e4", "#ffffff"];
const SATZ = "Some day, somehow, I will escape from here!", LESEN = 300, UMBLAETTERN = 10;      // Sekunden
// leute: Minecraft-Namen, "" ist ein namenloser Soldat. wirt: braucht den Skin der Seite, tiere: braucht einen Truthahn, mit: wartet, bis der Skin Zeit hat
const SZENEN = {
  wemmbu: { leute: ["Wemmbu"], wirt: true, mit: true, spiele: standhaft(wemmbu) },
  egg: { leute: ["eggchan"], spiele: standhaft(egg) },
  parrot: { leute: ["ParrotX2", "TheobaldTheBird"], spiele: standhaft(parrot) },
  null: { leute: ["SpokeIsHere", "____Z____", ""], tiere: true, mit: true, spiele: soldaten }
};

// w: der Skin der Seite, wenn einer da ist. art: diese Szene, sonst eine zufällige
export async function starte(w, art){
  const S = { wirt: w, leute: [] }, kann = n => Object.hasOwn(SZENEN, n) && (w || !SZENEN[n].wirt) && (!SZENEN[n].tiere || tiere(S).length > 0);
  const { leute, spiele, mit } = SZENEN[kann(art ?? "") ? art : eins(Object.keys(SZENEN).filter(kann))];
  try {
    for (const d of await Promise.all(leute.map(n => n ? holeSpieler(n) : { bild: maleSoldat() }))){
      const g = await neueFigur(box => kleineFigur(box, d), gaeste);
      g.name = d.bild ? "" : d.name; S.leute.push(g);
    }
  } catch (e){ raeume(S); throw e; }
  nebenbei.add(regie(S, spiele, mit, art !== null));
}

// ---------- Regie ----------
// Wo gespielt wird: [links, rechts, Reihe vom Boden]. Auf der Startseite ist das die Höhle, in der der Skin herumläuft
const buehne = S => { const r = S.wirt?.rahmen?.(); return r ? [r[0], r[1], Math.round(r[2] / welt.block)] : [0, welt.breite, 0]; };
const tiere = S => { const [l, r, R] = buehne(S); return wesen.filter(t => t.art === "truthahn" && t.steht && !t.ablauf && !t.tot && !t.schlaff && t !== gehalten && !t.element.hidden && Math.abs(t.y - R * welt.block) < 2 && t.x > l && t.x < r); };
const steht = w => w.steht && !(w.liegt > 0) && !w.tot && w !== gehalten && Math.abs(w.y - (w.boden ?? 0)) < 2;
function bereit(S, mit){
  const w = S.wirt, y = welt.oben + buehne(S)[2] * welt.block - scrollY;
  if (y < innerHeight * .25 || y > innerHeight || laeuft()) return false;
  if (!w || !mit) return true;
  // Was er gerade macht, darf er noch fertig machen, dann wartet er
  const warten = function* (){ S.wartet = true; try { const ort = !steht(w) && eins(landeplaetze(w, luftraum(w), w.x, 1, 99)); if (ort) yield* wirf(w, ort); yield* mache(w, "umsehen", 3); } finally { S.wartet = false; if (w.vorhaben === warten) w.vorhaben = null; } };
  warten.geduldig = true; w.vorhaben ??= warten;       // geduldig: Erst darf er noch reparieren
  return S.wartet && steht(w) && !w.ziel && !w.wunsch && !w.schaden && !w.auf;
}
const raster = () => [welt.block, welt.oben, welt.breite].join();
function* regie(S, spiele, mit, sofort){
  const heil = () => { S.ende = true; };               // „Alles wieder heil“ in der Leiste beendet die Szene
  lager.push(heil);
  S.worte = bau("div", "vorne"); S.worte.setAttribute("aria-hidden", "true"); ebene.after(S.worte);
  for (const g of S.leute) if (g.name) { S.worte.append(g.schild = bau("div", "namensschild", g.name)); g.schild.hidden = true; }
  let szene = null;
  try {
    yield* warte(sofort ? .6 : zufall(5, 15));
    while (!bereit(S, mit)) yield;
    if (S.wirt) S.wirt.vorhaben = null;
    boden = buehne(S)[2]; S.hoehle = !!S.wirt?.rahmen; S.raster = raster();
    if (S.hoehle) for (const g of S.leute) Object.assign(g, { von: S.wirt.von, bis: S.wirt.bis, boden: S.wirt.boden });
    szene = spiele(S, ...S.leute);
    for (let dt = 0; !S.ende && !szene.next(dt).done;){
      for (const g of S.leute) beschrifte(g);
      dt = yield;
      if (S.raster && S.raster !== raster()) break;    // das Fenster hat sich geändert
    }
  } finally {
    szene?.return(); S.weg?.(); lager.splice(lager.indexOf(heil), 1);
    if (S.wirt) S.wirt.vorhaben = null;
    raeume(S);
  }
}
function raeume(S){
  for (const g of S.leute){
    if (!g.element.hidden && g.x > 0 && g.x < welt.breite) perlenstaub(g, "perle-weg");
    gaeste.splice(gaeste.indexOf(g), 1); ohneHerzen(g); g.element.remove(); g.figur.dispose(); g.figur.renderer.forceContextLoss();
  }
  S.worte?.remove();
}
const mitte = g => ({ x: g.x, y: g.y - g.hoch * welt.block / 2 + Math.abs(Math.sin(g.dreh * Math.PI / 180)) * (g.hoch - g.breit) * welt.block / 2 });
// Name und Sprechblase bleiben gerade, auch wenn er fliegt
function beschrifte(g){
  if (!g.schild) return;
  const { x, y } = mitte(g), oben = welt.oben + y - (g.hoch / 2 + .42) * welt.block - (g.balken ? 8 : 0);
  g.schild.hidden = g.element.hidden || g.klein; g.schild.style.transform = `translate(${x}px,${oben}px) translate(-50%,-100%)`;
  if (!g.blase) return;
  const halb = g.blase.offsetWidth / 2, m = Math.max(halb + 10, Math.min(welt.breite - halb - 10, x));
  g.blase.style.transform = `translate(${m - halb}px,${oben - 34}px) translateY(-100%)`; g.blase.style.setProperty("--spitze", halb + x - m + "px");
}
function* sage(S, g, text, sekunden, tut = "umsehen"){
  const blase = g.blase = bau("div", "spruch", text); blase.lang = "en"; S.worte.append(blase); beschrifte(g);
  try { requestAnimationFrame(() => blase.classList.add("da")); yield* tu(g, tut, sekunden); } finally { blase.remove(); g.blase = null; }
}
// Mehrere Abläufe nebeneinander, bis alle fertig sind
function* zugleich(...alle){
  let laufend = alle.filter(a => !a.next().done);
  try { while (laufend.length){ const dt = yield; laufend = laufend.filter(a => !a.next(dt).done); } } finally { laufend.forEach(a => a.return()); }
}

// Für Szenen, die als Ganzes weiterlaufen: Fliegt einer der Gäste schlaff herum, warten alle. Dann wirft er sich mit einer Enderperle an seinen Platz zurück,
// und es geht dort weiter, wo es aufgehört hat. Hat einer keine Herzen mehr, ist der Besuch vorbei
function standhaft(spiele){
  return function* (S, ...leute){
    const szene = spiele(S, ...leute), platz = new Map();
    try {
      for (let dt = 0;;){
        for (let g; g = leute.find(g => g.schlaff || g.tot || platz.has(g));){
          if (g.schlaff && !platz.has(g)){ platz.set(g, g.vorher); S.getroffen?.(g); }
          if (g.weg) return;
          if (g.schlaff || g.tot) yield; else if (yield* zurueck(g, platz.get(g))) platz.delete(g);
        }
        if (szene.next(dt).done) return;
        dt = yield;
      }
    } finally { szene.return(); }
  };
}
// Antwortet mit true, wenn er wieder da ist, wo er war. Wird er dabei noch einmal getroffen, nicht
function* zurueck(g, alt){
  const B = welt.block, ort = { x: alt.x, y: alt.steht ? grund(alt.x, alt.y) : alt.y };
  const ablauf = function* (){ yield* mache(g, "umsehen", .6); if (Math.hypot(g.x - ort.x, g.y - ort.y) > .5 * B) yield* wirf(g, ort); }();
  try { for (ablauf.next(); !g.schlaff && !g.tot && !ablauf.next(yield).done;); } finally { ablauf.return(); }
  if (g.schlaff || g.tot) return false;
  Object.assign(g, alt, ort, { vx: 0 });
  return true;
}

// ---------- Gehen und Fallen ----------
// Türme aus Brettern über dem Boden zählen nicht, die baut der Skin nur kurz: Gäste gehen davor vorbei
let boden = 0;
const fest = (s, r) => welt.fest(s, r) && !(r < boden && welt.istBrett(s, r));
// Die Oberkante der Blöcke bei x, von der Höhe y aus gesehen
function grund(x, y){
  const B = welt.block, s = Math.max(0, Math.min(Math.ceil(welt.breite / B) - 1, spalte(x)));
  let r = Math.round(y / B);
  while (fest(s, r - 1)) r--;
  while (!fest(s, r)) r++;
  return r * B;
}
// Geht zu x, über Stufen und Löcher springt er, an Links und der Uhr geht er dahinter vorbei. ziel: eine Zahl oder eine Funktion, null bricht ab. Antwortet mit true, wenn er da ist
function* geh(g, ziel, tempo = 3.4){
  const wohin = typeof ziel === "function" ? ziel : () => ziel;
  let da = false, sprung = 0;
  for (let zeit = 0; zeit < 30;){
    const B = welt.block, x = wohin(), weit = x - g.x, d = Math.sign(weit);
    if (x === null) break;
    if (Math.abs(weit) < .05 * B){ g.x = x; da = true; break; }
    g.richtung = d; g.steht = g.schwebt = true;
    const vorn = g.x + d * Math.min(Math.abs(weit), .5 * B), y = grund(vorn, g.y);
    if (Math.abs(y - g.y) > 2){
      if (sprung === -d){ da = true; break; }          // das Ziel ist in dem Loch, über das er gerade gesprungen ist: am Rand bleiben
      const orte = [0, 1, 2, 3, 4].map(i => { const zx = (spalte(vorn) + .5 + i * d) * B; return { x: zx, y: grund(zx, g.y) }; }), ort = orte.find(o => o.y < g.y + 2 && o.y > g.y - 3.2 * B) ?? orte.find(o => o.y < g.y + 3.2 * B);
      if (!ort){ yield* wirf(g, { x, y: grund(x, g.y - 2) }); g.y++; continue; }
      g.steht = false; g.tut = "springt"; g.vx = 0; sprung = d;
      yield* springe(g, ort.x, ort.y, .6 * B + Math.max(0, g.y - ort.y) * .4, .3 + Math.abs(ort.x - g.x) / B * .09);
      g.steht = true; zeit += .5; continue;
    }
    g.tut = "geht"; g.vx = d * tempo * B;
    const dt = yield; zeit += dt; g.x += d * Math.min(Math.abs(weit), tempo * B * dt);
  }
  g.vx = 0; g.tut = "steht";
  return da;
}
// davor: Er landet auch auf der Uhr und den Links und hüpft davor weiter hinunter, von einem zum nächsten
function* falle(g, davor){
  const von = g.y, dinge = davor ? kisten.filter(k => k.l < g.x && k.r > g.x && k.o > von - 2) : [], oben = dinge.some(k => k.o < von + 2), halt = dinge.map(k => k.o).filter(o => o > von + 2);
  if (oben) g.tut = "springt";
  for (let vy = oben ? -5 * welt.block : 0;;){
    const B = welt.block, y = Math.min(grund(g.x, g.y), ...halt);
    if (y <= g.y + 1 && vy >= 0){ g.y = y; break; }
    if (y - von > 1.5 * B) g.tut = "faellt";
    g.steht = false; const dt = yield;
    vy = Math.min(22 * B, vy + 28 * B * dt); g.y = Math.min(y, g.y + vy * dt);
  }
  g.steht = true;
  if (g.y - von > 2 * welt.block){ welt.staub(g.x, g.y); welt.klang("sturz", g.x, g.y, { laut: .6 }); yield* mache(g, "duckt", .25); }
}
// Wie mache(), aber ist der Boden unter ihm weg, fällt er erst
function* tu(g, tut, dauer){
  const ablauf = mache(g, tut, dauer); ablauf.next();
  for (;;){ const dt = yield; if (g.steht && grund(g.x, g.y) > g.y + 1){ yield* falle(g); g.tut = tut; } if (ablauf.next(dt).done) return; }
}
// Kommt vom näheren Rand herein, in der Höhle mit einer Enderperle
function* komm(S, g, x){
  const y = buehne(S)[2] * welt.block;
  g.x = S.hoehle ? x : x < welt.breite / 2 ? -welt.block : welt.breite + welt.block; g.y = grund(g.x, y); g.element.hidden = false; g.steht = true;
  if (S.hoehle){ perlenstaub(g, "perle-da"); yield* tu(g, "duckt", .3); } else yield* geh(g, x);
}
function* geheWeg(S, g){
  yield* tu(g, "winken", 1.8);
  if (!S.hoehle) yield* geh(g, g.x < welt.breite / 2 ? -1.5 * welt.block : welt.breite + 1.5 * welt.block); else perlenstaub(g, "perle-weg");
  g.element.hidden = true;
}
// Haut mit der Hacke auf einen Block, bis die Risse durch sind. beiStufe: bei jedem neuen Riss
function* hacke(g, x, y, dauer, beiStufe = () => welt.broesel(x, y)){
  const B = welt.block, riss = bau("canvas", "riss"), c = riss.getContext("2d"), saat = Math.random() * 9; riss.width = riss.height = 16;
  Object.assign(riss.style, { left: x * B + "px", top: welt.oben + y * B + "px", width: B + "px", height: B + "px" }); ebene.append(riss);
  g.tut = "graebt"; g.vx = 0; g.tiefer = y - Math.round(g.y / B) + 1;
  try { for (let zeit = 0, stufe = 0; zeit < dauer; zeit += yield){ const n = Math.ceil(zeit / dauer * 5); if (n > stufe){ stufe = n; maleRiss(c, n, saat); beiStufe(n); } } } finally { riss.remove(); }
}

// ---------- Fliegen ----------
// Ein Weg aus Bézierkurven für fliege() in laeufer.js, d: in diese Richtung geht es los. Geht es zurück, rollt er sich auf den Bauch
function flugweg({ x, y }, d){
  const punkte = [{ x, y }];
  return { punkte, nach(a, b, c, schub = 0){
    const p = punkte.at(-1);
    for (let i = 1; i <= 40; i++){
      const t = i / 40, u = 1 - t, m = k => u * u * u * p[k] + 3 * u * u * t * a[k] + 3 * u * t * t * b[k] + t * t * t * c[k], n = { x: m("x"), y: m("y"), schub: t < schub };
      if ((n.x - punkte.at(-1).x) * d < -.01){ d = -d; n.rolle = true; }
      punkte.push(n);
    }
    return this;
  } };
}
// Hebt ab und fliegt zum Rand davon. bis: [x, y] vorher noch gerade dorthin. mit: läuft daneben
function* fliegWeg(S, g, d, bis, mit){
  const B = welt.block, H = g.hoch * B / 2, { links, rechts, decke } = luftraum(g), x = S.hoehle ? (d > 0 ? rechts : links) : d > 0 ? welt.breite + 3 * B : -3 * B, start = { x: g.x, y: g.y - H }, p = bis ?? start;
  const weg = flugweg(start, g.richtung);
  if (bis) weg.nach({ x: p.x, y: start.y + (p.y - start.y) * .3 }, { x: p.x, y: start.y + (p.y - start.y) * .7 }, p, 1);
  weg.nach({ x: p.x + d * .2 * B, y: p.y - 2.6 * B }, { x: p.x + d * 2 * B, y: decke + B }, { x, y: decke + .5 * B }, .8);
  yield* mitFluegeln(g, function* (vorne){ const flug = fliege(g, weg.punkte, false, 14); yield* mit ? zugleich(flug, mit(vorne)) : flug; });
  if (S.hoehle) perlenstaub(g, "perle-weg");
  g.element.hidden = true;
}

// ---------- Wemmbu ----------
// Er fliegt herein, trifft den Skin zweimal mit dem Mace, landet, ruft mit der Angel den Stab-Schuss und ist wieder weg
function* wemmbu(S, W){
  const w = S.wirt, B = welt.block, raum = luftraum(w), { links, rechts, decke } = raum, H = W.hoch * B / 2, rein = x => Math.max(links, Math.min(rechts, x));
  const d = w.x * 2 > links + rechts ? 1 : -1;
  w.vorhaben = function* (){ w.tut = "schaut"; while (w.vorhaben){ w.rest = w.dauer = 9; w.richtung = Math.sign(W.x - w.x) || 1; yield; } };      // er sieht ihn kommen
  W.richtung = d; halte(W, S.hoehle ? (d > 0 ? links : rechts) : d > 0 ? -2 * B : welt.breite + 2 * B, decke + 1.5 * B, 90 * d); W.element.hidden = false;
  if (S.hoehle) perlenstaub(W, "perle-da");
  yield* mitFluegeln(W, function* (){
    for (let treffer = 0, runden = 0; treffer < 2 && runden < 14; runden++){
      // Über ihn hinweg kreisen, bis er wieder steht
      const p = mitte(W), v = W.richtung, seite = p.x < w.x ? 1 : -1, los = steht(w), x = los ? rein(w.x - seite * 1.6 * B) : rein(w.x + seite * zufall(3, 5) * B);
      const da = yield* fliege(W, flugweg(p, v).nach({ x: p.x + v * 2.2 * B, y: p.y }, { x: x - seite * 2.5 * B, y: decke + zufall(0, 1.5) * B }, { x, y: decke + .4 * B }, .7).punkte, false, 13);
      if (!da) return;
      if (!los || !steht(w)) continue;
      if (!(yield* sturzflug(W, w, da, 3))){ W.tut = "fliegt"; W.fluegel = true; continue; }
      treffer++;
      // Der Schlag wirft ihn wieder hoch in die Luft
      const von = mitte(W), grad = W.dreh, weg = W.richtung;
      W.tut = "salto";
      for (let t = 0; t < 1;){ t = Math.min(1, t + (yield) / .6); halte(W, rein(von.x - weg * 2 * B * t), von.y + (decke + B - von.y) * (1 - (1 - t) ** 2), grad - weg * (grad * weg + 270) * t); }
      W.richtung = -weg; W.dreh = -90 * weg; W.tut = "fliegt"; W.fluegel = true;
    }
    // Ein paar Blöcke weiter landen
    const p = mitte(W), v = W.richtung, orte = [[6, 10], [4, 16], [0, 99]].map(([a, b]) => landeplaetze(W, raum, w.x, a, b)).find(l => l.length), ort = orte ? eins(orte) : { x: rein(w.x - v * 7 * B), y: (w.boden ?? 0) };
    const s = Math.sign(ort.x - p.x) || 1;
    yield* fliege(W, flugweg(p, v).nach({ x: p.x + v * 2 * B, y: p.y }, { x: ort.x - s * 2.5 * B, y: ort.y - H - .3 * B }, { x: ort.x, y: ort.y - H }).punkte, true);
    Object.assign(W, { x: ort.x, y: ort.y, dreh: 0, vx: 0, steht: true }); welt.staub(W.x, W.y);
  }, true);
  for (let zeit = 0; zeit < 6 && !steht(w);) zeit += yield;
  W.richtung = Math.sign(w.x - W.x) || 1;
  yield* angle(W, { x: w.x, y: w.y });
  if (!laeuft() && !(w.schaden && !w.schaden.bereit)) feuere(w, { art: "stab", x: w.x, weit: 0 });
  W.richtung = Math.sign(W.x - w.x) || 1;
  yield* fliegWeg(S, W, W.richtung);
}

// ---------- Egg ----------
// Er baut ein Bücherregal und davor einen Stuhl, liest darin fünf Minuten und räumt alles wieder weg. Stuhl, Buch und Haltung stehen in leseplatz.js
function* egg(S, E){
  const { leseplatz, TEILE, baue, splittere, setzDich, stehAuf, lies } = yield* hole(import("/leseplatz.js")), regal = [];
  let platz = null, rest = LESEN;
  E.auftritt = leseplatz;
  S.weg = () => { regal.forEach(t => t.weg()); E.stuhl = null; };
  S.getroffen = () => { splittere(E); S.raster = raster(); };      // dann ist der Stuhl hin, und er sieht nach, was noch steht
  const stelle = weit => (platz.s + 1.5 + platz.d * weit) * welt.block, felder = () => [1, 2, 3].flatMap(h => [0, 1, 2].map(i => [platz.d > 0 ? platz.s + i : platz.s + 2 - i, platz.r - h]));
  const hin = function* (weit){ const x = stelle(weit), y = platz.r * welt.block; yield* geh(E, x); if (Math.abs(E.y - y) > 2) yield* wirf(E, { x, y }); E.richtung = -platz.d; };
  const abbau = function* (){
    if (E.stuhl) yield* hin(1.35);
    while (E.stuhl?.da > 0){ E.richtung = -platz.d; E.tut = "graebt"; E.tiefer = 0; for (let t = 0; t < .5;) t += yield; baue(E, -1); }
    E.stuhl = null;
    for (const t of [...regal].reverse()){
      if (!t.da) continue;                             // das hat schon jemand anders abgebaut
      if (Math.abs(E.x - stelle(2.2)) > 2) yield* geh(E, stelle(2.2));
      E.richtung = -platz.d; yield* hacke(E, t.s, t.r, .55); if (t.da) welt.grabe(t.s, t.r);
      yield* warte(.12);
    }
    regal.length = 0;
  };
  while (rest > 0){
    // Ist der Boden weg, sucht er sich einen neuen Platz
    if (platz && ![-1, 0, 1, 2, 3].every(i => i === (platz.d > 0 ? -1 : 3) || welt.fest(platz.s + i, platz.r))){ yield* abbau(); platz = null; }
    if (!platz){
      for (let zeit = 0; !(platz = regalplatz(S)); zeit += yield) if (zeit > 40) return E.element.hidden ? undefined : yield* geheWeg(S, E);
      yield* E.element.hidden ? komm(S, E, stelle(2.2)) : hin(2.2);
      E.richtung = -platz.d; yield* tu(E, "umsehen", 1.4);
    }
    for (const [x, y] of felder()) if (!welt.fest(x, y)){ yield* hin(2.2); yield* setze(E, -platz.d, () => { if (!welt.fest(x, y)) regal.push(setzeBrett(x, y, "regal")); }, .8); }
    yield* hin(1.35);
    const { s, r, d } = platz; E.stuhl = { s: s + 1.5, r, d, da: 0, get x(){ return this.s * welt.block; }, get y(){ return this.r * welt.block; } };
    while (E.stuhl?.da < TEILE) yield* setze(E, -d, () => baue(E, 1), .7);
    if (E.stuhl) yield* tu(E, "jubeln", 1.3);
    yield* setzDich(E);
    if (E.stuhl) S.raster = null;                      // Beim Lesen darf sich das Fenster ändern, dann rückt er einfach mit
    rest = yield* lies(E, rest, UMBLAETTERN);
    if (E.stuhl){
      S.raster = raster(); if (E.stuhl.r === platz.r) yield* stehAuf(E, stelle(1.35));
      else { yield* stehAuf(E); yield* wirf(E, { x: stelle(1.35), y: platz.r * welt.block }); E.vorn = 0; }      // er ist mit dem Stuhl in ein Loch gefallen
    }
  }
  yield* abbau();
  yield* geheWeg(S, E);
}
// Setzt ein Teil: Er duckt sich, der Arm schnellt nach vorn, dann ist es da
function* setze(g, d, was, dauer){
  yield* falle(g); g.richtung = d; g.tut = "setzt"; g.rest = g.dauer = dauer;
  while (g.rest > .25) g.rest -= yield;
  was();
  while (g.rest > 0) g.rest -= yield;
}
// Drei Blöcke breit und hoch frei, dazu auf einer Seite (d) Platz zum Stehen. s: die linke Spalte
function regalplatz(S){
  const B = welt.block, [l, re, r] = buehne(S), orte = [], frei = (x, hoch) => welt.fest(x, r) && Array.from({ length: hoch }, (_, i) => r - 1 - i).every(y => !welt.fest(x, y));
  for (let s = Math.ceil(l / B) + 1; (s + 4) * B <= re; s++){
    if (![s, s + 1, s + 2].every(x => frei(x, 3)) || kisten.some(k => k.r > s * B && k.l < (s + 3) * B && k.u > (r - 3) * B && k.o < r * B - 2)) continue;
    if (wesen.some(t => t.x > (s - .6) * B && t.x < (s + 3.6) * B && Math.abs(t.y - r * B) < 4 * B)) continue;      // da steht gerade jemand
    for (const d of [1, -1]) if (frei(d > 0 ? s + 3 : s - 1, 2)) orte.push({ s, r, d });
  }
  return eins(orte);
}

// ---------- Parrot und Theo ----------
// Er will hinaus, gräbt aber nach unten, bis es nicht mehr weitergeht. Dann holt ihn Theo
function* parrot(S, P, T){
  const B = welt.block, R = buehne(S)[2], s = schacht(S), x = (s + .5) * B, gegraben = [];
  const nachVorn = e => { e.style.zIndex = 6; };         // vor die Links, die Texte und die Leiste: In der Mitte ist viel im Weg, und man soll ihn sehen
  nachVorn(S.worte); S.worte.prepend(P.element, T.element);
  const tief = Math.round(welt.tief / B) - R, dauer = Math.max(.2, Math.min(.55, 24 / tief)), pause = Math.max(4, Math.round(tief / 5));
  const grabe = function* (i, r){ yield* hacke(P, i, r, dauer); if (!welt.abbaubar(i, r)) return; if (welt.grabe(i, r) === "brett") S.brett = true; else gegraben.push([i, r]); };
  try {
    // Ist dort über dem Boden etwas im Weg (am Handy die Uhr), erscheint er oben drauf und hüpft davor hinunter, sonst fällt er vom Himmel
    const dinge = kisten.filter(k => k.l < x && k.r > x && k.o < R * B), imWeg = dinge.filter(k => k.u > (R - 5.5) * B), dach = imWeg.find(k => welt.oben + k.o > 2.2 * B && !dinge.some(q => q.o < k.o && q.u > k.o - 2.2 * B));
    Object.assign(P, { x, y: dach?.o ?? (R - (imWeg.length ? 0 : 3.5)) * B, richtung: eins([-1, 1]), tut: "faellt" }); P.element.hidden = false; perlenstaub(P, "perle-da");
    if (dach) yield* mache(P, "umsehen", 1.3);
    yield* falle(P, true);
    for (let unten = false; !unten;){
      yield* sage(S, P, SATZ, 3.6, "schaut");
      for (let n = 0; n < pause && !unten;){
        const r = Math.round(P.y / B);
        if (!welt.fest(s, r)){ yield* falle(P, true); continue; }
        if (!welt.abbaubar(s, r)){ unten = true; break; }
        yield* grabe(s, r); n++;
      }
      while (!welt.fest(s, Math.round(P.y / B))) yield* falle(P, true);
    }
    yield* sage(S, P, SATZ, 3.6, "schaut");
    // Eine Nische, damit Theo neben ihm landen kann. Liegt dort auch schon Grundgestein, eine Stufe höher
    const r = Math.round(P.y / B), nische = [0, 1].flatMap(h => [1, -1].sort(() => Math.random() - .5).map(n => [n, r - h])).find(([n, r]) => (s + n) * B > 0 && (s + n + 1) * B <= welt.breite && [1, 2].every(h => welt.abbaubar(s + n, r - h) || !welt.fest(s + n, r - h)) && welt.fest(s + n, r)), n = nische?.[0];
    if (n){
      P.richtung = n;
      for (const h of [2, 1]) if (welt.fest(s + n, nische[1] - h)) yield* grabe(s + n, nische[1] - h);
      yield* geh(P, (s + .5 + n * .95) * B, 2);
      P.richtung = -n;
    }
    yield* tu(P, "umsehen", 1.6);
    // Theo fliegt den Schacht hinunter
    const { decke } = luftraum(T), v = S.hoehle ? 1 : x < welt.breite / 2 ? 1 : -1, start = { x: S.hoehle ? Math.max(T.von + B, x - 5 * B) : v > 0 ? -2 * B : welt.breite + 2 * B, y: decke + .5 * B }, H = T.hoch * B / 2, rand = { x, y: (R - 2) * B };
    T.richtung = v; halte(T, start.x, start.y, 90 * v); T.element.hidden = false; if (S.hoehle) perlenstaub(T, "perle-da");
    yield* zugleich(mitFluegeln(T, function* (vorne){
      nachVorn(vorne);
      yield* fliege(T, flugweg(start, v).nach({ x: start.x + (x - start.x) * .6, y: start.y }, { x, y: start.y }, rand, .5).nach({ x, y: rand.y + B }, { x, y: (r - 3) * B }, { x, y: r * B - H }).punkte, true, 15);
      Object.assign(T, { x, y: r * B, dreh: 0, steht: true });
    }, true), tu(P, "schaut", 3));
    T.richtung = n || 1; welt.staub(T.x, T.y); if (P.y > T.y - 2) T.schild.style.marginTop = "-20px";      // sonst liegen die Namen übereinander
    yield* zugleich(tu(P, "jubeln", 1.3), tu(T, "winken", 1.5));
    // Parrot wird klein, hüpft auf die Schulter und fliegt mit
    welt.funken(P.x, P.y - B, FEDERN, 40); welt.klang("puff", P.x, P.y, { laut: .6 }); welt.klang("fluegel", P.x, P.y);
    for (const k of ["breit", "hoch", "bildBreit", "bildHoch"]) P[k] *= .42;
    P.klein = true; P.tut = "springt"; T.schild.style.marginTop = "";
    const schulter = () => T.punkt("kopf", [5.6, -.2, 0]), von = [P.x, P.y];
    for (let t = 0; t < 1;){ t = Math.min(1, t + (yield) / .5); const [zx, zy] = schulter(); P.x = von[0] + (zx - von[0]) * t; P.y = von[1] + (zy - von[1]) * t - 3 * B * t * (1 - t); }
    P.auf = {}; P.tut = "sitzen"; P.rest = P.dauer = 1e6; P.steht = false;
    const reite = function* (){ for (;;){ const [zx, zy] = schulter(), a = T.dreh * Math.PI / 180, h = P.hoch * B / 2; P.richtung = T.richtung; halte(P, zx + Math.sin(a) * h, zy - Math.cos(a) * h, T.dreh); if (T.element.hidden || T.fertig) return; yield; } };
    yield* zugleich(fliegWeg(S, T, x < welt.breite / 2 ? 1 : -1, { x, y: (R - 3) * B }, function* (vorne){ nachVorn(vorne); vorne.append(P.element); }), reite());
    P.element.hidden = true;
  } finally {
    gegraben.forEach(([i, r]) => wachse(i, r, zufall(6, 30)));
    if (S.brett && S.wirt?.flicke) setTimeout(S.wirt.flicke, 9000);
  }
}
// Die Spalte in der Mitte der Seite (oder der Höhle). Geht es dort nicht, nimmt er eine daneben, höchstens zwei Blöcke weiter
function schacht(S){
  const B = welt.block, [l, re, R] = buehne(S), unten = Math.round(welt.tief / B) - 2, m = (l + re) / 2;
  const strafe = s => {
    const x = (s + .5) * B; let p = Math.abs(x - m) / B;
    if (!welt.fest(s, R)) p += 5;                                                   // da ist schon ein Loch, er will ja graben
    if (kisten.some(k => k.l < x + .25 * B && k.r > x - .25 * B && k.o < R * B)) p += 10;
    for (let r = R; r < unten; r++) if (welt.fest(s, r)){ if (!welt.abbaubar(s, r)) p += 100; else if (r !== R && welt.istBrett(s, r)) p += 3; }      // Lava, und lieber nicht durch das Holz in den Höhlen
    return p;
  };
  return [0, 1, -1, 2, -2].map(i => spalte(m) + i).map(s => [strafe(s), s]).sort((a, b) => a[0] - b[0])[0][1];
}

// ---------- Die Soldaten von Null ----------
// Zehn Portale gehen auf, die Soldaten stellen sich davor, Spoke und Z nehmen zwei Truthähne mit. Die Portale baut danach der Skin ab
function* soldaten(S, A, Z, M){
  const w = S.wirt, B = welt.block, [l, r, R] = buehne(S), breit = (r - l) / B, p = [.8, .7, .6].find(p => breit / (3.2 * p) >= 10) ?? .6, zahl = Math.max(4, Math.min(10, Math.round(breit / (3.2 * p))));
  const bild = yield* hole(ladeBild("/figuren/geheim.png")), portale = [], truppe = [], unten = x => Math.min(...[-1.5, 0, 1.5].map(i => grund(x + i * p * B, R * B)));
  const staune = function* (){ while (w.vorhaben === staune) yield* mache(w, eins(["umsehen", "ducken"]), 1.5); };
  if (w) w.vorhaben = staune;
  for (let i = 0; i < zahl; i++){
    const x = l + (2 * p + (breit - 4 * p) * i / (zahl - 1)) * B, el = bau("canvas", "portal"), c = el.getContext("2d"); el.width = 64; el.height = 80;
    Object.assign(el.style, { width: 4 * p * B + "px", height: 5 * p * B + "px" });
    for (let a = 0; a < 4; a++) for (let b = 0; b < 5; b++) if (a % 3 === 0 || b % 4 === 0) c.drawImage(bild, 0, 0, 16, 16, a * 16, b * 16, 16, 16);
    const y = unten(x);
    portale.push({ x, y, s: x + ([0, -.8, .8, -1.6, 1.6].find(i => grund(x + i * p * B, R * B) === y) ?? 0) * p * B, el, c, an: false });      // s: hier steht man davor, nicht über einem Loch
  }
  const mitteL = Math.floor(zahl * .3), mitteR = zahl - 1 - mitteL, ihre = [portale[mitteL], portale[mitteR]], posten = portale.filter(q => !ihre.includes(q));
  const offen = [...portale];
  try {
    yield* zugleich(flimmern(offen, bild), function* (){
      // Die Portale gehen auf, von der Mitte nach außen
      for (const q of [...portale].sort((a, b) => Math.abs(a.x - (l + r) / 2) - Math.abs(b.x - (l + r) / 2))){
        q.el.style.left = q.x - 2 * p * B + "px"; q.el.style.top = welt.oben + q.y - 5 * p * B + "px"; ebene.prepend(q.el); welt.klang("setze-stein", q.x, q.y);
        yield* warte(.16);
      }
      yield* warte(.4);
      for (const q of portale){ q.an = true; welt.funken(q.x, q.y - 2.5 * p * B, LILA, 22); welt.klang("perle-da", q.x, q.y, { laut: .5, hoch: .55 }); yield* warte(.07); }
      yield* warte(.7);
      // Die Soldaten: alle im Gleichschritt, gemalt wird nur einer (M)
      M.x = -6 * B; M.y = R * B; M.element.hidden = false; M.blickt = 0; M.steht = false;
      const groesse = .6, marsch = an => { M.tut = an ? "geht" : "steht"; M.vx = an ? 3 * B : 0; };
      for (const q of posten){ const el = bau("canvas", "soldat"); ebene.append(el); truppe.push({ q, el, c: el.getContext("2d"), x: q.s, y: q.y, da: 0, d: q.x < (l + r) / 2 ? 1 : -1 }); }
      const male = M.male;
      M.male = () => {
        male();
        if (M.figur.renderPaused) return;
        M.figur.renderPaused = true; M.figur.render();      // nur malen, wenn die Kopien es auch brauchen
        const von = M.figur.canvas, g = Math.round(von.width * groesse), rand = (von.width - g) / 2, px = M.bildBreit * B * groesse;
        for (const t of truppe){
          if (t.el.width !== g){ t.el.width = t.el.height = g; Object.assign(t.el.style, { width: px + "px", height: px + "px", transformOrigin: `50% ${px / 2 + M.hoch * B / 2}px` }); }
          t.c.clearRect(0, 0, g, g); if (t.da > 0) t.c.drawImage(von, rand, rand, g, g, 0, 0, g, g);
          const k = .8 + .2 * t.da; t.el.style.opacity = t.da; t.el.style.transform = `translate(${t.x - px / 2}px,${welt.oben + t.y - M.hoch * B / 2 - px / 2}px) scale(${k * (M.blickt === undefined ? t.d : 1)},${k})`;
        }
      };
      const schritte = function* (){ for (let n = 0;; yield){ const i = Math.floor(M.phase / Math.PI); if (i !== n && M.vx){ n = i; for (const t of [truppe[0], truppe.at(-1)]) welt.klang("schritt-stein", t.x, t.y, { laut: .5, abstand: .01 }); } if (truppe.fertig) return; } };
      const auftritt = function* (an){                 // kommen aus den Portalen oder gehen wieder hinein
        marsch(true); M.blickt = an ? 0 : Math.PI;
        for (let t = 0; t < 1;){ t = Math.min(1, t + (yield) / .8); for (const s of truppe) s.da = an ? t : 1 - t; }
        marsch(false);
      };
      yield* zugleich(schritte(), function* (){
        yield* zugleich(auftritt(true), heraus(A, ihre[0]), heraus(Z, ihre[1]));
        M.blickt = undefined; yield* warte(.5);
        const beute = tiere(S).sort((a, b) => Math.abs(a.x - (l + r) / 2) - Math.abs(b.x - (l + r) / 2)).slice(0, 2).sort((a, b) => a.x - b.x);
        let fertig = false;
        yield* zugleich(function* (){
          const einzeln = beute.length < 2;
          yield* zugleich(fange(A, beute[0], ihre[0]), einzeln ? tu(Z, "klatschen", 2.2) : fange(Z, beute[1], ihre[1])); fertig = true;
        }(), function* (){ while (!fertig){ M.tut = "schwert"; M.rest = M.dauer = 2.4; while (M.rest > 0) M.rest -= yield; M.tut = "steht"; yield* warte(1.2); } }());
        yield* zugleich(auftritt(false), hinein(A, ihre[0]), hinein(Z, ihre[1]));
        truppe.fertig = true;
      }());
      M.element.hidden = true; truppe.splice(0).forEach(t => t.el.remove());
      yield* warte(.6);
      // Der Skin baut die Portale ab. Gibt es keinen, gehen sie von allein aus
      if (!w){ for (const q of [...offen]){ zerfalle(q, offen); yield* warte(.35); } return; }
      w.vorhaben = function* (){
        const frei = () => landeplaetze(w, luftraum(w), w.x, -1, 99).sort((a, b) => Math.abs(a.x - w.x) - Math.abs(b.x - w.x))[0];
        if (!steht(w) && frei()){ yield* wirf(w, frei()); yield* warte(.2); }
        while (offen.length){
          const q = offen.reduce((a, b) => Math.abs(b.x - w.x) < Math.abs(a.x - w.x) ? b : a), d = q.x > w.x ? 1 : -1, x = Math.max(l + .5 * B, Math.min(r - .5 * B, q.x - d * .9 * B));
          yield* geh(w, x, 3.8); yield* falle(w);
          w.richtung = q.x > w.x ? 1 : -1;
          yield* hacke(w, spalte(q.x + (w.x - q.x) * .3), Math.round(w.y / B) - 1, 1.3, n => {
            welt.klang("hacke-stein", q.x, q.y); welt.funken((q.x + w.x) / 2, q.y - B, DUNKEL, 7);
            if (n === 3 && q.an){ q.an = false; q.c.clearRect(16, 16, 32, 48); welt.klang("bruch-glas", q.x, q.y); welt.funken(q.x, q.y - 2.4 * p * B, LILA, 30); }
          });
          zerfalle(q, offen);
          yield* warte(.15);
        }
        if (frei()) yield* geh(w, frei().x, 3.8);      // nicht unter einem Link stehen bleiben
        w.schwebt = false; w.vorhaben = null; yield* mache(w, "jubeln");
      };
      while (offen.length) yield;
      yield* warte(1.5);
    }());
  } finally { for (const { fang } of [A, Z]) if (fang) unterbrich(fang); for (const q of portale) q.el.remove(); for (const t of truppe) t.el.remove(); }

  function zerfalle(q){
    offen.splice(offen.indexOf(q), 1); q.an = false; q.el.classList.add("kaputt-gehen"); setTimeout(() => q.el.remove(), 320);
    for (const [a, b] of [[-1.5, .5], [1.5, .5], [-1.5, 2.5], [1.5, 2.5], [0, 4.5]]) welt.funken(q.x + a * p * B, q.y - b * p * B, DUNKEL, 9);
    welt.klang("bruch-block", q.x, q.y); welt.staub(q.x, q.y);
  }
}
function* hole(versprechen){ let da, fehler; versprechen.then(b => { da = b; }, e => { fehler = e; }); while (!da){ if (fehler) throw fehler; yield; } return da; }
// Das Innere der offenen Portale bewegt sich, bis alle weg sind
function* flimmern(offen, bild){
  for (let zeit = 0, nr = 0; offen.length;){
    if ((zeit -= yield) > 0) continue;
    zeit = .09; nr = (nr + 1) % 8;
    for (const { c } of offen.filter(q => q.an)){ c.clearRect(16, 16, 32, 48); for (let i = 0; i < 6; i++) c.drawImage(bild, 32 + nr * 16, 0, 16, 16, 16 + i % 2 * 16, 16 + (i >> 1) * 16, 16, 16); }
  }
}
const blende = function* (g, an, dauer){ g.tut = "geht"; g.steht = false; g.vx = 3 * welt.block; for (let t = 0; t < 1;){ t = Math.min(1, t + (yield) / dauer); g.element.style.opacity = an ? t : 1 - t; } g.vx = 0; g.tut = "steht"; g.steht = true; };
function* heraus(g, q){
  Object.assign(g, { x: q.s, y: q.y, blickt: 0 }); g.element.style.opacity = 0; g.element.hidden = false;
  yield* blende(g, true, .8); g.blickt = undefined;
}
function* hinein(g, q){
  if (g.element.hidden) return;
  if (Math.abs(g.x - q.s) > 2) yield* geh(g, q.s);
  g.blickt = Math.PI; yield* blende(g, false, .7); g.element.hidden = true; g.element.style.opacity = ""; g.blickt = undefined;
}
// Holt einen Truthahn an der Leine ins Portal. Nimmt der Besucher ihn in die Hand, ist er wieder frei
function* fange(g, t, q){
  const da = () => wesen.includes(t) && t !== gehalten && t.steht && !t.tot;
  if (!t || !(yield* geh(g, () => da() ? t.x - (Math.sign(t.x - g.x) || 1) * 1.05 * welt.block : null, 4))) return;
  g.richtung = Math.sign(t.x - g.x) || 1;
  yield* tu(g, "setzt", .5);
  if (!da() || Math.abs(t.x - g.x) > 3 * welt.block) return;
  unterbrich(t); t.partner = t.ziel = null; t.ablauf = anDerLeine(t, g); t.ablauf.next(); welt.klang("huhn-weh", t.x, t.y, { hoch: .8 });
  yield* geh(g, q.s, 2.8);
  if (g.fang !== t) return;
  // Beide verschwinden im Portal
  g.blickt = Math.PI; g.zieht = q.s;
  yield* zugleich(blende(g, false, .9), function* (){ for (let zeit = 0; zeit < .9 && g.fang === t;){ zeit += yield; t.element.style.opacity = Math.max(0, 1 - zeit / .9); } t.element.style.opacity = ""; }());
  g.element.hidden = true; g.element.style.opacity = ""; g.blickt = undefined;
  welt.funken(q.x, q.y - welt.block, LILA, 30); welt.klang("perle-weg", q.x, q.y);
  if (g.fang === t){ unterbrich(t); nimm(t); }
}
function* anDerLeine(t, g){
  const leine = bau("div", "leine"); ebene.append(leine); g.fang = t;
  try {
    Object.assign(t, { schwebt: true, steht: true, liegt: 0, dreh: 0 });
    for (;;){
      const B = welt.block, weit = (g.zieht ?? g.x) - t.x, ab = Math.max(0, Math.abs(weit) - (g.zieht === undefined ? 1.15 * B : 0));
      t.vx = ab < .04 * B ? 0 : Math.sign(weit) * Math.min(5 * B, ab * 7); t.tut = t.vx ? "geht" : "steht"; if (t.vx) t.richtung = Math.sign(weit);
      const [x0, y0] = g.punkt("holz", [0, 0, 0]), x = t.x + t.richtung * .2 * B, y = t.y - .75 * t.hoch * B / 1.7 * 1.2;
      leine.style.width = Math.hypot(x - x0, y - y0) + "px"; leine.style.opacity = g.element.style.opacity; leine.style.transform = `translate(${x0}px,${welt.oben + y0}px) rotate(${Math.atan2(y - y0, x - x0)}rad)`;
      const dt = yield; t.x += t.vx * dt; t.y += (grund(t.x, t.y) - t.y) * Math.min(1, 12 * dt);
    }
  } finally { leine.remove(); g.fang = null; g.zieht = undefined; t.element.style.opacity = ""; }
}
// Der Skin der Soldaten, selbst gemalt: ganz schwarz, weiße Augen und das Zeichen Ø auf der Brust
function maleSoldat(){
  const c = document.createElement("canvas").getContext("2d"), feld = (farbe, x, y, b = 1, h = 1) => { c.fillStyle = farbe; c.fillRect(x, y, b, h); };
  c.canvas.width = c.canvas.height = 64;
  for (const [x, y, b, h] of [[0, 0, 32, 16], [0, 16, 56, 16], [16, 48, 32, 16]]) for (let i = 0; i < b * h; i++) feld(eins(["#0b0b10", "#101018", "#15151f", "#0e0e15"]), x + i % b, y + Math.floor(i / b));
  for (const x of [9, 13]){ feld("#ffffff", x, 12, 2, 1); feld("#8fa0c8", x, 13, 2, 1); }
  const Ø = [" ###  ", "#  ## ", "# # # ", "## #  ", " ###  "]; Ø.forEach((zeile, y) => [...zeile].forEach((z, x) => z === "#" && feld("#e9edf7", 21 + x, 22 + y)));
  for (const [x, y] of [[0, 30], [16, 62], [40, 30], [32, 62]]) feld("#2b2b3a", x, y, 16, 1);
  return c.canvas;
}
