// Das Drehbuch: Aus der Scrollstelle p (0 bis 1) und der Zeit wird eine Szene: Wo ist der Skin, wie hält er sich, wo steht die Kamera?
// Alles hängt nur davon ab, wie weit gescrollt ist. Deshalb läuft der Film rückwärts genauso. Nur die Explosion läuft von selbst ab.
// 1 Block = 1. Der Skin ist 1,88 hoch und schaut bei DREH 0 nach +z.
//
// 0–.055 Wiese · .055–.1 Anlauf · .1–.145 Tiefflug · .145–.21 steil hoch durch die Wolken · .21–.27 Gleiten über den Wolken · .29–.45 Links
// .45–.555 Rakete · .56–.72 Inseln · .72–.84 Sturz mit dem Hammer · .84 Aufprall · .872–1 Fall durch den Schacht
export const KNALL = .84, ENDE = .92;
const PI = Math.PI, GRAD = PI / 180;
export const misch = (a, b, t) => a + (b - a) * t, klemme = (w, von = 0, bis = 1) => Math.max(von, Math.min(bis, w));
export const mischF = (a, b, t) => a.map((x, i) => misch(x, b[i], t));
export const weich = (von, bis, w) => { const t = klemme((w - von) / (bis - von)); return t * t * (3 - 2 * t); };
export const zwischen = (p, von, bis, rand = .02) => weich(von, von + rand, p) * (1 - weich(bis - rand, bis, p));
// Eine Kurve durch die Punkte [p, Wert]. Sie schießt nie darüber hinaus und hat keine Knicke
export function spur(...punkte){
  const steil = punkte.slice(1).map(([x, y], i) => (y - punkte[i][1]) / (x - punkte[i][0]));
  const m = punkte.map((_, i) => !i || i === punkte.length - 1 || steil[i - 1] * steil[i] <= 0 ? 0 : 2 * steil[i - 1] * steil[i] / (steil[i - 1] + steil[i]));
  return p => {
    if (p <= punkte[0][0]) return punkte[0][1];
    const i = punkte.findIndex(q => q[0] > p) - 1;
    if (i < 0) return punkte.at(-1)[1];
    const [a, ya] = punkte[i], [b, yb] = punkte[i + 1], h = b - a, t = (p - a) / h, u = 1 - t;
    return ya * (1 + 2 * t) * u * u + yb * t * t * (3 - 2 * t) + h * t * u * (m[i] * u - m[i + 1] * t);
  };
}
// Für die Kamera noch etwas glatter, damit nichts ruckt
const sanft = (...punkte) => { const f = spur(...punkte), b = .008; return p => (f(p - b) + 2 * f(p - b / 2) + 2 * f(p) + 2 * f(p + b / 2) + f(p + b)) / 8; };

// ---------- Der Skin: wo er ist und wie er liegt ----------
// Nach dem Aufprall sackt die Scholle unter ihm so viel ab
const GRUND = .6;
const HOEHE = spur([.098, 0], [.106, 1.15], [.118, .45], [.131, .8], [.145, 5], [.165, 15], [.185, 26], [.202, 36], [.213, 44], [.228, 47.5], [.25, 49.5], [.268, 54], [.292, 92], [.45, 200], [.47, 228], [.53, 560], [.55, 626], [.565, 639], [.6, 640], [.71, 641.5], [.733, 642.4], [.75, 600], [.775, 405], [.795, 192], [.807, 92], [.814, 52], [.8205, 31], [.829, 17], [.835, 8], [KNALL, 0], [.872, 0], [.884, -5], [.9, -16], [.92, -30], [.95, -43], [.985, -53], [1, -55]);
const FX = spur([.072, 0], [.1, -.3], [.125, -.9], [.15, -.4], [.19, .7], [.225, 0], [.25, -.9], [.28, .4], [.32, 0], [.885, 0], [.93, -1.25]);
const FZ = spur([.072, 0], [.098, -6.4], [.118, -14], [.132, -19.5], [.158, -27], [.2, -35], [.262, -56], [.3, -62], [.455, -62], [.545, 0]);
const DREH = spur([0, .24], [.05, .3], [.08, -PI], [.3, -PI], [.36, -2.8], [.42, -2.65], [.445, -2.55], [.482, -1.5], [.54, -1.3], [.575, -1.25], [.62, -.75], [.66, -.25], [.695, .15], [.735, .42], [.812, .5], [KNALL, -.12]);
const NEIGUNG = spur([.055, 0], [.063, 8], [.075, 16], [.096, 20], [.106, 48], [.118, 84], [.132, 80], [.146, 38], [.17, 26], [.202, 30], [.22, 66], [.236, 82], [.262, 80], [.29, 50], [.33, 38], [.42, 34], [.455, 14], [.48, 20], [.535, 20], [.556, 8], [.58, 4], [.66, 3], [.692, -2], [.71, -13], [.74, 132], [.8, 140], [.821, 146], [.831, 240], [.838, 352], [.842, 360], [.872, 358], [.888, 296], [.91, 280], [.94, 287], [1, 284]);      // Grad. Vor dem Aufprall schlägt er einen Salto, deshalb am Ende 360
const SCHRAEG = spur([.055, 0], [.08, 3], [.1, 0], [.56, 0], [.61, 4], [.65, -3], [.69, 0], [.885, 0], [.91, 6], [.95, -5], [1, 3]);                 // Grad
const SCHRAUBE = spur([.1, 0], [.118, -.34], [.134, .4], [.155, .05], [.19, -.2], [.22, .12], [.24, -.36], [.268, .4], [.3, 0], [.36, .14], [.4, -.1], [.413, 0], [.445, 2 * PI], [.485, 2 * PI], [.545, 4 * PI], [.745, 4 * PI], [.77, 4 * PI - .2], [.798, 4 * PI + .2], [.82, 4 * PI]);      // um die eigene Längsachse

// ---------- Posen, alles in Grad ----------
// kopf: hoch/runter, links/rechts · arm und bein: vor/zurück, zur Seite, Ellbogen oder Knie · fl: Flügel nach hinten, gedreht, offen, Bogen, Wölbung · cape: abstehen, Bogen · tief: so viel tiefer (Blöcke)
const ZU = [13, 7, 15, 10, 1], AUF = [16, 4, 80, 22, -1.6];
const POSEN = [
  { p: 0,    kopf: [2, 14],    rumpf: 0,   armR: [2, -4, -8],      armL: [-2, 4, -8],      beinR: [0, -1, 1],     beinL: [0, 1, 1],     cape: [8, 8] },                        // steht da und schaut zu uns
  { p: .048, kopf: [0, 4],     rumpf: 0,   armR: [2, -4, -8],      armL: [-2, 4, -8],      beinR: [0, -1, 1],     beinL: [0, 1, 1],     cape: [9, 10] },
  { p: .062, kopf: [-14, 0],   rumpf: 26,  armR: [34, -12, -30],   armL: [30, 12, -30],    beinR: [-52, -2, 74],  beinL: [-30, 2, 66],  cape: [16, 8], tief: .16 },           // geht in die Hocke
  { p: .074, kopf: [-10, 0],   rumpf: 10,  armR: [0, -7, -62],     armL: [0, 7, -62],      beinR: [-6, 0, 30],    beinL: [-6, 0, 30],   cape: [22, 14], tief: .03 },           // rennt, das Schwingen kommt aus lauf()
  { p: .096, kopf: [-14, 0],   rumpf: 12,  armR: [0, -8, -58],     armL: [0, 8, -58],      beinR: [-6, 0, 30],    beinL: [-6, 0, 30],   cape: [28, 18], tief: .03 },
  { p: .103, kopf: [-26, 0],   rumpf: 4,   armR: [-150, -16, -14], armL: [-40, 22, -20],   beinR: [-58, -3, 80],  beinL: [28, 3, 10],   cape: [24, 14], fl: [20, 6, 40, 4, .5] }, // springt ab
  { p: .111, kopf: [-50, 0],   rumpf: -4,  armR: [-20, -44, -10],  armL: [-14, 44, -10],   beinR: [6, -6, 14],    beinL: [10, 6, 20],   cape: [20, 10], fl: AUF },              // die Flügel gehen auf
  { p: .12,  kopf: [-60, 3],   rumpf: -4,  armR: [8, -22, -14],    armL: [8, 22, -14],     beinR: [4, -4, 10],    beinL: [-3, 4, 18],   fl: AUF },                              // flach über das Gras
  { p: .133, kopf: [-54, -6],  rumpf: -4,  armR: [10, -26, -14],   armL: [2, 30, -14],     beinR: [2, -4, 14],    beinL: [-3, 4, 10],   fl: AUF },
  { p: .146, kopf: [-28, 0],   rumpf: 0,   armR: [-168, -8, -8],   armL: [14, 16, -18],    beinR: [4, -3, 16],    beinL: [10, 3, 10],   fl: [20, 5, 46, 6, -.4] },              // mit der Rakete steil hoch
  { p: .195, kopf: [-26, 5],   rumpf: 0,   armR: [-168, -8, -10],  armL: [16, 18, -18],    beinR: [8, -3, 12],    beinL: [2, 3, 20],    fl: [20, 5, 50, 8, -.4] },
  { p: .215, kopf: [-46, 0],   rumpf: -4,  armR: [-70, -34, -12],  armL: [4, 34, -12],     beinR: [6, -5, 12],    beinL: [4, 5, 16],    fl: AUF },
  { p: .236, kopf: [-60, 14],  rumpf: -6,  armR: [0, -58, -8],     armL: [0, 58, -8],      beinR: [6, -5, 10],    beinL: [2, 5, 18],    fl: [14, 4, 86, 24, -1.8] },            // breitet die Arme aus
  { p: .264, kopf: [-56, -10], rumpf: -4,  armR: [6, -40, -10],    armL: [6, 40, -10],     beinR: [4, -4, 14],    beinL: [0, 4, 12],    fl: AUF },
  { p: .3,   kopf: [-34, 0],   rumpf: 0,   armR: [10, -26, -14],   armL: [10, 26, -14],    beinR: [6, -4, 14],    beinL: [12, 4, 10],   fl: AUF },
  { p: .345, kopf: [-26, 16],  rumpf: 0,   armR: [-52, -34, -20],  armL: [12, 26, -14],    beinR: [2, -4, 26],    beinL: [14, 4, 12],   fl: AUF },                              // schaut den Blöcken nach
  { p: .395, kopf: [-26, -16], rumpf: 0,   armR: [12, -26, -14],   armL: [-46, 34, -20],   beinR: [14, -4, 12],   beinL: [2, 4, 26],    fl: AUF },
  { p: .415, kopf: [-20, 0],   rumpf: 0,   armR: [-18, 4, -40],    armL: [-18, -4, -40],   beinR: [2, 0, 6],      beinL: [4, 0, 8],     fl: [20, 5, 30, 0, .4] },               // Schraube: alles eng am Körper
  { p: .442, kopf: [-20, 0],   rumpf: 0,   armR: [-18, 4, -40],    armL: [-18, -4, -40],   beinR: [2, 0, 6],      beinL: [4, 0, 8],     fl: [20, 5, 30, 0, .4] },
  { p: .46,  kopf: [-24, 0],   rumpf: 0,   armR: [-168, -8, -12],  armL: [14, 14, -18],    beinR: [-16, -3, 34],  beinL: [8, 3, 14],    fl: [24, 6, 24, -6, 1] },               // Rakete: wie ein Pfeil
  { p: .54,  kopf: [-24, 0],   rumpf: 0,   armR: [-168, -8, -12],  armL: [14, 14, -18],    beinR: [-16, -3, 34],  beinL: [8, 3, 14],    fl: [24, 6, 24, -6, 1] },
  { p: .563, kopf: [-6, 0],    rumpf: 0,   armR: [-30, -46, -12],  armL: [-6, 46, -14],    beinR: [-30, -5, 44],  beinL: [12, 5, 18],   fl: [6, 0, 78, 20, -1.2] },             // bremst mit den Flügeln
  { p: .6,   kopf: [4, -20],   rumpf: 0,   armR: [-8, -18, -16],   armL: [-4, 20, -14],    beinR: [-20, -4, 36],  beinL: [6, 4, 14],    fl: [12, 4, 58, 16, -.8] },             // schwebt und schaut sich die Inseln an
  { p: .645, kopf: [2, 20],    rumpf: 0,   armR: [-14, -14, -20],  armL: [-4, 20, -14],    beinR: [-16, -4, 32],  beinL: [8, 4, 16],    fl: [12, 4, 62, 16, -.8] },
  { p: .69,  kopf: [-16, 0],   rumpf: -5,  armR: [-158, -24, -14], armL: [6, 26, -24],     beinR: [-34, -4, 56],  beinL: [8, 4, 16],    fl: [8, 2, 80, 20, -1.2] },             // hebt den Hammer hoch
  { p: .71,  kopf: [-20, 0],   rumpf: -12, armR: [-168, -30, -30], armL: [-150, 6, -44],   beinR: [-24, -4, 60],  beinL: [18, 4, 40],   fl: [10, 2, 84, 22, -1.4] },            // holt weit aus
  { p: .742, kopf: [-40, 0],   rumpf: -8,  armR: [-150, -12, -48], armL: [-70, 26, -20],   beinR: [-28, -4, 60],  beinL: [14, 4, 30],   fl: [18, 4, 22, -8, 0] },               // Sturz, Kopf voraus
  { p: .82,  kopf: [-40, 0],   rumpf: -8,  armR: [-150, -12, -48], armL: [-70, 26, -20],   beinR: [-28, -4, 60],  beinL: [14, 4, 30],   fl: [18, 4, 22, -8, 0] },
  { p: .831, kopf: [16, 0],    rumpf: 18,  armR: [-190, -4, -40],  armL: [-150, 18, -40],  beinR: [-80, -4, 96],  beinL: [-66, 4, 92],  fl: [22, 5, 40, 4, .4] },               // Salto, Knie an der Brust
  { p: .8375, kopf: [4, 0],     rumpf: -8,  armR: [-186, -4, -30],  armL: [-120, 24, -24],  beinR: [-20, -4, 60],  beinL: [-52, 5, 50],  fl: [20, 4, 70, 14, -.6] },
  { p: .841, kopf: [-26, 0],   rumpf: 38,  armR: [-62, 6, -14],    armL: [36, 34, -24],    beinR: [-8, -4, 98],   beinL: [-70, 6, 70],  fl: [32, 5, 40, 14, 1.5], tief: .22 },  // schlägt auf, ein Knie am Boden
  { p: .858, kopf: [-26, 0],   rumpf: 38,  armR: [-62, 6, -14],    armL: [36, 34, -24],    beinR: [-8, -4, 98],   beinL: [-70, 6, 70],  fl: [32, 5, 40, 14, 1.5], tief: .22 },
  { p: .87,  kopf: [-36, 0],   rumpf: 26,  armR: [-48, 2, -18],    armL: [20, 28, -24],    beinR: [-10, -4, 92],  beinL: [-66, 5, 68],  fl: [28, 5, 36, 12, 1.2], tief: .2 },   // schaut hoch
  { p: .888, kopf: [-10, 8],   rumpf: 6,   armR: [-128, -26, -20], armL: [-76, 30, -24],  beinR: [-56, -8, 40],  beinL: [-34, 8, 52],  fl: [16, 4, 66, 26, -1.6] },            // fällt rücklings, Arme und Beine oben
  { p: .93,  kopf: [-14, -8],  rumpf: 8,   armR: [-140, -30, -26], armL: [-62, 30, -20],  beinR: [-40, -8, 50],  beinL: [-60, 8, 36],  fl: [16, 4, 58, 26, -1.4] },
  { p: 1,    kopf: [-10, 8],   rumpf: 6,   armR: [-126, -28, -18], armL: [-78, 32, -30],  beinR: [-58, -8, 36],  beinL: [-42, 8, 52],  fl: [16, 4, 66, 26, -1.6] }
];
const flach = q => [...q.kopf, q.rumpf, ...q.armR, ...q.armL, ...q.beinR, ...q.beinL, ...(q.fl || ZU), ...(q.cape || [10, 10]), q.tief || 0], WERTE = POSEN.map(q => [q.p, flach(q)]);
const spalten = WERTE[0][1].map((_, i) => spur(...WERTE.map(([p, w]) => [p, w[i]])));
// Der Sprint hängt am zurückgelegten Weg. So rutschen die Füße nicht, und rückwärts stimmt er auch
const lauf = p => { const wie = weich(.068, .077, p) * (1 - weich(.095, .101, p)), w = -FZ(p) * 1.9; return [Math.sin(w) * wie, Math.abs(Math.cos(w)) * .1 * wie, wie]; };

// ---------- Die Kamera: auf einer Kugel um den Skin ----------
// Sie fährt den ganzen Film über in dieselbe Richtung um ihn herum
const KREIS = sanft([0, .6], [.055, .62], [.1, .7], [.15, .84], [.2, .98], [.24, 1.22], [.27, 1.62], [.3, 2.15], [.335, 2.85], [.37, 3.4], [.41, 3.85], [.45, 4.3], [.48, 4.65], [.54, 5.05], [.575, 5.35], [.64, 5.95], [.69, 6.5], [.74, 6.7], [.8, 6.8], [.835, 6.89], [.872, 6.89], [.9, 7.25], [.935, 2.5 * PI]);
const HEBUNG = sanft([0, -.05], [.055, -.06], [.08, 0], [.1, .08], [.118, .24], [.134, .16], [.156, -.28], [.185, -.42], [.205, -.2], [.222, -.03], [.24, .05], [.264, .4], [.288, .46], [.32, .2], [.348, .06], [.38, .2], [.43, .12], [.455, -.3], [.48, -.95], [.535, -1], [.556, -.3], [.576, .22], [.62, .18], [.655, .08], [.69, -.2], [.71, -.17], [.74, .9], [.785, .7], [.803, .85], [.823, 1.05], [.838, .25], [.868, .25], [.882, .95], [.893, 1.2], [.905, 1.05], [.93, .2], [.945, .04]);
const ABSTAND = sanft([0, 6.9], [.055, 6.2], [.08, 5.2], [.1, 4.9], [.12, 4.8], [.15, 5], [.19, 5.2], [.225, 5.2], [.262, 5], [.3, 5.4], [.36, 5.7], [.43, 5.4], [.455, 4.6], [.48, 3.9], [.535, 3.9], [.556, 5.6], [.578, 7.6], [.62, 6.6], [.655, 5.5], [.69, 4.7], [.712, 4.8], [.74, 4.6], [.79, 4.2], [.823, 5], [.839, 15], [.868, 15], [.888, 6.4], [.905, 5], [.935, 3.8]);
const WINKEL = sanft([0, 36], [.055, 38], [.1, 48], [.12, 54], [.15, 50], [.2, 48], [.225, 44], [.262, 44], [.3, 46], [.43, 46], [.455, 56], [.48, 68], [.535, 70], [.556, 62], [.578, 58], [.62, 52], [.655, 46], [.69, 42], [.712, 42], [.74, 56], [.79, 66], [.823, 64], [.839, 38], [.868, 38], [.888, 60], [.905, 62], [.935, 56], [1, 54]);
const ROLLE = sanft([.055, 0], [.12, -.06], [.146, .07], [.19, .02], [.225, 0], [.25, -.05], [.285, .05], [.33, 0], [.43, -.03], [.47, .06], [.5, 0], [.54, .05], [.578, 0], [.69, -.04], [.72, 0], [.745, .06], [.785, -.05], [.815, .07], [.836, 0], [.872, 0], [.893, .12], [.93, 0]);
// Beim Aufprall steht sie still am Rand der Wiese. Danach springt sie ihm nach
const FEST = p => weich(.826, KNALL, p) * (1 - weich(.87, .888, p));
// Wo er im Bild steht (-1 bis 1, 0 ist die Mitte), quer und hochkant. HOCHWEIT: hochkant ist die Kamera weiter weg
const BILDX = sanft([0, .42], [.055, .42], [.1, .36], [.15, .3], [.262, .3], [.315, -.3], [.435, -.3], [.475, 0], [.55, 0], [.578, .32], [.7, .32], [.738, 0]);
const BILDY = sanft([0, -.14], [.06, -.14], [.1, -.14], [.118, -.16], [.15, -.1], [.2, -.02], [.225, -.1], [.262, .06], [.31, .05], [.435, .05], [.478, -.36], [.54, -.36], [.578, .1], [.655, .08], [.69, -.16], [.712, -.16], [.74, .16], [.79, .2], [.823, .16], [.84, -.2], [.868, -.2], [.89, .05], [.935, .05], [1, -.05]);
const HOCHY = sanft([0, -.46], [.06, -.42], [.1, -.25], [.14, 0], [.2, .12], [.45, .14], [.478, -.22], [.54, -.22], [.578, .16], [.655, .14], [.69, -.02], [.712, -.02], [.74, .16], [.79, .2], [.823, .14], [.84, -.12], [.868, -.12], [.89, .05], [1, 0]);
const HOCHWEIT = sanft([0, 1.2], [.055, 1.15], [.1, 1.2], [.15, 1.4], [.2, 1.5], [.262, 1.45], [.32, 1.3], [.43, 1.3], [.478, 1.1], [.54, 1.1], [.578, 1.05], [.69, 1.15], [.74, 1.15], [.812, 1.1], [.839, 1.2], [.868, 1.2], [.888, 1]);
// So unscharf ist alles, was weiter weg ist als der Skin
const BLENDE = sanft([0, .34], [.055, .36], [.1, .2], [.15, .1], [.2, .08], [.225, .12], [.262, .2], [.31, .28], [.44, .24], [.48, .04], [.54, .04], [.578, .14], [.655, .22], [.69, .4], [.712, .4], [.74, .06], [.825, .05], [.84, .12], [.868, .12], [.888, .16], [.935, .1], [.96, 0]);
const BODENKAM = .5;                                   // tiefer kommt die Kamera auf der Wiese nicht

export const K = { HOEHE, FX, FZ, DREH, NEIGUNG, SCHRAEG, SCHRAUBE, KREIS };      // inseln.js und funken.js richten sich danach
const ALL = p => weich(.268, .375, p) * (1 - weich(.765, .822, p));          // 0: unser Himmel, 1: Weltall
// Was die Höhenanzeige sagt
export const hoeheFuer = p => 64 + HOEHE(p) * (p > .26 && p < .83 ? misch(1, 15.5, ALL(p)) : 1);

// Skin und Kamera an der Stelle p, ohne alles, was von der Zeit abhängt. seiten: Breite durch Höhe des Bildes. winkel in Bogenmaß
// sackt: so viel ist der Boden unter ihm gesunken · dreh, kippt, hoch: so viel ist die Kamera noch verstellt
export function stand(p, seiten, { sackt = 0, dreh = 0, kippt = 0, hoch = 0 } = {}){
  const w = spalten.map(f => f(p)), l = lauf(p), quer = klemme((seiten - .5) / .9), fest = FEST(p), fuss = [FX(p), HOEHE(p) - sackt + .94 - w[22] + l[1], FZ(p)];
  const d = ABSTAND(p) * misch(HOCHWEIT(p), 1, quer), a = KREIS(p) + dreh, h = HEBUNG(p) + kippt, blick = [fuss[0], fuss[1] + Math.max(0, .94 - fuss[1]) * .45 * fest, fuss[2]];
  const ort = [d * Math.cos(h) * Math.sin(a), d * Math.sin(h) + hoch, d * Math.cos(h) * Math.cos(a)].map((x, i) => x + fuss[i] * (1 - fest)), frei = ort[1] - BODENKAM;
  ort[1] = misch(ort[1], BODENKAM + (frei + Math.sqrt(frei * frei + .05)) / 2, 1 - weich(.872, .882, p));
  return { w, lauf: l, fest, mitte: fuss, kamera: { ort, blick, winkel: 2 * Math.atan(Math.tan(WINKEL(p) * GRAD / 2) * misch(1.22, 1, quer)), bild: [misch(0, BILDX(p), quer), misch(HOCHY(p), BILDY(p), quer)], abstand: Math.hypot(...ort.map((x, i) => x - blick[i])) } };
}

// Die ganze Szene für ein Bild. Winkel in Bogenmaß. knall: Sekunden seit dem Aufprall (vorher -1). maus: -1 bis 1
export function szene(p, zeit, { seiten = 1.78, handy = false, winkt = 0, knall = -1, maus = [0, 0] } = {}){
  const sackt = knall < 0 ? 0 : GRUND * weich(.1, .6, knall), { w, lauf: [schwung, , rennt], fest, mitte: fuss, kamera: k } = stand(p, seiten, { sackt, dreh: Math.sin(zeit * .23) * .02 - maus[0] * .14, kippt: Math.sin(zeit * .31) * .01, hoch: maus[1] * .4 });
  const r = w.map(x => x * GRAD), y = HOEHE(p) - sackt, all = ALL(p), schub = zwischen(p, .452, .555, .025), sturz = zwischen(p, .735, KNALL, .02), atem = Math.sin(zeit * 1.6) * .03;
  // In der Luft schaukelt er ein wenig, auch wenn niemand scrollt. Im Schacht strampelt er
  const mitte = [fuss[0], fuss[1] + Math.sin(zeit * 1.3) * .06 * zwischen(p, .11, .82, .03) * (1 - schub), fuss[2]], strampelt = zwischen(p, .876, 1.2, .015), zappel = i => Math.sin(zeit * 8 + i * 2.1) * .3 * strampelt;
  const g = {
    kopf: [r[0] + atem, r[1] + Math.sin(zeit * .6) * .1 * (1 - weich(.03, .055, p)), 0], rumpf: [r[2], 0, 0],
    armR: [r[3] + schwung * .95 - atem + zappel(0), 0, r[4] - atem * .5], armL: [r[6] - schwung * .95 + atem + zappel(1), 0, r[7] + atem * .5], beinR: [r[9] - schwung + zappel(2), 0, r[10]], beinL: [r[12] + schwung + zappel(3), 0, r[13]],
    ellbogenR: r[5], ellbogenL: r[8], knieR: r[11] + rennt * .6 * Math.max(0, schwung), knieL: r[14] + rennt * .6 * Math.max(0, -schwung),
    fluegel: [r[15], r[16], r[17], r[18], w[19]], cape: [r[20], r[21], 0]
  };
  const gruss = p < .05 ? klemme(winkt - zeit, 0, .33) * 3 : 0;
  if (gruss){ g.armR[0] = misch(g.armR[0], -PI * .93, gruss); g.armR[2] = misch(g.armR[2], -.2 + Math.sin(zeit * 9) * .3, gruss); }
  // Beim Stoß wackelt sie kurz
  const wackel = (knall < 0 ? 0 : Math.exp(-knall * 3) * .32) + schub * .025 + sturz * (1 - fest) * .018, z = i => (Math.sin(zeit * 47 + i * 9) + Math.sin(zeit * 31 + i * 5) * .6) * wackel;
  const kamera = { ort: k.ort.map((x, i) => x + z(i + 1)), ziel: k.blick, rolle: ROLLE(p) + z(4) * .06, winkel: k.winkel / GRAD, sx: k.bild[0], sy: k.bild[1] };
  return {
    p, zeit, y, all, schub, sturz, knall, loch: knall < 0 ? 0 : weich(0, .25, knall), unten: weich(-3, -14, y), seiten, handy, kamera, linse: [k.abstand, BLENDE(p)],
    figur: {
      mitte, dreh: DREH(p), neigung: NEIGUNG(p) * GRAD, schraeg: SCHRAEG(p) * GRAD, schraube: SCHRAUBE(p), gelenke: g, offen: klemme((w[17] - 15) / 65), elytra: weich(.094, .106, p),
      wind: Math.max(zwischen(p, .07, .57, .03), sturz, zwischen(p, .876, 1.1)), rakete: p > .138 && p < .213 || p > .449 && p < .556 ? 1 : 0, mace: weich(.662, .686, p), glut: sturz * (1 - all)
    }
  };
}
