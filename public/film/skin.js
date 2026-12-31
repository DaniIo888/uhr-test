// Die Figur im Film: der Skin mit abstehender zweiter Schicht, Cape, Elytra und was er in der Hand hält.
// Gerechnet wird in Skin-Pixeln: y nach oben, z+ nach vorne (Gesicht), x- ist seine rechte Seite, Füße bei 0, Scheitel bei 32.
import { mal, stelle } from "/film/motor.js";
import { klemme, misch, weich } from "/film/drehbuch.js";

const P = .9375 / 16;                                  // so groß ist ein Skin-Pixel in Blöcken
const ORT = (x, y, z) => stelle([x, y, z]), dreheX = w => stelle([0, 0, 0], [w, 0, 0]);
// Dreht erst um z, dann um y, dann um x. So sind die Winkel im Drehbuch gemeint
const lage = (o, [x, y, z]) => mal(mal(stelle(o, [x, 0, 0]), stelle([0, 0, 0], [0, y, 0])), stelle([0, 0, 0], [0, 0, z]));
const punktIn = (m, [x, y, z]) => [0, 1, 2].map(i => m[i] * x + m[4 + i] * y + m[8 + i] * z + m[12 + i]);
const pixelVon = (bild, b, h) => { const c = Object.assign(document.createElement("canvas"), { width: b, height: h }).getContext("2d", { willReadFrequently: true }); c.imageSmoothingEnabled = false; c.drawImage(bild, 0, 0, b, h); return c; };

// ---------- Netz aus einzelnen Pixeln ----------
// Jedes Pixel ist eine eigene Fläche mit eigener Farbe: So sind alle Kanten glatt und das Netz lässt sich überall biegen
class Sammler {
  ort = []; normale = []; daten = []; extra = []; knochen = []; index = [];
  // ecken: vier Orte reihum. schatten: wie viel Licht an jede Ecke kommt (0 bis 1). art: 1 ist ein Auge. rund: gibt jeder Ecke eine eigene Richtung
  flaeche(ecken, n, farbe, schatten, knochen = 0, art = 0, rund = () => n){
    const i = this.ort.length / 3, [A, B, , D] = ecken, x = B.map((q, k) => q - A[k]), y = D.map((q, k) => q - A[k]);
    ecken.forEach((e, k) => { const m = rund(e); this.ort.push(...e); this.normale.push(m[0] * 127, m[1] * 127, m[2] * 127, 0); this.daten.push(farbe[0], farbe[1], farbe[2], art * 255); this.extra.push(schatten[k] * 255, 0, 0, 0); this.knochen.push(knochen, 0, 0, 0); });
    const rum = (x[1] * y[2] - x[2] * y[1]) * n[0] + (x[2] * y[0] - x[0] * y[2]) * n[1] + (x[0] * y[1] - x[1] * y[0]) * n[2] > 0;
    // Die Teilung läuft durch die helleren Ecken, sonst sieht man bei den Schatten Zacken
    const quer = schatten[0] + schatten[2] < schatten[1] + schatten[3], t = quer ? [1, 2, 3, 1, 3, 0] : [0, 1, 2, 0, 2, 3]; if (!rum) t.reverse(); this.index.push(...t.map(k => i + k));
  }
  get fertig(){ return { ort: [new Float32Array(this.ort), 3], normale: [new Int8Array(this.normale), 4, true], daten: [new Uint8Array(this.daten), 4, true], extra: [new Uint8Array(this.extra), 4, true], knochen: [new Uint8Array(this.knochen), 4], index: new Uint32Array(this.index) }; }
}

// ---------- Der Körper ----------
// kasten: Größe. von: Ecke unten rechts hinten, vom Drehpunkt aus. innen, aussen: wo die Bilder im Skin anfangen. dick: so weit steht die zweite Schicht ab (überall anders, sonst flimmert es, wo sie sich treffen)
const TEILE = a => [
  { kasten: [8, 8, 8], von: [-4, 0, -4], innen: [0, 0], aussen: [32, 0], dick: .55 },
  { kasten: [8, 12, 4], von: [-4, -12, -2], innen: [16, 16], aussen: [16, 32], dick: .42 },
  { kasten: [a, 12, 4], von: [1 - a, -10, -2], innen: [40, 16], aussen: [40, 32], dick: .48 },
  { kasten: [a, 12, 4], von: [-1, -10, -2], innen: [32, 48], aussen: [48, 48], dick: .48 },
  { kasten: [4, 12, 4], von: [-2, -12, -2], innen: [0, 16], aussen: [0, 32], dick: .33, zu: 1 },
  { kasten: [4, 12, 4], von: [-2, -12, -2], innen: [16, 48], aussen: [0, 48], dick: .33, zu: -1 }
];
const RICHTUNGEN = [[0, -1], [0, 1], [1, -1], [1, 1], [2, -1], [2, 1]];
// Alte Skins (64x32) haben nur einen Arm und ein Bein: gespiegelt auf die andere Seite malen
function neuesFormat(bild){
  const alt = bild.height * 2 === bild.width || bild.naturalHeight * 2 === bild.naturalWidth, c = pixelVon(bild, 64, alt ? 32 : 64); if (!alt) return c.getImageData(0, 0, 64, 64).data;
  const n = Object.assign(document.createElement("canvas"), { width: 64, height: 64 }).getContext("2d", { willReadFrequently: true }); n.drawImage(c.canvas, 0, 0);
  for (const [vx, nx] of [[40, 32], [0, 16]]) for (const [x, y, b, h, zu] of [[4, 0, 4, 4, 4], [8, 0, 4, 4, 8], [0, 4, 4, 12, 8], [4, 4, 4, 12, 4], [8, 4, 4, 12, 0], [12, 4, 4, 12, 12]]){ n.save(); n.translate(nx + zu + b, 48 + y); n.scale(-1, 1); n.drawImage(c.canvas, vx + x, 16 + y, b, h, 0, 0, b, h); n.restore(); }
  const d = n.getImageData(0, 0, 64, 64).data; let voll = true; for (let y = 0; y < 16; y++) for (let x = 32; x < 64; x++) if ((x >= 40 && x < 56 || y >= 8) && d[(y * 64 + x) * 4 + 3] < 255) voll = false;
  if (voll) for (let y = 0; y < 16; y++) for (let x = 32; x < 64; x++) d[(y * 64 + x) * 4 + 3] = 0;                     // ganz ausgemalt: War früher kein Hut
  return d;
}
// Welche Pixel im Gesicht sind Augen? Weiß neben Farbe, links und rechts gleich. Antwortet mit den Pixeln und der Hautfarbe darunter
function findeAugen(d){
  const px = (x, y) => { const o = ((8 + y) * 64 + 8 + x) * 4; return [d[o], d[o + 1], d[o + 2]]; }, weiss = c => Math.min(...c) > 150 && Math.max(...c) - Math.min(...c) < 45;
  for (let y = 6; y > 1; y--) for (const [x, i] of [[1, 2], [2, 1], [0, 1], [2, 3], [1, 0]]) if (weiss(px(x, y)) && weiss(px(7 - x, y)) && !weiss(px(i, y)) && !weiss(px(7 - i, y))){ const h = [px(x, y + 1), px(7 - x, y + 1), px(i, y + 1)]; if (h.some(weiss)) continue; return { stellen: new Set([x, i, 7 - x, 7 - i].map(q => y * 8 + q)), lid: [0, 1, 2].map(k => ((h[0][k] + h[1][k] + h[2][k]) / 3 / 255) ** 2.2) }; }
  return { stellen: new Set(), lid: [0, 0, 0] };
}
function baueKoerper(bild, schmal){
  const d = neuesFormat(bild), s = new Sammler(), augen = findeAugen(d);
  TEILE(schmal ? 3 : 4).forEach(({ kasten: G, von, innen, aussen, dick, zu = 0 }, nr) => {
    const [w, h, t] = G, B = w + 2, H = h + 2, T = t + 2, feld = new Array(B * H * T).fill(null), nummer = (i, j, k) => (i + 1) + B * ((j + 1) + H * (k + 1));
    // Wo im Bild liegt dieses Pixel der Oberfläche? j von unten, k von hinten gezählt
    const stelleIm = ([u, v], i, j, k) => { const o = h - 1 - j; return i < 0 ? [u + k, v + t + o] : i >= w ? [u + t + w + t - 1 - k, v + t + o] : k >= t ? [u + t + i, v + t + o] : k < 0 ? [u + t + w + t + w - 1 - i, v + t + o] : j >= h ? [u + t + i, v + k] : [u + t + w + i, v + k]; };
    const farbe = (wo, i, j, k) => { const [x, y] = stelleIm(wo, i, j, k), o = (y * 64 + x) * 4; return [d[o], d[o + 1], d[o + 2], d[o + 3]]; };
    const draussen = (c, a) => c[a] < 0 || c[a] >= G[a];
    // Erst die Pixel auf den sechs Seiten, dann Kanten und Ecken: Die gibt es nur, wenn alle Nachbarn da sind
    for (const wie of [1, 2, 3]) for (let i = -1; i <= w; i++) for (let j = -1; j <= h; j++) for (let k = -1; k <= t; k++){
      const c = [i, j, k], aus = [0, 1, 2].filter(a => draussen(c, a)); if (aus.length !== wie) continue;
      if (wie === 1){ const f = farbe(aussen, i, j, k), a = f[3] / 255; if (a > .1){ const u = farbe(innen, i, j, k); feld[nummer(i, j, k)] = a > .9 ? f : f.map((q, z) => q * a + u[z] * (1 - a)); } continue; }
      const nachbarn = aus.map(a => { const n = [...c]; for (const b of aus) if (b !== a) n[b] = klemme(n[b], 0, G[b] - 1); return feld[nummer(...n)]; }); if (nachbarn.every(Boolean)) feld[nummer(i, j, k)] = nachbarn.at(-1);
    }
    const da = c => c.every((q, a) => q >= -1 && q <= G[a]) ? feld[nummer(...c)] : null;
    const linie = (a, q) => q < 0 ? von[a] - (a === 0 && zu < 0 ? .02 : dick) : q > G[a] ? von[a] + G[a] + (a === 0 && zu > 0 ? .02 : dick) : von[a] + q;
    // Wo Teile dicht aneinander liegen, kommt weniger Licht hin
    const rund = n => e => { const m = n.map((q, a) => q || klemme((e[a] - von[a]) / G[a] * 2 - 1, -1, 1) ** 3 * .42), l = Math.hypot(...m); return m.map(q => q / l); };      // Licht wie auf einer runden Kante
    const eng = (n, y) => nr === 0 ? (n[1] < 0 ? .45 : 1) : nr === 1 ? (n[1] ? .5 : n[0] ? .72 : misch(1, .72, klemme((y + 2) / 2))) : nr < 4 ? (n[0] * (nr === 2 ? 1 : -1) > 0 ? .7 : 1) : n[1] > 0 ? .5 : n[0] * (nr === 4 ? 1 : -1) > 0 ? .55 : misch(1, .7, klemme((y + 2) / 2));
    for (let i = -1; i <= w; i++) for (let j = -1; j <= h; j++) for (let k = -1; k <= t; k++){
      const c = [i, j, k], hier = da(c), aus = [0, 1, 2].filter(a => draussen(c, a)); if (!aus.length || !hier && aus.length > 1) continue;
      for (const [a, r] of RICHTUNGEN){
        const n = [0, 0, 0], b = (a + 1) % 3, e = (a + 2) % 3; n[a] = r;
        if (hier){                                     // Klotz der zweiten Schicht: jede Seite, an die nichts angrenzt
          const g = [...c]; g[a] += r; if (g.every((q, z) => q >= 0 && q < G[z]) || da(g)) continue;
          const ecken = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([x, y]) => { const o = [0, 0, 0]; o[a] = linie(a, c[a] + (r > 0 ? 1 : 0)); o[b] = linie(b, c[b] + x); o[e] = linie(e, c[e] + y); return o; });
          const flach = aus.length === 1 && aus[0] !== a, tief = q => flach && (c[aus[0]] < 0 ? q[aus[0]] >= von[aus[0]] : q[aus[0]] <= von[aus[0]] + G[aus[0]] + .001);      // Fuß des Klotzes ist dunkler
          s.flaeche(ecken, n, hier, ecken.map(q => eng(n, q[1]) * (tief(q) ? .62 : 1)), nr, 0, flach ? undefined : rund(n));
        } else if (aus[0] === a && (c[a] < 0) === (r < 0)){            // glatte Haut, dunkler neben abstehenden Klötzen
          const ecken = [], licht = [];
          for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 1]]){ const o = [0, 0, 0]; o[a] = von[a] + (r > 0 ? G[a] : 0); o[b] = von[b] + c[b] + x; o[e] = von[e] + c[e] + y; ecken.push(o); let z = 0; for (const [q, p] of [[1, 0], [0, 1], [1, 1]]){ const m = [...c]; m[b] += q * (x * 2 - 1); m[e] += p * (y * 2 - 1); if (da(m)) z++; } licht.push(eng(n, o[1]) * (1 - z * .14)); }
          s.flaeche(ecken, n, farbe(innen, i, j, k), licht, nr, nr === 0 && a === 2 && r > 0 && augen.stellen.has((h - 1 - j) * 8 + i) ? 1 : 0, rund(n));
        }
      }
    }
  });
  return { form: s.fertig, lid: augen.lid };
}

// ---------- Rakete und Mace aus kleinen Klötzen ----------
const feldVon = (blatt, nr) => { const d = pixelVon(blatt, blatt.width, blatt.height).getImageData(nr * 16, 0, 16, 16).data; return (x, y) => { const o = (y * 16 + x) * 4; return x >= 0 && y >= 0 && x < 16 && y < 16 && d[o + 3] > 25 ? [d[o], d[o + 1], d[o + 2]] : null; }; };
// kloetze: "x,y,z" → Farbe. dreh: So viel muss man das Bild drehen, damit der Gegenstand nach vorne (z) zeigt. art: 1 wird im Sturzflug glühend
function baueDing(kloetze, [gx, gy], gross, dreh, art = () => 0){
  const s = new Sammler(), c = Math.cos(dreh), i = Math.sin(dreh), O = ([x, y, z]) => { const a = (x - gx) * gross, b = (gy - y) * gross; return [z * gross, a * i + b * c, a * c - b * i]; }, R = ([x, y, z]) => [z, x * i - y * c, x * c + y * i];
  for (const [name, farbe] of kloetze){
    const m = name.split(",").map(Number);
    for (const [a, r] of RICHTUNGEN){ const g = [...m]; g[a] += r; if (kloetze.has(g.join())) continue; const n = [0, 0, 0], b = (a + 1) % 3, e = (a + 2) % 3; n[a] = r;
      s.flaeche([[0, 0], [1, 0], [1, 1], [0, 1]].map(([x, y]) => { const o = [...m]; o[a] += r > 0 ? 1 : 0; o[b] += x; o[e] += y; o[2] -= .5; return O(o); }), R(n), farbe, [1, 1, 1, 1], 0, art(m[0], m[1])); }
  }
  return s.fertig;
}
// Die Rakete ist rund: jede Reihe so tief wie breit
function raketenKloetze(px){
  const k = new Map();
  for (let y = 0; y < 16; y++){ const x = [...Array(16).keys()].filter(x => px(x, y)); if (!x.length) continue; const mitte = 8, r = Math.max(...x.map(q => Math.abs(q - mitte))); for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (r < 2 || Math.abs(a) + Math.abs(b) < r * 2){ const f = px(mitte + (Math.abs(b) > Math.abs(a) ? b : a), y) || px(mitte, y); if (f) k.set([mitte + a, y, b].join(), f); } }
  return k;
}
// Der Kopf vom Mace wird zur Mitte hin dicker, der Stiel bleibt dünn
function maceKloetze(px){
  const k = new Map(), tief = (x, y) => { if (!px(x, y)) return -1; let t = 0; while (t < 3 && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => { for (let q = 1; q <= t + 1; q++) if (!px(x + a * q, y + b * q)) return false; return true; })) t++; return t; }; let dick = 0, wo = null;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++){ const t = tief(x, y); if (t > dick || t === dick && wo && x + 15 - y > wo[0] + 15 - wo[1] && t > 1){ dick = t; wo = [x, y]; } for (let z = -t; z <= t; z++) k.set([x, y, z].join(), px(x, y)); }
  if (wo) for (const z of [-dick - 1, dick + 1]) k.set([...wo, z].join(), [226, 226, 230]);                                                          // Zacken nach vorne und hinten
  return k;
}

// ---------- Cape und Elytra ----------
// Beide sind ein dünnes Tuch aus Pixeln. Jedes kennt seine Stelle auf dem Tuch (quer 0..1 von außen nach innen, längs 0..1), der Shader biegt es. Beim Abheben wird aus dem einen das andere.
const DICK = .36;                                      // in Pixeln, das Original ist 2 bis 4 dick
function baueTuch(cape, fluegel){
  const f = { ort: [], normale: [], uv: [], daten: [], index: [] };
  const lies = bild => { const m = bild.width / 64, fein = m >= 2 ? 2 : 1, c = pixelVon(bild, 64 * fein, 32 * fein).getImageData(0, 0, 64 * fein, 32 * fein); return { fein, voll: (x, y) => c.data[(y * 64 * fein + x) * 4 + 3] > 100 }; };
  // spalten: Bildspalte je Pixel quer. quer(c): Stelle auf dem Tuch
  const stueck = ({ fein, voll }, spalten, y0, reihen, quer, seite, art) => {
    const n = spalten.length * fein, m = reihen * fein, da = (c, r) => c >= 0 && r >= 0 && c < n && r < m && voll(spalten[c / fein | 0] * fein + (spalten[1] < spalten[0] ? fein - 1 - c % fein : c % fein), y0 * fein + r);
    for (let r = 0; r < m; r++) for (let c = 0; c < n; c++) if (da(c, r)){
      const u = [quer(c / fein), quer((c + 1) / fein)], v = [r / m, (r + 1) / m], sp = spalten[c / fein | 0], rueck = spalten[1] < spalten[0], bx = fein === 1 ? [sp + .5, sp + .5] : [0, 1].map(q => sp + (rueck ? fein - c % fein - q : c % fein + q) / fein), by = fein === 1 ? [y0 + r + .5, y0 + r + .5] : [y0 + r / fein, y0 + (r + 1) / fein];
      const zu = 40 + 175 * (.7 * (r + .5) / m + .3 * (Math.sin(c * 12.9898 / fein + r * 78.233 / fein) * 43758.5453 % 1 + 1) / 2);
      const flaeche = (ecken, nn) => { const i = f.ort.length / 3; for (const [a, b, z] of ecken){ f.ort.push(u[a], v[b], z ? .5 : -.5); f.normale.push(...nn.map(q => q * 127), 0); f.uv.push(bx[a] / 64 + art, by[b] / 32); f.daten.push(seite > 0 ? 255 : 0, art * 255, zu, 0); } f.index.push(i, i + 1, i + 2, i, i + 2, i + 3); };
      flaeche([[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], [0, 0, 1]); flaeche([[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]], [0, 0, -1]);
      if (!da(c - 1, r)) flaeche([[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], [-1, 0, 0]); if (!da(c + 1, r)) flaeche([[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], [1, 0, 0]);
      if (!da(c, r - 1)) flaeche([[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], [0, -1, 0]); if (!da(c, r + 1)) flaeche([[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], [0, 1, 0]);
    }
  };
  // Das Cape: Außenseite ab (1, 1), von hinten gesehen ist links seine linke Seite. Zwei Hälften, damit es sich beim Abheben teilt
  if (cape){ const b = lies(cape); stueck(b, [1, 2, 3, 4, 5], 1, 16, c => c / 5, 1, 0); stueck(b, [10, 9, 8, 7, 6], 1, 16, c => c / 5, -1, 0); }
  // Die Flügel: Außenseite ab (36, 2), dazu je eine Spalte von den alten schmalen Kanten, sonst fehlt ein Stück vom Umriss
  const b = lies(fluegel), spalten = [35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 22];
  for (const seite of [1, -1]) stueck(b, spalten, 2, 20, c => c / 12, seite, 1);
  return { ort: [new Float32Array(f.ort), 3], normale: [new Int8Array(f.normale), 4, true], uv: [new Float32Array(f.uv), 2], daten: [new Uint8Array(f.daten), 4, true], index: new Uint32Array(f.index) };
}
// Farbe auch neben die Ränder malen, sonst wird es dort bei großen Bildern hell
function mitRand(bild){ const c = Object.assign(document.createElement("canvas"), { width: bild.width, height: bild.height }).getContext("2d"); c.drawImage(bild, 0, 0); c.globalCompositeOperation = "destination-over"; for (let i = 0; i < 2; i++) for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) c.drawImage(c.canvas, x, y); return c.canvas; }

// ---------- Shader ----------
// Licht nur für ihn, wie im Kino: eine helle Kante von schräg hinten und ein wenig Licht von der Kamera. So steht er in jedem Licht vor dem Hintergrund
const HELD = `uniform float uKante, uFuell;
vec3 zahm(vec3 c){ return c / (1. + .32 * max(c.r, max(c.g, c.b))); }                    // helle Pixel (Augen, Schuhe) nicht überstrahlen
void held(inout Stoff s, float stark){
  vec3 v = normalize(uKamera - vOrt), r = normalize(cross(v, vec3(0., 1., 0.)) + 1e-4), h = cross(r, v); float da = clamp(dot(uSonne, r) * 4., -1., 1.);
  vec3 sonne = uSonneFarbe * uSonnenschein + vec3(.5, .24, .1) * uTiefeUnten, licht = mix(sonne, uLichtOben * 3., .3), n = s.normale;
  float k = pow(max(dot(n, normalize(-v * .62 + h * .55 + r * da)), 0.), 1.4) + .35 * pow(max(dot(n, normalize(-v * .7 + h * .3 - r * da)), 0.), 1.6);
  s.leuchten += (s.farbe * .92 + .018) * licht * k * uKante * stark * s.ecke;
  s.leuchten += s.farbe * (uLichtOben + uLichtUnten + sonne * .07) * max(dot(n, normalize(v + h * .35 - r * da * .5)), 0.) * uFuell * s.ecke;
}
`;
const KOERPER_V = `uniform mat4 uKnochen[6]; uniform vec4 uGelenk[6];      // Gelenk: Höhe, Winkel, wie weit es weich ist, Winkel oben am Teil
flat out vec4 vFarbe; out float vEcke; flat out float vAuge;
void form(inout vec3 p, inout vec3 n){
  int i = int(knochen.x + .5); vec4 g = uGelenk[i]; float d = p.y - g.x, k = tan(g.y * .5) * max(0., 1. - abs(d) / g.z);
  p.y += p.z * tan(g.w * .5) * .85 * max(0., 1. + p.y / 5.) * step(3.5, float(i));      // Hüfte: das Bein schließt an den Rumpf an
  // Auf Gehrung geschnitten wie ein Bilderrahmen: keine Lücke und keine Naht im Knie
  if (d >= 0.) p.y -= p.z * k; else { float y = d + p.z * k, z = p.z, c = cos(g.y), s = sin(g.y); p = vec3(p.x, g.x + y * c - z * s, y * s + z * c); n = vec3(n.x, n.y * c - n.z * s, n.y * s + n.z * c); }
  p = (uKnochen[i] * vec4(p, 1.)).xyz; n = mat3(uKnochen[i]) * n; vFarbe = daten; vAuge = daten.a; vEcke = extra.x;
}`;
const KOERPER_F = `flat in vec4 vFarbe; in float vEcke; flat in float vAuge; uniform float uBlinzeln; uniform vec3 uLid; ${HELD}
void stoff(inout Stoff s){
  vec3 c = pow(vFarbe.rgb, vec3(2.2)); if (vAuge > .5) c = mix(c, uLid, uBlinzeln);
  s.farbe = zahm(c); s.ecke = vEcke; s.rau = vAuge > .5 && uBlinzeln < .5 ? .25 : .8; s.durch = .1; s.mit = 1.; held(s, 1.);
}`;
const DING_V = `flat out vec4 vFarbe; out vec3 vStelle; void form(inout vec3 p, inout vec3 n){ vFarbe = daten; vStelle = p; }`;
const DING_F = `flat in vec4 vFarbe; in vec3 vStelle; uniform float uGlut, uMetall; ${HELD}
void stoff(inout Stoff s){
  s.farbe = zahm(pow(vFarbe.rgb, vec3(2.2))); s.rau = mix(.8, .38, uMetall); s.metall = uMetall * .35; s.mit = 1.; held(s, 1.2);
  // Zauberschimmer: helle Streifen laufen darüber
  float z = sin(dot(vStelle, vec3(.5, .9, .7)) * .55 - uZeit * 1.9), hell = dot(uLichtOben + uLichtUnten, vec3(.4)); s.leuchten += uMetall * vec3(.42, .12, .9) * pow(max(z, 0.), 10.) * (hell + .02) * 1.6 * (1. - uGlut);
  float heiss = uGlut * vFarbe.a; vec3 q = floor(vStelle * .8 + .5); heiss *= .55 + .45 * sin(uZeit * 9. + zufall(q) * 6.28); s.leuchten += mix(vec3(2., .18, .01), vec3(6.5, 2.1, .3), heiss * heiss) * heiss * uGlut;
}`;
// uTuch: Winkel oben, Bogen, Wind, Schwung zur Seite. uSchwinge: Bogen, Wölbung, Wind. uWandel: 0 Cape, 1 Elytra
const TUCH_V = `uniform mat4 uFluegel[2], uRuecken; uniform vec4 uTuch, uSchwinge; uniform float uWandel; out float vLaengs; flat out float vArt;
vec3 cape(float seite, vec2 q){
  float x = seite * 5. * (1. - q.x), y = 0., z = 0., h = q.y / 6.;
  for (int i = 0; i < 6; i++){ float t = (float(i) + .5) * h, w = uTuch.x + uTuch.y * t + uTuch.z * t * (.2 * sin(uZeit * 6.3 - t * 4.6) + .11 * sin(uZeit * 10.1 - t * 8. + x * .35)); w = max(w, .035); y -= cos(w) * h * 16.; z -= sin(w) * h * 16.; }
  // Falten, die nach unten stärker werden, und ein Schwung zur Seite
  z -= (.3 + .35 * uTuch.z) * q.y * (1. + sin(x * 1.3 + .7 + uTuch.z * sin(uZeit * 3.1 + q.y * 2.) * .8)); x *= 1. + .06 * q.y; x += uTuch.w * q.y * q.y * 5.;
  return (uRuecken * vec4(x, y, z, 1.)).xyz;
}
vec3 schwinge(float seite, vec2 q){
  float a = q.x * 12. - 1., t = q.y, f = uSchwinge.x * t + uSchwinge.z * t * t * (.13 * sin(uZeit * 11. - t * 3.4 + seite) + .05 * sin(uZeit * 23. - t * 7. + a * .3)) + 1e-3, c = max(a, 0.) / 10.;
  // Bogen über die Länge, Wölbung quer, feine Rippen wie bei Federn. Die hintere Kante flattert
  float y = -20. * t * sin(f) / f, z = -20. * t * (1. - cos(f)) / f + uSchwinge.y * c * c * t - .16 * sin(a * 1.571) * min(t * 3., 1.) + uSchwinge.z * .42 * c * c * t * sin(uZeit * 17. - a * .8 - t * 6.);
  return (uFluegel[seite > 0. ? 0 : 1] * vec4(-seite * a, y, z, 1.)).xyz;
}
vec3 tuch(float s, vec2 q){ return mix(cape(s, q), schwinge(s, q), uWandel); }
void form(inout vec3 p, inout vec3 n){
  float s = daten.x > .5 ? 1. : -1.; vec2 q = p.xy; float dick = p.z; vLaengs = q.y; vArt = daten.y;
  if ((daten.y > .5) != (uWandel > daten.z)){ p = vec3(0.); return; }                  // Beim Verwandeln tauscht Pixel für Pixel
  vec3 o = tuch(s, q), a = tuch(s, q + vec2(.02, 0.)) - o, b = tuch(s, q + vec2(0., .02)) - o, h = normalize(cross(a, b)) * -s;
  p = o + h * dick * ${(DICK * P).toFixed(5)}; n = normalize(a) * n.x + normalize(b) * n.y + h * n.z;
}`;
const TUCH_F = `in float vLaengs; flat in float vArt; uniform sampler2D uCapeBild, uFluegelBild; ${HELD}
void stoff(inout Stoff s){
  vec3 c = (vArt > .5 ? texture(uFluegelBild, vUv - vec2(1., 0.)) : texture(uCapeBild, vUv)).rgb; s.farbe = zahm(c) * .88; s.rau = .72; s.mit = 1.; s.ecke = mix(.75, 1., smoothstep(0., .25, vLaengs));
  // Steht die Sonne auf der anderen Seite, leuchtet der dünne Stoff
  float gegen = -dot(s.flach, uSonne); vec3 v = normalize(uKamera - vOrt);
  if (gegen > -.15 && uSonnenschein > 0.) s.leuchten += pow(s.farbe, vec3(.82)) * vec3(1.12, 1., .85) * uSonneFarbe * uSonnenschein * schatten0(vOrt + uSonne * .07, uSonne) * smoothstep(-.15, .25, gegen) * (.26 + .7 * pow(max(dot(-v, uSonne), 0.), 5.)) * (1. - .6 * uAll);
  held(s, .7 - .35 * uAll);
}`;

// ---------- Alles zusammen ----------
export function baueSkin(motor, { blatt, fluegel }){
  const licht = { uKante: 1, uFuell: 1 }, leer = Object.assign(document.createElement("canvas"), { width: 64, height: 64 });
  let schmal = true, capeBild = null, amBoden = false; const start = baueKoerper(leer, true);
  const koerper = motor.netz({ form: start.form, vertex: KOERPER_V, stoff: KOERPER_F, sichtbar: false, werte: { ...licht, uLid: start.lid, uBlinzeln: 0, uKnochen: new Float32Array(96), uGelenk: new Float32Array(24) } });
  const bildCape = motor.textur(mitRand(fluegel), { mips: true }), bildFluegel = motor.textur(mitRand(fluegel), { mips: true });
  const tuch = motor.netz({ form: baueTuch(null, fluegel), vertex: TUCH_V, stoff: TUCH_F, sichtbar: false, werte: { ...licht, uCapeBild: bildCape, uFluegelBild: bildFluegel, uFluegel: new Float32Array(32), uTuch: [0, 0, 0, 0], uSchwinge: [0, 0, 0, 0], uWandel: 0 } });
  const ding = (form, uMetall) => motor.netz({ form, vertex: DING_V, stoff: DING_F, sichtbar: false, werte: { ...licht, uGlut: 0, uMetall } });
  const rakete = ding(baueDing(raketenKloetze(feldVon(blatt, 5)), [8.5, 12.6], .82, -Math.PI / 2), 0), mace = ding(baueDing(maceKloetze(feldVon(blatt, 6)), [3.6, 12.4], 1.3, -Math.PI / 4, (x, y) => x - y > -1 ? 1 : 0), 1);
  // Was nachschwingt, merkt sich die letzte Stelle
  let alt = null, schwung = [0, 0], tempo = [0, 0];

  // Stellt die Füße auf den Boden: Geht er tief, beugen sich die Knie von selbst. h: Höhe der Hüfte über dem Boden in Pixeln, n: Neigung des Körpers
  function bein(w, knie, h, n){
    const a = w + n, y = 6 * Math.cos(a) + 6 * Math.cos(a + knie), z = 6 * Math.sin(a) + 6 * Math.sin(a + knie); if (y <= h) return [w, knie];
    const weit = Math.min(11.98, Math.max(3.4, Math.hypot(h, z))), k = 2 * Math.acos(weit / 12); return [Math.atan2(z, h) - k / 2 - n, k];
  }
  function bild(s){
    const f = s.figur, g = f.gelenke, kn = koerper.werte.uKnochen, ge = koerper.werte.uGelenk, wind = f.wind;
    const ganz = mal(stelle(f.mitte, [f.neigung, f.dreh, f.schraeg], P), stelle([0, 0, 0], [0, f.schraube, 0])), huefte = mal(ganz, ORT(0, -4, 0));
    // Der Rumpf biegt sich halb an der Hüfte und halb in der Mitte, die Schultern drehen sich beim Laufen mit den Armen
    const [rx, ry, rz] = g.rumpf, dreher = klemme((g.armL[0] - g.armR[0]) * .09, -.16, .16), taille = rx * .55;
    const oben = mal(mal(mal(huefte, lage([0, 0, 0], [rx * .45, ry * .5, rz])), lage([0, 5, 0], [taille, ry * .5 + dreher, 0])), ORT(0, 7, 0));
    const zurueck = Math.sin(klemme(-g.kopf[0], 0, 1.5)), kopf = mal(oben, lage([0, 1.7 * zurueck, 1.5 * zurueck], [g.kopf[0], g.kopf[1] - dreher, g.kopf[2]]));
    const armR = mal(oben, lage([-5, -2, 0], g.armR)), armL = mal(oben, lage([5, -2, 0], g.armL));
    let [bR, kR, bL, kL] = [g.beinR[0], g.knieR, g.beinL[0], g.knieL]; const n = Math.atan2(Math.sin(f.neigung), Math.cos(f.neigung));
    if (s.y > -1.2 && s.y < .5 && Math.abs(n) < 1){ const h = (f.mitte[1] - Math.min(s.y, 0)) / P - 4 * Math.cos(n); [bR, kR] = bein(bR, kR, h, n); [bL, kL] = bein(bL, kL, h, n); }
    const beinR = mal(huefte, lage([-2, 0, 0], [bR, g.beinR[1], g.beinR[2]])), beinL = mal(huefte, lage([2, 0, 0], [bL, g.beinL[1], g.beinL[2]]));
    [kopf, oben, armR, armL, beinR, beinL].forEach((m, i) => kn.set(m, i * 16));
    ge.set([-99, 0, 1, 0, -7, -taille, 4, 0, -4, g.ellbogenR, 3.5, 0, -4, g.ellbogenL, 3.5, 0, -6, kR, 4, bR, -6, kL, 4, bL]);
    const w = s.zeit % 4.7; koerper.werte.uBlinzeln = w > 2.2 && w < 2.33 || w > 3.9 && w < 4.0 ? 1 : 0; koerper.sichtbar = true;

    // Schwung: Fällt oder dreht er sich, zieht das Tuch nach
    const dt = alt ? s.zeit - alt.zeit : 0, ziel = dt > .001 && dt < .12 ? [klemme(-(f.mitte[1] - alt.y) / dt * .05, -.12, .7), klemme(-(f.dreh - alt.dreh) / dt * .14, -.5, .5)] : [0, 0];
    if (dt <= 0 || dt > .5){ schwung = [0, 0]; tempo = [0, 0]; } else for (let i = 0; i < 2; i++){ const d = Math.min(dt, .04); tempo[i] += ((ziel[i] - schwung[i]) * 60 - tempo[i] * 7) * d; schwung[i] += tempo[i] * d; }
    alt = { zeit: s.zeit, y: f.mitte[1], dreh: f.dreh };
    const wandel = amBoden ? 1 : f.elytra, t = tuch.werte, beine = Math.max(0, Math.sin(bR - rx), Math.sin(bL - rx));
    tuch.sichtbar = !!capeBild || wandel > .1; t.uWandel = wandel; t.uRuecken = mal(oben, ORT(0, -.1, -2.75));
    t.uTuch = [Math.max(.05 + beine * .34, g.cape[0] * .72 - klemme(n + rx, 0, .7) * .35 + schwung[0]), g.cape[1] + g.cape[0] * .3 + schwung[0] * .5, .22 + wind + klemme(g.cape[0] - .2), schwung[1] + .03 * Math.sin(s.zeit * 1.1)];
    // Zusammengelegte Flügel weichen Armen und Beinen aus: Winkel von der Schulter bis zu Ellbogen, Knie und Ferse
    const [fx0, fy, fz, bogen, woelbung] = g.fluegel, platz = Math.max(...[[bR, kR], [bL, kL]].map(([b, k]) => { const a = b - rx, z = 6 * Math.sin(a), y = 12 + 6 * Math.cos(a); return Math.max(Math.atan2(z + .8, y), Math.atan2(z + 6 * Math.sin(a + k) + 1.4, y + 6 * Math.cos(a + k))); }), ...[g.armR[0], g.armL[0]].map(a => Math.abs(a) < 1.2 ? Math.atan2(6 * Math.sin(a) + .4, 2 + 6 * Math.cos(a)) : 0));
    const fx = Math.max(fx0, misch(platz, 0, klemme(f.offen * 1.6))), schlag = .02 * Math.sin(s.zeit * 2.3) * f.offen;
    t.uFluegel.set(mal(oben, lage([5, -.1, -2.7], [fx, fy, fz + schlag])), 0); t.uFluegel.set(mal(oben, lage([-5, -.1, -2.7], [fx, -fy, -fz - schlag])), 16); t.uSchwinge = [bogen + schwung[0] * .3 + .1 * (1 - f.offen), woelbung, wind * misch(.35, 1, f.offen), 0];

    // In der rechten Hand. Mit dem Arm nach oben zeigt der Gegenstand voraus, holt er weiter aus, liegt das Mace hinter dem Kopf
    const hand = mal(mal(armR, stelle([schmal ? -.5 : -1, -4, 0], [g.ellbogenR, 0, 0])), ORT(0, -5.2, 0)), ax = g.armR[0], voraus = weich(-1.6, -2.7, ax) * (1 - weich(-3.05, -3.4, ax)), inHand = (von, bis, vor) => mal(dreheX(misch(von, bis, voraus)), ORT(0, 0, vor * voraus));      // nach vorne geschoben, sonst steckt das Ende im Arm
    const rz2 = f.rakete * weich(-1.2, -2.2, ax); rakete.sichtbar = rz2 > .01; if (rakete.sichtbar) rakete.werte.uModell = mal(mal(hand, inHand(1.1, 1.56, 1.5)), stelle([0, 0, 0], [0, 0, 0], rz2));
    mace.sichtbar = f.mace > .01; if (mace.sichtbar){ mace.werte.uModell = mal(mal(hand, inHand(.12, 1.5, 3.6)), stelle([0, 0, 0], [0, 0, 0], f.mace)); mace.werte.uGlut = f.glut; }
    // Für Funken und Licht: Wo sind die Rakete, der Kopf vom Mace und die Flügelspitzen?
    f.orte = { rakete: punktIn(mal(hand, inHand(1.1, 1.56, 1.5)), [0, 0, -1.5]), mace: punktIn(mal(hand, inHand(.12, 1.5, 3.6)), [0, 0, 13]), spitzen: [0, 1].map(i => punktIn(t.uFluegel.subarray(i * 16, i * 16 + 16), [i ? 7 : -7, -19 * Math.cos(bogen * .5), -19 * Math.sin(bogen * .5)])) };
    if (f.glut > .05 && s.lampen.length < 4) s.lampen.push({ ort: f.orte.mace, weit: 7, farbe: [7 * f.glut, 2.3 * f.glut, .5 * f.glut] });
    const kante = misch(misch(.62, .5, s.all), .8, s.unten), fuell = misch(.4, .9, s.all) + s.unten * .8; for (const x of [koerper, tuch, rakete, mace]){ x.werte.uKante = kante; x.werte.uFuell = fuell; }
  }
  const neuesTuch = elytra => { tuch.tausche(baueTuch(capeBild, elytra && capeBild ? capeBild : fluegel)); motor.textur(mitRand(elytra && capeBild ? capeBild : fluegel), { mips: true, alt: bildFluegel }); if (capeBild) motor.textur(mitRand(capeBild), { mips: true, alt: bildCape }); };
  return {
    skin(b, s){ schmal = !!s; const n = baueKoerper(b, schmal); koerper.tausche(n.form); koerper.werte.uLid = n.lid; },
    cape(b, elytra, boden){ capeBild = b; amBoden = !!boden; neuesTuch(elytra); },
    bild, entferne(){ for (const n of [koerper, tuch, rakete, mace]) n.entferne(); for (const b of [bildCape, bildFluegel]) motor.gl.deleteTexture(b.t); }
  };
}
