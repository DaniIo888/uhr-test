// Schlaff wie eine Stoffpuppe: Arme, Beine, Rumpf, Kopf und Cape hängen an Federn und bekommen die echten Kräfte ab.
// Hier wird nur gerechnet, ohne 3D. gestalt.js sagt in jedem Bild, wie der Körper fliegt, und bekommt eine Haltung zurück.
const PI = Math.PI, klemme = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), weich = (a, b, x) => { const t = klemme((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const zufall = (a, b) => a + Math.random() * (b - a), vorz = () => Math.random() < .5 ? -1 : 1, eins = liste => liste[Math.floor(Math.random() * liste.length)], rund = x => x - 2 * PI * Math.round(x / 2 / PI);
const kreuz = ([a, b, c], [x, y, z]) => [b * z - c * y, c * x - a * z, a * y - b * x], punkt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], mal = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

// Winkel sind [nach vorn (minus), um sich selbst, nach außen, Gelenk], für links und rechts gleich. Gerechnet wird rechts im Spiegel (seite -1).
// bei: hier hängt es, von der Hüfte aus. vor: dahin knickt es. lang: Oberarm und Unterarm in Pixeln, neben: so weit außen sind sie, auf: so weit gehen sie über die Schulter. K: so stark zieht die Feder, D: so sehr bremst sie
const ARM = { vor: 1, lang: [4, 6], neben: 1, auf: 2, K: [15, 30, 13, 20], D: [2.2, 5, 2, 3] }, BEIN = { vor: -1, lang: [6, 6], neben: 0, auf: 0, K: [24, 40, 28, 24], D: [2.8, 6, 3.2, 3.2] };
const GLIEDER = [["armL", 1, ARM, [5, 10, 0]], ["armR", -1, ARM, [5, 10, 0]], ["beinL", 1, BEIN, [1.9, 0, -.1]], ["beinR", -1, BEIN, [1.9, 0, -.1]]];
// So weit geht es: nicht durch den eigenen Bauch und über den Kopf nur auf einem Weg, sonst wäre der Arm verdreht
const grenzen = (art, [a, , c]) => art === ARM ? [[-2.9 + 1.7 * weich(1, 1.8, c), 1.1], [-1.7, 1.7], [-.05 - .85 * weich(.5, 1.1, -a), 2.95], [.04, 2.25]] : [[-1.9, .75], [-1.5, 1.5], [-.05 - .3 * weich(.3, .9, -a), 1.1], [.02, 2.2]];
const RUMPF = [[-.45, .85], [-.5, .5], [-.42, .42]], KOPF = [[-.75, .6], [-1.45, 1.45], [-.8, .8]], GRIFF = [-.4, 3.4];

// Die drei Achsen nach einer Drehung, für Rumpf und Kopf
function achsen([x, y, z]){ const a = Math.cos(x), b = Math.sin(x), c = Math.cos(y), d = Math.sin(y), e = Math.cos(z), f = Math.sin(z); return [[c * e, a * f + b * e * d, b * f - a * e * d], [-c * f, a * e - b * f * d, b * e + a * f * d], [d, -b * c, a * c]]; }
const dreh = ([X, Y, Z], [x, y, z]) => [X[0] * x + Y[0] * y + Z[0] * z, X[1] * x + Y[1] * y + Z[1] * z, X[2] * x + Y[2] * y + Z[2] * z], zurueck = ([X, Y, Z], v) => [punkt(X, v), punkt(Y, v), punkt(Z, v)];
// Wo Ellenbogen (p1) und Hand (p2) sind und um welche Achse jeder Winkel dreht
function lage([a, b, c, k], { vor, lang, neben }){
  const A = Math.cos(a), B = Math.sin(a), C = Math.cos(b), D = Math.sin(b), E = Math.cos(c), F = Math.sin(c), K = Math.cos(k), S = Math.sin(k) * vor;
  const X = [C * E, A * C * F + B * D, B * C * F - A * D], Y = [-F, A * E, B * E], Z = [D * E, A * D * F - B * C, B * D * F + A * C], runter = plus(mal(Z, S), Y, -K), p1 = plus(mal(Y, -lang[0]), X, neben);
  return { X, Y, Z, runter, quer: plus(mal(Y, S), Z, K), p1, p2: plus(p1, runter, lang[1]), um: [[1, 0, 0], Y, [0, -B, A], mal(X, -vor)] };
}

// ---------- So liegt er da ----------
// Auf dem Boden ausgestreckt, jedes Mal etwas anders. 1.45: Der Arm ist so gedreht, dass er flach am Boden knickt
const armLiegt = () => eins([() => [0, 1.45, zufall(2.2, 2.85), zufall(.15, .9)], () => [0, 1.45, zufall(1.1, 1.6), zufall(.9, 1.6)], () => [0, 1.4, zufall(1.2, 2), zufall(.1, .5)], () => [0, -1.4, zufall(.35, .9), zufall(.1, .6)]])();
const LIEGT = {
  bauch(){
    const knie = eins(["beinL", "beinR", ""]), z = vorz(), bein = name => name === knie ? [0, 1.4, zufall(.5, .85), zufall(.8, 1.35)] : [0, zufall(-.3, .3), zufall(.06, .38), zufall(.05, .2)];
    return { rumpf: [-.17, 0, zufall(-.14, .14)], kopf: [.03, z * zufall(1.15, 1.4), zufall(-.12, .12)], armL: armLiegt(), armR: armLiegt(), beinL: bein("beinL"), beinR: bein("beinR") };
  },
  ruecken(){
    const knie = eins(["beinL", "beinR", ""]), hand = eins(["armL", "armR", "", ""]), bein = name => name === knie ? eins([[-.95, 0, .2, 1.8], [0, -1.4, zufall(.5, .8), zufall(.8, 1.3)]]) : [0, zufall(-.3, .5), zufall(.08, .42), zufall(.04, .14)], arm = name => name === hand ? [-.12, -1.05, .28, 1.75] : armLiegt();
    return { rumpf: [.17, 0, zufall(-.14, .14)], kopf: [-.03, vorz() * zufall(.15, .5), zufall(-.2, .2)], armL: arm("armL"), armR: arm("armR"), beinL: bein("beinL"), beinR: bein("beinR") };
  },
  seite(links){                                        // links: die linke Seite liegt unten. Der Kopf liegt auf dem unteren Arm
    const s = links ? 1 : -1, [unten, oben] = links ? ["L", "R"] : ["R", "L"], eng = zufall(0, 1);
    return { rumpf: [.1 + .2 * eng, s * zufall(-.1, .1), s * .28], kopf: [.05 + .2 * eng, zufall(-.3, .3), s * -.38], ["arm" + unten]: [zufall(-.5, -.1), zufall(-.5, .5), zufall(2.5, 2.8), zufall(.1, .7)], ["arm" + oben]: eins([() => [zufall(-1.5, -1.1), 0, -.7, zufall(.3, .8)], () => [zufall(-.1, .2), 0, 0, zufall(.1, .5)]])(),
      ["bein" + unten]: [-.1 - .3 * eng, 0, 0, .2 + .5 * eng], ["bein" + oben]: [-.25 - .7 * eng, 0, -.2, .4 + .9 * eng] };
  }
};
const haengt = () => ({ rumpf: [zufall(-.05, .25), 0, 0], kopf: [zufall(-.1, .3), zufall(-.3, .3), 0], ...Object.fromEntries(["armL", "armR"].map(n => [n, [zufall(-.7, .2), zufall(-.5, .5), zufall(.4, 1.5), zufall(.25, .9)]])), ...Object.fromEntries(["beinL", "beinR"].map(n => [n, [zufall(-.65, .1), zufall(-.2, .2), zufall(.08, .36), zufall(.25, 1)]])) });
// Und so steht er auf. Vom Bauch: erst auf alle viere, dann in die Hocke. Vom Rücken: stützt sich hinten ab und setzt sich auf. Von der Seite rollt er sich auf den Bauch
const AUF = [[{ armL: [-1.2, 0, .1, .9], armR: [-1.1, 0, .14, .8], beinL: [-1.5, 0, .1, 1.5], beinR: [-1.3, 0, .1, 1.6], rumpf: [-.2, 0, 0], kopf: [-.35, 0, 0] }, { armL: [-1.25, 0, .12, .1], armR: [-1.05, 0, .14, .25], beinL: [-1.6, 0, .14, 1.9], beinR: [-.85, 0, .08, 1.75], rumpf: [.3, 0, 0], kopf: [-.3, 0, 0] }],
  [{ armL: [.8, 0, .5, .25], armR: [.8, 0, .5, .25], beinL: [-1.1, 0, .16, 1.9], beinR: [-.7, 0, .1, 1.4], rumpf: [.6, 0, 0], kopf: [.3, 0, 0] }, { armL: [.95, 0, .3, .1], armR: [-.7, 0, .2, .5], beinL: [-1.6, 0, .16, 2], beinR: [-1.2, 0, .1, 1.9], rumpf: [.8, 0, 0], kopf: [-.1, 0, 0] }]];
const HOCH = { armL: [-.3, 0, .16, .7], armR: [-.25, 0, .14, .6], beinL: [-.55, 0, .08, 1.05], beinR: [-.4, 0, .06, .9], rumpf: [.26, 0, 0], kopf: [-.15, 0, 0] };
export const STEHT_AUF = .6;                             // so viele Sekunden vor dem Ende fängt er damit an

// ---------- Die Puppe ----------
const teil = (q, K, D) => ({ q: [...q], v: q.map(() => 0), K: K.map(k => k * zufall(.7, 1.4)), D: D.map(d => d * zufall(.75, 1.25)), takt: [zufall(5, 8), zufall(6, 10), zufall(0, 9)] });
// Fängt genau in der Haltung p an. ort: so weit ist der Körper verschoben, blick: so weit dreht er sich zur Seite, tempo: so flog er schon ([x, y] in Blöcken je Sekunde, y nach unten)
export function neuePuppe(p, ort, blick, dreh, tempo = [0, 0]){
  const z = { ort, ganz: p.ganz, blick, vblick: 0, rolle: vorz() * zufall(1, 6), dreh, omega: 0, tempo, alt: 0, boden: 0, liegt: null, teile: { rumpf: teil(p.rumpf, [34, 30, 34], [4.5, 4, 4.5]), kopf: teil(p.kopf, [40, 26, 40], [4.5, 4, 4.5]), cape: teil([p.cape[0]], [5], [5]), griff: teil([p.griff[0]], [26], [4]) } };
  for (const [name, seite, { K, D }] of GLIEDER){ const [a, b, c, k] = p[name]; z.teile[name] = teil([a, b * seite, c * seite, k], K, D); }
  z.ziel = haengt(); return z;
}
// Ein Gelenk schlägt an: Es geht ein bisschen zurück
function halte(t, grenze, h){
  grenze.forEach(([min, max], i) => { const r = klemme(t.q[i], min, max), zuviel = t.q[i] - r; if (zuviel){ t.q[i] -= zuviel * (1 - Math.exp(-h * 60)); if (zuviel * t.v[i] > 0) t.v[i] *= -.25; } });
}
// f: vx, vy (Blöcke je Sekunde, vy nach unten), dreh (Bogenmaß im Uhrzeigersinn), steht, hoch: so weit ist die Mitte über dem Boden (Pixel), auf: von 0 bis 1 steht er wieder auf,
// prall: so hart war der Stoß (Blöcke je Sekunde), still: ohne Schlenkern, dick: so dick ist die Rüstung, klinge: so lang ist, was er in der rechten Hand hat, ein: Pixel je Block
export function schlackere(z, dt, f){
  const { rumpf, kopf, cape, griff } = z.teile, { ein, still, dick } = f, alle = Object.values(z.teile), n = Math.ceil(dt * 120), h = dt / n, weiter = rund(f.dreh - z.dreh), auf = f.steht ? f.auf : 0;
  if (!(dt > .0004)) return z.haltung;
  z.alt += dt;
  // Was der Körper spürt: Im freien Fall nichts, am Boden sein Gewicht, beim Aufprall und beim Wegschleudern einen Ruck
  const omega = klemme(weiter / dt, -14, 14), bogen = klemme(omega - z.omega, -9, 9), ruck = [z.tempo[0] - f.vx, f.vy - z.tempo[1] - 28 * dt], hart = 1 / (1 + Math.hypot(...ruck) / 15); z.omega = omega; z.tempo = [f.vx, f.vy];
  if (f.steht){ ruck[0] *= .3; ruck[1] *= .4; }
  if (f.prall > 0 && !still) for (const t of alle) t.v = t.v.map(v => klemme(v + vorz() * zufall(.4, 1) * (1.5 + .5 * Math.min(f.prall, 24)), -24, 24));
  if (f.prall > 0 && !still) z.vblick = klemme(z.vblick + vorz() * zufall(.1, .35) * f.prall, -9, 9);
  // Kommt er unten an, sucht er sich aus, wie er liegt: meistens auf der Seite, die gerade unten ist
  if (!f.steht){ if (z.liegt) z.ziel = haengt(); z.liegt = null; }
  else if (!z.liegt){
    const s = f.dreh < 0 ? -1 : 1, da = z.blick + z.vblick * .12, wahl = [["bauch", s * PI / 2], ["ruecken", -s * PI / 2], ["seite", 0], ["seite", PI]].map(([art, um]) => [art, da + rund(um - da), Math.cos(um) * s > 0]).sort((a, b) => Math.abs(a[1] - da) - Math.abs(b[1] - da)), [art, um, links] = wahl[Math.random() < .2 ? 1 : 0];
    z.liegt = { art, um: um + (art === "seite" ? zufall(-.25, .25) : zufall(-.4, .4)) }; z.ziel = LIEGT[art](links); z.auf = AUF[+(art === "ruecken")]; z.nach = (art === "ruecken" ? -s : s) * 1.15;
  }
  if (auf > 0){                                        // steht auf: von einer Haltung zur nächsten
    const [a, b] = z.auf, u = weich(.42, .78, auf), v = weich(.72, 1, auf);
    z.ziel = Object.fromEntries(Object.keys(HOCH).map(k => [k, HOCH[k].map((q, i) => { const r = a[k][i] + (b[k][i] - a[k][i]) * u; return r + (q - r) * v; })]));
  }
  const fest = 80 + 440 * weich(0, .5, auf), frei = 1 - weich(.15, .45, auf);      // beim Aufstehen werden die Glieder fest, und die Hände dürfen auf den Boden drücken
  const rest = Math.exp(-z.alt * 14), ab = [z.ort[0] * rest, -4 + z.ort[1] * rest, z.ort[2] * rest];      // die Hüfte, am Anfang noch da, wo sie war
  let unten, R, tiefste, H;
  for (let i = 1; i <= n; i++){
    const o = z.dreh + weiter * i / n, co = Math.cos(o), so = Math.sin(o), cb = Math.cos(z.blick), sb = Math.sin(z.blick), koerper = (x, y) => { const e = x * co - y * so; return [e * cb, x * so + y * co, e * sb]; };      // vom Bildschirm (y nach oben) in den Körper
    unten = koerper(0, -1); H = f.hoch - punkt(ab, unten);
    z.boden += ((f.steht ? 1 : 0) - z.boden) * (1 - Math.exp(-h * 14));
    const g = z.boden, V = koerper(f.vx, -f.vy), stoss = koerper(...mal([...ruck, 0], hart / dt)), um = [omega * sb, z.vblick, -omega * cb], ecke = mal([sb, 0, -cb], bogen / dt);
    // Die Kraft an einer Stelle (Pixel von der Hüfte aus): Fahrtwind, Fliehkraft und der Ruck. Im Wind flattert es ein wenig
    const feld = (r, t) => {
      if (still || auf > 0) return [0, 0, 0];
      const p = mal(plus(r, ab), 1 / ein), dort = kreuz(um, p), u = plus(V, dort), tempo = Math.hypot(...u), flieh = kreuz(um, dort), dreht = kreuz(ecke, p), wind = .13 * tempo * (1 - g), [s1, s2, ph] = t.takt, flattert = .45 * tempo * (1 - g);
      const F = [-wind * u[0] - flieh[0] + flattert * Math.sin(z.alt * s1 + ph), -wind * u[1] - flieh[1], -wind * u[2] - flieh[2] + flattert * Math.sin(z.alt * s2 + ph * 2)], stark = Math.hypot(...F);
      return plus(plus(mal(F, stark > 60 ? 60 / stark : 1), dreht, -1), stoss);
    };
    // In der Luft sind die Federn weich, am Boden zieht es ihn in die Lage, in der er liegen bleibt
    const ziehe = (t, ziel, kraft, K, D) => { for (let j = 0; j < t.q.length; j++){ const k = auf > 0 ? fest : still ? 60 : t.K[j] + (K - t.K[j]) * g, d = auf > 0 ? 1.8 * Math.sqrt(fest) : still ? 15 : t.D[j] + (D - t.D[j]) * g; t.v[j] = klemme((t.v[j] + h * (kraft[j] + k * (ziel[j] - t.q[j]))) / (1 + h * d), -26, 26); t.q[j] += h * t.v[j]; } };
    const brust = mal(feld([0, 9, 0], rumpf), 1 - g), nacken = mal(feld([0, 17, 0], kopf), 1 - g);      // am Boden liegen sie auf
    ziehe(rumpf, z.ziel.rumpf, [brust[2] * 1.1, 0, -brust[0] * 1.1], 110, 15); halte(rumpf, RUMPF, h);
    ziehe(kopf, z.ziel.kopf, [nacken[2] * 1.5, 0, -nacken[0] * 1.5], 100, 13); halte(kopf, KOPF, h);
    R = achsen(rumpf.q); const schaedel = achsen(kopf.q).map(a => dreh(R, a)), reicht = (mitte, [X, Y, Z], a, b, c) => punkt(mitte, unten) + a * Math.abs(punkt(X, unten)) + b * Math.abs(punkt(Y, unten)) + c * Math.abs(punkt(Z, unten)), kk = 4.5 + dick * .6;
    tiefste = Math.max(reicht(mal(R[1], 6), R, 4 + dick, 6, 2 + dick), reicht(plus(mal(R[1], 12), schaedel[1], 4), schaedel, kk, kk, kk));
    const luft = H - tiefste, grund = H - (Math.min(0, luft) * (1 - g) + luft * g);      // so weit ist der Boden unter der Hüfte

    for (const [name, seite, art, bei] of GLIEDER){
      const t = z.teile[name], amArm = art === ARM, spiegel = ([x, y, c]) => [x * seite, y, c], hin = r => amArm ? dreh(R, spiegel(r)) : spiegel(r), her = v => spiegel(amArm ? zurueck(R, v) : v), dort = hin(bei);
      let l = lage(t.q, art); const F1 = her(feld(plus(dort, hin(l.p1)), t)), F2 = her(feld(plus(dort, hin(l.p2)), t)), M = plus(kreuz(l.p1, F1), kreuz(l.p2, F2)), [l1, l2] = art.lang, masse = ein / (l1 * l1 + (l1 + l2) ** 2);
      ziehe(t, z.ziel[name], [punkt(M, l.um[0]) * masse, punkt(M, l.um[1]) * ein / 50, punkt(M, l.um[2]) * masse, punkt(kreuz(plus(l.p2, l.p1, -1), F2), l.um[3]) * ein / (l2 * l2 * 1.4)], 95, 13);
      halte(t, grenzen(art, t.q), h);
      // Der Boden drückt Ellenbogen, Hand, Knie und Fuß weg, und am Boden bremst er sie
      l = lage(t.q, art); const nach = her(unten), platz = grund - punkt(dort, unten), dickX = 2 + dick * .9, quer = Math.abs(punkt(l.X, nach)) * dickX;
      const druecke = (p, zuviel, knickt) => {
        const G = l.um.map((a, j) => j < 3 ? punkt(kreuz(a, p), nach) : knickt ? punkt(kreuz(a, plus(p, l.p1, -1)), nach) : 0), W = [1, .6, 1, 1.5], summe = G.reduce((s, q, j) => s + q * q * W[j], 5), rein = G.reduce((s, q, j) => s + q * t.v[j], 0), weg = zuviel * frei * (1 - Math.exp(-h * 50));
        G.forEach((q, j) => { t.q[j] -= q * W[j] * weg / summe; if (rein > 0) t.v[j] -= q * W[j] * rein * frei / summe; t.v[j] *= 1 - h * 8 * frei; });
      };
      if (!frei) continue;
      const z1 = punkt(l.p1, nach) + quer + dickX * Math.min(Math.abs(punkt(l.Z, nach)), Math.abs(punkt(l.quer, nach))) - platz; if (z1 > 0) druecke(l.p1, z1, false);
      const z2 = punkt(l.p2, nach) + quer + dickX * Math.abs(punkt(l.quer, nach)) - platz; if (z2 > 0) druecke(l.p2, z2, true);
    }
    // Was er in der Hand hält, zeigt fast in die Richtung vom Arm
    const gF = still || auf > 0 ? 0 : z.teile.armR.v[3] * 4; ziehe(griff, [auf > 0 ? .5 : z.liegt && z.flach !== undefined ? z.flach : 1.25], [gF], 60, 10); halte(griff, [GRIFF], h);
    const c = cape.q[0], zug = zurueck(R, feld([0, 8, -3], cape)); ziehe(cape, [auf > 0 ? .25 : .3], [(Math.sin(c) * zug[1] - Math.cos(c) * zug[2]) * 2.6], 30, 9); halte(cape, [[.05, 2.5]], h);
    // Um die eigene Längsachse rollt er in der Luft weiter, am Boden kippt er auf die Seite, auf der er liegen bleibt
    const wohin = auf > 0 ? z.blick + rund(z.nach - z.blick) : z.liegt?.um ?? z.blick, kr = z.liegt ? still ? 60 : 150 : 0, dr = z.liegt ? still ? 15 : 22 : 1.6;
    z.vblick = (z.vblick + h * (kr * (wohin - z.blick) + (z.liegt || still ? 0 : z.rolle * dr))) / (1 + h * dr); z.blick += h * z.vblick;
  }
  z.dreh = f.dreh;
  // Nichts steckt im Boden: Der tiefste Punkt liegt genau auf, in der Luft schiebt ihn der Boden nur nach oben
  let spitze = null;
  for (const [name, seite, art, bei] of GLIEDER){
    const l = lage(z.teile[name].q, art), amArm = art === ARM, spiegel = ([x, y, c]) => [x * seite, y, c], hin = r => amArm ? dreh(R, spiegel(r)) : spiegel(r), dort = punkt(hin(bei), unten), nach = spiegel(amArm ? zurueck(R, unten) : unten), d = 2 + dick * .9, X = Math.abs(punkt(l.X, nach)) * d, Z = Math.abs(punkt(l.Z, nach)) * d, Q = Math.abs(punkt(l.quer, nach)) * d;
    tiefste = Math.max(tiefste, dort + punkt(l.Y, nach) * art.auf * (1 + dick * .5) + punkt(l.X, nach) * art.neben * (1 + dick * .4) + X + Z * (1 + dick * .13), dort + punkt(l.p1, nach) + X + Math.min(Z, Q), dort + punkt(l.p2, nach) + X + Q + (amArm ? 0 : dick * Math.max(0, punkt(l.quer, nach))));
    if (name === "armR") spitze = { dort: dort + punkt(l.p2, nach), runter: punkt(l.runter, nach), quer: punkt(l.quer, nach) };
  }
  const luft = H - tiefste, U = Math.min(0, luft) * (1 - z.boden) + luft * z.boden;
  // Die Klinge dreht sich in der Hand, bis sie nicht mehr im Boden steckt. Liegt er, liegt sie flach daneben
  if (f.klinge){
    const g = griff.q[0], tief = g => spitze.dort + f.klinge * (Math.sin(g) * spitze.runter + Math.cos(g) * spitze.quer) + 1 - (H - U); z.flach = Math.atan2(-spitze.quer, spitze.runter); z.flach += PI * Math.round((g - z.flach) / PI); if (z.flach < GRIFF[0]) z.flach += PI; else if (z.flach > GRIFF[1]) z.flach -= PI;
    if (tief(g) > 0){ let da = z.flach, von = g; for (let i = 0; i < 7; i++){ const m = (von + da) / 2; if (tief(m) > 0) von = m; else da = m; } griff.q[0] = da; griff.v[0] = 0; }
  }
  const q = Object.fromEntries(GLIEDER.map(([name, s]) => { const [a, b, c, k] = z.teile[name].q; return [name, [a, b * s, c * s, k]]; }));
  return z.haltung = { ...q, ganz: z.ganz.map(x => x * rest), ort: [ab[0] + unten[0] * U, ab[1] + 4 + unten[1] * U, ab[2] + unten[2] * U], rumpf: [...rumpf.q], kopf: [...kopf.q], griff: [griff.q[0], 0], links: [0], fest: [0], sitz: [0], dreh: [0], cape: [cape.q[0] + Math.max(0, rumpf.q[0]) * .55] };
}
