// Blöcke für den Film: die Bilder auf den Blöcken, Licht wie im Spiel (Himmelslicht und Blocklicht breiten sich aus) und das Netz daraus.
import { ladeBild } from "/figur.js";
import { NR, streu } from "/welt.js";
export { streu };

// ---------- Bilder ----------
// Reihenfolge der Schichten: bloecke.png (0 bis 47), dann film.png, dann die Kacheln aus film2.png
const FILM = ["grasoben", "stamm", "stammoben", "laub"], FILM2 = ("gras-kurz gras-unten gras-oben farn loewenzahn mohn kornblume margerite tulpe birke birke-oben birkenlaub eichenlaub fichte fichte-oben fichtenlaub kopfstein kopfstein-moos bretter tuer-oben tuer-unten glas laterne laterne-teile fackel heu heu-oben kuerbis kuerbislicht kuerbis-seite kuerbis-oben buecherregal pfad-oben pfad-seite acker weizen wasser wasser-grau seerose zuckerrohr kaktus kaktus-oben toter-busch karmesinwurzeln wirrwurzeln karmesinpilz wirrpilz nethersprossen karmesin-oben karmesin-seite karmesinstamm karmesinstamm-oben netherwarzen shroomlight magma feuer seelenfeuer endziegel endstab chorus chorusbluete amethyst amethystkristall seelaterne packeis blaueis schnee tulpe-rosa orchidee kaktusbluete fichtenbretter moos wirr-oben wirr-seite wirrstamm wirrwarzen trauerranken zwirbelranken netherziegel amethystknospe").split(" ");
export const KACHEL = { ...Object.fromEntries([...FILM, ...FILM2].map((n, i) => [n, 48 + i])), ...NR };
// oben, Seite, unten
export const SEITEN = { gras: ["grasoben", "gras", "erde"], schneegras: ["schnee", "schneegras", "erde"], stamm: ["stammoben", "stamm", "stammoben"], birke: ["birke-oben", "birke", "birke-oben"], fichte: ["fichte-oben", "fichte", "fichte-oben"], heu: ["heu-oben", "heu", "heu-oben"], kaktus: ["kaktus-oben", "kaktus", "kaktus-oben"], kuerbis: ["kuerbis-oben", "kuerbis-seite", "kuerbis-oben"], pfad: ["pfad-oben", "pfad-seite", "erde"], karmesin: ["karmesin-oben", "karmesin-seite", "netherrack"], wirr: ["wirr-oben", "wirr-seite", "netherrack"], karmesinstamm: ["karmesinstamm-oben", "karmesinstamm", "karmesinstamm-oben"] };
// rau: 1 matt bis 0 spiegelnd. tief: wie stark die Pixel hervorstehen. leuchtet: helle Pixel leuchten
const ART = { eis: { rau: .12, tief: .3 }, diamant: { rau: .3 }, obsidian: { rau: .25, tief: .8 }, glowstone: { leuchtet: 1 }, lava: { leuchtet: 1, tief: 0 }, gold: { rau: .4 }, eisen: { rau: .45 }, purpur: { rau: .5 }, schnee: { rau: .7, tief: .5 }, packeis: { rau: .2, tief: .4 }, blaueis: { rau: .08, tief: .3 }, amethyst: { rau: .25 }, amethystkristall: { rau: .2, leuchtet: .5 }, amethystknospe: { rau: .2, leuchtet: .5 }, shroomlight: { leuchtet: .9 }, seelaterne: { leuchtet: .8 }, kuerbislicht: { leuchtet: 1 }, laterne: { leuchtet: 1 }, "laterne-teile": { leuchtet: 1 }, fackel: { leuchtet: 1 }, magma: { leuchtet: .9 }, feuer: { leuchtet: 1.2, tief: 0 }, seelenfeuer: { leuchtet: 1.2, tief: 0 }, endstab: { leuchtet: 1 }, chorusbluete: { leuchtet: .3 }, wasser: { rau: .05, tief: .2 }, endziegel: { rau: .7 } };
for (let i = 1; i < 8; i++) ART["lava" + i] = ART.lava;
const ERZE = new Set(["redstone", "diamant", "smaragd", "lapis", "gold", "kupfer", "nethergold", "quarz"].flatMap(n => [n, "t-" + n]));
const K = 16;
export async function ladeKacheln(motor){
  const quellen = await Promise.all(["/bloecke/bloecke.png", "/bloecke/film.png", "/bloecke/film2.png"].map(ladeBild)), zahl = 48 + FILM.length + FILM2.length;
  const c = Object.assign(document.createElement("canvas"), { width: K, height: K }).getContext("2d", { willReadFrequently: true }), farbe = new Uint8Array(zahl * K * K * 4), art = new Uint8Array(zahl * K * K * 4);
  const namen = Object.fromEntries(Object.entries(KACHEL).map(([n, i]) => [i, n]));
  for (let i = 0; i < zahl; i++){
    const [bild, j] = i < 48 ? [quellen[0], i] : i < 52 ? [quellen[1], i - 48] : [quellen[2], i - 52]; c.clearRect(0, 0, K, K);
    if (j % 8 * K < bild.width && (j >> 3) * K < bild.height) c.drawImage(bild, j % 8 * K, (j >> 3) * K, K, K, 0, 0, K, K);
    const d = c.getImageData(0, 0, K, K).data; farbe.set(d, i * K * K * 4);
    const name = namen[i] || "", a = ART[name.replace("t-", "")] || {}, hell = (x, y) => { const o = ((y + K) % K * K + (x + K) % K) * 4; return (d[o] * .3 + d[o + 1] * .59 + d[o + 2] * .11) / 255; };
    for (let y = 0; y < K; y++) for (let x = 0; x < K; x++){
      const o = (y * K + x) * 4, z = i * K * K * 4 + o, t = (a.tief ?? 1) * 1.6, nx = (hell(x - 1, y) - hell(x + 1, y)) * t, ny = (hell(x, y - 1) - hell(x, y + 1)) * t, l = Math.hypot(nx, ny, 1);
      const bunt = Math.max(d[o], d[o + 1], d[o + 2]) - Math.min(d[o], d[o + 1], d[o + 2]), erz = ERZE.has(name) && bunt > 46;
      art[z] = 128 + nx / l * 127; art[z + 1] = 128 + ny / l * 127; art[z + 2] = 255 * (erz ? .3 : (a.rau ?? .9) + (.5 - hell(x, y)) * .12); art[z + 3] = a.leuchtet ? 255 * Math.min(1, a.leuchtet * hell(x, y) ** 1.5) : erz ? 14 : 0;
    }
  }
  return { uKacheln: motor.stapel(farbe, K, zahl), uArten: motor.stapel(art, K, zahl, { farbe: false }) };
}

// ---------- Aussehen eines Blocks ----------
export const BLOCK_VERTEX = `flat out float vKachel; out vec4 vDaten; out vec4 vLicht; uniform float uWehen;
void bloecke(inout vec3 o){ vKachel = daten.x; vDaten = vec4(daten.y / 255., daten.z / 255., daten.w / 255., 0.); vLicht = licht;
  if (daten.w > 0.){ vec3 w = (uModell * vec4(o, 1.)).xyz; float s = daten.w / 255.; o += vec3(sin(uZeit * 1.7 + w.x * .7 + w.z * .5) + .4 * sin(uZeit * 4.1 + w.x * 2.3), 0., cos(uZeit * 1.3 + w.z * .8) * .7) * .07 * s * (1. + uWehen); } }
`;
export const BLOCK_STOFF = `flat in float vKachel; in vec4 vDaten; in vec4 vLicht; uniform sampler2DArray uKacheln, uArten; uniform vec4 uTon;
// Pixel bleiben eckig, aber ihre Kanten sind glatt
vec2 pixel(vec2 uv){ vec2 t = uv * 16., n = floor(t + .5); return (n + clamp((t - n) / max(fwidth(t), 1e-5), -.5, .5)) / 16.; }
vec3 knicke(vec3 n, vec2 k){ vec3 dx = dFdx(vOrt), dy = dFdy(vOrt); vec2 ux = dFdx(vUv), uy = dFdy(vUv); float d = ux.x * uy.y - ux.y * uy.x; if (abs(d) < 1e-12) return n; vec3 t = normalize((dx * uy.y - dy * ux.y) * sign(d)), b = normalize((dy * ux.x - dx * uy.x) * sign(d)); return normalize(n * sqrt(max(1. - dot(k, k), .05)) + t * k.x + b * k.y); }
void block(inout Stoff s){
  vec2 p = pixel(vUv), dx = dFdx(vUv), dy = dFdy(vUv), w = abs(dx) + abs(dy), h = clamp(w * .5, 1. / 32., .5);
  if (all(lessThan(abs(vUv - .5), .5 + w))) p = clamp(p, h, 1. - h);      // am Rand nicht die Pixel von gegenüber nehmen, sonst schweben Striche über den Pflanzen
  vec4 t = textureGrad(uKacheln, vec3(p, vKachel), dx, dy), a = textureGrad(uArten, vec3(p, vKachel), dx, dy);
  s.farbe = t.rgb * uTon.rgb; s.deck = t.a; s.rau = a.b; s.leuchten = t.rgb * a.a * a.a * 7.; s.normale = knicke(s.flach, a.rg * 2. - 1.); s.ecke = vDaten.x; s.frei = vDaten.y; s.warm = vLicht.rgb * vLicht.rgb * 6.; s.durch = vDaten.z > 0. ? .8 : 0.;
}
`;

// ---------- Aus Blöcken wird ein Netz ----------
// Richtung, zwei Kanten (u nach rechts, v nach unten im Bild), welches Bild (0 oben, 1 Seite, 2 unten)
const FLAECHEN = [[[0, 1, 0], [1, 0, 0], [0, 0, 1], 0], [[0, -1, 0], [1, 0, 0], [0, 0, -1], 2], [[0, 0, 1], [1, 0, 0], [0, -1, 0], 1], [[0, 0, -1], [-1, 0, 0], [0, -1, 0], 1], [[1, 0, 0], [0, 0, -1], [0, -1, 0], 1], [[-1, 0, 0], [0, 0, 1], [0, -1, 0], 1]];
const ECKEN = [[-1, 1], [1, 1], [1, -1], [-1, -1]];                  // gegen den Uhrzeiger, von außen gesehen
export const DURCHSICHTIG = new Set(["laub", "eichenlaub", "birkenlaub", "fichtenlaub", "glas", "tuer-oben"]);                         // haben Löcher: der Block dahinter ist zu sehen
export const LAMPEN = { glowstone: [1, .66, .3], lava: [1, .36, .08], shroomlight: [1, .55, .25], seelaterne: [.55, .85, .9], magma: [.6, .16, .03], kuerbislicht: [1, .6, .2] };
class Liste { constructor(Art, start = 4096){ this.a = new Art(start); this.n = 0; } mehr(){ const b = new this.a.constructor(this.a.length * 2); b.set(this.a); this.a = b; } vier(a, b, c, d){ if (this.n + 4 > this.a.length) this.mehr(); const l = this.a, n = this.n; l[n] = a; l[n + 1] = b; l[n + 2] = c; l[n + 3] = d; this.n = n + 4; } zwei(a, b){ if (this.n + 2 > this.a.length) this.mehr(); this.a[this.n++] = a; this.a[this.n++] = b; } drei(a, b, c){ if (this.n + 3 > this.a.length) this.mehr(); this.a[this.n++] = a; this.a[this.n++] = b; this.a[this.n++] = c; } get fertig(){ return this.a.slice(0, this.n); } }
export function sammle(mitMitte = false){
  const l = { ort: new Liste(Float32Array), normale: new Liste(Int8Array), uv: new Liste(Uint16Array), daten: new Liste(Uint8Array), licht: new Liste(Uint8Array), index: new Liste(Uint32Array), ...(mitMitte ? { mitte: new Liste(Float32Array) } : {}) };
  return { l, get zahl(){ return l.ort.n / 3; },
    ecke(o, n, u, v, kachel, ecke = 1, frei = 1, wehen = 0, licht = [0, 0, 0], los = 0, mitte){ l.ort.drei(o[0], o[1], o[2]); l.normale.vier(n[0] * 127, n[1] * 127, n[2] * 127, 0); l.uv.zwei(u * 65535, v * 65535); l.daten.vier(kachel, ecke * 255, frei * 255, wehen * 255); const w = x => Math.min(255, Math.sqrt(x / 6) * 255); l.licht.vier(w(licht[0]), w(licht[1]), w(licht[2]), los * 255); if (mitMitte) l.mitte.vier(mitte[0], mitte[1], mitte[2], los); },
    viereck(dreh = false){ const v = this.zahl - 4; if (dreh){ l.index.drei(v + 1, v + 2, v + 3); l.index.drei(v + 1, v + 3, v); } else { l.index.drei(v, v + 1, v + 2); l.index.drei(v, v + 2, v + 3); } },
    form(){ return { ort: [l.ort.fertig, 3], normale: [l.normale.fertig, 4, true], uv: [l.uv.fertig, 2, true], daten: [l.daten.fertig, 4], licht: [l.licht.fertig, 4, true], ...(mitMitte ? { mitte: [l.mitte.fertig, 4] } : {}), index: l.index.fertig }; } };
}
// Ein Raum voller Blöcke von a bis b (beide dabei). Danach netze() aufrufen
export function raum(a, b){
  const g = b.map((w, i) => w - a[i] + 3), [gx, gy, gz] = g, wo = (x, y, z) => (y - a[1] + 1) * gz * gx + (z - a[2] + 1) * gx + (x - a[0] + 1), drin = (x, y, z) => x >= a[0] && x <= b[0] && y >= a[1] && y <= b[1] && z >= a[2] && z <= b[2];
  const was = new Uint8Array(gx * gy * gz), los = new Uint8Array(was.length), namen = [null], nummern = new Map(), extra = [];
  const nr = name => { if (!nummern.has(name)){ nummern.set(name, namen.length); namen.push(name); } return nummern.get(name); };
  const N = [1, -1, gx, -gx, gx * gz, -gx * gz], dicht = [false];                   // dicht: hält Licht auf
  return {
    a, b,
    setze(x, y, z, name, { los: l = 0 } = {}){ if (!drin(x, y, z)) return; const i = wo(x, y, z); was[i] = nr(name); los[i] = l; },
    nimm(x, y, z){ if (drin(x, y, z)) was[wo(x, y, z)] = 0; },
    was: (x, y, z) => drin(x, y, z) ? namen[was[wo(x, y, z)]] : null,
    // Zwei gekreuzte Flächen, zum Beispiel Gras. gross: Breite und Höhe in Blöcken
    pflanze(x, y, z, name, { gross = [1, 1], wehen = 1, farbe } = {}){ extra.push({ art: "pflanze", x, y, z, name, gross, wehen, farbe }); },
    // Quader an beliebiger Stelle: Mitte und Größe
    kasten(m, gross, name, { wehen = 0 } = {}){ extra.push({ art: "kasten", m, gross, name, wehen }); },
    // nur(x, y, z): Diese Blöcke werden gezeichnet, die anderen machen nur Schatten und decken ab.
    // Antwortet mit { fest, loch }: zwei Formen für motor.netz(). versatz verschiebt alles. himmel: false, wenn von oben kein Licht kommt
    netze({ versatz = [0, 0, 0], himmel = true, mitMitte = false, nur = null } = {}){
      namen.forEach((n, i) => { dicht[i] = !!n && !DURCHSICHTIG.has(n); });
      // Himmelslicht: senkrecht von oben ungebremst, zur Seite und durch Laub jedes Mal etwas weniger
      const hell = new Uint8Array(was.length); let front = [];
      if (himmel) for (let z = 0; z < gz; z++) for (let x = 0; x < gx; x++){ let l = 15; for (let y = gy - 1; y >= 0 && l; y--){ const i = y * gz * gx + z * gx + x; if (dicht[was[i]]) break; if (was[i]) l = Math.max(0, l - 2); hell[i] = l; front.push(i); } }
      const ebene = gx * gz, breite = (feld, start) => { let f = start; while (f.length){ const neu = []; for (const i of f){ const l = feld[i] - 1; if (l < 1) continue; const x = i % gx, z = (i / gx | 0) % gz, y = i / ebene | 0; for (let k = 0; k < 6; k++){ if (k === 0 ? x === gx - 1 : k === 1 ? x === 0 : k === 2 ? z === gz - 1 : k === 3 ? z === 0 : k === 4 ? y === gy - 1 : y === 0) continue; const j = i + N[k]; if (feld[j] < l && !dicht[was[j]]){ feld[j] = l; neu.push(j); } } } f = neu; } };
      breite(hell, front);
      // Blocklicht, je Farbe einmal
      const lampen = []; const quellen = new Map(); for (let i = 0; i < was.length; i++){ const n = namen[was[i]], f = n && LAMPEN[n]; if (f){ if (!quellen.has(n)) quellen.set(n, []); quellen.get(n).push(i); } }
      for (const [n, orte] of quellen){ const feld = new Uint8Array(was.length); for (const i of orte) feld[i] = 15; breite(feld, orte); lampen.push([LAMPEN[n], feld]); }
      const fest = sammle(mitMitte), loch = sammle(mitMitte), stark = l => (l / 15) ** 1.8;
      const lichtBei = zellen => { let h = 0, n = 0; const c = [0, 0, 0]; for (const i of zellen) if (!dicht[was[i]]){ n++; h += hell[i]; for (const [f, feld] of lampen){ const s = stark(feld[i]) * 1.6; c[0] += f[0] * s; c[1] += f[1] * s; c[2] += f[2] * s; } } return n ? [(h / n / 15) ** 1.3, c.map(x => x / n)] : [0, c]; };
      for (let y = a[1]; y <= b[1]; y++) for (let z = a[2]; z <= b[2]; z++) for (let x = a[0]; x <= b[0]; x++){
        const i = wo(x, y, z), n = was[i]; if (!n || nur && !nur(x, y, z)) continue; const name = namen[n], ziel = DURCHSICHTIG.has(name) ? loch : fest, bilder = SEITEN[name], wehen = DURCHSICHTIG.has(name) ? .35 : 0, m = [x + versatz[0], y + .5 + versatz[1], z + versatz[2]];
        for (const [r, u, v, bild] of FLAECHEN){
          const di = r[0] + r[2] * gx + r[1] * gx * gz, j = i + di; if (was[j] && (dicht[was[j]] || was[j] === n && streu(x, y, z) < .6) && !(los[j] && !los[i]) && !(los[i])) continue; if (y === a[1] && r[1] < 0) continue;
          const du = u[0] + u[2] * gx + u[1] * gx * gz, dv = v[0] + v[2] * gx + v[1] * gx * gz, ecken = [], frei = los[j] || dicht[was[j]] ? i : j;
          ECKEN.forEach(([s, t]) => { const p = dicht[was[j + du * s]] ? 1 : 0, q = dicht[was[j + dv * t]] ? 1 : 0, e = dicht[was[j + du * s + dv * t]] ? 1 : 0, k = p && q ? 3 : p + q + e; ecken.push(1 - k * .2); const [h, w] = lichtBei(p && q ? [j] : [j, j + du * s, j + dv * t, j + du * s + dv * t]);
            ziel.ecke([0, 1, 2].map(a => m[a] + (r[a] + u[a] * s + v[a] * t) / 2), r, (s + 1) / 2, (t + 1) / 2, KACHEL[bilder ? bilder[bild] : name] ?? 0, 1 - k * .2, h, wehen, w, los[i] ? 1 : 0, m); });
          ziel.viereck(ecken[0] + ecken[2] < ecken[1] + ecken[3]);
        }
      }
      for (const e of extra) if (e.art === "pflanze"){
        const i = wo(Math.round(e.x), Math.round(e.y), Math.round(e.z)), [h, w] = lichtBei([i]), s = (streu(e.x, e.y, e.z) - .5) * .4, t = (streu(e.z, e.x, e.y) - .5) * .4;
        for (const [p, q] of [[1, 1], [1, -1]]){ const o = [e.x + s + versatz[0], e.y + versatz[1], e.z + t + versatz[2]], b = e.gross[0] * .47;
          for (const [k, u, v] of [[-1, 0, 1], [1, 1, 1], [1, 1, 0], [-1, 0, 0]]) loch.ecke([o[0] + p * k * b, o[1] + (1 - v) * e.gross[1], o[2] + q * k * b], [0, 1, 0], u, v, KACHEL[e.name] ?? 0, v ? .55 : 1, h, v ? 0 : e.wehen, w, 0, o); loch.viereck(); }
      } else for (const [r, u, v, bild] of FLAECHEN){
        const bilder = SEITEN[e.name], i = wo(...e.m.map(Math.round)), [h, w] = lichtBei([was[i] ? i + gx * gz : i]), gr = (p, q) => Math.abs(p[0] * q[0] + p[1] * q[1] + p[2] * q[2]);
        ECKEN.forEach(([s, t]) => fest.ecke([0, 1, 2].map(a => e.m[a] + versatz[a] + (r[a] + u[a] * s + v[a] * t) / 2 * e.gross[a]), r, (s + 1) / 2 * Math.min(1, gr(u, e.gross)), (t + 1) / 2 * Math.min(1, gr(v, e.gross)), KACHEL[bilder ? bilder[bild] : e.name] ?? 0, 1, h, 0, w, 0, e.m)); fest.viereck();
      }
      return { fest: fest.form(), loch: loch.form(), hell: (x, y, z) => drin(x, y, z) ? hell[wo(x, y, z)] / 15 : 1 };
    }
  };
}
