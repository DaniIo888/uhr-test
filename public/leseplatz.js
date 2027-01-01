// Eggs Leseplatz (geheimnis.js): sein Stuhl, und wie er sich hineinsetzt und liest. Das Buch steht in buch.js. Wird nur geladen, wenn er zu Besuch ist.
// Gemalt wird alles im Bild der Figur, damit er wirklich im Stuhl sitzt: w.auftritt gibt gestalt.js eine eigene Haltung und die Dinge dazu.
import { welt, ruhig } from "/leben.js";
import { streu, tuene } from "/formen.js";
import { BLAETTER, schreibe, stelle, punkt, ecke, rand, baueBuch } from "/buch.js";

const EIN = 17.35, PI = Math.PI;                       // so viele Einheiten der Figur sind ein Block, siehe gestalt.js
const klemme = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), weich = (a, b, x) => { const t = klemme((x - a) / (b - a)); return t * t * (3 - 2 * t); }, misch = (a, b, t) => a.map((q, i) => q + (b[i] - q) * t);
export const DREHUNG = .6, TIEFE = -1.5;               // so weit ist der Stuhl zur Seite gedreht, und so weit steht er hinten
const KNIE = 1.2, HOCH = 6 + 6 * Math.cos(KNIE);       // so weit biegt er im Sitzen die Knie, so hoch ist dann die Hüfte
const LEHNE = [7.6, 14, 4.2];                          // da liegen die Hände auf den Armlehnen, vom Stuhl aus

export const echt = q => 255 * (Math.min(255, q) / 255) ** (1 / 2.2);      // netzAus() macht Farben dunkler, das hier hebt es auf

// ---------- Der Stuhl ----------
// Sechs Teile, so wie er sie hinstellt: Gestell, Sitz, Lehne, zwei Armlehnen und die Polster. Ein Klotz ist so groß wie ein Pixel vom Skin. h: Höhe über dem Boden, z: nach vorn
export const TEILE = 6;
function stuhl(){
  const teile = Array.from({ length: TEILE }, () => new Map()), setze = (n, x, h, z, farbe) => teile[n].set([x, -1 - h, z].join(), farbe.map(echt));
  const quader = (n, x0, x1, h0, h1, z0, z1, farbe) => { for (let x = x0; x <= x1; x++) for (let h = h0; h <= h1; h++) for (let z = z0; z <= z1; z++) setze(n, x, h, z, farbe(x, h, z)); };
  // Die Maserung läuft am Holz entlang: a und b quer, l längs
  const holz = (a, b, l, hell = 1) => { const ast = streu(a + 3, b, l >> 2); return tuene([128, 86, 54], hell * (.9 + ast * .2 + (streu(a, b + 7, l) > .86 ? -.14 : 0))); };
  const pfosten = hell => (x, h, z) => holz(x, z, h, hell), balken = hell => (x, h, z) => holz(h, z, x + 40, hell), leiste = hell => (x, h, z) => holz(x, h, z + 40, hell);
  const stoff = (x, h, z, rand) => tuene([176, 44, 52], (rand ? .72 : .95) + streu(x, h, z) * .1);
  for (const x of [-9, 7]){
    for (const z of [-7, 1]){ quader(0, x, x + 1, 0, 2, z, z + 1, pfosten(.92)); quader(0, x, x + 1, 0, 0, z, z + 1, () => [70, 47, 30]); }
    quader(0, x === 7 ? 7 : -8, x === 7 ? 7 : -8, 1, 1, -5, 0, leiste(.8));
  }
  quader(0, -7, 6, 1, 1, -3, -3, balken(.8));
  quader(1, -9, 8, 3, 3, -7, 2, balken(.82)); quader(1, -9, 8, 4, 4, -7, 2, balken(1.06));
  for (let x = -7; x < 7; x += 2) setze(1, x, 3, 2, [88, 58, 36]);
  // Die Lehne ist oben etwas nach hinten geneigt und hat zwei Knäufe
  const nach = h => h > 13 ? -1 : 0;
  for (let h = 5; h <= 23; h++){
    const z = -6 + nach(h), rahmen = h > 20;
    for (const x of [-9, -8, 7, 8]) quader(2, x, x, h, h, z - 1, z, pfosten(h === 23 ? 1.2 : 1));
    for (let x = -7; x <= 6; x++) if (h < 23 || Math.abs(x + .5) < 5) quader(2, x, x, h, h, rahmen ? z - 1 : z, z, rahmen ? balken(h === 23 || (h === 22 && Math.abs(x + .5) > 5) ? 1.14 : 1) : (x + 9) % 3 === 0 ? () => [74, 48, 30] : pfosten(.78));
  }
  for (const x of [-9, 7]) quader(2, x, x + 1, 24, 24, -8, -7, pfosten(1.25));
  for (let x = -2; x <= 1; x++) setze(2, x, 24, -7, holz(1, 24, x, 1.2));
  // Armlehnen: vorne ein Pfosten, oben eine breite Leiste, die vorne herunterrollt
  for (const [n, x] of [[3, 7], [4, -9]]){
    quader(n, x, x + 1, 5, 9, 1, 2, pfosten(1)); quader(n, x, x, 5, 9, -2, -2, pfosten(.85));
    const innen = x > 0 ? [6, 8] : [-9, -7]; quader(n, ...innen, 10, 10, -5, 3, leiste(.86)); quader(n, ...innen, 11, 11, -5, 3, leiste(1.1)); quader(n, ...innen, 9, 9, 3, 3, leiste(.9));
  }
  // Polster: eins zum Sitzen, eins im Rücken mit Knöpfen
  for (let x = -6; x <= 5; x++) for (let z = -5; z <= 2; z++) if (!(z === 2 && (x === -6 || x === 5))) setze(5, x, 5, z, stoff(x, 5, z, z === 2 || x === -6 || x === 5));
  for (let x = -6; x <= 5; x++) for (let h = 6; h <= 20; h++){
    const rand = Math.min(x + 6, 5 - x, h - 6, 20 - h), knopf = h % 5 === 0 && (x === -3 || x === 2) || h % 5 === 3 && h < 20 && (x === -6 || x === 5 || x === -1 || x === 0) && rand > 0; if ((x === -6 || x === 5) && h === 20) continue;
    for (const z of [-5, -4]) if (z === -5 || rand > 0) setze(5, x, h, z + nach(h), knopf ? [112, 24, 34] : stoff(x, h, z, rand === 0));
  }
  return teile;
}
// So weit ist er vor dem Stuhl, wenn er zu s (0 steht, 1 sitzt) darin sitzt. Die Füße bleiben dabei an ihrem Platz
const davor = s => 6 * (Math.sin(KNIE) - Math.sin(KNIE * s));
// Stellt ihn in den Stuhl: w.vorn ist seine Tiefe im Bild
export function amStuhl(w, s, schritt = 0){
  const v = davor(s) + schritt, { x, y, d } = w.stuhl;
  w.x = x + d * Math.sin(DREHUNG) * v / EIN * welt.block; w.y = y; w.vorn = TIEFE + Math.cos(DREHUNG) * v; w.sitzt = s;
}

// ---------- Haltung und Dinge ----------
// Bekommt von gestalt.js das Werkzeug und antwortet mit der Haltung und zeige(), das danach läuft
export function leseplatz(werkzeug){
  const { skin, koerper, buehne, Gruppe, netzAus, bunt, bogen, setzeHin } = werkzeug;
  // Schulter und Ellenbogen so, dass die Hand bei x, y, z ist (vom Rumpf aus, die Hüfte ist bei 0). lang: 5 ist die Mitte der Hand, 6 sind die Fingerspitzen. s: 1 links, -1 rechts.
  // Je weiter sie nach innen greift, desto mehr dreht er den Arm
  function greife([x, y, z, lang = 5], s){
    const um = -s * (.2 + .75 * weich(-2, 8, 5 - s * x)), tx = x - s * 5, ty = y - 10, px = s * (skin.slim ? .5 : 1), weit = Math.hypot(tx, ty, z); let a = 0, b = 2.6;
    for (let i = 0; i < 14; i++){ const k = (a + b) / 2, [hy, hz] = bogen(-lang, k); if (Math.hypot(px, hy - 4, hz) > weit) a = k; else b = k; }
    const [hy, hz] = bogen(-lang, a), c = Math.cos(um), i = Math.sin(um), X = px * c + hz * i, Z = hz * c - px * i, Y = hy - 4, zur = -Math.atan2(Y, X) - Math.acos(klemme(tx / Math.hypot(X, Y), -1, 1)), y1 = X * Math.sin(zur) + Y * Math.cos(zur);
    const hoch = Math.atan2(z, ty) - Math.atan2(Z, y1); return [hoch > PI ? hoch - 2 * PI : hoch < -PI ? hoch + 2 * PI : hoch, um, zur, a];
  }
  let sitz = null, buch = null;
  function baueStuhl(){
    const g = new Gruppe(), stoff = bunt(); g.rotation.order = "YXZ";
    const teile = stuhl().map(form => {                // jedes Teil dreht sich um seine Mitte, dann kann es hereinploppen
      const orte = [...form.keys()].map(k => k.split(",").map(Number)), m = [0, 1, 2].map(a => (Math.min(...orte.map(o => o[a])) + Math.max(...orte.map(o => o[a])) + 1) / 2);
      const netz = netzAus(form, (x, y, z) => [x - m[0], m[1] - y, z - m[2]], stoff); netz.position.set(m[0], -m[1], m[2]); g.add(netz); return netz;
    });
    buehne.add(g); return { g, teile };
  }
  return {
    haltung: {
      liest(p, { w }){
        const s = w.sitzt ?? 0;
        if (s === 1 && w.lesen?.hand){                 // er sitzt und liest, das Weitere steht unten in rege()
          const { jetzt: b, hand } = w.lesen; p.rumpf = [b.rx, b.ry, b.rz]; p.kopf = [b.kx, b.ky, b.kz]; p.sitz = [HOCH + b.auf]; p.armL = greife(hand[0], 1); p.armR = greife(hand[1], -1);
          for (const [name, seite, vor, hebt] of [["beinL", 1, b.vL, b.fL], ["beinR", -1, b.vR, b.fR]]){ const a = Math.acos(klemme((HOCH + b.auf) / 6 - Math.cos(vor))) + hebt; p[name] = misch([-a, 0, seite * .11, a - vor], [-1.72, 0, -seite * .4, 1.42], klemme(b.ueber * seite)); }
          return;
        }
        const a = KNIE * s, beuge = Math.sin(s * PI), huefte = 6 + 6 * Math.cos(a), v = davor(s), stuetzt = weich(.3, .6, s);
        p.beinL = [-a, 0, .05 + .06 * s, a + .03]; p.beinR = [-a, 0, -.05 - .06 * s, a + .03]; p.sitz = [HOCH * s];
        p.rumpf = [.5 * beuge - .06 * s, 0, 0]; p.kopf = [-.2 * beuge, 0, 0];
        for (const [name, seite] of [["armL", 1], ["armR", -1]]) p[name] = misch([.02, 0, seite * .06, .2], greife([seite * LEHNE[0], LEHNE[1] - huefte, LEHNE[2] - v], seite), stuetzt);
      }
    },
    zeige(w){
      koerper.position.z = w.vorn ?? 0;
      const { stuhl: st, lesen: L } = w, offen = !!st && L?.da > 0; if (sitz) sitz.g.visible = !!st; if (buch) buch.g.visible = offen;
      if (!st) return;
      sitz ??= baueStuhl(); setzeHin(sitz.g, { x: st.x, y: st.y, da: 1 }, TIEFE); sitz.g.rotation.y = st.d * DREHUNG;
      sitz.teile.forEach((t, i) => { const u = klemme(st.da - i), q = Math.ceil(u * 3) / 3; t.visible = u > 0; t.scale.setScalar(.55 + .45 * q); });
      if (!offen) return;
      if (!buch){ buch = baueBuch({ ...werkzeug, echt }, L.seite); skin.add(buch.g); }
      const { bx, by, bz, bt, bq, gross } = L.buch; buch.g.position.set(bx, by - 12, bz); buch.g.rotation.set(bt, 0, bq); buch.g.scale.setScalar(gross); buch.zeige(L);
    }
  };
}

// ---------- Was er damit macht ----------
const SPAENE = ["#8f6038", "#6b4527", "#b07b4b", "#a32b36"], PAPIER = ["#fffdf6", "#f4e9cf", "#e3d1a8", "#7a2f86"];
// Stellt ein Teil vom Stuhl hin (1) oder nimmt eins weg (-1)
export function baue(w, n){
  const st = w.stuhl; if (!st) return;
  st.da += n; welt.klang(n < 0 ? "hacke-holz" : st.da === TEILE ? "polster" : "stuhl", st.x, st.y, { laut: .8 }); if (n < 0) welt.funken(st.x, st.y - .4 * welt.block, st.da === TEILE - 1 ? SPAENE.slice(3) : SPAENE.slice(0, 3), 7);
}
// Etwas hat ihn getroffen: Der Stuhl zerbricht
export function splittere(w){
  const st = w.stuhl, B = welt.block;
  if (st?.da){ for (const [x, y] of [[-.3, .3], [.3, .3], [0, .8]]) welt.funken(st.x + x * B, st.y - y * B, SPAENE, 14); welt.klang("stuhl-kaputt", st.x, st.y); welt.staub(st.x, st.y); }
  if (w.lesen?.da) welt.funken(w.x, w.y - B, PAPIER, 22);
  Object.assign(w, { stuhl: null, sitzt: 0, vorn: 0, blickt: undefined }); if (w.lesen) w.lesen.da = 0;
}
// Geht schräg durchs Bild: zu x (Bildpunkte) und z (Tiefe)
function* schlendere(w, x, z, tempo = 2.2){
  for (w.vorn ??= 0; w.stuhl;){
    const B = welt.block, dx = (x - w.x) / B * EIN, dz = z - w.vorn, weit = Math.hypot(dx, dz), u = Math.min(1, tempo * EIN * (yield) / (weit || 1));
    w.tut = "geht"; w.vx = Math.sign(dx || 1) * tempo * B; w.blickt = Math.atan2(dx, dz); w.x += (x - w.x) * u; w.vorn += dz * u;
    if (u === 1) break;
  }
  w.vx = 0;
}
const um = (w, vor, zur = 0) => [w.stuhl.x + w.stuhl.d * (Math.sin(DREHUNG) * vor + zur) / EIN * welt.block, TIEFE + Math.cos(DREHUNG) * vor];
// Geht vorne um die Armlehne herum, dreht sich um und lässt sich hineinsinken
export function* setzDich(w){
  if (w.stuhl) yield* schlendere(w, ...um(w, 11, 5));
  if (w.stuhl) yield* schlendere(w, ...um(w, 8.5));
  if (w.stuhl) w.blickt = w.stuhl.d * DREHUNG;
  w.tut = "steht";
  for (let t = 0; w.stuhl && t < .35;) t += yield;
  for (let t = 0; w.stuhl && t < 1;){ t = Math.min(1, t + (yield) / 1.15); w.tut = "liest"; amStuhl(w, weich(.1, 1, t), 2.9 * weich(.45, 0, t)); if (t === 1) welt.klang("polster", w.x, w.y); }
}
// Steht auf und geht zu x. Ohne x bleibt er vor dem Stuhl stehen
export function* stehAuf(w, x){
  for (let t = 1; w.stuhl && t > 0;){ t = Math.max(0, t - (yield) / .95); amStuhl(w, weich(.1, 1, t), 2.9 * weich(.3, 0, t)); }
  if (x !== undefined){ if (w.stuhl) yield* schlendere(w, ...um(w, 11, 5)); if (w.stuhl) yield* schlendere(w, x, 0); w.vorn = 0; }
  w.blickt = undefined; w.tut = "steht";
}
// Liest so viele Sekunden und blättert ungefähr alle takt Sekunden um. Antwortet mit der Zeit, die noch übrig ist, falls ihn etwas aus dem Stuhl wirft
export function* lies(w, dauer, takt){
  if (!w.stuhl) return dauer;
  const L = w.lesen = { ...(w.lesen ?? { seite: schreibe(Math.random() * 1e9 | 0), n: 1 + (Math.random() < .5) }), ...vorher(), rest: dauer }, ablauf = lese(w, L, takt); let dt = 0;
  while (!ablauf.next(dt).done){
    dt = yield; L.rest -= dt; if (!w.stuhl) break;
    yield* sinke(w); if (!w.stuhl) break;
    w.tut = "liest"; amStuhl(w, 1); rege(w, L, dt);
  }
  L.hand = null; return w.stuhl ? 0 : Math.max(1, L.rest);
}
// Hat jemand unter ihm gegraben, fällt er mit dem Stuhl hinunter
function* sinke(w){
  const unten = () => { let r = Math.round(w.stuhl.r); const s = Math.floor(w.stuhl.s); while (!welt.fest(s, r)) r++; return r; };
  if (!w.stuhl || unten() <= w.stuhl.r + .01) return;
  for (let v = 0, von = w.stuhl.r; w.stuhl;){
    const dt = yield, st = w.stuhl; if (!st) return;
    v = Math.min(22, v + 28 * dt); st.r = Math.min(unten(), st.r + v * dt); amStuhl(w, w.sitzt);
    if (st.r === unten()){ welt.staub(st.x, st.y); welt.klang("sturz", st.x, st.y, { laut: Math.min(.7, .25 + (st.r - von) * .15) }); return; }
  }
}

// ---------- Das Lesen ----------
// So sitzt er mit dem Buch, wenn gar nichts ist: Kopf (kx nickt, ky zur Seite, kz schief), Rumpf (r genauso), Buch (bx, by, bz der Ort, bt so weit zum Betrachter geneigt, bq schief),
// so weit oben halten die Hände es (g), die Füße (v: vor und zurück, f: gehoben), die Hüfte (auf) und ob ein Bein über dem anderen liegt (1 das linke, -1 das rechte)
const RUHE = { kx: .4, ky: 0, kz: 0, rx: .07, ry: 0, rz: 0, bx: 0, by: 2.6, bz: 6.8, bt: .55, bq: 0, gL: -1.5, gR: -1.5, vL: 0, vR: 0, fL: 0, fR: 0, auf: 0, ueber: 0 };
const OHNE = { ...RUHE, kx: 0, rx: -.06 }, JACKE = { bx: 1.6, by: 7.2, bz: 3.4, bt: -1.1, bq: .3, gross: .25 }, INNEN = [1.4, 6.8, 3.9, 5];      // ohne Buch, und da steckt es vorher und nachher
const FLINK = { kx: 9, ky: 9, by: 6 };                 // so schnell geht etwas zu seinem Ziel, sonst 5
// Nichts bleibt ganz ruhig. So weit wandert es ab und zu woanders hin, und so viele Sekunden bleibt es dort (von, bis)
const WANDERT = [["kx", .05, 1, 4], ["ky", .05, 1, 4], ["kz", .05, 2, 7], ["rx", .025, 2, 6], ["rx", .06, 14, 35], ["ry", .06, 3, 11], ["rz", .03, 4, 13], ["by", .3, 2, 7], ["by", .5, 15, 40], ["bt", .04, 4, 11], ["bq", .035, 3, 9], ["gL", 1.5, 5, 17], ["gR", 1.5, 5, 17], ["vL", .2, 12, 40], ["vR", .2, 12, 40]];
const zahl = (a, b) => a + Math.random() * (b - a);
const vorher = () => ({ k: null, u: 0, feder: 0, griff: .06, zu: 1, da: 0, ist: { ...OHNE }, jetzt: { ...OHNE }, tempo: {}, buch: { ...JACKE }, zieht: WANDERT.map(() => ({ x: 0, zeit: 0 })), halt: [0, 0], am: [0, 0], frei: [{ p: INNEN, w: 0 }, { p: INNEN, w: 0 }], hand: null, war: null, regt: [], pause: zahl(2, 6), frist: 0, blick: null, dreh: 0 });
// Vom Buch in den Rahmen der Hüfte, und von dort in den vom Rumpf, der sich dreht
const ausBuch = (b, [x, y, z]) => { const cq = Math.cos(b.bq), sq = Math.sin(b.bq), ct = Math.cos(b.bt), st = Math.sin(b.bt), g = b.gross, Y = (x * sq + y * cq) * g; return [(x * cq - y * sq) * g + b.bx, Y * ct - z * g * st + b.by, Y * st + z * g * ct + b.bz]; };
const imRumpf = ({ rx, ry, rz }, [x, y, z]) => { const Y = y * Math.cos(rx) + z * Math.sin(rx), Z = z * Math.cos(rx) - y * Math.sin(rx), X = x * Math.cos(ry) - Z * Math.sin(ry); return [X * Math.cos(rz) + Y * Math.sin(rz), Y * Math.cos(rz) - X * Math.sin(rz), x * Math.sin(ry) + Z * Math.cos(ry)]; };
// Wo Hand i ist (0 links, 1 rechts): auf der Lehne, am Buch, an einem Blatt oder ganz woanders
function handOrt(L, i){
  const { jetzt: b, buch, zu } = L, { p, w, los } = L.frei[i], da = (q, lang) => [...imRumpf(b, ausBuch(buch, q)), lang]; let ort = [LEHNE[0] * (i ? -1 : 1), LEHNE[1] - HOCH, LEHNE[2], 5];
  if (L.halt[i]) ort = misch(ort, da(i ? rand(-1, 0, b.gR) : rand(1, zu, b.gL * (1 - zu) - 5 * zu, 8.5 - 3 * zu), 5), L.halt[i]);
  if (L.am[i]) ort = misch(ort, da(ecke(L.k ?? L.n - !i, L.k === null ? 1 - i : L.u, L.griff, L.feder), 6.1), L.am[i]);
  if (w) ort = misch(ort, p, w);
  if (los){ const q = Math.sin(PI * w) ** 2; ort[0] += (i ? -1 : 1) * 1.6 * q; ort[1] += 2.2 * q; }
  return ort;
}

// Kleine Regungen. T: so lange (von, bis), auf: so schnell kommt und geht sie, hand: dafür braucht er eine, lang: daneben ist noch Platz für andere, weg: dabei liest er nicht
// z: wohin es gehen soll, d: kommt sofort dazu, h: wie sehr sie gerade da ist (0 bis 1), t: Sekunden, s: 1 links oder -1 rechts, q: Zufall
const frei = (L, s, h, p) => { L.frei[s > 0 ? 0 : 1] = { p: [...p, 5.6], w: h }; };
const REGUNGEN = [
  { T: [2, 6], mach: (z, d, h, t, s, q) => { z.kz += s * (.1 + .13 * q) * h; } },      // hält den Kopf schief
  { T: [.9, 1.5], auf: .3, mach: (z, d, h, t, s, q) => { d.kx += .2 * h * Math.sin(t * (6 + 2 * q)) ** 2; } },      // nickt
  { T: [.9, 1.5], auf: .3, mach: (z, d, h, t, s, q) => { d.ky += s * .13 * h * Math.sin(t * (9 + 3 * q)); } },      // schüttelt den Kopf
  { T: [1.3, 3.2], auf: .4, weg: true, mach: (z, d, h, t, s, q, L, w) => { z.kx += (-.05 - z.kx) * h; z.ky += ((q < .5 ? -w.blickt : s * q * .8) - z.ky) * h; z.rx -= .05 * h; } },      // schaut auf, auch mal zu dir
  { T: [2, 3.6], auf: .5, hand: true, mach: (z, d, h, t, s, q, L) => { frei(L, s, h, [s * (1.3 + .5 * Math.sin(t * (7 + 3 * q)) * weich(.5, .8, t)), 9.9, 5.9]); z.kz += s * .07 * h; } },      // kratzt sich am Kinn
  { T: [1.6, 2.6], auf: .5, hand: true, mach: (z, d, h, t, s, q, L) => { const r = Math.sin(t * (13 + 4 * q)) * weich(.45, .7, t); frei(L, s, h, [s * 5.9, 16.6 + .8 * r, 1.6 + .5 * r]); z.kz += s * .12 * h; d.kz += .015 * r * h; } },      // kratzt sich am Kopf
  { T: [1.2, 1.9], auf: .35, mach: (z, d, h, t, s, q) => { d.auf += 1.25 * h; d.rz += s * .09 * h * Math.sin(t * 5.5); d.rx += .1 * h; d.by -= .5 * h; } },      // rückt sich zurecht
  { T: [5, 11], auf: .9, lang: true, mach: (z, d, h, t, s, q) => { z.by += (1.1 + 1.2 * q) * h; z.bt -= (.08 + .14 * q) * h; z.rx -= .04 * h; } },      // hebt das Buch höher
  { T: [6, 14], auf: 1, lang: true, mach: (z, d, h, t, s, q) => { z.rx -= (.09 + .06 * q) * h; z.by += .7 * h; z.kx += .08 * h; } },      // lehnt sich zurück
  { T: [4, 9], auf: .8, lang: true, mach: (z, d, h, t, s, q) => { z.rx += (.09 + .08 * q) * h; z.kx -= .05 * h; } },      // beugt sich vor
  { T: [2, 5], auf: .3, lang: true, mach: (z, d, h, t, s, q) => { d[s > 0 ? "fL" : "fR"] += .2 * h * Math.abs(Math.sin(t * 5 + 1.3 * Math.sin(t * 1.7 + q * 6))) ** 1.5; } },      // wippt mit dem Fuß
  { T: [9, 22], auf: 1, lang: true, mach: (z, d, h, t, s, q) => { z.ueber = s * h; z.by += 2.5 * h; z.bt -= .12 * h; z.rx -= .03 * h; } },      // schlägt ein Bein über
  { T: [2.6, 3.2], auf: .6, hand: true, weg: true, ton: "gaehn", mach: (z, d, h, t, s, q, L) => { frei(L, s, h, [s * .8, 13.2, 6.2]); z.kx += (-.3 - z.kx) * h; z.rx -= .1 * h; z.kz += s * .05 * h; } },      // gähnt
  { T: [1, 1.9], auf: .3, mach: (z, d, h, t) => { const r = Math.abs(Math.sin(t * 11)); d.rx += .05 * h * r; d.kx -= .07 * h * r; d.auf += .12 * h * r; z.kx -= .1 * h; } },      // lacht in sich hinein
  { T: [1.2, 1.7], auf: .35, hand: true, mach: (z, d, h, t, s, q, L) => { const [x, y, hoch] = punkt(s > 0 ? 2 * L.n : 2 * L.n + 1, L.n, .1 + .85 * weich(.35, 1.1, t), .3 + .4 * q); frei(L, s, h, imRumpf(L.jetzt, ausBuch(L.buch, [x, y + 2.1, hoch]))); } },      // streicht die Seite glatt
  { T: [2.4, 3.4], auf: .5, weg: true, mach: (z, d, h, t, s) => { z.kz += s * .26 * h * Math.sin(t * 2.3); z.kx += .14 * h * Math.cos(t * 2.3); z.ky -= z.ky * h; } }      // lockert den Nacken
];

// Jedes Bild: Wohin will alles, und wie weit ist es bis dahin
function rege(w, L, dt){
  const z = { ...(L.da ? RUHE : OHNE) }, d = Object.fromEntries(Object.keys(RUHE).map(k => [k, 0])), { ist, tempo } = L; z.bx += 3.6 * L.zu;
  // Die Augen gehen mit dem Kopf: zur Zeile, die er liest, oder zur Hand mit dem Blatt
  const schaut = L.k !== null && L.am[L.hin] ? ecke(L.k, L.u, L.griff) : L.blick && punkt(L.blick[0], L.k === null ? L.n : L.k + 1, ...stelle(...L.blick));
  if (schaut && !(ruhig.matches && L.k === null)){ const [x, y, v] = ausBuch(L.buch, schaut); z.ky = .8 * Math.atan2(x, v + 2) - .7 * ist.ry; z.kx += .6 * (Math.atan2(16 - y, v) - 1.12) - .5 * (ist.rx - RUHE.rx); }
  if (!ruhig.matches){
    WANDERT.forEach(([k, weit, von, bis], i) => { const q = L.zieht[i]; if ((q.zeit -= dt) < 0){ q.zeit = zahl(von, bis); q.x = zahl(-weit, weit); } z[k] += q.x * L.da; });
    if (L.frist > 0 && (L.pause -= dt) < 0) regung(w, L);
  }
  for (const g of L.regt){ g.t += dt; g.mach(z, d, weich(0, g.auf, g.t) * weich(g.T, g.T - g.auf, g.t), g.t, g.s, g.q, L, w); }
  L.regt = L.regt.filter(g => g.t < g.T); L.weg = L.regt.some(g => g.weg);
  d.ry += .27 * L.dreh; d.rx += .04 * Math.abs(L.dreh);
  // Alles geht weich zum Ziel, ohne darüber hinauszuschießen
  for (const k in RUHE){ const f = FLINK[k] ?? 5, a = Math.exp(-f * dt), q = ist[k] - z[k], v = ((tempo[k] ?? 0) + f * q) * dt; ist[k] = z[k] + (q + v) * a; tempo[k] = ((tempo[k] ?? 0) - f * v) * a; L.jetzt[k] = ist[k] + d[k]; }
  for (const k in JACKE) L.buch[k] = JACKE[k] + ((k === "gross" ? 1 : L.jetzt[k]) - JACKE[k]) * L.da;
  // Losgelassen schwingt die Hand aus und geht dann im Bogen über das Buch zurück
  for (const f of L.frei) if (f.los){ f.los = Math.max(0, f.los - dt / .55); f.w = weich(0, 1, f.los); f.p = f.p.map((q, i) => q + f.v[i] * dt); f.v = f.v.map(q => q * Math.exp(-11 * dt)); }
  L.war = L.hand; L.hand = [handOrt(L, 0), handOrt(L, 1)]; L.dt = dt;
}
// Eine neue Regung, aus einem gemischten Beutel: So kommt jede einmal dran, aber nie in derselben Reihenfolge
function regung(w, L){
  const passt = g => (!g.hand || L.frist > g.T[1] + .5 && !L.frei.some(f => f.w)) && (!g.lang || !L.regt.some(a => a.lang));
  if (L.regt.some(g => !g.lang)) return;
  if (!(L.beutel ??= []).length) L.beutel = REGUNGEN.map(g => [Math.random(), g]).sort(([a], [b]) => a - b).map(([, g]) => g);
  const i = L.beutel.findIndex(passt); if (i < 0){ L.pause = .5; return; }
  const [g] = L.beutel.splice(i, 1), neu = { auf: .5, ...g, T: zahl(...g.T), t: 0, s: Math.random() < .5 ? 1 : -1, q: Math.random() }; L.regt.push(neu);
  L.pause = (g.lang ? 1 : neu.T) + zahl(.8, 2.4) ** 2; if (g.ton) welt.klang(g.ton, w.x, w.y - 1.5 * welt.block, { laut: .35 });
}

function* verlauf(dauer, tu){ for (let t = 0; t < 1;){ t = Math.min(1, t + (yield) / dauer); tu(weich(0, 1, t)); } }
function* lese(w, L, takt){
  const klang = (name, laut, hoch) => welt.klang(name, w.x, w.y - welt.block, { laut, ...(hoch && { hoch }) });
  // Er holt das Buch aus der Jacke und schlägt es auf, wo er aufgehört hat
  yield* verlauf(.25, () => {}); yield* verlauf(.42, u => { L.frei[1].w = u; });
  L.halt[1] = 1; yield* verlauf(.65, u => { L.da = Math.max(.01, u); L.frei[1].w = 1 - u; L.halt[0] = weich(.35, 1, u); });
  yield* verlauf(.2, () => {}); klang("buch-auf", .6); yield* verlauf(.85, u => { L.zu = 1 - u; });
  for (let eben = true; L.rest > 0;){
    const was = Math.random(), zurueck = L.n > BLAETTER - 2 || !eben && was > .88 && L.n > 1, zwei = !eben && was < .12 && L.n < BLAETTER - 3;
    yield* liesSeiten(L, takt * zahl(.8, 1.2) - 1.9, zurueck ? 0 : 1); if (L.rest <= 0) break;
    yield* blaettere(L, zurueck ? -1 : 1, zwei ? .8 : 1, klang); eben = zurueck || zwei;
    if (zwei){ yield* verlauf(zahl(.1, .45), () => {}); yield* blaettere(L, 1, .75, klang); }
    if (zurueck){ yield* liesSeiten(L, Math.min(takt * .4, zahl(2, 4.5)), 1); if (L.rest <= 0) break; yield* blaettere(L, 1, .9, klang); }      // sucht noch einmal etwas auf der Seite davor
  }
  // Er klappt es zu und steckt es wieder ein
  L.frist = 0; L.blick = null; for (const g of L.regt) g.T = Math.min(g.T, g.t + g.auf); while (L.regt.length) yield;
  const am = L.am; yield* verlauf(.3, u => { L.am = am.map(q => q * (1 - u)); });
  yield* verlauf(.7, u => { L.zu = u; }); klang("buch-zu", .7); welt.funken(w.x, w.y - welt.block * .8, PAPIER.slice(0, 3), 5);
  yield* verlauf(.45, () => {}); L.frei[1] = { p: INNEN, w: 0 };
  yield* verlauf(.65, u => { L.da = Math.max(.01, 1 - u); L.frei[1].w = u; L.halt[0] = weich(.5, 0, u); });
  L.da = 0; L.halt[1] = 0; yield* verlauf(.45, u => { L.frei[1].w = 1 - u; });
}
// Liest beide Seiten Zeile für Zeile. hand: die geht schon kurz vorher zur Ecke
function* liesSeiten(L, dauer, hand){
  let weg = [2 * L.n, 2 * L.n + 1].flatMap(nr => L.seite(nr).weg.map(([a, b, y]) => [nr, a, b ?? a, y, b === null ? 14 : b - a + 6]));
  const halte = Math.max(2, Math.round(dauer / .85)), mal = i => Math.floor(i * halte / weg.length); if (weg.length > halte) weg = weg.filter((_, i) => mal(i) !== mal(i - 1));
  const ganz = weg.reduce((l, q) => l + q[4], 0), vor = zahl(.35, 1.1); L.frist = dauer; L.griff = .05 + .22 * Math.random() ** 2; L.hin = hand;
  for (const [nr, a, b, y, lang] of weg) for (let t = 0; t < 1;){
    L.blick = [nr, a + (b - a) * weich(0, .9, t), y]; const dt = yield; if (L.rest <= 0) return;
    if (!L.weg){ t += dt * ganz / lang / dauer; L.frist -= dt; }
    if (L.frist < vor) L.am[hand] = weich(vor, vor - .34, L.frist);
  }
}
// Schlägt ein Blatt um: 1 weiter, -1 zurück. Die Hand führt es über die Mitte und lässt los, dann fällt es von allein und federt nach
function* blaettere(L, vor, tempo, klang){
  const i = vor > 0 ? 1 : 0, war = L.am[i], dauer = zahl(.95, 1.3) * tempo, los = zahl(.56, .64); L.hin = i; let laut = false;
  if (war < 1) yield* verlauf(.32 * (1 - war) + .01, u => { L.am[i] = war + (1 - war) * u; });
  L.k = vor > 0 ? L.n : L.n - 1; L.u = vor > 0 ? 0 : 1;
  yield* verlauf(dauer, u => {
    L.u = vor > 0 ? u : 1 - u; L.dreh = vor * Math.sin(PI * klemme(u / .85)) ** 2;
    if (!laut && u > .1){ laut = true; klang("seite", zahl(.45, .7), zahl(.86, 1.16)); }
    if (L.am[i] && u > los){ L.am[i] = 0; L.frei[i] = { p: L.hand[i], v: L.hand[i].map((q, j) => (q - L.war[i][j]) / (L.dt || 1)), w: 1, los: 1 }; L.blick = [2 * L.k + (vor > 0 ? 2 : 0), 6, 5]; }
  });
  yield* verlauf(.34, u => { L.feder = vor * .035 * Math.sin(PI * u) * (1 - u); });
  L.feder = 0; L.n += vor; L.k = null;
}
