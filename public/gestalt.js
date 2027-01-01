// So sieht der Skin aus, während er etwas tut: Gelenke, Haltungen und was er in der Hand hält. Was er tut, steht in laeufer.js.
// Knie und Ellenbogen biegen sich wirklich, und zwischen zwei Haltungen geht es weich über.
import { welt, ruhig, kisten, spalte } from "/leben.js";
import { maleFluegel } from "/figur.js";
import { baueRuestung, verzaubert, uhr } from "/ruestung.js";
import { neuePuppe, schlackere, STEHT_AUF } from "/puppe.js";
import { tanze, huefte } from "/tanz.js";
import { hammer, HAMMER_GRIFF, ausBild, SCHWERT_GRIFF, netherit, totem, TOTEM_GRIFF, bett, decke, huegel, lagerfeuer, flamme, BETT, WOLLE } from "/formen.js";

export const RAND = 2.1;                               // so viel größer als die Figur ist ihre Zeichenfläche, damit auch Flügel, Schwert und Bett hineinpassen
const EIN = 48.73 * Math.tan(Math.PI * 25 / 180) * 2 / 2.62;      // so viele Pixel der Figur sind ein Block
const PI = Math.PI, klemme = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), weich = (a, b, x) => { const t = klemme((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------- Haltungen ----------
// Alles sind Winkel im Bogenmaß. Arme: [nach vorn (minus), um sich selbst, zur Seite, Ellenbogen], Beine genauso mit dem Knie. links ist vom Skin aus gesehen.
// ganz: der ganze Körper, ort: [zur Seite, hoch, nach vorn], griff: so ist der Gegenstand in der Hand geneigt, links: so hoch steht das Totem über der linken, fest: 1 = die Füße bleiben am Boden, sitz: so hoch ist die Hüfte mindestens
const neu = () => ({ ganz: [0, 0, 0], ort: [0, 0, 0], rumpf: [0, 0, 0], kopf: [0, 0, 0], armL: [0, 0, .06, .14], armR: [0, 0, -.06, .14], beinL: [0, 0, .02, .02], beinR: [0, 0, -.02, .02], griff: [0, 0], links: [0], fest: [1], sitz: [0], dreh: [0], cape: [.2] });
// Spielt eine Liste von Haltungen ab: [Sekunde, Haltung, flott]. Dazwischen geht es weich über, flott: mit Schwung wie bei einem Schlag
function folge(p, zeit, liste){
  let i = 0; while (i < liste.length - 1 && zeit >= liste[i + 1][0]) i++;
  const [a, von] = liste[i], [b, nach, flott] = liste[Math.min(i + 1, liste.length - 1)], roh = b > a ? klemme((zeit - a) / (b - a)) : 1, t = flott ? roh * roh : roh * roh * (3 - 2 * roh);
  for (const teil of new Set([...Object.keys(von), ...Object.keys(nach)])) p[teil] = p[teil].map((grund, k) => { const v = von[teil]?.[k] ?? grund, n = nach[teil]?.[k] ?? grund; return v + (n - v) * t; });
}
const hocke = (p, k, nurBeine) => {
  p.beinL[0] -= .95 * k; p.beinL[3] += 1.7 * k; p.beinR[0] -= .75 * k; p.beinR[3] += 1.6 * k; p.beinL[2] += .1 * k; p.beinR[2] -= .1 * k; p.ort[2] -= 2 * k;
  if (!nurBeine){ p.rumpf[0] += .5 * k; p.kopf[0] -= .28 * k; p.armL[0] -= .5 * k; p.armR[0] -= .5 * k; p.armL[3] += .7 * k; p.armR[3] += .7 * k; }
};
// Liegt im Bett auf dem Rücken. u: 0 steht noch, 1 liegt
const liege = (p, u) => { p.ganz[0] = -PI / 2 * u; p.ort[1] = -12.6 * u; p.ort[2] = -8 * u; p.kopf[0] = .32 * u; p.cape[0] *= 1 - u; p.armL[2] *= 1 - u; p.armR[2] *= 1 - u; };
// Ein Sprung auf der Stelle. u: von 0 bis 1, erst in die Knie, dann hoch, dann wieder in die Knie
const huepfe = (p, u, hoch) => { const unten = u < .22 ? Math.sin(u / .22 * PI) : u > .82 ? Math.sin((u - .82) / .18 * PI) * .7 : 0, luft = klemme((u - .18) / .66), h = 4 * luft * (1 - luft); hocke(p, unten * .55); p.ort[1] += hoch * h; p.beinL[3] += .9 * h; p.beinR[3] += .5 * h; p.beinL[0] -= .5 * h; p.beinR[0] -= .1 * h; return { unten, h }; };

export const RAKETE = .8;                              // so viele Sekunden dauert eine Rakete beim Feuerwerk
// c: t Uhrzeit in Sekunden, seit: so lange tut er das schon, rest: so lange noch, s: von 0 bis 1, ph: Schritt beim Laufen, w: die Figur, nr: bei jedem Mal eine andere Zahl
const HALTUNG = {
  steht(p, { t }){                                     // atmet, verlagert das Gewicht und sieht sich ein bisschen um
    const atem = Math.sin(t * 1.9), last = Math.sin(t * .43);
    p.rumpf = [.02 + atem * .015, Math.sin(t * .31) * .06, last * .03]; p.kopf = [Math.sin(t * .53) * .07 - .02, Math.sin(t * .7) * .24 + Math.sin(t * .31 + 2) * .22, -last * .04];
    p.armL = [atem * .03 + .03, 0, .08 + atem * .015, .22]; p.armR = [-atem * .03, 0, -.08 - atem * .015, .2]; p.beinL = [-.04 - last * .04, 0, .05, .05 + Math.max(0, last) * .12]; p.beinR = [.04 + last * .04, 0, -.05, .05 + Math.max(0, -last) * .12];
  },
  geht(p, { ph, ding }){
    const s = Math.sin(ph), c = Math.cos(ph), vorL = Math.max(0, -c), vorR = Math.max(0, c);
    p.beinL = [.52 * s - .3 * vorL, 0, .02, .12 + 1.05 * vorL * vorL + .12 * Math.max(0, s)]; p.beinR = [-.52 * s - .3 * vorR, 0, -.02, .12 + 1.05 * vorR * vorR + .12 * Math.max(0, -s)];
    p.armL = [-.62 * s + .06, 0, .07, .45 + .25 * Math.max(0, s)]; p.armR = ding ? [-.55, 0, -.05, .75] : [.62 * s + .06, 0, -.07, .45 + .25 * Math.max(0, -s)];
    p.rumpf = [.09, -.13 * s, .02 * c]; p.kopf = [-.05, .1 * s, 0]; p.cape = [.42 + .07 * Math.sin(ph * 2)];
  },
  // Absprung, Beine anziehen, zum Landen strecken. w.sprung: so weit ist er schon, von 0 bis 1
  springt(p, { w }){
    folge(p, w.schwebt ? w.sprung ?? .4 : klemme(.5 + w.vy / welt.block / 16), [[0, { rumpf: [.24, .2, 0], kopf: [-.2, -.1, 0], armL: [1.0, 0, .3, .5], armR: [-2.3, 0, -.25, .45], beinL: [-1.1, 0, .05, 1.3], beinR: [.5, 0, -.05, .2], fest: [0], cape: [.5] }],
      [.5, { rumpf: [.26, .08, 0], kopf: [-.12, 0, 0], armL: [-.2, 0, 1.0, .7], armR: [-.9, 0, -.95, .7], beinL: [-1.35, 0, .08, 1.7], beinR: [-.55, 0, -.08, 1.45], fest: [0], cape: [.9] }],
      [1, { rumpf: [.1, 0, 0], kopf: [.2, 0, 0], armL: [-.35, 0, 1.55, .35], armR: [-.35, 0, -1.55, .35], beinL: [-.5, 0, .1, .35], beinR: [-.12, 0, -.1, .25], fest: [0], cape: [1.3] }]]);
  },
  // rudert mit Armen und Beinen
  faellt(p, { t }){
    const a = t * 15; p.fest = [0]; p.armL = [Math.sin(a) * .9, 0, 2.1 + Math.cos(a) * .55, .5]; p.armR = [-Math.sin(a + .8) * .9, 0, -2.1 + Math.cos(a + .8) * .55, .5];
    p.beinL = [-.5 + Math.sin(a * .8) * .75, 0, .16, .8 - Math.cos(a * .8) * .6]; p.beinR = [-.5 - Math.sin(a * .8) * .75, 0, -.16, .8 + Math.cos(a * .8) * .6]; p.rumpf = [.2, Math.sin(a * .4) * .15, 0]; p.kopf = [.25, 0, Math.sin(a * .5) * .12]; p.cape = [1.7];
  },
  gehalten(p, { t }){                                  // hängt am Kragen und strampelt
    const a = t * 9; p.fest = [0]; p.armL = [-.5 + Math.sin(a) * .5, 0, 1.15 + Math.cos(a) * .3, .9]; p.armR = [-.5 - Math.sin(a + .6) * .5, 0, -1.15 + Math.cos(a + .6) * .3, .9];
    p.beinL = [-.55 + Math.sin(a) * .6, 0, .1, .95 - Math.cos(a) * .55]; p.beinR = [-.55 - Math.sin(a) * .6, 0, -.1, .95 + Math.cos(a) * .55]; p.rumpf = [.18, 0, Math.sin(a * .5) * .08]; p.kopf = [.2, Math.sin(t * 3) * .5, 0]; p.cape = [.5];
  },
  // Setzt sich in den Schneidersitz, klappt den Laptop auf und tippt. Zwischendurch denkt er nach
  laptop(p, { t, seit, rest }){
    const s = Math.min(weich(0, .5, seit), weich(0, .45, rest)), auf = Math.min(weich(.45, .85, seit), weich(.35, .75, rest)), denkt = weich(2.9, 3.15, seit) * weich(4, 3.8, seit), tippt = auf * (1 - denkt);
    schneidersitz(p, s);
    p.rumpf = [.26 * s - .1 * denkt * s, 0, .05 * denkt]; p.kopf = [.32 * auf - .3 * denkt, Math.sin(t * 1.7) * .1 * auf - .25 * denkt, .14 * denkt];
    p.armL = [-.5 * auf, -.3 * auf, .1, .14 + 1.0 * auf + Math.sin(t * 23) * .1 * tippt]; p.armR = [-.5 * auf - .55 * denkt, .3 * auf + .25 * denkt, -.1, .14 + 1.0 * auf + Math.sin(t * 19 + 1) * .1 * tippt + 1.05 * denkt];
  },
  // Ein kleiner Hüpfer, dann winkt er mit einer Hand oder groß mit beiden
  winken(p, { seit, rest, nr }){
    const auf = Math.min(weich(0, .26, seit), weich(0, .26, rest)), w = Math.sin(seit * 11.5), u = klemme(seit / .4), h = 4 * u * (1 - u), last = Math.sin(seit * 2.9) * auf;
    if (nr % 3){
      p.armR = [-.12 * auf, -1.57 * auf, -.06 - (2.0 + w * .2) * auf, .14 + (.75 + w * .6) * auf]; p.armL = [0, -1.5 * auf, .06 + .62 * auf, .14 + 1.45 * auf];
      p.rumpf = [-.05 * auf, .12 * auf, .07 * auf + w * .025]; p.kopf = [-.08 * auf, .1 * last, (-.1 - w * .06) * auf];
    } else {
      p.armR = [-.15 * auf, -1.1 * auf, -.06 - (2.25 + w * .42) * auf, .14 + .35 * auf]; p.armL = [-.15 * auf, 1.1 * auf, .06 + (2.25 + w * .42) * auf, .14 + .35 * auf];
      p.rumpf = [-.1 * auf, 0, 0]; p.kopf = [-.14 * auf, 0, .08 * last]; p.ort[1] += Math.abs(Math.sin(seit * 5.75)) * 1.6 * auf * klemme((seit - .4) * 4); hocke(p, .12 * (1 - Math.abs(Math.sin(seit * 5.75))) * auf, true);
    }
    p.beinL[3] += .5 * h; p.beinR[3] += .8 * h; p.ort[1] += 4 * h; huefte(p, 1.3 * last, .06 * auf); p.cape = [.2 + .5 * h];
  },
  ducken(p, { seit }){ const u = seit / .45 % 1; hocke(p, 1.05 * weich(.04, .2, u) * weich(.78, .6, u)); p.armL[0] += .25 * weich(.2, .6, u); p.armR[0] += .25 * weich(.2, .6, u); },      // schnell runter, kurz halten, schnell hoch
  duckt(p, { seit }){ hocke(p, .9); p.armL[0] = .7; p.armR[0] = .7; },
  huepfen(p, { seit }){                                // wie ein Hampelmann
    const { unten, h } = huepfe(p, seit / .533 % 1, 9), dreh = Math.floor(seit / .533) % 2 ? .3 : -.3;
    p.armL = [.7 * unten - .25 * h, .9 * h, .2 + 2.35 * h, .5 - .25 * h]; p.armR = [.7 * unten - .25 * h, -.9 * h, -.2 - 2.35 * h, .5 - .25 * h]; p.beinL[2] += .34 * h; p.beinR[2] -= .34 * h; p.rumpf[1] = dreh * h; p.kopf[0] -= .18 * h; p.kopf[1] = -dreh * h; p.cape = [.2 + 1.1 * h];
  },
  // Springt hoch und reißt die Fäuste in die Luft, beim zweiten Mal dreht er sich dabei einmal um sich selbst
  jubeln(p, { seit, w }){
    const u = seit / .65 % 1, { unten, h } = huepfe(p, u, 7.5), zwei = w.dauer > 1.2 && w.dauer < 1.4 && seit >= .65, s = Math.sin(seit * 21) * .1, rauf = klemme(h * 1.5);
    p.armL = [-.2 + .5 * unten, 1.0 * rauf, .35 + 2.25 * rauf + s, 1.5 - 1.2 * rauf]; p.armR = [-.2 + .5 * unten, -1.0 * rauf, -.35 - 2.25 * rauf + s, 1.5 - 1.2 * rauf];
    if (zwei){ p.dreh = [2 * PI * weich(.16, .86, u)]; const an = weich(0, .2, u) * weich(1, .84, u); p.armL = [-.5 * h, -1.2 * an, .35 + .15 * an + .3 * h, 1.5]; }
    p.beinL[2] += .16 * h; p.beinR[2] -= .16 * h; p.kopf = [-.3 * rauf + .15 * unten, 0, Math.sin(seit * 9.6) * .08]; p.rumpf[0] -= .16 * rauf; p.cape = [.25 + .9 * h];
  },
  umsehen(p, { seit, rest }){                          // die Hand über den Augen, schaut erst zur einen und dann zur anderen Seite
    const auf = Math.min(weich(0, .25, seit), weich(0, .25, rest)), halt = x => { const q = klemme(1.7 * Math.sin(x), -1, 1); return q * (1.5 - .5 * q * q); }, x = seit * 2.62, y = halt(x - .25), k = halt(x);
    p.armR = [-2.0 * auf, .9 * auf, -.06 - .1 * auf, .14 + 1.1 * auf]; p.armL = [.15 * auf, 0, .1 + .22 * auf, .5]; p.rumpf = [.16 * auf, y * .5 * auf, 0]; p.kopf = [-.08 * auf, k * .55 * auf, y * .06 * auf]; hocke(p, .22 * auf); p.beinL[2] = .12; p.beinR[2] = -.12; huefte(p, 1.5 * y * auf);
  },
  tanzen(p, { seit, w }){ tanze(p, w.taktzahl ?? seit / .42, w.lied ?? 0, neu, hocke); },      // die Schritte stehen in tanz.js
  sitzen(p, { t, seit, rest, w }){
    const s = Math.min(weich(0, .45, seit), weich(0, .4, rest)), b = Math.sin(t * 2.6);
    if (w.auf){                                        // auf der Kante: Die Beine baumeln
      p.fest = [1 - s]; p.ort[1] = -9.6 * s; p.beinL = [-1.45 * s, 0, .12, (1.3 + b * .35) * s]; p.beinR = [-1.45 * s, 0, -.12, (1.3 - b * .35) * s]; p.rumpf = [-.14 * s, 0, 0]; p.armL = [.5 * s, 0, .3, .1]; p.armR = [.5 * s, 0, -.3, .1]; p.kopf = [.08, Math.sin(t * .9) * .45 * s, Math.sin(t * .6) * .08]; return;
    }
    p.sitz = [2]; p.beinL = [-2.1 * s, 0, .12, 1.85 * s]; p.beinR = [-1.9 * s, 0, -.12, 1.55 * s]; p.rumpf = [.12 * s, 0, 0]; p.kopf = [.12 * s, Math.sin(t * .8) * .16, 0];      // am Feuer: wärmt sich die Hände
    const reibt = Math.sin(t * .9) > .3 ? Math.sin(t * 13) * .12 : 0; p.armL = [-1.0 * s, -.35 * s, .06, .14 + (.5 + reibt) * s]; p.armR = [-1.0 * s, .35 * s, -.06, .14 + (.5 - reibt) * s];
  },
  verbeugen(p, { s }){                                 // holt weit aus, ein Fuß nach hinten, eine Hand vor den Bauch, die andere hinaus
    const tief = { rumpf: [1.0, 0, 0], kopf: [.35, 0, 0], beinL: [-.42, 0, .03, .5], beinR: [.12, 0, -.08, .55], ort: [0, 0, -3], armR: [-.75, .95, -.08, 1.6], armL: [.55, 0, 1.0, .3], cape: [.2] };
    folge(p, s * 2.2, [[0, {}], [.36, { rumpf: [-.16, .18, 0], kopf: [-.18, 0, 0], armR: [-.35, -.5, -2.15, .35], armL: [-.1, 0, .5, .4], beinL: [-.1, 0, .05, .1] }], [.84, tief], [1.1, { ...tief, rumpf: [1.1, 0, 0], armL: [.6, 0, 1.12, .2] }], [1.62, tief], [2.08, {}]]);
  },
  klatschen(p, { seit, rest }){
    const auf = Math.min(weich(0, .2, seit), weich(0, .2, rest)), s = Math.abs(Math.sin(seit * 10)) ** .8, wieg = Math.sin(seit * 5) * auf;      // bei s = 0 treffen sich die Hände
    p.armL = [(-1.12 - .12 * s) * auf, (-1.02 + 1.0 * s) * auf, .06 + (.05 + .34 * s) * auf, .14 + 1.15 * auf]; p.armR = [(-1.12 - .12 * s) * auf, (1.02 - 1.0 * s) * auf, -.06 - (.05 + .34 * s) * auf, .14 + 1.15 * auf];
    p.rumpf = [.1 * auf - .08 * s * auf, 0, wieg * .07]; p.kopf = [-.1 - s * .08, 0, wieg * .12]; hocke(p, (.06 + .16 * (1 - s)) * auf, true); huefte(p, 1.6 * wieg, .05 * auf);
  },
  // Drei Hiebe: von oben, von unten zurück und dann mit Anlauf senkrecht. Die Zeiten passen zu ZEITEN in laeufer.js
  schwert(p, { seit }){
    folge(p, seit, [[0, {}],
      [.26, { rumpf: [-.08, -.6, 0], armR: [-2.55, 0, -.55, 1.1], armL: [-.7, 0, .25, .8], beinL: [-.35, 0, .05, .3], beinR: [.3, 0, -.05, .2], kopf: [0, .45, 0] }],
      [.42, { rumpf: [.3, .6, 0], armR: [-.55, 0, .5, .15], armL: [.7, 0, .4, .5], beinL: [-.75, 0, .05, .85], beinR: [.55, 0, -.05, .25], kopf: [0, -.4, 0], griff: [.35, 0], ort: [0, 0, 2] }, 1],
      [.62, { rumpf: [.32, .75, 0], armR: [-.35, 0, .75, .25], armL: [.8, 0, .45, .5], beinL: [-.75, 0, .05, .85], beinR: [.55, 0, -.05, .25], kopf: [0, -.5, 0], griff: [.35, 0], ort: [0, 0, 2] }],
      [.82, { rumpf: [.25, .95, 0], armR: [-.6, 0, 1.0, .9], armL: [.4, 0, .4, .6], beinL: [-.6, 0, .05, .75], beinR: [.45, 0, -.05, .3], kopf: [0, -.65, 0], ort: [0, 0, 1] }],
      [.97, { rumpf: [.02, -.65, 0], armR: [-1.85, 0, -1.15, .1], armL: [-.4, 0, .5, .5], beinL: [-.5, 0, .05, .4], beinR: [.5, 0, -.05, .25], kopf: [0, .5, 0], griff: [-.3, 0], ort: [0, 0, 2] }, 1],
      [1.25, { rumpf: [-.05, -.5, 0], armR: [-2.2, 0, -.9, .5], armL: [-.8, 0, .3, .8], beinL: [-.6, 0, .05, 1.1], beinR: [-.35, 0, -.05, 1.0], kopf: [0, .35, 0] }],
      [1.48, { rumpf: [-.38, 0, 0], armR: [-3.0, .25, .06, 1.1], armL: [-3.0, -.25, -.06, 1.1], beinL: [-.9, 0, .06, 1.4], beinR: [-.2, 0, -.06, 1.3], kopf: [.2, 0, 0], ort: [0, 9, 0], fest: [0], cape: [.9] }],
      [1.64, { rumpf: [.75, 0, 0], armR: [-1.0, .3, .12, .1], armL: [-1.0, -.3, -.12, .1], beinL: [-1.15, 0, .06, 1.35], beinR: [.35, 0, -.06, .9], kopf: [-.45, 0, 0], griff: [.55, 0], ort: [0, 0, 0], cape: [.5] }, 1],
      [2.0, { rumpf: [.7, 0, 0], armR: [-.95, .3, .12, .15], armL: [-.95, -.3, -.12, .15], beinL: [-1.15, 0, .06, 1.35], beinR: [.35, 0, -.06, .9], kopf: [-.45, 0, 0], griff: [.6, 0] }],
      [2.4, { armR: [-.35, 0, -.1, .3] }]]);
  },
  // Schwingt den Hammer in den Himmel, bis der Blitz einschlägt
  hebt(p, { t, seit }){
    folge(p, seit, [[0, { armR: [-.2, 0, -.1, .3] }], [.3, { rumpf: [.25, -.4, 0], armR: [.55, 0, -.25, .3], armL: [-.4, 0, .2, .7], beinL: [-.4, 0, .1, .65], beinR: [-.1, 0, -.1, .55], griff: [.4, 0] }],
      [.62, { rumpf: [-.2, .12, .06], armR: [-3.0, 0, -.18, .05], armL: [.35, 0, .55, .5], beinL: [-.3, 0, .16, .25], beinR: [.25, 0, -.16, .1], kopf: [-.5, 0, 0], griff: [1.35, 0], cape: [.9] }, 1]]);
    const z = weich(.6, 1.1, seit) * .03; p.armR[2] += Math.sin(t * 41) * z; p.rumpf[2] += Math.sin(t * 37) * z * .4; p.cape[0] += Math.sin(t * 9) * .12;
  },
  geladen(p, { t, seit }){                             // voller Strom, er schwebt dabei ein Stück über dem Boden
    const h = weich(0, .35, seit); Object.assign(p, { ort: [0, (3 + Math.sin(t * 5) * .5) * h, 0], rumpf: [-.26, .12, .06 + Math.sin(t * 53) * .02], armR: [-3.02, 0, -.18 + Math.sin(t * 61) * .04, .05], armL: [.45 + Math.sin(t * 47) * .04, 0, 1.0, .35], beinL: [-.3 + .1 * h, 0, .18, .25 + .35 * h], beinR: [.25 * (1 - h) + .1 * h, 0, -.18, .1 + .6 * h], kopf: [-.55, 0, Math.sin(t * 43) * .03], griff: [1.35, 0], cape: [1.25 + Math.sin(t * 11) * .25] });
  },
  schmettert(p, { zeit }){                             // springt hoch und schlägt ihn in den Boden
    folge(p, zeit, [[0, { rumpf: [-.24, .12, 0], armR: [-3.0, 0, -.18, .05], griff: [1.35, 0], cape: [1.1] }],
      [.14, { rumpf: [.3, 0, 0], armR: [-2.8, .2, 0, .9], armL: [-2.6, -.3, 0, .9], beinL: [-.8, 0, .1, 1.5], beinR: [-.6, 0, -.1, 1.4], griff: [-.5, 0] }],
      [.38, { rumpf: [-.45, 0, 0], armR: [-3.05, .2, .05, .9], armL: [-3.0, -.25, -.05, .9], beinL: [-.7, 0, .1, 1.7], beinR: [-.2, 0, -.1, 1.5], kopf: [.3, 0, 0], ort: [0, 15, 0], fest: [0], griff: [-.2, 0], cape: [.4] }],
      [.54, { rumpf: [.95, 0, 0], armR: [-1.15, .25, .1, .05], armL: [-1.1, -.35, -.12, .1], beinL: [-1.5, 0, .1, 1.75], beinR: [.05, 0, -.1, 1.75], kopf: [-.6, 0, 0], griff: [-.04, 0], cape: [1.05] }, 1]]);
  },
  kniet(p, { seit, rest }){                            // bleibt so, der Kopf geht langsam hoch
    const s = weich(0, .35, rest); hocke(p, 0);
    Object.assign(p, { rumpf: [.95 * s, 0, 0], armR: [-1.15 * s, .25, .1, .05 + .3 * (1 - s)], armL: [-.2 - .5 * s, -.5, .2, .9 * s + .1], beinL: [-1.5 * s, 0, .1, 1.75 * s], beinR: [.05 * s, 0, -.1, 1.75 * s], kopf: [-.25 - .45 * weich(.2, .6, seit), 0, 0], griff: [-.04 * s, 0], cape: [.3 + .75 * weich(.6, 0, seit)] });
  },
  baut(p, { t }){ const s = Math.max(0, Math.sin(t * 17)); p.fest = [0]; p.armR = [-.35 - .55 * s, 0, 0, .35 + .5 * s]; p.armL = [-.2, 0, .55, .7]; p.rumpf = [.28, .15, 0]; p.kopf = [.55, 0, 0]; p.beinL = [-.55, 0, .06, .95]; p.beinR = [-.2, 0, -.06, .75]; p.cape = [.6]; },
  setzt(p, { rest }){                                  // geduckt an der Kante, dann schnellt der Arm nach vorn
    const s = rest > .4 ? 0 : Math.sin((1 - rest / .4) * PI); hocke(p, .55); p.rumpf[0] += .12 * s; p.rumpf[1] = .3 * s; p.kopf[0] = .4; p.armR = [-.55 - .75 * s, 0, -.02, 1.0 - .8 * s]; p.armL = [.2, 0, .3, .7];
  },
  bettet(p, { zeit }){                                 // stellt das Bett hin
    folge(p, zeit, [[0, {}], [.35, { rumpf: [-.12, -.45, 0], armR: [-2.2, 0, -.3, 1.2], armL: [-1.2, 0, .1, .8], kopf: [.1, .3, 0] }], [.55, { rumpf: [.5, .35, 0], armR: [-1.05, 0, .1, .1], armL: [-.7, 0, .1, .4], beinL: [-.75, 0, .05, .9], beinR: [.25, 0, -.05, .4], kopf: [0, -.2, 0] }, 1], [.8, { rumpf: [.45, .3, 0], armR: [-.95, 0, .1, .2], armL: [-.6, 0, .1, .5], beinL: [-.75, 0, .05, .9], beinR: [.25, 0, -.05, .4] }], [1.05, {}]]);
  },
  haemmert(p, { s }){ folge(p, s, [[0, { armR: [-1.5, 0, -.1, .5] }], [.45, { rumpf: [-.1, -.35, 0], armR: [-2.7, 0, -.25, 1.2], kopf: [-.1, .2, 0] }], [.7, { rumpf: [.2, .3, 0], armR: [-1.45, 0, .1, .15], kopf: [.1, -.2, 0], griff: [.2, 0] }, 1], [1, { rumpf: [.15, .2, 0], armR: [-1.5, 0, 0, .4] }]]); p.armL = [-.9, -.3, .1, .6]; p.beinL = [-.2, 0, .06, .3]; },
  pfeift(p, { seit, rest }){                           // Finger in den Mund, Luft holen, pfeifen
    const a = Math.min(weich(0, .14, seit), weich(0, .16, rest)), luft = weich(0, .1, seit) * weich(.26, .14, seit), blas = weich(.14, .28, seit) * weich(0, .2, rest), z = Math.sin(seit * 47) * .018 * blas;
    p.armR = [-1.15 * a, .75 * a, -.35 * a, .14 + 1.95 * a]; p.armL = [0, -1.5 * a, .6 * a, 1.45 * a]; p.kopf = [-.1 * a - .3 * luft + .05 * blas + z, 0, z]; p.rumpf = [-.06 * a - .22 * luft + .2 * blas, .15 * blas, 0]; hocke(p, .14 * blas, true);
  },
  zielt(p, { seit }){ const s = Math.sin(seit * 2 * PI / .35) * .5 + .5; p.rumpf = [.4, 0, 0]; p.kopf = [.45, 0, 0]; p.armR = [-.75, 0, -.1, .5]; p.armL = [.55 + .2 * s, 0, .5 + .15 * s, .4]; p.beinL = [-.35, 0, .05, .5]; p.beinR = [.12, 0, -.05, .15]; p.ort[2] = -1; hocke(p, .28 * s, true); },      // wippt an der Kante
  schoepft(p, { s }){ hocke(p, .8); p.kopf[0] = .35; const z = Math.sin(s * PI); p.armR = [-.35 - .8 * z, 0, .1, .15 + .7 * s]; p.rumpf[1] = .3 * z; p.rumpf[0] += .15; },
  wasser(p, { t }){ const f = Math.sin(t * 19) * .16; p.fest = [0]; p.armR = [-.95, 0, -.05, .25]; p.armL = [-.2, 0, 1.95 + f, .35]; p.kopf = [.5, 0, 0]; p.rumpf = [.22, .1, 0]; p.beinL = [-.75, 0, .12, 1.05 + f]; p.beinR = [.15, 0, -.12, .8 - f]; p.cape = [1.6 + f]; },
  wirft(p, { s }){
    folge(p, s, [[0, {}], [.55, { rumpf: [-.2, -.65, 0], armR: [-2.75, 0, -.5, 1.4], armL: [-1.35, 0, .1, .1], beinL: [-.45, 0, .05, .5], beinR: [.35, 0, -.05, .35], kopf: [-.1, .5, 0] }], [.75, { rumpf: [.3, .55, 0], armR: [-1.6, 0, 0, .05], armL: [.5, 0, .3, .6], beinL: [-.6, 0, .05, .65], beinR: [.45, 0, -.05, .3], kopf: [-.1, -.4, 0] }, 1], [1, { rumpf: [.42, .7, 0], armR: [-.5, 0, .4, .3], armL: [.6, 0, .3, .6], beinL: [-.6, 0, .05, .65], beinR: [.5, 0, -.05, .35], kopf: [-.2, -.5, 0] }]]);
  },
  holtaus(p, { s }){ folge(p, s, [[0, { armR: [-1.0, 0, -.1, .4] }], [.6, { rumpf: [-.2, -.5, 0], armR: [-2.8, 0, -.4, .9], armL: [-.9, 0, .2, .4], kopf: [-.1, .35, 0], beinL: [-.3, 0, .05, .3], beinR: [.3, 0, -.05, .3] }], [1, { rumpf: [.25, .4, 0], armR: [-1.2, 0, 0, .15], armL: [.3, 0, .3, .5], kopf: [-.1, -.3, 0], beinL: [-.5, 0, .05, .5], beinR: [.35, 0, -.05, .2] }, 1]]); },
  angelt(p, { t }){ p.armR = [-1.1, 0, 0, .3 + Math.sin(t * 3) * .04]; p.armL = [-.85, -.45, .05, .85]; p.rumpf = [.08, .12, 0]; p.kopf = [.06, 0, 0]; p.beinL = [-.3, 0, .06, .3]; p.beinR = [.18, 0, -.06, .1]; },
  holtein(p, { t }){ const z = Math.sin(t * 40) * .08; p.rumpf = [-.35 + z * .3, -.2, 0]; p.armR = [-1.6 + z, 0, -.1, .7]; p.armL = [-1.1, -.5, .05, 1.0 + Math.sin(t * 26) * .3]; p.kopf = [.1, .1, 0]; p.beinL = [-.7, 0, .06, .55]; p.beinR = [-.15, 0, -.06, .75]; p.ort[2] = -2; },
  schaut(p, { t, seit }){ const a = weich(0, .3, seit), last = Math.sin(seit * 1.7) * a; p.rumpf = [-.18 * a, .1 * last, 0]; p.kopf = [-.55 * a + .05 * Math.sin(t * 2.3), Math.sin(t * 1.3) * .14, .06 * last]; p.armR = [-2.35 * a, .8 * a, -.06 - .1 * a, .14 + 1.0 * a]; p.armL = [0, -1.5 * a, .06 + .62 * a, .2 + 1.35 * a]; p.beinL = [-.12, 0, .08, .15]; p.beinR = [.14, 0, -.08, .1]; huefte(p, 1.4 * last); },
  breitet(p, { seit }){                                // schlägt die Arme erst übereinander und dann mit Schwung auseinander
    const a = weich(.1, .32, seit), vor = weich(0, .12, seit) * (1 - a), nach = Math.max(0, seit - .3), f = Math.sin(nach * 17) * Math.exp(-nach * 7) * .3;
    p.rumpf = [.3 * vor - .2 * a, 0, 0]; p.kopf = [.2 * vor - .2 * a, 0, 0]; hocke(p, .45 * vor + .1 * a, true); p.cape = [.2 + .8 * a * Math.exp(-nach * 3)];
    p.armL = [-1.0 * vor + .35 * a, -1.0 * vor, .06 + 1.2 * a + f, .2 + 1.0 * vor]; p.armR = [-1.0 * vor + .35 * a, 1.0 * vor, -.06 - 1.2 * a - f, .2 + 1.0 * vor];
  },
  zuendet(p, { t, seit }){ const k = weich(0, .4, seit), z = Math.sin(t * 52) * .025 * k; hocke(p, .6 + .4 * k); p.armR = [-2.5 + z, 0, -.1, .25]; p.armL = [.75 + .3 * k, 0, .4, .3]; p.kopf = [-.55, 0, z]; p.rumpf[2] = z; },      // geht immer tiefer und zittert mit der Rakete
  fliegt(p, { t, ding }){                              // liegt in der Luft und schaut nach vorn
    const f = Math.sin(t * 13) * .05; p.fest = [0]; p.kopf = [-.95, 0, 0]; p.rumpf = [-.1, 0, 0]; p.armL = [.22, 0, .28 + f, .1]; p.armR = ding ? [-2.75, 0, .05, .1] : [.22, 0, -.28 + f, .1]; p.beinL = [.1 + f, 0, .06, .16 - f]; p.beinR = [-.02 - f, 0, -.06, .1 + f]; p.cape = [.12];
  },
  stuerzt(p, { t, w }){                                // beide Hände am Hammer, weit ausholen und zuschlagen
    const s = w.schlag || 0, z = Math.sin(t * 50) * .03 * (1 - s), k = s * s; p.fest = [0];
    p.rumpf = [-.42 + 1.35 * k, 0, 0]; p.kopf = [-.5 - .2 * k, 0, 0]; p.armR = [-2.95 + 1.9 * k + z, .2, .05, .95 - .9 * k]; p.armL = [-2.9 + 1.85 * k + z, -.3, -.05, .95 - .85 * k]; p.beinL = [-.9 + .5 * k, 0, .1, 1.6 - 1.1 * k]; p.beinR = [-.3 + .5 * k, 0, -.1, 1.4 - .9 * k]; p.griff = [-.2 + .8 * k, 0]; p.cape = [.25];
  },
  graebt(p, { t, w }){
    const u = t / .37 % 1, auf = u < .55 ? weich(0, .55, u) : 1 - ((u - .55) / .45) ** 2, tief = klemme(w.tiefer ?? 0, -1, 1);
    p.rumpf = [.42 + .12 * tief - .42 * auf, .18 - .5 * auf, 0]; p.kopf = [.1 + .2 * tief, .3 * auf - .1, 0]; p.armR = [-.85 + .35 * tief - 1.55 * auf, 0, -.05, .2 + .95 * auf]; p.armL = [-.9 + .35 * tief - 1.15 * auf, -.45, 0, .35 + .7 * auf]; p.beinL = [-.5, 0, .06, .6]; p.beinR = [.32, 0, -.06, .3]; p.griff = [.25 - .35 * auf, 0];
  },
  // Drei Raketen: bücken, mit Schwung in die Luft werfen, hinterhersehen. Bei jeder neuen RAKETE ist die letzte gerade weg
  feuerwerk(p, { seit }){
    const weg = { rumpf: [-.3, .25, 0], kopf: [-.55, -.2, 0], armR: [-2.95, 0, -.12, .02], armL: [.5, 0, .55, .3], beinL: [-.15, 0, .1, .1], beinR: [.2, 0, -.1, .05], ort: [0, 5, 0], cape: [.9] }, u = seit / RAKETE;
    folge(p, u % 1, [[0, u < 1 ? {} : weg], [.14, u < 1 ? {} : { ...weg, ort: [0, 0, 0], beinL: [-.45, 0, .1, .8], beinR: [-.2, 0, -.1, .7], cape: [.4] }], [.36, u < 1 ? { kopf: [.3, 0, 0], armR: [-.9, .3, 0, 1.3] } : { rumpf: [-.14, .1, 0], kopf: [-.6, 0, 0], armR: [-2.2, 0, -.4, .6], armL: [.1, 0, .25, .4] }],
      [.82, { rumpf: [.55, -.5, 0], kopf: [-.25, .35, 0], armR: [.55, 0, -.3, .35], armL: [-.9, 0, .2, .6], beinL: [-1.05, 0, .1, 1.75], beinR: [-.75, 0, -.1, 1.6], ort: [0, 0, -2] }], [1, weg, 1]]);
  },
  salto(p, { w }){                                     // strecken, einrollen, zum Landen wieder auf
    const rolle = { rumpf: [.55, 0, 0], kopf: [.45, 0, 0], armL: [-1.15, -.3, .1, 1.1], armR: [-1.15, .3, -.1, 1.1], beinL: [-1.9, 0, .1, 2.0], beinR: [-1.8, 0, -.1, 1.9], fest: [0], cape: [1.1] };
    folge(p, w.sprung ?? .5, [[0, { rumpf: [-.2, 0, 0], kopf: [-.2, 0, 0], armL: [-2.8, 0, .2, .2], armR: [-2.8, 0, -.2, .2], beinL: [.15, 0, .05, .1], beinR: [-.1, 0, -.05, .2], fest: [0], cape: [.3] }], [.3, rolle], [.68, rolle], [.95, { rumpf: [.1, 0, 0], kopf: [.1, 0, 0], armL: [-.4, 0, 1.3, .3], armR: [-.4, 0, -1.3, .3], beinL: [-.5, 0, .1, .5], beinR: [-.3, 0, -.1, .4], fest: [0], cape: [1.2] }]]);
  },
  // Hält den Apfel hin. Bei jedem Biss (alle .7 Sekunden) ruckt die Hand, mit der anderen streichelt er
  fuettert(p, { t, seit, rest }){
    const a = Math.min(weich(0, .3, seit), weich(0, .3, rest)), biss = seit > .6 && rest > .5 ? Math.exp(-((seit / .7 % 1) * 7)) * Math.sin(seit / .7 % 1 * 30) : 0, streichelt = weich(1.0, 1.35, seit) * weich(.35, .7, rest), lockt = weich(.1, .3, seit) * (1 - streichelt), z = Math.sin(t * 6.5);
    hocke(p, .72 * a); p.armR = [-1.15 * a + .22 * biss, 0, .04, .14 + .12 * a + .2 * Math.max(0, biss)]; p.armL = [(-.75 - .62 * streichelt) * a, -.35 * lockt * a, .1 - .12 * streichelt, .14 + (.85 + .28 * z * lockt) * a - (.72 - .2 * z) * streichelt];
    p.rumpf[1] = (.25 - .5 * streichelt) * a; p.rumpf[0] += .06 * z * streichelt; p.kopf = [-.05 + .08 * biss, .12 * streichelt, (Math.sin(t * 2.2) * .12 + .1 * streichelt) * a];
  },
  // ---------- Schlafen ----------
  gaehnt(p, { seit, s }){                              // Hand vor den Mund, der andere Arm reckt sich hoch. Danach schüttelt er den Kopf
    const a = weich(0, .42, seit) * weich(.8, .62, s), z = Math.sin(seit * 15) * .03 * a, wach = weich(.68, .76, s) * weich(1, .9, s);
    p.armL = [-.2 * a + .1 * wach, 1.35 * a, .06 + 2.8 * a + z, .14 + .3 * a]; p.armR = [-1.15 * a, .75 * a, -.06 - .3 * a, .14 + 1.95 * a]; p.rumpf = [-.24 * a + .14 * wach, .12 * a, -.1 * a]; p.kopf = [-.42 * a + .18 * wach, Math.sin(seit * 31) * .3 * wach, .1 * a];
    p.beinL = [-.05, 0, .06, .05 + .12 * wach]; p.beinR = [.05, 0, -.06, .05 + .12 * wach]; huefte(p, 1.2 * a);
  },
  insbett(p, { w }){ const u = w.lage || 0, m = Math.sin(u * PI); liege(p, u); p.beinL[0] = -.7 * m; p.beinR[0] = -.5 * m; p.beinL[3] = 1.0 * m; p.beinR[3] = .8 * m; p.armL = [-.3 * m, 0, .06 + 1.4 * m, .3]; p.armR = [-.3 * m, 0, -.06 - 1.4 * m, .3]; p.rumpf[0] = .35 * m; },
  schlaeft(p, { t, seit, w }){                         // auf dem Rücken, den Kopf zum Betrachter gedreht. Ab und zu dreht er ihn weg
    liege(p, 1); const atem = Math.sin(t * 1.85), um = weich(-.1, .1, Math.sin(seit * .21 + .9)), nach = w.bett?.kopf < 0 ? -1 : 1;
    p.kopf = [.3 + atem * .02, nach * (.95 * um - .35 * (1 - um)), 0]; p.ort[1] += atem * .12; p.armL = [0, 0, 0, .1]; p.armR = [0, 0, 0, .1]; p.beinL = p.beinR = [0, 0, 0, 0];
  },
  wacht(p, { seit, rest }){                            // setzt sich auf, reibt sich die Augen und reckt sich
    liege(p, 1); const auf = weich(0, .4, seit), reibt = auf * weich(.95, .7, seit), reckt = weich(.8, 1.05, seit) * weich(0, .25, rest), z = Math.sin(seit * 24) * .12 * reibt;
    p.rumpf = [1.3 * auf - .15 * reckt, 0, 0]; p.kopf = [.32 - .1 * auf - .55 * reckt, 0, .08 * reckt]; p.beinL = [-.06, 0, .03, .1]; p.beinR = [-.06, 0, -.03, .1];
    p.armR = [-1.15 * reibt - .2 * reckt, .75 * reibt - 1.3 * reckt, -2.6 * reckt - .1, .14 + (1.95 + z) * reibt + .7 * reckt]; p.armL = [-.1 * reibt - .2 * reckt, 1.3 * reckt, 2.45 * reckt + .1, .14 + .9 * reckt];
  },
  platt(p, { t }){ p.fest = [0]; p.armL = [-.3, 0, 1.5, .4]; p.armR = [.2, 0, -1.7, .5]; p.beinL = [-.2, 0, .35, .5 + Math.max(0, Math.sin(t * 7)) * .3]; p.beinR = [.15, 0, -.3, .3]; p.kopf = [0, .5, .1]; p.cape = [.1]; }
};
HALTUNG.ausbett = HALTUNG.insbett;
function schneidersitz(p, s){ p.sitz = [2]; p.beinL = [-1.4 * s, .95 * s, .45 * s, 2.0 * s]; p.beinR = [-1.4 * s, -.95 * s, -.45 * s, 2.0 * s]; }

// Hat er seine Waffe in der Hand (w.waffe), zeigt die Klinge schräg nach vorn oben, im Flug nach vorn. OHNE: Dafür braucht er die Hand
function mitWaffe(p, tut, ph){
  if (tut === "steht"){ p.armR = [p.armR[0] - .28, -.55, p.armR[2] - .08, .5]; p.griff = [.05, 0]; }      // etwas nach außen, sonst ist sie vor dem Gesicht
  if (tut === "geht"){ p.armR = [-.42 + .16 * Math.sin(ph), 0, -.08, .72]; p.griff = [.42, 0]; }
  if (tut === "fliegt") p.griff = [1.25, 0];
}
const OHNE = new Set(["laptop", "liest", "winken", "klatschen", "pfeift", "tanzen", "umsehen", "schaut", "sitzen", "verbeugen", "gaehnt", "insbett", "schlaeft", "wacht", "ausbett", "bettet", "setzt", "wirft"]);
// Mit dem Totem in der linken Hand (w.links) hält er sie vor sich und schlägt nur mit rechts zu. Je Haltung: So viel geht der Arm noch mit. Was fehlt, bleibt, wie es ist
const HAELT = { steht: 0, geht: .2, springt: .25, fliegt: 0, winken: 0, pfeift: 0, umsehen: 0, schaut: 0, zielt: 0, schoepft: 0, setzt: 0, baut: 0, fuettert: 0, zuendet: 0, holtaus: 0, haemmert: 0, graebt: .2, schwert: .3, hebt: .3, geladen: .3, schmettert: .1, kniet: 0, stuerzt: .1 };
function mitTotem(p, tut){
  const rest = HAELT[tut], hinten = tut === "schmettert" || tut === "kniet" || tut === "stuerzt" ? weich(.1, .9, p.rumpf[0]) : 0;      // nach dem Schlag streckt er sie nach hinten oben
  const arm = tut === "geht" ? [-.3, -.2, 0, 1.1] : tut === "fliegt" ? [-1.45, 0, .2, .1] : [-.62, -.1, .12, 1.0].map((q, i) => q + ([1.7, 0, .35, .15][i] - q) * hinten);
  if (rest !== undefined) p.armL = arm.map((q, i) => q + (p.armL[i] - q) * rest);
  p.links = [tut === "geht" ? -3.6 : tut === "fliegt" ? -7 : 0];      // steht auf der Faust, beim Laufen in der Mitte gepackt, im Flug hängt es unter ihm
}
const OHNE_LINKS = new Set(["laptop", "liest", "klatschen", "angelt", "holtein", "bettet", "insbett", "schlaeft", "wacht", "ausbett"]);
// Wie weit er sich dabei zur Seite dreht. VORNE: Dann schaut er den Besucher an
const SEITLICH = { geht: 1.15, springt: 1.1, fuettert: 1.15, wirft: 1.05, wasser: .8, zielt: 1.0, schoepft: .9, laptop: .75, sitzen: .75, schwert: .95, verbeugen: .7, baut: .7, setzt: 1.05, bettet: 1.0, haemmert: .8, duckt: 1.1, salto: 1.15, breitet: 2.5, zuendet: 1.3, fliegt: 1.9, stuerzt: 1.4, graebt: 1.0, holtaus: 1.15, angelt: 1.15, holtein: 1.15, schaut: .5, hebt: .5, geladen: .5, schmettert: .95, kniet: .95, umsehen: .25 };
const VORNE = new Set(["winken", "tanzen", "klatschen", "jubeln", "pfeift", "huepfen", "feuerwerk", "gaehnt"]);
const BETTZEUG = new Set(["insbett", "schlaeft", "wacht", "ausbett"]);
const FLOTT = { faellt: .1, gehalten: .1, stuerzt: .12, schmettert: .06, kniet: .05, salto: .1, geht: .14, insbett: .08, springt: .1, baut: .1 };      // so viele Sekunden dauert der Übergang, sonst .2

// ---------- Schwung ----------
// Wechselt er die Haltung, nimmt er seinen Schwung mit: Der Abstand zur neuen Haltung federt aus. Rumpf, Kopf und Arme schwingen dabei etwas über ihr Ziel hinaus.
// m.feder: je Teil und Zahl [Abstand, Tempo]. eile: wie schnell das geht
const DAEMPFT = { rumpf: .62, kopf: .55, armL: .58, armR: .58, cape: .5 };
function schwinge(m, p, dt, eile){
  if (m.neu){
    const alt = m.jetzt, davor = m.vorher ?? alt, d = Math.max(.004, m.dt || .016); m.neu = false; m.bis = 9 / eile; m.gedreht = alt.dreh[0] % (2 * PI); m.feder = {};
    for (const teil in p) if (teil !== "dreh") m.feder[teil] = p[teil].map((q, i) => [alt[teil][i] - q, klemme((alt[teil][i] - davor[teil][i]) / d, -14, 14)]);
  }
  if (!m.feder) return;
  const mal = Math.ceil(eile * dt / .25), h = dt / mal;
  for (const teil in m.feder){ const z = 2 * (DAEMPFT[teil] ?? 1) * eile; p[teil] = p[teil].map((q, i) => { const f = m.feder[teil][i]; for (let n = 0; n < mal; n++){ f[1] -= (eile * eile * f[0] + z * f[1]) * h; f[0] += f[1] * h; } return q + f[0]; }); }
  for (const teil of ["armL", "armR", "beinL", "beinR"]) p[teil][3] = Math.max(0, p[teil][3]);      // Knie und Ellenbogen gehen nicht nach hinten
  if ((m.bis -= dt) < 0) m.feder = null;
}
// Landet er, geben die Knie nach. runter: so viele Blöcke ist er in diesem Bild gefallen
function federe(m, p, dt, runter){
  const tempo = runter / Math.max(.004, dt), s = m.stauch;
  if (tempo > 30 || tempo < -30) m.faellt = 0;         // Enderperle
  else if (m.faellt > 3.5 && tempo > -2 && tempo < m.faellt * .3){ s[1] += Math.min(m.faellt, 13) * 1.7; m.faellt = 0; }
  else m.faellt = Math.max(tempo, m.faellt * Math.exp(-dt * 12));
  for (let n = 0, mal = Math.ceil(dt / .012); n < mal; n++){ s[1] -= (270 * s[0] + 19 * s[1]) * dt / mal; s[0] += s[1] * dt / mal; }
  if (s[0] < .01 || p.fest[0] < .5 || p.sitz[0] || p.beinL[3] + p.beinR[3] > 2.4) return p;
  const q = {}; for (const teil in p) q[teil] = [...p[teil]];
  hocke(q, Math.min(.8, s[0])); return q;
}

// ---------- Die Figur ----------
// Alles, was von Bild zu Bild bleibt, steht in merkt an der gemalten Figur. So kann ein Körper reihum für mehrere stehen: w.male(soldat).
// halb: eine Haltung davor, dann ist jedes Bild genau auf halbem Weg von dort (armee.js)
export const merkzettel = (blick = .4, mehr) => ({ blick, davor: "", beginn: 0, zuletzt: 0, jetzt: null, vorher: null, feder: null, halb: null, stauch: [0, 0], faellt: 0, hell: 0, auf: 0, spur: [], puppe: null, lose: 0, platz: [0, 0, 0], schaut: 0, ...mehr });
export function baueGestalt(w, figur){
  const spieler = figur.playerObject, koerper = figur.playerWrapper, buehne = figur.scene, { skin } = spieler, { head, leftArm, rightArm, leftLeg, rightLeg } = skin;
  figur.controls.enabled = false; figur.zoom = 35.38 / (48.73 * RAND - 4.5);
  // Die Bausteine kommen aus der Figur selbst, so braucht es keine zweite 3D-Bibliothek
  const muster = head.innerLayer, Netz = muster.constructor, Form = muster.geometry.constructor, Leer = Object.getPrototypeOf(Form), Werte = muster.geometry.attributes.position.constructor, Stoff = muster.material.constructor, Gruppe = koerper.constructor, Ort = koerper.position.constructor, haut = muster.material.map, Bild = haut.constructor;
  const Lampe = figur.cameraLight.constructor, lampe = (farbe, hell, x, y, z, ab = 0) => { const l = new Lampe(farbe, hell, 0, ab); l.position.set(x, y, z); buehne.add(l); return l; };
  figur.globalLight.intensity = 2.3; lampe("#fff6e6", 1.25, -45, 80, 95);      // von links oben kommt etwas mehr Licht
  const schein = lampe("#ffffff", 0, 0, 0, 0, 1);      // Feuer, Blitz und Hammer leuchten ihn an

  // Der Rumpf dreht sich um die Hüfte und nimmt Kopf, Arme und Cape mit
  const rumpf = new Gruppe(); rumpf.position.y = -12; skin.add(rumpf);
  for (const teil of [skin.body, head, leftArm, rightArm]){ rumpf.add(teil); teil.position.y += 12; }
  for (const teil of [spieler.cape, spieler.elytra]){ rumpf.add(teil); teil.position.y = 12; }
  for (const teil of [leftArm, rightArm, leftLeg, rightLeg]) teil.rotation.order = "XZY";

  // ---------- Biegsame Arme und Beine ----------
  // Ein Quader mit vielen Reihen. Im Bereich um das Gelenk wird er zu einem Bogen, darunter geht es gerade weiter
  const BOGEN = 2.3;
  function biegsam(netz, dazu){
    const alt = netz.geometry, { width, height, depth } = alt.parameters, form = new Form(width, height, depth, 1, 12, 1), { position, normal, uv } = form.attributes, ruhe = position.array.slice(), richtung = normal.array.slice(), stelle = uv.array.slice(), ecken = [0, 1, 2, 3, 4, 5].map(i => i < 2 || i > 3 ? 26 : 4);
    let k = null;
    netz.geometry = form;
    return {
      kleide(){ let i = 0; ecken.forEach((zahl, f) => { const e = j => [alt.attributes.uv.getX(f * 4 + j), alt.attributes.uv.getY(f * 4 + j)], [a, b, c, d] = [0, 1, 2, 3].map(e); for (let n = 0; n < zahl; n++, i++){ const u = stelle[i * 2], v = stelle[i * 2 + 1]; uv.setXY(i, ...[0, 1].map(q => (a[q] * (1 - u) + b[q] * u) * v + (c[q] * (1 - u) + d[q] * u) * (1 - v))); } }); uv.needsUpdate = true; k = null; },
      biege(neu){
        if (k !== null && Math.abs(neu - k) < .002) return;
        k = neu; const { x: sx, y: sy, z: sz } = netz.scale;
        for (let i = 0; i < position.count; i++){
          const x = ruhe[i * 3], y = ruhe[i * 3 + 1] * sy, z = ruhe[i * 3 + 2] * sz, nx = richtung[i * 3], ny = richtung[i * 3 + 1], nz = richtung[i * 3 + 2], [Y, Z, a] = bogen(y, k), s = Math.sin(a), c = Math.cos(a);
          position.setXYZ(i, x, (Y + z * s) / sy, (Z + z * c) / sz); normal.setXYZ(i, nx * sx, (ny * c + nz * s) * sy, (nz * c - ny * s) * sz);
        }
        position.needsUpdate = normal.needsUpdate = true;
      }
    };
  }
  function bogen(y, k){                                // die Mittellinie: [y, z, Winkel]
    const t = klemme((BOGEN - y) / (2 * BOGEN)), a = k * t, r = Math.abs(k) < .001 ? 0 : 2 * BOGEN / k, rest = Math.max(0, -BOGEN - y);
    return [(y >= BOGEN ? y : r ? BOGEN - r * Math.sin(a) : Math.max(y, -BOGEN)) - rest * Math.cos(a), (r ? r * (1 - Math.cos(a)) : 0) + rest * Math.sin(a), a];
  }
  const glieder = [[leftArm, 1], [rightArm, 1], [leftLeg, -1], [rightLeg, -1]].map(([teil, vor]) => { const netze = [teil.innerLayer, teil.outerLayer].map(biegsam); return { kleide: () => netze.forEach(n => n.kleide()), biege: k => netze.forEach(n => n.biege(k * vor)) }; });
  let schmal = null, ruestung = null;
  const handR = new Gruppe(), handL = new Gruppe(); rightArm.innerLayer.parent.add(handR); leftArm.innerLayer.parent.add(handL);

  // ---------- Dinge aus Klötzen ----------
  const LICHT = [.84, .9, 1, .68, .96, .82], SEITEN = [[0, 1], [0, -1], [1, -1], [1, 1], [2, 1], [2, -1]];      // rechts, links, oben, unten, vorne, hinten
  // lage: wohin eine Ecke kommt. nur: nur diese Klötze malen
  function netzAus(form, lage, stoff, nur){
    const ort = [], normale = [], farbe = [], index = [], da = q => form.has(q.join()), geo = new Leer();
    for (const [name, f] of form){
      if (nur && !nur.has(name)) continue;
      const m = name.split(",").map(Number), rgb = f.map(q => (q / 255) ** 2.2);
      SEITEN.forEach(([a, r], nr) => {
        const g = [...m]; g[a] += r; if (da(g)) return;
        const b = (a + 1) % 3, e = (a + 2) % 3, i = ort.length / 3, ecken = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => {
          const o = [...m], q = [...g], p = [...g], s = [...g]; if (r > 0) o[a]++; o[b] += u; o[e] += v; q[b] += u * 2 - 1; p[e] += v * 2 - 1; s[b] = q[b]; s[e] = p[e];
          const zu = da(q) && da(p) ? 3 : da(q) + da(p) + da(s); farbe.push(...rgb.map(c => c * LICHT[nr] * (1 - zu * .16)));      // in Ecken ist es dunkler
          return lage(...o);
        });
        const n = lage(...m.map((q, k) => k === a ? q + r : q)).map((q, k) => q - lage(...m)[k]), l = Math.hypot(...n), [p, q, s] = ecken, v = [0, 1, 2].map(k => q[k] - p[k]), z = [0, 1, 2].map(k => s[k] - p[k]);
        const vorn = (v[1] * z[2] - v[2] * z[1]) * n[0] + (v[2] * z[0] - v[0] * z[2]) * n[1] + (v[0] * z[1] - v[1] * z[0]) * n[2] > 0;
        for (const o of ecken){ ort.push(...o); normale.push(...n.map(k => k / l)); }
        index.push(...(vorn ? [i, i + 1, i + 2, i, i + 2, i + 3] : [i, i + 2, i + 1, i, i + 3, i + 2]));
      });
    }
    for (const [art, werte] of [["position", ort], ["normal", normale], ["color", farbe]]) geo.setAttribute(art, new Werte(werte, 3));
    geo.setIndex(index); return new Netz(geo, stoff);
  }
  const bunt = dazu => new Stoff({ vertexColors: true, ...dazu });
  // In der Hand zeigt ein Gegenstand nach vorn. dreh: so weit muss man das Bild dafür drehen
  const inHand = ([gx, gy], gross, dreh) => { const c = Math.cos(dreh), i = Math.sin(dreh); return (x, y, z) => { const a = (x - gx) * gross, b = (gy - y) * gross; return [(z - .5) * gross, a * i + b * c, a * c - b * i]; }; };
  const stehend = (gx, gy, gz, gross = 1) => (x, y, z) => [(x - gx) * gross, (gy - y) * gross, (z - gz) * gross];
  const klotz = (ziel, farbe, [b, h, t], [x, y, z], leuchtet) => { const m = new Netz(new Form(b, h, t), new Stoff({ color: farbe, ...(leuchtet && { emissive: leuchtet }) })); m.position.set(x, y, z); ziel.add(m); return m; };

  const dinge = {}, halte = (name, netz, dazu) => { netz.visible = false; handR.add(netz); return dinge[name] = Object.assign(netz, dazu); };
  const { form, licht } = hammer(), hammerLage = inHand(HAMMER_GRIFF, .52, -PI / 2), glut = new Stoff({ color: "#1c5f86", emissive: "#6fe0ff", emissiveIntensity: .9 });
  const keule = halte("hammer", netzAus(form, hammerLage, bunt({ metalness: .25, roughness: .55 })), { spitze: [0, 0, 11] }); keule.add(netzAus(form, hammerLage, glut, licht));
  const holz = halte("holz", klotz(handR, "#a27c4d", [5, 5, 5], [0, -1.5, 1.5])); klotz(holz, "#7d5c36", [5.1, .6, 5.1], [0, 0, 0]);
  const lies = async (url, nr, groesse) => { const b = new Image(); b.src = url; await b.decode(); const c = document.createElement("canvas").getContext("2d", { willReadFrequently: true }); c.canvas.width = c.canvas.height = groesse; c.drawImage(b, nr * groesse, 0, groesse, groesse, 0, 0, groesse, groesse); const d = c.getImageData(0, 0, groesse, groesse).data; return (x, y) => { const o = (y * groesse + x) * 4; return x >= 0 && y >= 0 && x < groesse && y < groesse && d[o + 3] > 60 ? [d[o], d[o + 1], d[o + 2]] : null; }; };
  let schmiede = () => {};                             // macht aus dem Schwert eins aus Netherit, erst wenn es jemand hat
  lies("/figuren/schwert.png", 0, 32).then(feld => {
    const schwert = (name, feld, stoff) => halte(name, netzAus(ausBild(feld, 32, 2, .5), inHand(SCHWERT_GRIFF, .5, -PI / 4), stoff), { spitze: [0, 0, 17] });
    schwert("schwert", feld, bunt({ metalness: .15, roughness: .45 })); schmiede = () => dinge.netherit ?? schwert("netherit", netherit(feld), verzaubert(bunt({ metalness: .2, roughness: .45 })));
  }).catch(console.warn);
  const schimmer = bunt({ emissive: "#7a2cff" });
  // aus gegenstaende.png: [Name, Nummer im Bild, Griff, Größe, Drehung, dick, bauchig]. aufrecht: bleibt gerade und zeigt zum Betrachter, egal wie der Arm steht
  [["apfel", 0, [8, 9], .62, 0, 4, 1.5], ["voll", 1, [8, 2], .58, 0, 5, 2], ["leer", 2, [8, 2], .58, 0, 5, 2], ["perle", 4, [8, 8], .42, 0, 4, 2], ["rakete", 5, [8.5, 12], .62, -PI / 2, 2, .5], ["hacke", 7, [4.5, 11.5], 1.0, -PI / 4, 1, 0], ["angel", 8, [3, 12], 1.05, -PI / 4, 1, 0]].forEach(([name, nr, griff, gross, dreh, dick, rund]) =>
    lies("/figuren/gegenstaende.png", nr, 16).then(feld => halte(name, netzAus(ausBild(feld, 16, dick, rund), dreh ? inHand(griff, gross, dreh) : stehend(griff[0], griff[1], .5, gross), name === "apfel" ? schimmer : bunt()), { aufrecht: !dreh, spitze: name === "angel" ? [0, 0, 15] : [0, 0, 8] })).catch(console.warn));

  // Der Laptop liegt auf den Knien. Der Deckel klappt um seine hintere Kante auf
  const laptop = klotz(skin, "#aab2c4", [10, .7, 6.4], [0, -9.5, 7]), scharnier = new Gruppe(); scharnier.position.set(0, .3, 3.1); laptop.add(scharnier);
  const deckel = klotz(scharnier, "#aab2c4", [10, 6.6, .5], [0, 3.3, .1]); klotz(laptop, "#2b303d", [8.6, .1, 3.2], [0, .4, .6]); klotz(laptop, "#8f98ac", [3, .1, 1.6], [0, .4, -2.1]);
  klotz(deckel, "#0f1a2b", [9, 5.6, .1], [0, 0, -.27], "#12304a"); klotz(deckel, "#eaf6ff", [1.6, 1.6, .1], [0, 0, .28], "#9fdcff");      // Bildschirm und das Zeichen hinten drauf
  const zeilen = [[-1.4, 1.7, 3.6], [-.4, .9, 4.6], [-1.8, .1, 2.6], [-.8, -.7, 4], [-1.6, -1.5, 3]].map(([x, y, b], i) => klotz(deckel, "#7fe3ff", [b, .45, .1], [-x - .8, y, -.35], ["#7fe3ff", "#8be0a4", "#ffd66b"][i % 3]));

  // ---------- Bett und Lagerfeuer ----------
  // Stehen im Bild der Figur, damit er wirklich darin liegen kann. w.bett = { x, y, kopf: -1 links oder 1 rechts, da, decke, drin }, w.feuer = { x, y, da }
  let liegt = null, brennt = null;
  const farbe = Object.values(WOLLE)[Math.floor(Math.random() * Object.keys(WOLLE).length)], flach = [[bett(), 0], [decke(farbe), 1]];
  const bettchen = halte("bettchen", new Gruppe(), { aufrecht: true }); for (const [teile, oben] of flach) bettchen.add(netzAus(teile, (x, y, z) => oben ? [(BETT.lang / 2 - x) * .24, 1 - y * .24, (z - 7.5) * .24 + 2] : [(x - BETT.lang / 2) * .24, 1 - y * .24, (z - 7.5) * .24 + 2], bunt()));
  // Die Schlafmaske, sonst schliefe er mit offenen Augen
  const maske = new Gruppe(); head.add(maske); maske.position.set(0, 2.95, 0);
  klotz(maske, "#4a3aa8", [9.5, 3.5, .5], [0, 0, 4.75]); klotz(maske, "#2f2473", [9.7, .9, 9.6], [0, .2, 0]);
  for (const x of [-2.2, 2.2]){ klotz(maske, "#f3efff", [2, .45, .1], [x, -.35, 5.03]); klotz(maske, "#f3efff", [.45, .45, .1], [x - 1.2, .1, 5.03]); klotz(maske, "#f3efff", [.45, .45, .1], [x + 1.2, .1, 5.03]); }
  function baueBett(){
    const g = new Gruppe(), mitte = BETT.lang / 2; g.add(netzAus(bett(), stehend(mitte, 9, 7.5), bunt()));
    const oben = new Gruppe(); oben.position.set(mitte, 9, 0); g.add(oben);
    const umgekehrt = (x, y, z) => [-x + .3, -y, z - 7.5]; oben.add(netzAus(decke(farbe), umgekehrt, bunt()));
    const berg = netzAus(huegel(farbe), umgekehrt, bunt()); oben.add(berg); buehne.add(g); return { g, oben, berg };
  }
  function baueFeuer(){
    const g = new Gruppe(); g.add(netzAus(lagerfeuer(), stehend(.5, 1, .5, .95), bunt()));
    const flammen = [0, 1].map(i => { const f = netzAus(flamme(i), stehend(.5, 1, .5, .9), new Stoff({ color: "#000000", emissive: i ? "#ffe98a" : "#ff8a2a", emissiveIntensity: i ? 1.5 : 1.2 })); f.position.y = 1; g.add(f); return f; });
    buehne.add(g); return { g, flammen };
  }
  const setzeHin = (g, { x, y, da }, tief) => { g.position.set((x - w.x) / welt.block * EIN, -16 - (y - w.y) / welt.block * EIN, tief); g.scale.setScalar(Math.max(.01, da)); };
  function zeigeRequisiten(t){
    const b = w.bett, f = w.feuer;
    if (liegt) liegt.g.visible = !!b;
    if (b){ liegt ??= baueBett(); setzeHin(liegt.g, b, -3); liegt.g.rotation.y = b.kopf < 0 ? 0 : PI; liegt.oben.scale.x = .3 + .7 * b.decke; liegt.berg.scale.y = Math.max(.01, b.drin * (1 + .055 * Math.sin(t * 1.85))); liegt.berg.visible = b.drin > .02; }
    if (f) brennt ??= baueFeuer();
    if (brennt){ brennt.g.visible = !!f; if (f){ setzeHin(brennt.g, f, 2); const still = ruhig.matches ? 0 : 1; brennt.flammen.forEach((n, i) => { n.scale.set(1 + Math.sin(t * 11 + i) * .1 * still, 1 + (Math.sin(t * 17 + i * 2) * .14 + Math.sin(t * 7.3) * .1) * still, 1); n.rotation.y = t * (i ? -1.6 : 1.1) * still; }); } }
  }

  function feuerplatz(){
    const B = welt.block, x = w.x + w.richtung * 1.15 * B, s = spalte(x), r = Math.round(w.y / B), frei = i => welt.fest(i, r) && !welt.fest(i, r - 1);
    return Math.abs(r * B - w.y) < 2 && frei(s) && frei(spalte(x + w.richtung * .4 * B)) && !kisten.some(k => k.r > x - .45 * B && k.l < x + .45 * B && k.u > w.y - .8 * B && k.o < w.y - 2) ? { x, y: w.y, da: .01 } : null;
  }

  // ---------- Das Totem ----------
  // Gibt es erst, wenn jemand eins hat. halter dreht sich gegen die Hand, damit man das Gesicht sieht
  let glueck = null, rettet = null; const halter = new Gruppe(), gepackt = new Gruppe().rotateX(PI / 2).quaternion; handL.add(halter); halter.position.y = -1.9;      // gepackt: So hält er es, wenn er schlaff herumfliegt
  const schmiedeTotem = () => glueck ??= netzAus(totem(), stehend(...TOTEM_GRIFF, .5, .47), verzaubert(bunt({ roughness: .5 }), .7, .22));
  // Liegt er, liegt es auf dem Boden und steckt nicht darin
  function hebeAus(ding, hoch){
    const a = w.dreh * PI / 180, unten = new Ort(Math.sin(a), -Math.cos(a), 0); if (!ding.geometry.boundingBox) ding.geometry.computeBoundingBox();
    const { min, max } = ding.geometry.boundingBox; let tief = 0; ding.updateWorldMatrix(true, false);
    for (let i = 0; i < 8; i++) tief = Math.max(tief, new Ort((i & 1 ? max : min).x, (i & 2 ? max : min).y, (i & 4 ? max : min).z).applyMatrix4(ding.matrixWorld).dot(unten) - hoch);
    if (tief) ding.position.sub(unten.multiplyScalar(tief).applyQuaternion(ding.parent.getWorldQuaternion(ding.quaternion.clone()).invert()));
  }
  // Rettet es ihn, springt es aus der Hand, steht groß vor ihm, kreist und wirft Funken weg: w.rettetSich(). Wer noch eins hat (w.totems), holt danach das nächste hervor
  const RETTUNG = 1.2, FUNKEN = 90, GRUEN = ["#b9f26b", "#72dd48", "#eaf56e", "#ffe256", "#48c95a", "#fff7ad"];
  w.rettetSich = (wer = eigen) => { merke(wer).rettung = performance.now() / 1000; wer.totems = (wer.totems ?? 1) - 1; if (wer.totems < 1) wer.links = null; };
  function baueRettung(){
    const g = new Gruppe(), { geometry, material } = schmiedeTotem(), gross = new Netz(geometry, material), form = new Leer(), ort = new Werte(new Float32Array(FUNKEN * 12), 3), farbe = new Float32Array(FUNKEN * 12), z = Math.random;
    const liste = Array.from({ length: FUNKEN }, (_, i) => { const a = z() * 2 * PI, v = 40 + 62 * z(); return { ab: i < 40 ? .1 + .08 * z() : i < 70 ? .2 + .6 * z() : 1.02 + .1 * z(), vx: Math.cos(a) * v, vy: Math.sin(a) * v + 14, vz: (z() - .3) * 40, lang: .5 + .5 * z(), dick: .6 + .65 * z() }; });
    for (let i = 0; i < FUNKEN; i++){ const f = new Stoff({ color: GRUEN[i % GRUEN.length] }).color; for (let k = 0; k < 4; k++) farbe.set([f.r, f.g, f.b], (i * 4 + k) * 3); }
    form.setAttribute("position", ort); form.setAttribute("color", new Werte(farbe, 3)); form.setAttribute("normal", new Werte(new Float32Array(FUNKEN * 12).map((_, i) => i % 3 === 2 ? 1 : 0), 3)); form.setIndex(liste.flatMap((_, i) => [0, 1, 2, 0, 2, 3].map(q => q + i * 4)));
    const funken = new Netz(form, bunt()); funken.frustumCulled = false; g.add(gross, funken); buehne.add(g);
    return { g, gross, funken, ort, liste };
  }
  // Antwortet damit, wie hell es ihn anleuchtet
  function zeigeRettung(m, t){
    const u = m.rettung === undefined ? 9 : t - m.rettung, still = ruhig.matches;
    if (rettet) rettet.g.visible = u < RETTUNG + .8;
    if (u >= RETTUNG + .8) return 0;
    const { g, gross, funken, ort, liste } = rettet ??= baueRettung(), da = klemme(u / .3), hin = 1 - (1 - da) ** 3, weg = klemme((u - .84) / (RETTUNG - .84));
    g.rotation.z = w.dreh * PI / 180; g.updateMatrixWorld(true);      // bleibt gerade, auch wenn er herumfliegt
    const hand = g.worldToLocal(handL.localToWorld(new Ort(0, -2, 0)));
    gross.visible = u < RETTUNG; gross.scale.setScalar(Math.max(.01, (1 + 1.6 * (still ? hin : 1 + 2.4 * (da - 1) ** 3 + 1.4 * (da - 1) ** 2)) * (1 - weg * weg)));
    gross.position.set(hand.x * (1 - hin), hand.y + (-9 - hand.y) * hin + (still ? 8 * weg * weg : 5 * Math.sin(da * PI) + 19 * weg * weg), hand.z + (16 - hand.z) * hin);
    gross.rotation.set(0, still ? 0 : 4 * PI * ((1 - klemme(u / .8)) ** 3) + 2.5 * PI * weg * weg, still ? 0 : .22 * Math.sin(u * 10) * (1 - klemme(u / .9)));
    funken.visible = !still; if (still) return .5 * (1 - weg);
    liste.forEach((f, i) => {
      const s = u - f.ab, r = s > 0 && s < f.lang ? f.dick * klemme((f.lang - s) / (f.lang * .5)) : 0, weit = (1 - Math.exp(-2.6 * s)) / 2.6, x = f.vx * weit, y = (f.ab > 1 ? 12 : 3) + f.vy * weit - 24 * s * s, z = 18 + f.vz * weit;
      for (let k = 0; k < 4; k++) ort.setXYZ(i * 4 + k, x + (k === 1 || k === 2 ? r : -r), y + (k > 1 ? r : -r), z);
    });
    ort.needsUpdate = true;
    return 1 - klemme(u / RETTUNG);
  }

  // ---------- Schweif hinter Schwert und Hammer ----------
  const REIHEN = 12, schweifForm = new Leer(), schweifOrt = new Werte(new Float32Array(REIHEN * 6), 3), schweifFarbe = new Werte(new Float32Array(REIHEN * 8), 4);
  schweifForm.setAttribute("position", schweifOrt); schweifForm.setAttribute("color", schweifFarbe); schweifForm.setAttribute("normal", new Werte(new Float32Array(REIHEN * 6).map((_, i) => i % 3 === 2 ? 1 : 0), 3));
  schweifForm.setIndex(Array.from({ length: REIHEN - 1 }, (_, i) => [0, 1, 2, 1, 3, 2].map(q => q + i * 2)).flat());
  const schweif = new Netz(schweifForm, new Stoff({ color: "#000000", emissive: "#ffffff", emissiveIntensity: 1, vertexColors: true, transparent: true, depthWrite: false, side: 2 })); schweif.frustumCulled = false; schweif.visible = false; buehne.add(schweif);
  function zeigeSchweif(ding, t, { spur }){
    const an = ding?.spitze && !ruhig.matches && ["schwert", "schmettert", "stuerzt", "haemmert"].includes(w.tut);
    if (an){ koerper.updateWorldMatrix(true, true); spur.unshift({ t, a: ding.localToWorld(new Ort(0, 0, ding === keule ? 6 : 5)), b: ding.localToWorld(new Ort(0, 0, ding.spitze[2])) }); }
    while (spur.length && (t - spur.at(-1).t > .13 || spur.length > REIHEN)) spur.pop();
    const lang = spur.length > 1 ? spur[0].b.distanceTo(spur.at(-1).b) : 0;
    schweif.visible = lang > 5; if (!schweif.visible) return;
    schweif.material.emissive.set(ding === keule ? "#8fe6ff" : "#d8fbff");
    for (let i = 0; i < REIHEN; i++){ const s = spur[Math.min(i, spur.length - 1)], alt = klemme(1 - (t - s.t) / .13) * klemme(lang / 22); schweifOrt.setXYZ(i * 2, s.a.x, s.a.y, s.a.z); schweifOrt.setXYZ(i * 2 + 1, s.b.x, s.b.y, s.b.z); schweifFarbe.setXYZW(i * 2, 1, 1, 1, 0); schweifFarbe.setXYZW(i * 2 + 1, 1, 1, 1, alt * .75); }
    schweifOrt.needsUpdate = schweifFarbe.needsUpdate = true;
  }

  // ---------- Elytra ----------
  // Trägt er keine eigene, bekommt er für den Flug eine graue
  const elytren = new Bild(maleFluegel());
  elytren.magFilter = elytren.minFilter = haut.magFilter; elytren.generateMipmaps = false; elytren.colorSpace = haut.colorSpace; elytren.needsUpdate = true;
  let vorher = null;
  const zeigeFluegel = m => {
    const e = spieler.elytra;
    if (w.fluegel){
      if (e.map !== elytren && spieler.backEquipment !== "elytra"){ vorher = { art: spieler.backEquipment, bild: e.map }; e.map = elytren; spieler.backEquipment = "elytra"; }
    } else if (vorher){
      if (e.map === elytren){ e.map = vorher.bild; spieler.backEquipment = vorher.art; }      // sonst hat er inzwischen etwas anderes an
      vorher = null;
    }
    if (!w.fluegel && !m.auf) return;
    m.auf = w.fluegel ? m.auf + ((w.tut === "jubeln" ? .3 : 1) - m.auf) * .16 : 0;
    const l = e.leftWing.rotation; l.x = .26 + .1 * m.auf; l.y = .01 + .12 * m.auf; l.z = .26 + 1.15 * m.auf + ((w.tut === "fliegt" || w.tut === "stuerzt") && !ruhig.matches ? Math.sin(performance.now() / 90) * .04 : 0);
    e.updateRightWing();
  };
  const inDerHand = seit => {
    const t = w.tut, klinge = dinge[w.waffe] ? w.waffe : "schwert";
    if (w.schlaff) return w.waffe ? klinge : null;       // die Waffe hält er fest, alles andere ist weg
    if (t === "holtaus" || t === "angelt" || t === "holtein") return "angel";
    if (t === "hebt" || t === "geladen" || t === "schmettert" || t === "kniet" || t === "stuerzt" || t === "haemmert") return "hammer";
    if (t === "baut" || (t === "setzt" && w.rest > .25)) return "holz";
    if (t === "bettet") return w.bett ? null : "bettchen";
    return t === "fuettert" || (w.ziel && t === "geht") ? "apfel" : t === "zielt" ? "voll" : t === "wasser" || t === "schoepft" ? (w.eimer === "voll" ? "voll" : "leer") : t === "schwert" ? klinge : t === "wirft" ? (w.rest / w.dauer > .27 ? "perle" : null) : (t === "feuerwerk" && (seit < RAKETE || seit % RAKETE > .36 * RAKETE)) || t === "zuendet" || (t === "fliegt" && w.schub) ? "rakete" : t === "graebt" ? "hacke" : w.waffe && !OHNE.has(t) && !(w.liegt > .3) ? klinge : null;
  };
  // Wo etwas von ihm auf der Seite ist, zum Beispiel die Spitze der Angel: [x, y] in Bildpunkten wie w.x und w.y
  w.punkt = (name, stelle) => {
    const ding = name === "kopf" ? head : dinge[name]; if (!ding) return [w.x, w.y - w.hoch * welt.block];
    koerper.updateWorldMatrix(true, true); const p = ding.localToWorld(new Ort(...(stelle ?? ding.spitze ?? [0, 4, 0]))).project(figur.camera), g = w.dreh * PI / 180, x = p.x * w.bildBreit * welt.block / 2, y = -p.y * w.bildHoch * welt.block / 2;
    return [w.x + x * Math.cos(g) - y * Math.sin(g), w.y - w.hoch * welt.block / 2 + x * Math.sin(g) + y * Math.cos(g)];
  };

  // So weit ist der Boden unter ihm, in Blöcken. Mehr als zwei sind egal
  const ueberBoden = () => {
    if (w.steht) return 0;
    const y = w.y / welt.block; let tief = 9;
    for (let r = Math.ceil(y - .01), i = 0; i < 3 && tief > 8; i++, r++) if (welt.fest(spalte(w.x), r)) tief = r - y;
    if (!w.gast) for (const k of kisten) if (k.l < w.x && k.r > w.x && k.o > w.y - 2) tief = Math.min(tief, k.o / welt.block - y);
    return Math.max(0, tief);
  };

  // ---------- Jedes Bild ----------
  // Eine Szene kann eigene Haltungen und Dinge mitbringen (leseplatz.js): w.auftritt bekommt das hier und antwortet mit { haltung, zeige }
  const werkzeug = { skin, koerper, buehne, rumpf, head, Gruppe, Netz, Leer, Werte, Stoff, Bild, haut, netzAus, bunt, bogen, setzeHin };
  const eigen = w, merke = wer => wer.merkt ??= merkzettel(wer.blickt);
  w.male = (wer = eigen) => {
    w = wer; const m = merke(w);
    const t = w.uhr ?? performance.now() / 1000, dt = Math.min(.1, t - m.zuletzt), B = welt.block; m.zuletzt = t;      // uhr: eine feste Zeit, dann ist es ein ganz bestimmtes Bild (armee.js)
    const sichtbar = !w.element.hidden && welt.oben + w.y > scrollY - 200 && welt.oben + w.y < scrollY + innerHeight + 300;
    figur.renderPaused = !sichtbar;
    if (!sichtbar) return;
    if (figur.width !== w.element.clientWidth) figur.setSize(w.element.clientWidth, w.element.clientWidth);
    if (schmal !== skin.slim){ schmal = skin.slim; glieder.forEach(g => g.kleide()); }      // anderer Skin
    if (w.ruestung) ruestung ??= baueRuestung({ skin, Netz, Leer, Werte, Stoff, Bild, haut, bogen, BOGEN });
    ruestung?.zeige(!!w.ruestung); uhr.value = ruhig.matches ? 0 : t;
    const schlaff = !!w.schlaff, tut = schlaff ? "schlaff" : w.liegt > .3 ? "platt" : w.liegt > 0 ? "duckt" : w.tut;
    const hand = (tut === "fliegt" && w.schub) || (tut === "geht" && w.ziel);      // nimmt die Rakete oder den Apfel nach vorn
    if (w.sprung < m.sprung - .5 || !hand !== !m.hand) m.neu = !schlaff && !!m.jetzt;      // dieselbe Haltung, aber der nächste Sprung oder der Arm woanders
    m.sprung = w.sprung; m.hand = hand;
    if (tut !== m.davor){
      if (schlaff) m.puppe = neuePuppe(m.jetzt ?? neu(), m.platz, m.schaut, w.dreh * PI / 180, m.davor === "gehalten" ? [w.vx / B * .7, w.vy / B * .7] : undefined);
      m.davor = tut; m.beginn = t; m.neu = !schlaff && !!m.jetzt;
    }
    const seit = t - m.beginn;
    if (w.waffe === "netherit") schmiede();
    const name = inDerHand(seit), ding = dinge[name], rest = Math.max(0, w.rest), zeit = Math.max(0, w.dauer - w.rest) || 0;
    // Erst die Haltung ausrechnen, dann von der letzten weich dorthin
    const hoch = schlaff ? (w.hoch / 2 - Math.abs(Math.sin(w.dreh * PI / 180)) * (w.hoch - w.breit) / 2 + ueberBoden()) * EIN : 0;      // so weit ist der Boden unter seiner Mitte
    let p = schlaff ? schlackere(m.puppe, dt, { vx: w.vx / B, vy: w.vy / B, dreh: w.dreh * PI / 180, steht: w.steht, auf: w.tot ? 0 : klemme(1 - w.liegt / STEHT_AUF), hoch, prall: w.prall, still: ruhig.matches, dick: w.ruestung ? 1 : 0, klinge: ding ? 17 : 0, ein: EIN }) : neu(); w.prall = 0;
    const auftritt = w.auftritt && (w.gebaut ??= w.auftritt(werkzeug));
    if (!schlaff) (auftritt?.haltung[tut] ?? HALTUNG[tut] ?? HALTUNG.steht)(p, { t: ruhig.matches && !w.ablauf ? 0 : t, seit, zeit, rest: w.rest > 0 ? w.rest : tut === "sitzen" || tut === "winken" || tut === "umsehen" || tut === "klatschen" || tut === "tanzen" ? 0 : 9, s: w.dauer ? klemme(1 - rest / w.dauer) : 1, ph: w.phase, w, ding, nr: Math.floor(m.beginn * 10) });
    if (!schlaff && ding && w.waffe && (name === "schwert" || name === w.waffe)) mitWaffe(p, tut, w.phase);
    if (!schlaff && w.links === "totem") mitTotem(p, tut);
    if (!schlaff) schwinge(m, p, dt, 3.6 / (FLOTT[tut] ?? .2)); else m.feder = null;
    if (m.halb) for (const teil in p) p[teil] = p[teil].map((q, i) => (q + m.halb[teil][i]) / 2);
    m.vorher = m.jetzt; m.jetzt = p; m.dt = dt;
    if (!schlaff && !ruhig.matches) p = federe(m, p, dt, (w.y - (m.y ?? w.y)) / B); m.y = w.y;

    const seite = w.blickt !== undefined ? w.blickt : BETTZEUG.has(tut) && w.bett ? -w.bett.kopf * PI / 2 : VORNE.has(tut) ? 0 : tut === "sitzen" && w.auf ? 0 : w.richtung * (tut === "geht" && w.links ? .85 : SEITLICH[tut] ?? .35);
    if (schlaff) m.blick = m.puppe.blick; else if (m.puppe){ m.puppe = null; m.blick -= 2 * PI * Math.round((m.blick - seite) / 2 / PI); }      // in der Luft hat er sich vielleicht oft gedreht
    if (m.gedreht){ m.blick += m.gedreht; m.blick -= 2 * PI * Math.round((m.blick - seite) / 2 / PI); m.gedreht = 0; }      // mitten in einer Drehung gestört
    if (!schlaff) m.blick += (seite - m.blick) * (1 - Math.exp(-dt * 12));
    koerper.rotation.y = m.schaut = m.blick + (w.schraube || 0) + p.dreh[0];
    koerper.position.z = BETTZEUG.has(tut) ? -3 * (w.lage || 0) : 0;
    skin.rotation.set(...p.ganz); rumpf.rotation.set(...p.rumpf); head.rotation.set(...p.kopf);
    [leftArm, rightArm, leftLeg, rightLeg].forEach((teil, i) => { const q = p[["armL", "armR", "beinL", "beinR"][i]]; teil.rotation.set(q[0], q[1], q[2]); glieder[i].biege(q[3]); });
    if (w.ruestung) ruestung.biege(p.armL[3], p.armR[3], p.beinL[3], p.beinR[3]);
    // So hoch muss die Hüfte sein, damit das tiefere Bein genau auf dem Boden steht: am Fuß oder am Knie, die Ecken zählen mit
    const tief = ([x, y, z, k]) => {
      const runter = (a, b, c) => { const u = a * Math.cos(y) + c * Math.sin(y), v = c * Math.cos(y) - a * Math.sin(y), h = u * Math.sin(z) + b * Math.cos(z); return v * Math.sin(x) - h * Math.cos(x); }, s = Math.sin(k), c = Math.cos(k), breit = 2 * Math.abs(runter(1, 0, 0));
      const schenkel = 6 * runter(0, -1, 0), ecke = Math.max(0, breit + 2 * Math.abs(runter(0, s, -c)) - .5); return Math.max(schenkel + 6 * runter(0, -c, -s) + ecke, schenkel + 1.8 * Math.abs(runter(0, 0, 1)));
    }, huefte = Math.max(tief(p.beinL), tief(p.beinR), p.sitz[0]);
    skin.position.set(p.ort[0], 8 - (12 - huefte) * p.fest[0] + p.ort[1], p.ort[2]); m.platz = [p.ort[0], skin.position.y - 8, p.ort[2]];
    // Das Cape hängt nach unten, auch wenn er sich vorbeugt
    spieler.cape.rotation.x = Math.max(.05, p.cape[0] - Math.max(0, p.rumpf[0]) * .55 + (ruhig.matches ? 0 : Math.sin(t * 2.3) * .025));
    [[handR, p.armR[3]], [handL, p.armL[3]]].forEach(([hand, k]) => { const [y, z, a] = bogen(-4.4, k); hand.position.set(0, y, z); hand.rotation.x = -a; });
    for (const [n, d] of Object.entries(dinge)) d.visible = n === name;
    if (ding?.aufrecht) handR.getWorldQuaternion(ding.quaternion).invert(); else if (ding) ding.rotation.x = p.griff[0];
    // Das Totem bleibt gerade. Nach einer Rettung holt er erst danach das nächste hervor
    m.lose += ((schlaff ? 1 : 0) - m.lose) * (1 - Math.exp(-dt * 12));
    const gerettet = zeigeRettung(m, t), da = w.links === "totem" && !OHNE_LINKS.has(tut) ? m.rettung === undefined ? 1 : weich(0, .25, t - m.rettung - RETTUNG) : 0;
    if (da){ halter.add(schmiedeTotem()); glueck.scale.setScalar(da); handL.getWorldQuaternion(halter.quaternion).invert().slerp(gepackt, m.lose); glueck.rotation.set(0, koerper.rotation.y * (tut === "fliegt" ? .15 : .35) * (1 - m.lose), w.dreh * PI / 180 * (1 - m.lose)); glueck.position.set(0, p.links[0], 0).applyEuler(glueck.rotation); if (schlaff) hebeAus(glueck, hoch); }
    if (glueck) glueck.visible = da > 0;
    if (name === "apfel") schimmer.emissiveIntensity = .16 + .1 * Math.sin(t * 4);

    // Unter der Decke sieht man nur den Kopf
    const zu = !!w.bett && tut === "schlaeft" && w.bett.decke > .97; for (const teil of [leftArm, rightArm, leftLeg, rightLeg, skin.body]) teil.visible = !zu;
    const platte = w.ruestung ? 1.15 : 0;              // über der Brustplatte hängt alles etwas weiter hinten
    spieler.cape.position.z = (BETTZEUG.has(tut) ? -1.6 : -2) - platte; spieler.elytra.position.z = -2 - platte;
    maske.visible = tut === "schlaeft" || (tut === "wacht" && seit < .3);
    // Sitzt er auf dem Boden, brennt vor ihm ein Lagerfeuer
    if (tut === "sitzen" && !w.auf && !w.feuer && rest > 1.5) w.feuer = feuerplatz();
    if (w.feuer){ const an = tut === "sitzen" && rest > .45; w.feuer.da += (an ? 1 - w.feuer.da : -1) * Math.min(1, dt * (an ? 9 : 5)); if (w.feuer.da <= 0) w.feuer = null; }
    auftritt?.zeige(w); zeigeRequisiten(t); zeigeFluegel(m); zeigeSchweif(ding, t, m);

    const offen = tut === "laptop" ? Math.min(weich(.45, .85, seit), weich(.35, .75, rest)) : 0; laptop.visible = offen > .01;
    if (laptop.visible){ laptop.scale.setScalar(.4 + .6 * weich(0, .4, offen)); scharnier.rotation.x = -PI / 2 + (PI / 2 + .3) * weich(.25, 1, offen); zeilen.forEach((z, i) => { const l = klemme((t * 1.6 + i * .37) % 2.4); z.scale.x = .1 + .9 * l; }); }

    // Licht: Der Hammer glüht auf, wenn er geladen ist
    const strom = tut === "geladen" || tut === "schmettert" ? 1 : tut === "stuerzt" ? .5 + .5 * (w.schlag || 0) : tut === "hebt" ? weich(.4, 1.1, seit) * .5 : tut === "kniet" ? weich(.5, 0, seit) : 0;
    m.hell += (strom - m.hell) * (1 - Math.exp(-dt * 14)); const zuckt = ruhig.matches ? 1 : .8 + .2 * Math.sin(t * 57) * Math.sin(t * 23);
    glut.emissiveIntensity = .75 + .25 * Math.sin(t * 2.4) + 3.2 * m.hell * zuckt;
    if (gerettet){ schein.color.set("#e4ff7a"); schein.intensity = 22 * gerettet; schein.position.set(0, 4, 22); }
    else if (m.hell > .03 && ding === keule){ schein.color.set("#7fdcff"); schein.intensity = 26 * m.hell * zuckt; const o = keule.localToWorld(new Ort(0, 0, 14)); schein.position.copy(o); }
    else if (w.feuer){ schein.color.set("#ff9a3c"); schein.intensity = 13 * w.feuer.da * (ruhig.matches ? 1 : 1 + .18 * Math.sin(t * 13) + .1 * Math.sin(t * 31)); schein.position.set((w.feuer.x - w.x) / B * EIN, -9, 6); }
    else if (offen > .3){ schein.color.set("#8fd8ff"); schein.intensity = 5 * offen; schein.position.copy(laptop.localToWorld(new Ort(0, 4, 0))); }
    else schein.intensity = 0;
  };
}
