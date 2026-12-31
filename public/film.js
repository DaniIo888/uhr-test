// Der Film ganz oben auf der Startseite: Das Scrollrad spult ihn vor und zurück.
// Der Skin hebt ab, fliegt durch die Wolken bis zu den Sternen, stürzt mit dem Mace zurück und fällt durch das Loch in die Blockwelt der Seite.
// Alles hängt nur davon ab, wie weit gescrollt ist (p, 0 bis 1). Deshalb läuft es rückwärts genauso.
import { kleineFigur, ladeBild, maleFluegel } from "/figur.js";
import { NR, streu, himmelArt } from "/welt.js";
import { icon } from "/icons.js";
import { ton } from "/sounds.js";

const ruhig = matchMedia("(prefers-reduced-motion:reduce)"), handy = matchMedia("(max-width:760px)");
const KNALL = .84, ENDE = .92;                         // Aufprall, und ab wann die Blockwelt der Seite durchscheint (passt zu #tiefe in film.css)
const PI = Math.PI, misch = (a, b, t) => a + (b - a) * t, klemme = (w, von = 0, bis = 1) => Math.max(von, Math.min(bis, w));
const weich = (von, bis, w) => { const t = klemme((w - von) / (bis - von)); return t * t * (3 - 2 * t); };
const zwischen = (p, von, bis, rand = .02) => weich(von, von + rand, p) * (1 - weich(bis - rand, bis, p));

// Eine Kurve durch die Punkte [p, Wert], ohne über sie hinauszuschießen
function spur(...punkte){
  const steil = punkte.slice(1).map(([x, y], i) => (y - punkte[i][1]) / (x - punkte[i][0]));
  const m = punkte.map((_, i) => !i || i === punkte.length - 1 || steil[i - 1] * steil[i] <= 0 ? 0 : 2 * steil[i - 1] * steil[i] / (steil[i - 1] + steil[i]));
  return p => {
    if (p <= punkte[0][0]) return punkte[0][1];
    const i = punkte.findIndex(q => q[0] > p) - 1;
    if (i < 0) return punkte.at(-1)[1];
    const [a, ya] = punkte[i], [b, yb] = punkte[i + 1], h = b - a, t = (p - a) / h, u = 1 - t;
    return ya * (1 + 2 * t) * u * u + yb * t * t * (3 - 2 * t) + h * t * u * (m[i] * u - m[i + 1] * t);
  };
}
// ---------- Das Drehbuch ----------
const HOEHE = spur([0, 0], [.095, 0], [.15, 7], [.22, 34], [.3, 96], [.46, 196], [.5, 232], [.58, 600], [.62, 640], [.71, 643], [.755, 560], [.8, 240], [KNALL, 0], [.862, 0], [.9, -16], [1, -58]);
const DREH = spur([0, -.35], [.09, -.3], [.17, PI], [.47, PI], [.5, PI], [.585, PI * 5], [.6, PI * 5], [.65, PI * 6 - .35], [.7, PI * 6 - .2], [.74, PI * 7], [1, PI * 7]);
const NEIGUNG = spur([.1, 0], [.16, .5], [.24, .75], [.34, .55], [.46, .45], [.5, .12], [.57, .1], [.63, 0], [.705, 0], [.745, PI * .93], [.815, PI * .93], [KNALL, .35], [.86, .2], [.9, .5], [1, .6]);
// Wo die Kamera ist, von der Figur aus gesehen, und wohin sie schaut
const KX = spur([0, 0], [.1, .4], [.17, 3.4], [.24, 2.6], [.32, -2.4], [.42, 2.2], [.49, .4], [.57, 0], [.63, -3], [.7, 3.4], [.75, 2.2], [1, .6]);
const KY = spur([0, -.15], [.1, -.35], [.17, -2.2], [.25, 1.6], [.33, .6], [.42, 2], [.49, -5], [.57, -6.5], [.63, 1.8], [.7, 2.8], [.75, 5], [.8, 5], [.86, 9], [1, 10]);
const KZ = spur([0, 6.4], [.1, 6], [.17, 5.2], [.25, 6.6], [.33, 8], [.42, 7.4], [.49, 4], [.57, 3], [.63, 12.5], [.7, 11], [.75, 3.4], [.8, 3.4], [.86, 2.6], [1, 1.6]);
const BLICK = spur([0, .1], [.17, .9], [.25, .4], [.42, .3], [.49, 4], [.57, 9], [.63, .5], [.7, .6], [.75, -2.6], [.8, -2.6], [.86, -1], [1, -7]);
const WINKEL = spur([0, 42], [.2, 52], [.45, 50], [.57, 88], [.62, 52], [.7, 50], [.76, 74], [.82, 66], [.86, 60], [1, 72]);
const FEST = p => weich(.818, .828, p) * (1 - weich(.862, .892, p));       // beim Aufprall steht die Kamera am Boden und schaut zu
const ALL = p => weich(.24, .37, p) * (1 - weich(.765, .825, p));           // 0: unser Himmel, 1: Weltall
const SCHUB = p => zwischen(p, .47, .6, .035), STURZ = p => zwischen(p, .725, KNALL, .02);

// ---------- Blöcke ----------
const EXTRA = { grasoben: 48, stamm: 49, stammoben: 50, laub: 51, mond: 52, sonne: 53, wolke: 54, dunkel: 55 };      // siebte Zeile in der Karte, siehe maleKarte()
const LINKS = [["youtube", "#ff5a5a"], ["chat", "#8f9bff"], ["twitch", "#b79bff"], ["video", "#7fe3ff"], ["spotify", "#6fdc8c"], ["shop", "#ffd66b"], ["instagram", "#ff9ec4"], ["github", "#f2f4f8"]];
const SEITEN = { gras: ["grasoben", "gras", "erde"], schneegras: ["schnee", "schneegras", "erde"], stamm: ["stammoben", "stamm", "stammoben"] };      // oben, Seite, unten
const BODEN = {                                        // oberster Block, darunter, Gestein, Erze
  wiese: ["gras", "erde", "stein", ["kohle", "kupfer", "eisen", "gold", "diamant", "redstone"]], wueste: ["sand", "sandstein", "stein", ["kohle", "kupfer", "gold", "lapis"]],
  schnee: ["schneegras", "erde", "stein", ["kohle", "eisen", "eis", "diamant"]], nether: ["netherrack", "netherrack", "netherrack", ["quarz", "nethergold", "glowstone"]], ende: ["endstein", "endstein", "endstein", ["obsidian", "purpur"]]
};
const kachelNr = name => typeof name === "number" ? name : EXTRA[name] ?? NR[name];
const KACHEL = 64;                                     // jeder Block viermal größer, dann bleiben auch kleine Vorschaustufen sauber
async function maleKarte(){
  const [bloecke, mehr] = await Promise.all(["/bloecke/bloecke.png", "/bloecke/film.png"].map(ladeBild));
  const c = document.createElement("canvas").getContext("2d"); c.canvas.width = c.canvas.height = 8 * KACHEL; c.imageSmoothingEnabled = false;
  c.drawImage(bloecke, 0, 0, 512, 384); c.drawImage(mehr, 0, 384, 256, 64);
  const kaestchen = (nr, farben, ...teile) => { for (const [x, y, b, h, f] of [[0, 0, 16, 16, 0], ...teile]){ c.fillStyle = farben[f]; c.fillRect((nr % 8 * 16 + x) * 4, ((nr >> 3) * 16 + y) * 4, b * 4, h * 4); } };
  kaestchen(EXTRA.mond, ["#dfe6f5", "#c3cde3", "#aab6d0"], [2, 3, 4, 4, 1], [9, 8, 5, 4, 1], [4, 11, 3, 2, 1], [10, 2, 3, 3, 1], [3, 4, 2, 2, 2], [10, 9, 3, 2, 2]);
  kaestchen(EXTRA.sonne, ["#ffe9a3", "#fff7d6"], [3, 3, 10, 10, 1]);
  kaestchen(EXTRA.wolke, ["#fff"]); kaestchen(EXTRA.dunkel, ["#0a0a12"]);
  LINKS.forEach(([name, farbe], i) => {
    const x = i * KACHEL, y = 7 * KACHEL;
    c.drawImage(bloecke, NR.stein % 8 * 16, (NR.stein >> 3) * 16, 16, 16, x, y, KACHEL, KACHEL);
    c.fillStyle = "#0c0d12c7"; c.fillRect(x + 4, y + 4, 56, 56);
    c.save(); c.translate(x + 11, y + 11); c.scale(1.75, 1.75); c.fillStyle = farbe; c.fill(new Path2D(icon(name).firstChild.getAttribute("d"))); c.restore();
  });
  return c.canvas;
}
// Die sechs Seiten eines Blocks: Richtung, zwei Kanten, Helligkeit und welches der drei Bilder
const FLAECHEN = [[[0, 1, 0], [1, 0, 0], [0, 0, -1], 1, 0], [[0, -1, 0], [1, 0, 0], [0, 0, 1], .5, 2], [[0, 0, 1], [1, 0, 0], [0, 1, 0], .84, 1], [[0, 0, -1], [-1, 0, 0], [0, 1, 0], .72, 1], [[1, 0, 0], [0, 0, -1], [0, 1, 0], .66, 1], [[-1, 0, 0], [0, 0, 1], [0, 1, 0], .78, 1]];
const ECKEN = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
// Sammelt Blöcke und macht daraus ein einziges Netz, das geht viel schneller als lauter einzelne
function sammler(){
  const ort = [], mitte = [], uv = [], farbe = [], art = [], index = [];
  const bloecke = new Map(), schluessel = (x, y, z) => x + "," + y + "," + z;
  function flaeche([n, a, b, hell, bild], m, gross, name, licht, los, ecken = [1, 1, 1, 1]){
    const nr = kachelNr((SEITEN[name] || [name, name, name])[bild]), von = ort.length / 3;
    ECKEN.forEach(([u, v], i) => {
      for (let k = 0; k < 3; k++){ ort.push(m[k] + (n[k] + a[k] * u + b[k] * v) * gross[k] / 2); mitte.push(m[k]); farbe.push(hell * licht[k] * ecken[i]); }
      uv.push((nr % 8 + (u + 1) / 2) / 8, 1 - ((nr >> 3) + (1 - v) / 2) / 8); art.push(los);
    });
    index.push(...(ecken[0] + ecken[2] > ecken[1] + ecken[3] ? [0, 1, 2, 0, 2, 3] : [1, 2, 3, 1, 3, 0]).map(i => von + i));
  }
  return {
    setze(x, y, z, name, mehr){ bloecke.set(schluessel(x, y, z), { x, y, z, name, licht: [1, 1, 1], los: 0, ...mehr }); },
    nimm(x, y, z){ bloecke.delete(schluessel(x, y, z)); },
    hat: (x, y, z) => bloecke.has(schluessel(x, y, z)),
    // Einzelner Quader an beliebiger Stelle, zum Beispiel eine Wolke
    quader(m, gross, name, licht = [1, 1, 1]){ for (const f of FLAECHEN) flaeche(f, m, gross, name, licht, 0); },
    // los: fliegt beim Aufprall weg, dahinter muss deshalb auch schon etwas zu sehen sein. ort: verschiebt alles
    netz(verschiebe = [0, 0, 0]){
      const zu = (x, y, z) => bloecke.get(schluessel(x, y, z));
      for (const b of bloecke.values()) for (const f of FLAECHEN){
        const [n, a, c] = f, nah = zu(b.x + n[0], b.y + n[1], b.z + n[2]);
        if (nah && !(nah.name === "laub" && b.name !== "laub") && (b.los ? nah.los && b.los === nah.los && streu(b.x, b.y, b.z) < 0 : !nah.los)) continue;
        const dicht = (u, v) => zu(b.x + n[0] + a[0] * u + c[0] * v, b.y + n[1] + a[1] * u + c[1] * v, b.z + n[2] + a[2] * u + c[2] * v) ? 1 : 0;      // Ecken zwischen Blöcken sind dunkler
        const ecken = ECKEN.map(([u, v]) => { const s = dicht(u, 0), t = dicht(0, v); return 1 - (s && t ? 3 : s + t + dicht(u, v)) * .15; });
        flaeche(f, [b.x + verschiebe[0], b.y + .5 + verschiebe[1], b.z + verschiebe[2]], [1, 1, 1], b.name, b.licht, b.los, ecken);
      }
      bloecke.clear();
    },
    fertig: () => ({ position: [ort, 3], mitte: [mitte, 3], uv: [uv, 2], farbe: [farbe, 3], art: [art, 1], index })
  };
}
const RADIUS = 5.2, LOCH = 3.1, TIEFE = 76;            // Krater, Schacht darunter
const HUEGEL = (x, z) => Math.round(klemme(Math.hypot(x, z) / 9 - .75, 0, 2.2) * (1.9 * Math.sin(x * .21 + 1) + 1.7 * Math.cos(z * .19 + .6) + Math.sin((x + z) * .1)) - weich(3, 10, z) * 1.5);
function baueLand(welt){
  const s = sammler(), [oben, erde, stein, erze] = BODEN[welt], W = 46;
  const imKrater = (x, y, z) => Math.hypot(x, (y + .5) * 1.25, z) < RADIUS + streu(x, y, z) * .9;
  const erz = (x, y, z) => streu(x >> 1, y >> 1, z + x) < .22 ? erze[Math.floor(streu(x >> 1, y >> 1, 5) * erze.length)] : null;
  for (let x = -W; x <= W; x++) for (let z = -W; z <= W; z++){
    const weit = Math.hypot(x, z); if (weit > W) continue;
    const h = HUEGEL(x, z), unten = weit < RADIUS + 2 ? -8 : Math.min(h, HUEGEL(x + 1, z), HUEGEL(x - 1, z), HUEGEL(x, z + 1), HUEGEL(x, z - 1)) - 1;
    for (let y = h - 1; y >= unten; y--){
      const los = imKrater(x, y, z);
      if (!los && weit < LOCH) continue;
      const name = y === h - 1 ? oben : y > h - 4 ? erde : erz(x, y, z) || stein;
      s.setze(x, y, z, name, { los: los ? 1 : 0 });
    }
  }
  // Der Schacht: nach unten immer dunkler, dazwischen Licht
  const lampe = y => Math.max(...[-13, -27, -42, -58].map(l => Math.exp(-((y - l) ** 2) / 26)));
  for (let y = -9; y > -TIEFE; y--) for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++){
    const weit = Math.hypot(x, z) + (streu(x, y, z) - .5) * .7;
    if (weit < LOCH || weit > LOCH + 1.6) continue;
    const l = lampe(y), hell = klemme(1 + y / 40, .1, 1) * .75, ueber = y < -34 && (welt === "wiese" || welt === "schnee" || welt === "wueste");
    const e = erz(x, y, z), name = [-13, -27, -42, -58].includes(y) && streu(x, y, z, 3) < .3 ? "glowstone" : ueber ? (e && NR["t-" + e] ? "t-" + e : "tiefe") : e || stein;
    s.setze(x, y, z, name, { licht: name === "glowstone" ? [1.5, 1.35, 1.1] : [hell + l * .85, hell + l * .55, hell + l * .3] });
  }
  if (welt === "wiese" || welt === "schnee") for (const [x, z, hoch] of [[8, -11, 6], [-19, -22, 6], [15, -5, 5], [4, -20, 6], [-20, -4, 5], [21, -17, 6], [-7, -29, 6], [12, 9, 5], [-13, 11, 5]]) baum(s, x, HUEGEL(x, z), z, hoch, welt);
  if (welt === "wueste") for (const [x, z] of [[-9, -8], [9, -12], [16, -4], [-17, -15]]) for (let k = 0; k < 9; k++) for (let y = 0; y < 4 - (k % 3); y++) s.setze(x + k % 3, HUEGEL(x, z) + y, z + Math.floor(k / 3), "sandstein");
  if (welt === "nether" || welt === "ende") for (const [x, z, hoch] of [[-9, -9, 7], [9, -13, 11], [17, -6, 8], [-18, -16, 13], [2, -24, 9]])
    for (let k = 0; k < 9; k++) for (let y = -1; y < hoch - (k % 4); y++) s.setze(x + k % 3, HUEGEL(x, z) + y, z + Math.floor(k / 3), welt === "ende" ? "obsidian" : y > 0 && streu(x + k, y, z) < .18 ? "glowstone" : "basalt");
  s.netz();
  return s.fertig();
}
function baum(s, x, y, z, hoch, welt){
  for (let k = 2; k <= 5; k++) for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++){
    const r = k < 4 ? 2 : 1; if (Math.abs(a) > r || Math.abs(b) > r || (Math.abs(a) === r && Math.abs(b) === r && (k === 5 || streu(a + x, k, b + z) < .5))) continue;
    s.setze(x + a, y + hoch - 4 + k, z + b, welt === "schnee" && k === 5 ? "schnee" : "laub");
  }
  for (let k = 0; k < hoch; k++) s.setze(x, y + k, z, "stamm");
}
// Fünf kleine schwebende Inseln, eine je Welt, im Halbkreis um den Punkt, an dem der Skin oben schwebt
function baueInseln(){
  const s = sammler();
  Object.keys(BODEN).forEach((welt, i) => {
    const w = (i - 2) * .52, [oben, erde, stein, erze] = BODEN[welt], r = 5.4;
    for (let x = -6; x <= 6; x++) for (let z = -6; z <= 6; z++){
      const weit = Math.hypot(x, z) + streu(x, z, i) * .9; if (weit > r) continue;
      const tief = Math.round((r - weit) * 1.35 + streu(x, z, i + 9) * 1.6);
      for (let y = 0; y >= -tief; y--) s.setze(x, y, z, !y ? oben : y > -2 ? erde : streu(x, y, z + i) < .2 ? erze[Math.floor(streu(x, y, z) * erze.length)] : stein);
    }
    if (welt === "wiese"){ baum(s, -1, 1, -1, 5, welt); s.setze(3, 1, 2, "laub"); }
    if (welt === "schnee"){ baum(s, 1, 1, -1, 5, welt); for (const [x, z] of [[-3, 1], [-2, 1], [-3, 2], [-2, 2]]) s.setze(x, 0, z, "eis"); }
    if (welt === "wueste") for (let y = 1; y < 5; y++) for (let x = y - 4; x <= 4 - y; x++) for (let z = y - 4; z <= 4 - y; z++) s.setze(x, y, z, "sandstein");
    if (welt === "nether"){ for (const [x, z, h] of [[-2, -2, 5], [2, -1, 3], [0, 2, 2]]) for (let y = 1; y <= h; y++) s.setze(x, y, z, y === h ? "glowstone" : "basalt", y === h ? { licht: [1.4, 1.25, 1] } : {}); for (const [x, z] of [[1, 2], [2, 2], [2, 3]]) s.setze(x, 0, z, "lava", { licht: [1.5, 1.4, 1.3] }); }
    if (welt === "ende") for (const [x, z, h] of [[-2, 0, 6], [2, -2, 4], [2, 2, 2]]) for (let y = 1; y <= h; y++) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) s.setze(x + a, y, z + b, y === h && h > 3 ? "purpur" : "obsidian");
    s.netz([Math.sin(w) * 25, 636 - Math.abs(i - 2) * 1.6 + (i % 2) * 3, -Math.cos(w) * 25 + 2]);
  });
  return s.fertig();
}
function baueWolken(){
  const s = sammler();
  for (let i = 0; i < 40; i++){
    const w = streu(i, 1, 70) * 2 * PI, r = 9 + streu(i, 2, 70) * 60, x = Math.cos(w) * r, z = Math.sin(w) * r, y = 24 + streu(i, 3, 70) * 26, g = 5 + streu(i, 4, 70) * 8;
    s.quader([x, y, z], [g, 1.6, g * .7], "wolke"); s.quader([x + g * .3, y + 1.3, z - g * .1], [g * .6, 1.4, g * .45], "wolke"); s.quader([x - g * .4, y - .2, z + g * .35], [g * .6, 1.2, g * .4], "wolke");
  }
  return s.fertig();
}
// Lauter kleine Würfel für Sterne, Funken und Staub. Wo sie sind, rechnet erst die Grafikkarte aus
function baueKoerner(zahl, wo){
  const ort = [], mitte = [], index = [];
  for (let i = 0; i < zahl; i++){
    const m = wo(i);
    for (const [n, a, b] of FLAECHEN){ const von = ort.length / 3; for (const [u, v] of ECKEN){ for (let k = 0; k < 3; k++) ort.push((n[k] + a[k] * u + b[k] * v) / 2); mitte.push(...m); } index.push(von, von + 1, von + 2, von, von + 2, von + 3); }
  }
  return { position: [ort, 3], mitte: [mitte, 4], index };
}

// ---------- Programme für die Grafikkarte ----------
const BLOCK_V = `attribute vec3 mitte, farbe; attribute float art; uniform float uKnall, uWackel; varying vec2 vUv; varying vec3 vFarbe; varying float vWeit;
float zufall(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
void main(){
  vUv = uv; vFarbe = farbe; vec3 p = position;
  if (art > .5 && uKnall > 0.){
    float a = zufall(mitte), b = zufall(mitte.zxy), c = zufall(mitte.yzx), t = uKnall, w = t * (3. + 7. * a);
    vec3 weg = normalize(vec3(mitte.x + (a - .5) * 3., 2.6 + b * 3.5, mitte.z + (c - .5) * 3.)), achse = normalize(vec3(a - .5, b - .5, c - .5) + .01), e = position - mitte;
    e = e * cos(w) + cross(achse, e) * sin(w) + achse * dot(achse, e) * (1. - cos(w));      // jeder Block dreht sich um seine eigene Achse
    p = mitte + weg * (12. + 15. * b) * t + vec3(0., -13. * t * t, 0.) + e * (1. - smoothstep(1., 1.7, t));
  }
  vec4 m = modelViewMatrix * vec4(p, 1.); vWeit = -m.z; gl_Position = projectionMatrix * m;
}`;
const BLOCK_F = `uniform sampler2D uKarte; uniform vec3 uNebel, uLicht; uniform vec2 uSicht; uniform float uDeck; varying vec2 vUv; varying vec3 vFarbe; varying float vWeit;
void main(){ vec4 t = texture2D(uKarte, vUv); if (t.a < .5) discard; gl_FragColor = vec4(mix(t.rgb * min(vFarbe, 1.6) * uLicht, uNebel, smoothstep(uSicht.x, uSicht.y, vWeit)), uDeck); }`;
const HIMMEL_V = `varying vec3 vWo; void main(){ vWo = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const HIMMEL_F = `uniform vec3 uOben, uUnten; varying vec3 vWo; void main(){ gl_FragColor = vec4(mix(uUnten, uOben, smoothstep(-.12, .75, normalize(vWo).y)), 1.); }`;
// Sterne: ein langer Schlauch um die Kamera. uZug zieht sie zu Strichen
const STERN_V = `attribute vec4 mitte; uniform float uWeg, uZug, uDick; varying float vHell; void main(){
  vec3 m = mitte.xyz; m.y = mod(m.y - uWeg, 240.) - 120.; float g = (.1 + mitte.w * .22) * uDick * (1. + length(m) * .012); vHell = (.35 + .65 * mitte.w) * (1. - smoothstep(95., 120., abs(m.y)));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(m + position * vec3(g, g + uZug, g), 1.); }`;
const STERN_F = `uniform float uDeck; uniform vec3 uFarbe; varying float vHell; void main(){ gl_FragColor = vec4(uFarbe, vHell * uDeck); }`;
// Funken: hinter der Rakete her (uRing 0) oder als Staubring über den Boden (uRing 1)
const FUNKEN_V = `attribute vec4 mitte; uniform float uZeit, uRing, uLang; varying vec3 vFarbe; varying float vDeck; void main(){
  vec3 p; float g;
  if (uRing > .5){ float w = mitte.x * 6.2832, r = 1.5 + uZeit * (9. + 9. * mitte.y); p = vec3(cos(w) * r, .3 + mitte.z * 2.6 * uZeit * (2. - uZeit), sin(w) * r); g = (.25 + .5 * mitte.w) * (1. + uZeit); vFarbe = vec3(.86, .82, .76) * (.7 + .3 * mitte.z); vDeck = .85 * (1. - smoothstep(.5, 1.5, uZeit)) * step(.001, uZeit); }
  else { float t = fract(uZeit * (1.4 + mitte.w) + mitte.y); p = vec3((mitte.x - .5) * (.3 + t * 1.5), -t * uLang, (mitte.z - .5) * (.3 + t * 1.5)); g = .17 * (1. - t); vFarbe = mix(vec3(1., .93, .6), vec3(1., .42, .12), smoothstep(.05, .5, t)); vDeck = 1. - t; }
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p + position * g, 1.); }`;
const FUNKEN_F = `uniform float uDeck; varying vec3 vFarbe; varying float vDeck; void main(){ gl_FragColor = vec4(vFarbe, vDeck * uDeck); }`;

const hex = f => [1, 3, 5].map(i => parseInt(f.slice(i, i + 2), 16) / 255);
const LICHT = { tag: 1, morgen: .86, abend: .8, nacht: .58, nether: .85, ende: .8 };

// Antwortet wie baueFigur() mit skin, cape und winken, dazu aendere({ welt, himmel })
export async function starteFilm(film, d){
  const buehne = film.querySelector(".buehne"), leinwand = buehne.querySelector("canvas"), blitz = buehne.querySelector(".blitz"), hoehe = buehne.querySelector(".hoehe b"), balken = buehne.querySelector(".hoehe i");
  const szenen = [...buehne.querySelectorAll("[data-von]")].map(e => ({ e, von: +e.dataset.von, bis: +e.dataset.bis, war: -1 })), wurzel = document.documentElement;
  const gl = leinwand.getContext("webgl2", { antialias: true, alpha: true, powerPreference: "high-performance" });      // vor der Figur holen, nur so sind die Kanten glatt
  if (!gl) throw new Error("Kein 3D");
  const [figur, karte] = await Promise.all([kleineFigur(buehne, d, "", false, leinwand), maleKarte()]);
  figur.renderPaused = true; figur.pixelRatio = 1;
  const { scene, camera, renderer, playerObject: spieler, playerWrapper: koerper } = figur, { skin } = spieler;
  // Die Bausteine kommen aus der Figur selbst, so braucht es keine zweite 3D-Bibliothek
  const muster = skin.head.innerLayer, Netz = muster.constructor, Kasten = muster.geometry.constructor, Stoff = muster.material.constructor, haut = muster.material.map, Bild = haut.constructor;
  const Form = Object.getPrototypeOf(Kasten), Werte = Object.getPrototypeOf(muster.geometry.attributes.position.constructor), Programm = figur.fxaaPass.material.constructor;
  const bildAus = (canvas, klein) => { const b = new Bild(canvas); b.magFilter = haut.magFilter; b.minFilter = klein ? 1005 : haut.magFilter; b.generateMipmaps = !!klein; b.needsUpdate = true; return b; };
  const form = ({ index, ...werte }) => { const f = new Form(); for (const [name, [zahlen, je]] of Object.entries(werte)) f.setAttribute(name, new Werte(new Float32Array(zahlen), je)); f.setIndex(new Werte(new Uint32Array(index), 1)); return f; };
  const netz = (teile, v, f, uniforms, mehr = {}) => { const m = new Netz(teile.isBufferGeometry ? teile : form(teile), new Programm({ vertexShader: v, fragmentShader: f, uniforms, ...mehr })); m.frustumCulled = false; scene.add(m); return m; };
  const w = wert => ({ value: wert }), uKarte = w(bildAus(karte, true)), gemeinsam = { uKarte, uNebel: w([0, 0, 0]), uSicht: w([40, 80]), uLicht: w([1, 1, 1]), uKnall: w(0) };
  const bloecke = (teile, mehr = {}, deck = 1) => netz(teile, BLOCK_V, BLOCK_F, { ...gemeinsam, uDeck: w(deck), ...mehr.uniforms }, { transparent: deck < 1, ...mehr.stoff });

  const himmel = netz(new Kasten(2, 2, 2), HIMMEL_V, HIMMEL_F, { uOben: w([0, 0, 0]), uUnten: w([0, 0, 0]) }, { side: 1, depthTest: false, depthWrite: false }); himmel.renderOrder = -10; himmel.scale.setScalar(50);
  const sterne = netz(baueKoerner(handy.matches ? 420 : 760, i => { const a = streu(i, 1, 90) * 2 * PI, r = 7 + 75 * Math.sqrt(streu(i, 2, 90)); return [Math.cos(a) * r, streu(i, 3, 90) * 240, Math.sin(a) * r, streu(i, 4, 90) ** 2]; }), STERN_V, STERN_F, { uWeg: w(0), uZug: w(0), uDick: w(1), uDeck: w(0), uFarbe: w([1, 1, 1]) }, { transparent: true, depthWrite: false }); sterne.renderOrder = -8;
  const kugel = { uniforms: { uNebel: w([0, 0, 0]), uSicht: w([9e4, 9e5]), uLicht: w([1, 1, 1]) }, stoff: { depthWrite: false } }, scheibe = name => { const s = sammler(); s.quader([0, 0, 0], [1, 1, .02], name); return bloecke(s.fertig(), kugel, .999); };
  const sonne = scheibe("sonne"), mond = scheibe("mond"); sonne.renderOrder = mond.renderOrder = -7;
  let land = null;
  const wolken = bloecke(baueWolken(), { uniforms: { uSicht: w([60, 110]) } }, .88), inseln = bloecke(baueInseln(), { uniforms: { uSicht: w([60, 130]) } });
  const links = LINKS.map((_, i) => { const s = sammler(); s.quader([0, 0, 0], [1.5, 1.5, 1.5], 56 + i); const m = bloecke(s.fertig()); m.i = i; return m; });
  const funken = netz(baueKoerner(90, i => [1, 2, 3, 4].map(k => streu(i, k, 80))), FUNKEN_V, FUNKEN_F, { uZeit: w(0), uRing: w(0), uLang: w(4), uDeck: w(1) }, { transparent: true, depthWrite: false });
  const ring = netz(baueKoerner(150, i => [1, 2, 3, 4].map(k => streu(i, k, 81))), FUNKEN_V, FUNKEN_F, { uZeit: w(0), uRing: w(1), uLang: w(0), uDeck: w(1) }, { transparent: true, depthWrite: false });
  koerper.scale.setScalar(.94 / 16); koerper.rotation.order = "YXZ";

  // ---------- Was er in der Hand hält ----------
  const blatt = await ladeBild("/figuren/gegenstaende.png");
  const gegenstand = (nr, gross, glanz) => {
    const c = document.createElement("canvas").getContext("2d"); c.canvas.width = c.canvas.height = 16; c.drawImage(blatt, nr * 16, 0, 16, 16, 0, 0, 16, 16);
    if (glanz){ c.globalCompositeOperation = "source-atop"; c.fillStyle = "rgba(170,90,255,.3)"; for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) if ((i + j * 2) % 9 < 3) c.fillRect(i, j, 1, 1); }
    const bild = bildAus(c.canvas); bild.colorSpace = haut.colorSpace;
    const stoff = new Stoff({ map: bild, alphaTest: .5 }), f = new Kasten(gross, gross, .01), m = new Netz(f, stoff);
    for (let i = 1; i < 5; i++){ const n = new Netz(f, stoff); n.position.z = i * gross / 64; m.add(n); }
    m.position.set(0, -11.5, 5); m.rotation.set(0, -PI / 2, 0); skin.rightArm.add(m); return m;
  };
  const rakete = gegenstand(5, 10), keule = gegenstand(6, 21, true);
  const graue = bildAus(maleFluegel()); graue.colorSpace = haut.colorSpace;
  let cape = "", eigene = false, hatFluegel = false;             // eigene: der Besucher will die Elytra auch am Boden sehen
  function ruecken(fliegt){
    const e = spieler.elytra, art = fliegt || (eigene && hatFluegel) ? "elytra" : cape ? "cape" : null, bild = hatFluegel ? figur.capeTexture : graue;
    if (e.map !== bild) e.map = bild;
    if (spieler.backEquipment !== art) spieler.backEquipment = art;
  }

  // ---------- Himmel und Boden, passend zur gewählten Welt ----------
  let farben = { oben: [0, 0, 0], unten: [0, 0, 0] }, licht = 1, artJetzt = "", weltJetzt = "";
  const wunsch = { welt: "wiese", himmel: "auto" };
  function aendere(neu = {}){
    Object.assign(wunsch, neu);
    const art = himmelArt(wunsch.welt, wunsch.himmel);
    if (art !== artJetzt){ artJetzt = art; const f = getComputedStyle(wurzel).getPropertyValue("--" + art).match(/#[0-9a-f]{6}/gi).map(hex); farben = { oben: f[0], unten: f.at(-1) }; licht = LICHT[art] || 1; }
    if (wunsch.welt !== weltJetzt){
      weltJetzt = wunsch.welt;
      if (land){ scene.remove(land); land.geometry.dispose(); land.material.dispose(); }
      land = bloecke(baueLand(weltJetzt));
    }
    faellig = true;
  }

  // ---------- Ein Bild ----------
  let faellig = true, breite = 1, hoch = 1, winkt = 0;
  const mischF = (a, b, t) => a.map((x, i) => misch(x, b[i], t)), ALLOBEN = [.012, .016, .05], ALLUNTEN = [.07, .06, .17], DUNKEL = [.03, .026, .03];
  function male(p, zeit){
    const y = HOEHE(p), all = ALL(p), schub = SCHUB(p), sturz = STURZ(p), fest = FEST(p), knall = klemme((p - KNALL) / (.915 - KNALL)) * 1.75, unten = weich(-3, -14, y), schwebe = Math.sin(zeit * 1.7) * .08 * all * (1 - schub);
    // Figur
    const flug = weich(.1, .15, p) * (1 - weich(.6, .63, p)), stehtOben = zwischen(p, .61, .72, .025), hocke = zwischen(p, .055, .105, .02) + zwischen(p, KNALL - .004, .87, .012);
    const kipp = NEIGUNG(p), rolle = Math.sin(p * 60) * .16 * flug * (1 - schub);
    koerper.position.set(Math.sin(p * 34) * 1.1 * flug * (1 - schub), y + .94 - hocke * .16 + schwebe, 0); koerper.rotation.set(kipp, DREH(p), rolle);
    const s = skin, atem = Math.sin(zeit * 1.6) * .03, lauf = zeit * 2.2, fall = zwischen(p, .865, 1.1, .02);
    s.head.rotation.set(-kipp * .75 * flug - sturz * .5 + (1 - flug) * (1 - sturz) * (atem + .02), (1 - weich(.03, .09, p)) * (.25 + Math.sin(zeit * .6) * .12), 0);
    s.body.rotation.x = hocke * .35;
    s.leftArm.rotation.set(atem - flug * .25 + hocke * .5 + fall * (2.6 + Math.sin(zeit * 9) * .3), 0, .1 + flug * .25 + fall * .5);
    s.rightArm.rotation.set(-atem + hocke * .5, 0, -.1 - flug * .2);
    const gruss = klemme(winkt - zeit) && p < .05 ? Math.min(1, (winkt - zeit) * 3) : 0;
    if (gruss){ s.rightArm.rotation.x = misch(s.rightArm.rotation.x, -PI * .93, gruss); s.rightArm.rotation.z = misch(s.rightArm.rotation.z, .25 + Math.sin(zeit * 9) * .3, gruss); }
    if (schub || (p > .1 && p < .2)) s.rightArm.rotation.x = misch(s.rightArm.rotation.x, -PI * .95, Math.max(schub, zwischen(p, .1, .2, .03)));      // Rakete nach vorne halten
    const holt = weich(.655, .7, p) * (1 - weich(.862, .88, p)), schlag = weich(.815, KNALL, p);
    if (holt) s.rightArm.rotation.x = misch(s.rightArm.rotation.x, misch(-PI * .86, -.7, schlag), holt);
    if (fall){ s.rightArm.rotation.x = misch(s.rightArm.rotation.x, 2.6 + Math.sin(zeit * 9 + 1) * .3, fall); s.rightArm.rotation.z = -.6 * fall; }
    const strampeln = fall * .7 + stehtOben * .18; s.leftLeg.rotation.set(flug * .12 - hocke * .5 + Math.sin(lauf * (1 + fall * 3)) * strampeln, 0, flug * .06); s.rightLeg.rotation.set(flug * .12 + hocke * .35 - Math.sin(lauf * (1 + fall * 3)) * strampeln, 0, -flug * .06);
    const offen = Math.max(flug * (1 - schub * .75), stehtOben * .55, fall * .4), fluegelAn = p > .1; ruecken(fluegelAn);
    if (spieler.backEquipment === "elytra"){ const l = spieler.elytra.leftWing.rotation; l.x = .26 + .1 * offen; l.y = .01 + .12 * offen; l.z = .26 + 1.15 * offen + Math.sin(zeit * 11) * .035 * offen; spieler.elytra.updateRightWing(); }
    else if (cape) spieler.cape.rotation.x = .19 + Math.sin(zeit * 1.3) * .03;
    rakete.visible = p > .1 && p < .605; keule.visible = p > .66 && p < .875; keule.scale.setScalar(.01 + weich(.66, .685, p));
    // Kamera
    const schmal = klemme((breite / hoch - .5) / .9), nah = misch(1.5, 1, schmal), mitteY = koerper.position.y;
    const wackel = (weich(KNALL - .002, KNALL, p) * (1 - weich(KNALL, .875, p))) * .5 + schub * .05 + sturz * .04, zittern = k => Math.sin(zeit * 47 + k * 9) * wackel;
    camera.position.set(misch(KX(p) + koerper.position.x * .5, misch(4.5, 7.5, schmal), fest) + zittern(1), misch(mitteY + KY(p), 2.4, fest) + zittern(2), misch(KZ(p) * nah, misch(13, 9.5, schmal), fest) + zittern(3));
    camera.lookAt(koerper.position.x * misch(.7, 1, fest), misch(mitteY + BLICK(p), Math.max(mitteY, .8), fest), 0);
    const auf = 1 - weich(.05, .2, p); camera.fov = WINKEL(p) * misch(1.12, 1, schmal); camera.aspect = breite / hoch; camera.near = .1; camera.far = 1200;
    camera.setViewOffset(breite, hoch, -breite * .2 * auf * (handy.matches ? 0 : 1), -hoch * (handy.matches ? .23 * auf : .04 * auf), breite, hoch); camera.updateProjectionMatrix();
    // Himmel, Nebel, Licht. tief: Im Sturzflug sieht man den Boden schon von ganz oben
    const tief = p > .5 ? Math.max(0, camera.position.y - 20) : 0;
    const oben = mischF(mischF(farben.oben, ALLOBEN, all), DUNKEL, unten), drunter = mischF(mischF(farben.unten, ALLUNTEN, all), DUNKEL, unten), hell = misch(misch(licht, 1, all), 1, unten);
    Object.assign(himmel.material.uniforms.uOben, { value: oben }); himmel.material.uniforms.uUnten.value = drunter; himmel.position.copy(camera.position);
    gemeinsam.uNebel.value = drunter; gemeinsam.uSicht.value = [misch(30, 9, unten) + tief, misch(p < .5 ? 62 : 120, 44, unten) + tief * 2]; gemeinsam.uLicht.value = [hell, hell, hell]; gemeinsam.uKnall.value = knall;
    inseln.material.uniforms.uSicht.value = [60, 130];
    const helle = misch(.62 + .38 * licht, 1, all); figur.globalLight.intensity = 3 * helle * misch(1, .55, unten); figur.cameraLight.intensity = .6;
    // Was gerade zu sehen ist
    land.visible = y < (p > .5 ? 480 : 170); wolken.material.uniforms.uSicht.value = [60 + tief, 110 + tief * 2]; wolken.visible = land.visible && y > -4 && artJetzt !== "nether" && artJetzt !== "ende"; wolken.position.x = Math.sin(zeit * .02) * 6; wolken.material.uniforms.uDeck.value = artJetzt === "tag" ? .9 : .45;
    inseln.visible = y > 530; inseln.position.y = Math.sin(zeit * .5) * .25;
    links.forEach(m => {
      const vor = m.i / LINKS.length, hoeheM = misch(102, 200, vor), a = vor * PI * 4.4 + zeit * .12 + 2.4, r = (4 + (m.i % 3) * .9) * misch(.72, 1, schmal), da = weich(44, 26, Math.abs(hoeheM - y));
      m.visible = da > 0 && p > .25 && p < .52; m.position.set(Math.cos(a) * r, y + .8 + (hoeheM - y) * .14, Math.sin(a) * r * .55 - 1.6); m.rotation.set(Math.sin(zeit * .7 + m.i) * .18, zeit * .35 * (m.i % 2 ? 1 : -1) * .3 + Math.sin(zeit * .5 + m.i) * .35, 0); m.scale.setScalar(.001 + da * misch(.75, 1, schmal));
    });
    const st = sterne.material.uniforms, wind = Math.max(sturz * (1 - all) * .5, 0);
    sterne.visible = all > .01 || wind > .01 || artJetzt === "nacht" && p < .3; sterne.position.copy(camera.position); st.uWeg.value = y * 1.3 + zeit * (.4 + schub * 26 + sturz * -30); st.uZug.value = schub * 17 + sturz * 9; st.uDick.value = misch(1, .55, Math.max(schub, sturz)) * misch(1.5, 1, schmal);
    st.uDeck.value = Math.max(all, wind, artJetzt === "nacht" ? .7 * (1 - unten) : 0); st.uFarbe.value = mischF([1, 1, 1], [1, .86, .55], schub * .7);
    const licher = artJetzt === "tag" || artJetzt === "morgen" || artJetzt === "abend", m = mond; sonne.visible = licher && all < .9 && unten < .2; sonne.position.set(camera.position.x - 34, camera.position.y + (artJetzt === "tag" ? 27 : 9), camera.position.z - 60); sonne.scale.setScalar(9); sonne.lookAt(camera.position);
    m.visible = all > .02 || artJetzt === "nacht"; m.position.set(camera.position.x + 26, camera.position.y + misch(30, 15, weich(.5, .63, p)), camera.position.z - 70); m.scale.setScalar(misch(9, 26, weich(.5, .63, p))); m.lookAt(camera.position); m.visible &&= unten < .2;
    // Funken und Staub
    const feuer = Math.max(schub, zwischen(p, .108, .2, .02)); funken.visible = feuer > .01; funken.position.copy(koerper.position); funken.position.y -= .2; funken.rotation.set(kipp, DREH(p), 0, "YXZ"); funken.material.uniforms.uZeit.value = zeit; funken.material.uniforms.uDeck.value = feuer; funken.material.uniforms.uLang.value = misch(4, 9, schub);
    ring.visible = knall > 0 && knall < 1.6; ring.material.uniforms.uZeit.value = knall;
    renderer.render(scene, camera);
  }

  // ---------- Scrollen ----------
  let ist = null, vorher = null, uhr = 0, laeuft = 0, zuletzt = 0, weite = innerWidth, langsam = 0, schaerfe = Math.min(devicePixelRatio || 1, 1.5);
  const ziel = () => ruhig.matches ? 0 : klemme(-film.getBoundingClientRect().top / Math.max(1, film.offsetHeight - buehne.offsetHeight));
  function messe(){
    breite = buehne.clientWidth || 1; hoch = buehne.clientHeight || 1;
    renderer.setPixelRatio(schaerfe); renderer.setSize(breite, hoch, false); faellig = true;
    if (laeuft && ist !== null && ist < .986) male(ist, ruhig.matches ? 0 : uhr / 1000);      // die neue Größe leert das Bild
  }
  const KLAENGE = [[.105, "rakete", .5], [.475, "rakete", .8], [.7, "metall", .5], [KNALL, "explosion", 1], [KNALL + .012, "bruch-block", .8]];
  function schrift(p){
    for (const s of szenen){ const an = zwischen(p, s.von, s.bis, .018); if (an !== s.war){ s.war = an; s.e.style.opacity = an; s.e.style.translate = `0 ${(1 - an) * (p < (s.von + s.bis) / 2 ? 26 : -26)}px`; } }
    blitz.style.opacity = weich(KNALL - .003, KNALL + .002, p) * (1 - weich(KNALL + .004, KNALL + .03, p)) * .8;
    leinwand.style.opacity = 1 - weich(ENDE, .985, p);
    hoehe.textContent = "Höhe " + Math.round(64 + HOEHE(p) * (p > .24 && p < .8 ? misch(1, 15.5, ALL(p)) : 1)).toLocaleString("de-DE"); balken.style.width = p * 100 + "%";
    buehne.classList.toggle("los", p > .025); buehne.classList.toggle("vorbei", p > .95);
    wurzel.classList.toggle("im-film", !ruhig.matches && p < .95);
  }
  function bild(jetzt){
    laeuft = requestAnimationFrame(bild);
    const dt = Math.min(.1, (jetzt - uhr) / 1000); uhr = jetzt;
    if (dt > .03) langsam++; else langsam = Math.max(0, langsam - 1);          // schafft das Gerät es nicht, wird das Bild etwas gröber
    if (langsam > 40 && schaerfe > .7){ schaerfe = Math.max(.7, schaerfe - .25); langsam = 0; messe(); }
    if (innerWidth !== weite){                         // Handy gedreht: an derselben Stelle im Film bleiben
      weite = innerWidth;
      if (zuletzt > 0 && zuletzt < 1) scrollTo({ top: film.offsetTop + zuletzt * (film.offsetHeight - buehne.offsetHeight), behavior: "instant" });
    }
    const z = zuletzt = ziel(); ist = ist === null ? z : Math.abs(z - ist) < .0002 ? z : misch(ist, z, 1 - Math.exp(-dt * 7));
    if (vorher !== null && ist > vorher && ist - vorher < .05) for (const [wann, name, laut] of KLAENGE) if (vorher < wann && ist >= wann) ton(name, { laut });
    schrift(ist); vorher = ist;
    if (ist < .986 && (faellig || !ruhig.matches)){ male(ist, ruhig.matches ? 0 : jetzt / 1000); faellig = false; }
  }
  const sieh = () => {
    const an = sichtbar && !document.hidden;
    if (!sichtbar){ ist = vorher = null; schrift(ziel()); }
    if (an && !laeuft){ uhr = performance.now(); weite = innerWidth; laeuft = requestAnimationFrame(bild); }
    if (!an){ cancelAnimationFrame(laeuft); laeuft = 0; }
  };
  let sichtbar = false;
  aendere(); messe();
  new IntersectionObserver(e => { sichtbar = e.at(-1).isIntersecting; sieh(); }).observe(film);
  document.addEventListener("visibilitychange", sieh); new ResizeObserver(messe).observe(buehne);
  leinwand.addEventListener("webglcontextrestored", () => { faellig = true; });
  setInterval(() => aendere(), 60000);
  requestAnimationFrame(() => buehne.classList.add("bereit"));

  let nr = 0;
  const neuesBild = () => { faellig = true; };
  return {
    winken(){ winkt = performance.now() / 1000 + 2.4; },
    async skin(d){ const n = ++nr, bild = await ladeBild(d.datei || "/api/image/" + d.skin); if (n === nr){ figur.loadSkin(bild, { model: d.schmal ? "slim" : "default" }); neuesBild(); } },
    async cape(id, elytra){
      cape = ""; hatFluegel = false; eigene = elytra;
      const geht = await figur.haenge(id, true); if (geht === undefined) return false;
      cape = figur.capeTexture ? id : ""; hatFluegel = !!cape && geht;      // fehlt das Bild, bleibt der Rücken frei
      neuesBild(); return hatFluegel;
    },
    aendere
  };
}
