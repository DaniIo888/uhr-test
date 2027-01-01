// Packt die Bilder des Films aus und malt sie. Läuft als Worker neben der Seite her: Die Seite ruckelt dadurch nicht mit, egal wie viel hier zu tun ist.
// Der ganze Film liegt klein im Speicher (flug-…-klein.mp4, jedes zweite Bild) und ist sofort da, wie schnell man auch scrollt. Die scharfen Bilder aus flug-….mp4 kommen dazu, so weit der Rechner mitkommt.
const SCHARFE = 48;                                    // so viele scharfe Bilder liegen höchstens bereit
const klemme = (w, von = 0, bis = 1) => Math.max(von, Math.min(bis, w));

// Sucht in der mp4-Datei, wo welches Bild steht
function zerlege(puffer){
  const d = new DataView(puffer), z = ort => d.getUint32(ort), k = {};
  const such = (von, bis) => {
    while (von < bis){
      const lang = z(von), name = String.fromCharCode(...new Uint8Array(puffer, von + 4, 4)); if (lang < 8) throw new Error("Video kaputt");
      if (/^(moov|trak|mdia|minf|stbl)$/.test(name)) such(von + 8, von + lang); else k[name] ??= { ort: von + 8, lang: lang - 8 };
      von += lang;
    }
  };
  such(0, puffer.byteLength); such(k.stsd.ort + 94, k.stsd.ort + 8 + z(k.stsd.ort + 8));
  if (k.ctts) throw new Error("Video mit Rückgriffen");
  const kopf = new Uint8Array(puffer, k.avcC.ort, k.avcC.lang), daten = [], { stco, stsc, stsz, stss } = k;
  for (let c = 0, e = 0; c < z(stco.ort + 4); c++){
    if (e + 1 < z(stsc.ort + 4) && z(stsc.ort + 20 + 12 * e) === c + 1) e++;
    for (let ort = z(stco.ort + 8 + 4 * c), j = z(stsc.ort + 12 + 12 * e); j--;){ const lang = z(stsz.ort + 12 + 4 * daten.length); daten.push(new Uint8Array(puffer, ort, lang)); ort += lang; }
  }
  const ganze = Array.from({ length: z(stss.ort + 4) }, (_, i) => z(stss.ort + 8 + 4 * i) - 1);
  return { daten, ganze, art: { codec: "avc1." + [...kopf.slice(1, 4)].map(b => b.toString(16).padStart(2, "0")).join(""), description: kopf } };
}

// ---------- Grafikkarte ----------
const ECKEN = `#version 300 es
out vec2 o; void main(){ vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; o = vec2(p.x, 1. - p.y); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
// Die Bilder kommen so heraus, wie sie im Video stehen: erst die Helligkeit, darunter halb so groß die zwei Farben. Das ist klein und schnell, in echte Farben rechnet es erst die Grafikkarte.
// a, b: scharfe Bilder (voll: schon in echten Farben), c, d: kleine
const FARBE = `#version 300 es
precision highp float; uniform sampler2D a, b, c, d; uniform vec4 w; uniform bool voll; in vec2 o; out vec4 f;
vec3 h(sampler2D t){
  vec2 r = .5 / vec2(textureSize(t, 0)), u = vec2(clamp(o.x * .5, r.x, .5 - r.x), clamp(o.y / 3. + 2. / 3., 2. / 3. + r.y, 1. - r.y));
  vec3 x = (vec3(texture(t, vec2(o.x, min(o.y / 1.5, 2. / 3. - r.y))).r, texture(t, u).r, texture(t, u + vec2(.5, 0.)).r) - vec3(16., 128., 128.) / 255.) * vec3(1.16438, 1., 1.);
  return vec3(x.r + 1.79274 * x.b, x.r - .21325 * x.g - .53291 * x.b, x.r + 2.1124 * x.g);
}
void main(){
  vec3 x = vec3(0.);
  if (w.x > 0.) x += (voll ? texture(a, o).rgb : h(a)) * w.x; if (w.y > 0.) x += (voll ? texture(b, o).rgb : h(b)) * w.y;
  if (w.z > 0.) x += h(c) * w.z; if (w.w > 0.) x += h(d) * w.w; f = vec4(x, 1.);
}`;
let leinwand, gl, gewichte, vollOrt;
function richteEin(){
  gl = leinwand.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "high-performance" }); if (!gl) throw new Error("Kein WebGL");
  const prog = gl.createProgram();
  for (const [art, text] of [[gl.VERTEX_SHADER, ECKEN], [gl.FRAGMENT_SHADER, FARBE]]){ const s = gl.createShader(art); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(prog, s); }
  gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error("WebGL: " + gl.getProgramInfoLog(prog));
  gl.useProgram(prog); ["a", "b", "c", "d"].forEach((n, i) => gl.uniform1i(gl.getUniformLocation(prog, n), i)); gewichte = gl.getUniformLocation(prog, "w"); vollOrt = gl.getUniformLocation(prog, "voll"); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  if (/swiftshader|llvmpipe|basic render|software/i.test(grafik())){ schwach = true; schau = Infinity; }
  leinwand.addEventListener("webglcontextlost", () => schief(new Error("WebGL ist weg")));
}
const grafik = () => { const d = gl.getExtension("WEBGL_debug_renderer_info"); return String(gl.getParameter(d ? d.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); };
function textur(){
  const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
  for (const [was, wie] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, was, wie);
  return t;
}
let puffer = [];
async function hochladen(bild, t, neu){
  const b = bild.displayWidth, h = bild.displayHeight, lang = b * h * 1.5, i = puffer.findIndex(p => p.length === lang), d = i < 0 ? new Uint8Array(lang) : puffer.splice(i, 1)[0], nv12 = bild.format === "NV12";
  const farben = nv12 ? [{ offset: 0, stride: b }, { offset: b * h, stride: b }] : [{ offset: 0, stride: b }, { offset: b * h, stride: b / 2 }, { offset: b * h * 1.25, stride: b / 2 }];
  await bild.copyTo(d, { layout: farben });
  if (nv12){ const uv = d.slice(b * h), q = uv.length / 2; for (let j = 0; j < q; j++){ d[b * h + j] = uv[2 * j]; d[b * h + q + j] = uv[2 * j + 1]; } }      // hier stehen die zwei Farben abwechselnd
  if (!gl) return;
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); if (neu) gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R8, b, h * 1.5);
  for (const [x, y, breit, hoch, ab] of [[0, 0, b, h, 0], [0, h, b / 2, h / 2, b * h], [b / 2, h, b / 2, h / 2, b * h * 1.25]]) gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, breit, hoch, gl.RED, gl.UNSIGNED_BYTE, d, ab);
  puffer.push(d);
}

// Auspacken lieber ohne Grafikkarte: Dann dürfen viele Bilder auf einmal bereitliegen. Nicht jedes Handy kann das
async function packer(art, output, mehr){
  const geht = async a => (await VideoDecoder.isConfigSupported(a).catch(() => ({}))).supported && a;
  const wie = await geht({ ...art, ...mehr, hardwareAcceleration: "prefer-software" }) || await geht({ ...art, ...mehr }); if (!wie) throw new Error("Der Browser kann das Video nicht auspacken");
  const p = new VideoDecoder({ output, error: schief }); p.configure(wie); return [p, wie];
}
const stueck = (daten, nr, ganz) => new EncodedVideoChunk({ type: ganz ? "key" : "delta", timestamp: nr * 1000, data: daten[nr] });

// ---------- Der kleine Film: alles auf einmal ----------
let klein = [], da = false;
async function ladeKlein(datei){
  const { daten, ganze, art } = zerlege(datei); let arbeit = Promise.resolve(), fehlt = daten.length;
  await new Promise(async (gut, schlecht) => {
    const nimm = async bild => {
      try { const nr = Math.round(bild.timestamp / 1000), t = textur(); await hochladen(bild, t, true); klein[nr] = t; if (!da && nr > 20){ da = true; postMessage({ da }); weiter(); } } catch (e){ schlecht(e); }
      bild.close(); if (!--fehlt) gut();
    };
    try {
      const [p] = await packer(art, bild => { arbeit = arbeit.then(() => nimm(bild)); });
      // in kleinen Happen, damit nicht hunderte Bilder auf einmal im Speicher liegen
      for (let nr = 0; nr < daten.length; nr++){ p.decode(stueck(daten, nr, ganze.includes(nr))); while (nr + 1 - (daten.length - fehlt) > 24 || p.decodeQueueSize > 24) await new Promise(f => setTimeout(f, 2)); }
      await p.flush(); p.close();
    } catch (e){ schlecht(e); }
  });
}

// ---------- Die scharfen Bilder: immer die nächsten ----------
let film = null, vorrat = new Map(), frei = [], gebaut = 0, offen = [], grenze = 250, verpasst = 0, runde = 0;      // vorrat: Bildnummer → Textur · offen: Bilder in Arbeit · grenze: so viele Bilder je Sekunde schafft der Rechner · verpasst: so lange fehlen sie schon
async function ladeScharf(datei){
  const { daten, ganze, art } = zerlege(datei), gruppen = ganze.map((von, i) => ({ von, bis: ganze[i + 1] ?? daten.length }));
  const nimm = async (bild, r) => {
    const nr = Math.round(bild.timestamp / 1000);
    try {
      if (r === runde && !vorrat.has(nr)){
        const t = platz(nr);
        if (t){ film.voll = !/^(I420|NV12)$/.test(bild.format); if (film.voll) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bild); } else await hochladen(bild, t.t, t.neu); if (r === runde) vorrat.set(nr, t); else frei.push(t); t.neu = false; }
      }
    } catch (e){ schief(e); }
    bild.close(); if (r === runde) offen = offen.filter(x => x !== nr); hole();
  };
  let arbeit = Promise.resolve();
  const [p, wie] = await packer(art, bild => { const r = runde; arbeit = arbeit.then(() => nimm(bild, r)); });
  film = { daten, gruppen, p, wie, voll: false, spuelt: false }; weiter();
}
function platz(nr){
  if (frei.length) return frei.pop();
  if (gebaut < SCHARFE){ gebaut++; return { t: textur(), neu: true }; }
  let weit = Math.abs(nr - kopf), weg = -1; for (const n of vorrat.keys()){ const w = Math.abs(n - kopf) * ((n - kopf) * richtung < 0 ? 2 : 1); if (w > weit){ weit = w; weg = n; } }      // was hinter ihm liegt, zuerst
  if (weg < 0) return; const t = vorrat.get(weg); vorrat.delete(weg); return t;
}
const zuSchnell = () => Math.abs(eile) > grenze;
function hole(){
  if (!film || !gl || film.spuelt) return;
  // Was gerade ausgepackt wird, braucht keiner mehr: abbrechen
  if (offen.length && (zuSchnell() || Math.min(...offen.map(n => Math.abs(n - kopf))) > 40)){ runde++; offen = []; film.p.reset(); film.p.configure(film.wie); }
  if (zuSchnell() || offen.length > 20) return;
  const weit = klemme(Math.abs(eile) * .35, 8, SCHARFE - 20), ab = kopf + (verpasst ? eile * .1 : 0), [von, bis] = richtung < 0 ? [ab - weit, ab + 1] : [ab, ab + weit];
  const braucht = film.gruppen.filter(g => g.bis > von && g.von <= bis && !offen.includes(g.von) && !offen.includes(g.bis - 1)); if (richtung < 0) braucht.reverse();
  for (const g of braucht){
    const nummern = Array.from({ length: g.bis - g.von }, (_, i) => g.von + i); if (nummern.every(n => vorrat.has(n))) continue;
    for (const n of nummern) film.p.decode(stueck(film.daten, n, n === g.von)); offen.push(...nummern); gefragt = performance.now(); if (offen.length > 20) break;
  }
  // Manche Browser behalten die letzten Bilder, bis man nachfragt
  if (offen.length && !braucht.length && performance.now() - gefragt > 30){ film.spuelt = true; gefragt = Infinity; film.p.flush().catch(() => {}).then(() => { film.spuelt = false; hole(); }); }
}
let gefragt = 0;

// ---------- Malen ----------
// soll: dieses Bild des Films, auch dazwischen · kopf: dort ist er gerade · eile: Bilder je Sekunde · scharf: 0 kleiner Film, 1 scharfe Bilder
let soll = 0, mitte = 0, kopf = 0, eile = 0, richtung = 1, scharf = 0, zuletzt = "", laeuft = 0, uhr = 0, still = 0, mess = null;
let groesse = [0, 0], schwach = false, steht = false, fein = 1, mittel = .016, vorhin = 0, schau = 3;      // schwach: keine Grafikkarte · steht: dann ist Zeit für ein genaues Bild · fein: so genau malt er beim Scrollen · mittel: so lange dauert ein Takt
function miss(){
  if (schwach) fein = Math.min(1, Math.sqrt(2e5 / (groesse[0] * groesse[1] || 1)));
  const wie = steht ? 1 : fein, b = Math.max(1, Math.round(groesse[0] * wie)), h = Math.max(1, Math.round(groesse[1] * wie)); if (leinwand.width !== b || leinwand.height !== h){ leinwand.width = b; leinwand.height = h; zuletzt = ""; }
}
const anteil = (bild, hart = 1) => klemme((bild - Math.floor(bild) - .5) * hart + .5);      // so viel vom nächsten Bild. hart: je schneller es geht, desto weniger wird gemischt, sonst wird es unscharf
function takt(jetzt){
  laeuft = requestAnimationFrame(takt); const dt = klemme((jetzt - uhr) / 1000, .001, .1); uhr = jetzt;
  // Er folgt so weich, dass man keinen Sprung sieht. Steht er still, rückt er auf ein ganzes Bild, das ist am schärfsten
  if (Math.abs(soll - kopf) > 200) mitte = kopf = soll;
  const weich = 1 - Math.exp(-dt * 30), vorher = kopf; mitte += (soll - mitte) * weich; kopf += (mitte - kopf) * weich; if (Math.abs(soll - kopf) < .004) mitte = kopf = soll;
  eile += ((kopf - vorher) / dt - eile) * (1 - Math.exp(-dt * 12)); if (Math.abs(soll - kopf) > .3) richtung = Math.sign(soll - kopf);
  const a = Math.floor(kopf), rest = anteil(kopf, 1 + klemme(Math.abs(eile) / 60) * 1.5), k = Math.min(kopf / 2, klein.length - 1), ka = Math.floor(k), kr = anteil(k);
  const s = [[vorrat.get(a), 1 - rest], [vorrat.get(a + 1), rest]], bereit = s.every(([t, w]) => t || w < .01);
  // Fehlen die scharfen Bilder eine Weile, ist es gerade zu schnell für diesen Rechner. Später versucht er es wieder
  grenze = Math.min(600, grenze * (1 + dt * .05)); verpasst = bereit || zuSchnell() || !film ? 0 : verpasst + dt; if (verpasst > .4 && Math.abs(eile) > 15){ grenze = Math.abs(eile) * .85; verpasst = 0; }
  scharf = bereit ? klemme(scharf + (zuSchnell() ? -dt : dt) / .15) : 0;
  hole();
  const w = [s[0][0] ? (1 - rest) * scharf : 0, s[1][0] ? rest * scharf : 0, 0, 0], summe = w[0] + w[1]; w[2] = (1 - summe) * (1 - kr); w[3] = (1 - summe) * kr;
  const t = [s[0][0]?.t, s[1][0]?.t, klein[ka], klein[Math.min(ka + 1, klein.length - 1)]], ganz = t.find(Boolean); if (!ganz) return;
  if (w[2] > 0 && !t[2] || w[3] > 0 && !t[3]) return;      // der kleine Film ist noch nicht so weit
  const ruht = kopf === soll && Math.abs(eile) < 2; if (ruht !== steht){ steht = ruht; if (fein < 1) miss(); }
  const jetzig = [a, ka, ...w.map(x => x.toFixed(3))].join();
  mess?.push([performance.timeOrigin + jetzt, kopf, scharf]);
  if (jetzig === zuletzt){ if (++still > 40 && !offen.length && (bereit || !film)){ cancelAnimationFrame(laeuft); laeuft = 0; } return; }      // steht still: nichts zu tun
  zuletzt = jetzig; still = 0;
  t.forEach((x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x || ganz); });
  gl.uniform4f(gewichte, ...w); gl.uniform1i(vollOrt, film?.voll ? 1 : 0); gl.viewport(0, 0, leinwand.width, leinwand.height); gl.drawArrays(gl.TRIANGLES, 0, 3);
  // Ohne Grafikkarte ist das Malen mühsam, dann malt er gröber. Bringt das nichts, liegt es nicht daran (zum Beispiel am Stromsparen), und er malt wieder genau
  mittel += (Math.min(dt, .05) - mittel) * .05; schau -= dt;
  if (schau < 0 && mittel > .022){
    if (fein < 1 && mittel > vorhin * .88){ fein /= .6; schau = Infinity; } else if (fein > .4){ vorhin = mittel; fein *= .6; schau = 1; } else schau = Infinity;
    miss();
  }
}
function weiter(){ still = 0; if (!laeuft && da && gl){ uhr = performance.now(); laeuft = requestAnimationFrame(takt); } }

let vorbei = false;
const schief = e => { if (!vorbei){ vorbei = true; gl = null; cancelAnimationFrame(laeuft); postMessage({ fehler: String(e?.message || e) }); } };
self.onmessage = async ({ data: d }) => {
  try {
    if (d.leinwand){ leinwand = d.leinwand; richteEin(); }
    if (d.groesse){ groesse = d.groesse; miss(); weiter(); }
    if (d.klein) await ladeKlein(d.klein);
    if (d.scharf) await ladeScharf(d.scharf);
    if ("soll" in d){ soll = d.soll; weiter(); }
    if (d.steh){ cancelAnimationFrame(laeuft); laeuft = 0; }
    if (d.miss){ if (mess){ postMessage({ mess, grafik: grafik(), grenze, fein, malt: [leinwand.width, leinwand.height] }); } mess = []; }
  } catch (e){ schief(e); }
};
