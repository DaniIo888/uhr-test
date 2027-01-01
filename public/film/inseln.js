// Schwebende Sachen: die Link-Blöcke, die auf dem Weg nach oben um den Skin fliegen, und die fünf Inseln im Weltall, eine je Welt.
import { raum, sammle, streu, BLOCK_VERTEX, BLOCK_STOFF, KACHEL, SEITEN, LAMPEN, DURCHSICHTIG } from "/film/bloecke.js";
import { icon } from "/icons.js";
import { stelle, minus, plus, punkt, kreuz, norm } from "/film/motor.js";
import { stand, K } from "/film/drehbuch.js";
import { misch, klemme, weich } from "/film/ablauf.js";

const PI = Math.PI, hex = f => [1, 3, 5].map(i => (parseInt(f.slice(i, i + 2), 16) / 255) ** 2.2);
// Weiches Rauschen, 0 bis 1
function glatt(x, y, z){
  const a = Math.floor(x), b = Math.floor(y), c = Math.floor(z), w = t => t * t * (3 - 2 * t), u = w(x - a), v = w(y - b), q = w(z - c), m = (i, j) => misch(streu(a, b + i, c + j), streu(a + 1, b + i, c + j), u);
  return misch(misch(m(0, 0), m(1, 0), v), misch(m(0, 1), m(1, 1), v), q);
}
// Unsichtbare Lampen: leuchten nur auf die Blöcke daneben (für Laternen, Fenster, Kristalle, Lavafall)
Object.assign(LAMPEN, { laternenlicht: [1, .56, .2], kristalllicht: [.5, .16, 1], glutlicht: [1, .34, .07] });
const UNSICHTBAR = new Set(["laternenlicht", "kristalllicht", "glutlicht"]); for (const n of UNSICHTBAR) DURCHSICHTIG.add(n);
// Sieht die Kamera eine Kugel?
export function blickVon(s){ const k = s.kamera, f = norm(minus(k.ziel, k.ort)), x = norm(kreuz(f, [0, 1, 0])), y = kreuz(x, f), t = Math.tan(k.winkel * PI / 360) * (1 + Math.abs(k.rolle) * .6), tx = t * s.seiten; return { k, f, x, y, t, tx }; }
function inSicht({ k, f, x, y, t, tx }, m, r){ const d = minus(m, k.ort), z = punkt(d, f); return z > -r && Math.abs(punkt(d, x) + k.sx * tx * z) < tx * z + r * Math.hypot(1, tx) && Math.abs(punkt(d, y) + k.sy * t * z) < t * z + r * Math.hypot(1, t); }

// Sammelt Vierecke für eigene Formen. ecken gegen den Uhrzeiger, von außen gesehen
class Haufen {
  ort = []; normale = []; uv = []; extra = []; mitte = []; index = [];
  flaeche(ecken, n, uvs, extra = [0, 0, 0, 0], mitte = [0, 0, 0, 0]){
    const v = this.ort.length / 3; ecken.forEach((e, i) => { this.ort.push(...e); this.normale.push(n[0] * 127, n[1] * 127, n[2] * 127, 0); this.uv.push(...uvs[i]); this.extra.push(...(extra[0].length ? extra[i] : extra)); this.mitte.push(...mitte); });
    this.index.push(v, v + 1, v + 2); if (ecken.length > 3) this.index.push(v, v + 2, v + 3);
  }
  form(){ return { ort: [new Float32Array(this.ort), 3], normale: [new Int8Array(this.normale), 4, true], uv: [new Float32Array(this.uv), 2], extra: [new Float32Array(this.extra), 4], mitte: [new Float32Array(this.mitte), 4], index: new Uint32Array(this.index) }; }
}
// Die sechs Seiten eines Würfels: Richtung, nach rechts, nach oben
const WUERFEL = [[[0, 0, 1], [1, 0, 0]], [[0, 0, -1], [-1, 0, 0]], [[1, 0, 0], [0, 0, -1]], [[-1, 0, 0], [0, 0, 1]], [[0, 1, 0], [1, 0, 0]], [[0, -1, 0], [1, 0, 0]]].map(([n, u]) => [n, u, kreuz(n, u)]);
const punktAuf = (n, u, w, a, b, c) => [0, 1, 2].map(i => n[i] * c + u[i] * a + w[i] * b);

// ==================== Link-Blöcke ====================
const LINKS = [["youtube", "#ff4040"], ["chat", "#7f8cff"], ["twitch", "#a678ff"], ["video", "#5fdcff"], ["spotify", "#4fdc7c"], ["shop", "#ffb733"], ["instagram", "#ff6fae"], ["github", "#e8edf8"]];
// Aus jedem Symbol wird eine Karte mit dem Abstand zum Rand: rot fein für die Kante, grün weit für den Schein
function symbolKarte(motor){
  const G = 192, S = 96, c = Object.assign(document.createElement("canvas"), { width: G, height: G }).getContext("2d", { willReadFrequently: true }), daten = new Uint8Array(LINKS.length * S * S * 4), F = 1e9;
  const f = new Float64Array(G), v = new Int32Array(G), z = new Float64Array(G + 1), d = new Float64Array(G);
  const zeile = (feld, von, schritt) => {               // Abstand entlang einer Zeile, zweimal angewandt gibt es den echten Abstand
    for (let i = 0; i < G; i++) f[i] = feld[von + i * schritt]; let k = 0; v[0] = 0; z[0] = -F; z[1] = F;
    for (let q = 1; q < G; q++){ let s; do s = (f[q] + q * q - f[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k]); while (s <= z[k] && k-- > 0); k++; v[k] = q; z[k] = s; z[k + 1] = F; }
    k = 0; for (let q = 0; q < G; q++){ while (z[k + 1] < q) k++; d[q] = (q - v[k]) ** 2 + f[v[k]]; } for (let i = 0; i < G; i++) feld[von + i * schritt] = d[i];
  };
  const weite = drin => { const a = new Float64Array(G * G); for (let i = 0; i < a.length; i++) a[i] = drin(i) ? 0 : F; for (let x = 0; x < G; x++) zeile(a, x, G); for (let y = 0; y < G; y++) zeile(a, y * G, 1); return a; };
  LINKS.forEach(([name], n) => {
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, G, G); c.scale(G / 24, G / 24); c.fill(new Path2D(icon(name).firstChild.getAttribute("d")));
    const b = c.getImageData(0, 0, G, G).data, aussen = weite(i => b[i * 4 + 3] > 127), innen = weite(i => b[i * 4 + 3] <= 127);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++){ let w = 0; for (const [a, e] of [[0, 0], [1, 0], [0, 1], [1, 1]]){ const i = (y * 2 + e) * G + x * 2 + a; w += Math.sqrt(aussen[i]) - Math.sqrt(innen[i]); } w /= 4 * G / 24; const o = (n * S * S + y * S + x) * 4; daten[o] = 255 * klemme(.5 + w / 3); daten[o + 1] = 255 * klemme(.5 + w / 14); daten[o + 3] = 255; }
  });
  return motor.stapel(daten, S, LINKS.length, { farbe: false });
}
// Rahmen mit schrägen Kanten, darin auf jeder Seite ein tiefes Fenster. Das Symbol darin rechnet der Shader
function linkForm(){
  const h = new Haufen(), A = .5, B = .452, R = .385, W = .35, T = .455, N = .419, k = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (const [n, u, w] of WUERFEL){
    const e = (r, c) => k.map(([a, b]) => punktAuf(n, u, w, a * r, b * r, c)), p = r => k.map(([a, b]) => [a * r, b * r]), vier = (a, b, pa, pb, art, nn) => { for (let i = 0; i < 4; i++){ const j = (i + 1) % 4; h.flaeche([a[i], a[j], b[j], b[i]], nn(i), [pa[i], pa[j], pb[j], pb[i]], [art, 0, 0, 0], [...u, 0]); } };
    vier(e(B, A), e(R, A), p(B), p(R), 0, () => n);
    const zur = [w, u.map(x => -x), w.map(x => -x), u]; vier(e(R, A), e(W, T), p(R), p(W), 1, i => norm(plus(zur[i], n)));
    h.flaeche(e(W, T), n, p(W), [2, 0, 0, 0], [...u, 0]);
    for (const [a, b] of k){                            // vier Nieten in den Ecken
      const m = [a * N, b * N], g = .017, oben = k.map(([x, y]) => punktAuf(n, u, w, m[0] + x * g, m[1] + y * g, A + .012)), unten = k.map(([x, y]) => punktAuf(n, u, w, m[0] + x * g * 1.5, m[1] + y * g * 1.5, A)), uv = k.map(() => m);
      h.flaeche(oben, n, uv, [3, 0, 0, 0], [...u, 0]); for (let i = 0; i < 4; i++){ const j = (i + 1) % 4, r = [w.map(x => -x), u, w, u.map(x => -x)][i]; h.flaeche([unten[i], unten[j], oben[j], oben[i]], norm(plus(r, n)), uv, [3, 0, 0, 0], [...u, 0]); }
    }
  }
  for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++){                    // schräge Kanten und Ecken
    const a = WUERFEL[i][0], b = WUERFEL[j][0]; if (punkt(a, b)) continue; const c = kreuz(a, b), p = (x, y, z) => [0, 1, 2].map(q => a[q] * x + b[q] * y + c[q] * z), n = norm(plus(a, b)), uv = [[-B, .47], [B, .47], [B, .49], [-B, .49]];
    h.flaeche([p(A, B, -B), p(B, A, -B), p(B, A, B), p(A, B, B)], n, uv, [1, 0, 0, 0], [...c, 0]);
  }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]){ const e = [[x * A, y * B, z * B], [x * B, y * A, z * B], [x * B, y * B, z * A]]; if (x * y * z < 0) e.reverse(); h.flaeche(e, norm([x, y, z]), [[.48, .48], [.48, .48], [.48, .48]], [1, 0, 0, 0], [1, 0, 0, 0]); }
  return h.form();
}
const LINK_VERTEX = `flat out float vArt; out vec2 vP; out vec3 vBlick; flat out vec3 vT, vB;
void form(inout vec3 o, inout vec3 n){ mat3 m = mat3(uModell); float g = length(m[0]); vArt = extra.x; vP = uv; vT = m * mitte.xyz / g; vB = m * cross(n, mitte.xyz) / g; vec3 w = uKamera - (uModell * vec4(o, 1.)).xyz; vBlick = vec3(dot(w, vT), dot(w, vB), dot(w, m * n / g)) / g; }`;
const LINK_STOFF = `flat in float vArt; in vec2 vP; in vec3 vBlick; flat in vec3 vT, vB; uniform sampler2DArray uSymbole; uniform float uSymbol, uGlut; uniform vec3 uFarbe;
const float TIEF = .075, HALB = .35, EINS = .0282;                       // Tiefe des Fensters, halbe Breite, eine Einheit im Symbol, alles in Blöcken
vec2 abstand(vec2 p, float l){ return (textureLod(uSymbole, vec3(clamp(vec2(p.x, -p.y) / (24. * EINS) + .5, .006, .994), uSymbol), l).rg - .5) * vec2(3., 14.) * EINS; }
void stoff(inout Stoff s){
  float puls = uGlut * (.94 + .06 * sin(uZeit * 2.1 + uSymbol * 1.7));
  vec2 z = floor((vP + .5) * 16.); float n = zufall(z + uSymbol * 7.), m = zufall(floor(z * .5) + 31.);
  if (vArt != 2.){                                                       // Rahmen: dunkles Kupfer, je Pixel ein wenig anders
    s.farbe = mix(vec3(.085, .052, .042), vec3(.21, .115, .075), n * .55 + m * .45) * (vArt == 3. ? 1.7 : vArt == 1. ? 1.35 : 1.); s.metall = .82; s.rau = vArt == 1. ? .24 : .3 + .16 * n;
    if (vArt == 0.) s.normale = normalize(s.normale + (vT * (n - .5) + vB * (zufall(z + 3.) - .5)) * .11);
    float r = max(abs(vP.x), abs(vP.y)); s.leuchten = uFarbe * puls * (vArt == 1. && r < .4 ? .2 * smoothstep(.392, .35, r) + .035 : .022 * smoothstep(.46, .37, r)); return;
  }
  vec3 v = normalize(vBlick); vec2 q = vP, zug = -v.xy / max(v.z, .08); float l = log2(max(length(fwidth(vP)) / (24. * EINS) * 96. * .7, 1.)), w = max(fwidth(vP.x) + fwidth(vP.y), 1e-4) * .5, oben = abstand(q, l).x, deckt = smoothstep(w, -w, oben), t = 0., k = max(length(zug), 1e-3);
  // Der Blick läuft durch das Fenster nach unten: Trifft er das Symbol von der Seite, die Wand oder den Boden?
  vec2 wand = (HALB * sign(zug) - q) / (sign(zug) * max(abs(zug), 1e-4)); float bisWand = min(wand.x, wand.y), ende = min(TIEF, bisWand), d = oben;
  for (int i = 0; i < 9 && t < ende; i++){ d = abstand(q + zug * t, l).x; if (d < .0012) break; t += max(d / k, .003); }
  bool seite = d < .0025 && t < ende; t = min(t, ende); vec2 p = q + zug * t; float weit = max(abstand(p, l).y, 0.) / EINS;
  vec3 farbe = vec3(.012, .011, .014), glut; float rau = .16; vec3 nor = s.normale;
  if (seite){ vec2 g = vec2(abstand(p + vec2(.006, 0), l).y - abstand(p - vec2(.006, 0), l).y, abstand(p + vec2(0, .006), l).y - abstand(p - vec2(0, .006), l).y); nor = normalize(vT * g.x + vB * g.y + s.normale * .02); glut = uFarbe * mix(1.05, .34, t / TIEF); farbe = uFarbe * .3; rau = .5; }
  else if (t < TIEF - .0005 && bisWand < TIEF){ nor = wand.x < wand.y ? -vT * sign(zug.x) : -vB * sign(zug.y); farbe = vec3(.06, .04, .034); rau = .5; glut = uFarbe * (.03 + .42 * exp(-weit * .75) * t / TIEF); }
  else { vec2 c = floor((p / HALB * .5 + .5) * 12.); float f = zufall(c + 11.); nor = normalize(s.normale + (vT * (f - .5) + vB * (zufall(c + 5.) - .5)) * .07); farbe *= .7 + .9 * f; glut = uFarbe * (.5 * exp(-weit * 1.5) + .085 * exp(-weit * .33)) * (.75 + .5 * f); }
  float kante = smoothstep(-.02, -.002, oben);                           // der Rand des Symbols ist am hellsten, die Mitte satter
  s.farbe = mix(farbe, uFarbe * .35, deckt); s.rau = mix(rau, .34, deckt); s.normale = normalize(mix(nor, s.normale, deckt)); s.leuchten = mix(glut, uFarbe * (1.25 + .75 * kante) + .05 * kante, deckt) * puls; s.ecke = deckt > .5 ? 1. : .75;
}`;
// Welches Symbol, auf welcher Höhe er vorbeikommt, wo im Bild (-1 bis 1), wie weit von der Kamera, wie groß
export const PLAETZE = [
  [0, 97, -.72, .62, 8, 1.35], [1, 104, .42, .72, 11, 1.4], [2, 111, -.86, -.42, 5.6, 1.3], [4, 118, .2, .84, 7.6, 1.25], [6, 126, -.95, .3, 6, 1.35], [5, 133, .8, .6, 12, 1.5], [3, 141, -.66, .82, 8.5, 1.35],
  [7, 149, -.8, -.6, 6.5, 1.25], [0, 157, .3, .74, 9.5, 1.45], [2, 165, -1, .1, 7, 1.4], [6, 173, .72, .8, 10, 1.4], [4, 181, -.75, .7, 7, 1.3], [1, 189, -.78, -.55, 8, 1.35], [5, 197, .28, .85, 8.5, 1.3]
];
// Kleine Blöcke dazwischen: Name, dann dasselbe
export const KLEINE = [
  ["glowstone", 93, .9, -.1, 26, .8], ["diamant", 101, -.35, .95, 16, .7], ["gold", 108, .75, .2, 34, 1], ["glowstone", 116, -.98, .8, 14, .6], ["obsidian", 124, .5, .98, 24, .9], ["redstone", 131, -.6, -.9, 13, .55], ["amethyst", 139, .92, .95, 22, .9],
  ["glowstone", 147, .15, .97, 28, .9], ["smaragd", 155, -.95, -.85, 11, .5], ["lapis", 163, .95, .35, 36, 1.1], ["shroomlight", 171, -.55, .97, 18, .7], ["kupfer", 179, .5, .96, 15, .6], ["diamant", 187, .9, .55, 30, 1], ["glowstone", 195, -.98, .45, 20, .7],
  ["gold", 114, -1.02, .35, 4.3, .72], ["glowstone", 135, 1, .9, 3, .5], ["amethyst", 154, -1.02, .7, 4.1, .75], ["diamant", 178, .98, .8, 3.1, .5]
];
// Schiebt einen Punkt so weit weg, dass er nie zwischen Kamera und Skin gerät und den Skin nie berührt
export function weiche(ort, kamera, skin, dick = 0){
  const weg = minus(skin, kamera), t = klemme(punkt(minus(ort, kamera), weg) / punkt(weg, weg)), nah = plus(kamera, weg, t), ab = minus(ort, nah), d = Math.hypot(...ab), m = 1.95 + .75 * weich(.55, 1, t) + dick, neu = m + (d - m + Math.hypot(d - m, .5)) / 2;
  return d > m + 4 ? ort : plus(nah, d > .001 ? ab.map(x => x / d) : [0, 1, 0], neu);
}
// Wo sind die Blöcke gerade? Jeder hat eine Höhe, auf der er an der gewünschten Stelle im Bild steht. Steigt der Skin, sinken sie an ihm vorbei
export function baueBahnen(liste){
  let fuer = 0, daheim = [];
  const wann = y => { let a = .26, b = .56; for (let i = 0; i < 22; i++){ const m = (a + b) / 2; K.HOEHE(m) < y ? a = m : b = m; } return a; };
  const zeiten = liste.map(z => wann(z[1]));
  return s => {
    if (s.seiten !== fuer){
      fuer = s.seiten; daheim = liste.map(([, , X, Y, weit], i) => {
        const { mitte, kamera: k } = stand(zeiten[i], fuer), f = norm(minus(k.blick, k.ort)), x = norm(kreuz(f, [0, 1, 0])), y = kreuz(x, f), t = Math.tan(k.winkel / 2), w = weit * k.abstand / 6.4;
        return { o: minus(plus(plus(plus(k.ort, f, w), x, (X - k.bild[0]) * t * fuer * w), y, (Y - k.bild[1]) * t * w), mitte), raus: x.map(v => v * w * (fuer < 1 ? Math.sign(X) * .02 : X > .1 ? (1.25 - X) * .048 : 0)) };      // rechts unten steht der Text (am Handy unten): dorthin sinkt keiner
      });
    }
    const kreis = K.KREIS(s.p);
    const orte = liste.map(([, hoch, , , weit, gross], i) => {
      const ab = s.y - hoch, da = weich(-46, -30, ab) * (1 - weich(40, 58, ab)); if (da <= 0) return null;
      const { o: o0, raus } = daheim[i], o = plus(o0, raus, Math.max(0, ab)), a = (kreis - K.KREIS(zeiten[i])) * .42, c = Math.cos(a), d = Math.sin(a), m = s.figur.mitte, sinkt = ab * (.115 + .03 * streu(i, 5)) * (fuer < 1 && ab > 0 ? .6 : 1) + 16 * weich(192, 240, s.y), schwebt = Math.sin(s.zeit * .8 + i * 2.1) * .12;
      return { ort: weiche([m[0] + o[0] * c + o[2] * d, m[1] + o[1] - sinkt + schwebt, m[2] - o[0] * d + o[2] * c], s.kamera.ort, m, gross * .12), gross: gross * da };
    });
    for (let n = 0; n < 3; n++) for (let i = 0; i < orte.length; i++) for (let j = 0; j < i; j++) if (orte[i] && orte[j]){                 // zwei, die sich zu nahe kommen, weichen einander aus
      const a = orte[i], b = orte[j], v = minus(a.ort, b.ort), d = Math.hypot(...v) || 1, zu = (a.gross + b.gross) * .8 + .25 - d; if (zu > 0){ a.ort = weiche(plus(a.ort, v, zu / d / 2), s.kamera.ort, s.figur.mitte, a.gross * .12); b.ort = weiche(plus(b.ort, v, -zu / d / 2), s.kamera.ort, s.figur.mitte, b.gross * .12); }
    }
    return orte;
  };
}
function baueLinks(motor, kacheln){
  const karte = symbolKarte(motor), form = linkForm(), bahn = baueBahnen(PLAETZE), bahn2 = baueBahnen(KLEINE);
  const links = PLAETZE.map(([nr]) => motor.netz({ form, vertex: LINK_VERTEX, stoff: LINK_STOFF, werte: { uSymbole: karte, uSymbol: nr, uFarbe: hex(LINKS[nr][1]), uGlut: 1 }, sichtbar: false }));
  const kleine = KLEINE.map(([name]) => { const r = raum([0, 0, 0], [0, 0, 0]); r.setze(0, 0, 0, name); const l = sammle(); WUERFEL.forEach(([n, u, w]) => { for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) l.ecke(punktAuf(n, u, w, a / 2, b / 2, .5), n, (a + 1) / 2, (1 - b) / 2, KACHEL[name]); l.viereck(); }); return motor.netz({ form: l.form(), vertex: BLOCK_VERTEX + "void form(inout vec3 o, inout vec3 n){ bloecke(o); }", stoff: BLOCK_STOFF + "void stoff(inout Stoff s){ block(s); }", werte: { ...kacheln, uTon: [1, 1, 1, 1], uWehen: 0 }, sichtbar: false }); });
  const alle = [...links, ...kleine];
  return {
    bild(s, blick){
      if (s.sturz > 0 || s.y < 48 || s.y > 262){ for (const n of alle) n.sichtbar = false; return; }
      const orte = bahn(s), orte2 = bahn2(s), nah = [];
      const setze = (n, o, dreh) => { n.sichtbar = !!o && o.gross > .01 && inSicht(blick, o.ort, o.gross * .9); if (n.sichtbar) n.werte.uModell = stelle(o.ort, dreh, o.gross); };
      links.forEach((n, i) => {
        const o = orte[i]; setze(n, o, [Math.sin(s.zeit * .55 + i * 1.3) * .16, K.KREIS(s.p) + (i % 2 ? 1 : -1) * (.42 + s.zeit * .16 + (s.y - PLAETZE[i][1]) * .022), Math.sin(s.zeit * .43 + i) * .1]);
        if (o){ const d = Math.hypot(...minus(o.ort, s.figur.mitte)), stark = weich(6.2, 3, d) * o.gross; if (stark > 0) nah.push([stark, o.ort, n.werte.uFarbe]); }
      });
      kleine.forEach((n, i) => { if (!motor.stufeNr && i > 13){ n.sichtbar = false; return; } setze(n, orte2[i], [s.zeit * .2 * (i % 3 - 1) + i, s.zeit * .3 + i * 2 + s.y * .02, i]); });
      nah.sort((a, b) => b[0] - a[0]); for (const [stark, ort, farbe] of nah.slice(0, 2)) s.lampen.push({ ort, weit: 7, farbe: farbe.map(x => x * stark * 1.5) });      // die nächsten zwei färben den Skin
    },
    entferne(){ for (const n of alle) n.entferne(); motor.gl.deleteTexture(karte.t); }
  };
}

// ==================== Inseln ====================
const kasten = (r, x, y, z, b, h, t, name) => r.kasten([x, y + h / 2, z], [b, h, t], name);
function block(r, a, b, name){ for (let x = a[0]; x <= b[0]; x++) for (let y = a[1]; y <= b[1]; y++) for (let z = a[2]; z <= b[2]; z++){ const n = typeof name === "function" ? name(x, y, z) : name; if (n) r.setze(x, y, z, n); } }
// Laterne auf dem Boden (hoch: Pfosten darunter) oder an einer Kette (kette: Länge nach oben)
function laterne(r, x, y, z, { hoch = 0, kette = 0, holz = "fichtenbretter" } = {}){
  for (let i = 0; i < hoch; i++) kasten(r, x, y + i, z, .24, 1, .24, holz); if (hoch) kasten(r, x, y + hoch, z, .4, .1, .4, holz); const u = y + hoch + (hoch ? .1 : 0);
  kasten(r, x, u, z, .42, .08, .42, "obsidian"); kasten(r, x, u + .08, z, .32, .34, .32, "glowstone"); kasten(r, x, u + .42, z, .42, .08, .42, "obsidian"); kasten(r, x, u + .5, z, .2, .1, .2, "obsidian"); if (kette) kasten(r, x, u + .6, z, .06, kette, .06, "obsidian");
  if (!r.was(Math.round(x), Math.round(u), Math.round(z))) r.setze(Math.round(x), Math.round(u), Math.round(z), "laternenlicht");
}
// Der Fels: oben flach, unten ein gezackter Kegel. Antwortet mit hoch(x, z): Oberkante oder null
function fels(r, R, k, { hoehe = () => 0, oben, drunter, stein, tief, erze, ader, breit, spitz = 1 }){
  const feld = new Map();
  for (let x = -R - 2; x <= R + 2; x++) for (let z = -R - 2; z <= R + 2; z++){
    const l = Math.hypot(x, z) || 1, rand = R * (.74 + .36 * glatt(x / l * 1.9 + 9 + k, z / l * 1.9 + 9, k)) + (glatt(x * .75 + 40, z * .75 + 40, k) - .5) * 2.6, t = 1 - l / rand; if (t < 0) continue;
    const h = hoehe(x, z), zacke = streu(x, z, k) < .17 && t > .1 ? 1.5 + 4 * streu(z, x, k) : 0, dick = 1 + R * spitz * (1.45 * t ** 1.15 + .25 * t) + (glatt(x * .55 + k, z * .55, k + 7) - .42) * R * .95 * Math.min(1, t * 2.5) + zacke;
    feld.set(x + "," + z, [h, Math.max(1, Math.round(dick))]);
    for (let y = h - 1; y >= -Math.max(1, Math.round(dick)); y--){
      const u = h - 1 - y, dunkel = y < -R * .62 + glatt(x * .4, z * .4, k) * 4, v = Math.abs(glatt(x * .3 + k * 5, y * .3 + 20, z * .3 + 5) - .5) < (breit || .03) && u > 2 && (dunkel || streu(x, y, z) < .7);
      const erz = streu(x, y + 40, z + k) < .15 ? erze[Math.floor(streu(z, y + 40, x + k) * erze.length)] : null;
      r.setze(x, y, z, !u ? oben : u <= .6 + 2.2 * glatt(x * .5, z * .5, k + 11) + streu(x, z, 3) * .9 ? drunter : v ? ader : erz ? (dunkel && tief === "tiefe" ? "t-" + erz : erz) : dunkel ? tief : typeof stein === "function" ? stein(x, y, z) : stein);
    }
  }
  const hoch = (x, z) => feld.get(x + "," + z)?.[0] ?? null; hoch.unten = (x, z) => { const f = feld.get(x + "," + z); return f ? -f[1] : null; }; hoch.alle = [...feld.keys()].map(n => n.split(",").map(Number)); hoch.rand = hoch.alle.filter(([x, z]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => hoch(x + a, z + b) === null)); return hoch;
}
const kugel = (r, [mx, my, mz], [a, b, c], name, wild = .5) => { for (let x = Math.floor(mx - a); x <= mx + a; x++) for (let y = Math.floor(my - b); y <= my + b; y++) for (let z = Math.floor(mz - c); z <= mz + c; z++) if (Math.hypot((x - mx) / a, (y - my) / b, (z - mz) / c) < 1 - streu(x, y, z) * wild * .5 && !r.was(x, y, z)) r.setze(x, y, z, typeof name === "function" ? name(x, y, z) : name); };
function fichte(r, x, y, z, h, schnee = true){
  const laub = new Set(), l = (a, b, c) => { if (!r.was(a, b, c)){ r.setze(a, b, c, "fichtenlaub"); laub.add([a, b, c].join()); } };
  for (let i = 0; i < h; i++) r.setze(x, y + i, z, "fichte");
  for (let i = 2; i <= h; i++){ const w = i >= h - 1 ? (i === h ? 0 : 1) : Math.min(3, 1 + Math.floor((h - i) / 2.6) + (h - i) % 2 * (h - i > 3 ? -1 : 0)); for (let a = -w; a <= w; a++) for (let b = -w; b <= w; b++) if (Math.abs(a) + Math.abs(b) <= w + (w > 1 ? .5 : 0) && (a || b || i === h)) l(x + a, y + i, z + b); } l(x, y + h + 1, z);
  if (schnee) for (const n of laub){ const [a, b, c] = n.split(",").map(Number); if (!r.was(a, b + 1, c)) kasten(r, a, b + 1, c, 1, .16 + streu(a, b, c) * .1, 1, "schnee"); }
}

// ---------- Jede Welt baut ihre Insel, vorne ist +z ----------
const BAU = {
  schnee: { R: 7, hoch: 13, bau(r, R){
    const h = fels(r, R, 3, { hoehe: (x, z) => z < -3 && x < 1 ? 1 + (z < -4 && x < -2) : 0, oben: "schneegras", drunter: "erde", stein: "stein", tief: "tiefe", erze: ["eisen", "diamant", "lapis", "kohle", "smaragd"], ader: "seelaterne", spitz: 1.05 });
    // Hütte
    const X = -1, Z = -3; block(r, [X, 0, Z], [X + 5, 3, Z + 3], (x, y, z) => { const ecke = (x === X || x === X + 5) && (z === Z || z === Z + 3), wand = x === X || x === X + 5 || z === Z || z === Z + 3; return ecke ? "fichte" : y === 0 && wand ? "kopfstein" : wand ? "fichtenbretter" : null; });
    for (let x = X - 1; x <= X + 6; x++){ for (let i = 0; i < 3; i++) for (const v of [-1, 1]){ const z = Z + 1.5 + v * (2.5 - i), l = .5 + .36 * streu(x, i, v); r.setze(x, 3 + i, z, "fichtenbretter"); kasten(r, x, 4.26 + i - l, z + v * .05, 1.01, l, 1.12, "schnee"); } kasten(r, x, 6.2, Z + 1.5, 1.02, .2, 1.3, "schnee"); }
    for (const x of [X, X + 5]) for (const z of [Z + 1, Z + 2]) r.setze(x, 4, z, "fichtenbretter");
    r.nimm(X + 1, 1, Z + 3); r.nimm(X + 1, 0, Z + 3); r.setze(X + 1, 0, Z + 3, "tuer-unten"); r.setze(X + 1, 1, Z + 3, "tuer-oben");
    for (const [x, z] of [[X + 3, Z + 3], [X + 4, Z + 3], [X, Z + 1], [X, Z + 2], [X + 5, Z + 2]]){ r.setze(x, 1, z, "glas"); r.setze(x === X ? x + 1 : x === X + 5 ? x - 1 : x, 1, z === Z + 3 ? z - 1 : z, "shroomlight"); }
    r.setze(X + 1, 1, Z + 2, "shroomlight"); block(r, [X + 4, 5, Z], [X + 4, 7, Z], "kopfstein"); kasten(r, X + 4, 8, Z, .7, .25, .7, "kopfstein");
    laterne(r, X + 2, 1.4, Z + 4.1, { kette: .95 }); laterne(r, X - 1, 2, Z + 4, { kette: .4 }); laterne(r, X + 6, 2, Z + 4, { kette: .4 });
    fichte(r, -4, 1, -4, 8); fichte(r, -5, 0, 1, 5); fichte(r, 1, 0, -6, 6);
    for (const [x, z] of h.alle) if (Math.hypot(x + 1.2, (z - 3.4) * 1.3) < 2.3 && h(x, z) === 0){ r.setze(x, -1, z, "blaueis"); }
    laterne(r, 2, 0, 5, { hoch: 2 }); laterne(r, -4, 0, 4, { hoch: 1 });
    for (const [x, z] of h.alle){ const y = h(x, z); if (y === null || r.was(x, y, z) || r.was(x, y - 1, z) !== "schneegras") continue; const n = glatt(x * .5, z * .5, 4); if (n > .42) kasten(r, x, y, z, 1, (n - .36) * .75, 1, "schnee"); else if (streu(x, z, 9) < .2) r.pflanze(x, y, z, "farn"); }
    const zaun = h.rand.filter(([x, z]) => z > -3 && x > 0 && !r.was(x, 0, z)); for (const [x, z] of zaun){ kasten(r, x, 0, z, .22, 1, .22, "fichtenbretter"); kasten(r, x, 1, z, .3, .1, .3, "schnee"); for (const [a, b] of [[1, 0], [0, 1]]) if (zaun.some(([p, q]) => p === x + a && q === z + b)) for (const y of [.35, .72]) kasten(r, x + a / 2, y, z + b / 2, a ? 1 : .1, .13, b ? 1 : .1, "fichtenbretter"); }
    // Eiszapfen unter dem Rand
    for (const [x, z] of h.alle) if (streu(x, z, 21) < (h.rand.some(([a, b]) => a === x && b === z) ? .75 : .22)){ let y = h.unten(x, z), g = .5 + streu(z, x, 22) * .3; for (let i = 0; i < 4 && g > .1; i++, g *= .66){ const l = .35 + streu(x, i, z) * .75; y -= l; kasten(r, x, y, z, g, l, g, i < 1 ? "packeis" : "blaueis"); } }
    return { h, rauch: { x: [X + 4.7, X + 3.3], y: 8.4, z: Z - .75, lang: 0 } };
  } },
  wiese: { R: 8, hoch: 14, bau(r, R){
    const teich = (x, z) => Math.hypot(x - 2.4, (z - 2.2) * 1.15) < 2.6 || x > 1 && x < 4 && z > 2, h = fels(r, R, 1, { hoehe: (x, z) => teich(x, z) ? 0 : (x < 1 && z < 2 ? 1 : 0) + (Math.hypot(x + 3, z + 3) < 3.4 ? 1 : 0), oben: "gras", drunter: "erde", stein: "stein", tief: "tiefe", erze: ["kohle", "kupfer", "gold", "smaragd", "redstone", "diamant"], ader: "glowstone" });
    const nass = h.alle.filter(([x, z]) => teich(x, z)); for (const [x, z] of nass){ r.nimm(x, -1, z); r.setze(x, -2, z, streu(x, z, 8) < .3 ? "kies" : "sand"); r.setze(x, -3, z, "stein"); }
    // Eiche mit drei Kronen
    block(r, [-3, 2, -3], [-3, 8, -3], "stamm"); for (const [x, y, z] of [[-2, 6, -3], [-1, 7, -2], [-4, 6, -3], [-5, 7, -4], [-3, 6, -2], [-2, 2, -3], [-3, 2, -4]]) r.setze(x, y, z, "stamm");
    kugel(r, [-3, 10, -3], [3.3, 2.7, 3.3], "eichenlaub"); kugel(r, [-.6, 8.4, -1.8], [2.7, 2, 2.6], "eichenlaub"); kugel(r, [-5.4, 8.2, -4.2], [2.5, 1.9, 2.6], "eichenlaub"); kugel(r, [-3, 8.6, -.8], [2.2, 1.6, 2], "eichenlaub");
    laterne(r, -1, 5.1, -1, { kette: 1.1 }); laterne(r, 5, 0, 1, { hoch: 1, holz: "bretter" }); laterne(r, -2, 1, 3, { hoch: 1, holz: "bretter" });
    for (const [x, z] of [[5, -3], [6, -2], [5, -2], [4, -4]]) if (h(x, z) !== null) r.setze(x, h(x, z), z, "kopfstein-moos"); if (h(5, -3) !== null) r.setze(5, 1, -3, "kopfstein-moos");
    kugel(r, [2.6, .6, -4.4], [1.9, 1.4, 1.5], "laub"); 
    const blumen = ["loewenzahn", "mohn", "kornblume", "margerite", "tulpe", "tulpe-rosa", "orchidee"];
    for (const [x, z] of h.alle){ const y = h(x, z); if (teich(x, z) || r.was(x, y, z) && !UNSICHTBAR.has(r.was(x, y, z)) || r.was(x, y - 1, z) !== "gras") continue; const n = streu(x, z, 41); if (n < .55) r.pflanze(x, y, z, n < .24 ? blumen[Math.floor(glatt(x * .4, z * .4, 6) * 6.99)] : "gras-kurz"); if (streu(z, x, 5) < .3) r.pflanze(x + .3, y, z - .3, "gras-kurz"); }
    r.pflanze(1, -.04, 2, "zuckerrohr"); r.pflanze(1, .9, 2, "zuckerrohr"); r.pflanze(0, 0, 3, "zuckerrohr");
    // Hängende Ranken unter dem Rand
    for (const [x, z] of h.rand) if (streu(x, z, 31) < .4){ const l = 1 + Math.floor(streu(z, x, 32) * 3); for (let i = 0; i < l; i++) kasten(r, x, h.unten(x, z) - (i + 1) * .7, z, .34 - i * .08, .7, .34 - i * .08, "moos"); }
    const kante = Math.max(...nass.filter(([x]) => x === 2 || x === 3).map(([, z]) => z));
    return { h, fall: { art: "wasser", flaechen: nass, y: -.14, x: [2, 3], z: kante, lang: 15 } };
  } },
  wueste: { R: 7, hoch: 12, bau(r, R){
    const h = fels(r, R, 2, { hoehe: (x, z) => z < -4 || x < -4 ? 1 : 0, oben: "sand", drunter: "sandstein", stein: "stein", tief: "tiefe", erze: ["gold", "kupfer", "redstone", "gold", "lapis"], ader: "glowstone", spitz: 1.1 });
    // Tempel mit zwei Türmen
    block(r, [-3, 0, -4], [3, 0, 1], "sandstein"); block(r, [-2, 1, -3], [2, 3, 0], (x, y, z) => Math.abs(x) === 2 || z === -3 || z === 0 ? "sandstein" : null); block(r, [-2, 4, -3], [2, 4, 0], "sandstein"); block(r, [-1, 5, -2], [1, 5, -1], "sandstein"); r.setze(0, 6, -1, "gold"); r.setze(0, 6, -2, "gold");
    for (const x of [-3, 3]){ block(r, [x, 1, -1], [x, 5, 0], "sandstein"); r.setze(x, 6, 0, "sandstein"); r.setze(x, 6, -1, "sandstein"); kasten(r, x, 7, -.5, .6, .5, 1.4, "gold"); r.setze(x, 4, 0, "gold"); }
    for (let y = 1; y < 3; y++){ r.nimm(0, y, 0); } r.setze(0, 1, -2, "glowstone"); r.setze(0, 2, -2, "glowstone"); r.setze(-1, 2, -1, "shroomlight"); r.setze(1, 2, -1, "shroomlight"); r.setze(0, 3, 0, "gold");
    for (const x of [-1, 1]){ r.nimm(x, 2, 0); r.setze(x, 2, 0, "glas"); } for (const x of [-1.6, 1.6]){ kasten(r, x, 0, 2, .7, .9, .7, "sandstein"); r.pflanze(x, .9, 2, "feuer", { gross: [.8, .9], wehen: 0 }); r.setze(Math.round(x), 1, 2, "laternenlicht"); }
    kasten(r, 0, 0, 2, 1.6, .5, 1, "sandstein"); kasten(r, 0, 0, 3, 1.6, .25, 1, "sandstein");
    const kaktus = (x, z, n, arm) => { const y = h(x, z); if (y === null) return; for (let i = 0; i < n; i++) kasten(r, x, y + i, z, .86, 1, .86, "kaktus"); if (arm){ kasten(r, x + arm * .8, y + 1.1, z, .75, .6, .6, "kaktus"); kasten(r, x + arm * 1, y + 1.6, z, .6, 1.1, .6, "kaktus"); } r.pflanze(x, y + n, z, "kaktusbluete", { gross: [.7, .7], wehen: 0 }); };
    kaktus(5, 1, 4, -1); kaktus(-5, 0, 3, 1); kaktus(-3, 4, 2); kaktus(3, -5, 3); kaktus(1, 5, 2, 0);
    for (const [x, z] of h.alle){ const y = h(x, z); if (r.was(x, y, z) || r.was(x, y - 1, z) !== "sand") continue; const n = streu(x, z, 51); if (n < .1) r.pflanze(x, y, z, "toter-busch", { wehen: .3 }); else if (glatt(x * .6, z * .6, 8) > .6) kasten(r, x, y, z, 1, .2, 1, "sand"); }
    laterne(r, 4, 0, 3, { hoch: 1, holz: "bretter" });
    for (const [x, z] of h.alle) if (streu(x, z, 61) < .3){ let y = h.unten(x, z), g = .8; for (let i = 0; i < 3; i++, g *= .65){ y -= .8; kasten(r, x, y, z, g, .8, g, i ? "tiefe" : "stein"); } }
    return { h, fall: { art: "sand", y: 0, x: [-2, -2], z: Math.max(...h.alle.filter(([x]) => x === -2).map(([, z]) => z)), lang: 9 } };
  } },
  nether: { R: 7, hoch: 13, bau(r, R){
    const see = (x, z) => Math.hypot(x - 1.6, z - 2.2) < 2.5 || x > 0 && x < 3 && z > 2, h = fels(r, R, 4, { hoehe: (x, z) => see(x, z) ? 0 : z < -2 ? 1 + (x < -3) : 0, oben: "karmesin", drunter: "netherrack", stein: (x, y, z) => glatt(x * .45, y * .45 + 30, z * .45) > .56 ? "schwarzstein" : streu(x, y, z) < .06 ? "magma" : "netherrack", breit: .045, tief: "schwarzstein", erze: ["quarz", "nethergold", "magma", "nethergold"], ader: "lava", spitz: 1.1 });
    const nass = h.alle.filter(([x, z]) => see(x, z)); for (const [x, z] of nass) r.setze(x, -1, z, "lava");
    for (const [x, z] of h.alle) if (!see(x, z) && Math.hypot(x - 1.6, z - 2.2) < 3.7) r.setze(x, h(x, z) - 1, z, streu(x, z, 3) < .5 ? "magma" : "schwarzstein");
    // Riesenpilze
    const pilz = (x, z, n, w) => { const y = h(x, z); if (y === null) return; for (let i = 0; i < n; i++) r.setze(x, y + i, z, "karmesinstamm"); for (let i = 0; i < 4; i++){ const q = i === 3 ? w - 2 : i === 2 ? w - 1 : w; for (let a = -q; a <= q; a++) for (let b = -q; b <= q; b++){ const l = Math.max(Math.abs(a), Math.abs(b)), ecke = Math.abs(a) === q && Math.abs(b) === q; if (ecke || i < 2 && (l < w || i === 0 && streu(x + a, z + b, 7) < .5)) continue; r.setze(x + a, y + n - 2 + i, z + b, streu(x + a, i, z + b) < .13 ? "shroomlight" : "netherwarzen"); } }
      for (let a = -w; a <= w; a++) for (let b = -w; b <= w; b++) if (streu(x + a, z + b, 71) < .3 && !(a === 0 && b === 0) && Math.max(Math.abs(a), Math.abs(b)) < w) for (let i = 0; i < 1 + streu(a, b, 2) * 2; i++) r.pflanze(x + a, y + n - 1 - i, z + b, "trauerranken", { wehen: .5 }); };
    pilz(-3, -2, 7, 3); pilz(4, -3, 4, 2); r.setze(4, 2, -2, "shroomlight");
    for (const [x, z, n] of [[5, 1, 3], [6, 0, 2], [5, 0, 5], [-5, 3, 2], [-4, 4, 3]]) if (h(x, z) !== null) block(r, [x, h(x, z), z], [x, h(x, z) + n - 1, z], "basalt");
    for (const [x, z] of h.alle){ const y = h(x, z); if (see(x, z) || r.was(x, y, z) || r.was(x, y - 1, z) !== "karmesin") continue; const n = streu(x, z, 81); if (n < .5) r.pflanze(x, y, z, n < .07 ? "karmesinpilz" : n < .36 ? "karmesinwurzeln" : "nethersprossen", { wehen: .4 }); }
    for (const [x, z] of [[-1, 0], [3, -1]]) if (h(x, z) !== null){ r.setze(x, h(x, z) - 1, z, "netherrack"); r.pflanze(x, h(x, z), z, "feuer", { wehen: 0 }); r.setze(x, h(x, z), z, "glutlicht"); }
    for (const [x, z] of h.rand) if (streu(x, z, 85) < .6){ const n = 1 + Math.floor(streu(z, x, 86) * 4), w = Math.hypot(x, z); for (let i = 0; i < n; i++) r.pflanze(x * (1 + .62 / w), -1.2 - i, z * (1 + .62 / w), "trauerranken", { wehen: .4 }); }
    // Glowstone-Trauben unter der Insel
    for (const [x, z, n] of [[-3, 1, 3], [2, -2, 3], [-1, -4, 2], [-5, -1, 2]]){ const y = h.unten(x, z); if (y !== null) kugel(r, [x, y - .6, z], [1.3, n * .6, 1.3], "glowstone", .7); }
    const kante = Math.max(...nass.filter(([x]) => x === 1 || x === 2).map(([, z]) => z)); for (let y = -2; y > -10; y -= 3) for (const x of [1]) if (!r.was(x, y, kante + 1)) r.setze(x, y, kante + 1, "glutlicht");
    return { h, fall: { art: "lava", y: 0, x: [1, 2], z: kante, lang: 14 } };
  } },
  ende: { R: 7, hoch: 17, bau(r, R){
    const h = fels(r, R, 5, { hoehe: (x, z) => x > 2 && z < 0 ? 1 : 0, oben: "endstein", drunter: "endstein", stein: "endstein", tief: "obsidian", erze: ["amethyst", "obsidian", "purpur"], ader: "amethyst", spitz: 1.15 });
    // Turm aus Purpur
    block(r, [-3, 0, -3], [1, 9, 1], (x, y, z) => { const a = Math.abs(x + 1), b = Math.abs(z + 1), ecke = a === 2 && b === 2, wand = a === 2 || b === 2; return ecke ? "purpur" : !wand ? null : y % 4 === 3 ? "endziegel" : "purpur"; });
    block(r, [-4, 10, -4], [2, 10, 2], (x, y, z) => Math.abs(x + 1) === 3 && Math.abs(z + 1) === 3 ? null : "purpur"); for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (Math.max(Math.abs(a), Math.abs(b)) === 3 && (a + b) % 2 === 0 && !(Math.abs(a) === 3 && Math.abs(b) === 3)) r.setze(a - 1, 11, b - 1, "purpur");
    for (const y of [1, 5]) for (const [x, z] of [[-1, 1], [1, -1], [-3, -1], [-1, -3]]) for (let i = 0; i < 2; i++){ r.nimm(x, y + i, z); r.setze(x, y + i, z, "glas"); r.setze(-1, y + i, -1, "shroomlight"); }
    block(r, [-2, 11, -2], [0, 13, 0], (x, y, z) => Math.abs(x + 1) + Math.abs(z + 1) <= 13 - y ? y === 13 ? "endziegel" : "purpur" : null); const stab = (x, y, z) => { r.pflanze(x, y, z, "endstab", { wehen: 0 }); const a = Math.round(x), b = Math.round(z); if (!r.was(a, y, b)) r.setze(a, y, b, "laternenlicht"); };
    stab(-1, 14, -1);
    for (const [x, z] of [[-3.4, 2.4], [1.4, 2.4], [2.4, -3.4]]) stab(Math.round(x), 0, Math.round(z));
    // Chorus: verzweigte Äste mit Blüten
    const ast = (x, y, z, n, k) => { for (let i = 0; i < n; i++) kasten(r, x, y + i, z, .62, 1.02, .62, "chorus"); y += n; kasten(r, x, y, z, .8, .7, .8, "chorus"); let ab = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (k && streu(x + a * 3 + k, y, z + b * 5) < .62){ ab++; kasten(r, x + a * .75, y + .05, z + b * .75, a ? .8 : .56, .56, b ? .8 : .56, "chorus"); ast(x + a * 1.15, y + .1, z + b * 1.15, 1 + Math.floor(streu(x + a, y, z + b) * 2), k - 1); } if (!ab) kasten(r, x, y + .6, z, .86, .8, .86, "chorusbluete"); };
    if (h(4, 1) !== null) ast(4, h(4, 1), 1, 3, 2); if (h(-5, 1) !== null) ast(-5, h(-5, 1), 1, 2, 1); if (h(1, 4) !== null) ast(1, h(1, 4), 4, 1, 1);
    // Obsidian mit Amethyst
    for (const [x, z, n] of [[4, -3, 5], [5, -3, 3], [4, -4, 2], [-5, -2, 2]]) if (h(x, z) !== null) block(r, [x, h(x, z), z], [x, h(x, z) + n - 1, z], "obsidian");
    const kristall = (x, y, z, g = 1) => { r.pflanze(x, y, z, "amethystkristall", { gross: [g, g], wehen: 0 }); const a = Math.round(x), b = Math.round(y), c = Math.round(z); if (!r.was(a, b, c)) r.setze(a, b, c, "kristalllicht"); };
    for (const [x, z, g] of [[2, 3, 1.4], [3, 3, 1], [2, 4, .9], [-2, 4, 1.3], [-3, 4, .9], [5, -1, 1.3], [-5, -1, 1]]) if (h(x, z) !== null){ r.setze(x, h(x, z) - 1, z, "amethyst"); kristall(x, h(x, z), z, g); } if (h(4, -3) !== null) kristall(4, h(4, -3) + 5, -3, 1.5);
    for (const [x, z] of h.alle) if (streu(x, z, 91) < .3){ let y = h.unten(x, z), g = .8; for (let i = 0; i < 3; i++, g *= .68){ y -= .9; kasten(r, x, y, z, g, .9, g, streu(x, z, 4) < .4 ? "amethyst" : "obsidian"); } if (streu(x, z, 4) < .4) r.setze(x, Math.round(y + 1), z, "kristalllicht"); }
    return { h };
  } }
};
const TON = { schnee: [.72, .75, .82], wiese: [.84, .76, .74], wueste: [.86, .8, .74], nether: [.8, .8, .85], ende: [.86, .84, .92] };
const LOSE = { schnee: ["schneegras", "stein", "packeis", "blaueis", "tiefe", "seelaterne"], wiese: ["gras", "stein", "erde", "tiefe", "t-gold", "glowstone"], wueste: ["sand", "sandstein", "stein", "t-gold", "tiefe", "sandstein"], nether: ["netherrack", "schwarzstein", "karmesin", "magma", "glowstone", "basalt"], ende: ["endstein", "obsidian", "purpur", "amethyst", "endstein", "amethyst"] };
// Lose Brocken um die Insel, die großen zuerst. Jeder dreht sich langsam um sich selbst
function brocken({ art, ort, dreh }, R, k){
  const c = Math.cos(dreh), d = Math.sin(dreh), imWeg = m => Math.hypot(ort[0] + c * m[0] + d * m[2], ort[2] - d * m[0] + c * m[2]) < 4.4;      // die Sturzbahn bleibt frei
  const s = sammle(true), namen = LOSE[art], GROSSE = 15, ALLE = 64;
  const wuerfel = (m, o, g, name, los) => WUERFEL.forEach(([n, u, w], i) => { for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) s.ecke(punktAuf(n, u, w, a * g / 2, b * g / 2, g / 2).map((x, j) => x + m[j] + o[j]), n, (a + 1) / 2 * Math.min(1, g), (1 - b) / 2 * Math.min(1, g), KACHEL[SEITEN[name]?.[i === 4 ? 0 : i === 5 ? 2 : 1] ?? name], 1, .9, 0, [0, 0, 0], los, m); s.viereck(); });
  for (let i = 0; i < ALLE; i++){
    const gr = i < GROSSE, w = streu(i, k, 1) * 2 * PI, q = R * (gr ? 1.02 + .42 * streu(i, k, 2) : .75 + .9 * streu(i, k, 2)), y = gr ? misch(-R * 1.5, 1.5, streu(i, k, 3)) : misch(-R * 2, 3, streu(i, k, 3)), m = [Math.cos(w) * q, y, Math.sin(w) * q], los = streu(i, k, 4), name = namen[Math.floor(streu(i, k, 5) * namen.length)], g = gr ? .45 + .75 * streu(i, k, 6) ** 2 : .08 + .2 * streu(i, k, 6) ** 2;
    if (imWeg(m)) continue; wuerfel(m, [0, 0, 0], g, name, los); if (gr && g > .55) for (let j = 0; j < 3; j++) if (streu(i, j, k + 7) < .6) wuerfel(m, [j === 0 ? g : 0, j === 1 ? -g * .8 : 0, j === 2 ? g : 0].map(x => x * (streu(j, i, k) < .5 ? -.8 : .8)), g * .8, streu(i, j, 9) < .6 ? name : namen[1], los);
  }
  return s.form();
}
const LOSE_VERTEX = `${BLOCK_VERTEX}void form(inout vec3 o, inout vec3 n){ bloecke(o); vec3 e = o - mitte.xyz, c = normalize(vec3(sin(mitte.w * 40.), .6, cos(mitte.w * 70.))); float a = uZeit * (.12 + .3 * fract(mitte.w * 7.)) * (fract(mitte.w * 13.) < .5 ? -1. : 1.) + mitte.w * 20.;
  o = mitte.xyz + e * cos(a) + cross(c, e) * sin(a) + c * dot(c, e) * (1. - cos(a)); n = n * cos(a) + cross(c, n) * sin(a) + c * dot(c, n) * (1. - cos(a)); o.y += sin(uZeit * .5 + mitte.w * 30.) * .22; }`;

// ---------- Was über den Rand fließt: Wasser, Lava, Sand ----------
// extra: Weg seit der Kante in Blöcken, quer in Blöcken, ganze Länge, wie weit außen
function fallForm({ flaechen = [], x: [x0, x1], y, z, lang }){
  const h = new Haufen(), oben = [0, 1, 0]; for (const [x, q] of flaechen) h.flaeche([[x - .5, y, q + .5], [x + .5, y, q + .5], [x + .5, y, q - .5], [x - .5, y, q - .5]], oben, [[0, 0], [0, 0], [0, 0], [0, 0]], [[-1, x, lang, 0], [-1, x + 1, lang, 0], [-2, x + 1, lang, 0], [-2, x, lang, 0]]);
  const a = x0 - .48, b = x1 + .48, v = z + .5, d = .42, w = b - a, r = [[0, 0], [0, 0], [0, 0], [0, 0]];
  h.flaeche([[a, y, v + d], [b, y, v + d], [b, y, v], [a, y, v]], oben, r, [[0, 0, lang, 0], [0, w, lang, 0], [-.4, w, lang, 0], [-.4, 0, lang, 0]]);
  for (let i = 0; i < lang; i++){ const o = y - i, u = o - 1, e = (q0, q1) => [[i + 1, q0, lang, 0], [i + 1, q1, lang, 0], [i, q1, lang, 0], [i, q0, lang, 0]], s = t => .035 * t;      // wird nach unten etwas breiter
    const A = a - s(i), B = b + s(i), A1 = a - s(i + 1), B1 = b + s(i + 1), D = v + d + s(i), D1 = v + d + s(i + 1);
    h.flaeche([[A1, u, D1], [B1, u, D1], [B, o, D], [A, o, D]], [0, 0, 1], r, e(0, w)); h.flaeche([[B1, u, v], [A1, u, v], [A, o, v], [B, o, v]], [0, 0, -1], r, e(w, 0));
    h.flaeche([[B1, u, D1], [B1, u, v], [B, o, v], [B, o, D]], [1, 0, 0], r, e(w, w + d)); h.flaeche([[A1, u, v], [A1, u, D1], [A, o, D], [A, o, v]], [-1, 0, 0], r, e(-d, 0)); }
  return h.form();
}
const FALL_VERTEX = "out vec3 vWeg; void form(inout vec3 o, inout vec3 n){ vWeg = extra.xyz; float t = max(extra.x, 0.); o.z += t * .02 * sin(t * .5); }";
const FALL_STOFF = `in vec3 vWeg; uniform vec3 uHellste, uDunkel, uSchein; uniform float uTempo, uDicht;
void stoff(inout Stoff s){
  float weg = vWeg.x, t = clamp(weg / vWeg.z, 0., 1.), lauf = uZeit * uTempo; vec2 p = vec2(vWeg.y, weg - lauf * (weg < 0. ? .25 : 1.)), z = floor(p * 16. * vec2(1., .5)), g = floor(p * vec2(4., 1.1) + 7.);
  float strahn = zufall(vec2(floor(vWeg.y * 8.), 3.)), a = zufall(z), b = zufall(g), schaum = smoothstep(.55, 1., .45 * b + .35 * strahn + .4 * a), bleibt = step(pow(t, 1.35) * 1.12, .62 * zufall(floor(p * vec2(8., 2.2)) + 3.) + .2 * a + .28 * strahn);
  if (weg < 0.){ vec2 w = vOrt.xz * 1.3; float k = rausch(vec3(w * 1.6, uZeit * .5)) - .5, l = rausch(vec3(w.yx * 1.6 + 9., uZeit * .45)) - .5; s.normale = normalize(vec3(k * .3, 1., l * .3)); s.farbe = mix(uDunkel, uHellste, .12); s.rau = .06; s.deck = uDicht * .82; float glitzer = smoothstep(.62, .8, rausch(vec3(floor(vOrt.xz * 16.) / 5., uZeit * .35))); s.leuchten = uSchein * (.6 + .5 * a + 3. * glitzer); return; }
  s.farbe = mix(uDunkel, uHellste, clamp(schaum * .9 + t * .55, 0., 1.)); s.rau = .3; s.deck = bleibt * mix(uDicht, .8, max(t, schaum)); s.durch = .5; s.leuchten = uSchein * (.14 + 1.9 * schaum * schaum) * (1. - t * .4); s.normale = normalize(s.normale + vec3(a - .5, 0., b - .5) * .4);
}`;
// Tropfen: fallen von der Kante oder lösen sich unterwegs, werden kleiner und verschwinden
function tropfenForm({ x: [x0, x1], y, z, lang }, zahl){
  const h = new Haufen(), n0 = [[0, 0], [0, 0], [0, 0], [0, 0]];
  for (let i = 0; i < zahl; i++){ const t = streu(i, 1, 5), m = [misch(x0 - .8, x1 + .8, streu(i, 2, 5)), y - lang * (.12 + .75 * streu(i, 3, 5)), z + .75 + (streu(i, 4, 5) - .4) * 1.1, t], g = .09 + .15 * streu(i, 5, 5) ** 2; for (const [n, u, w] of WUERFEL) h.flaeche([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => punktAuf(n, u, w, a * g / 2, b * g / 2, g / 2).map((q, j) => q + m[j])), n, n0, [streu(i, 6, 5), streu(i, 7, 5), 0, 0], m); }
  return h.form();
}
const TROPFEN_VERTEX = "uniform float uSchwer; out float vAlt; void form(inout vec3 o, inout vec3 n){ float t = fract(mitte.w + uZeit * (.22 + .1 * extra.x)); vec3 e = o - mitte.xyz; vAlt = t; o = mitte.xyz + e * (1. - t * t) * smoothstep(0., .12, t) + vec3((extra.y - .5) * 2.6 * t, -(1.2 * t + 7. * t * t) * uSchwer, (extra.x - .3) * 1.8 * t); }";
const TROPFEN_STOFF = "in float vAlt; uniform vec3 uHellste, uSchein; void stoff(inout Stoff s){ s.farbe = uHellste; s.rau = .2; s.leuchten = uSchein * (1.6 - 1.2 * vAlt) + uHellste * .02; }";
const FLUSS = {
  wasser: { uHellste: [.72, .92, 1], uDunkel: [.03, .26, .4], uSchein: [.02, .11, .15], uTempo: 4.2, uDicht: .86, uSchwer: 1 },
  lava: { uHellste: [1, .5, .12], uDunkel: [.5, .07, .01], uSchein: [1.9, .36, .035], uTempo: 1.1, uDicht: 1, uSchwer: .8 },
  rauch: { uHellste: [.3, .31, .36], uDunkel: [0, 0, 0], uSchein: [0, 0, 0], uSchwer: -.32 },
  sand: { uHellste: [.72, .48, .27], uDunkel: [.5, .3, .15], uSchein: [0, 0, 0], uTempo: 3, uDicht: .9, uSchwer: .8 }
};

// Welt, Ort (Oberkante der Insel), schmal: Ort am Handy hochkant, Drehung. Der Skin schwebt bei x = z = 0, die Kamera davor auf der Seite +z
export const LAGE = [
  { art: "schnee", ort: [7.8, 634.6, -9.6], dreh: -.5 },
  { art: "wiese", ort: [-8.6, 632.8, -14.4], dreh: .45 },
  { art: "wueste", ort: [18, 649, -45], dreh: -.35 },
  { art: "nether", ort: [-32, 656.5, -24.5], schmal: [-9.6, 680, -68], dreh: .75 },
  { art: "ende", ort: [-24, 656, -36], dreh: .6 }
];
export function baueWelten(motor, kacheln){
  const vertex = BLOCK_VERTEX + "void form(inout vec3 o, inout vec3 n){ bloecke(o); }", stoff = BLOCK_STOFF + "uniform float uGlimmen; void stoff(inout Stoff s){ block(s); float l = max(s.warm.r, max(s.warm.g, s.warm.b)); s.warm *= uGlimmen * pow(l / 6., 1.25); }";
  // Eine Insel nach der anderen, damit die Seite dabei nicht stehen bleibt
  const inseln = [], reihe = LAGE.map((l, i) => [l, i]).sort(([a], [b]) => (b.art === "wiese") - (a.art === "wiese")); let wecker = 0;
  function baue(){
    const [{ art, ort, schmal, dreh }, i] = reihe.shift(), { R, hoch, bau } = BAU[art], r = raum([-R - 2, -Math.ceil(R * 2.9), -R - 2], [R + 2, hoch + 2, R + 2]), { fall, rauch } = bau(r, R), netze = [];
    const werte = { ...kacheln, uTon: [...TON[art], 1], uGlimmen: art === "nether" ? .62 : .95, uWehen: 0 }, f = r.netze({ nur: (x, y, z) => !UNSICHTBAR.has(r.was(x, y, z)) });
    const dazu = (o, eigene) => { const n = motor.netz({ sichtbar: false, ...o, werte: { ...eigene, uLichtOben: [0, 0, 0], uLichtUnten: [0, 0, 0] } }); netze.push(n); return n; };
    dazu({ form: f.fest, vertex, stoff }, werte); if (f.loch.index.length) dazu({ form: f.loch, vertex, stoff, loch: true, doppelt: true }, werte);
    const lose = dazu({ form: brocken({ art, ort, dreh }, R, i), vertex: LOSE_VERTEX, stoff }, werte); lose.voll = lose.zahl;
    const tropfen = (o, w, zahl) => { const t = dazu({ form: tropfenForm(o, zahl), vertex: TROPFEN_VERTEX, stoff: TROPFEN_STOFF, schatten: false }, w); t.voll = t.zahl; };
    if (fall){ const w = FLUSS[fall.art]; if (fall.art !== "sand") dazu({ form: fallForm(fall), vertex: FALL_VERTEX, stoff: FALL_STOFF, spaet: true, schatten: false }, w); tropfen(fall, w, fall.art === "sand" ? 90 : 150); }
    if (rauch) tropfen(rauch, FLUSS.rauch, 26);
    inseln.push({ art, ort, schmal: schmal || ort, dreh, R, netze, i });
  }
  baue(); const weiter = () => { if (reihe.length){ baue(); wecker = setTimeout(weiter, 60); } }; wecker = setTimeout(weiter, 400);
  return {
    inseln,
    bild(s, blick){
      const da = s.all * weich(420, 260, Math.abs(s.y - 642)); if (da > 0) while (reihe.length) baue();
      for (const { ort: quer, schmal, dreh, R, netze, i } of inseln){
        const t = s.zeit, ort = s.seiten < 1 ? schmal : quer, m = [ort[0], ort[1] + Math.sin(t * .42 + i * 1.7) * .22, ort[2]], modell = stelle(m, [Math.sin(t * .23 + i) * .008, dreh, Math.cos(t * .27 + i * 2) * .008], Math.max(da, .001));
        const an = da > .001 && inSicht(blick, [m[0], m[1] - 1, m[2]], R * 2.2 * da);
        for (const n of netze){ n.sichtbar = an; n.werte.uModell = modell; if (n.voll) n.zahl = motor.stufeNr ? n.voll : Math.floor(n.voll / 90) * 36; if (an){ n.werte.uLichtOben = s.werte.uLichtOben.map(x => x * .5); n.werte.uLichtUnten = s.werte.uLichtUnten.map(x => x * .5); } }
      }
      if (da > .5) s.schatten = motor.stufeNr ? [{ mitte: s.figur.mitte, r: 8 }, { mitte: [-5, 642, -16], r: 46 }] : [{ mitte: [s.figur.mitte[0] + 2, s.figur.mitte[1] - 2, s.figur.mitte[2] - 6], r: 18 }];
    },
    entferne(){ clearTimeout(wecker); reihe.length = 0; for (const { netze } of inseln) for (const n of netze) n.entferne(); }
  };
}

export function baueInseln(motor, kacheln){
  const links = baueLinks(motor, kacheln), welten = baueWelten(motor, kacheln);
  return { bild(s){ const blick = blickVon(s); links.bild(s, blick); welten.bild(s, blick); }, entferne(){ links.entferne(); welten.entferne(); } };
}
