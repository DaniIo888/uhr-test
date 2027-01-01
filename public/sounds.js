// Alle Geräusche. Fertig gemischt liegen sie in sounds/<gruppe>/<name>-<nummer>.mp3, jede Sache hat ihre eigenen. Woher sie kommen, steht in
// sounds/QUELLEN.md, die Rezepte in klaenge/. bauen.mjs packt jede Gruppe in eine Datei und setzt die Adressen in KLANG_DATEIEN ein.
// Browser erlauben Ton erst nach dem ersten Klick oder Tastendruck. Bis dahin, und wenn der Ton aus ist, wird nichts geladen.
let gewollt = new Set(["welt", "figur", "krach"]);     // kommen nacheinander, der Rest erst mit hole()
// Diese laufen im Kreis: so viele Sekunden, dann geht es nahtlos von vorn los. Die Aufnahme ist .2 s länger, damit an der Naht nichts fehlt
const RUNDE = { wind: 8, feuer: 7, strom: 3, portal: 6, "film-wind": 8, "film-all": 12, "tanz-klotz": 6.72, "tanz-disko": 6.72, "tanz-phonk": 6.72, "tanz-insel": 6.72 };
const VIELE = 7;                                       // so oft darf ein Klang gleichzeitig laufen, dann hört der älteste auf
const MERKER = "ton";                                  // im Browser gemerkt: "aus", wenn der Besucher den Ton ausgemacht hat
let ctx = null, ausgang, hall = null, erlaubt = false, an = true;
try { an = localStorage.getItem(MERKER) !== "aus"; } catch {}

// ---------- Laden ----------
const klaenge = new Map(), gruppen = new Map(), da = new Set();      // klaenge: Name zu { fassungen, beutel, dran, zuletzt, laufen }
let kette = Promise.resolve();
async function ladeGruppe(name){
  const a = await fetch(KLANG_DATEIEN[name], { priority: "low" }); if (!a.ok) throw new Error(a.status);
  const d = await a.arrayBuffer(), kopf = new DataView(d).getUint32(0, true), neu = [];
  let ab = 4 + kopf;
  for (const [n, laengen] of Object.entries(JSON.parse(new TextDecoder().decode(new Uint8Array(d, 4, kopf))))){
    const k = { fassungen: laengen.map(l => ({ daten: d.slice(ab, ab += l) })), beutel: [], zuletzt: -9, laufen: [] };
    k.dran = ziehe(k); klaenge.set(n, k); neu.push(k);
  }
  da.add(name);
  for (const k of neu) await packeAus(k.dran);         // eins nach dem anderen, damit der Rechner nichts davon merkt
}
function ladeAlle(){
  for (const g of ctx ? gewollt : []) if (!gruppen.has(g)) gruppen.set(g, kette = kette.then(() => ladeGruppe(g)).catch(e => { gruppen.delete(g); console.warn("Geräusche fehlen:", g, e); }));
}
// Holt Geräusche, die nicht jeder Besucher braucht: "geheim", "musik", "film". Vor dem ersten Klick kommen sie an den Anfang der Schlange
export function hole(...namen){ gewollt = new Set(ctx ? [...gewollt, ...namen] : [...namen, ...gewollt]); ladeAlle(); }

// Wie aus einem Beutel: Erst wenn alle Fassungen dran waren, geht es von vorn los, und nie zweimal dieselbe hintereinander
function ziehe(k){
  if (!k.beutel.length){
    k.beutel = k.fassungen.map(f => [Math.random(), f]).sort((a, b) => a[0] - b[0]).map(([, f]) => f);
    if (k.beutel.length > 1 && k.beutel.at(-1) === k.dran) k.beutel.unshift(k.beutel.pop());
  }
  return k.beutel.pop();
}
// Lange Aufnahmen bleiben klein im Speicher und werden vor jedem Abspielen neu ausgepackt
function packeAus(f){
  return f.packt ??= ctx.decodeAudioData(f.daten.slice(0)).then(b => {
    const d = b.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < .003) i++;      // am Anfang einer mp3 ist immer ein Stückchen Stille
    f.ab = Math.max(0, i / b.sampleRate - .003); f.puffer = b;
  }).catch(e => console.warn("Geräusch kaputt:", e));
}

// ---------- An und aus ----------
function wecke(){
  if (!erlaubt || !an) return;
  if (!ctx){
    const Ton = window.AudioContext || window.webkitAudioContext;
    if (!Ton) return;
    ctx = new Ton();
    const bremse = ctx.createDynamicsCompressor();     // viele Explosionen auf einmal sollen nicht übersteuern
    bremse.threshold.value = -10; bremse.knee.value = 8; bremse.ratio.value = 6; bremse.attack.value = .003; bremse.release.value = .18; bremse.connect(ctx.destination);
    ausgang = ctx.createGain(); ausgang.gain.value = .8; ausgang.connect(bremse);
    ladeAlle();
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
  addEventListener("click", e => { if (e.target instanceof Element && e.target.closest("a,button") && !e.target.closest("#leiste")) ton("klick"); }, { passive: true });
}

// ---------- Abspielen ----------
// Echo unter der Erde: Rauschen, das in gut einer Sekunde leise wird
function echo(){
  if (hall) return hall;
  const r = ctx.sampleRate, b = ctx.createBuffer(2, r * 1.3, r);
  for (let c = 0; c < 2; c++){ const d = b.getChannelData(c); let v = 0; for (let i = 0; i < d.length; i++){ const t = i / r; v += (Math.random() * 2 - 1 - v) * (.5 - .3 * Math.min(1, t)); d[i] = t < .012 ? 0 : v * Math.exp(-t * 5.2); } }
  hall = ctx.createConvolver(); hall.buffer = b; const g = ctx.createGain(); g.gain.value = .55; hall.connect(g).connect(ausgang);
  return hall;
}
// Der Weg eines Klangs: wie laut, links oder rechts, und wie viel Echo
function weg(laut, seite, tiefe){
  const g = ctx.createGain(), p = ctx.createStereoPanner?.() ?? ctx.createGain();
  g.gain.value = laut; if (p.pan) p.pan.value = Math.max(-1, Math.min(1, seite));
  g.connect(p).connect(ausgang); if (tiefe > .04) { const e = ctx.createGain(); e.gain.value = Math.min(1, tiefe); p.connect(e).connect(echo()); }
  return { g, p };
}
const geht = () => ctx && an && ctx.state === "running", spaet = () => ctx.outputLatency || 0;      // spaet: so lange braucht der Ton noch bis zum Lautsprecher

// laut: 1 ist so wie gemischt, seite: -1 links bis 1 rechts, hoch: 1 ist normal hoch, tiefe: 0 draußen bis 1 tief unter der Erde, abstand: so viele Sekunden mindestens bis zum nächsten gleichen
export function ton(name, { laut = 1, seite = 0, hoch = 1, tiefe = 0, abstand = .04 } = {}){
  if (!geht() || !(laut > .02)) return;
  const k = klaenge.get(name), jetzt = ctx.currentTime;
  if (!k) return void ([...gewollt].every(g => da.has(g)) && console.warn("Geräusch fehlt:", name));
  if (jetzt - k.zuletzt < abstand) return;
  k.zuletzt = jetzt;
  const f = k.dran; k.dran = ziehe(k);
  const los = () => {
    packeAus(k.dran);
    if (!f.puffer || !geht() || ctx.currentTime - jetzt > .25) return;      // zu spät geladen
    const q = ctx.createBufferSource(), { g, p } = weg(laut * (.88 + Math.random() * .24), seite, tiefe), ich = { q, g };
    q.buffer = f.puffer; q.playbackRate.value = hoch * (.96 + Math.random() * .08); q.connect(g); k.laufen.push(ich);
    if (k.laufen.length > VIELE){ const alt = k.laufen.shift(); alt.g.gain.setTargetAtTime(0, ctx.currentTime, .03); alt.q.stop(ctx.currentTime + .15); }
    q.onended = () => { g.disconnect(); p.disconnect(); const i = k.laufen.indexOf(ich); if (i >= 0) k.laufen.splice(i, 1); if (f.puffer?.duration > .7 && k.dran !== f && !k.laufen.some(l => l.q.buffer === f.puffer)) f.puffer = f.packt = null; };
    q.start(0, f.ab);
  };
  if (f.puffer) los(); else packeAus(f).then(los);
}

// Läuft im Kreis, solange es immer wieder gerufen wird, zum Beispiel in jedem Bild. Ruft es keiner mehr, wird es von selbst leise und hört auf.
// hell: 0 dumpf bis 1 klar, wer: von wem es kommt, falls es mehrere auf einmal gibt. Gibt zurück, wie viele Sekunden es schon läuft, oder null, solange nichts zu hören ist
const laeuft = new Map(), nummern = new WeakMap();
let wache = 0, nummer = 0;
export function halte(name, { laut = 1, seite = 0, hoch = 1, hell = 1, tiefe = 0, wer } = {}){
  if (!geht()) return null;
  if (wer && !nummern.has(wer)) nummern.set(wer, ++nummer);
  const jetzt = ctx.currentTime, id = name + (wer ? nummern.get(wer) : ""); let l = laeuft.get(id);
  if (!l){
    const f = klaenge.get(name)?.dran;
    if (!f?.puffer || !(laut > .02)) return null;
    const q = ctx.createBufferSource(), t = ctx.createBiquadFilter(), { g, p } = weg(0, seite, tiefe);
    q.buffer = f.puffer; q.loop = true; q.loopStart = .1; q.loopEnd = .1 + RUNDE[name]; t.type = "lowpass"; t.frequency.value = 20000; q.connect(t).connect(g); q.start(0, .1);
    laeuft.set(id, l = { q, g, p, t, seit: jetzt, zuletzt: -9, laut: 0 });
    wache ||= setInterval(() => {
      for (const [n, w] of laeuft) if (ctx.currentTime - w.zuletzt > 1.2){ w.q.stop(); w.g.disconnect(); w.p.disconnect(); laeuft.delete(n); }
      if (!laeuft.size) wache = clearInterval(wache) ?? 0;
    }, 400);
  } else if (jetzt - l.zuletzt < .09 && Math.abs(laut - l.laut) < .1) return jetzt - l.seit - spaet();
  l.zuletzt = jetzt; l.laut = laut;
  l.g.gain.cancelScheduledValues(jetzt); l.g.gain.setTargetAtTime(laut, jetzt, .08); l.g.gain.setTargetAtTime(0, jetzt + .3, .12);
  l.q.playbackRate.setTargetAtTime(hoch, jetzt, .1); l.t.frequency.setTargetAtTime(300 * 60 ** hell, jetzt, .1); l.p.pan?.setTargetAtTime(Math.max(-1, Math.min(1, seite)), jetzt, .05);
  return jetzt - l.seit - spaet();
}
