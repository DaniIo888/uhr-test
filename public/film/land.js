// Die Landschaft für den Film: um den Skin herum echte Blöcke, weiter weg ein grobes Netz im selben Stil, das im Dunst verschwindet.
// Der Boden besteht aus Kacheln von 8x8 Blöcken. Je weiter weg, desto größer sind die Stufen darin (1, 2, 4 oder 8 Blöcke).
import { raum, BLOCK_VERTEX, BLOCK_STOFF, KACHEL, SEITEN, DURCHSICHTIG, LAMPEN, streu } from "/film/bloecke.js";

export const KRATER = 9;                               // in diesem Umkreis um (0,0) zeichnet krater.js den Boden
export const imKrater = (x, z) => Math.hypot(x, z) <= KRATER;
const klemme = (w, a = 0, b = 1) => Math.max(a, Math.min(b, w)), weich = (a, b, w) => { const t = klemme((w - a) / (b - a)); return t * t * (3 - 2 * t); }, misch = (a, b, t) => a + (b - a) * t;
// Zufall mit weichen Übergängen, -1 bis 1
function wellig(x, z, n){ const a = Math.floor(x), b = Math.floor(z), f = x - a, g = z - b, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return ((streu(a, b, n) * (1 - u) + streu(a + 1, b, n) * u) * (1 - v) + (streu(a, b + 1, n) * (1 - u) + streu(a + 1, b + 1, n) * u) * v) * 2 - 1; }
// Wie weit ist es bis zur Flugschneise? In ihr bleibt der Boden flach
const schneise = (x, z) => Math.hypot(Math.max(0, -7 - x, x - 8), Math.max(0, -78 - z, z - 12));
// Morgens und abends steht die Sonne tief. In ihrer Richtung bleibt das Land niedrig, sonst steht der Skin im Schatten
const SONNEN = [[-.783, -.622, .062], [.791, -.613, .13]];
const gasse = (x, z, r) => Math.max(0, ...SONNEN.map(([a, b]) => weich(.93, .975, (x * a + z * b) / r)));
function sonnenweg(h, x, z, r){ for (const [a, b, steil] of SONNEN){ const k = weich(.9, .97, (x * a + z * b) / r); if (k > 0) h = Math.min(h, misch(h, Math.max(1, r * steil - 1), k)); } return h; }

// ---------- Wie hoch ist der Boden? Unter 0 steht Wasser, Eis oder Lava ----------
const fluss = x => -104 + 24 * Math.sin(x / 58 + .4) + 8 * Math.sin(x / 21), bach = z => -30 - (z + 18) * .34 + 5 * Math.sin(z / 12);
const HOEHEN = {
  wiese(x, z){
    const r = Math.hypot(x, z), k = weich(0, 15, schneise(x, z)), haus = weich(17, 7, Math.hypot(x + 15, z + 36)) * weich(-4, -7.5, x);
    let h = k * Math.max(0, 1 + 1.5 * wellig(x / 17, z / 17, 1) + .7 * wellig(x / 7, z / 7, 2)); h = misch(h, 4, haus);
    const weit = weich(52, 150, r); if (weit) h += weit * Math.max(-h, 9 + 14 * wellig(x / 56, z / 56, 3) + 5 * wellig(x / 23, z / 23, 4));
    const berg = weich(170, 320, r); if (berg) h += berg * (1 - Math.abs(wellig(x / 95, z / 95, 5))) ** 2.4 * (60 + 16 * wellig(x / 30, z / 30, 6));
    for (const [a, b, hoch, breit] of [[-26, -172, 36, 58], [44, -160, 28, 50], [-52, -262, 88, 74], [24, -300, 70, 80], [-140, -300, 74, 90], [110, -230, 46, 70]]){ const d = Math.hypot(x - a, z - b) / breit; if (d < 1) h = Math.max(h, hoch * (1 - d) ** 1.25 + 9 * wellig(x / 13, z / 13, 8) * (1 - d) + 5 * Math.abs(wellig(x / 31, z / 31, 9))); }
    h = sonnenweg(h, x, z, r);
    const see = Math.hypot((x + 27) / 11, (z + 15) / 8.5) + .16 * wellig(x / 5, z / 5, 7), w = Math.min((see - 1) * 9, z > -100 && z < -18 ? Math.abs(x - bach(z)) - 3 : 99, Math.abs(z - fluss(x)) * .8 - 7);
    return w < 0 ? Math.max(-4, -1 + w * .7) : misch(Math.max(0, w > 2 ? h * .15 : 0), h, weich(1, 20, w));
  },
  wueste(x, z){
    const r = Math.hypot(x, z), k = weich(0, 15, schneise(x, z)), d = (x * .55 + z) / 24 + .8 * wellig(x / 37, z / 37, 3), t = d - Math.floor(d), kamm = t < .7 ? t / .7 : (1 - t) / .3;             // Dünen: flach hinauf, steil hinunter
    let h = k * kamm * (2.2 + 1.8 * wellig(x / 26, z / 26, 1)); h = misch(h, 1, weich(17, 10, Math.hypot(x + 18, z + 41)) * weich(-4, -7.5, x));
    const weit = weich(50, 130, r); if (weit) { const u = (x * .3 + z) / 68 + .7 * wellig(x / 90, z / 90, 7), v = u - Math.floor(u); h = h * (1 - weit * .8) + weit * (3 + 10 * (v < .7 ? v / .7 : (1 - v) / .3) + 6 * wellig(x / 70, z / 70, 4)); }
    const berg = weich(105, 160, r), t2 = wellig(x / 58, z / 58, 5) + .13 * wellig(x / 24, z / 24, 6); if (berg) h += berg * (weich(.2, .27, t2) * 16 + weich(.36, .42, t2) * 14 + weich(.52, .57, t2) * 12);      // Tafelberge
    h = Math.max(sonnenweg(h, x, z, r), pyramide(x, z)); const w = (oase(x, z) - 1) * 7; return w < 0 ? Math.max(-3, -1 + w * .6) : misch(0, h, weich(1, 12, w));
  },
  schnee(x, z){
    const r = Math.hypot(x, z), k = weich(0, 15, schneise(x, z)), haus = weich(17, 7, Math.hypot(x + 15, z + 36)) * weich(-4, -7.5, x);
    let h = k * Math.max(0, 1.2 + 1.8 * wellig(x / 19, z / 19, 1) + .5 * wellig(x / 7, z / 7, 2)); h = misch(h, 3, haus);
    const weit = weich(50, 140, r); if (weit) h += weit * Math.max(-h, 11 + 15 * wellig(x / 52, z / 52, 3) + 5 * wellig(x / 23, z / 23, 4));
    const berg = weich(140, 270, r); if (berg) h += berg * (1 - Math.abs(wellig(x / 88, z / 88, 5))) ** 2 * (56 + 18 * wellig(x / 30, z / 30, 6));
    for (const [a, b, hoch, breit] of [[-34, -166, 46, 60], [36, -150, 34, 46], [-70, -250, 84, 84], [14, -270, 74, 80], [-150, -270, 70, 80], [100, -210, 56, 70], [-6, -190, 26, 44]]){ const d = Math.hypot(x - a, z - b) / breit; if (d < 1) h = Math.max(h, hoch * (1 - d) ** 1.2 + 9 * wellig(x / 13, z / 13, 8) * (1 - d) + 5 * Math.abs(wellig(x / 31, z / 31, 9))); }
    h = sonnenweg(h, x, z, r); const w = Math.min((teich(x, z, -27, -15, 13, 9.5) - 1) * 9, Math.abs(z + 100 + 20 * Math.sin(x / 50)) * .8 - 8);
    return w < 0 ? -2 : misch(0, h, weich(1, 16, w));
  },
  nether(x, z){
    const r = Math.hypot(x, z), k = weich(0, 15, schneise(x, z)), weit = weich(46, 120, r), b = saeulen(x, z);
    let h = k * Math.max(0, 1.4 + 2.4 * wellig(x / 16, z / 16, 1) + .8 * wellig(x / 6, z / 6, 2)); h += weit * Math.max(-h, 8 + 20 * wellig(x / 48, z / 48, 3) + 6 * wellig(x / 19, z / 19, 4));
    const berg = weich(150, 300, r); if (berg) h += berg * (weich(-.1, .1, wellig(x / 60, z / 60, 5)) * 24 + weich(.2, .4, wellig(x / 60, z / 60, 5)) * 26);
    if (b) h += b * streu(Math.floor(x / 3), Math.floor(z / 3), 12) ** 1.6 * (5 + 16 * weich(20, 90, r));
    const w = Math.min((teich(x, z, -25, -22, 14, 12) - 1) * 9, (teich(x, z, 27, -40, 11, 13) - 1) * 9, Math.abs(z + 96 + 26 * Math.sin(x / 47)) * .8 - 12, r > 100 ? (wellig(x / 44, z / 44, 10) + .55) * 40 : 99);
    return w < 0 ? Math.max(-3, -1 + w * .5) : misch(0, h, weich(0, 9, w));
  },
  // Inseln im Leeren. NICHTS heißt: hier ist kein Boden
  ende(x, z){
    const e = insel(x, z); if (e <= 0) return NICHTS; const r = Math.hypot(x, z), k = weich(0, 15, schneise(x, z));
    if (r < 125) return k * Math.max(0, 1 + 1.6 * wellig(x / 15, z / 15, 1) + .7 * wellig(x / 6, z / 6, 2)) + weich(44, 80, r) * k * Math.max(0, 3 + 5 * wellig(x / 24, z / 24, 3)) * weich(0, .3, e);
    return INSELN.reduce((h, [a, b, y, g]) => { const d = Math.hypot(x - a, z - b) / g; return d < 1.3 ? y + g * .16 * (1 - d) + 2.5 * wellig(x / 14, z / 14, 3) : h; }, 0);
  }
};
const NICHTS = -99, teich = (x, z, a, b, breit, lang) => Math.hypot((x - a) / breit, (z - b) / lang) + .16 * wellig(x / 5, z / 5, 7), oase = (x, z) => teich(x, z, -24, -13, 8, 5.5);
const PYRAMIDEN = [[-46, -186, 50], [38, -236, 44], [-196, -236, 56], [150, -90, 36]], pyramide = (x, z) => Math.max(...PYRAMIDEN.map(([a, b, h]) => h - Math.max(Math.abs(x - a), Math.abs(z - b))));
const saeulen = (x, z) => weich(.1, .35, wellig(x / 34, z / 34, 11)) * weich(4, 12, schneise(x, z)), wirrwald = (x, z) => x / 55 + wellig(x / 38, z / 38, 13) > .3;
const INSELN = [[-104, -150, 14, 34], [-34, -196, 30, 27], [46, -178, 12, 30], [-190, -120, 34, 42], [128, -128, 22, 36], [-88, -296, 48, 56], [72, -300, 30, 50], [150, 50, 4, 40], [-140, 84, -8, 44], [24, 170, 10, 40], [-250, 60, 20, 50], [230, -40, 30, 46], [-10, -368, 60, 40], [-120, 230, 16, 50], [130, 220, -6, 46], [220, -260, 40, 50]];
// Wie weit ist es bis zum Rand der Insel? 0 außerhalb, 1 in der Mitte
function insel(x, z){ const n = .13 * wellig(x / 17, z / 17, 14) + .06 * wellig(x / 6, z / 6, 15), r = Math.hypot(x, z); let e = 1 - Math.hypot(x / 80, (z + 24) / 84) + n; if (r > 125) for (const [a, b, , g] of INSELN) e = Math.max(e, 1 - Math.hypot(x - a, z - b) / g + n * 1.6); return e; }
const FERN = 424;                                      // so weit reicht das Land
// Wie groß sind die Stufen in der Kachel (a, b)? vorn, wo die Kamera am Anfang hinschaut, feiner
function stufe(a, b){ const x = a * 8 + 3.5, z = b * 8 + 3.5, r = Math.hypot(x, z); return r < 46 ? 1 : r < 104 ? 2 : r < 160 || (r < 290 && z < 0 && Math.abs(x) < -z * .9) ? 4 : 8; }
export function hoeheBei(welt, x, z){
  if (Math.hypot(x, z) <= 12) return 0; const g = stufe(Math.floor(x / 8), Math.floor(z / 8));
  const h = (HOEHEN[welt] || HOEHEN.wiese)(...(g > 1 ? [x, z].map(w => Math.floor(w / g) * g + (g - 1) / 2) : [x, z])), hoch = g > 4 ? 4 : g > 2 ? 2 : 1;
  return h === NICHTS || g < 4 ? Math.round(h) : welt !== "ende" && h < -.5 ? -2 : Math.round(h / hoch) * hoch;
}
// Was wächst auf dem Block (x, z)? null oder [Kachel, Breite, Höhe]. Auch für krater.js, damit die Wiese überall gleich aussieht.
export function bewuchsBei(welt, x, z){
  const p = (BEWUCHS[welt] || BEWUCHS.wiese)(x, z); if (!p) return null;
  // Vor der Kamera bleibt alles niedrig und locker, sonst verdeckt es den Skin und den Text
  if (z > -30 && z < 10 && Math.abs(x) < 2.6 + Math.max(0, z) * .35){ if (streu(x, z, 45) < (z > 0 ? .62 : .5) || p[2] > 1.2) return null; const g = z > 0 ? .5 : .72; return [p[0], p[1] * g, p[2] * g]; }
  return p;
}
// Der oberste Block in der Mitte, für krater.js
export const obenBei = (welt, x, z) => (WELTEN[welt] || WELTEN.wiese).oben(x, z, 0, 0);
const BLUMEN = ["loewenzahn", "margerite", "mohn", "kornblume", "tulpe-rosa", "margerite", "tulpe", "orchidee"];
const BEWUCHS = {
  wiese(x, z){
    const w = streu(x, z, 40), a = Math.round(x / 7), b = Math.round(z / 7), weit = Math.hypot(x - a * 7 - 2 * streu(a, b, 46), z - b * 7 - 2 * streu(a, b, 47)), g = streu(x, z, 44);
    if (streu(a, b, 41) < .5 && w < .7 - weit * .17) return [BLUMEN[Math.floor(streu(a, b, 42) * 8)], .8, .7 + g * .25];                    // Blumen stehen in Gruppen
    const dicht = .3 + .34 * wellig(x / 6, z / 6, 43); if (w > 1 - dicht) return w > .985 ? ["farn", 1, 1] : dicht > .5 && w > .86 ? ["gras-unten", 1, 1.5 + g * .3] : ["gras-kurz", .75 + g * .35, .5 + g * .5];
    return null;
  },
  wueste(x, z){ const w = streu(x, z, 40), g = streu(x, z, 44), o = oase(x, z); if (o < 1.55 + g * .3) return w < .5 ? ["gras-kurz", .8 + g * .3, .6 + g * .5] : w < .56 ? ["farn", 1, 1] : w > .97 ? ["orchidee", .8, .8] : null; return w > .986 - .02 * wellig(x / 9, z / 9, 41) ? ["toter-busch", .9, .7 + g * .3] : null; },
  schnee(x, z){ const w = streu(x, z, 40), g = streu(x, z, 44), dicht = .05 + .09 * wellig(x / 8, z / 8, 43); return w < dicht ? ["gras-kurz", .7, .3 + g * .35] : w > .985 ? ["farn", .9, .8] : w > .975 ? ["toter-busch", .8, .7] : null; },
  nether(x, z){ const w = streu(x, z, 40), g = streu(x, z, 44), oben = WELTEN.nether.oben(x, z, 0, 0), dicht = .34 + .3 * wellig(x / 6, z / 6, 43);
    if (oben === "karmesin") return w < dicht ? ["karmesinwurzeln", .8 + g * .3, .5 + g * .5] : w > .965 ? ["karmesinpilz", .9, .7 + g * .3] : null;
    if (oben === "wirr") return w < dicht * .6 ? ["wirrwurzeln", .8 + g * .3, .5 + g * .5] : w < dicht * 1.3 ? ["nethersprossen", .9, .5 + g * .4] : w > .97 ? ["wirrpilz", .9, .7 + g * .3] : null; return oben === "netherrack" && w > .99 ? ["feuer", 1, 1] : null; },
  ende(x, z){ const w = streu(x, z, 40), g = streu(x, z, 44); return wellig(x / 5, z / 5, 43) > .45 && w < .3 ? ["amethystknospe", .7 + g * .4, .4 + g * .5] : null; }
};

// ---------- Netz für alles, was weiter weg ist: große Flächen, wenige Ecken ----------
function sammler(platz = 24000){
  let ort = new Float32Array(platz * 3), rest = new Uint8Array(platz * 12), uv = new Uint16Array(platz * 2), index = new Uint32Array(platz * 1.5), n = 0, m = 0;
  const groesser = (a, l) => { const b = new a.constructor(l); b.set(a); return b; };
  // Vier Ecken gegen den Uhrzeiger: links unten, rechts unten, rechts oben, links oben. b, h: so viele Blöcke breit und hoch. e: Schatten in den vier Ecken
  function flaeche(p, nx, ny, nz, b, h, kachel, e0 = 1, e1 = e0, e2 = e0, e3 = e0, warm = 0){
    if ((n + 4) * 3 > ort.length){ const l = ort.length / 3 * 2; ort = groesser(ort, l * 3); rest = groesser(rest, l * 12); uv = groesser(uv, l * 2); index = groesser(index, l * 1.5); }
    ort.set(p, n * 3); const e = [e0, e1, e2, e3];
    for (let k = 0; k < 4; k++){ const i = (n + k) * 12, j = (n + k) * 2; rest[i] = nx * 127; rest[i + 1] = ny * 127; rest[i + 2] = nz * 127; rest[i + 4] = kachel; rest[i + 5] = e[k] * 255; rest[i + 6] = 255; rest[i + 8] = warm; rest[i + 9] = warm * .6; rest[i + 10] = warm * .3; uv[j] = k === 1 || k === 2 ? b : 0; uv[j + 1] = k < 2 ? h : 0; }
    const d = e0 + e2 < e1 + e3 ? 1 : 0; index[m++] = n + d; index[m++] = n + 1 + d; index[m++] = n + 2 + d; index[m++] = n + d; index[m++] = n + 2 + d; index[m++] = n + (3 + d) % 4; n += 4;
  }
  const oben = (x0, z0, x1, z1, y, k, e0, e1, e2, e3, w) => flaeche([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z0], 0, 1, 0, x1 - x0, z1 - z0, k, e0, e1, e2, e3, w);
  const unten = (x0, z0, x1, z1, y, k, e) => flaeche([x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z1], 0, -1, 0, x1 - x0, z1 - z0, k, e);
  // Seite: 0 vorn (+z), 1 hinten, 2 rechts (+x), 3 links
  function seite(art, a, b, wo, y0, y1, k, u = 1, o = 1, w = 0){ const h = Math.max(1, Math.round(y1 - y0)), l = b - a;
    if (art === 0) flaeche([a, y0, wo, b, y0, wo, b, y1, wo, a, y1, wo], 0, 0, 1, l, h, k, u, u, o, o, w); else if (art === 1) flaeche([b, y0, wo, a, y0, wo, a, y1, wo, b, y1, wo], 0, 0, -1, l, h, k, u, u, o, o, w);
    else if (art === 2) flaeche([wo, y0, b, wo, y0, a, wo, y1, a, wo, y1, b], 1, 0, 0, l, h, k, u, u, o, o, w); else flaeche([wo, y0, a, wo, y0, b, wo, y1, b, wo, y1, a], -1, 0, 0, l, h, k, u, u, o, o, w); }
  const quader = (x0, y0, z0, x1, y1, z1, k, ko = k, u = .6, w = 0, eo = 1) => { seite(0, x0, x1, z1, y0, y1, k, u, 1, w); seite(1, x0, x1, z0, y0, y1, k, u, 1, w); seite(2, z0, z1, x1, y0, y1, k, u, 1, w); seite(3, z0, z1, x0, y0, y1, k, u, 1, w); oben(x0, z0, x1, z1, y1, ko, eo, eo, eo, eo, w); };
  return { oben, unten, seite, quader, get dreiecke(){ return m / 3; },
    form(){ const teil = von => { const a = new Uint8Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) a[i * 4 + k] = rest[i * 12 + von + k]; return a; }; return { ort: [ort.slice(0, n * 3), 3], normale: [new Int8Array(teil(0).buffer), 4, true], uv: [uv.slice(0, n * 2), 2], daten: [teil(4), 4], licht: [teil(8), 4, true], index: index.slice(0, m) }; } };
}

// ---------- Aussehen ----------
// uKarte: Übersicht von oben, ein Punkt je 8 Blöcke. rot: bis zu dieser Höhe liegt alles im Schatten von Bergen und Wäldern. grün: trocken oder saftig. blau: heller oder dunkler
// Unsichtbares Licht, zum Beispiel in einer Laterne. schneelaub: Nadeln mit Schnee darauf
const LICHT = { schein: [.6, .33, .12], stube: [2.6, 1.45, .55], glut: [1.5, .42, .07], stern: [.62, .42, .95] }, SCHEIN = "schein"; for (const n in LICHT){ LAMPEN[n] = LICHT[n]; DURCHSICHTIG.add(n); }
SEITEN.schneelaub = ["schnee", "fichtenlaub", "fichtenlaub"]; DURCHSICHTIG.add("schneelaub");
const KRONEN = new Set(["eichenlaub", "schneelaub", "netherwarzen", "wirrwarzen"]);
const LAND_STOFF = `uniform sampler2D uKarte; uniform vec3 uTrocken; uniform float uDicht;
// Weit weg und im Weltall geht das Land in den Himmel über, ohne Rand
void weg(inout Stoff s, float w){ if (w <= 0.) return; vec3 r = normalize(vOrt - uKamera), t = nebel(vec3(0.), vOrt), d = nebel(vec3(1.), vOrt) - t; s.farbe *= 1. - w; s.leuchten = s.leuchten * (1. - w) + w * (himmel(r) - t) / max(d, vec3(.02)); s.rau = mix(s.rau, 1., w); }
float ferne(){ return max(smoothstep(300., 412., length(vOrt.xz)) * (1. - uLeere), smoothstep(.55, .95, uAll)); }
void land(inout Stoff s){
  if (uDicht > .5){ s.farbe = mix(vec3(.012, .03, .006), s.farbe, clamp(s.deck, 0., 1.)); s.deck = 1.; }
  vec4 k = texture(uKarte, vOrt.xz / 1024. + .5); float r = length(vOrt.xz), nah = smoothstep(9., 17., r);
  if (s.flach.y > .5) s.farbe *= mix(vec3(1.), mix(vec3(1.), uTrocken, smoothstep(.35, .8, k.g)) * (.72 + .56 * k.b), nah);
  vec2 b = abs((uSchattenB * vec4(vOrt, 1.)).xy); float aussen = uSchattenR.w > .5 ? smoothstep(.8, .97, max(b.x, b.y)) : 1.;
  float zu = aussen * (1. - smoothstep(-1.2, 1.2, vOrt.y - (k.r * 96. - 8.))); if (zu > 0.){ float m = 1. - .96 * zu; s.farbe *= m; s.frei /= m; s.warm /= m; s.rau = 1.; }
  weg(s, ferne());
}
void stoff(inout Stoff s){ block(s); land(s); }`;
// Wasser und Eis: spiegelt den Himmel und (ab mittlerer Qualität) auch Bäume und Häuser. Man sieht bis zum Grund, je tiefer, desto dunkler
const NASS = `${BLOCK_STOFF}uniform sampler2D uKarte; uniform vec3 uTief, uKlar, uTrocken; uniform float uEis, uDicht;
${LAND_STOFF.match(/void weg[\s\S]*?\n(?=void land)/)[0].replace("float ferne", "\nfloat ferne")}
float welle(vec2 p){ return hRausch(vec3(p * .055, uZeit * .021)) + .5 * hRausch(vec3(p.yx * .13 + uZeit * .012, .3 + uZeit * .03)) + .22 * hRausch(vec3(p * .31 - uZeit * .02, .7)); }
void stoff(inout Stoff s){
  vec3 weg0 = vOrt - uKamera; float d = length(weg0); weg0 /= d; vec3 n; vec2 q = vOrt.xz; float ruhe = 1. / (1. + d * .012);
  if (uEis > .5){ block(s); n = normalize(mix(vec3(0., 1., 0.), s.normale, .10)); n = normalize(n + (vec3(rausch(vOrt * .7), .5, rausch(vOrt.zyx * .7 + 7.)) - .5) * .03); }
  else { float e = .12, h = welle(q); n = normalize(vec3((h - welle(q + vec2(e, 0.))) / e * .5 * ruhe, 1., (h - welle(q + vec2(0., e))) / e * .5 * ruhe)); }
  float nv = max(dot(n, -weg0), 0.), f = .02 + .98 * pow(1. - nv, 5.); vec3 r = reflect(weg0, n); r.y = abs(r.y) + .001;
  vec3 bild = himmel(r); vec2 uv = gl_FragCoord.xy / uBild;
  if (uStufe > .5 && d < 170.){                       // Spiegelbild: dem Strahl im fertigen Bild folgen, bis er etwas trifft
    float t = .25 + korn(gl_FragCoord.xy) * .4, alt = 0.;
    for (int i = 0; i < 22; i++){ vec4 p = uSichtProj * vec4(vOrt + r * t, 1.); vec3 c = p.xyz / p.w * .5 + .5; if (p.w < 0. || any(greaterThan(abs(c.xy - .5), vec2(.5)))) break;
      float z = textureLod(uTiefe, c.xy, 0.).r; if (z < c.z){ vec3 o = ortAus(c.xy, z); float dick = distance(o, uKamera) - distance(vOrt + r * t, uKamera); if (dick > -(t - alt) * 2.5 - .6 && o.y > vOrt.y - .1){ vec2 a = abs(c.xy - .5) * 2.; bild = mix(bild, min(textureLod(uSzene, c.xy, 0.).rgb, vec3(20.)), 1. - smoothstep(.8, 1., max(a.x, a.y))); break; } }
      alt = t; t *= 1.32; t += .1; }
  }
  vec3 grund = ortAus(uv, texelFetch(uTiefe, ivec2(gl_FragCoord.xy), 0).r), innen;
  if (uEis > .5){ innen = s.farbe * (uLichtOben * .9 + uSonneFarbe * max(uSonne.y, 0.) * schatten(vOrt, s.flach) * uSonnenschein); f = max(f, .12); }
  else {
    vec2 u2 = uv + n.xz * .05 * min(1., distance(grund, vOrt)) / (1. + d * .06); vec3 g2 = ortAus(u2, textureLod(uTiefe, u2, 0.).r); if (g2.y < vOrt.y - .02){ grund = g2; uv = u2; }
    vec3 durch = exp(-distance(grund, vOrt) * uKlar); innen = textureLod(uSzene, uv, 0.).rgb * durch + uTief * (uLichtOben + uSonneFarbe * .25 * uSonnenschein) * (1. - durch);
    float ufer = 1. - smoothstep(0., .5, vOrt.y - grund.y + (welle(q * 3.) - .8) * .5); innen += ufer * .16 * (uLichtOben + uSonneFarbe * .3);
  }
  s.farbe = vec3(0.); s.ecke = 0.; s.warm = vec3(0.); s.normale = n; s.rau = uEis > .5 ? .16 : .13; s.durch = 0.; s.deck = 1.; s.leuchten = mix(innen, bild, f); weg(s, ferne());
}`;
const GLUT = `${BLOCK_STOFF}${LAND_STOFF.replace("void stoff(inout Stoff s){ block(s); land(s); }", "")}
void stoff(inout Stoff s){ block(s); float a = rausch(vec3(vOrt.xz * .22, uZeit * .12)), b = rausch(vec3(vOrt.xz * .9 + 5., uZeit * .3)); s.leuchten = s.farbe * s.farbe * (2. + 9. * a * a * (.6 + .8 * b)) + vec3(.5, .09, .01) * a * a; s.farbe *= .2; weg(s, ferne()); }`;

// ---------- Welten ----------
// oben: Block ganz oben, tiefer: der darunter. wald: wie dicht stehen Bäume (0 bis 1). krone: Kachel, Höhe
const flecken = (x, z, n, g = 30) => wellig(x / g, z / g, n) + .4 * wellig(x / g * 2.7, z / g * 2.7, n + 1);
const WELTEN = {
  wiese: {
    trocken: [1.16, .98, .56], tief: [.006, .03, .034], klar: [.55, .22, .2], nass: "wasser",
    oben: (x, z, h, steil) => h < 0 ? "kies" : h > 52 + 6 * wellig(x / 9, z / 9, 21) ? "schnee" : steil > 2.6 || h > 40 ? "stein" : "gras", tiefer: (x, z, h) => h > 26 ? "stein" : "erde",
    wald: (x, z, h, r) => h < 1 || h > 34 ? 0 : weich(-.15, .3, flecken(x, z, 31, 34)) * weich(38, 60, r) * (1 - (r < 170 ? gasse(x, z, r) : 0)),
    bauen: baueWiese, baum: laubbaum, dach: () => "eichenlaub"
  },
  wueste: {
    trocken: [1.1, .93, .8], tief: [.01, .06, .06], klar: [.5, .16, .15], nass: "wasser",
    oben: (x, z, h, steil) => h < 0 ? "sand" : oase(x, z) < 1.5 + .25 * wellig(x / 4, z / 4, 16) ? "gras" : steil > 2.4 || (h > 3 && h <= pyramide(x, z) + 3) ? "sandstein" : "sand", tiefer: (x, z, h) => h > 2 || pyramide(x, z) > 0 ? "sandstein" : "sand",
    wald: (x, z, h, r) => h < 1 || pyramide(x, z) > -4 ? 0 : .22 * weich(-.3, .5, flecken(x, z, 31, 50)) * weich(250, 150, r), bauen: baueWueste, baum: fernKaktus
  },
  schnee: {
    trocken: [.93, .97, 1.05], tief: [.01, .04, .06], klar: [.5, .2, .15], nass: "eis",
    oben: (x, z, h, steil) => h < 0 ? "kies" : steil > 2.8 ? "stein" : "schneegras", tiefer: (x, z, h) => h > 18 ? "stein" : "erde",
    wald: (x, z, h, r) => h < 1 || h > 40 ? 0 : weich(-.25, .25, flecken(x, z, 31, 34)) * weich(38, 60, r) * (1 - (r < 170 ? gasse(x, z, r) : 0)), bauen: baueSchnee, baum: fernTanne, dach: () => "schneelaub"
  },
  nether: {
    trocken: [1.12, .9, .85], tief: [0, 0, 0], klar: [1, 1, 1], nass: "lava",
    oben: (x, z, h, steil) => h < 0 ? "magma" : saeulen(x, z) > .3 ? "basalt" : steil > 2.6 ? "netherrack" : wirrwald(x, z) ? "wirr" : wellig(x / 20, z / 20, 17) > .55 ? "netherrack" : "karmesin", tiefer: (x, z) => saeulen(x, z) > .3 ? "basalt" : "netherrack",
    wald: (x, z, h, r) => h < 1 || saeulen(x, z) > .1 ? 0 : weich(-.2, .3, flecken(x, z, 31, 34)) * weich(38, 60, r), bauen: baueNether, baum: fernPilz, dach: (x, z) => wirrwald(x, z) ? "wirrwarzen" : "netherwarzen", fern: fernNether
  },
  ende: {
    trocken: [.96, .92, 1.05], tief: [0, 0, 0], klar: [1, 1, 1], nass: "",
    oben: () => "endstein", tiefer: () => "endstein", unten: (x, z) => -5 - 34 * Math.max(0, insel(x, z)) + (Math.hypot(x, z) > 125 ? HOEHEN.ende(x, z) : 0),
    wald: (x, z, h, r) => h < 1 && r < 125 ? 0 : .5 * weich(-.2, .5, flecken(x, z, 31, 30)) * weich(40, 60, r), bauen: baueEnde, baum: fernChorus, fern: fernEnde
  }
};

// ---------- Bäume und Häuser in echten Blöcken ----------
const fuelle = (r, x0, x1, y0, y1, z0, z1, name) => { for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) name ? r.setze(x, y, z, name) : r.nimm(x, y, z); };
// Eine runde Krone: Mitte und Halbmesser, am Rand ausgefranst
function krone(r, x, y, z, a, h, laub, dicht = 1.05){ const o = Math.ceil(a), p = Math.ceil(h); for (let j = -p; j <= p; j++) for (let k = -o; k <= o; k++) for (let i = -o; i <= o; i++){ const d = Math.hypot(i / a, j / h, k / a); if (d < dicht - .3 * streu(x + i, z + k, y + j) && !r.was(x + i, y + j, z + k)) r.setze(x + i, y + j, z + k, laub); } }
function eiche(r, x, y, z, hoch = 5, a = 2.6, stamm = "stamm", laub = "eichenlaub"){ for (let j = 0; j < hoch; j++) r.setze(x, y + j, z, stamm); krone(r, x, y + hoch, z, a, a * .82, laub); }
// Alter Baum mit Ästen und mehreren Kronen
function grosseEiche(r, x, y, z, hoch = 8, n = 5){
  for (let j = 0; j < hoch; j++) r.setze(x, y + j, z, "stamm"); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (streu(x + a, z + b, 50) > .35) r.setze(x + a, y, z + b, "stamm");
  for (let i = 0; i < n; i++){ const w = i / n * 6.283 + streu(x, z, i) * 1.2, l = 2.4 + streu(x, z, i + 9) * 1.8, k = hoch - 2 - Math.floor(streu(x, z, i + 20) * 3); for (let t = 1; t <= l; t++) r.setze(Math.round(x + Math.cos(w) * t), y + k + Math.floor(t / 2), Math.round(z + Math.sin(w) * t), "stamm"); krone(r, Math.round(x + Math.cos(w) * l), y + k + 2, Math.round(z + Math.sin(w) * l), 2.7, 1.9, "eichenlaub"); }
  krone(r, x, y + hoch + 1, z, 3.2, 2.4, "eichenlaub");
}
// Pfosten mit Laterne. Das Licht macht ein unsichtbarer Block
function laterne(r, x, y, z, hoch = 2){ for (let j = 0; j < hoch; j++) r.kasten([x, y + j + .5, z], [.25, 1, .25], "fichte"); r.kasten([x, y + hoch + .22, z], [.375, .4375, .375], "laterne-teile"); r.kasten([x, y + hoch + .5, z], [.25, .125, .25], "schwarzstein"); r.setze(x, y + hoch, z, SCHEIN); }
const haenge = (r, x, y, z) => { r.kasten([x, y + .42, z], [.375, .4375, .375], "laterne-teile"); r.kasten([x, y + .82, z], [.1, .36, .1], "schwarzstein"); r.setze(x, y, z, SCHEIN); };
function zaun(r, x0, z0, x1, z1, y, holz = "bretter"){ const n = Math.max(Math.abs(x1 - x0), Math.abs(z1 - z0)), a = Math.sign(x1 - x0), b = Math.sign(z1 - z0); for (let i = 0; i <= n; i++){ const x = x0 + a * i, z = z0 + b * i, h = typeof y === "function" ? y(x, z) : y; r.kasten([x, h + .5, z], [.25, 1, .25], holz); if (i < n) for (const k of [.42, .8]) r.kasten([x + a / 2, h + k, z + b / 2], [a ? .8 : .14, .16, b ? .8 : .14], holz); } }

// Haus, die Fenster schauen zur Kamera
function haus(r, x, y, z, wand = "bretter", ecke = "stamm", schnee = false){
  fuelle(r, x - 5, x + 5, y - 2, y - 1, z - 4, z + 4, "kopfstein"); fuelle(r, x - 5, x + 5, y, y, z - 4, z + 4, "kopfstein"); fuelle(r, x - 5, x + 5, y + 1, y + 3, z - 4, z + 4, wand); fuelle(r, x - 4, x + 4, y, y + 3, z - 3, z + 3, null);
  for (const a of [-5, 5]) for (const b of [-4, 4]) fuelle(r, x + a, x + a, y, y + 3, z + b, z + b, ecke); for (const b of [-4, 4]) fuelle(r, x - 5, x + 5, y + 4, y + 4, z + b, z + b, ecke);
  for (let k = 0; k <= 5; k++){ for (const b of [-5 + k, 5 - k]) fuelle(r, x - 6, x + 6, y + 4 + k, y + 4 + k, z + b, z + b, "fichtenbretter"); if (k < 5) for (const a of [-5, 5]) fuelle(r, x + a, x + a, y + 4 + k, y + 4 + k, z - 4 + k, z + 4 - k, wand); }
  for (const a of [-4, -3, 3, 4]) fuelle(r, x + a, x + a, y + 1, y + 2, z + 4, z + 4, "glas"); fuelle(r, x + 5, x + 5, y + 1, y + 2, z - 1, z + 1, "glas"); fuelle(r, x - 5, x - 5, y + 1, y + 2, z - 1, z + 1, "glas"); r.setze(x + 5, y + 6, z, "glas"); r.setze(x - 5, y + 6, z, "glas");
  r.setze(x, y, z + 4, "tuer-unten"); r.setze(x, y + 1, z + 4, "tuer-oben"); fuelle(r, x - 4, x + 4, y + 4, y + 4, z - 3, z + 3, "bretter"); for (const a of [-3, 3]) r.setze(x + a, y + 2, z + 1, "stube"); fuelle(r, x - 4, x + 4, y, y + 1, z - 3, z - 3, "buecherregal"); r.setze(x, y + 5, z, "glowstone");
  fuelle(r, x + 3, x + 4, y + 5, y + 10, z - 2, z - 2, "kopfstein");
  // Vordach mit Laternen
  for (const a of [-2, 2]){ for (let j = 0; j < 3; j++) r.kasten([x + a, y + j + .5, z + 6], [.3, 1, .3], "fichte"); haenge(r, x + a, y + 2, z + 5); } fuelle(r, x - 2, x + 2, y + 3, y + 3, z + 5, z + 6, "fichtenbretter");
  if (schnee){ for (let k = 0; k <= 5; k++) for (const b of new Set([-5 + k, 5 - k])) r.kasten([x, y + 5.13 + k, z + b], [13.1, .26, 1.1], "schnee"); r.kasten([x, y + 4.12, z + 5.5], [5.1, .24, 2.1], "schnee"); r.kasten([x + 3.5, y + 11.1, z - 2], [2.1, .2, 1.1], "schnee"); }
}
// Weg vom Haus herunter zur Mitte, daneben Laternen
function weg(r, H, frei, x, z, belag = "pfad"){
  let wx = x; for (let k = z + 5; k <= -10; k++){ const t = (k - z - 5) / (-10 - z - 5); wx = misch(x, -3.4, t * t * (3 - 2 * t)) + Math.sin(k * .45) * 1.1 * Math.sin(t * Math.PI); for (const a of [0, 1]){ const px = Math.round(wx) - a, h = H(px, k); r.setze(px, h - 1, k, belag); frei.add(px + "," + k); } if ((k & 7) === 1) laterne(r, Math.round(wx) - 3, H(Math.round(wx) - 3, k), k); }
}
function baueWiese(r, H, frei){
  const x = -15, z = -36; haus(r, x, H(x, z), z); weg(r, H, frei, x, z);
  // Garten: Zaun, Kürbisse, Heu
  const g = (a, b) => H(a, b); zaun(r, x + 8, z - 3, x + 8, z + 4, g); zaun(r, x + 8, z + 4, x + 10, z + 4, g); for (const [a, b, n] of [[7, 2, "kuerbis"], [7, 0, "kuerbis"], [7, 3, "kuerbislicht"], [9, 2, "kuerbis"], [-8, 2, "heu"], [-9, 2, "heu"], [-8, 1, "heu"]]) r.setze(x + a, H(x + a, z + b), z + b, n); r.setze(x - 8, H(x - 8, z + 2) + 1, z + 2, "heu");
  // Weizenfeld rechts
  for (let b = -34; b <= -20; b++) for (let a = 15; a <= 29; a++){ const h = H(a, b), rand = a === 15 || a === 29 || b === -34 || b === -20; frei.add(a + "," + b); if (rand){ if ((a + b) % 7 === 0) laterne(r, a, h, b, 1); else r.kasten([a, h + .5, b], [.25, 1, .25], "bretter"); if (a < 29 && (b === -34 || b === -20)) for (const k of [.42, .8]) r.kasten([a + .5, (h + H(a + 1, b)) / 2 + k, b], [.8, .16, .14], "bretter"); if (b < -20 && (a === 15 || a === 29)) for (const k of [.42, .8]) r.kasten([a, (h + H(a, b + 1)) / 2 + k, b + .5], [.14, .16, .8], "bretter"); }
    else if (a === 22){ r.setze(a, h - 1, b, "wasser"); } else { r.setze(a, h - 1, b, "acker"); r.pflanze(a, h - .06, b, "weizen", { gross: [1, 1.05] }); } }
  // Am See: Schilf, Seerosen und ein Steg
  for (let b = -26; b <= -4; b++) for (let a = -40; a <= -13; a++){ const h = H(a, b), nahe = h < 0 ? 0 : Math.min(H(a + 1, b), H(a - 1, b), H(a, b + 1), H(a, b - 1)), w = streu(a, b, 61); if (h < 0 && w < .1) r.pflanze(a, -.1, b, "seerose", { gross: [1, 1], flach: true }); if (h === 0 && nahe < 0 && wellig(a / 4, b / 4, 62) > .05 && w < .42){ frei.add(a + "," + b); const hoch = 1 + Math.floor(w * 7.1); for (let k = 0; k < hoch; k++) r.pflanze(a, k, b, "zuckerrohr", { wehen: .25 }); } }
  for (let a = -23; a <= -13; a++) for (const b of [-13, -12]) if (H(a, b) < 1){ r.kasten([a, .07, b], [1, .14, 1], "fichtenbretter"); frei.add(a + "," + b); } laterne(r, -23, 0, -13, 1);
  // Büsche und bemooste Steine
  for (const [a, b] of [[-9, -18], [-10, -18], [-20, -29], [9, -26], [10, -26], [10, -27], [-19, -45], [13, -5], [14, -5], [-22, -5], [-31, -27], [19, -15]]) r.setze(a, H(a, b), b, "eichenlaub"); for (const [a, b, n] of [[-8, -15, 2], [8, -8, 1], [-24, -28, 2], [9, -31, 2], [17, 3, 2], [-13, -25, 1]]){ const h = H(a, b); r.setze(a, h, b, "kopfstein-moos"); if (n > 1){ r.setze(a + 1, H(a + 1, b), b, "kopfstein-moos"); r.setze(a, h, b - 1, "kopfstein"); } }
  // Bäume: links und rechts als Rahmen, dazwischen locker
  grosseEiche(r, -11, H(-11, -6), -6, 8, 6); grosseEiche(r, -34, H(-34, -34), -34, 9, 6); eiche(r, 10, H(10, -43), -43, 6, 3);
  for (const [a, b, n] of [[10, -11, 7], [13, -15, 8], [9.6, -19, 6], [16, -10, 7], [12, 9, 7], [-30, -31, 7], [-26, -37, 6]]){ const c = Math.round(a); eiche(r, c, H(c, b), b, n, 2.2, "birke", "birkenlaub"); }
  for (const [a, b, n] of [[-22, -42, 6], [12, -39, 6], [33, -14, 6], [-13, 12, 6], [22, 6, 5], [30, 12, 6], [-24, 20, 6], [4, 26, 6], [-8, 32, 5], [18, 30, 6], [-38, 8, 6], [37, -36, 6]]) eiche(r, a, H(a, b), b, n, 2.7);
}

// ---------- Wüste: Tempel, Oase mit Palmen, Kakteen ----------
function palme(r, x, y, z, hoch, nx, nz){
  let a = x, b = z; for (let j = 0; j < hoch; j++){ const o = Math.round((j / hoch) ** 2 * 2); a = x + nx * o; b = z + nz * o; r.setze(a, y + j, b, "stamm"); }
  const k = y + hoch; r.setze(a, k, b, "eichenlaub"); for (const [p, q] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) for (let t = 1; t <= (p && q ? 2 : 4); t++) r.setze(a + p * t, k - (t > 3 ? 2 : t > 2 || (p && q && t > 1) ? 1 : 0), b + q * t, "eichenlaub");
}
function kaktus(r, x, y, z, hoch, arm){ for (let j = 0; j < hoch; j++) r.kasten([x, y + j + .5, z], [.875, 1, .875], "kaktus"); if (arm){ r.kasten([x + arm, y + 1.5, z], [1, .75, .75], "kaktus"); r.kasten([x + arm, y + 2.3, z], [.75, .9, .75], "kaktus"); } r.pflanze(x, y + hoch, z, "kaktusbluete", { gross: [.8, .8], wehen: 0 }); }
function baueWueste(r, H, frei){
  const x = -18, z = -41, y = H(x, z), s = "sandstein";
  // Tempel: breite Stufen, Halle mit Säulen, zwei Türme mit Feuerschalen
  fuelle(r, x - 9, x + 9, y - 1, y, z - 5, z + 7, s); fuelle(r, x - 3, x + 3, y, y, z + 8, z + 8, s); fuelle(r, x - 6, x + 6, y + 1, y + 6, z - 5, z + 3, s); fuelle(r, x - 5, x + 5, y + 1, y + 5, z - 4, z + 2, null); for (let k = 0; k < 4; k++) fuelle(r, x - 6 + k * 1.5 | 0, x + 6 - (k * 1.5 | 0), y + 7 + k, y + 7 + k, z - 5 + k, z + 3 - k, s);
  fuelle(r, x - 1, x + 1, y + 1, y + 3, z + 3, z + 3, null); r.nimm(x, y + 4, z + 3); for (const a of [-4, 4]){ fuelle(r, x + a, x + a, y + 2, y + 4, z + 3, z + 3, null); r.setze(x + a, y + 3, z + 1, "stube"); } r.setze(x, y + 2, z, "stube"); r.setze(x, y + 5, z - 2, "glowstone");
  for (const a of [-4, -2, 2, 4]) fuelle(r, x + a, x + a, y + 1, y + 4, z + 6, z + 6, s); fuelle(r, x - 5, x + 5, y + 5, y + 5, z + 4, z + 6, s); fuelle(r, x - 3, x + 3, y + 6, y + 6, z + 5, z + 6, s); r.setze(x, y + 7, z + 6, "gold");
  for (const a of [-8, 8]){ fuelle(r, x + a - 1, x + a + 1, y + 1, y + 9, z + 2, z + 4, s); for (const p of [-1, 1]) for (const q of [-1, 1]) r.setze(x + a + p, y + 10, z + 3 + q, s); r.setze(x + a, y + 10, z + 3, "schwarzstein"); r.pflanze(x + a, y + 11, z + 3, "feuer", { gross: [1.2, 1.4], wehen: .3 }); r.setze(x + a, y + 11, z + 3, "stube"); fuelle(r, x + a, x + a, y + 4, y + 7, z + 4, z + 4, "gold"); }
  weg(r, H, frei, x, z + 4, "kies");
  // Oase: Palmen, Schilf und Gras rund ums Wasser
  for (const [a, b, n, p, q] of [[-14, -14, 7, -1, 0], [-16, -20, 8, 1, 0], [-31, -20, 8, 1, 0], [-34, -11, 7, 1, 0], [-22, -6, 6, 0, -1], [-27, -5, 8, 0, -1], [-18, -7, 9, 1, 0], [11, -14, 7, 1, 0], [13, -17, 9, 0, -1]]) palme(r, a, H(a, b), b, n, p, q);
  schilf(r, H, frei, -36, -13, -22, -4);
  for (const [a, b, n, arm] of [[8, -9, 3, 1], [-9, -10, 2, 0], [17, -8, 4, -1], [10, -25, 4, 1], [15, -31, 3, 0], [-10, -26, 3, -1], [22, -22, 5, 1], [-8, 11, 3, 1], [14, 12, 4, -1], [28, -35, 4, 1], [33, -12, 3, 0], [-40, -30, 4, 1], [20, 28, 3, 1], [-24, 24, 4, 0]]) kaktus(r, a, H(a, b), b, n, arm);
  // Felsen und ein Steinbogen
  for (const [a, b, g] of [[19, -27, 3.4], [23, -30, 4.2], [-9, -20, 1.6], [12, -5, 1.4], [-30, -31, 3]]) krone(r, a, H(a, b), b, g, g * .8, s, 1.1);
  for (let w = 0; w <= 24; w++){ const t = w / 24 * Math.PI; krone(r, Math.round(33 - Math.cos(t) * 9), Math.round(Math.sin(t) * 10), -40 + Math.round(Math.cos(t) * 2), 2, 1.7, s, 1.15); }
}
function schilf(r, H, frei, x0, x1, z0, z1){ for (let b = z0; b <= z1; b++) for (let a = x0; a <= x1; a++) if (H(a, b) === 0 && Math.min(H(a + 1, b), H(a - 1, b), H(a, b + 1), H(a, b - 1)) < 0){ const w = streu(a, b, 61); if (wellig(a / 4, b / 4, 62) < .05 || w > .42) continue; frei.add(a + "," + b); for (let k = 0; k < 1 + Math.floor(w * 7.1); k++) r.pflanze(a, k, b, "zuckerrohr", { wehen: .25 }); } }
function fernKaktus(m, x, y, z, w){ if (w > .75) return m.quader(x - 1.5, y, z - 1.5, x + 1.5 + (w > .9 ? 1 : 0), y + 2, z + 1.5, KACHEL.sandstein); m.quader(x - .45, y, z - .45, x + .45, y + 2 + Math.floor(w * 3.9), z + .45, KACHEL.kaktus, KACHEL["kaktus-oben"]); }

// ---------- Schnee: Tannen, Hütte, Eisspitzen ----------
function tanne(r, x, y, z, hoch){
  for (let j = 0; j < hoch; j++) r.setze(x, y + j, z, "fichte"); const n = hoch - 2; r.setze(x, y + hoch, z, "schneelaub");
  for (let j = 0; j < n; j++){ const a = j === 0 ? 1 : Math.min(3, 1 + (j >> 1)) - (j % 2 ? 0 : 1) * (j > 2 ? 1 : 0), k = y + hoch - 1 - j; for (let q = -a; q <= a; q++) for (let p = -a; p <= a; p++) if ((p || q) && Math.abs(p) + Math.abs(q) <= a + (a > 1 ? 1 : 0) && !r.was(x + p, k, z + q)) r.setze(x + p, k, z + q, r.was(x + p, k + 1, z + q) ? "fichtenlaub" : "schneelaub"); }
}
function baueSchnee(r, H, frei){
  const x = -15, z = -36; haus(r, x, H(x, z), z, "fichtenbretter", "fichte", true); weg(r, H, frei, x, z, "kies");
  for (const [a, b] of [[7, 2], [8, 2], [9, 2], [8, 1]]) r.setze(x + a, H(x + a, z + b), z + b, "fichte"); r.setze(x + 8, H(x + 8, z + 2) + 1, z + 2, "fichte");
  for (const [a, b, n] of [[-12, -3, 13], [-20, -6, 10], [-11, -17, 7], [10, -14, 9], [13, -5, 14], [14, -20, 12], [21, -9, 10], [10, -25, 8], [-25, -31, 11], [-29, -34, 13], [-23, -41, 12], [-9, -45, 11], [10, -34, 11], [14, -41, 13], [27, -24, 12], [32, -33, 11], [28, -10, 10], [36, -18, 12], [-42, -24, 12], [-44, -8, 11], [-40, 4, 12], [-14, 11, 11], [-20, 16, 9], [16, 15, 12], [26, 9, 10], [5, 24, 10], [-6, 28, 12], [-30, 24, 11], [16, 32, 11], [34, 4, 9]]) tanne(r, a, H(a, b), b, n);
  // Eisspitzen im See und daneben
  for (const [a, b, h, g] of [[-33, -22, 8, 2.4], [-28, -24, 3, 1.8], [-35, -18, 4, 1.8], [22, -33, 10, 2.8], [25, -37, 7, 2.2], [20, -31, 4, 1.6]]) for (let j = -2; j <= h; j++){ const e = g * (1 - j / (h + 1)), o = Math.ceil(e), y = Math.max(-1, H(a, b)); for (let q = -o; q <= o; q++) for (let p = -o; p <= o; p++) if (Math.hypot(p, q) <= e + .2) r.setze(a + p, y + j, b + q, streu(a + p, b + q, j) > .3 ? "packeis" : "blaueis"); }
  // Schneewehen auf dem Eis, am Steg eine Laterne
  for (const [a, b, p, q] of [[-22, -10, 5, 2], [-30, -13, 4, 3], [-24, -19, 6, 2], [-34, -10, 3, 2]]) r.kasten([a, -.03, b], [p, .14, q], "schnee"); for (let a = -21; a <= -12; a++) for (const b of [-13, -12]) if (H(a, b) < 1){ r.kasten([a, .07, b], [1, .14, 1], "fichtenbretter"); frei.add(a + "," + b); } laterne(r, -21, 0, -13, 1); laterne(r, 7, H(7, -7), -7, 2);
}
function fernTanne(m, x, y, z, w){ const h = 5 + Math.floor(w * 5), k = KACHEL.fichtenlaub, s = KACHEL.schnee; m.seite(0, x - .5, x + .5, z + .5, y, y + 2, KACHEL.fichte, .6); m.quader(x - 2.5, y + 1, z - 2.5, x + 2.5, y + 3, z + 2.5, k, s, .5); m.quader(x - 1.5, y + 3, z - 1.5, x + 1.5, y + h - 1, z + 1.5, k, s, .7); m.quader(x - .5, y + h - 1, z - .5, x + .5, y + h + 1, z + .5, k, s, .8); }

// ---------- Nether: Riesenpilze, Festung über der Lava, Leuchtstein ----------
function riesenpilz(r, x, y, z, hoch, g, rot){
  const stamm = rot ? "karmesinstamm" : "wirrstamm", hut = rot ? "netherwarzen" : "wirrwarzen"; for (let j = 0; j < hoch; j++) r.setze(x, y + j, z, stamm);
  for (let j = -1; j <= 3; j++){ const e = j < 1 ? g : j === 1 ? g - .8 : j === 2 ? g - 1.8 : g - 3, o = Math.ceil(e); if (e < .5) continue; for (let q = -o; q <= o; q++) for (let p = -o; p <= o; p++){ const d = Math.hypot(p, q); if (d > e + .3 || (j < 0 && d < e - .9) || (j === 0 && d < e - 1.6) || (j < 0 && streu(x + p, z + q, 71) < .35) || r.was(x + p, y + hoch + j, z + q)) continue; r.setze(x + p, y + hoch + j, z + q, streu(x + p, z + q, 72 + j) > .93 ? "shroomlight" : hut); } }
  for (let k = 0; k < 7; k++){ const w = k * .9 + x, p = Math.round(x + Math.cos(w) * (g - .4)), q = Math.round(z + Math.sin(w) * (g - .4)); if (r.was(p, y + hoch - 2, q)) continue; const l = 1 + Math.floor(streu(p, q, 73) * 3); if (r.was(p, y + hoch - 1, q)) for (let j = 0; j < l; j++) r.pflanze(p, y + hoch - 2 - j, q, "trauerranken", { wehen: .6 }); }
}
function baueNether(r, H, frei){
  const n = "netherziegel";
  // Brücke der Festung über den Lavasee, am Ende ein Turm
  fuelle(r, -48, -12, 8, 8, -40, -36, n); for (let a = -48; a <= -12; a++){ for (const b of [-40, -36]){ r.setze(a, 9, b, n); if (a % 3 === 0) r.setze(a, 10, b, n); } const t = ((a + 48) % 9 + 9) % 9; if (t < 2) fuelle(r, a, a, -3, 7, -39, -37, n); else if (t === 2 || t === 8) fuelle(r, a, a, 6, 7, -39, -37, n); else if (t === 3 || t === 7) fuelle(r, a, a, 7, 7, -39, -37, n); }
  fuelle(r, -17, -9, 0, 12, -42, -34, n); fuelle(r, -16, -10, 9, 12, -41, -35, null); fuelle(r, -18, -8, 12, 12, -43, -33, n); fuelle(r, -16, -10, 13, 13, -41, -35, n); for (let a = -18; a <= -8; a += 2) for (const b of [-43, -33]) r.setze(a, 13, b, n); for (let b = -43; b <= -33; b += 2) for (const a of [-18, -8]) r.setze(a, 13, b, n);
  for (const a of [-15, -13, -11]){ fuelle(r, a, a, 9, 10, -34, -34, null); fuelle(r, a, a, 3, 5, -34, -34, "glowstone"); } fuelle(r, -9, -9, 9, 10, -39, -37, null); r.setze(-13, 10, -37, "stube"); r.setze(-13, 10, -40, "glowstone"); fuelle(r, -14, -12, 0, 1, -34, -34, null); r.setze(-13, 1, -34, "stube");
  weg(r, H, frei, -13, -38, "netherziegel");
  // Lavafall am Turm
  for (let j = 0; j < 12; j++) r.setze(-19, j, -36, "lava");
  for (const [a, b, h, g, rot] of [[-12, -5, 8, 4.4, 1], [-16, -11, 6, 3.6, 1], [11, -11, 9, 4.4, 1], [14, -18, 7, 4, 0], [19, -10, 11, 5, 0], [10, -25, 6, 3.4, 1], [-9, -24, 5, 3, 1], [-33, -5, 9, 4.6, 1], [-40, -14, 8, 4, 1], [13, 8, 8, 4.2, 0], [22, 2, 10, 4.6, 0], [-13, 12, 8, 4.2, 1], [-24, 16, 10, 4.8, 1], [6, 25, 8, 4.4, 1], [-6, 34, 9, 4.6, 1], [24, 24, 10, 4.8, 0], [35, -10, 9, 4.4, 0], [16, -40, 9, 4.4, 0], [38, 10, 8, 4, 0], [-38, 24, 8, 4, 1]]) if (H(a, b) >= 0) riesenpilz(r, a, H(a, b), b, h, g, rot);
  // Leuchtstein und Magma im Boden, Feuer am Ufer
  for (const [a, b] of [[-9, -14], [8, -17], [-7, -29], [22, -20], [-18, 3], [9, 5]]) krone(r, a, H(a, b), b, 1.5, 1.3, "glowstone", 1.05);
  for (let b = -47; b <= 30; b++) for (let a = -47; a <= 47; a++){ const h = H(a, b); if (h === 0 && Math.min(H(a + 1, b), H(a - 1, b), H(a, b + 1), H(a, b - 1)) < 0 && streu(a, b, 64) < .4) r.setze(a, -1, b, "magma"); }
}
function fernPilz(m, x, y, z, w){ const blau = wirrwald(x, z), k = KACHEL[blau ? "wirrwarzen" : "netherwarzen"], s = KACHEL[blau ? "wirrstamm" : "karmesinstamm"], h = 5 + Math.floor(w * 6), g = w > .6 ? 3.5 : 2.5; for (const v of [0, 2, 3]) m.seite(v, (v ? z : x) - .5, (v ? z : x) + .5, v === 0 ? z + .5 : v === 2 ? x + .5 : x - .5, y, y + h, s, .6); m.quader(x - g, y + h - 1, z - g, x + g, y + h + 1, z + g, k, k, .55); m.quader(x - g + 1, y + h + 1, z - g + 1, x + g - 1, y + h + 2, z + g - 1, k, k, .8); if (w > .7) m.quader(x + g - .5, y + h - .5, z - .5, x + g + .1, y + h + .5, z + .5, KACHEL.shroomlight, KACHEL.shroomlight, 1, 90); }
function fernNether(m){ const n = KACHEL.netherziegel; m.quader(-150, 8, -40.5, -48.5, 9, -35.5, n); m.quader(-150, 9, -40.5, -48.5, 10, -39.5, n); m.quader(-150, 9, -36.5, -48.5, 10, -35.5, n); for (let x = -57; x > -150; x -= 12) m.quader(x - 1.5, -4, -39.5, x + 1.5, 8, -36.5, n);
  for (const [x, z, y, g] of [[-104, -38, 30, 9], [-146, -46, 44, 12], [-120, -110, 38, 10]]){ m.quader(x - g, -4, z - g, x + g, y, z + g, n); m.quader(x - g - 1, y, z - g - 1, x + g + 1, y + 2, z + g + 1, n); for (let k = -g + 2; k < g - 1; k += 4) m.quader(x + k, y - 9, z + g - .5, x + k + 1.5, y - 5, z + g + .1, KACHEL.glowstone, KACHEL.glowstone, 1, 120); } }

// ---------- Ende: Türme mit Kristallen, Chorus, Haus aus Purpur ----------
function chorus(r, x, y, z, hoch){ let a = x, b = z; const f = (p, j, q) => r.kasten([p, j + .5, q], [.62, 1, .62], "chorus"); for (let j = 0; j < hoch; j++) f(a, y + j, b); const arme = [[1, 0], [-1, 0], [0, 1], [0, -1]]; arme.forEach(([p, q], i) => { const w = streu(x + p, z + q, 74); if (w < .3) return; const j = Math.floor(hoch * (.35 + .5 * w)), l = 1 + Math.floor(w * 2.4); r.kasten([a + p * (l + 1) / 2, y + j + .5, b + q * (l + 1) / 2], [p ? l : .62, .62, q ? l : .62], "chorus"); const o = 1 + Math.floor(streu(x, z, 75 + i) * 3); for (let k = 0; k < o; k++) f(a + p * l, y + j + k + .3, b + q * l); r.kasten([a + p * l, y + j + o + .6, b + q * l], [.86, .7, .86], "chorusbluete"); }); r.kasten([a, y + hoch + .35, b], [.9, .75, .9], "chorusbluete"); }
const TUERME = [[-24, -56, 34, 4], [-46, -34, 26, 3.4], [23, -50, 27, 3.4], [40, -22, 36, 4], [-52, 8, 30, 3.6], [30, 30, 24, 3.4], [-20, 44, 38, 4], [12, -88, 40, 4.4], [-54, -70, 42, 4.4]];
function stange(r, x, y, z, h = 1){ r.kasten([x, y + .06, z], [.3, .12, .3], "obsidian"); r.kasten([x, y + h / 2, z], [.14, h, .14], "endstab"); r.setze(x, y, z, "stern"); }
function baueEnde(r, H, frei){
  // Turm der Endstadt
  const x = -17, z = -35, y = H(x, z), p = "purpur", e = "endziegel"; fuelle(r, x - 5, x + 5, y - 3, y, z - 5, z + 5, e);
  const stock = (u, o, g) => { fuelle(r, x - g, x + g, u, o, z - g, z + g, p); fuelle(r, x - g + 1, x + g - 1, u, o, z - g + 1, z + g - 1, null); for (const a of [-g, g]) for (const b of [-g, g]) fuelle(r, x + a, x + a, u, o, z + b, z + b, e); fuelle(r, x - g - 1, x + g + 1, o + 1, o + 1, z - g - 1, z + g + 1, e); for (const a of [-g - 1, g + 1]) for (const b of [-g - 1, g + 1]) stange(r, x + a, o + 2, z + b); for (const a of [-1, 1]){ fuelle(r, x + a, x + a, u + 1, o - 1, z + g, z + g, "glas"); fuelle(r, x + g, x + g, u + 1, o - 1, z + a, z + a, "glas"); } r.setze(x, u + 1, z + 1, "stern"); r.setze(x + 1, u + 2, z, "stern"); };
  stock(y + 1, y + 4, 4); stock(y + 6, y + 9, 3); stock(y + 11, y + 13, 2); fuelle(r, x, x, y + 1, y + 2, z + 4, z + 4, null); fuelle(r, x - 2, x + 2, y, y, z + 6, z + 7, e); for (const a of [-3, 3]) stange(r, x + a, y + 1, z + 7, 1.6);
  weg(r, H, frei, x, z, "endziegel");
  for (const [a, b, h] of [[-9, -7, 5], [-12, -4, 7], [-13, -12, 6], [10, -12, 6], [12, -7, 8], [12, -15, 5], [9, -23, 6], [14, -20, 7], [18, -13, 9], [-26, -14, 8], [-30, -20, 6], [-23, -8, 7], [-34, -10, 9], [-9, -24, 5], [-8, -45, 7], [12, -38, 7], [25, -30, 8], [30, -36, 6], [-14, 12, 7], [10, 13, 8], [-26, 18, 7], [20, 14, 8], [4, 24, 7], [-6, 32, 9], [34, 6, 7], [-40, 10, 7], [-36, -26, 7], [28, -6, 6]]) chorus(r, a, H(a, b), b, h);
  // Kristalle wachsen aus dem Boden
  for (const [a, b, g] of [[-8, -16, 1.5], [9, -17, 1.8], [-24, -22, 2.2], [16, -28, 2.4], [-11, 4, 1.3], [13, 3, 1.6]]){ const h = H(a, b); krone(r, a, h - 1, b, g, g, "obsidian"); for (let k = 0; k < 7; k++){ const w = k * 2.4, l = g * .8 * Math.sqrt(k / 7), q = Math.round(a + Math.cos(w) * l), s = Math.round(b + Math.sin(w) * l); let j = h; while (r.was(q, j, s)) j++; r.pflanze(q, j, s, "amethystkristall", { wehen: 0, gross: [1.1, 1.3] }); } r.setze(a, h + 2, b, "stern"); }
}
function fernEnde(m, H){
  const o = KACHEL.obsidian; for (const [x, z, h, g] of TUERME){ const y = Math.max(0, H(x, z)) - 4, n = Math.round(g); for (let k = -n; k <= n; k++){ const l = Math.round(Math.sqrt(Math.max(0, (g + .4) ** 2 - k * k))) + .5; m.quader(x + k - .5, y, z - l, x + k + .5, y + h, z + l, o, o, .7); }
    m.quader(x - .5, y + h, z - .5, x + .5, y + h + 1, z + .5, KACHEL.grund); m.quader(x - 1, y + h + 1.2, z - 1, x + 1, y + h + 3.2, z + 1, KACHEL.amethystkristall, KACHEL.amethyst, 1, 110); for (const [a, b] of [[-n, 0], [n, 0], [0, -n], [0, n]]) m.quader(x + a - .1, y + h, z + b - .1, x + a + .1, y + h + 2, z + b + .1, KACHEL.endstab, KACHEL.endstab, 1, 90); }
  // Auf manchen Inseln steht eine kleine Stadt
  for (const [i, h] of [[0, 26], [1, 20], [3, 30], [5, 40], [9, 24], [11, 26], [12, 34]]){ const [x, z] = INSELN[i], y = H(x, z); let u = y - 2, g = 6; for (const t of [.45, .3, .25]){ const l = h * t; m.quader(x - g, u, z - g, x + g, u + l, z + g, KACHEL.purpur); m.quader(x - g - 1.5, u + l, z - g - 1.5, x + g + 1.5, u + l + 1.5, z + g + 1.5, KACHEL.endziegel); for (const v of [-2, 1]) m.quader(x + v, u + l * .45, z + g - .5, x + v + 1.2, u + l * .75, z + g + .1, KACHEL.glowstone, KACHEL.glowstone, 1, 110); u += l + 1.5; g -= 1.5; } m.quader(x - .3, u, z - .3, x + .3, u + 6, z + .3, KACHEL.endstab, KACHEL.endstab, 1, 90); }
}
function fernChorus(m, x, y, z, w){ const k = KACHEL.chorus, b = KACHEL.chorusbluete, h = 3 + Math.floor(w * 5); m.quader(x - .3, y, z - .3, x + .3, y + h, z + .3, k); m.quader(x - .5, y + h, z - .5, x + .5, y + h + .8, z + .5, b); const s = w > .5 ? 1 : -1; m.quader(x + (s < 0 ? -2.3 : .3), y + h - 2.6, z - .3, x + (s < 0 ? -.3 : 2.3), y + h - 2, z + .3, k); m.quader(x + s * 2 - .4, y + h - 2, z - .4, x + s * 2 + .4, y + h - .4, z + .4, b); }

// Bäume in der Ferne: ein Stamm und zwei Quader
function laubbaum(m, x, y, z, w){ const birke = w < .22, k = KACHEL[birke ? "birkenlaub" : "eichenlaub"], h = 3 + Math.floor(w * 17 % 3); m.seite(0, x - .5, x + .5, z + .5, y, y + h, KACHEL[birke ? "birke" : "stamm"], .6); m.seite(2, z - .5, z + .5, x + .5, y, y + h, KACHEL[birke ? "birke" : "stamm"], .6); m.seite(3, z - .5, z + .5, x - .5, y, y + h, KACHEL[birke ? "birke" : "stamm"], .6);
  m.quader(x - 2.5, y + h - 1, z - 2.5, x + 2.5, y + h + 1, z + 2.5, k, k, .55); m.quader(x - 1.5, y + h + 1, z - 1.5, x + 1.5, y + h + 3, z + 1.5, k, k, .75); }

// ---------- Alles zusammenbauen ----------
export function baueLand(motor, kacheln, welt){
  const W = WELTEN[welt] || WELTEN.wiese, H = (x, z) => hoeheBei(welt, x, z), handy = motor.stufeNr === 0, netze = [], T = FERN / 8;
  // 1. Höhen aller Kacheln
  const kachelNr = (a, b) => (b + T) * 2 * T + a + T, hoehen = new Array(4 * T * T), g = new Uint8Array(4 * T * T);
  for (let b = -T; b < T; b++) for (let a = -T; a < T; a++){ if (Math.hypot(a + .5, b + .5) > T) continue; const s = stufe(a, b), n = 8 / s, f = new Int16Array(n * n); g[kachelNr(a, b)] = s; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) f[j * n + i] = H(a * 8 + i * s, b * 8 + j * s); hoehen[kachelNr(a, b)] = f; }
  const hier = (x, z) => { const a = Math.floor(x / 8), b = Math.floor(z / 8); if (a < -T || a >= T || b < -T || b >= T) return LEER; const k = kachelNr(a, b), s = g[k]; return s ? hoehen[k][Math.floor((z - b * 8) / s) * (8 / s) + Math.floor((x - a * 8) / s)] : LEER; }, LEER = W.nass ? -9 : NICHTS;

  // 2. Nah: echte Blöcke
  const R = 48, r = raum([-R - 1, -5, -R - 1], [R + 1, 17, R + 1]), frei = new Set(), nah = (x, z) => stufe(Math.floor(x / 8), Math.floor(z / 8)) === 1, boden = new Int16Array((2 * R + 3) ** 2), wo = (x, z) => (z + R + 1) * (2 * R + 3) + x + R + 1;
  for (let z = -R - 1; z <= R + 1; z++) for (let x = -R - 1; x <= R + 1; x++){ const h = hier(x, z); boden[wo(x, z)] = h; if (!nah(x, z) && Math.hypot(x, z) > R + 9) continue; const steil = Math.max(h - hier(x + 1, z), h - hier(x - 1, z), h - hier(x, z + 1), h - hier(x, z - 1)); for (let y = -5; y < h; y++) r.setze(x, y, z, y === h - 1 ? W.oben(x, z, h, steil) : W.tiefer(x, z, h)); }
  W.bauen(r, hier, frei); if (W.nass === "lava") for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) if (boden[wo(x, z)] < 0 && (x + z) % 3 === 0) r.setze(x, -1, z, "glut");
  for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++){ const h = boden[wo(x, z)], d = Math.hypot(x, z); if (h < 0 || d <= KRATER || !nah(x, z) || frei.has(x + "," + z) || r.was(x, h, z)) continue; if (streu(x, z, 60) < (d - 24) / (handy ? 14 : 24)) continue; const p = bewuchsBei(welt, x, z); if (p) r.pflanze(x, h, z, p[0], { gross: [p[1], p[2]] }); }
  const f = r.netze({ nur: (x, y, z) => !LICHT[r.was(x, y, z)] && (y >= boden[wo(x, z)] || nah(x, z) && !imKrater(x, z)) });

  // 3. Fern: Boden aus großen Stufen, Wälder als einfache Kronen. Für jede Größe ein Gitter, gleiche Nachbarn werden eine Fläche
  const m = sammler(), voll = Object.fromEntries([...Object.keys(KACHEL), ...Object.keys(SEITEN)].map(n => [n, (SEITEN[n] || [n, n, n]).map(k => KACHEL[k] ?? 0)])), wasser = [], bild = new Uint8ClampedArray(128 * 128 * 4), hochste = new Float32Array(128 * 128).fill(-8), GITTER = [2, 4, 8].map(s => { const t = s === 2 ? 14 : s === 4 ? 38 : T, n = t * 16 / s; return { s, t, n, h: new Int16Array(n * n).fill(-99), stoff: new Array(n * n), dunkel: new Uint8Array(n * n), fertig: new Uint8Array(n * n) }; });
  for (let b = -T; b < T; b++) for (let a = -T; a < T; a++){
    const nr = kachelNr(a, b), s = g[nr]; if (!s) continue; const n = 8 / s, f = hoehen[nr], x0 = a * 8, z0 = b * 8, rr = Math.hypot(x0 + 3.5, z0 + 3.5), waldig = rr > 40 ? W.wald(x0 + 3.5, z0 + 3.5, f[0], rr) : 0, dach = s > 2 && rr > 150 && waldig > .35 && W.dach?.(x0, z0), G = GITTER[s === 2 ? 0 : s === 4 ? 1 : 2]; let hoch = -8, nass = false;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++){ const h = f[j * n + i], d = dach && h > 0; if (h > hoch) hoch = h; if (h < 0 && W.nass) nass = true; if (s > 1){ const q = ((b + G.t) * n + j) * G.n + (a + G.t) * n + i; G.h[q] = d ? h + 5 + (streu(x0 + i, z0 + j, 70) > .7 ? 3 : 0) : h; if (d) G.stoff[q] = dach; } }
    if (nass) wasser.push([a, b]); if (dach) hoch += 5;
    if (s > 1 && !dach && waldig > 0) for (let t = 0; t < 3; t++) if (streu(a, b, 80 + t) < waldig * .62){ const x = x0 + 1 + Math.floor(streu(a, b, 84 + t) * 7), z = z0 + 1 + Math.floor(streu(a, b, 88 + t) * 7), h = hier(x, z); if (h > 0 || !W.nass && h > NICHTS) W.baum(m, x, h, z, streu(a, b, 92 + t)); hoch = Math.max(hoch, h + 3); }
    const p = (b + 64) * 128 + a + 64; hochste[p] = hoch; bild[p * 4 + 1] = klemme(.5 + .42 * wellig(a / 5, b / 5, 90) + .2 * wellig(a / 1.7, b / 1.7, 91)) * 255; bild[p * 4 + 2] = klemme(.5 + .3 * wellig(a / 9, b / 9, 92) + .3 * wellig(a / 2.3, b / 2.3, 93)) * 255; bild[p * 4 + 3] = 255;
  }
  for (const { s, t, n, h: hh, stoff, dunkel, fertig } of GITTER){
    const o = -t * 8, da = (i, j) => i >= 0 && j >= 0 && i < n && j < n && hh[j * n + i] > -99, bei = (i, j) => da(i, j) ? hh[j * n + i] : hier(o + i * s, o + j * s), grund = stoff.slice();
    // Wie tief liegt der Nachbar? Hat er kleinere Stufen, zählt die tiefste
    const nachbar = (i, j, dx, dz) => { if (da(i + dx, j + dz)) return hh[(j + dz) * n + i + dx]; const x = o + i * s + (dx > 0 ? s : dx < 0 ? -1 : 0), z = o + j * s + (dz > 0 ? s : dz < 0 ? -1 : 0); let tief = 99; for (let k = 0; k < s; k++) tief = Math.min(tief, hier(x + (dx ? 0 : k), z + (dz ? 0 : k))); return tief; };
    for (let j = 0, q = 0; j < n; j++) for (let i = 0; i < n; i++, q++) if (hh[q] > -99){ const h = hh[q], a = bei(i, j - 1), b = bei(i, j + 1), c = bei(i - 1, j), d = bei(i + 1, j); stoff[q] ??= W.oben(o + i * s, o + j * s, h, (h - Math.min(a, b, c, d)) / Math.sqrt(s)); dunkel[q] = (a > h) | (b > h) << 1 | (c > h) << 2 | (d > h) << 3; }
    for (let v = 0; v < 4; v++) for (let e = 0; e < n; e++){
      const dx = v === 2 ? 1 : v === 3 ? -1 : 0, dz = v === 0 ? 1 : v === 1 ? -1 : 0, ort = o - .5 + (e + (dx + dz > 0 ? 1 : 0)) * s; let von = 0, h0 = 0, t0 = 0, n0 = null;
      for (let k = 0; k <= n; k++){
        let h = 0, tief = 0, name = null; if (k < n){ const i = dx ? e : k, j = dx ? k : e, q = j * n + i; if (hh[q] > -99){ h = hh[q]; tief = nachbar(i, j, dx, dz); if (tief < h){ name = stoff[q]; tief = tief === NICHTS && W.unten ? Math.min(h - 2, Math.round(W.unten(o + i * s, o + j * s))) : Math.max(tief, h - 60); } } }
        if (n0 && (name !== n0 || h !== h0 || tief !== t0)){ const a = o - .5 + von * s, b = o - .5 + k * s, bilder = voll[n0], laub = KRONEN.has(n0), saum = !laub && s < 4 && bilder[1] !== bilder[0] ? h0 - 1 : h0;
          if (saum < h0) m.seite(v, a, b, ort, saum, h0, bilder[1], t0 < saum ? .9 : .7); if (t0 < saum) m.seite(v, a, b, ort, t0, saum, saum === h0 && (h0 - t0 < 7 || laub) ? bilder[0] : voll[W.tiefer(dx ? ort : a, dx ? a : ort, h0)][1], .55, saum < h0 ? .9 : 1); n0 = null; }
        if (name && !n0){ von = k; n0 = name; h0 = h; t0 = tief; }
      }
    }
    for (let j = 0, q = 0; j < n; j++) for (let i = 0; i < n; i++, q++) if (hh[q] > -99 && !fertig[q]){
      const h = hh[q], name = stoff[q], e = dunkel[q], X = o - .5 + i * s, Z = o - .5 + j * s; let br = 1, ho = 1;
      if (!e){ const gleich = p => hh[p] === h && !fertig[p] && !dunkel[p] && stoff[p] === name; while (i + br < n && gleich(q + br)) br++; aussen: while (j + ho < n){ for (let k = 0; k < br; k++) if (!gleich(q + ho * n + k)) break aussen; ho++; } }
      for (let k = 0; k < ho; k++) fertig.fill(1, q + k * n, q + k * n + br); const d = (x, y) => 1 - .22 * ((e >> x & 1) + (e >> y & 1));
      m.oben(X, Z, X + br * s, Z + ho * s, h, voll[name][0], d(1, 2), d(1, 3), d(0, 3), d(0, 2));
    }
    // Unterseite der Nachbarinseln
    if (W.unten) for (let j = 0, q = 0; j < n; j++) for (let i = 0; i < n; i++, q++) if (hh[q] > -99 && Math.hypot(o + i * s, o + j * s) > 125){
      const u = (a, b) => bei(a, b) > NICHTS ? Math.min(bei(a, b) - 2, Math.round(W.unten(o + a * s, o + b * s) / 2) * 2) : 999, y = u(i, j), X = o - .5 + i * s, Z = o - .5 + j * s; m.unten(X, Z, X + s, Z + s, y, voll.endstein[2], .6);
      [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(([a, b], v) => { const w = u(i + a, j + b); if (w < 999 && w > y) m.seite(v, v < 2 ? X : Z, (v < 2 ? X : Z) + s, v === 0 ? Z + s : v === 1 ? Z : v === 2 ? X + s : X, y, w, voll.endstein[1], .6, .75); });
    }
  }
  W.fern?.(m, hier);

  // 4. Wasser: ein flaches Netz über allen nassen Kacheln
  const w = sammler(4000); for (const [a, b] of wasser){ const s = g[kachelNr(a, b)], n = 8 / s; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++){ const nass = q => q < n && hier(a * 8 + q * s, b * 8 + j * s) < 0; if (!nass(i)) continue; let l = 1; while (nass(i + l)) l++; w.oben(a * 8 + i * s - .5, b * 8 + j * s - .5, a * 8 + (i + l) * s - .5, b * 8 + (j + 1) * s - .5, -.12, KACHEL[W.nass]); i += l; } }

  // 5. Alles an den Motor geben
  const karte = motor.textur(new ImageData(bild, 128, 128), { farbe: false }), uTon = [1, 1, 1, 1], uTrocken = W.trocken, vertex = BLOCK_VERTEX + "void form(inout vec3 o, inout vec3 n){ bloecke(o); }", stoff = BLOCK_STOFF + LAND_STOFF, werte = { ...kacheln, uTon, uTrocken, uKarte: karte, uDicht: 0 };
  const lege = (form, mehr) => { if (form.index.length) netze.push(motor.netz({ form, vertex, stoff, werte, ...mehr })); };
  lege(f.fest); lege(f.loch, { loch: true, doppelt: true }); lege(m.form(), { werte: { ...werte, uDicht: 1 } });
  lege(w.form(), W.nass === "lava" ? { stoff: GLUT, schatten: false } : { stoff: NASS, spaet: true, schatten: false, reihe: -5, werte: { ...werte, uTief: W.tief, uKlar: W.klar, uEis: W.nass === "eis" ? 1 : 0 } });

  // Schatten von Bergen und Wäldern für die ganze Karte: einmal von der Sonne weg darüber laufen
  let sonnig = "";
  function schatten(sonne){
    const l = Math.hypot(sonne[0], sonne[2]), dx = sonne[0] / l, dz = sonne[2] / l, sink = sonne[1] / l * 8, n = 128, feld = new Float32Array(n * n), alt = (x, z) => x < 0 || z < 0 || x > n - 1.01 || z > n - 1.01 ? -8 : (() => { const a = x | 0, b = z | 0, u = x - a, v = z - b, p = b * n + a, f = i => Math.max(feld[i], hochste[i]); return (f(p) * (1 - u) + f(p + 1) * u) * (1 - v) + (f(p + n) * (1 - u) + f(p + n + 1) * u) * v; })();
    const t = 1 / Math.max(Math.abs(dx), Math.abs(dz)), quer = Math.abs(dx) > Math.abs(dz), start = (quer ? dx : dz) > 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++){ const a = start ? n - 1 - i : i, x = quer ? a : j, z = quer ? j : a; feld[z * n + x] = alt(x + dx * t, z + dz * t) - sink * t; }
    for (let i = 0; i < n * n; i++) bild[i * 4] = klemme((feld[i] + 8) / 96) * 255; motor.textur(new ImageData(bild, n, n), { farbe: false, alt: karte });
  }
  return {
    bild(s){
      const an = s.all < .97 && s.unten < .97; netze.forEach((n, i) => { n.sichtbar = an && !(i === 1 && s.y > 260); }); if (!an) return;
      const so = s.werte.uSonne, nr = so.map(x => x.toFixed(2)).join(); if (nr !== sonnig && s.all < .3){ sonnig = nr; schatten(so); }
    },
    entferne(){ for (const n of netze) n.entferne(); motor.gl.deleteTexture(karte.t); }
  };
}
