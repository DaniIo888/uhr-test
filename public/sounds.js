// Alle Geräusche. Die Dateien liegen in sounds/ (woher sie kommen, steht in sounds/QUELLEN.md), der Rest wird hier selbst gemacht.
// Browser erlauben Ton erst nach dem ersten Klick oder Tastendruck. Bis dahin, und wenn der Ton aus ist, wird nichts geladen.
const DATEIEN = {
  "schritt-gras": 3, "schritt-erde": 2, "schritt-sand": 3, "schritt-kies": 2, "schritt-stein": 3, "schritt-holz": 2, "schritt-eis": 3, "hacke-stein": 3, "hacke-erde": 1, "hacke-holz": 3,
  "bruch-block": 2, "bruch-kies": 3, "bruch-eis": 1, "bruch-glas": 3, "setze-holz": 3, "setze-stein": 2, metall: 1, explosion: 1, lunte: 1, rakete: 1, wurf: 1, puff: 1, biss: 1, essen: 1, huhn: 3, "huhn-weh": 1,
  "perle-weg": 1, "perle-da": 1, "wasser-hin": 1, "wasser-weg": 1, platsch: 1, blubb: 1, rolle: 1, weh: 1, sturz: 1, knack: 1
};
const MERKER = "ton";                                 // im Browser gemerkt: "aus", wenn der Besucher den Ton ausgemacht hat
let ctx = null, ausgang, rauschen, wind = null, erlaubt = false, an = true, laufend = 0;
try { an = localStorage.getItem(MERKER) !== "aus"; } catch {}
const puffer = new Map(), zuletzt = new Map();

function lade(datei){
  if (!puffer.has(datei)) puffer.set(datei, fetch(`/sounds/${datei}.mp3`).then(a => a.ok ? a.arrayBuffer() : Promise.reject(a.status)).then(d => ctx.decodeAudioData(d)).catch(e => { console.warn(datei, e); return null; }));
  return puffer.get(datei);
}
function wecke(){
  if (!erlaubt || !an) return;
  if (!ctx){
    const Ton = window.AudioContext || window.webkitAudioContext;
    if (!Ton) return;
    ctx = new Ton();
    const bremse = ctx.createDynamicsCompressor(); bremse.connect(ctx.destination);       // viele Explosionen auf einmal sollen nicht übersteuern
    ausgang = ctx.createGain(); ausgang.gain.value = .55; ausgang.connect(bremse);
    rauschen = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = rauschen.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    for (const [name, zahl] of Object.entries(DATEIEN)) for (let i = 1; i <= zahl; i++) lade(zahl > 1 ? `${name}-${i}` : name);
  }
  if (ctx.state !== "running" && !document.hidden) ctx.resume().catch(() => {});
}
for (const art of ["pointerdown", "pointerup", "keydown", "click"]) addEventListener(art, wecke, { capture: true, passive: true });
document.addEventListener("visibilitychange", () => { if (document.hidden) ctx?.suspend(); else if (an) ctx?.resume().catch(() => {}); });

export const tonAn = () => an;
export function schalteTon(neu){
  an = neu; try { localStorage.setItem(MERKER, an ? "an" : "aus"); } catch {}
  if (an) wecke(); else ctx?.suspend();
}
// Erst mit einem Knopf zum Ausmachen darf es Ton geben, siehe leiste.js
export function erlaubeTon(){
  if (erlaubt) return;
  erlaubt = true;
  addEventListener("click", e => { if (e.target instanceof Element && e.target.closest("a,button")) ton("klick"); }, { passive: true });
}

// ---------- Selbst gemachte Töne ----------
// Ein Ton von Tonhöhe a nach b. wann: Sekunden ab jetzt
function piep(ziel, form, a, b, dauer, laut, wann = 0){
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + wann;
  o.type = form; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, b), t + dauer);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(laut, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + dauer);
  o.connect(g).connect(ziel); o.start(t); o.stop(t + dauer + .02);
}
// Rauschen durch einen Filter, der von a nach b wandert
function zisch(ziel, art, a, b, dauer, laut, wann = 0, guete = 1){
  const q = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime + wann;
  q.buffer = rauschen; f.type = art; f.Q.value = guete; f.frequency.setValueAtTime(a, t); f.frequency.exponentialRampToValueAtTime(b, t + dauer);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(laut, t + dauer * .15); g.gain.exponentialRampToValueAtTime(.001, t + dauer);
  q.connect(f).connect(g).connect(ziel); q.start(t, Math.random() * 1.5); q.stop(t + dauer + .02);
}
const TANZ = [523, 659, 784, 659, 587, 698, 880, 698], ZEILE = [131, 131, 147, 147];
let takt = 0;
const SELBST = {
  klick: z => { piep(z, "square", 900, 500, .035, .12); zisch(z, "highpass", 3000, 2000, .02, .15); },
  punkt: (z, h) => { piep(z, "sine", 1500 * h, 1900 * h, .12, .22); piep(z, "sine", 3000 * h, 3100 * h, .08, .06); },
  stufe: z => [523, 659, 784, 1047, 1319].forEach((f, i) => { piep(z, "triangle", f, f, .5, .3, i * .07); piep(z, "sine", f * 2, f * 2, .3, .1, i * .07); }),
  heil: z => { [392, 523, 659, 784, 1047, 1568].forEach((f, i) => piep(z, "sine", f, f * 1.01, .7, .24, i * .06)); zisch(z, "bandpass", 400, 5000, .7, .3); },
  hieb: (z, h) => zisch(z, "bandpass", 700 * h, 2600 * h, .16, .9, 0, 2),
  treffer: z => { piep(z, "sine", 190, 55, .14, .9); zisch(z, "lowpass", 2400, 300, .1, .7); },
  mace: z => { piep(z, "sine", 150, 32, .5, 1.1); zisch(z, "lowpass", 3000, 120, .4, 1); piep(z, "triangle", 620, 590, .5, .16); },
  tief: z => { piep(z, "sine", 70, 24, 2.2, 1.3); zisch(z, "lowpass", 900, 60, 2.4, 1.4); zisch(z, "lowpass", 260, 50, 3.2, .9, .3); },      // der Krater bis ganz unten
  lade: z => { piep(z, "sawtooth", 50, 420, 1.95, .16); piep(z, "sine", 100, 1300, 1.95, .16); zisch(z, "bandpass", 200, 4200, 1.95, .3); },       // kurz davor
  knister: z => { for (let i = 0; i < 14; i++) zisch(z, "highpass", 2500, 4000, .03, .25 + Math.random() * .3, .06 + Math.random() * .6); },
  fluegel: z => { zisch(z, "lowpass", 300, 1300, .2, .9); zisch(z, "lowpass", 1100, 250, .25, .7, .16); },
  tippen: (z, h) => zisch(z, "bandpass", 2600 * h, 1700 * h, .025, .7, 0, 2),
  klatsch: (z, h) => zisch(z, "bandpass", 1500 * h, 900 * h, .07, 1, 0, 1.4),
  pfiff: z => { piep(z, "sine", 1100, 1900, .16, .28); piep(z, "sine", 1900, 1250, .24, .28, .2); },
  schnarch: z => { zisch(z, "lowpass", 160, 420, .7, .5); zisch(z, "lowpass", 500, 200, .6, .25, .75); },
  donner: z => { zisch(z, "highpass", 5200, 1400, .14, .9); zisch(z, "lowpass", 3600, 90, 1.1, 1.4, .02); zisch(z, "lowpass", 260, 45, 2.6, 1.2, .15); piep(z, "sine", 92, 27, 1.1, .8); },
  strom: z => { piep(z, "sawtooth", 98, 104, .85, .07); for (let i = 0; i < 9; i++) zisch(z, "highpass", 3200, 5200, .025, .2 + Math.random() * .3, Math.random() * .8); },
  gaehn: z => { piep(z, "triangle", 230, 410, .55, .16); piep(z, "triangle", 410, 165, .75, .16, .5); zisch(z, "bandpass", 600, 1300, 1.1, .16, 0, 2); },
  decke: (z, h) => zisch(z, "bandpass", 500 * h, 1300 * h, .28, .5, 0, .7),
  tanz: z => { const i = takt++; piep(z, "square", TANZ[i % 8], TANZ[i % 8], .16, .09); if (i % 2 === 0) piep(z, "triangle", ZEILE[(i >> 1) % 4], ZEILE[(i >> 1) % 4], .22, .3); }
};

// ---------- Abspielen ----------
// laut: 0 bis 1, seite: -1 links bis 1 rechts, hoch: 1 ist normal hoch, ohne Angabe jedes Mal ein bisschen anders. abstand: so viele Sekunden mindestens bis zum nächsten gleichen
export function ton(name, { laut = 1, seite = 0, hoch = .92 + Math.random() * .16, abstand = .04 } = {}){
  if (!ctx || !an || ctx.state !== "running" || !(laut > .02) || laufend > 40) return;
  const jetzt = ctx.currentTime;
  if (jetzt - (zuletzt.get(name) ?? -9) < abstand) return;
  zuletzt.set(name, jetzt);
  const g = ctx.createGain(); g.gain.value = laut;
  if (ctx.createStereoPanner){ const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, seite)); g.connect(p).connect(ausgang); } else g.connect(ausgang);
  if (SELBST[name]) return SELBST[name](g, hoch);
  const zahl = DATEIEN[name];
  if (!zahl) return console.warn("Geräusch fehlt:", name);
  lade(zahl > 1 ? `${name}-${1 + Math.floor(Math.random() * zahl)}` : name).then(b => {
    if (!b || !an || ctx.currentTime - jetzt > .25) return;      // zu spät geladen
    const q = ctx.createBufferSource(); q.buffer = b; q.playbackRate.value = hoch; q.connect(g);
    laufend++; q.onended = () => { laufend--; g.disconnect(); }; q.start();
  });
}
// Wind beim Fliegen, läuft weiter, bis laut 0 ist
export function setzeWind(laut){
  if (!ctx || (!wind && !laut)) return;
  if (!wind){
    const q = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    q.buffer = rauschen; q.loop = true; f.type = "bandpass"; f.Q.value = .8; g.gain.value = 0; q.connect(f).connect(g).connect(ausgang); q.start(); wind = { q, f, g };
  }
  wind.g.gain.setTargetAtTime(laut * .5, ctx.currentTime, .12); wind.f.frequency.setTargetAtTime(250 + 900 * laut, ctx.currentTime, .15);
  if (!laut){ wind.q.stop(ctx.currentTime + 1); wind = null; }
}
