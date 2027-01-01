// Eggs Buch (leseplatz.js): Einband, zwei Stapel Blätter und das Blatt, das er gerade umschlägt. Jede Seite wird erst gemalt, wenn man sie sieht.
// Maße in Einheiten der Figur (ein Pixel vom Skin). Im Buch zeigt x nach links (von ihm aus), y von den Seiten weg, z von ihm weg zum oberen Rand. 0 ist der Falz
const PI = Math.PI, klemme = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), weich = x => { const t = klemme(x); return t * t * (3 - 2 * t); };
export const BLAETTER = 40, BREIT = 7, HOCH = 9.5;     // so viele Blätter hat es, so groß ist eine Seite
const DICK = 2.3 / BLAETTER, FALZ = .5, V = .15;       // ein Blatt, so tief liegt der Falz über dem Deckel, und so weit stehen die Hälften schräg
const PB = 28, PH = 38;                                // Bildpunkte einer Seite

// ---------- Die Seiten ----------
// Zufall, der bei gleicher Saat immer gleich ist: Blättert er zurück, steht da noch dasselbe
const wuerfel = saat => () => { saat = saat + 0x6D2B79F5 | 0; let t = Math.imul(saat ^ saat >>> 15, 1 | saat); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const FARBEN = { k: "#3b2a20", w: "#fffdf6", e: "#f3dfb4", h: "#c79a66", n: "#8b5a35", q: "#64402a", r: "#c0353b", o: "#e0822c", y: "#f2c33c", v: "#4c8a3b", l: "#82bf57", b: "#3a7fd6", c: "#4fc6d6", p: "#9a4cc4", m: "#f08fb0", g: "#9ba3aa", d: "#5d646c", s: "#dfe4e8" };
const BILDER = {
  schwert: "..........kk/.........kck/........kcck/.......kcck/......kcck/.....kcck/kk..kcck/.kkkcck/..knck/.kn.kkk/kn...kk/k",
  ei: "...kkkk/..keewwk/.keeewwek/.keeeeeek/keevveeeek/keevveeoek/keeeeeeeek/keooeevvhk/keooeevvhk/.keeeeehk/..kehhhk/...kkkk",
  truthahn: "....r.y.r/..o.ryoyr.o/.oyoryoyroyo/.ryonnnnnoyr/oroynnnnnyoro/.yonknnnknoy/..onnnynnno/..ronnrnnor/...nnhhhnn/...nhhhhhn/....nhhhn/.....y.y",
  auge: "....kkkk/..kkwwwwkk/.kwwbbbbwwk/kwwbbkkbbwwk/kwbbkkksbbwk/kwbbkkkkbbwk/kwwbbkkbbwwk/.kwwbbbbwwk/..kkwwwwkk/....kkkk",
  block: ".....ll/...llvlll/.llllllvlll/lvllllllllvl/nnllvlllllqq/nnnnllllqqqq/nhnnnnqqqqqq/nnnnhnqqnqqq/nnnnnnqqqqnq/.nnhnnqqqqq/...nnnqqq/.....nq",
  trank: "...kkkk/...khhk/...ks.k/...ks.k/..ks..wk/.ks....wk/kpppmpppwk/kppppppppk/kpmppppppk/kppppmpppk/.kppppppk/..kkkkkk",
  baum: "....vvvv/..vvlvvvvv/.vvllvvlvvv/.vlvvvvvlvv/vvvvlvvvvvvv/.vvllvvvlvv/..vvvvvlvv/....vnnv/.....nn/.....nh/....nnnn",
  burg: "g.g.g...g.g.g/ggggg.r.ggggg/.gdg..rr..gdg/.ggg..k..ggg/.gggg.g.gggg/.gsggggggggg/.gdgggsgggdg/.ggggdddgsgg/.gsggdkdgggg/.ggggdkdgggg",
  pilz: "....rrrr/..rrwwrrrr/.rrwwrrrwrr/.rrrrrrrwwr/rrwrrwwrrrrr/rrrrrwwrrwwr/.kkeeeeeekk/....eehe/....eehe/...leeeel/.llvvllvvl",
  schluessel: ".yyyy/yy..yy/y....yyyyyyy/y....yoooyoy/yy..yy...y.y/.oooo",
  schaedel: "..kkkkkk/.kwwwwwwk/kwwwwwwwsk/kwkkwwkksk/kwkkwwkksk/kwwwkkwwsk/.kwwwwssk/..kwkwkwk/..kkkkkkk",
  mond: "...yyyy...w/.yyyy/yyyy.....w/yyy.......w/yyy..w/yyyy/.yyyyy..yy/..yyyyyyy/....yyy",
  herz: ".rr...rr/rmrr.rrrr/rmrrrrrrr/rrrrrrrrr/.rrrrrrr/..rrrrr/...rrr/....r",
  hacke: "...ccccc/..ccccccccc/.......nccc/......nn.ccc/.....nn..ccc/....nn....cc/...nn.....cc/..nn......c/.nn/nn",
  kuchen: "..r..r..r/.wwwwwwwww/wwrwwwrwwww/wwwwwwwwwww/nwnnwnnwnnw/nnnnnnnnnnn/hhhhhhhhhhh/nnnnnnnnnnn",
  fisch: "....oooo....o/..oooyoooo.oo/.okooyooyoooo/oooooyooyooo/.ooooyooyo.oo/...ooooo....o",
  fackel: "...y/..yoy/..oyo/..oro/..nhn/...n/..nh/...n/..hn/...n",
  blume: "...rr.rr/..rrryrrr/...ryyyr/..rrryrrr/...rr.rr/.....v/.ll..v/..llvv..ll/....vvlll/.....vv/.....v"
};
const TINTE = "#4a382a", BLASS = "#a3927a", ROT = "#9c2f2c", BLAU = "#2f5688";
// Malt eine Seite und merkt sich, wo etwas zum Lesen steht: [von, bis, Zeile] oder bei Bildern [Mitte, null, Zeile]
function maleSeite(c, art, nr, z){
  const weg = [], bis = n => Math.floor(z() * n), eins = l => l[bis(l.length)], innen = nr % 2 ? 3 : 2, L = innen, R = PB - 5 + innen;
  const px = (x, y, f, b = 1, h = 1) => { c.fillStyle = f; c.fillRect(Math.round(x), Math.round(y), b, h); };
  px(0, 0, "#f4e9cf", PB, PH); for (let i = 0; i < 46; i++) px(bis(PB), bis(PH), eins(["#eee1c2", "#f9f1dd", "#ecdcb9"]));
  px(nr % 2 ? PB - 1 : 0, 0, "#e3d1a8", 1, PH); px(0, 0, "#e9dab6", PB, 1); px(0, PH - 1, "#e3d1a8", PB, 1); if (z() < .3) px(nr % 2 ? PB - 2 - bis(2) : 1, bis(PH - 6), "#dcc797", 2, 2);      // vergilbt, manchmal ein Fleck
  // Eine Zeile aus Wörtern, kleine Haken darüber und darunter sehen aus wie Buchstaben
  const zeile = (a, b, y, f = TINTE) => {
    if (y > 30) return;                                // da unten steht die Seitenzahl
    weg.push([a, b, y]);
    for (let x = a; x < b;){ const n = Math.min(b - x, 1 + bis(5) + bis(2)); px(x, y, f, n); for (let i = 0; i < n; i++) if (z() < .3) px(x + i, y - 1, f + "88"); else if (z() < .12) px(x + i, y + 1, f + "66"); x += n + 1; }
  };
  const absatz = (y, n, { a = L, b = R, einzug = 2, f } = {}) => { for (let i = 0; i < n; i++) zeile(a + (i ? 0 : einzug), i === n - 1 && n > 1 ? a + 4 + bis(b - a - 5) : b - bis(2), y + i * 3, f); return y + n * 3 + 1; };
  const titel = (y, f = eins([TINTE, ROT, BLAU])) => { const b = 9 + bis(9), a = Math.round((L + R - b) / 2); weg.push([a, a + b, y]); for (let x = a; x < a + b;){ const n = Math.min(a + b - x, 2 + bis(5)); px(x, y, f, n, 2); if (z() < .6) px(x, y - 1, f); x += n + 1; } return y + 5; };
  const schmuck = y => { const m = Math.round((L + R) / 2), f = eins([ROT, BLAU, "#b08a3a"]); px(m - 1, y, f, 2, 2); for (let i = 3; i < 4 + bis(6); i += 2){ px(m - 1 - i, y + .5, BLASS); px(m + i, y + .5, BLASS); } return y + 4; };
  const bild = (name, x, y, lesen = true) => { const r = BILDER[name].split("/"), b = Math.max(...r.map(q => q.length)); x = Math.round(x - b / 2); r.forEach((q, j) => [...q].forEach((f, i) => f !== "." && px(x + i, y + j, FARBEN[f]))); if (lesen) weg.push([x + b / 2, null, y + r.length / 2]); return y + r.length + 2; };
  const rahmen = (x, y, b, h, f) => { px(x, y, BLASS, b, h); px(x + 1, y + 1, f, b - 2, h - 2); weg.push([x + b / 2, null, y + h / 2]); };
  const namen = Object.keys(BILDER), mitte = (L + R) / 2;
  const ARTEN = {
    kapitel(){
      let y = titel(5 + bis(4)); y = schmuck(y); const f = eins([ROT, BLAU, "#3f7a3a"]), g = 6 + bis(2);
      px(L, y, f, g, g); px(L + 1, y + 1, "#f4e9cf", g - 2, g - 2); for (let i = 0; i < 9; i++) px(L + 1 + bis(g - 2), y + 1 + bis(g - 2), f);      // ein großer Anfangsbuchstabe
      for (let i = 0; i < 2; i++) zeile(L + g + 1, R - bis(2), y + 2 + i * 3); absatz(y + g + 2, 3 + bis(2), { einzug: 0 });
    },
    text(){ let y = 4; while (y < 28) y = absatz(y, Math.min(3 + bis(4), Math.ceil((33 - y) / 3))) + bis(2); },
    bildOben(){ let y = bild(eins(namen), mitte, 3 + bis(3)); zeile(mitte - 6 - bis(3), mitte + 6 + bis(3), y, BLASS); while (y < 27) y = absatz(y + 4, 2 + bis(3)) - 3; },
    bildUnten(){ let y = absatz(4, 3 + bis(3)); if (z() < .5) y = schmuck(y); bild(eins(namen), mitte + bis(5) - 2, Math.min(y + 1 + bis(3), 22)); },
    bildDaneben(){ const d = z() < .5, x = d ? L + 6 : R - 6, name = eins(namen.filter(n => n !== "burg" && n !== "fisch")); let y = z() < .5 ? titel(4) : absatz(4, 2); bild(name, x, y); for (let i = 0; i < 4; i++) zeile(d ? L + 14 : L, d ? R : R - 14, y + 1 + i * 3); absatz(y + 15, 2 + bis(3)); },
    drei(){ let y = 3; const n = [...namen].filter(n => BILDER[n].split("/").length < 11).sort(() => z() - .5); for (let i = 0; y < 26 && i < 3; i++){ const d = (i + nr) % 2, h = BILDER[n[i]].split("/").length; bild(n[i], d ? L + 6 : R - 6, y); for (let j = 0; j < 3; j++) zeile(d ? L + 14 : L, d ? R - bis(3) : R - 14 - bis(2), y + 1 + j * 3); y += Math.max(h, 9) + 2; } },
    karte(){
      const h = 20 + bis(5), p = [1, 2, 3].map(() => z() * 9); rahmen(L, 3, R - L, h, "#8fbccb");
      const land = (x, y) => Math.sin(x * .42 + p[0]) + Math.sin(y * .5 + p[1]) + Math.sin((x + y) * .31 + p[2]) * .9;
      for (let x = 0; x < R - L - 2; x++) for (let y = 0; y < h - 2; y++){ const q = land(x, y); if (q > -.25) px(L + 1 + x, 4 + y, q < .05 ? "#e7d59a" : q > 1.5 ? "#9a927e" : q > .9 ? "#6f9f55" : "#93bd68"); }
      let x = L + 3, y = 4 + bis(h - 6); for (; x < R - 5; x += 2){ px(x, y, ROT); y = klemme(y + bis(3) - 1, 5, h); } for (const [i, j] of [[0, 0], [1, 1], [2, 2], [2, 0], [0, 2]]) px(x - 1 + i, y - 1 + j, ROT);      // dort liegt der Schatz
      absatz(h + 6, 2, { einzug: 0 });
    },
    plan(){
      const h = 18 + bis(4); rahmen(L, 3, R - L, h, "#e6e0d0"); for (let x = L + 2; x < R - 1; x += 3) px(x, 4, "#d3cbb8", 1, h - 2); for (let y = 5; y < h + 2; y += 3) px(L + 1, y, "#d3cbb8", R - L - 2, 1);
      let x = L + 2, y = 5 + 3 * bis(4); for (let i = 0; i < 7; i++){ const q = i % 2, n = 3 * (1 + bis(2)) * (q && y > 12 ? -1 : 1); for (let j = 0; j <= Math.abs(n); j++) px(klemme(q ? x : x + j, L + 1, R - 2), klemme(q ? y + Math.sign(n) * j : y, 4, h + 1), "#c9302c"); if (q) y = klemme(y + n, 5, h); else x = Math.min(x + n, R - 4); if (z() < .5) px(x - 1, y - 1, eins(["#5d646c", "#e0822c", "#8b5a35"]), 3, 3); }
      for (let i = 0; i < 3; i++){ px(L, h + 6 + i * 4, eins(["#c9302c", "#5d646c", "#e0822c"]), 2, 2); zeile(L + 4, R - bis(6), h + 7 + i * 4); }
    },
    rezept(){
      let y = titel(4); const f = [0, 1].map(() => eins(["#8b5a35", "#9ba3aa", "#4fc6d6", "#f2c33c", "#c0353b", "#82bf57"])), m = bis(512); weg.push([L + 7, null, y + 6]);
      for (let i = 0; i < 9; i++){ const X = L + i % 3 * 4, Y = y + Math.floor(i / 3) * 4; px(X, Y, BLASS, 4, 4); px(X + 1, Y + 1, "#e5d8b8", 3, 3); if (m >> i & 1 || i === 4) px(X + 1, Y + 1, f[i % 2], 2, 2); } px(L + 12, y, BLASS, 1, 13); px(L, y + 12, BLASS, 13, 1);
      px(L + 14, y + 6, TINTE, 3); px(L + 16, y + 5, TINTE, 1, 3); px(L + 18, y + 3, BLASS, 6, 6); px(L + 19, y + 4, f[0], 4, 4); px(L + 19, y + 4, "#ffffff88", 1, 1); absatz(y + 16, 3 + bis(2));
    },
    liste(){ let y = titel(4); const f = eins([ROT, BLAU, "#3f7a3a", "#b08a3a"]), n = 6 + bis(2); for (let i = 0; i < n; i++, y += 4){ if (z() < .7) px(L, y - 1, f, 2, 2); else { px(L, y - 1, BLASS, 2, 2); px(L + 1, y - 2, "#3f7a3a", 1, 2); } zeile(L + 4, R - bis(9), y); } },
    gedicht(){ let y = titel(4, TINTE) + 1; for (let s = 0; y < 29; s++, y += 2) for (let i = 0; i < 3 && y < 32; i++, y += 3){ const b = 9 + bis(8); zeile(mitte - b / 2 | 0, mitte + b / 2 | 0, y); } },
    landschaft(){
      const h = 24 + bis(5), himmel = eins([["#8fc7ea", "#b9dff2", "#f2c33c"], ["#f0a35e", "#f6cf8c", "#fff2b0"], ["#2c3566", "#4a4f8c", "#f4f0d8"]]); rahmen(L, 3, R - L, h, himmel[0]); px(L + 1, 4 + h * .35, himmel[1], R - L - 2, h * .4); px(L + 3 + bis(14), 6 + bis(4), himmel[2], 3, 3);
      for (const [hoch, f, g] of [[.5, "#6c8f6e", 3], [.68, "#5f9a4a", 2], [.85, "#3f7a3a", 1]]){ const p = z() * 9; for (let x = L + 1; x < R - 1; x++){ const y = 3 + Math.round(h * hoch + Math.sin(x * .35 / g + p) * 2 * g + Math.sin(x * .9 + p) * .8); px(x, y, f, 1, Math.max(0, h + 2 - y)); } }
      if (z() < .6) bild(eins(["baum", "burg"]), L + 7 + bis(8), h - 9, false); absatz(h + 6, 2, { einzug: 0, f: BLASS });
    },
    himmel(){
      const h = 20 + bis(5); rahmen(L, 3, R - L, h, "#1f2450"); for (let i = 0; i < 22; i++) px(L + 1 + bis(R - L - 2), 4 + bis(h - 2), eins(["#5b63a8", "#a8b0e8", "#ffffff"]));
      let v; for (let i = 0; i < 6; i++){ const p = [L + 3 + i * 3 + bis(2), 6 + bis(h - 7)]; if (v) for (let t = 0; t < 1; t += .2) px(v[0] + (p[0] - v[0]) * t, v[1] + (p[1] - v[1]) * t, "#7f88d0"); v = p; px(...p, "#fff6c8"); px(p[0], p[1] - 1, "#fff6c8aa"); } absatz(h + 6, 2 + bis(2));
    },
    tabelle(){ let y = titel(4); const n = 5 + bis(2); for (let i = 0; i <= n; i++) px(L, y + i * 4, BLASS, R - L, 1); for (const x of [L, L + 7, R - 1]) px(x, y, BLASS, 1, n * 4 + 1); for (let i = 0; i < n; i++){ px(L + 2, y + 1 + i * 4, eins(Object.values(FARBEN)), 3, 3); zeile(L + 9, R - 3 - bis(6), y + 2 + i * 4); } },
    brief(){ zeile(R - 9, R, 4, BLASS); zeile(L, L + 8 + bis(4), 9); const y = absatz(13, 4 + bis(2), { einzug: 0 }); for (let i = 0; i < 9; i++) px(R - 12 + i, y + 2 + Math.round(Math.sin(i * 1.9 + nr) * 1.4), BLAU); px(R - 13, y + 5, BLAU, 11); px(L + 2, y + 1, ROT, 4, 4); px(L + 3, y + 2, "#d8605c", 2, 2); },
    noten(){ let y = titel(4); for (let s = 0; s < 3 && y < 26; s++, y += 9){ for (let i = 0; i < 4; i++) px(L, y + i * 2, "#d3c39f", R - L); weg.push([L, R, y + 3]); px(L, y, BLASS, 1, 7); for (let x = L + 3; x < R - 1; x += 3 + bis(2)){ const h = y + 1 + bis(6); px(x, h, TINTE, 2, 2); px(x + 1, h - 3, TINTE, 1, 3); } } }
  };
  (ARTEN[art] ?? ARTEN.text)();
  // Die Seitenzahl steht unten außen
  const ZIFFERN = ["75557", "26227", "71747", "71317", "55711", "74717", "74757", "71122", "75757", "75717"];
  [...String(nr)].forEach((q, i, l) => [...ZIFFERN[q]].forEach((reihe, j) => { for (let k = 0; k < 3; k++) if (+reihe >> 2 - k & 1) px((nr % 2 ? R - l.length * 4 + 1 : L) + i * 4 + k, PH - 6 + j, BLASS); }));
  return weg;
}
const HAEUFIG = ["kapitel", "text", "text", "bildOben", "bildUnten", "bildDaneben", "drei", "karte", "plan", "rezept", "liste", "gedicht", "landschaft", "himmel", "tabelle", "brief", "noten"];
// Der Inhalt: jede Seite wird beim ersten Mal gemalt, nur die letzten paar bleiben liegen
export function schreibe(saat){
  const z = wuerfel(saat), arten = [], fertig = new Map();
  while (arten.length < BLAETTER * 2 + 4){ const l = [...HAEUFIG]; while (l.length){ const i = l.findIndex(a => a !== arten.at(-1) && a !== arten.at(-2)); arten.push(...l.splice(Math.max(0, i), 1)); l.sort(() => z() - .5); } }
  return nr => {
    let s = fertig.get(nr);
    if (!s){ const bild = document.createElement("canvas"); bild.width = PB; bild.height = PH; s = { nr, bild, weg: maleSeite(bild.getContext("2d"), arten[nr], nr, wuerfel(saat * 31 + nr * 7919)) }; fertig.set(nr, s); if (fertig.size > 10) fertig.delete(fertig.keys().next().value); }
    return s;
  };
}
// Eine Stelle auf einer Seite (Bildpunkte) als Anteil: von 0 am Falz bis 1 am Rand, und von 0 unten bis 1 oben
export const stelle = (nr, x, y) => [nr % 2 ? x / PB : 1 - x / PB, 1 - y / PH];

// ---------- Das Buch ----------
const N = 12, REIHEN = 6, LANG = BREIT / N;            // Streifen quer und Reihen längs, daraus ist jedes Blatt gemacht
// Wie ein Blatt auf n anderen liegt: je Streifen sein Winkel. Aus dem Falz steil hoch, dann flach gewölbt zum Rand
const lagen = new Map();
function liegt(n){
  let w = lagen.get(n); if (w) return w;
  const ziel = n * DICK - FALZ; let a = -2, b = 9;
  for (let i = 0; i < 24; i++){ const k = (a + b) / 2; w = Array.from({ length: N }, (_, i) => { const s = (i + .5) / N; return klemme(k * Math.exp(-s * 5.5), -.5, 1.3) + .13 - .26 * s; }); if (w.reduce((h, q) => h + Math.sin(q) * LANG, 0) < ziel) a = k; else b = k; }
  lagen.set(n, w); return w;
}
// Die Punkte dazu: [nach außen, hoch], vom Falz aus
const punkte = winkel => { const p = [[0, 0]]; for (const a of winkel){ const [q, y] = p.at(-1); p.push([q + Math.cos(a) * LANG, y + Math.sin(a) * LANG]); } return p; };
// Das Licht kommt schräg von oben, von seiner rechten Seite. a: so weit ist der Streifen herum, 0 zeigt nach oben. s: Anteil vom Falz zum Rand, dort drin ist es dunkler. Steht ein Blatt hoch, scheint etwas Licht hindurch
const licht = (a, s) => klemme(.84 + .17 * (.94 * Math.cos(a) - .4 * Math.sin(a)), .68, 1) * (1 - .34 * Math.exp(-s * 7)) * (1 + .42 * weich(s * 2) * Math.sin(a) ** 2);
// Wie weit Streifen s (0 bis 1) in Reihe v (0 unten, 1 oben) schon herum ist, wenn das Blatt bei u ist: Die untere Ecke geht voran, der Rest wölbt sich hinterher
const herum = (s, v, u) => { const r = u + .26 * Math.sin(PI * u ** .75) * (.5 - v); return weich(r + Math.sin(PI * klemme(r)) * (1 - 1.35 * klemme(r)) * (1.05 - .35 * v) * (s - .5)); };

// Eine Reihe vom wandernden Blatt k: [nach rechts, hoch] je Punkt, dazu die Winkel. feder: Es liegt schon und wippt noch einmal hoch
function reihe(k, u, v, feder = 0){
  const a = liegt(BLAETTER - k), b = liegt(k + 1), w = a.map((q, i) => { const s = (i + .5) / N, r = q + V, l = PI - b[i] - V; return r + (l - r) * (herum(s, v, u) - feder * s * s); });
  return [punkte(w), w];
}
// Hier fasst er das Blatt k an, wenn es bei u ist: knapp neben dem Rand, v: so weit oben
export function ecke(k, u, v, feder){ const [p] = reihe(k, u, v, feder), [a, b] = [p[N - 1], p[N]], l = .25 / LANG; return [-(b[0] + (b[0] - a[0]) * l), b[1] + (b[1] - a[1]) * l, (v - .5) * HOCH]; }
// Die Stelle (s, v) auf der Seite nr, wenn n Blätter umgeschlagen sind
export function punkt(nr, n, s, v){ const d = nr % 2 ? -1 : 1, [q, y] = punkte(liegt(nr % 2 ? BLAETTER - n : n))[Math.round(klemme(s) * N)], c = Math.cos(V), i = Math.sin(V); return [d * (q * c - y * i), q * i + y * c, (v - .5) * HOCH]; }
// Der Rand vom Deckel, d: 1 links, -1 rechts. zu: 0 offen, 1 zugeklappt, dann liegt der linke auf dem rechten. z: wie weit oben, q: wie weit weg vom Rücken
const klappe = zu => ({ auf: V + zu * (PI - 2 * V), hoch: (BLAETTER * DICK - 2 * FALZ + .02) * weich(zu * 1.25 - .1) });
export function rand(d, zu, z, q = 8.5){ const { auf, hoch } = klappe(d > 0 ? zu : 0), y = -FALZ - .3; return [d * (q * Math.cos(auf) - y * Math.sin(auf)) + (d > 0 ? Math.sin(V) * hoch : 0), q * Math.sin(auf) + y * Math.cos(auf) + (d > 0 ? Math.cos(V) * hoch : 0), z]; }

export function baueBuch({ Gruppe, Netz, Leer, Werte, Stoff, Bild, haut, netzAus, bunt, echt }, seite){
  const g = new Gruppe(), bilder = new Map(); let davor = "";
  // Aus der gemalten Leinwand wird ein Bild für die Grafikkarte
  const alsBild = (leinwand, mehr) => Object.assign(new Bild(leinwand), { magFilter: haut.magFilter, minFilter: 1008, generateMipmaps: true, anisotropy: 4, colorSpace: haut.colorSpace, needsUpdate: true, ...mehr });
  const bildVon = nr => { let b = bilder.get(nr); if (b) bilder.delete(nr); else b = alsBild(seite(nr).bild); bilder.set(nr, b); if (bilder.size > 6){ const [alt, weg] = bilder.entries().next().value; weg.dispose(); bilder.delete(alt); } return b; };
  const papier = mehr => new Stoff({ vertexColors: true, roughness: 1, map: bildVon(0), ...mehr });
  // Ein Netz aus (N + 1) × (zeilen + 1) Punkten. um: andersherum, dann schaut es zur anderen Seite
  const gitter = (stoff, zeilen, um, uv) => {
    const geo = new Leer(), index = [], n = (N + 1) * (zeilen + 1); for (const k of ["position", "normal", "color"]) geo.setAttribute(k, new Werte(new Float32Array(n * 3), 3));
    geo.setAttribute("uv", new Werte(Array.from({ length: n }, (_, i) => uv(i % (N + 1) / N, Math.floor(i / (N + 1)) / zeilen)).flat(), 2));
    for (let j = 0; j < zeilen; j++) for (let i = 0; i < N; i++){ const a = j * (N + 1) + i, b = a + 1, d = a + N + 1, c = d + 1; index.push(...um ? [a, c, b, a, d, c] : [a, b, c, a, c, d]); }
    geo.setIndex(index); const m = new Netz(geo, stoff); m.frustumCulled = false; return m;
  };
  const male = (netz, i, x, y, z, nx, ny, hell) => { const a = netz.geometry.attributes; a.position.setXYZ(i, x, y, z); a.normal.setXYZ(i, nx, ny, 0); a.color.setXYZ(i, hell, hell, hell); };
  const fertig = netz => { const a = netz.geometry.attributes; a.position.needsUpdate = a.normal.needsUpdate = a.color.needsUpdate = true; };

  // ---------- Einband: dunkles Leder mit goldenen Ecken, vorn drauf ein Auge ----------
  const TIEF = 20, WEIT = 15, leder = (x, z) => { const k = Math.abs(Math.sin(x * 12.99 + z * 78.23) * 43758.5) % 1; return [112, 44, 128].map(q => q * (.86 + k * .24)); }, gold = [[236, 184, 74], [196, 140, 46], [255, 222, 130]];
  const AUGE = ["..ggggg..", ".gwwwwwg.", "gwwbbbwwg", "gwbbkbbwg", "gwbkkkbwg", "gwbbkbbwg", "gwwbbbwwg", ".gwwwwwg.", "..ggggg.."], AF = { g: gold[0], w: [255, 253, 246], b: [58, 127, 214], k: [24, 18, 28] };
  const deckel = vorn => {                             // x: vom Rücken nach außen, z: von unten nach oben
    const form = new Map();
    for (let x = 0; x < WEIT; x++) for (let z = 0; z < TIEF; z++){
      const ax = WEIT - 1 - x, az = Math.min(z, TIEF - 1 - z), ecke = ax + az; if (ecke === 0) continue;
      let f = ecke < 4 ? gold[ecke === 3 ? 1 : ecke === 1 ? 2 : 0] : ax === 0 || az === 0 ? leder(x, z).map(q => q * .78) : leder(x, z); if (ecke >= 4 && (ax === 2 && az >= 2 || az === 2 && ax >= 2 && x > 1)) f = gold[1];
      const a = vorn && AUGE[z - 6]?.[x - 2]; if (a && a !== ".") f = AF[a];
      form.set([x, 0, z].join(), f.map(echt));
    }
    return form;
  };
  const schnitt = document.createElement("canvas"); schnitt.width = 1; schnitt.height = 8; ["#f3e6c8", "#d9c59a", "#efe0bd", "#e6d4ab", "#cdb684", "#f3e6c8", "#dcc99f", "#eddcb6"].forEach((f, i) => { const c = schnitt.getContext("2d"); c.fillStyle = f; c.fillRect(0, i, 1, 1); });
  const kanten = new Stoff({ vertexColors: true, roughness: 1, map: alsBild(schnitt, { wrapS: 1000, wrapT: 1000 }), side: 2 });
  // Eine Hälfte: Deckel, Stapel und die oberste Seite. d: -1 rechts von ihm, 1 links
  const halb = d => {
    const h = new Gruppe(), d2 = d > 0; g.add(h);
    const buch = netzAus(deckel(d2), (x, y, z) => [d * x * .5, -FALZ - y * .5, (z - TIEF / 2) * .5], bunt({ roughness: .8 })); h.add(buch);
    const blatt = gitter(papier(), 1, d2, (s, v) => [d2 ? 1 - s : s, v]), rand = [0, 1].map(() => gitter(kanten, 1, false, () => [0, 0])), aussen = gitter(kanten, 1, false, () => [0, 0]); h.add(blatt, ...rand, aussen);
    let davor = null;
    return { h, blatt, stelle(n, schatten){
      const w = liegt(n), p = punkte(w), T = n * DICK, unten = BREIT - .05;
      for (let i = 0; i <= N; i++){
        const a = ((w[i - 1] ?? w[i]) + (w[i] ?? w[i - 1])) / 2, s = i / N, hell = licht(-d * (a + V), s) * schatten(p[i][0]), [q, y] = p[i];
        for (let j = 0; j < 2; j++) male(blatt, j * (N + 1) + i, d * q, y, (j - .5) * HOCH, d * -Math.sin(a), Math.cos(a), hell);
      }
      fertig(blatt); if (davor === n) return; davor = n;
      // Ringsum sieht man die Kanten der Blätter, unten stehen sie etwas weiter vor
      const streifen = (netz, j, i, x, y, z, nx, nz, hell) => { const k = j * (N + 1) + i, a = netz.geometry.attributes; a.position.setXYZ(k, d * x, y, z); a.normal.setXYZ(k, nx, 0, nz); a.color.setXYZ(k, hell, hell, hell); a.uv.setXY(k, .5, (y + FALZ) / 1.1); a.uv.needsUpdate = true; };
      for (let i = 0; i <= N; i++) for (let j = 0; j < 2; j++){ const q = j ? p[i][0] : i / N * unten, y = j ? p[i][1] : -FALZ; rand.forEach((netz, k) => streifen(netz, j, i, q, Math.max(y, -FALZ), (k - .5) * HOCH, 0, k * 2 - 1, k ? .86 : .92)); streifen(aussen, j, i, j ? p[N][0] : unten, j ? Math.max(p[N][1], -FALZ) : -FALZ, (i / N - .5) * HOCH, d, 0, .94); }
      rand.forEach(fertig); fertig(aussen);
    } };
  };
  const links = halb(1), rechts = halb(-1);
  // Der Rücken: liegt offen unter dem Falz, zugeklappt steht er hochkant
  const form = new Map(); for (let x = 0; x < 6; x++) for (let z = 0; z < TIEF; z++) form.set([x, 0, z].join(), (z === 3 || z === TIEF - 4 || z === 7 || z === TIEF - 8 ? gold[x % 2] : leder(x + 20, z).map(q => q * .9)).map(echt));
  const ruecken = netzAus(form, (x, y, z) => [x / 6, -y * .5, (z - TIEF / 2) * .5], bunt({ roughness: .8 })); g.add(ruecken);
  // Das Blatt, das gerade wandert: vorne und hinten ein eigenes Bild auf demselben Netz
  const vorne = gitter(papier({ polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), REIHEN, false, (s, v) => [s, v]), hinten = gitter(papier({ side: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), REIHEN, false, (s, v) => [1 - s, v]); g.add(vorne, hinten);
  for (const k of ["position", "normal"]) hinten.geometry.setAttribute(k, vorne.geometry.attributes[k]);

  const schaue = (stoff, nr) => { const b = bildVon(nr); if (stoff.map !== b) stoff.map = b; };
  return {
    g,
    // n: so viele Blätter liegen links. k und u: Blatt k ist unterwegs, 0 rechts bis 1 links. zu: 0 offen, 1 zugeklappt
    zeige({ n, k = null, u = 0, feder = 0, zu = 0 }){
      const jetzt = [n, k, u, feder, zu].join(); if (jetzt === davor) return; davor = jetzt;
      const wandert = k !== null, L = wandert ? k : n, R = wandert ? BLAETTER - k - 1 : BLAETTER - n;
      let weitR = 0, weitL = 0;
      vorne.visible = hinten.visible = wandert;
      if (wandert){
        schaue(vorne.material, 2 * k + 1); schaue(hinten.material, 2 * k + 2);
        for (let j = 0; j <= REIHEN; j++){
          const v = j / REIHEN, [p, w] = reihe(k, u, v, feder);
          for (let i = 0; i <= N; i++){
            const a = ((w[i - 1] ?? w[i]) + (w[i] ?? w[i - 1])) / 2, m = j * (N + 1) + i, [q, y] = p[i]; weitR = Math.max(weitR, q); weitL = Math.max(weitL, -q);
            male(vorne, m, -q, y, (v - .5) * HOCH, Math.sin(a), Math.cos(a), licht(a, i / N)); const h = licht(a - PI, i / N); hinten.geometry.attributes.color.setXYZ(m, h, h, h);
          }
        }
        fertig(vorne); hinten.geometry.attributes.color.needsUpdate = true;
      }
      // Unter dem Blatt ist Schatten, er wandert mit
      const schatten = (weit, nah) => wandert ? q => 1 - .3 * nah * weich((weit + 1.2 - q) / 2.4) : () => 1;
      schaue(links.blatt.material, 2 * L); schaue(rechts.blatt.material, 2 * (BLAETTER - R) + 1);
      links.stelle(L, schatten(weitL, weich(u * 1.6 - .3))); rechts.stelle(R, schatten(weitR, 1 - weich(u * 1.6 - .3)));
      const { auf, hoch } = klappe(zu);
      links.h.rotation.z = auf; links.h.position.set(Math.sin(V) * hoch, Math.cos(V) * hoch, 0); rechts.h.rotation.z = -V;
      ruecken.scale.x = .9 + zu * (BLAETTER * DICK + .1); ruecken.rotation.z = -V * zu + zu * PI / 2; ruecken.position.set(-.45 + .95 * zu, -FALZ - .02 - .48 * zu, 0);
    }
  };
}
