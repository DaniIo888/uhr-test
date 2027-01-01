// Was der Skin zu den vier Liedern tanzt. Jedes hat vier Figuren zu je vier Schlägen. Genau auf dem Schlag geht er in die Knie.
// Die Lieder stehen in klaenge/r_musik.py, in derselben Reihenfolge wie LIEDER in laeufer.js
const PI = Math.PI, klemme = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), weich = (a, b, x) => { const t = klemme((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const misch = (a, b, t) => a.map((q, i) => q + (b[i] - q) * t), gegen = ([x, y, z, k]) => [x, -y, -z, k];      // gegen: derselbe Arm auf der anderen Seite
const hin = (b, hart = .55) => { const c = Math.cos(b * PI); return Math.sign(c) * Math.abs(c) ** hart; };      // mit Ruck hin und her: 1 auf den geraden Schlägen, -1 auf den ungeraden
const unten = b => Math.abs(Math.cos(b * PI)), beide = (p, l, r = l) => { p.armL = l; p.armR = gegen(r); };
// Schiebt die Hüfte zur Seite, Füße und Schultern bleiben fast, wo sie sind. spreiz: so breit steht er
export const huefte = (p, x, spreiz = 0) => { p.ort[0] += x; p.beinL[2] += spreiz - x / 11; p.beinR[2] += -spreiz - x / 11; p.rumpf[2] += x * .075; p.kopf[2] -= x * .05; };

const TAENZE = [
  [ // Klotz-Lied: Floss, Fäuste hoch, Floss, Sprung mit Drehung
    floss,
    (p, b) => { const s = hin(b), hoch = [-.3, .5, 2.8, .2], tief = [-.55, .5, .5, 1.95]; beide(p, misch(tief, hoch, klemme(s)), misch(tief, hoch, klemme(-s))); p.rumpf = [0, -.35 * s, -.06 * s]; p.kopf = [-.18, .3 * s, 0]; huefte(p, 2.2 * s, .1); },
    floss,
    (p, b, u) => {
      const ab = weich(1.45, 1.8, u) * weich(3.05, 2.75, u), flug = klemme((u - 1.55) / 1.4), tief = weich(.2, 1.3, u) * weich(1.75, 1.5, u), da = weich(2.75, 3.15, u);
      p.ort[1] += 9 * 4 * flug * (1 - flug); p.dreh = [2 * PI * weich(1.5, 2.9, u)]; p.hock = [.75 * tief + .35 * Math.sin(klemme((u - 2.95) / .6) * PI)];
      beide(p, misch(misch([.3, 0, .3, .5], [.95, 0, .35, .5], tief), [-.2, .5, 2.55, .25], ab + da - ab * da)); p.beinL[3] += 1.1 * ab; p.beinR[3] += 1.3 * ab; p.beinL[2] += .12 * (ab + da); p.beinR[2] -= .12 * (ab + da); p.kopf = [-.2 * da, 0, 0]; p.cape = [.25 + .9 * ab];
    }
  ],
  [ // Disko: zeigen, Arme rollen, andere Seite, drehen und Schluss mit dem Finger oben
    (p, b) => zeigen(p, b, 1),
    (p, b) => { const w = b * 2 * PI, s = Math.sin(b * PI / 2); beide(p, [-.8 + .42 * Math.sin(w), -1.2, .3, 1.45 + .3 * Math.cos(w)], [-.8 - .42 * Math.sin(w), -1.2, .3, 1.45 - .3 * Math.cos(w)]); p.rumpf = [.16, .4 * s, -.12 * s]; p.kopf = [-.05, -.2 * s, .12 * s]; huefte(p, 2.6 * s, .14); },
    (p, b) => zeigen(p, b, -1),
    (p, b, u) => {
      const d = weich(.1, 2.1, u), da = weich(2, 2.45, u), weit = weich(0, .5, u) * (1 - da); p.dreh = [-4 * PI * d]; p.hock = [.12 + .3 * da * (1 - weich(2.5, 3.4, u))];
      p.armL = misch([-.25, -1.5, .66, 1.55], [-.1, 0, 1.3, .25], weit); p.armR = misch(misch([-.3, 0, -.4, .6], [-.1, 0, -1.3, .25], weit), [-.3, 0, -2.6, .03], da); p.rumpf[2] = .3 * da; p.kopf = [-.2 * da, .25 * da, 0]; huefte(p, -2.6 * da, .1 + .1 * da); p.cape = [.25 + .9 * weit];
    }
  ],
  [ // Phonk: Kopfnicken im tiefen Stand, Griddy, Moonwalk, Arme verschränkt
    (p, b) => { const d = unten(b) ** 1.6, s = hin(b / 2, .8); p.hock = [.3 + .28 * d]; p.rumpf = [.05 + .5 * d, .14 * s, .05 * s]; p.kopf = [-.1 + .5 * d, 0, .1 * s]; beide(p, [.35 - .75 * d, -.5, .5, .9 + .5 * d]); huefte(p, 0, .26); },
    (p, b, u) => { // Griddy: Fersen abwechselnd nach vorn, Arme schwingen, am Ende die Brille
      const s = hin(b), brille = weich(2.6, 2.95, u), a = klemme(s), c = klemme(-s); p.hock = [.1 + .12 * unten(b + .5)]; p.dreh = [.55 * weich(0, .4, u) * weich(4, 3.6, u)];
      p.beinL[0] -= .62 * a; p.beinL[3] += .45 * (1 - a) * unten(b + .5); p.beinR[0] -= .62 * c; p.beinR[3] += .45 * (1 - c) * unten(b + .5); p.ort[1] += .9 * unten(b + .5);
      beide(p, misch([.15 + .75 * s, 0, .22, .7], [-1.25, -.72, .5, 2.15], brille), misch([.15 - .75 * s, 0, .22, .7], [-1.25, -.72, .5, 2.15], brille)); p.rumpf = [.12, .18 * s, 0]; p.kopf = [-.06, -.15 * s, .1 * s];
    },
    (p, b, u) => { // Moonwalk: schaut zur Seite und gleitet rückwärts
      const da = weich(0, .5, u) * weich(4, 3.5, u), s = Math.sin(b * PI), c = Math.cos(b * PI); p.dreh = [-1.25 * da]; p.ort[2] += (5.5 - 2.75 * u) * da; p.hock = [.1];
      p.beinL[0] += .5 * s * da; p.beinR[0] -= .5 * s * da; p.beinL[3] += (.15 + .95 * klemme(c)) * da; p.beinR[3] += (.15 + .95 * klemme(-c)) * da; p.rumpf = [.2 * da, 0, 0]; p.kopf = [.12 * da, .25 * da, 0];
      beide(p, [-.5 * s * da + .1, 0, .12, .6], [.5 * s * da + .1, 0, .12, .6]); p.cape = [.2 + .2 * da];
    },
    (p, b, u) => { // verschränkt die Arme und nickt, zeigt zum Schluss auf den Betrachter
      const d = unten(b) ** 1.5, zeigt = weich(2.7, 2.95, u); p.hock = [.1 + .14 * d]; p.rumpf = [-.1 + .06 * d, .1 * zeigt, .05 * hin(b / 2)]; p.kopf = [.02 + .3 * d * (1 - zeigt), 0, .1 * hin(b / 2) * (1 - zeigt)]; huefte(p, 0, .14);
      p.armL = [-.85, -1.2, .05, 1.65]; p.armR = misch([-.72, 1.2, -.05, 1.7], [-1.5, 0, .08, .05], zeigt); if (zeigt) p.armL = misch(p.armL, [-.1, -1.5, .7, 1.55], zeigt);
    }
  ],
  [ // Insel: Hula nach links, nach rechts, Conga, Palme im Wind
    (p, b) => hula(p, b, 1),
    (p, b) => hula(p, b, -1),
    (p, b, u) => { // kleine Schritte, auf vier ein Bein zur Seite
      const s = hin(b), tritt = weich(2.6, 2.95, u) * weich(3.95, 3.5, u), d = unten(b + .5); p.hock = [.12 + .1 * unten(b)]; p.beinL[3] += .6 * d * klemme(-s + .2); p.beinR[3] += .6 * d * klemme(s + .2);
      p.beinR[2] -= .62 * tritt; beide(p, [-.55 - .2 * s, -.5, .25 + .9 * tritt, 1.5 - .9 * tritt], [-.55 + .2 * s, -.5, .25 + .9 * tritt, 1.5 - .9 * tritt]); p.rumpf = [.06, .22 * s, .12 * tritt - .05 * s]; p.kopf = [-.08, 0, .14 * s - .1 * tritt]; huefte(p, 2.2 * s * (1 - tritt) + 1.6 * tritt, .06);
    },
    (p, b, u) => { const s = Math.sin(b * PI / 2), q = Math.sin(b * PI / 2 - .7); beide(p, [-.15, 1.2, 2.75 - .5 * q, .5 - .35 * q], [-.15, 1.2, 2.75 + .5 * q, .5 + .35 * q]); p.rumpf = [-.06, 0, -.05 * s]; p.kopf = [-.16, 0, -.16 * q]; huefte(p, -2.8 * s, .12); p.hock = [.1 + .12 * unten(b)]; }
  ]
];
// Floss: Beide Arme schwingen auf dieselbe Seite, einmal vor und einmal hinter dem Körper, die Hüfte geht dagegen
function floss(p, b){
  const s = hin(b, .5), vor = Math.floor((b + .5) / 2) % 2 ? .5 : -.5;
  p.armL = [-vor * klemme(-s), 0, .16 + .78 * s, .06]; p.armR = [vor * klemme(s), 0, -.16 + .78 * s, .06]; p.rumpf = [.04, -.12 * s, 0]; huefte(p, -3 * s, .05);
}
// Ein Finger schräg in den Himmel, dann quer nach unten. seite: 1 der rechte Arm, -1 der linke
function zeigen(p, b, seite){
  const s = hin(b, .5) * .5 + .5, zeigt = misch([-.75, 0, .5, .1], [-.3, 0, -2.45, .04], s), stemmt = [-.05, -1.5, .7, 1.55];
  if (seite > 0){ p.armR = zeigt; p.armL = stemmt; } else { p.armL = gegen(zeigt); p.armR = gegen(stemmt); }
  p.rumpf = [.1 * (1 - s), seite * (.3 - .5 * s), seite * (s - .5) * .1]; p.kopf = [.15 - .35 * s, seite * (s - .5) * -.7, 0]; huefte(p, seite * (1 - 2 * s) * -2.8, .14); p[seite > 0 ? "beinL" : "beinR"][3] += .45 * s;
}
// Beide Arme zu einer Seite, die Hände schlagen Wellen, die Hüfte kreist
function hula(p, b, seite){
  const s = Math.sin(b * PI), q = Math.sin(b * PI - 1), lang = [-.35, 0, 1.45 + .14 * s, .15 + .3 * q], quer = [-1.05, -1.1, .25 + .1 * s, .75 - .3 * q];
  if (seite > 0){ p.armL = lang; p.armR = gegen(quer); } else { p.armR = gegen(lang); p.armL = quer; }
  p.ort[2] += 1.1 * Math.cos(b * PI); p.rumpf = [.02, seite * .22, .06 * s]; p.kopf = [-.04, seite * .35, 0]; huefte(p, 3.3 * s, .07); p.hock = [.12 + .08 * unten(b)];
}
// p: die Haltung, b: der wievielte Schlag es ist. neu und hocke kommen aus gestalt.js
export function tanze(p, b, lied, neu, hocke){
  const figuren = TAENZE[lied % 4], nr = Math.floor(b / 4), u = b - nr * 4, male = (i, u) => { const q = { ...neu(), hock: [.14 + .2 * unten(b)] }; figuren[(i % 4 + 4) % 4](q, b, u); return q; };
  const a = male(nr, u), t = weich(3.62, 4, u), c = t > 0 && male(nr + 1, 0);      // kurz vor dem Ende geht es weich in die nächste Figur
  for (const teil in p) p[teil] = c && teil !== "dreh" ? misch(a[teil], c[teil], t) : a[teil];
  hocke(p, a.hock[0] + (c ? (c.hock[0] - a.hock[0]) * t : 0), true);
}
