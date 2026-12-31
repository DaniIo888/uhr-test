// Welche Stimmung hat der Himmel gerade? Aus Tageszeit, Welt und Stelle im Film werden die Werte für alle Shader.
import { STIMMUNGEN, mischen, texturenBauen } from "/film/himmel.js";
import { mischF } from "/film/drehbuch.js";
import { misch, weich, klemme } from "/film/ablauf.js";

export const himmelBilder = motor => { const { rausch, karte } = texturenBauen(motor.gl); return { uRausch: { t: rausch, art: motor.gl.TEXTURE_3D }, uWolkenKarte: { t: karte, art: motor.gl.TEXTURE_2D } }; };
// Kamera und Farben wie im Kino. blende: so hell belichtet sie. ton: Farbe der Lichter. schatten: Farbe im Dunkeln. satt: wie bunt.
// strahlen: Sonnenstrahlen. licht: Himmelslicht auf Skin und Blöcken, damit man sie auch im Gegenlicht gut sieht. glanz: Leuchten um Helles. wo: in dieser Richtung steht Sonne oder Mond (Bogenmaß, 3,75 ist geradeaus hinter dem Skin; bei 4,04 ist das Land frei)
// rand: so hell leuchtet die Luft am Rand der Erde. wind: Ausschnitt der Wolkenkarte. So liegt beim Aufstieg eine Wolke am Weg und er fliegt durch ein Loch mit hellen Rändern
const KINO = {
  tag: { blende: .70, ton: [1.02, 1, .97], schatten: [0, .003, .010], satt: 1.12, strahlen: .35, licht: 1, glanz: .08, rand: .7, wo: 4.5, wind: [484, 368] },
  morgen: { blende: .54, ton: [1.04, 1, .95], schatten: [.004, .002, .012], satt: 1.12, strahlen: .3, licht: 1.35, glanz: .1, rand: .45, wo: 4.04, wind: [484, 368] },
  abend: { blende: .62, ton: [1.05, .98, .94], schatten: [.006, .001, .014], satt: 1.14, strahlen: .3, licht: 1.35, glanz: .1, rand: .45, wo: 4.04, wind: [484, 368] },
  nacht: { blende: 1.95, ton: [.95, 1, 1.08], schatten: [0, .002, .010], satt: 1.05, strahlen: .6, licht: 1.7, glanz: .12, rand: .05, wo: 3.92, wind: [484, 368] },
  nether: { blende: 1.5, ton: [1.06, .97, .9], schatten: [.010, 0, .002], satt: 1.1, strahlen: 0, licht: 2.6, glanz: .14, rand: .05, wo: 4.9, wind: [484, 368] },
  ende: { blende: 2.6, ton: [1.02, .97, 1.06], schatten: [.004, 0, .010], satt: 1.08, strahlen: 0, licht: 1.9, glanz: .14, rand: 0, wo: 5.1, wind: [484, 368] }
};
const WELTALL = { blende: .95, ton: [.99, 1, 1.03], schatten: [0, 0, .003], satt: 1.1, glanz: .1 };
const ALLES = { ...STIMMUNGEN.tag, sonne: [-.9, .32, .1], sonneFarbe: [3.7, 3.4, 3.1], umgebungOben: [.13, .15, .24], umgebungUnten: [.17, .22, .33], nacht: 1, polar: 0, wolken: [30, 42, 0, 0] };
// So sieht die Erde von oben aus, passend zur Welt: Land, Hochland, Meer, Luft am Rand, Lava im Meer?
const ERDE = {
  wiese: [[.072, .142, .034], [.17, .165, .155], [.004, .028, .105], [.16, .46, 1.25], 0],
  wueste: [[.50, .37, .165], [.34, .155, .070], [.004, .040, .115], [.30, .50, 1.05], 0],
  schnee: [[.58, .65, .74], [.30, .36, .44], [.006, .040, .115], [.26, .55, 1.20], 0],
  nether: [[.105, .022, .017], [.030, .026, .030], [.50, .080, .008], [1.0, .20, .04], 1]
};
const flach = (r, wo) => { const k = Math.sqrt(1 - r[1] * r[1]); return [Math.sin(wo) * k, r[1], Math.cos(wo) * k]; };
// Nebel so dicht, dass die Landschaft (rund 400 Blöcke) am Rand ganz im Dunst verschwindet, egal wie hoch die Kamera ist
function nebelFuer(hoch, sicht){
  const h = Math.max(hoch, 0), duenner = Math.min(.03, 1.2 / Math.max(h, 1)), dicht = (Math.exp(-h * duenner) + 1 + 2 * Math.exp(-h * duenner / 2)) / 4;
  return [Math.pow(misch(2.6, 4.3, weich(8, 50, h)) / dicht, 1 / 1.35) / sicht, 0, duenner, 1];
}
// s: Szene aus drehbuch.js. Antwortet mit { werte, nach }
export function stimmungFuer(art, s, winkel, hoch){
  const name = STIMMUNGEN[art] ? art : "tag", unten = STIMMUNGEN[name], a = weich(.3, .85, s.all), k = KINO[name], tief = s.unten, auge = s.kamera.ort[1];
  const st = a > 0 ? mischen(unten, { ...ALLES, leere: unten.leere, zenit: unten.zenit, horizont: unten.horizont, dunst: unten.dunst, ...(unten.leere ? { nebelA: unten.nebelA, nebelB: unten.nebelB } : {}) }, a) : unten;
  // Die Sonne wandert auf dem Weg ins All zur Seite, damit der Skin dort von vorn beleuchtet ist
  const sonne = flach(st.sonne, misch(k.wo, 4.82, a)), mond = name === "nacht" ? mischF(sonne, st.mond, a) : st.mond, ml = Math.hypot(...mond);
  // Beim Raketenflug nach oben darf das All bunter sein
  const bunt = .7 + (s.schub || 0) * 1.8, faellt = s.sturz > 0 || s.knall >= 0 || tief > 0;
  // Von oben eine dichte Wolkendecke. Er schlägt ein Loch hinein, durch das man danach den Himmel sieht. Weit oben sieht man nur noch die Erde mit ihren gemalten Wolken
  const decke = misch(st.wolken[2], .72, weich(36, 95, auge)), frei = weich(-.015, .035, (auge - 42) / 460 - .36 * s.all * s.all), dichte = unten.wolken[3] * (auge < 60 ? 1 : frei) * (1 - weich(260, 440, auge));
  const loch = faellt ? 27 * weich(54, 26, s.y) : 0, erde = ERDE[s.welt] || ERDE.wiese, licht = 1 - tief, hof = misch(k.licht, 1.9, a);
  return {
    werte: { uSonne: sonne, uSonneFarbe: st.sonneFarbe, uMond: mond.map(x => x / ml), uZenit: st.zenit, uHorizont: st.horizont, uDunst: mischF(st.dunst, [.05, .027, .014], tief), uUmgebungOben: st.umgebungOben, uUmgebungUnten: st.umgebungUnten, uLichtOben: st.umgebungOben.map(x => x * hof * (1 - tief * .9)), uLichtUnten: st.umgebungUnten.map(x => x * hof * (1 - tief * .85)), uNebelA: st.nebelA.map(x => x * bunt), uNebelB: st.nebelB.map(x => x * bunt), uNacht: st.nacht, uPolar: st.polar, uLeere: st.leere, uAll: s.all,
      uHimmelZeit: s.zeit % 3600, uHimmelOrt: s.kamera.ort, uPixel: 2 * Math.tan(winkel * Math.PI / 360) / Math.max(1, hoch), uErdeLand: erde[0], uErdeHoch: erde[1], uErdeMeer: erde[2], uErdeRand: erde[3].map(x => x * misch(k.rand, 1, a)), uErdeGlut: erde[4],
      uWolken: [30, 42, decke, dichte], uWolkenWind: [k.wind[0] + Math.sin(s.zeit * .05) * 2, k.wind[1]], uWolkenLoch: [0, 0, loch], uWolkenStark: tief > .5 || dichte < .004 ? 0 : 1,
      uNebel: nebelFuer(auge, 385), uStrahlen: (1 - a) * licht * k.strahlen },
    nach: { uHell: misch(misch(k.blende, WELTALL.blende, a), 1.9, tief), uTon: mischF(k.ton, WELTALL.ton, a), uSchattenTon: mischF(k.schatten, WELTALL.schatten, Math.max(a, tief)), uSatt: misch(k.satt, WELTALL.satt, a), uGlanzStark: misch(k.glanz, WELTALL.glanz, a) }
  };
}
