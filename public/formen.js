// Dinge aus kleinen Klötzen: der Hammer, das Schwert, das Bett und das Lagerfeuer. Alles selbst gezeichnet, siehe figuren/QUELLEN.md.
// Eine Form ist eine Map von "x,y,z" zu einer Farbe [r, g, b]. x geht nach rechts, y nach unten, z zum Betrachter.
// Benutzt von der Figur auf den Blöcken (gestalt.js) und vom Film (film/skin.js).

export const streu = (x, y, z) => Math.abs(Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453) % 1;
const klemme = (x, a, b) => Math.max(a, Math.min(b, x));
export const tuene = ([r, g, b], m) => [r * m, g * m, b * m].map(f => Math.max(0, Math.min(255, Math.round(f))));

// ---------- Der Hammer ----------
// Auf beiden Seiten steht in Runen der Name von Thor. Was leuchtet, steht zusätzlich in der Menge licht
const RUNEN = [["X..", "X..", "XX.", "X.X", "XX.", "X..", "X.."], ["XX.", "X.X", "X.X", "X.X", "X.X", "X.X", "X.X"], ["XX.", "X.X", "X.X", "XX.", "X.X", "X.X", "X.X"]];
const rune = (x, y) => { const nr = Math.floor(x / 4); return x >= 0 && nr < 3 && x % 4 < 3 && RUNEN[nr][y]?.[x % 4] === "X"; };
export const HAMMER_GRIFF = [.5, 27];                  // hier hält ihn die Hand: [x, y]
export function hammer(){
  const form = new Map(), licht = new Set(), setze = (x, y, z, farbe, hell) => { const wo = [x, y, z].join(); form.set(wo, farbe); if (hell) licht.add(wo); };
  const STAHL = [139, 148, 165], KANTE = [206, 214, 228], RILLE = [58, 64, 80], BRONZE = [184, 134, 62], RUNE = [140, 232, 255];
  // Kopf: ein Quader mit abgeschrägten Kanten, 23 breit, 13 hoch und 13 tief
  for (let x = -11; x <= 11; x++) for (let y = 0; y <= 12; y++) for (let z = -6; z <= 6; z++){
    const a = 11 - Math.abs(x), b = Math.min(y, 12 - y), c = 6 - Math.abs(z);      // so weit ist es bis zum Rand
    if (Math.min(a, b, c) > 1 || a + b < 2 || a + c < 2 || b + c < 2 || a + b + c < 4) continue;
    const schraeg = a + b === 2 || a + c === 2 || b + c === 2 || a + b + c < 5, platte = Math.abs(x) < 7;
    let farbe = tuene(STAHL, 1.08 - y * .022 + (streu(x, y, z) - .5) * .1);
    if (schraeg) farbe = tuene(KANTE, 1.02 - y * .018);
    if (a === 4) farbe = RILLE; else if (a === 3 || a === 5) farbe = tuene(BRONZE, a === 3 ? 1.1 : .85);
    else if (a < 3 && !schraeg && a === 0) farbe = tuene(STAHL, b === 2 || c === 2 ? 1.25 : .92 + streu(y, z, x) * .16);      // die Schlagfläche
    if (platte && c === 0 && b > 1){                   // das Schild mit den Runen, hinten andersherum, damit man es auch dort lesen kann
      const hell = rune((z > 0 ? -x : x) + 5, y - 3);
      farbe = b === 2 || Math.abs(x) === 6 ? RILLE : tuene(RILLE, 1.3);
      if (hell) { setze(x, y, z, RUNE, true); continue; }
    }
    if (platte && y === 0 && c > 1 && c < 6 && (c + Math.abs(x)) % 4 === 0) farbe = RILLE;      // Flechtmuster oben
    setze(x, y, z, farbe);
  }
  // Stiel: mit Leder umwickelt, oben und unten ein Ring aus Bronze
  for (let y = 13; y <= 38; y++){
    const ring = y < 15 || y > 35, r = ring ? 3 : 2;
    for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++){
      if (Math.abs(x) + Math.abs(z) > r * 1.5 || Math.max(Math.abs(x), Math.abs(z)) < r - 1) continue;
      const lauf = ((x + z + y * 2) % 8 + 8) % 8;
      setze(x, y, z, ring ? tuene(BRONZE, y === 13 || y === 36 ? 1.15 : .8) : lauf < 2 ? [58, 34, 20] : lauf < 4 ? [150, 100, 62] : tuene([112, 70, 42], .92 + streu(x, y, z) * .16));
    }
  }
  setze(0, 39, 0, [120, 84, 36]);
  for (const [x, y] of [[0, 40], [-1, 41], [1, 41], [-2, 42], [2, 42], [-2, 43], [2, 43], [-2, 44], [2, 44], [-1, 45], [1, 45], [0, 46]]) setze(x, y, 0, y % 2 ? [112, 70, 42] : [86, 52, 30]);      // die Schlaufe
  return { form, licht };
}

// ---------- Aus einem Bild ----------
// feld(x, y): Farbe oder null. dick: so viele Klötze ist es dick, in der Mitte um rund dicker
export function ausBild(feld, groesse, dick = 1, rund = 0){
  const form = new Map(), innen = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => feld(x + a, y + b));
  for (let y = 0; y < groesse; y++) for (let x = 0; x < groesse; x++){
    const farbe = feld(x, y); if (!farbe) continue;
    const r = (dick - 1) / 2 + (rund && innen(x, y) ? rund : 0);
    for (let z = -r; z <= r; z++) form.set([x, y, z].join(), farbe);
  }
  return form;
}
export const SCHWERT_GRIFF = [5.5, 26.5];
// Dasselbe Schwert aus Netherit: Klinge und Gold werden dunkel, nur die Rinne leuchtet so blau wie der Besatz der Rüstung
export const netherit = feld => (x, y) => { const f = feld(x, y); if (!f) return null; const [r, g, b] = f, v = 20 + 185 * ((r + g + b) / 765) ** 1.6; return r === 27 ? [32, 158, 226] : r > 100 && r < 180 && b > 30 || r > b + 40 && g < 70 ? f : [v, v * .91, v * .92]; };

// ---------- Das Totem der Unsterblichkeit ----------
// Eine goldene Figur mit grünen Augen und dicker Nase, die Arme sind ausgebreitete Flügel. Gemalt ist die linke Hälfte bis zur Mitte: 1 dunkel bis 5 hell, G und g sind die Augen
const GOLD = [[138, 84, 18], [204, 142, 34], [243, 194, 56], [255, 224, 98], [255, 247, 178]], TOTEM = ["......2344", ".....23445", ".....34455", ".....34445", ".....11113", ".....2GG15", ".....2Gg15", ".....33325", "......3325", ".34....211", "3444443344", "2343434345", ".232323345", "..2.2.2345", ".......345", ".......345", ".......234", ".......234", "........23"];
export const TOTEM_GRIFF = [.5, 16];
export function totem(){
  const form = new Map();
  TOTEM.forEach((zeile, y) => [...zeile].forEach((f, i) => {
    if (f === ".") return;
    const a = 9 - i, kopf = y < 9, dick = kopf ? Math.min(3, 4 - a + 1, y + 2, 10 - y) : a > 2 ? (a > 7 ? 0 : 1) : 2, vor = a || !kopf ? 0 : y === 6 || y === 7 ? 2 : y === 5 || y === 8 ? 1 : 0, zurueck = kopf || a < 4 ? 0 : a > 6 ? -2 : -1;
    for (let z = -dick; z <= dick + vor; z++) for (const x of new Set([a, -a])) form.set([x, y, z + zurueck].join(), tuene(f < "6" ? GOLD[(z < dick ? klemme(f, 2, 4) : f) - 1] : z < dick ? GOLD[2] : f === "G" ? [70, 244, 122] : [14, 150, 72], 1.02 - streu(x, y, z) * .07));
  }));
  return form;
}

// ---------- Das Bett ----------
// 35 lang, 15 tief. Das Kopfende ist links. Die Decke und der Hügel darunter sind eigene Teile, weil sie sich bewegen
export const BETT = { lang: 35, tief: 15, hoch: 9 }, WOLLE = { rot: [176, 46, 38], blau: [53, 70, 178], gruen: [84, 125, 27], lila: [122, 44, 172] };
export function bett(){
  const form = new Map(), holz = (x, y, z) => tuene(y === 4 ? [176, 138, 84] : [158, 121, 72], .9 + streu(x >> 3, y, z >> 2) * .2 - (x % 9 === 8 ? .28 : 0));
  for (let x = 0; x < 35; x++) for (let z = 0; z < 15; z++){
    const rand = Math.min(x, 34 - x, z, 14 - z);
    for (let y = 0; y < 9; y++){                       // y: 0 ist oben auf der Matratze, 8 am Boden
      if (y > 5){ if (Math.min(x, 34 - x) < 3 && Math.min(z, 14 - z) < 3) form.set([x, y, z].join(), holz(x, y, z)); continue; }
      if (y > 2){ form.set([x, y, z].join(), holz(x, y, z)); continue; }
      if (rand === 0 && y === 0 && Math.min(x, 34 - x) === 0 && Math.min(z, 14 - z) === 0) continue;
      form.set([x, y, z].join(), tuene([226, 226, 220], (y === 2 ? .84 : 1) - streu(x, y, z) * .05));
    }
    // Kissen mit runden Ecken
    if (x > 0 && x < 9 && z > 1 && z < 13) for (let h = 1; h <= 2; h++) if (h === 1 ? !((x === 1 || x === 8) && (z === 2 || z === 12)) : x > 1 && x < 8 && z > 2 && z < 12) form.set([x, -h, z].join(), tuene([250, 250, 250], 1 - streu(x, h, z) * .05 - (z === 7 && h === 2 ? .05 : 0)));
  }
  return form;
}
// Die flache Decke, vom Fußende (x = 0) zum Kopf
export function decke(farbe){
  const form = new Map();
  for (let x = 0; x < 24; x++) for (let z = -1; z <= 15; z++) for (let y = -1; y < 3; y++){
    if (y > -1 && z > -1 && z < 15 && x > 0) continue;
    if (y > 1 && (x + z) % 3 === 0 && x) continue;     // unten ein paar Fransen
    const saum = x > 20, karo = x % 6 === 5 || (z + 60) % 6 === 2;
    form.set([x, y, z].join(), saum ? tuene([238, 238, 232], x === 21 ? .82 : 1) : tuene(farbe, (karo ? .8 : 1.06) - streu(x, y, z) * .1));
  }
  return form;
}
// Der Hügel, wenn jemand darunter liegt: vorne die Füße, dann die Beine und der Bauch
export function huegel(farbe){
  const form = new Map();
  for (let x = 1; x < 23; x++) for (let z = 2; z <= 12; z++){
    const quer = Math.abs(z - 7), hoch = Math.round((x < 5 ? 4.6 : x < 11 ? 3.6 : 4.8) - quer * quer * .13 - (x < 2 || x > 21 ? 1.4 : 0));
    for (let y = 1; y <= hoch; y++) if (y === hoch || y >= hoch - 2 || quer > 3) form.set([x, -y, z].join(), x > 20 ? [238, 238, 232] : tuene(farbe, (x % 6 === 5 || (z + 60) % 6 === 2 ? .84 : 1.1) - streu(x, y, z) * .1));
  }
  return form;
}

// ---------- Das Lagerfeuer ----------
export function lagerfeuer(){
  const form = new Map(), scheit = (x, y, z, ende) => form.set([x, y, z].join(), ende ? [196, 156, 98] : streu(x, y, z) > .82 ? [255, 122, 30] : tuene([92, 64, 40], .8 + streu(x, y, z) * .4));
  for (let i = -6; i <= 6; i++) for (const a of [0, 1, 2]) for (const b of [0, 1, 2]){ if (a === 1 && b === 1) continue; scheit(i, -b, -5 + a, Math.abs(i) === 6); scheit(i, -b, 3 + a, Math.abs(i) === 6); scheit(-5 + a, -3 - b, i, Math.abs(i) === 6); scheit(3 + a, -3 - b, i, Math.abs(i) === 6); }
  return form;
}
// Eine Flamme, unten hell und breit, oben spitz. stufe: 0 außen (orange), 1 innen (gelb)
export function flamme(stufe){
  const form = new Map(), hoch = stufe ? 8 : 13, F = stufe ? [[255, 246, 190], [255, 224, 110]] : [[255, 176, 50], [255, 96, 24]];
  for (let y = 0; y < hoch; y++){ const r = (stufe ? 2 : 3.4) * (1 - y / hoch) ** .7 * (y ? 1 : .8); for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) if (Math.hypot(x, z) <= r) form.set([x, -y, z].join(), F[y > hoch * .45 ? 1 : 0]); }
  return form;
}
