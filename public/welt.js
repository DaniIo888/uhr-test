// Blockwelt hinter den Seiten: oben Himmel, darunter Blöcke. Woher die Texturen kommen, steht in bloecke/QUELLE.md.
// Alles wird klein gezeichnet und dann vergrößert, deshalb sieht man die einzelnen Pixel.
import { ton } from "/sounds.js";

const B = 16;                                        // ein Block ist 16 kleine Pixel breit
// Reihenfolge wie im Bild bloecke.png (acht nebeneinander). Die Farbe wird gemalt, solange das Bild fehlt.
const BLOECKE = {
  gras: "#747d4a", erde: "#6d5446", stein: "#837b76", tiefe: "#464444", grund: "#5c4e43", kies: "#706a64", sand: "#ddab7f", sandstein: "#c49576",
  schneegras: "#a29a97", schnee: "#dde6eb", eis: "#92c6e4", netherrack: "#823327", seelensand: "#5b4633", schwarzstein: "#1e1d20", basalt: "#4b4440", glowstone: "#cb9a61",
  endstein: "#ddd682", purpur: "#a170af", obsidian: "#0d0a1a", fackel: "#504238", kohle: "#6d6663", kupfer: "#826e67", eisen: "#867b75", gold: "#857768",
  redstone: "#815c59", lapis: "#70727d", smaragd: "#747a68", diamant: "#7a7d7f", quarz: "#854036", nethergold: "#8e472a", "t-kohle": "#3f3c3b", "t-kupfer": "#534743",
  "t-eisen": "#585350", "t-gold": "#574e41", "t-redstone": "#5a3d3c", "t-lapis": "#3f4b5b", "t-smaragd": "#405248", "t-diamant": "#4b5d65", lava: "#b32d11"      // danach sieben weitere Bilder für die Lava
};
export const NR = Object.fromEntries(Object.keys(BLOECKE).map((name, i) => [name, i]));
const KIPPBAR = new Set(["erde", "stein", "kies", "schnee", "netherrack", "seelensand", "schwarzstein", "endstein"]);      // dürfen auch auf dem Kopf stehen
const FEST = new Set(["purpur", "sand", "sandstein"]);                 // werden gar nicht gespiegelt
const PUNKTE = { kohle: 2, kupfer: 2, eisen: 3, quarz: 3, nethergold: 3, glowstone: 3, obsidian: 3, lapis: 4, redstone: 4, purpur: 4, gold: 5, diamant: 8, smaragd: 10 };      // alles andere 1
// Wie sich ein Block anhört, alles andere ist Stein. BRUCH: beim Kaputtgehen, HACKE: beim Draufhauen
const KLANG = { gras: "gras", schneegras: "gras", erde: "erde", seelensand: "erde", sand: "sand", schnee: "sand", kies: "kies", eis: "eis", glowstone: "glas" };
const BRUCH = { gras: "hacke-erde", erde: "hacke-erde", sand: "bruch-kies", kies: "bruch-kies", eis: "bruch-eis", glas: "bruch-glas", holz: "hacke-holz", stein: "bruch-block" };
const HACKE = { gras: "hacke-erde", erde: "hacke-erde", sand: "schritt-sand", kies: "schritt-kies", holz: "hacke-holz" };
const FEUERWERK = ["#ffd66b", "#ff7d86", "#7fe3ff", "#b79bff", "#8be0a4", "#ffffff"];

// Immer dieselbe Zufallszahl (0 bis 1) für dieselbe Stelle, damit die Welt beim Neuzeichnen gleich bleibt
export function streu(x, y, z = 0){
  let h = Math.imul(x + 101, 374761393) ^ Math.imul(y + 211, 668265263) ^ Math.imul(z + 307, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
// Dasselbe mit weichen Übergängen, für Hügel und Flecken
function sanft(x, y, z){
  const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b;
  return (streu(a, b, z) * (1 - u) + streu(a + 1, b, z) * u) * (1 - v) + (streu(a, b + 1, z) * (1 - u) + streu(a + 1, b + 1, z) * u) * v;
}

// ---------- Was wo liegt. x, y: Block, t: Tiefe von 0 (oben) bis 1 (unten) ----------
// Erze: [Name, von Tiefe, bis Tiefe, Häufigkeit]
const OBERWELT = [["kohle", 0, .6, .2], ["kupfer", 0, .5, .12], ["eisen", .08, .8, .12], ["lapis", .4, 1, .08], ["gold", .45, 1, .08], ["redstone", .5, 1, .11], ["diamant", .6, 1, .1], ["smaragd", .15, 1, .03]];
const NETHER = [["quarz", 0, 1, .24], ["nethergold", 0, 1, .14], ["glowstone", 0, 1, .11]];
const ENDE = [["obsidian", 0, 1, .3], ["purpur", 0, 1, .2]];
// Erze liegen in kleinen Adern: in jedem Feld aus 5x4 Blöcken höchstens eine
function ader(x, y, t, erze){
  const b = Math.floor(y / 4), a = Math.floor((x + b * 2) / 5);
  const weit = Math.abs(x + b * 2 - a * 5 - 1 - Math.floor(streu(a, b, 11) * 3)) + Math.abs(y - b * 4 - 1 - Math.floor(streu(a, b, 12) * 2));
  if (weit > 1 + (streu(a, b, 13) > .6) || (weit && streu(x, y, 14) < .35)) return "";
  let w = streu(a, b, 15);
  for (const [name, von, bis, anteil] of erze) if (t >= von && t <= bis){ if (w < anteil) return name; w -= anteil; }
  return "";
}
// Kleine Hohlräume, unten steht Lava
function lavasee(x, y, dichte){
  const b = Math.floor(y / 7), a = Math.floor((x + b * 4) / 9);
  if (streu(a, b, 40) > dichte) return "";
  const dx = Math.abs(x + b * 4 - a * 9 - 4), dy = y - b * 7 - 1 - Math.floor(streu(a, b, 41) * 3), breit = 1 + Math.floor(streu(a, b, 42) * 3);
  return (dy === 0 && dx <= breit) || (dy === -1 && dx < breit) ? "luft" : (dy === 1 && dx <= breit) || (dy === 2 && dx < breit) ? "lava" : "";
}
function gestein(x, y, t){
  if (t + (streu(x, y, 1) - .5) * .12 > .55){ const erz = ader(x, y, t, OBERWELT); return ["tiefe", erz && "t-" + erz]; }
  const fleck = sanft(x / 4, y / 3, 16);
  return fleck > .8 ? ["kies"] : fleck < .18 ? ["erde"] : ["stein", ader(x, y, t, OBERWELT)];
}
// Jede Welt gibt für einen Block [Gestein, was darin steckt] zurück. Das Gestein ist auch die Rückwand, wenn dort gegraben ist.
const BAUPLAN = {
  wiese: (x, y, t) => y < 1 ? ["gras"] : y < 2.5 + 3 * sanft(x / 4, 0, 7) ? ["erde"] : gestein(x, y, t),
  wueste: (x, y, t) => y < 2 + 3 * sanft(x / 4, 0, 7) ? ["sand"] : y < 5 + 4 * sanft(x / 5, 0, 8) || t + sanft(x / 4, 0, 8) * .06 < .33 ? ["sandstein"] : gestein(x, y, t),
  schnee(x, y, t){
    const teich = sanft(x / 3, 0, 9);
    if (y < 2 && teich > .77) return ["eis"];
    if (y < 2 && teich < .24) return ["schnee"];
    if (y < 1) return ["schneegras"];
    if (y < 2.5 + 3 * sanft(x / 4, 0, 7)) return ["erde"];
    return sanft(x / 5, y / 2.5, 17) > .78 ? ["eis"] : gestein(x, y, t);
  },
  nether(x, y, t){
    const see = y > 1 && lavasee(x, y, .25 + t * .4), fleck = sanft(x / 5, y / 4, 18);
    const stoff = fleck > .77 ? "seelensand" : fleck < .22 ? "schwarzstein" : sanft(x / 6, y / 7, 19) + t * .2 > .82 ? "basalt" : "netherrack";
    return [stoff, see || (stoff === "netherrack" ? ader(x, y, t, NETHER) : "")];
  },
  ende: (x, y, t) => ["endstein", y > 1 ? ader(x, y, t, ENDE) : ""]
};
const SCHATTEN = { wiese: [10, 10, 18], wueste: [14, 10, 14], schnee: [8, 12, 26], nether: [22, 4, 4], ende: [10, 5, 20] };      // Farbe der Dunkelheit
const HINTEN = { gras: "erde", schneegras: "erde" };                    // Rückwand gleich unter der Oberfläche
// So stark wird ein Block als Rückwand abgedunkelt: helle mehr, damit weiße Schrift überall gut lesbar ist
const WAND = Object.fromEntries(Object.entries(BLOECKE).map(([name, f]) => [name, Math.max(.5, 1 - 30 / Math.max(...[1, 3, 5].map(i => parseInt(f.slice(i, i + 2), 16)))).toFixed(2)]));

// Texturen laden. Klappt das nicht, bleiben die einfachen Farben.
let texturen = null, pixel = null;
const geladen = (async () => {
  const bild = new Image(); bild.src = "/bloecke/bloecke.png"; await bild.decode();
  const c = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  c.canvas.width = bild.width; c.canvas.height = bild.height; c.drawImage(bild, 0, 0);
  pixel = c.getImageData(0, 0, bild.width, bild.height); texturen = bild;
})().catch(e => console.warn(e));
// Zufällige Farbe aus der Textur, für die Krümel beim Abbauen
function kruemel(name){
  if (!pixel) return BLOECKE[name];
  const x = NR[name] % 8 * B + Math.floor(Math.random() * B), y = (NR[name] >> 3) * B + Math.floor(Math.random() * B);
  return "rgb(" + pixel.data.slice((y * pixel.width + x) * 4, (y * pixel.width + x) * 4 + 3) + ")";
}
// Weicher Lichtschein (innen, Mitte, außen), einmal gemalt und dann nur noch kopiert
function schein(...stufen){
  const c = document.createElement("canvas").getContext("2d"); c.canvas.width = c.canvas.height = 128;
  const v = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  stufen.forEach((s, i) => v.addColorStop([0, .4, 1][i], s));
  c.fillStyle = v; c.fillRect(0, 0, 128, 128);
  return c.canvas;
}
// Kanten, damit man auch in einer Fläche die einzelnen Blöcke erkennt
const kanten = (() => {
  const c = document.createElement("canvas").getContext("2d"); c.canvas.width = c.canvas.height = B;
  c.fillStyle = "rgba(255,255,255,.07)"; c.fillRect(0, 0, B, 1); c.fillRect(0, 1, 1, B - 1);
  c.fillStyle = "rgba(0,0,0,.13)"; c.fillRect(1, B - 1, B - 1, 1); c.fillRect(B - 1, 1, 1, B - 2);
  return c.canvas;
})();

// Wo Sonne oder Mond stehen, wenn der Himmel fest gewählt ist: von links, von oben (0 bis 1)
const SONNE = { morgen: [.58, .46], tag: [.6, .12], abend: [.91, .44], nacht: [.6, .12] };
// Farben des Himmels nach der Uhrzeit des Besuchers
function himmelJetzt(){
  const t = new Date(), h = t.getHours() + t.getMinutes() / 60;
  return h < 6 || h >= 21 ? "nacht" : h < 8.5 ? "morgen" : h < 17 ? "tag" : "abend";
}

// Welten zur Auswahl
export const WELTEN = { wiese: "Wiese", wueste: "Wüste", schnee: "Schnee", nether: "Nether", ende: "Das Ende" };
// Welcher Himmel gerade zu sehen ist. Nether und Ende haben ihren eigenen.
export function himmelArt(welt, himmel){
  if (himmel === "farbe") return "farbe";
  if (welt === "nether" || welt === "ende") return welt;
  return himmel === "auto" ? himmelJetzt() : himmel;
}

// Wo ein Element im Fenster steht. Bebt die Seite gerade (leben.css), wird das Wackeln wieder abgezogen
export function rahmen(e){
  const r = e.getBoundingClientRect(); if (!document.documentElement.classList.contains("bebt")) return r;
  const wackler = new DOMMatrix(getComputedStyle(document.querySelector("main")).transform); return new DOMRect(r.x - wackler.e, r.y - wackler.f, r.width, r.height);
}

// Nur freie Flächen zählen, nicht Knöpfe, Texte oder Vorführungen
export const istFrei = e => e.target instanceof Element && !e.target.closest("a,button,input,select,label,h1,h2,h3,p,li,figure,canvas,form,[data-fest]");

// boden: Element, an dessen Unterkante die Erde anfängt. hoehlen: Elemente, um die herum frei gegraben ist (beides Funktionen).
// ziel(): Stelle auf dem Bildschirm, zu der die Punkte fliegen. beiPunkt() wird für jeden Punkt aufgerufen.
export function starteWelt({ canvas, boden, hoehlen, ziel, beiPunkt, welt = "wiese", himmel: himmelWahl = "auto" }){
  const fels = document.createElement("canvas"), f = fels.getContext("2d");      // nur die Blöcke, wird seltener neu gemalt
  const c = canvas.getContext("2d"), ruhig = matchMedia("(prefers-reduced-motion:reduce)");
  const fertig = document.createElement("canvas"), g = fertig.getContext("2d");      // Blöcke mit Dunkelheit darüber
  const licht = document.createElement("canvas"), l = licht.getContext("2d");     // nur die Dunkelheit, ein Pixel je Block, wird weich vergrößert
  const feuer = schein("rgba(255,170,70,.42)", "rgba(255,130,40,.15)", "rgba(255,110,30,0)"), glut = schein("rgba(255,150,50,.13)", "rgba(255,110,30,.06)", "rgba(255,90,20,0)");
  const weg = new Set(), teilchen = [], bretter = new Map();      // bretter: liegen in den Höhlen, Stelle -> was beim Abbauen passiert
  let S, BC, breite, hoehe, oben, spalten, reihen, luft = new Set(), texte = [], fackeln = [], feld = [], lava = [], lage = 0, von = 0, bis = 0;
  let messen = false, neu = true, neuesLicht = true, schatten = null, dunkel = null, himmelVorher = "";       // neu: Blöcke neu malen, neuesLicht: nur die Helligkeit
  let maus = null, graebt = false, begann = false, letzterAbbau = 0, letztesBild = 0, vorher = 0;
  const schluessel = (x, y) => x + "," + y;

  function vermessen(){
    S = innerWidth <= 760 ? 2 : 3; BC = B * S;
    const seite = canvas.parentElement, hier = scrollY;
    breite = document.documentElement.clientWidth; hoehe = seite.offsetHeight;
    oben = Math.round((rahmen(boden()).bottom + hier) / S) * S;
    spalten = Math.ceil(breite / BC); reihen = Math.ceil((hoehe - oben) / BC);
    const w = Math.ceil(breite / S), h = Math.ceil(Math.min(innerHeight * 2, hoehe) / S);
    if (canvas.width !== w) canvas.width = w;                       // auch gleiche Werte würden das Bild kurz löschen
    if (canvas.height !== h) canvas.height = h;
    canvas.style.width = canvas.width * S + "px"; canvas.style.height = canvas.height * S + "px";
    luft = new Set(); fackeln = [];
    // Texte, die direkt auf dem Himmel stehen: Sonne und Mond machen ihnen Platz
    texte = [...document.querySelectorAll("#titel,#kurztext,.worte>:is(h1,p),.kopf h1,.auf-himmel>.marke,.auf-himmel nav a:not(.taste)")].map(rahmen).filter(r => r.height)
      .map(r => [r.left / S, (r.top + hier) / S, r.right / S, (r.bottom + hier) / S]);
    let davor = null;
    for (const e of hoehlen()){
      const r = rahmen(e);
      if (!r.height) continue;                                      // gerade ausgeblendet
      const x1 = Math.floor(r.left / BC), x2 = Math.ceil(r.right / BC) - 1;
      const y1 = Math.floor((r.top + hier - oben) / BC), y2 = Math.ceil((r.bottom + hier - oben) / BC) - 1;
      for (let y = y1 - 1; y <= y2 + 1; y++) for (let x = x1 - 1; x <= x2 + 1; x++){
        const rand = x < x1 || x > x2 || y < y1 || y > y2;
        if (y > 0 && (!rand || streu(x, y, 3) < .34)) luft.add(schluessel(x, y));
      }
      for (const x of [Math.max(0, x1), Math.min(Math.floor(breite / BC) - 1, x2)]) fackeln.push([x * B + 8, Math.max(1, S === 2 ? y1 : y1 + 1) * B + oben / S + 6]);      // am Handy über dem Text
      // Schacht von der Höhle darüber (oder von der Oberfläche) herunter
      const mitte = Math.floor(breite / 2 / BC);
      for (let y = davor ?? 0; y < y1; y++){
        const x = mitte + Math.round((streu(0, y >> 1, 4) - .5) * 2);
        luft.add(schluessel(x, y)); luft.add(schluessel(x - 1, y));
      }
      davor = y2 + 1;
    }
    feld = [];
    for (let y = 0; y < reihen; y++) for (let x = 0; x < spalten; x++){
      const grund = y >= reihen - 1 || (y === reihen - 2 && streu(x, y, 5) < .5), b = grund ? ["grund"] : BAUPLAN[welt](x, y, y / reihen);
      feld.push(b);
      if (b[1] === "luft") luft.add(schluessel(x, y));
    }
    // Lava, die neben oder über einer Höhle in der Luft hängen würde, ist dort fest geworden
    feld.forEach(([gestein, b], i) => {
      const x = i % spalten, y = (i - x) / spalten;
      if (b === "lava" && [[x - 1, y], [x + 1, y], [x, y + 1]].some(p => luft.has(schluessel(...p)))) feld[i] = [gestein];
    });
    lage = -1; neu = true;
  }

  const stoff = (x, y) => feld[y * spalten + x][0], block = (x, y) => feld[y * spalten + x][1] || stoff(x, y);
  const fest = (x, y) => y >= 0 && y < reihen && x >= 0 && x < spalten && !weg.has(schluessel(x, y)) && !luft.has(schluessel(x, y));
  const material = (x, y) => bretter.has(schluessel(x, y)) ? "holz" : y >= reihen || x < 0 || x >= spalten || y < 0 ? "stein" : KLANG[block(x, y)] ?? "stein";
  // Geräusch an einer Stelle (Bildpunkte ab der Oberfläche): außerhalb vom Fenster wird es leiser
  function klang(name, x, y, { laut = 1, ...mehr } = {}){
    const hier = y + oben - scrollY, weit = Math.max(0, -hier, hier - innerHeight) / (innerHeight * .7);
    ton(name, { laut: laut * Math.max(0, 1 - weit), seite: (x / breite - .5) * 1.3, ...mehr });
  }
  const zelle = m => [Math.floor(m.x / BC), Math.floor((m.y + scrollY - oben) / BC)];

  // ---------- Zeichnen ----------
  function kachel(name, px, py, x, y){
    if (!texturen){ f.fillStyle = BLOECKE[name]; f.fillRect(px, py, B, B); return; }
    const art = streu(x, y, 6), quer = !FEST.has(name) && art < .5, kopf = KIPPBAR.has(name) && art * 4 % 2 < 1;      // gespiegelt fällt die Wiederholung nicht auf
    f.setTransform(quer ? -1 : 1, 0, 0, kopf ? -1 : 1, px + (quer ? B : 0), py + (kopf ? B : 0));
    f.drawImage(texturen, NR[name] % 8 * B, (NR[name] >> 3) * B, B, B, 0, 0, B, B);
    f.setTransform(1, 0, 0, 1, 0, 0);
  }

  function himmel(art, jetzt){
    const b = canvas.width, boden = oben / S, t = new Date(), zeit = ruhig.matches ? 0 : jetzt;
    const hell = document.documentElement.hasAttribute("data-hell"), nacht = art === "nacht";
    if (!hell && welt !== "nether") for (let i = 0; i < Math.min(90, b * boden / 1500); i++){
      const x = Math.floor(streu(i, 1, 20) * b), y = Math.floor(streu(i, 2, 20) * boden * (art === "morgen" || art === "abend" ? .45 : .9));
      c.globalAlpha = (.35 + .5 * Math.abs(Math.sin(zeit / 1400 + i))) * (art === "farbe" ? .5 : 1);
      c.fillStyle = art === "ende" && i % 3 ? "#cdb4ff" : "#fff"; c.fillRect(x, y, 1 + (i % 7 === 0), 1 + (i % 7 === 0));
    }
    c.globalAlpha = 1;
    if (art in SONNE){
      const h = t.getHours() + t.getMinutes() / 60, weg = nacht ? ((h + 3) % 24) / 9 : (h - 6) / 15, bogen = Math.sin(Math.PI * weg);      // weg: 0 = geht links auf, 1 = geht rechts unter
      const [vonLinks, vonOben] = S === 2 ? [.87, .76]              // am Handy unten rechts, sonst wäre sie hinter der Uhr oder dem Text
        : himmelWahl === "auto" ? [.54 + .42 * weg, .62 - .5 * bogen] : SONNE[art];
      const y = Math.round(vonOben * boden), stoert = x => texte.some(([l, o, r, u]) => x + 13 > l && x - 13 < r && y + 13 > o && y - 13 < u);
      const x = [vonLinks, .94, .06].map(v => Math.round(v * b)).find(x => !stoert(x));      // steht überall Text, bleibt sie weg
      if (x !== undefined){
        c.fillStyle = nacht ? "#dfe6f5" : "#ffe9a3"; c.fillRect(x - 11, y - 11, 22, 22);
        c.fillStyle = nacht ? "#c3cde3" : "#fff7d6";
        if (nacht) for (const [a, d, g] of [[-7,-6,5],[2,1,6],[-5,5,3],[5,-8,3]]) c.fillRect(x + a, y + d, g, g);
        else c.fillRect(x - 7, y - 7, 14, 14);
      }
    }
    c.fillStyle = art === "farbe" && !hell ? "#000" : "#fff";        // dunkle Wolken, sonst wird helle Schrift darauf blass
    if (welt !== "nether" && welt !== "ende"){                      // Wolken
      c.globalAlpha = { tag: .8, nacht: .07, morgen: .15, abend: .12, farbe: hell ? .45 : .06 }[art];
      for (let i = 0; i < 6; i++){
        const w = 34 + streu(i, 0, 30) * 40, lauf = (streu(i, 1, 30) * (b + 160) + zeit / 260 * (.6 + streu(i, 3, 30))) % (b + 160) - 100;
        const cy = Math.round(boden * (.06 + .5 * streu(i, 2, 30)));
        c.fillRect(Math.round(lauf), cy, w, 8); c.fillRect(Math.round(lauf) + 8, cy - 6, w * .5, 6); c.fillRect(Math.round(lauf) + 14, cy + 8, w * .55, 4);
      }
    }
    c.fillStyle = "#fff";
    const zahl = welt === "schnee" ? 110 : welt === "nether" ? 60 : 0;      // Schneeflocken fallen, Funken steigen auf
    for (let i = 0; i < Math.min(zahl, b * boden / 1000); i++){
      const p = (streu(i, 2, 50) + zeit / 1000 * (.04 + .05 * streu(i, 3, 50))) % 1, gross = 1 + (i % 4 === 0);
      const x = Math.round(streu(i, 1, 50) * b + Math.sin(zeit / 1300 + i) * 6);
      if (welt === "schnee"){ c.globalAlpha = .85; c.fillRect(x, Math.round(p * boden), gross, gross); }
      else { c.globalAlpha = (1 - p) * (.6 + .4 * Math.sin(zeit / 160 + i)); c.fillStyle = ["#ffb347", "#ff7a2e", "#ffd98a"][i % 3]; c.fillRect(x, Math.round((1 - p) * boden), gross, gross); }
    }
    c.globalAlpha = 1;
  }

  function male(jetzt){
    const art = himmelArt(welt, himmelWahl), o = oben / S;
    if (art !== himmelVorher){ himmelVorher = art; neu = true; }     // nachts ist es auch am Boden dunkler
    if (neu) maleFels(art);                                         // sonst bewegen sich nur Himmel, Licht und Teilchen
    if (neu || neuesLicht) maleLicht();
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height);
    c.translate(0, -lage / S); c.imageSmoothingEnabled = false;
    if (lage < oben) himmel(art, jetzt);
    c.drawImage(fertig, 0, lage / S);
    if (texturen){
      const bild = NR.lava + (ruhig.matches ? 0 : Math.floor(jetzt / 220) % 8);
      for (const [x, y] of lava) c.drawImage(texturen, bild % 8 * B, (bild >> 3) * B, B, B, x, y, B, B);
    }
    c.save(); c.beginPath(); c.rect(0, o, canvas.width, reihen * B); c.clip();      // der Schein bleibt unter der Erde
    for (const [x, y] of fackeln){
      if (y < lage / S - 90 || y > lage / S + canvas.height + 90) continue;
      const flackern = ruhig.matches ? 1 : .88 + .12 * Math.sin(jetzt / 90 + x) * Math.sin(jetzt / 230 + y), r = 95 * flackern;
      if (texturen) c.drawImage(texturen, NR.fackel % 8 * B, (NR.fackel >> 3) * B, B, B, x - 8, y - 5, B, B);
      c.globalCompositeOperation = "lighter"; c.globalAlpha = flackern; c.drawImage(feuer, x - r, y - r, 2 * r, 2 * r);
      c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
      c.fillStyle = "#ff9a2e"; c.fillRect(x - 1, y - 1, 3, 3); c.fillStyle = "#fff0a8"; c.fillRect(x - 1, y - 1 - (flackern > .9), 2, 3);
    }
    c.restore();
    if (maus && !maus.finger && maus.frei){
      const [x, y] = zelle(maus);
      if (fest(x, y) || bretter.has(schluessel(x, y))){ c.strokeStyle = "rgba(255,255,255,.8)"; c.strokeRect(x * B + .5, y * B + o + .5, B - 1, B - 1); }
    }
    for (const t of teilchen){
      c.globalAlpha = Math.min(1, t.leben * 3); c.fillStyle = t.farbe;
      c.fillRect(Math.round(t.x), Math.round(t.y), t.gross, t.gross);
    }
    c.globalAlpha = 1;
  }

  function maleFels(art){
    fels.width = canvas.width; fels.height = canvas.height; f.imageSmoothingEnabled = false;
    von = Math.max(0, Math.floor((lage - oben) / BC)); bis = Math.max(von, Math.min(reihen, Math.ceil((lage + canvas.height * S - oben) / BC)));
    const o = (oben - lage) / S, zu = (x, y) => x < 0 || x >= spalten || y >= reihen || fest(x, y);
    const lampen = fackeln.map(([x, y]) => [x / B - .5, (y - oben / S) / B - .5, 7]), leuchten = [];
    lava = [];
    for (let y = Math.max(0, von - 5); y < Math.min(reihen, bis + 5); y++) for (let x = 0; x < spalten; x++){
      const da = fest(x, y), name = da ? block(x, y) : HINTEN[stoff(x, y)] || stoff(x, y), px = x * B, py = y * B + o;
      if (name === "lava" || name === "glowstone"){
        lampen.push([x, y, 4.5]); leuchten.push([px + 8, py + 8]);
        if (name === "lava") lava.push([px, y * B + oben / S]);
      }
      if (y < von || y >= bis) continue;
      kachel(name, px, py, x, y);
      if (da){
        if (name !== "lava") f.drawImage(kanten, px, py);
        if (!zu(x, y - 1)){ f.fillStyle = "rgba(255,255,255,.16)"; f.fillRect(px, py, B, 1); }
      } else {                                                      // Rückwand: dunkel, damit helle Schrift darauf gut lesbar ist
        f.fillStyle = `rgba(${SCHATTEN[welt]},${WAND[name]})`; f.fillRect(px, py, B, B);
        f.fillStyle = "rgba(0,0,0,.4)";
        if (zu(x, y - 1) && y) f.fillRect(px, py, B, 3);
        if (zu(x - 1, y)) f.fillRect(px, py, 2, B);
        if (zu(x + 1, y)) f.fillRect(px + B - 2, py, 2, B);
      }
    }
    f.globalCompositeOperation = "lighter";
    for (const [x, y] of leuchten) f.drawImage(glut, x - 56, y - 56, 112, 112);
    f.globalCompositeOperation = "source-over";
    // Dunkelheit: nach unten mehr, an Höhlen und neben Licht weniger. Ein Rand von einem Block, damit es bis außen weich ist.
    const w = spalten + 2, h = bis - von + 2, anfang = { nacht: .22, morgen: .06, abend: .08, nether: .05, ende: .2 }[art] || 0;
    licht.width = w; licht.height = h; schatten = l.createImageData(w, h);
    dunkel = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++){
      const x = Math.max(0, Math.min(spalten - 1, i % w - 1)), y = Math.max(0, Math.min(reihen - 1, von - 1 + Math.floor(i / w)));
      schatten.data.set(SCHATTEN[welt], i * 4);
      if (!fest(x, y)) continue;
      const offen = !zu(x, y - 1) || !zu(x, y + 1) || !zu(x - 1, y) || !zu(x + 1, y);
      dunkel[i] = Math.min(offen ? .28 : .45, anfang + y * .05);
    }
    for (const [x, y, weit] of lampen) hellerUm(dunkel, x, y, weit);
  }
  // Nimmt um eine Stelle herum die Dunkelheit weg
  function hellerUm(feld, x, y, weit){
    const w = licht.width, h = licht.height;
    for (let b = Math.max(0, Math.floor(y - von + 1 - weit)); b < Math.min(h, y - von + 1 + weit); b++)
      for (let a = Math.max(0, Math.floor(x + 1 - weit)); a < Math.min(w, x + 1 + weit); a++)
        feld[b * w + a] *= Math.min(1, Math.hypot(a - 1 - x, b - 1 + von - y) / weit);
  }
  // Licht am Mauszeiger, ohne Maus in der Mitte des Bildschirms
  function maleLicht(){
    const m = maus || { x: breite / 2, y: innerHeight * .55 }, jetzt = dunkel.slice();
    hellerUm(jetzt, m.x / BC - .5, (m.y + scrollY - oben) / BC - .5, maus ? 6.5 : 9);
    for (let i = 0; i < jetzt.length; i++) schatten.data[i * 4 + 3] = jetzt[i] * 255;
    l.putImageData(schatten, 0, 0);
    // Blöcke und Dunkelheit zusammen, in Ruhe wird dann nur noch dieses eine Bild kopiert
    const o = (oben - lage) / S;
    if (fertig.width !== fels.width || fertig.height !== fels.height){ fertig.width = fels.width; fertig.height = fels.height; }
    g.clearRect(0, 0, fertig.width, fertig.height); g.drawImage(fels, 0, 0);
    g.save(); g.beginPath(); g.rect(0, o, fertig.width, fertig.height * 2); g.clip();      // nicht über den Himmel
    g.drawImage(licht, -B, (von - 1) * B + o, licht.width * B, licht.height * B); g.restore();
  }

  // ---------- Bewegung ----------
  function schritt(dt){
    const z = ziel(), zx = z.x / S, zy = (z.y + scrollY) / S;
    for (let i = teilchen.length - 1; i >= 0; i--){
      const t = teilchen[i];
      t.alter += dt;
      if (t.punkt && t.alter > .35){                                // Punkte fliegen zur Leiste
        const dx = zx - t.x, dy = zy - t.y, weit = Math.hypot(dx, dy), schnell = 260 + t.alter * 420;
        if (weit < schnell * dt + 4){ teilchen.splice(i, 1); beiPunkt(); continue; }
        t.x += dx / weit * schnell * dt; t.y += dy / weit * schnell * dt;
        continue;
      }
      t.vy += t.schwer * dt; t.vx *= 1 - t.bremse * dt; t.vy *= 1 - t.bremse * dt;
      t.x += t.vx * dt; t.y += t.vy * dt;
      if (!t.punkt) t.leben -= dt;
      if (t.leben <= 0){ teilchen.splice(i, 1); if (t.rakete) platzen(t.x, t.y); }
    }
  }
  const dazu = t => { if (teilchen.length < 500) teilchen.push({ alter: 0, gross: 2, schwer: 0, bremse: 0, leben: 1, vx: 0, vy: 0, ...t }); };
  function platzen(x, y){
    klang("explosion", x * S, y * S - oben, { laut: .3, hoch: 1.7 }); klang("knister", x * S, y * S - oben, { laut: .4 });
    const farben = [0, 1].map(() => FEUERWERK[Math.floor(Math.random() * FEUERWERK.length)]);
    for (let i = 0; i < 60; i++){
      const w = Math.random() * Math.PI * 2, v = 30 + Math.random() * 85;
      dazu({ x, y, vx: Math.cos(w) * v, vy: Math.sin(w) * v, schwer: 45, bremse: 1.3, leben: .7 + Math.random() * .7, farbe: farben[i % 2] });
    }
  }
  function feuerwerk(x, y){                                         // Stelle auf dem Bildschirm
    if (ruhig.matches) return;
    const zy = (y + scrollY) / S, start = Math.max(zy + 40, Math.min(oben, scrollY + innerHeight) / S);
    dazu({ x: x / S, y: start, vy: (zy - start) / .4, leben: .4, farbe: "#fff2c4", rakete: true });
    klang("rakete", x, start * S - oben, { laut: .4, hoch: 1.3 });
  }

  // Ohne Punkte, nur fürs Auge
  function splitter(mx, my, farbe, zahl = 16){
    if (!ruhig.matches) for (let i = 0; i < zahl; i++)
      dazu({ x: mx + Math.random() * 12 - 6, y: my + Math.random() * 12 - 6, vx: Math.random() * 90 - 45, vy: -Math.random() * 80, schwer: 260, leben: .5 + Math.random() * .3, farbe: farbe(), gross: 2 + (i % 2) });
  }
  const abbaubar = (x, y) => bretter.has(schluessel(x, y)) || (fest(x, y) && !["grund", "lava"].includes(block(x, y)));      // Grundgestein hält alles aus, Lava läuft nicht weg
  // still: ohne Punkte, wenn der Skin selbst gräbt. Antwortet damit, was der Block wert war
  function abbauen(x, y, still){
    if (!abbaubar(x, y)) return false;
    const brett = bretter.get(schluessel(x, y)), art = material(x, y);
    klang(BRUCH[art], (x + .5) * BC, (y + .5) * BC); if (art === "stein") klang("hacke-stein", (x + .5) * BC, (y + .5) * BC, { laut: .5 });
    if (brett){ brett(); splitter(x * B + 8, y * B + oben / S + 8, () => "#a27c4d", 24); return "brett"; }
    const name = block(x, y), mx = x * B + 8, my = y * B + oben / S + 8;
    weg.add(schluessel(x, y)); neu = true;
    const punkte = PUNKTE[name.replace("t-", "")] || 1;
    if (ruhig.matches && !still) for (let i = 0; i < punkte; i++) beiPunkt();
    splitter(mx, my, () => kruemel(name));
    if (still || ruhig.matches) return punkte;
    for (let i = 0; i < punkte; i++)
      dazu({ x: mx, y: my, vx: Math.random() * 70 - 35, vy: -20 - Math.random() * 50, schwer: 60, punkt: true, farbe: i % 2 ? "#d8ff6b" : "#8fe03c", gross: 3 });
    return punkte;
  }

  // ---------- Eingaben ----------
  addEventListener("pointermove", e => {
    if (e.pointerType === "touch") return;
    if (!(e.buttons & 1)) graebt = false;                           // Loslassen kommt nicht immer an
    maus = { x: e.clientX, y: e.clientY, frei: istFrei(e) }; neuesLicht = true;
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => { maus = null; graebt = false; neuesLicht = true; });
  addEventListener("mousedown", e => {
    begann = !e.button && istFrei(e);
    if (!begann) return;
    e.preventDefault(); getSelection().removeAllRanges(); document.activeElement?.blur();           // sonst wird beim Ziehen Text markiert
    graebt = maus && zelle(maus)[1] >= 0;
  });
  addEventListener("pointerup", () => { graebt = false; });
  // Safari auf dem iPhone meldet Tippen sonst nur auf Knöpfen und Links
  for (const e of document.body.children) e.addEventListener("click", () => {});
  addEventListener("click", e => {
    if (!begann || !istFrei(e)) return;                             // zum Beispiel nach dem Markieren von Text
    const m = { x: e.clientX, y: e.clientY }, [x, y] = zelle(m);
    if (e.pointerType === "touch"){ maus = { ...m, finger: true }; neuesLicht = true; }
    abbauen(x, y);
  });
  addEventListener("scroll", () => { neuesLicht = true; }, { passive: true });

  function schleife(jetzt){
    requestAnimationFrame(schleife);
    const dt = Math.min(.05, (jetzt - vorher) / 1000); vorher = jetzt;
    if (messen){ messen = false; vermessen(); }                     // nicht gleich im ResizeObserver, sonst ist die Welt ein Bild lang leer
    // Die Zeichenfläche ist zwei Bildschirme hoch und rückt beim Scrollen nach. So bleibt alles fest am Text.
    const spiel = canvas.height * S - innerHeight, ende = Math.floor((hoehe - canvas.height * S) / S) * S;
    if (lage < 0 || (scrollY < lage + spiel * .15 && lage > 0) || (scrollY > lage + spiel * .85 && lage < ende)){
      const l = Math.max(0, Math.min(hoehe - canvas.height * S, scrollY - spiel / 2));
      lage = Math.floor(l / S) * S; canvas.style.top = lage + "px"; neu = true;
    }
    if (graebt && maus?.frei && jetzt - letzterAbbau > 130 && abbauen(...zelle(maus))) letzterAbbau = jetzt;
    const bewegt = teilchen.length > 0;
    if (bewegt) schritt(dt);
    const lebt = !ruhig.matches && jetzt - letztesBild > 70;          // Wolken, Fackeln und Lava
    if (neu || neuesLicht || bewegt || lebt){ male(jetzt); neu = neuesLicht = false; letztesBild = jetzt; }
  }
  vermessen(); geladen.then(() => { neu = true; });
  new ResizeObserver(() => { messen = true; }).observe(canvas.parentElement);
  addEventListener("resize", vermessen);
  requestAnimationFrame(schleife);
  return {
    feuerwerk,
    // Für alles, was auf den Blöcken herumläuft (leben.js). Stellen in Blöcken, x und y in Bildpunkten ab der Oberfläche
    get oben(){ return oben; }, get block(){ return BC; }, get breite(){ return breite; }, get tief(){ return reihen * BC; },
    fest: (x, y) => y >= reihen || fest(x, y) || bretter.has(schluessel(x, y)),
    legeBrett(x, y, beiAbbau){ bretter.set(schluessel(x, y), beiAbbau); },
    nimmBrett(x, y){ bretter.delete(schluessel(x, y)); },
    abbaubar, grabe: (x, y) => abbauen(x, y, true),
    // Vom TNT: nur Blöcke, keine Bretter, und nur ein paar Krümel, weil es viele auf einmal sind
    // alles: auch Lava, sonst bleibt sie im Krater hängen
    sprenge(x, y, alles){ if (bretter.has(schluessel(x, y)) || !(abbaubar(x, y) || (alles && fest(x, y) && block(x, y) === "lava"))) return false; const name = block(x, y); weg.add(schluessel(x, y)); neu = true; splitter(x * B + 8, y * B + oben / S + 8, () => kruemel(name), 3); return true; },
    fuelle(x, y){ if (weg.delete(schluessel(x, y))) neu = true; },
    heile(){ weg.clear(); neu = true; },                             // alle Blöcke wieder da
    istBrett: (x, y) => bretter.has(schluessel(x, y)), material, klang,
    broesel(x, y){ const brett = bretter.has(schluessel(x, y)); klang(HACKE[material(x, y)] ?? "hacke-stein", (x + .5) * BC, (y + .5) * BC, { laut: .6 }); splitter(x * B + 8, y * B + oben / S + 6, () => brett ? "#a27c4d" : kruemel(block(x, y)), 5); },
    staub(x, y){ splitter(x / S, (oben + y) / S - 4, () => "#b8a999", 10); },
    funken(x, y, farben, zahl = 26){ if (!ruhig.matches) for (let i = 0; i < zahl; i++) dazu({ x: x / S + Math.random() * 14 - 7, y: (oben + y) / S + Math.random() * 24 - 12, vx: Math.random() * 40 - 20, vy: Math.random() * 40 - 20, leben: .5 + Math.random() * .6, farbe: farben[i % farben.length] }); },
    male(){ neuesLicht = true; },
    aendere(d){ welt = d.welt ?? welt; himmelWahl = d.himmel ?? himmelWahl; messen = true; }
  };
}
