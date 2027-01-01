// Zeigt den Film Bild für Bild: packt die nächsten Bilder schon vorher aus und malt sie genau im Takt des Bildschirms, dazwischen weich überblendet.
// Ein <video> ruckelt, wenn man es ständig bremst, beschleunigt und zurückspult. Kann der Browser das hier nicht, übernimmt abspieler.js.
// Die Videos brauchen alle paar Bilder ein ganzes Bild und keine Rückgriffe auf spätere (x264: -g 10 -bf 0).
const WINK = 6, RUHE_TEMPO = 20;                       // in der Schleife: dort beginnt das Winken · Bilder je Sekunde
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

const ECKEN = `#version 300 es
out vec2 o; void main(){ vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; o = vec2(p.x, 1. - p.y); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
// Die meisten Browser geben die Bilder so heraus, wie sie im Video stehen: erst die Helligkeit, darunter halb so groß die zwei Farben. Das ist klein und schnell, in echte Farben rechnet es erst die Grafikkarte
const FARBE = zerteilt => `#version 300 es
precision highp float; uniform sampler2D a, b, c, d; uniform vec4 w; uniform vec2 r; in vec2 o; out vec4 f;
${zerteilt ? `vec3 h(sampler2D t){ vec2 u = vec2(clamp(o.x * .5, r.x, .5 - r.x), clamp(o.y / 3. + 2. / 3., 2. / 3. + r.y, 1. - r.y)); return vec3(texture(t, vec2(o.x, min(o.y / 1.5, 2. / 3. - r.y))).r, texture(t, u).r, texture(t, u + vec2(.5, 0.)).r); }
vec3 fertig(vec3 x){ x = (x - vec3(16., 128., 128.) / 255.) * vec3(1.16438, 1., 1.); return vec3(x.r + 1.79274 * x.b, x.r - .21325 * x.g - .53291 * x.b, x.r + 2.1124 * x.g); }`
: "vec3 h(sampler2D t){ return texture(t, o).rgb; } vec3 fertig(vec3 x){ return x; }"}
void main(){ vec3 x = h(a) * w.x; if (w.y > 0.) x += h(b) * w.y; if (w.z > 0.) x += h(c) * w.z; if (w.w > 0.) x += h(d) * w.w; f = vec4(fertig(x), 1.); }`;

export const kannSpulen = () => "VideoDecoder" in self && "EncodedVideoChunk" in self;

// kaputt(fehler): wenn es mittendrin nicht mehr geht
export function baueSpuler(kiste, kaputt){
  const leinwand = document.createElement("canvas"), gl = leinwand.getContext("webgl2", { alpha: false, antialias: false, depth: false });
  if (!gl) throw new Error("Kein WebGL");
  let gewichte, zerteilt, viele = 32, breit = 0, hoch = 0, zuletzt = "", fein = 1, mittel = .016, vorhin = 0, schau = 3;      // viele: so viele Bilder liegen höchstens bereit · fein: so genau malt er · mittel: so lange dauert ein Takt
  function richteEin(bild){                            // erst beim ersten Bild ist klar, wie der Browser sie herausgibt
    zerteilt = bild.format === "I420"; if (zerteilt) viele = 64; breit = bild.displayWidth; hoch = bild.displayHeight; miss();
    const prog = gl.createProgram();
    for (const [art, text] of [[gl.VERTEX_SHADER, ECKEN], [gl.FRAGMENT_SHADER, FARBE(zerteilt)]]){ const s = gl.createShader(art); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(prog, s); }
    gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error("WebGL: " + gl.getProgramInfoLog(prog));
    gl.useProgram(prog); ["a", "b", "c", "d"].forEach((n, i) => gl.uniform1i(gl.getUniformLocation(prog, n), i)); gewichte = gl.getUniformLocation(prog, "w");
    gl.uniform2f(gl.getUniformLocation(prog, "r"), .5 / breit, .5 / (hoch * 1.5)); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  }
  // Nie mehr Punkte malen, als man sieht
  function miss(){
    if (!breit) return; const k = fein * Math.min(1, Math.max(kiste.clientWidth / breit, kiste.clientHeight / hoch) * 1.035 * devicePixelRatio), b = Math.round(breit * k), h = Math.round(hoch * k);
    if (leinwand.width !== b || leinwand.height !== h){ leinwand.width = b; leinwand.height = h; zuletzt = ""; }
  }
  const waechter = new ResizeObserver(miss); waechter.observe(kiste);
  kiste.append(leinwand);

  let filme = [], vorrat = new Map(), gebaut = 0, gewollt = [], puffer = [], zu = false, jetzt = 0;      // vorrat: Bildnummer → Textur
  const schief = e => { if (!zu){ zu = true; kaputt(e); } };
  leinwand.addEventListener("webglcontextlost", () => schief(new Error("WebGL ist weg")));

  // ---------- Bilder auspacken ----------
  function platz(gruppe){
    if (gebaut < viele){
      const t = gl.createTexture(); gebaut++; gl.bindTexture(gl.TEXTURE_2D, t);
      for (const [was, wie] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, was, wie);
      if (zerteilt) gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R8, breit, hoch * 1.5);
      return t;
    }
    // Voll: weg mit einem Bild, das gerade keiner braucht
    for (const [nr, e] of vorrat) if (e.gruppe !== gruppe && !gewollt.includes(e.gruppe)){ vorrat.delete(nr); gl.bindTexture(gl.TEXTURE_2D, e.t); return e.t; }
  }
  const raeume = () => { for (const { t } of vorrat.values()) gl.deleteTexture(t); vorrat.clear(); gebaut = 0; };
  async function nimm(film, bild){
    const nr = Math.round(bild.timestamp / 1000), gruppe = film.gruppen.find(g => nr < g.bis), passt = () => !zu && !vorrat.has(nr) && gewollt.includes(gruppe);
    film.seit = performance.now();
    try {
      if (passt()){
        if (!breit) richteEin(bild);
        const daten = zerteilt && (puffer.pop() ?? new Uint8Array(breit * hoch * 1.5)); if (daten) await bild.copyTo(daten);
        gl.activeTexture(gl.TEXTURE0); const t = passt() && platz(gruppe);
        if (t){
          if (daten) for (const [x, y, b, h, ab] of [[0, 0, breit, hoch, 0], [0, hoch, breit / 2, hoch / 2, breit * hoch], [breit / 2, hoch, breit / 2, hoch / 2, breit * hoch * 1.25]]) gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, b, h, gl.RED, gl.UNSIGNED_BYTE, daten, ab);
          else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bild);
          vorrat.set(nr, { t, gruppe });
        }
        if (daten) puffer.push(daten);
      }
    } catch (e){ schief(e); }
    gruppe.offen--; film.offen--; bild.close();
  }
  function packAus(film, g){
    for (let nr = g.von; nr < g.bis; nr++) film.packer.decode(new EncodedVideoChunk({ type: nr === g.von ? "key" : "delta", timestamp: nr * 1000, data: film.daten[nr - film.von] }));
    g.offen += g.bis - g.von; film.offen += g.bis - g.von; film.seit = jetzt;
  }
  // wuensche: [Film, Bild, so viele davor oder danach auch], das Wichtigste zuerst
  function besorge(wuensche){
    gewollt = []; let summe = 0;
    for (const [f, bild, weit] of wuensche){
      const film = filme[f]; if (!film) continue;
      const alle = film.gruppen, nr = film.von + (f ? klemme(Math.floor(bild), 0, film.zahl - 1) : Math.floor(bild) % film.zahl); let i = alle.findIndex(g => nr < g.bis);
      for (let da = weit < 0 ? nr - alle[i].von : alle[i].bis - nr;; da += alle[i].bis - alle[i].von){
        const g = alle[i]; if (!gewollt.includes(g)){ if ((summe += g.bis - g.von) > viele) return hole(); gewollt.push(g); }
        i += weit < 0 ? -1 : 1; if (da > Math.abs(weit) || f && !alle[i]) break; i = (i + alle.length) % alle.length;
      }
    }
    hole();
  }
  function hole(){
    for (const g of gewollt){
      if (g.film.offen < 16 && !g.film.spuelt && !g.offen && !g.nummern.every(nr => vorrat.has(nr))) packAus(g.film, g);
    }
    // Manche Browser behalten die letzten Bilder, bis man nachfragt
    for (const film of filme) if (film?.offen && !film.spuelt && jetzt - film.seit > 25){ film.spuelt = true; film.packer.flush().then(() => { film.spuelt = false; }, () => {}); }
  }

  // ---------- Malen ----------
  // lagen: [Film, Bild, Deckkraft]. Ein Bild zwischen zweien ist eine Mischung. Fehlt eins noch, nimmt er das nächste, das da ist
  function male(lagen){
    const was = [];
    for (const [f, bild, kraft, hart = 1] of lagen){
      const film = filme[f]; if (!film || kraft <= 0) continue;
      const nr = i => film.von + (f ? klemme(i, 0, film.zahl - 1) : (i + film.zahl) % film.zahl), a = Math.floor(bild), rest = klemme((bild - a - .5) * hart + .5), paar = [[a, 1 - rest], [a + 1, rest]].filter(x => x[1] > .004);
      if (paar.every(([i]) => vorrat.has(nr(i)))) for (const [i, w] of paar) was.push([vorrat.get(nr(i)).t, w * kraft, nr(i)]);
      else { const nah = Math.round(bild); for (let d = 0; d < 40; d++){ const i = [nah + d, nah - d].find(i => vorrat.has(nr(i))); if (i !== undefined){ was.push([vorrat.get(nr(i)).t, kraft, nr(i)]); break; } } }
    }
    const summe = was.reduce((s, x) => s + x[1], 0); if (!summe) return false;
    const w = [0, 1, 2, 3].map(i => (was[i]?.[1] ?? 0) / summe), jetzig = was.map(x => x[2]) + "|" + w; if (jetzig === zuletzt) return true; zuletzt = jetzig;      // steht still: nichts zu tun
    was.forEach(([t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); });
    for (let i = was.length; i < 4; i++){ gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, was[0][0]); }
    gl.uniform4f(gewichte, ...w); gl.viewport(0, 0, leinwand.width, leinwand.height); gl.drawArrays(gl.TRIANGLES, 0, 3);
    return true;
  }

  let ruhe = 0, altes = 0, neu = 1, winkt = false, flug = 0, mitte = null, kopf = 0, tempo = 0, sollte = 0, richtung = 1;      // neu: so weit ist er zum Winken übergeblendet · flug: 0 Schleife, 1 Film
  return {
    // f: 0 Schleife am Anfang, 1 der Film
    async lade(f, datei){
      const { daten, ganze, art } = zerlege(await datei.arrayBuffer()); if (zu) return;
      // Auspacken lieber ohne Grafikkarte: Dann dürfen viele Bilder auf einmal bereitliegen. Nicht jedes Handy kann das
      const geht = async a => (await VideoDecoder.isConfigSupported(a).catch(() => ({}))).supported && a;
      const wie = await geht({ ...art, hardwareAcceleration: "prefer-software" }) || await geht(art); if (!wie) throw new Error("Der Browser kann das Video nicht auspacken");
      if (zu) return;
      const von = f * 10000, film = { daten, von, zahl: daten.length, offen: 0, seit: 0, packer: new VideoDecoder({ output: b => nimm(film, b), error: schief }) };
      film.gruppen = ganze.map((g, i) => { const bis = ganze[i + 1] ?? daten.length; return { film, von: von + g, bis: von + bis, offen: 0, nummern: daten.slice(g, bis).map((_, j) => von + g + j) }; });
      film.packer.configure(wie); filme[f] = film;
    },
    // Einmal je Bildschirm-Takt. soll: dieses Bild des Films, auch dazwischen. fliegt: der Film läuft, sonst die Schleife
    zeige(soll, dt, fliegt){
      // Ohne Grafikkarte ist das Malen mühsam, dann malt er gröber. Bringt das nichts, liegt es nicht daran (zum Beispiel am Stromsparen), und er malt wieder genau
      mittel += (Math.min(dt, .05) - mittel) * .03; schau -= dt;
      if (schau < 0 && mittel > .022){
        if (fein < 1 && mittel > vorhin * .85){ fein /= .7; schau = Infinity; } else if (fein > .4){ vorhin = mittel; fein *= .7; schau = 2; } else schau = Infinity;
        miss();
      }
      jetzt = performance.now(); flug = klemme(flug + (fliegt ? dt : -dt) / .3); ruhe += dt * RUHE_TEMPO; neu = klemme(neu + dt / .25);
      // Steht er still, rückt er auf ein ganzes Bild, das ist am schärfsten. Sonst folgt er so weich, dass man keinen Sprung sieht
      const ziel = Math.abs(soll - sollte) < .01 ? Math.round(soll) : soll; sollte = soll;
      if (mitte === null || Math.abs(ziel - kopf) > 150 || !flug) mitte = kopf = ziel;
      const weich = 1 - Math.exp(-dt * 30), vorher = kopf; mitte += (ziel - mitte) * weich; kopf += (mitte - kopf) * weich;
      if (Math.abs(ziel - kopf) < .004) mitte = kopf = ziel;
      if (Math.abs(ziel - kopf) > .3) richtung = Math.sign(ziel - kopf);
      tempo += (Math.abs(kopf - vorher) - tempo) * .2;
      if (winkt){ const g = filme[0]?.gruppen.find(g => WINK < g.bis); if (g?.nummern.every(nr => vorrat.has(nr))){ altes = ruhe; ruhe = WINK; neu = 0; winkt = false; } }
      besorge(flug ? [[1, kopf, richtung * 6], ...(flug < 1 ? [[0, ruhe, 4]] : []), [1, kopf, richtung * 40]] : [[0, ruhe, 4], ...(winkt ? [[0, WINK, 2]] : []), [1, 0, 6], [0, ruhe, 16]]);
      // Je schneller es geht, desto weniger wird gemischt, sonst wird es unscharf
      const an = male([...(flug < 1 ? neu < 1 && !flug ? [[0, altes + neu * 5, 1 - neu], [0, ruhe, neu]] : [[0, ruhe, 1 - flug]] : []), [1, kopf, flug, 1 + klemme(tempo) * 1.5]]);
      if (an) leinwand.classList.add("an");
    },
    get da(){ return !!filme[1]; },
    winken(){ if (!flug) winkt = true; },
    steh: raeume,                                      // gerade nicht zu sehen: gibt den Speicher frei
    weg(){
      zu = true; waechter.disconnect(); for (const f of filme) if (f && f.packer.state !== "closed") f.packer.close();
      raeume(); filme = []; gl.getExtension("WEBGL_lose_context")?.loseContext(); leinwand.remove();
    }
  };
}
