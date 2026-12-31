// Aufprall, Krater und Schacht: alles im Umkreis von 9 Blöcken um die Stelle, an der der Skin startet und später aufschlägt.
// Vorher liegt hier ganz normaler Boden. Mit s.knall (Sekunden seit dem Aufprall) bricht er auf. Den Flug der Blöcke rechnet der Vertex-Shader.
import { raum, sammle, streu, BLOCK_VERTEX, BLOCK_STOFF, KACHEL } from "/film/bloecke.js";
import { szene } from "/film/drehbuch.js";
import { KNALL } from "/film/ablauf.js";
import * as land from "/film/land.js";

const KRATER = land.KRATER, G = 24, SEE = -61, W = KRATER + 2, { hypot, floor, round, sin, cos, abs, min, max, ceil, PI, atan2 } = Math;
const klemme = (w, a = 0, b = 1) => max(a, min(b, w)), weich = (a, b, w) => { const t = klemme((w - a) / (b - a)); return t * t * (3 - 2 * t); }, misch = (a, b, t) => a + (b - a) * t;
const nr = (x, y, z) => (x + 32) * 65536 + (y + 128) * 256 + z + 32, dreht = w => atan2(sin(w), cos(w));                  // dreht: Winkel zwischen -PI und PI
// Zufall mit weichen Übergängen im Raum, 0 bis 1
function sanft(x, y, z, n = 0){
  const a = floor(x), b = floor(y), c = floor(z), g = t => t * t * (3 - 2 * t), u = g(x - a), v = g(y - b), w = g(z - c), s = (i, j, k) => streu(a + i + n * 71, b + j, c + k), q = k => misch(misch(s(0, 0, k), s(1, 0, k), u), misch(s(0, 1, k), s(1, 1, k), u), v);
  return misch(q(0), q(1), w);
}

// ---------- Form ----------
// So weit ist das Loch: oben breit und ausgefranst, unten ein Schacht mit Simsen
const WEIT = [0, 6.5, 6.25, 5.8, 5.3, 4.9];
const weite = (x, y, z) => (WEIT[-y] ?? 4.75) + (sanft(x / 2.1, y / 2.3, z / 2.1) - .5) * (y > -4 ? 1.7 : 2.5) + (sanft(x / 5, y / 3, z / 5, 3) - .5) * 1.3;
const offen = (x, y, z) => { const r = hypot(x, z); return r < 3.75 || r < 8 && r < weite(x, y, z); };
const LOSE = -3;                                       // so tief bricht der Boden auf

// ---------- Welten ----------
// Kleine Adern: in jedem Feld aus 4x3x4 Blöcken höchstens eine. liste: [Name, von Höhe, bis Höhe, Häufigkeit]
function ader(x, y, z, liste){
  const a = floor(x / 4), b = floor(y / 3), c = floor(z / 4), m = k => floor(streu(a * 3 + k, b, c) * 3);
  if (abs(x - a * 4 - m(1)) + abs(y - b * 3 - m(2)) + abs(z - c * 4 - m(3)) > 1) return "";
  let w = streu(a, b + 90, c); for (const [name, hoch, tief, anteil] of liste) if (y <= hoch && y >= tief){ if (w < anteil) return name; w -= anteil; } return "";
}
const ERZE = [["kohle", -4, -28, .22], ["kupfer", -4, -24, .16], ["eisen", -6, -44, .16], ["smaragd", -10, -60, .05], ["lapis", -20, -60, .1], ["gold", -24, -60, .13], ["redstone", -28, -60, .16], ["diamant", -30, -60, .17]];
function gestein(x, y, z, ab = -25){
  if (y + (sanft(x / 3, 0, z / 3, 5) - .5) * 4 < ab){ const e = ader(x, y, z, ERZE); return e ? "t-" + e : "tiefe"; }
  const f = sanft(x / 3.2, y / 2.4, z / 3.2, 6); return f > .8 ? "kies" : f < .17 ? "erde" : ader(x, y, z, ERZE) || "stein";
}
const fleck = (x, z, n, weit = 4) => sanft(x / weit, 0, z / weit, n), rest = (x, z) => sanft(x / 3, 0, z / 3, 7) * 2.6;
const BLUMEN = ["mohn", "margerite", "kornblume", "loewenzahn", "tulpe", "margerite"], AMETHYST = [["basalt", "amethyst", "seelaterne"], ["amethystkristall", "amethystknospe"]];
// boden: Gestein an dieser Stelle. wuchs: was obendrauf wächst, [Name, wie groß]. log und brett: alte Bauten im Schacht. truemmer: Stoff der kleinen Stücke
const WELTEN = {
  wiese: {
    boden: (x, y, z) => y === -1 ? "gras" : y > -3.2 - rest(x, z) ? "erde" : gestein(x, y, z),
    wuchs(x, z, w){ const b = fleck(x, z, 52, 3.2), g = fleck(x, z, 12, 2.6); return b > .6 && w < .5 ? [BLUMEN[floor(fleck(x, z, 54, 5) * 9) % 6], .95] : w < .1 && g > .5 ? ["hoch", 1] : w < .15 ? ["farn", 1] : w < .34 + g * .62 ? ["gras-kurz", .8 + streu(x, 5, z) * .35] : null; },
    bau: { log: "fichte", brett: "fichtenbretter", lampe: "glowstone" }, truemmer: ["erde", "erde", "stein", "gras", "stein", "erde"],
    schacht(b, a){
      b.flecken(-5, -14, "moos", 5); b.stollen(-13, 1, a.bau); b.balken(-17, 3, a.bau); b.fall(-20, -31, PI + .62); b.knolle(-24, PI - .8, "glowstone"); b.stollen(-29, 3, a.bau); b.geode(-38, PI + .15, ...AMETHYST, [2.6, .9, 5]); b.balken(-42, 1, a.bau); b.fall(-40, -50, PI - 1); b.hoehle(-45, PI + .32, ["t-diamant", "t-redstone", "t-gold"]); b.stollen(-54, 2, a.bau);
    }
  },
  wueste: {
    boden: (x, y, z) => y > -3.4 - rest(x, z) ? "sand" : y > -9 - rest(x, z) * 1.6 ? "sandstein" : gestein(x, y, z),
    wuchs: (x, z, w) => w < .035 + fleck(x, z, 12, 3) * .1 ? ["toter-busch", .75 + streu(x, 5, z) * .4] : null,
    bau: { log: "stamm", brett: "bretter", lampe: "glowstone" }, tempel: { wand: "sandstein", boden: "sandstein", saeule: "sandstein", schmuck: "gold", lampe: "glowstone", feuer: "feuer" }, truemmer: ["sand", "sand", "sandstein", "sand", "sandstein", "stein"],
    schacht(b, a){
      b.stollen(-13, 1, a.bau); b.balken(-17, 3, a.bau); b.fall(-20, -31, PI + .62); b.knolle(-24, PI - .8, "glowstone"); b.stollen(-29, 3, a.bau); b.kammer(-39, 2, a.tempel); b.fall(-41, -51, PI - .95); b.hoehle(-46, PI + .32, ["t-gold", "t-gold", "t-smaragd"]); b.stollen(-55, 2, a.bau);
    }
  },
  schnee: {
    boden: (x, y, z) => { if (y === -1) return "schneegras"; const eis = sanft(x / 3, y / 2.2, z / 3, 8); return eis > .74 && y < -3 ? "blaueis" : eis > .64 && y < -2 ? "packeis" : y > -3.2 - rest(x, z) ? "erde" : gestein(x, y, z); },
    wuchs: (x, z, w) => { const g = fleck(x, z, 12, 2.6); return g > .46 && w < g * .55 ? [w < .08 ? "farn" : "gras-kurz", .5 + streu(x, 5, z) * .4] : null; }, ton: [2, 1.25, 4.3, 1],      // mit Raureif
    bau: { log: "fichte", brett: "fichtenbretter", lampe: "glowstone" }, truemmer: ["erde", "schnee", "stein", "schneegras", "packeis", "erde"],
    schacht(b, a){
      b.flecken(-6, -30, "blaueis", 9); b.stollen(-13, 1, a.bau); b.balken(-17, 3, a.bau); b.fall(-20, -31, PI + .62); b.knolle(-24, PI - .8, "glowstone"); b.stollen(-29, 3, a.bau); b.geode(-38, PI + .15, ["packeis", "blaueis", "seelaterne"], null, [.7, 2.4, 4.2]); b.balken(-42, 1, a.bau); b.fall(-40, -50, PI - 1); b.hoehle(-45, PI + .32, ["blaueis", "t-diamant", "packeis"]); b.stollen(-54, 2, a.bau);
    }
  },
  nether: {
    boden(x, y, z){
      if (y === -1) return fleck(x, z, 14, 5) > .56 ? "wirr" : "karmesin"; const e = ader(x, y, z, [["nethergold", -3, -60, .3], ["quarz", -3, -60, .3]]), f = sanft(x / 3.4, y / 3.2, z / 3.4, 6), t = y + (sanft(x / 3, 0, z / 3, 5) - .5) * 6;
      return t > -16 ? f > .76 ? "schwarzstein" : e || "netherrack" : t > -34 ? f > .6 ? "netherrack" : f < .3 ? "basalt" : e === "quarz" ? "nethergold" : e || "schwarzstein" : f > .66 ? "schwarzstein" : f < .28 ? "seelensand" : "basalt";
    },
    wuchs(x, z, w){ const wirr = land.obenBei?.("nether", x, z) === "wirr" || WELTEN.nether.boden(x, -1, z) === "wirr", g = fleck(x, z, 12, 2.6); return w < .05 ? [wirr ? "wirrpilz" : "karmesinpilz", .95] : w < .22 + g * .6 ? [wirr ? w < .3 ? "nethersprossen" : "wirrwurzeln" : "karmesinwurzeln", .75 + streu(x, 5, z) * .35] : null; },
    bau: { log: "karmesinstamm", brett: "netherziegel", lampe: "shroomlight" }, tempel: { wand: "netherziegel", boden: "netherziegel", saeule: "netherziegel", schmuck: "magma", lampe: "glowstone", feuer: "seelenfeuer" }, truemmer: ["netherrack", "netherrack", "karmesin", "netherrack", "schwarzstein", "netherrack"], warm: [2, .75, .2], tiefTon: [.5, .72, .85],      // Netherrack ist unten dunkler, sonst geht ein roter Skin davor unter
   
    schacht(b, a){
      b.flecken(-4, -10, "magma", 5); b.fall(-7, -15, PI - .7, 1); b.knolle(-12, 1.9, "glowstone"); b.balken(-17, 3, a.bau); b.fall(-20, -31, PI + .62); b.knolle(-25, PI - .85, "glowstone"); b.stollen(-29, 3, a.bau); b.kammer(-39, 2, a.tempel); b.fall(-38, -52, PI - .95); b.hoehle(-46, PI + .32, ["nethergold", "quarz", "magma"]); b.knolle(-54, PI, "shroomlight"); b.ranken(-5, -45, "trauerranken", 60);
    }
  },
  ende: {
    boden(x, y, z){ if (y === -1) return "endstein"; const f = sanft(x / 3.2, y / 3, z / 3.2, 6), t = y + (sanft(x / 3, 0, z / 3, 5) - .5) * 6; return f > .77 ? "obsidian" : t > -18 ? "endstein" : t > -36 ? f < .42 ? "purpur" : "endstein" : f < .22 ? "purpur" : f < .52 ? "obsidian" : "endstein"; },
    wuchs: (x, z, w) => { const g = fleck(x, z, 12, 2.6); return w < .03 ? ["amethystknospe", .8] : g > .52 && w < .45 ? ["nethersprossen", .7 + streu(x, 5, z) * .4] : null; },
    bau: { log: "purpur", brett: "endziegel", lampe: "seelaterne", laterne: "endstab" }, tempel: { wand: "purpur", boden: "endziegel", saeule: "purpur", schmuck: "chorusbluete", lampe: "seelaterne", feuer: "amethystkristall" }, truemmer: ["endstein", "endstein", "obsidian", "endstein", "purpur", "endstein"], glut: [[.7, .06, 2.4], [3.2, 1.1, 7.5]], warm: [1.3, .8, 1.7], warmTon: [1.5, .8, 1.45],
    schacht(b, a){
      b.flecken(-5, -24, "amethyst", 7); b.stollen(-13, 1, a.bau); b.balken(-17, 3, a.bau); b.knolle(-22, PI + .6, "seelaterne", 8, [.8, 1.3, 1.6]); b.geode(-28, PI - .8, ...AMETHYST, [2.4, .8, 4.8]); b.stollen(-31, 3, a.bau); b.kammer(-39, 2, a.tempel); b.geode(-46, PI + .3, ...AMETHYST, [2.4, .8, 4.8]); b.fall(-44, -53, PI - .85); b.stollen(-55, 2, a.bau);
    }
  }
};

// ---------- Wo ist die Kamera? ----------
const wege = (von, bis) => Array.from({ length: 17 }, (_, i) => { const s = szene(misch(von, bis, i / 16), 0, {}); return { ort: s.kamera.ort, wo: s.figur.mitte, y: s.y }; });
// Darf hier etwas wachsen, das so hoch ist? Nicht durch den Skin, nicht direkt vor der Kamera, und von seinen Beinen bleibt etwas zu sehen
const platz = weg => (x, z, hoch) => weg.every(({ ort: [a, y, b], wo: [c, , d] }) => {
  if (hypot(x - c, z - d) < .8 || hypot(x - a, z - b) < 1.7 && hoch > y - .14) return false;
  const l = hypot(c - a, d - b), t = klemme(((x - a) * (c - a) + (z - b) * (d - b)) / l / l); return hypot(x - a - (c - a) * t, z - b - (d - b) * t) > .62 || hoch < y - .06 - t * .42;
});

// ---------- Pflanzen: zwei gekreuzte Flächen, hohe bestehen aus zwei Stücken ----------
function pflanzen(liste, mitMitte){
  const s = sammle(mitMitte), teil = (x, y, z, n, b, h, w0, w1, m) => { const d = streu(x, 3, z) * .5 - .25; for (const k of [PI / 4 + d, -PI / 4 + d]){ const c = cos(k) * b * .68, e = sin(k) * b * .68;
    for (const [q, u, v] of [[-1, 0, 1], [1, 1, 1], [1, 1, 0], [-1, 0, 0]]) s.ecke([x + c * q, y + (1 - v) * h, z + e * q], [0, 1, 0], u, v, KACHEL[n], v && !w0 ? .55 : 1, 1, v ? w0 : w1, [0, 0, 0], 0, m); s.viereck(); } };
  for (const { x, y = 0, z, name, gross, hoch } of liste){
    const a = x + (streu(x, 1, z) - .5) * .42, c = z + (streu(x, 2, z) - .5) * .42, m = [x, -.5, z];
    if (name === "hoch"){ teil(a, y, c, "gras-unten", 1, 1, 0, .6, m); teil(a, y + 1, c, "gras-oben", 1, 1, .6, 1, m); } else teil(a, y, c, name, gross, hoch ?? gross, 0, .8, m);
  }
  return s.form();
}

// ---------- Shader ----------
// extra: Tempo (xyz), wann es losgeht. knochen: Flugdauer, Drehung (+ um x, - um z), Drehung um die Hochachse, Art
// Art 0 fliegt und bleibt liegen, 1 fliegt weit weg oder in den Schacht, 3 klappt am Rand hoch, 4 fällt mit dem Skin nach unten
const LAVA = `#define LAVA ${KACHEL.lava}.\n`, FEST_V = LAVA + BLOCK_VERTEX + `out vec3 vRuhe, vRuheN; out vec2 vHeiss;
void ruhe(inout vec3 o, vec3 n){ bloecke(o); vRuhe = o; vRuheN = n; vHeiss = vec2(0.); if (vKachel == LAVA){ vKachel += floor(mod(uZeit * 5., 8.)); if (abs(n.y) < .5) vUv.y -= fract(uZeit * .6); } }
`, STILL = FEST_V + "void form(inout vec3 o, inout vec3 n){ ruhe(o, n); }", FLUG = FEST_V + `uniform float uKnall, uFuss; uniform vec3 uFigur;
mat3 drehe(vec3 a, float w){ float c = cos(w), s = sin(w), t = 1. - c; return mat3(t * a.x * a.x + c, t * a.x * a.y + s * a.z, t * a.x * a.z - s * a.y, t * a.x * a.y - s * a.z, t * a.y * a.y + c, t * a.y * a.z + s * a.x, t * a.x * a.z + s * a.y, t * a.y * a.z - s * a.x, t * a.z * a.z + c); }
void form(inout vec3 o, inout vec3 n){
  ruhe(o, n); float t = max(uKnall - extra.w, 0.), T = knochen.x, art = knochen.w, los = smoothstep(0., .09, t); vec3 m = mitte.xyz, von = o - m; mat3 d = mat3(1.);
  if (art > 3.5){                                      // zuerst die Scholle unter seinen Füßen, dann einzelne Blöcke um ihn herum
    float k = smoothstep(.6, 7., -uFuss), z = extra.w; los = smoothstep(.05, .2, uKnall); d = drehe(normalize(extra.xyz + .01), k * (knochen.y + uFuss * .05 * knochen.z) + k * sin(uZeit * .5 + z * 40.) * .15);
    float w = extra.x + uFigur.z; m = mix(m, vec3(uFigur.x + sin(w) * extra.z, m.y + extra.y - fract(-uFuss * .021 * knochen.z + z) * 5. * smoothstep(5., 12., -uFuss), uFigur.y + cos(w) * extra.z), k); m.y += uFuss; o = m + d * von * mix(1., knochen.x, k) * smoothstep(-52., -44., uFuss); t = 1.;
  } else if (art > 2.5){                               // Rand klappt nach außen hoch und federt nach
    d = drehe(extra.xyz, knochen.y * (1. - exp(-t * 7.) * cos(t * 15.))); o = m + d * von + vec3(0., knochen.x * los, 0.);
  } else {
    float a = min(t, T), hoch = .2 * (${G}. * T - extra.y), weit = 2. * hoch / ${G}., b = art < .5 ? clamp(t - T, 0., weit) : 0., fort = .86 * a / T + .14 * b / max(weit, .01);
    m += extra.xyz * a + vec3(extra.x * .25 * b, hoch * b - ${G / 2}. * (a * a + b * b), extra.z * .25 * b); d = drehe(vec3(0., 1., 0.), knochen.z * fort) * drehe(knochen.y > 0. ? vec3(1., 0., 0.) : vec3(0., 0., 1.), knochen.y * fort);
    o = m + d * von * (art > .5 ? step(t, T) : 1.);
  }
  n = d * n; vHeiss = vec2(exp(-t * 1.3), 1.) * los;
  // Wer aus dem Boden kommt, sieht auf allen Seiten den Himmel
  vDaten.y = mix(vDaten.y, .92, los); vDaten.x = mix(vDaten.x, mix(.6 + .4 * smoothstep(0., .7, o.y), 1., max(n.y, 0.)), los);
}`;
const STOFF = LAVA + BLOCK_STOFF + `in vec3 vRuhe, vRuheN; in vec2 vHeiss; uniform float uKnall, uGlut, uGlueht; uniform vec3 uGlutA, uGlutB, uWarmTon, uTiefTon;
vec3 glut(float h){ return h * h * mix(uGlutA, uGlutB, h); }
// Risse laufen von der Mitte nach außen. zahl: wie viele, lang: wie weit
float riss(vec2 q, float zahl, float lang, float saat){
  float r = length(q), w = atan(q.x, q.y) / 6.2832 * zahl + (rausch(vec3(q * .8, saat)) - .5) * 1.5 + (rausch(vec3(q * 2.7, saat)) - .5) * .5, z = zufall(vec2(mod(floor(w) + zahl, zahl), saat)), ende = lang * (.55 + .6 * z);
  return smoothstep(.02, -.03, abs(fract(w) - .5) * 6.2832 * r / zahl - .17 * (1. - r / ende)) * step(r, ende);
}
void stoff(inout Stoff s){
  block(s); bool erz = s.leuchten.r + s.leuchten.g + s.leuchten.b > .0005; s.warm *= uWarmTon; float hellste = max(s.warm.r, s.warm.g), unter = smoothstep(-2., -9., vOrt.y); s.warm *= mix(1., .44 * hellste * hellste / (hellste * hellste + 1.6), unter); s.leuchten *= 1. - .78 * unter;      // im Schacht: helle Inseln, dazwischen fast schwarz
  vec3 p = (floor((vRuhe - vRuheN * .03) * 16.) + .5) / 16.; float tief = max(-vOrt.y, 0.), r = length(p.xz), k = zufall(p * 16.), h = 0.;
  if (vKachel >= LAVA && vKachel < LAVA + 8.){         // Lava: helle Adern, dunkle Kruste. An der Wand läuft sie nach unten, im See treibt sie langsam
    float seite = 1. - abs(vRuheN.y), g = smoothstep(.02, .5, s.farbe.g), q = dot(p.xz, vec2(1., 1.)); vec3 a = seite > .5 ? vec3(q * 2.3, p.y * .42 + uZeit * 1.3, 3.) : vec3(p.x * .75 + uZeit * .07, p.z * .75, uZeit * .11), b = seite > .5 ? vec3(q * 5.7, p.y * 1.1 + uZeit * 2.1, 9.) : vec3(p.xz * 2.1, uZeit * .2 + 5.);
    float n = rausch(a) * .62 + rausch(b) * .3 + g * .12, w = seite > .5 ? n : 1. - abs(n - .52) * 2.6; s.farbe *= .25; s.leuchten = mix(mix(vec3(.16, .012, .002), vec3(1.7, .17, .01), smoothstep(.24, .5, w)), mix(vec3(3.4, .62, .025), vec3(5.4, 1.6, .11), smoothstep(.74, .98, w)), smoothstep(.48, .78, w)) * mix(1., .75, unter); s.rau = .9;
  }
  s.farbe *= mix(vec3(1.), uTiefTon, smoothstep(.4, 1.4, tief)); s.frei *= 26. / (26. + tief * tief);                 // je tiefer, desto kleiner ist das Stück Himmel
  if (tief > .02 && length(vOrt.xz + uSonne.xz * tief / max(uSonne.y, .02)) > 7.6){ s.flach = -uSonne; s.durch = 0.; }      // die Sonne kommt nur durch die Öffnung herein
  if (uKnall >= 0. && uGlueht > .5 && vRuhe.y > -14.){
    float da = smoothstep(0., .6, uKnall * 230. - r), wand = 1. - step(.5, vRuheN.y) * step(-.5, vRuhe.y);
    if (wand < .5){                                    // Risse und Fugen von oben
      float a = max(riss(p.xz, 11., 8.6, 3.), riss(p.xz + .7, 17., 5.5, 8.) * .8) * smoothstep(8.9, 7.4, r) * smoothstep(.2, 1.6, r), f;
      vec2 g = abs(fract(p.xz + .5) - .5); f = step(.4375, max(g.x, g.y)) * smoothstep(.5, .75, rausch(vec3(p.xz * 1.3, 4.))) * smoothstep(7.5, 4., r); h = max(a, f * .6) * da; s.farbe *= 1. - .85 * h; s.leuchten += glut(h * (.8 + .2 * k) * uGlut);
    } else {                                           // Bruchkanten glühen nach
      float e = rausch(p * 1.15 + 5.) * .6 + rausch(p * 3.7) * .3 + k * .1; h = smoothstep(.5, .8, e) * mix(exp(min(vRuhe.y, 0.) * .22) * uGlut, vHeiss.x, vHeiss.y) * da; s.farbe *= 1. - .6 * h; s.leuchten += glut(h * .85);
    }
  }
  if (s.rau < .42 && vOrt.y < -3.){ float f = fract(k * 7. + uZeit * .13 + dot(normalize(uKamera - vOrt), vec3(3., 5., 2.)) * .8); s.leuchten += (s.farbe + .05) * (erz ? smoothstep(.94, 1., f) * 2. : smoothstep(.985, 1., f) * .5); }      // Erze glitzern
}`;

// ---------- Flug planen ----------
export function baueKrater(motor, kacheln, welt){
  const art = WELTEN[welt] || WELTEN.wiese, stufe = motor.stufeNr, start = platz(wege(0, .14).filter(b => b.y < 2)), ende = platz(wege(KNALL - .006, KNALL + .02));
  // Aus dieser Richtung schaut die Kamera beim Aufprall: hier fliegt und liegt nichts
  const blick = wege(KNALL + .001, .92).filter(b => b.y > -2 && hypot(b.ort[0], b.ort[2]) > 3).map(b => atan2(b.ort[0], b.ort[2])), mitteW = atan2(blick.reduce((a, w) => a + sin(w), 0), blick.reduce((a, w) => a + cos(w), 0)), halb = min(1.1, max(...blick.map(w => abs(dreht(w - mitteW)))) + .38);
  const vorn = (w, rand = 0) => abs(dreht(w - mitteW)) < halb + rand, weg = (w, z) => { const d = dreht(w - mitteW); return abs(d) > halb ? w : mitteW + (d < 0 ? -1 : 1) * (halb + z * .5); };
  const innen = (x, y, z) => y === -1 ? hypot(x, z) <= KRATER : max(abs(x), abs(z)) < W;

  // Oben liegt derselbe Block wie im Land daneben. Am Rand wächst auch dasselbe, in der Mitte steht das Gras dichter
  const oben = (x, z) => { const n = land.obenBei?.(welt, x, z); return n === "gras" && art !== WELTEN.wiese ? null : n; }, boden0 = (x, y, z) => y === -1 && oben(x, z) || art.boden(x, y, z), gruen = [];
  for (let x = -KRATER; x <= KRATER; x++) for (let z = -KRATER; z <= KRATER; z++) if (hypot(x, z) <= KRATER){
    if (hypot(x, z) > 7.4 && land.bewuchsBei){ const w = land.bewuchsBei(welt, x, z); if (w && start(x, z, w[2])) gruen.push({ x, z, name: w[0], gross: w[1], hoch: w[2], bleibt: ende(x, z, w[2]) }); continue; }
    const w = art.wuchs(x, z, streu(x, 9, z)); if (w && (art === WELTEN.wiese || streu(x, 6, z) > weich(3, 7.5, hypot(x, z)) * .8)) for (const g of w[0] === "hoch" ? [2, .9, .6] : [w[1], .62]){ const h = g > 1.5 ? 1.8 : g * .82; if (start(x, z, h)){ gruen.push({ x, z, name: g > 1.5 || w[0] !== "hoch" ? w[0] : "gras-kurz", gross: g, bleibt: ende(x, z, h) }); break; } }
  }
  const flach = () => { const r = raum([-W, -5, -W], [W, 1, W]); for (let x = -W; x <= W; x++) for (let z = -W; z <= W; z++) for (let y = -5; y < 0; y++) r.setze(x, y, z, boden0(x, y, z)); return r; };

  // ---------- Was löst sich? ----------
  const lose = new Map(), gruppen = [], sockel = [];
  for (let y = -1; y >= LOSE; y--) for (let x = -8; x <= 8; x++) for (let z = -8; z <= 8; z++) if (offen(x, y, z)) hypot(x, z) < 2.6 + y * .75 ? sockel.push([x, y, z]) : lose.set(nr(x, y, z), null);
  const alle = [...lose.keys()].map(k => [k, floor(k / 65536) - 32, floor(k / 256) % 256 - 128, k % 256 - 32]).sort((a, b) => streu(a[1], a[2], a[3]) - streu(b[1], b[2], b[3]));
  for (const [k, x, y, z] of alle) if (!lose.get(k)){      // von einem Block aus wachsen Schollen in alle Richtungen
    const w = streu(x, y + 40, z), zahl = w < .34 ? 1 : w < .56 ? 3 : w < .8 ? 6 : 11, g = { bloecke: [] }, rand = [[x, y, z]];
    while (rand.length && g.bloecke.length < zahl){ const i = floor(streu(g.bloecke.length, x, z) * rand.length), [b] = rand.splice(i, 1), n = nr(...b); if (!lose.has(n) || lose.get(n)) continue; lose.set(n, g); g.bloecke.push(b); for (const [q, u, v] of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0], [0, 1, 0]]) rand.push([b[0] + q, b[1] + u, b[2] + v]); }
    g.m = [0, 1, 2].map(i => g.bloecke.reduce((s, b) => s + b[i], 0) / g.bloecke.length + (i === 1 ? .5 : 0)); g.r = Math.cbrt(g.bloecke.length) * .62; gruppen.push(g);
  }
  // Der Rand klappt in Stücken nach außen hoch
  const klappen = new Map(), stuecke = 15;
  for (let i = 0; i < stuecke; i++){
    const w = (i + .5) / stuecke * 2 * PI + .2; if (vorn(w, .12) || streu(i, 31, 0) < .22) continue; const e = [sin(w), cos(w)], g = { art: 3, bloecke: [], extra: [cos(w), 0, -sin(w), .08 + 6.8 / 50], knochen: [.05 + streu(i, 33, 0) * .3, .22 + streu(i, 32, 0) * .42, 0, 3] }; let r = 0;
    for (let x = -8; x <= 8; x++) for (let z = -8; z <= 8; z++) if (!offen(x, -1, z) && hypot(abs(x) + 1, z) <= KRATER && hypot(x, abs(z) + 1) <= KRATER && abs(dreht(atan2(x, z) - w)) < PI / stuecke){ g.bloecke.push([x, -1, z]); klappen.set(nr(x, -1, z), g); r = max(r, x * e[0] + z * e[1] + .5); }
    g.m = [e[0] * r, -1, e[1] * r];
  }

  // ---------- Wohin fliegt es? ----------
  const liegt = [];
  // Wie weit ragt das Stück unter seine Mitte, wenn es fertig gedreht ist?
  const unter = (ecken, w) => { let u = 9; for (const [x, y, z] of ecken) for (const a of [-.5, .5]) for (const b of [-.5, .5]) u = min(u, (y + a) * cos(w) + (w > 0 ? -(z + b) * sin(w) : (x + b) * sin(w))); return u; };
  function plane(g, i, klein = 0){
    const z = k => streu(i, k, klein ? 501 : 77), [mx, my, mz] = g.m, r = hypot(mx, mz), w = atan2(mx, mz), nah = vorn(w, r < 4.6 ? .5 : .1) && r > 1.5; g.warte = .08 + r / 50 + z(3) * .03 - (my + .5) * .012;
    const winkel = (z(8) < .5 ? -1 : 1) * ((g.r > .95 ? z(9) < .45 ? 2 : 4 : 1 + floor(z(9) * 4)) * PI / 2 + (z(10) - .5) * (klein ? .15 : .6)); let fall = nah && !klein || my < -2.2 && z(1) < .55;
    if (!fall && z(2) < (klein ? .5 : .62)) for (let v = 0; v < 9; v++){     // sucht einen freien Platz auf dem Rand
      const ziel = weg(w + (z(20 + v) - .5) * (.5 + v * .2), z(40 + v)), weit = 7.5 + g.r * .5 + z(60 + v) ** 1.4 * (3.9 - g.r * .5), x = sin(ziel) * weit, y = cos(ziel) * weit; if (liegt.some(l => hypot(l[0] - x, l[1] - y) < (l[2] + g.r) * .85)) continue;
      const T = .8 + z(6) * .42 + (klein ? z(7) * .16 : 0), ende = -unter(g.ecken, winkel) - (klein ? .03 : .12 + g.r * .1), hoch = (ende - my + G / 2 * T * T) / T, b = .4 * (G * T - hoch) / G;
      liegt.push([x, y, g.r]); g.extra = [(x - mx) / (T + .25 * b), hoch, (y - mz) / (T + .25 * b), g.warte]; g.knochen = [T, winkel, (z(11) - .5) * 4, 0]; return;
    }
    if (!fall && klein && nah) fall = z(12) < .7;
    const ziel = fall ? w + PI : weg(w + (z(4) - .5) * .5, z(5)), v = fall ? .6 + z(6) * 1.8 : 8 + z(6) * 9, hoch = fall ? nah ? .5 - z(7) * 3 : 1 + z(7) * 5 : 10 + z(7) * (klein ? 10 : 7);
    g.extra = [sin(ziel) * v, hoch, cos(ziel) * v, g.warte]; g.knochen = [fall ? 1.7 : (hoch + Math.sqrt(hoch * hoch + 2 * G * 5)) / G, winkel * 1.6, (z(11) - .5) * 6, 1];
  }
  gruppen.sort((a, b) => b.bloecke.length - a.bloecke.length).forEach((g, i) => { g.ecken = g.bloecke.map(b => [b[0] - g.m[0], b[1] + .5 - g.m[1], b[2] - g.m[2]]); plane(g, i); for (const b of g.bloecke) lose.set(nr(...b), g); });

  // ---------- Netze ----------
  const werte = { ...kacheln, uTon: [1, 1, 1, 1], uWehen: 0, uKnall: -1, uFuss: 0, uFigur: [0, 0, 0], uGlut: 0, uGlueht: 1, uWarmTon: art.warmTon || [1, 1, 1], uTiefTon: art.tiefTon || [1, 1, 1], uGlutA: art.glut?.[0] || [2.2, .16, .004], uGlutB: art.glut?.[1] || [7.5, 1.8, .16] };
  const netz = (form, vertex, mehr) => motor.netz({ form, vertex, stoff: STOFF, werte: { ...werte, uGlueht: mehr ? 0 : 1, uTon: mehr?.pflanzen && art.ton || werte.uTon }, ...mehr }), LOCH = { loch: true, doppelt: true }, GRUEN = { ...LOCH, pflanzen: true };
  // Jede Ecke bekommt den Flugplan ihrer Gruppe. wer(x, y, z): Gruppe zu einem Block. stuecke: die kleinen Würfel, sie stehen ganz hinten
  function mitFlug(form, wer, kleine = []){
    const n = form.ort[0].length / 3, m = form.mitte[0], extra = new Float32Array(n * 4), knochen = new Float32Array(n * 4), ab = n - kleine.length * 24;
    for (let i = 0; i < n; i++){ const o = i * 4, g = i < ab ? wer(round(m[o]), round(m[o + 1] - .5), round(m[o + 2])) : kleine[(i - ab) / 24 | 0]; if (!g) continue; m.set(g.m, o); extra.set(g.extra, o); knochen.set(g.knochen, o); }
    return { ...form, extra: [extra, 4], knochen: [knochen, 4] };
  }
  const boden = flach(), platte = [netz(boden.netze({ nur: (x, y, z) => y === -1 && innen(x, y, z) }).fest, STILL), netz(pflanzen(gruen.filter(p => p.bleibt)), STILL, GRUEN), netz(pflanzen(gruen.filter(p => !p.bleibt)), STILL, GRUEN)];
  const wer = (x, y, z) => lose.get(nr(x, y, z)) || klappen.get(nr(x, y, z)), kleine = [];
  for (const k of [...lose.keys(), ...klappen.keys()]) boden.setze(floor(k / 65536) - 32, floor(k / 256) % 256 - 128, k % 256 - 32, boden0(floor(k / 65536) - 32, floor(k / 256) % 256 - 128, k % 256 - 32), { los: 1 });
  for (let i = 0; i < [70, 130, 220][stufe]; i++){
    const w = streu(i, 1, 500) * 2 * PI, r = .8 + streu(i, 2, 500) * 5, g = .1 + streu(i, 3, 500) ** 2.2 * .36, m = [sin(w) * r, -.62, cos(w) * r], k = { m, r: g * .8, ecken: [-.5, .5].flatMap(a => [-.5, .5].map(b => [a * (g - 1), 0, b * (g - 1)])) };
    k.ecken = [[0, 0, 0]]; plane(k, i, 1); if (!k.knochen[3]) k.extra[1] += (g * .5 - .5) / k.knochen[0]; kleine.push(k); boden.kasten(m, [g, g, g], art.truemmer[i % art.truemmer.length]);
  }
  const fliegt = [netz(mitFlug(boden.netze({ mitMitte: true, nur: (x, y, z) => !!wer(x, y, z) }).fest, wer, kleine), FLUG), netz(mitFlug(pflanzen(gruen.filter(p => p.bleibt && wer(p.x, -1, p.z)), true), wer), FLUG, GRUEN)];
  // Die Scholle unter seinen Füßen
  const insel = raum([-4, -5, -4], [4, 0, 4]), teile = new Map(); sockel.forEach(([x, y, z], i) => { insel.setze(x, y, z, boden0(x, y, z), { los: 1 }); const w = 1.25 + streu(i, 1, 88) * (2 * PI - 2.5), r = 2.3 + streu(i, 2, 88) * .9;      // Winkel ab der Kamera: vor ihr ist frei
    teile.set(nr(x, y, z), { m: [x, y + .5, z], extra: [w, -1.2 - streu(i, 3, 88) * 5, r, streu(i, 4, 88)], knochen: [.35 + streu(i, 6, 88) * .5, 1 + streu(i, 7, 88) * 4, streu(i, 8, 88) - .5, 4] }); });
  const faellt = netz(mitFlug(insel.netze({ mitMitte: true }).fest, (x, y, z) => teile.get(nr(x, y, z))), FLUG);
  const { netze: schacht, inseln: schachtLicht } = baueSchacht();
  function baueSchacht(){
    const T = SEE - 1, B = 2 * W + 1, feld = new Uint8Array(B * B * (1 - T)), wo = (x, y, z) => (y - T) * B * B + (z + W) * B + x + W, r = raum([-W, T, -W], [W, 1, W]), eigen = new Map(), inseln = [];
    const drin = (x, y, z) => abs(x) < W - 1 && abs(z) < W - 1 && y < -4 && y > T, luft = (x, y, z) => y >= 0 || abs(x) <= W && abs(z) <= W && y >= T && feld[wo(x, y, z)] > 0;
    for (let y = T + 1; y < 0; y++) for (let x = -8; x <= 8; x++) for (let z = -8; z <= 8; z++) if (offen(x, y, z) || y < SEE + 6 && hypot(x, z) < 8.4 - (y - SEE) * .5 - sanft(x / 2, y / 2, z / 2, 21) * 2 || y === -1 && klappen.has(nr(x, y, z))) feld[wo(x, y, z)] = 1;
    // Werkzeug für die Bauten der Welten. Richtung w: 0 zur Kamera hin, 1 rechts, 2 hinten, 3 links. Winkel: 0 zur Kamera hin, PI hinten
    const grabe = (x, y, z) => { if (drin(x, y, z)) feld[wo(x, y, z)] = 1; }, setze = (x, y, z, name) => { if (drin(x, y, z) || y === SEE){ feld[wo(x, y, z)] = 0; eigen.set(nr(x, y, z), [x, y, z, name]); } };
    // Wohin schaut die Kamera in dieser Tiefe? Danach drehen sich alle Bauten: Winkel PI ist immer genau hinter dem Skin
    const blicke = Array.from({ length: 24 }, (_, i) => { const s = szene(misch(KNALL, 1, i / 23), 0, {}), [a, y, b] = s.figur.mitte, [c, , d] = s.kamera.ort; return [y, atan2(a - c, b - d) - PI]; }).filter(b => b[0] < -4), dazu = y => blicke.reduce((a, b) => abs(b[0] - y) < abs(a[0] - y) ? b : a, [99, 0])[1];
    const richtung = (w, y) => [[0, 1], [1, 0], [0, -1], [-1, 0]][((w + round(dazu(y) / (PI / 2))) % 4 + 4) % 4], zufall = (y, n) => streu(y, n, 303);
    const wand = (w, y) => { for (let r = 3.6; r < 9; r += .25){ const x = round(sin(w) * r), z = round(cos(w) * r); if (!luft(x, y, z)) return [x, z]; } return [round(sin(w) * 9), round(cos(w) * 9)]; };
    const kugel = (m, g, f) => { for (let x = -ceil(g[0]); x <= g[0]; x++) for (let y = -ceil(g[1]); y <= g[1]; y++) for (let z = -ceil(g[2]); z <= g[2]; z++) f(m[0] + x, m[1] + y, m[2] + z, hypot(x / g[0], y / g[1], z / g[2])); };
    const licht = (ort, farbe, weit = 11) => inseln.push({ ort, farbe, weit }), WARM = art.warm || [1.3, .6, .18];
    const baue = {
      // Alter Stollen mit Brettern, Stützen und Laternen
      stollen(y, w, { log, brett, lampe, laterne = "laterne" }){
        const [a, b] = richtung(w, y), an = (t, q, h, f, n) => f(a * t + b * q, y + h, b * t + a * q, n);
        for (let t = 3; t < 11; t++) for (let q = -1; q < 2; q++){ for (let h = 0; h < 3; h++) an(t, q, h, grabe); if (t > 4 || t === 4 && zufall(y, q + 5) < .7) an(t, q, -1, setze, brett); }
        for (const t of [5, 8]){ for (const q of [-1, 1]) for (const h of [0, 1]) an(t, q, h, setze, log); for (const q of [-1, 0, 1]) an(t, q, 2, setze, brett); }
        an(9, 0, 2, setze, lampe); an(6, 1, 0, setze, lampe); r.pflanze(a * 5, y + 1.02, b * 5, laterne, { wehen: 0 }); licht([a * 4.4, y + 1.4, b * 4.4], WARM);
      },
      // Balken quer durch den Schacht, seitlich vorbei am Skin. w: auf welcher Seite
      balken(y, w, { log, laterne = "laterne", lampe }){
        const [a, b] = richtung(w, y); for (let q = -8; q < 9; q++) if (luft(a * 4 + b * q, y, b * 4 + a * q) || abs(q) < 4) setze(a * 4 + b * q, y, b * 4 + a * q, log);
        for (const q of [-2, 1]) r.pflanze(a * 4 + b * q, y - 1, b * 4 + a * q, laterne, { wehen: 0 }); if (lampe) setze(a * 5 + b * 3, y + 1, b * 5 + a * 3, lampe); licht([a * 3.6, y - .6, b * 3.6 - .5], WARM);
      },
      // Leuchtende Knolle an der Wand
      knolle(y, w, name, zahl = 9, farbe = WARM){
        const [x, z] = wand(w + dazu(y), y); kugel([x, y, z], [1.6, 1.7, 1.6], (a, b, c, d) => { if (d < 1 && hypot(a, c) > 3.4 && streu(a, b, c) < zahl / 14) setze(a, b, c, name); }); licht([x * .8, y, z * .8], farbe);
      },
      // Lava läuft an der Wand herunter und sammelt sich auf einem Sims
      fall(oben, unten, w){
        w += dazu((oben + unten) / 2); const s = sin(w), c = cos(w), x = round(s * 5.1), z = round(c * 5.1), q = abs(s) > abs(c) ? [0, 1] : [1, 0];
        for (let y = unten; y <= oben + 1; y++){ for (let r = 3; r < 5; r += .5) for (const k of [-1, 0, 1]) grabe(round(s * r) + q[0] * k, y, round(c * r) + q[1] * k); const breit = y > oben - 3 || y < unten + 3 || sanft(y / 3, 1, 1, 23) > .4; setze(x, y, z, "lava"); if (breit) setze(x + q[0], y, z + q[1], "lava"); }
        kugel([x, unten - 1, z], [2.3, .6, 2.3], (a, b, c, d) => { if (d < 1.02 && hypot(a, c) > 3.45) setze(a, b, c, d < .75 && b === unten - 1 ? "lava" : boden0(a, b, c)); }); licht([x * .75, unten + 3, z * .75], [2.6, .6, .07], 14);
      },
      // Kammer aus Ziegeln mit Säulen, innen brennt ein Feuer
      kammer(y, w, { wand: aus, boden, saeule, schmuck, lampe, feuer }){
        const [a, b] = richtung(w, y), an = (t, q, h, f, n) => f(a * t + b * q, y + h, b * t + a * q, n);
        for (let t = 4; t < 11; t++) for (let q = -4; q < 5; q++) for (let h = -1; h < 6; h++) abs(q) === 4 || h < 0 || h === 5 || t === 10 ? (t > 4 || zufall(y + h, q) < .75) && an(t, q, h, setze, h < 0 ? boden : t === 10 && h === 2 && q % 2 === 0 ? schmuck : aus) : an(t, q, h, grabe);
        for (let q = -3; q < 4; q++) for (const h of [0, 1]) an(3, q, h, grabe); for (const t of [5, 8]) for (const q of [-3, 3]) for (let h = 0; h < 5; h++) an(t, q, h, setze, saeule); for (const q of [-1, 0, 1]) an(9, q, 0, setze, boden);
        for (const q of [-2, 2]) an(9, q, 4, setze, lampe); an(9, 0, 1, (x, y, z) => { setze(x, y, z, schmuck); r.pflanze(x, y + 1, z, feuer, { wehen: 0, gross: [1.1, 1.2] }); }); for (const q of [-3, 3]) an(6, q, 0, (x, y, z) => r.pflanze(x, y, z, feuer, { wehen: 0 }));
        licht([a * 6, y + 2, b * 6], feuer === "seelenfeuer" ? [.5, 2, 2.2] : WARM, 11);
      },
      // Ranken hängen von Simsen
      ranken(oben, unten, name, zahl){
        for (let i = 0; i < zahl; i++){ const w = streu(i, 1, 600) * 2 * PI, q = 3.6 + streu(i, 2, 600) * 3, x = round(sin(w) * q), z = round(cos(w) * q); for (let y = round(misch(oben, unten, streu(i, 3, 600))), k = 0; k < 8; k++, y++) if (luft(x, y, z) && !luft(x, y + 1, z)){ for (let l = 0; l < 1 + streu(i, 4, 600) * 4 && luft(x, y - l, z); l++) r.pflanze(x, y - l, z, name, { wehen: .3 }); break; } }
      },
      // Runde Höhle, innen mit Kristallen. haut: von außen nach innen
      geode(y, w, haut, kristalle, farbe){
        w += dazu(y); const a = sin(w), b = cos(w), m = [a * 6.9, y, b * 6.9].map(round), g = [4.3, 3.9, 4.3];
        kugel(m, g, (x, y, z, d) => { if (d > 1.02) return; const n = d + (streu(x, y, z) - .5) * .07; n < .66 || hypot(x, z) < 4.9 ? hypot(x, z) > 3 && n < .8 && grabe(x, y, z) : setze(x, y, z, haut[n < .86 ? (streu(x, y + 9, z) < .1 ? 2 : 1) : 0]); });
        if (kristalle) kugel(m, g, (x, y, z, d) => { if (d < .8 && luft(x, y, z) && !luft(x, y - 1, z) && streu(x, y, z) < .8) r.pflanze(x, y, z, kristalle[streu(z, y, x) < .7 ? 0 : 1], { wehen: 0, gross: [.9, .8 + streu(x, z, y) * .5] }); });
        licht([m[0], y + .8, m[2]], farbe, 9);
      },
      // Höhle mit einem kleinen See aus Lava und Erz in den Wänden
      hoehle(y, w, erz){
        w += dazu(y); const a = sin(w), b = cos(w), m = [a * 7, y, b * 7].map(round), g = [3.8, 2.8, 3.8]; kugel(m, g, (x, y, z, d) => { if (d < .9 + (streu(x, y, z) - .5) * .25) grabe(x, y, z); });
        kugel(m, [4.6, 3.8, 4.6], (x, y, z, d) => { if (d < 1 && !luft(x, y, z)){ const n = streu(x, y, z); y === m[1] - 2 && n < .75 && hypot(x, z) > 5 ? setze(x, y, z, "lava") : n < .3 && setze(x, y, z, erz[floor(n * 10 / 3 * 3) % erz.length]); } }); licht([a * 5.4, y, b * 5.4], [3, 1, .2], 12);
      },
      // Einzelne Blöcke aus einem anderen Stoff, zum Beispiel Eis oder Magma
      flecken(oben, unten, name, zahl){ for (let i = 0; i < zahl; i++){ const y = round(misch(oben, unten, streu(i, 1, 400 + oben))), [x, z] = wand(streu(i, 2, 400 + oben) * 2 * PI, y); kugel([x, y, z], [1.4, 1.4, 1.4], (a, b, c, d) => { if (d < 1 && !luft(a, b, c) && streu(a, b, c) < .7) setze(a, b, c, name); }); } }
    };
    art.schacht(baue, art); licht([0, SEE + 2, 0], [4.5, 1.1, .12], 24);
    for (let x = -W; x <= W; x++) for (let z = -W; z <= W; z++) if (luft(x, SEE, z)) setze(x, SEE, z, "lava");
    // Nur wo man es sieht, wird das Gestein genau ausgerechnet
    for (let y = T; y < 0; y++) for (let x = -W; x <= W; x++) for (let z = -W; z <= W; z++) if (!feld[wo(x, y, z)]) r.setze(x, y, z, y > -5 || luft(x + 1, y, z) || luft(x - 1, y, z) || luft(x, y + 1, z) || luft(x, y - 1, z) || luft(x, y, z + 1) || luft(x, y, z - 1) ? boden0(x, y, z) : "stein");
    for (const e of eigen.values()) if (!feld[wo(e[0], e[1], e[2])]) r.setze(...e);
    const f = r.netze({ nur: (x, y, z) => innen(x, y, z) && y > T });
    return { netze: [netz(f.fest, STILL), netz(f.loch, STILL, LOCH), netz(pflanzen(gruen.filter(p => p.bleibt && !wer(p.x, -1, p.z) && !sockel.some(s => s[0] === p.x && s[2] === p.z))), STILL, GRUEN)], inseln: inseln.sort((a, b) => b.ort[1] - a.ort[1]) };
  }

  return {
    bild(s){
      const da = s.all < .97 && s.y < 520, auf = s.knall >= 0 || s.y < -1, zeit = s.knall < 0 && auf ? 99 : s.knall, tief = s.kamera.ort[1], glut = max(.42, Math.exp(-zeit * .55));
      werte.uKnall = zeit; werte.uFuss = min(0, s.y); werte.uGlut = auf ? glut : 0; werte.uWehen = s.schub; { const [a, , b] = s.figur.mitte, [c, , d] = s.kamera.ort; werte.uFigur = [a, b, atan2(c - a, d - b)]; }
      for (const n of [...platte, ...fliegt, faellt, ...schacht]) Object.assign(n.werte, { uKnall: werte.uKnall, uFuss: werte.uFuss, uGlut: werte.uGlut, uWehen: s.schub, uFigur: werte.uFigur });
      platte.forEach((n, i) => n.sichtbar = da && !auf && (i < 2 || !s.sturz && s.y < 300)); fliegt.forEach(n => n.sichtbar = da && auf && tief > -9); schacht.forEach(n => n.sichtbar = da && auf); faellt.sichtbar = da && auf;
      if (da && auf && s.y < -4) for (const g of [0, 1]){      // die nächsten Lichtinseln beleuchten auch den Skin. Zwei wechseln sich ab, dann springt nichts
        let n = null, l = 0; schachtLicht.forEach((i, k) => { if (k % 2 !== g) return; const o = schachtLicht[k - 2], u = schachtLicht[k + 2], d = i.ort[1] - s.y - 1, halb = abs((d > 0 ? u ? i.ort[1] - u.ort[1] : 30 : o ? o.ort[1] - i.ort[1] : 30)) / 2, w = 1 - weich(halb * .35, halb, abs(d)); if (w > l){ l = w; n = i; } });
        if (n) s.lampen.push({ ort: n.ort, weit: n.weit, farbe: n.farbe.map(f => f * l * s.unten) });
      }
      if (da && auf && tief > -12){ const t = weich(0, .35, zeit);          // den Blitz macht funken.js
         s.lampen.push({ ort: [0, misch(.8, -2.6, t), 0], weit: 17, farbe: (art.glut ? [2.6, .9, 4.4] : [5, 1.6, .35]).map(f => f * glut * t) }); }
    },
    entferne(){ for (const n of [...platte, ...fliegt, faellt, ...schacht]) n.entferne(); }
  };
}
