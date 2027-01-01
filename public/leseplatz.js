// Eggs Leseplatz (geheimnis.js): sein Stuhl, und wie er sich hineinsetzt und liest. Das Buch steht in buch.js. Wird nur geladen, wenn er zu Besuch ist.
// Gemalt wird alles im Bild der Figur, damit er wirklich im Stuhl sitzt: w.auftritt gibt gestalt.js eine eigene Haltung und die Dinge dazu.
import { welt, ruhig } from "/leben.js";
import { streu, tuene } from "/formen.js";

const EIN = 17.35, PI = Math.PI;                       // so viele Einheiten der Figur sind ein Block, siehe gestalt.js
const klemme = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), weich = (a, b, x) => { const t = klemme((x - a) / (b - a)); return t * t * (3 - 2 * t); }, misch = (a, b, t) => a.map((q, i) => q + (b[i] - q) * t);
export const DREHUNG = .6, TIEFE = -1.5;               // so weit ist der Stuhl zur Seite gedreht, und so weit steht er hinten
const KNIE = 1.2, HOCH = 6 + 6 * Math.cos(KNIE);       // so weit biegt er im Sitzen die Knie, so hoch ist dann die Hüfte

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
export function leseplatz({ skin, koerper, buehne, Gruppe, netzAus, bunt, bogen, setzeHin }){
  // Schulter und Ellenbogen so, dass die Hand bei ziel ist (vom Rumpf aus, die Hüfte ist bei 0). s: 1 links, -1 rechts, um: so weit dreht er den Arm nach innen
  function greife([x, y, z], s, um){
    const tx = x - s * 5, ty = y - 10, px = s * (skin.slim ? .5 : 1), weit = Math.hypot(tx, ty, z); let a = 0, b = 2.6;
    for (let i = 0; i < 14; i++){ const k = (a + b) / 2, [hy, hz] = bogen(-5, k); if (Math.hypot(px, hy - 4, hz) > weit) a = k; else b = k; }
    const [hy, hz] = bogen(-5, a), c = Math.cos(um), i = Math.sin(um), X = px * c + hz * i, Z = hz * c - px * i, Y = hy - 4, lang = Math.hypot(X, Y), zur = -Math.atan2(Y, X) - Math.acos(klemme(tx / lang, -1, 1)), y1 = X * Math.sin(zur) + Y * Math.cos(zur);
    const hoch = Math.atan2(z, ty) - Math.atan2(Z, y1); return [hoch > PI ? hoch - 2 * PI : hoch < -PI ? hoch + 2 * PI : hoch, um, zur, a];
  }
  let sitz = null;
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
        const s = w.sitzt ?? 0, a = KNIE * s, beuge = Math.sin(s * PI), huefte = 6 + 6 * Math.cos(a), v = davor(s), stuetzt = weich(.3, .6, s) * weich(1, .85, s);
        p.beinL = [-a, 0, .05 + .06 * s, a + .03]; p.beinR = [-a, 0, -.05 - .06 * s, a + .03]; p.sitz = [HOCH * s];
        p.rumpf = [.5 * beuge - .06 * s, 0, 0]; p.kopf = [-.2 * beuge, 0, 0];
        for (const [name, seite] of [["armL", 1], ["armR", -1]]) p[name] = misch([.02, 0, seite * .06, .2], greife([seite * 7.4, 14.2 - huefte, 1.5 - v], seite, -seite * .2), stuetzt);
      }
    },
    zeige(w){
      koerper.position.z = w.vorn ?? 0;
      const { stuhl: st } = w; if (sitz) sitz.g.visible = !!st;
      if (!st) return;
      sitz ??= baueStuhl(); setzeHin(sitz.g, { x: st.x, y: st.y, da: 1 }, TIEFE); sitz.g.rotation.y = st.d * DREHUNG;
      sitz.teile.forEach((t, i) => { const u = klemme(st.da - i), q = Math.ceil(u * 3) / 3; t.visible = u > 0; t.scale.setScalar(.55 + .45 * q); });
    }
  };
}

// ---------- Was er damit macht ----------
const SPAENE = ["#8f6038", "#6b4527", "#b07b4b", "#a32b36"];
// Stellt ein Teil vom Stuhl hin (1) oder nimmt eins weg (-1)
export function baue(w, n){
  const st = w.stuhl; if (!st) return;
  st.da += n; welt.klang(n < 0 ? "hacke-holz" : st.da === TEILE ? "polster" : "stuhl", st.x, st.y, { laut: .8 }); if (n < 0) welt.funken(st.x, st.y - .4 * welt.block, st.da === TEILE - 1 ? SPAENE.slice(3) : SPAENE.slice(0, 3), 7);
}
// Etwas hat ihn getroffen: Der Stuhl zerbricht
export function splittere(w){
  const st = w.stuhl, B = welt.block;
  if (st?.da){ for (const [x, y] of [[-.3, .3], [.3, .3], [0, .8]]) welt.funken(st.x + x * B, st.y - y * B, SPAENE, 14); welt.klang("stuhl-kaputt", st.x, st.y); welt.staub(st.x, st.y); }
  Object.assign(w, { stuhl: null, sitzt: 0, vorn: 0, blickt: undefined });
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
export function* stehAuf(w, x){
  for (let t = 1; w.stuhl && t > 0;){ t = Math.max(0, t - (yield) / .95); amStuhl(w, weich(.1, 1, t), 2.9 * weich(.3, 0, t)); }
  if (w.stuhl) yield* schlendere(w, ...um(w, 11, 5));
  if (w.stuhl) yield* schlendere(w, x, 0);
  w.blickt = undefined; w.vorn = 0; w.tut = "steht";
}
// Antwortet mit der Zeit, die noch übrig ist, falls ihn etwas aus dem Stuhl wirft
export function* lies(w, dauer){
  while (w.stuhl && dauer > 0){
    dauer -= yield; if (!w.stuhl) break;
    yield* sinke(w); w.tut = "liest"; amStuhl(w, 1);
  }
  return Math.max(0, dauer);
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
