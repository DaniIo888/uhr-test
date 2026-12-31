// Kleiner eigener 3D-Motor für den Film auf der Startseite, direkt auf WebGL2.
// Er kennt nur: Programme, Netze, Texturen, Bildspeicher und die Reihenfolge der Durchgänge. Das Aussehen steckt in licht.js, himmel.js und nach.js.
import * as LICHT from "/film/licht.js";
const { KOPF, LICHT_GLSL, SCHATTEN_F, HIMMEL_V, HIMMEL_F, VOLUMEN_F, MISCHE_F } = LICHT;

// ---------- Rechnen mit Matrizen (spaltenweise wie in WebGL) ----------
export const mal = (a, b) => { const o = new Array(16); for (let s = 0; s < 4; s++) for (let z = 0; z < 4; z++) o[s * 4 + z] = a[z] * b[s * 4] + a[4 + z] * b[s * 4 + 1] + a[8 + z] * b[s * 4 + 2] + a[12 + z] * b[s * 4 + 3]; return o; };
export const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], plus = (a, b, t = 1) => [a[0] + b[0] * t, a[1] + b[1] * t, a[2] + b[2] * t];
export const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], punkt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const norm = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const EINS = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
// Verschieben, drehen (erst z, dann x, dann y) und vergrößern in einem
export function stelle([x, y, z], [rx, ry, rz] = [0, 0, 0], g = 1){
  const [gx, gy, gz] = Array.isArray(g) ? g : [g, g, g], a = Math.cos(rx), b = Math.sin(rx), c = Math.cos(ry), d = Math.sin(ry), e = Math.cos(rz), f = Math.sin(rz);
  return [(c * e + d * b * f) * gx, a * f * gx, (c * b * f - d * e) * gx, 0, (d * b * e - c * f) * gy, a * e * gy, (d * f + c * b * e) * gy, 0, d * a * gz, -b * gz, c * a * gz, 0, x, y, z, 1];
}
// Blick von ort nach ziel, rolle kippt die Kamera zur Seite
export function schaue(ort, ziel, rolle = 0){
  const z = norm(minus(ort, ziel)), oben = Math.abs(z[1]) > .999 ? [0, 0, -Math.sign(z[1])] : [0, 1, 0]; let x = norm(kreuz(oben, z)), y = kreuz(z, x);
  if (rolle){ const c = Math.cos(rolle), s = Math.sin(rolle), n = x.map((w, i) => w * c + y[i] * s); y = y.map((w, i) => w * c - x[i] * s); x = n; }
  return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -punkt(x, ort), -punkt(y, ort), -punkt(z, ort), 1];
}
// winkel: senkrechter Bildwinkel in Grad. sx, sy: schiebt das Bild, 1 ist eine halbe Bildbreite oder -höhe
export function perspektive(winkel, seiten, nah, fern, sx = 0, sy = 0){ const f = 1 / Math.tan(winkel * Math.PI / 360); return [f / seiten, 0, 0, 0, 0, f, 0, 0, -sx, -sy, (fern + nah) / (nah - fern), -1, 0, 0, 2 * fern * nah / (nah - fern), 0]; }
const gerade = (r, nah, fern) => [1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, 2 / (nah - fern), 0, 0, 0, (fern + nah) / (nah - fern), 1];
export function kehre(m){
  const [a, b, c, d, e, f, g, h, i, j, k, l, n, o, p, q] = m, A = a * f - b * e, B = a * g - c * e, C = a * h - d * e, D = b * g - c * f, E = b * h - d * f, F = c * h - d * g;
  const G = i * o - j * n, H = i * p - k * n, I = i * q - l * n, J = j * p - k * o, K = j * q - l * o, L = k * q - l * p, t = 1 / (A * L - B * K + C * J + D * I - E * H + F * G);
  return [f * L - g * K + h * J, c * K - b * L - d * J, o * F - p * E + q * D, k * E - j * F - l * D, g * I - e * L - h * H, a * L - c * I + d * H, p * C - n * F - q * B, i * F - k * C + l * B, e * K - f * I + h * G, b * I - a * K - d * G, n * E - o * C + q * A, j * C - i * E - l * A, f * H - e * J - g * G, a * J - b * H + c * G, o * B - n * D - p * A, i * D - j * B + k * A].map(x => x * t);
}

// ---------- Qualität ----------
// punkte: so viele Bildpunkte höchstens. glatt: Kantenglättung (so viele Proben je Punkt, wenn die Grafikkarte es kann). schatten: Größe der Schattenkarten. teiler: Nebel und Wolken in kleinerer Auflösung
export const STUFEN = [
  { name: "niedrig", punkte: 6e5, glatt: 2, schatten: 1024, weitSchatten: true, teiler: 3, schritte: 8, scharf: false, schleier: false, glanz: 4 },
  { name: "mittel", punkte: 13e5, glatt: 4, schatten: 1536, weitSchatten: true, teiler: 2, schritte: 12, scharf: false, schleier: true, glanz: 5 },
  { name: "hoch", punkte: 26e5, glatt: 4, schatten: 2048, weitSchatten: true, teiler: 2, schritte: 20, scharf: true, schleier: true, glanz: 6 }
];

const DREIECK = `#version 300 es
out vec2 vUv; void main(){ vUv = vec2(gl_VertexID << 1 & 2, gl_VertexID & 2); gl_Position = vec4(vUv * 2. - 1., 1., 1.); }`;

// Hilfen für die Shader, bevor sie übersetzt werden.
// 1. Ohne diese Angaben rechnen manche Handys bei Bildern nur grob, dann stimmen Tiefe und helle Farben nicht
const GENAU = "precision highp sampler2D; precision highp sampler3D; precision highp sampler2DArray; precision highp sampler2DShadow;\n";
// 2. Schirmbilder sind so groß wie die Seite. Ist die Grafikkarte zu langsam, wird nur die Ecke unten links bemalt (siehe setzeTeil).
// Darum rechnet der Motor die Stelle im Bild selbst um: aus texture(uSzene, uv) wird uSzene_t(uv). Wichtig für alle Shader: Schirmbilder immer direkt mit ihrem Namen abfragen, nicht an eine Funktion übergeben
const SCHIRM = new Set(["uSzene", "uTiefe", "uVolumen", "uGlanz", "uUnscharf"]), FEST = new Set(["uWolkenKarte"]);
function richteEin(text, alleBilder){
  text = text.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, t => t.replace(/[^\n]+/g, " "));
  const namen = [...new Set([...text.matchAll(/uniform\s+(?:\w+p\s+)?sampler2D\s+([^;]+);/g)].flatMap(t => t[1].split(",").map(n => n.trim())))].filter(n => SCHIRM.has(n) || alleBilder && !FEST.has(n)), schirm = new Set(), krumm = [];
  for (const n of namen){
    text = text.replace(new RegExp(`\\btexture(Lod|Size)?\\s*\\(\\s*${n}\\s*,`, "g"), (t, art) => art === "Size" ? `${n}_g(` : art ? `${n}_l(` : `${n}_t(`);
    if (new RegExp(`\\b${n}\\b`).test(text.replace(/uniform\s+(?:\w+p\s+)?sampler2D\s[^;]+;/g, "").replace(new RegExp(`texelFetch\\s*\\(\\s*${n}\\b`, "g"), ""))) krumm.push(n);
    schirm.add(n);
  }
  const da = new Set();
  text = text.replace(/uniform\s+(?:\w+p\s+)?sampler2D\s+([^;]+);/g, (t, liste) => t + liste.split(",").map(n => n.trim()).filter(n => schirm.has(n) && !da.has(n) && da.add(n)).map(n => ` uniform vec4 ${n}_teil; uniform ivec2 ${n}_gross; vec4 ${n}_t(vec2 p){ return texture(${n}, min(p * ${n}_teil.xy, ${n}_teil.zw)); } vec4 ${n}_t(vec2 p, float b){ return texture(${n}, min(p * ${n}_teil.xy, ${n}_teil.zw), b); } vec4 ${n}_l(vec2 p, float l){ return textureLod(${n}, min(p * ${n}_teil.xy, ${n}_teil.zw), l); } ivec2 ${n}_g(int l){ return ${n}_gross.x > 0 ? ${n}_gross : textureSize(${n}, l); }`).join(""));
  return { text: text.replace(/^#version 300 es[^\n]*\n/, t => t + GENAU), schirm, krumm };
}

// ---------- Was ist überhaupt im Bild? ----------
// Kugel um alle Punkte eines Netzes: [x, y, z, Radius]
function kugelUm(ort){
  const a = [Infinity, Infinity, Infinity], b = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < ort.length; i++){ const k = i % 3, w = ort[i]; if (w < a[k]) a[k] = w; if (w > b[k]) b[k] = w; }
  const m = a.map((w, i) => (w + b[i]) / 2); let r = 0; for (let i = 0; i < ort.length; i += 3) r = Math.max(r, (ort[i] - m[0]) ** 2 + (ort[i + 1] - m[1]) ** 2 + (ort[i + 2] - m[2]) ** 2);
  return [...m, Math.sqrt(r) + .5];                      // .5: Platz für Wind
}
// Bleiben die Punkte dort, wo sie in form.ort stehen? Verschiebt der Vertex-Shader sie selbst (Knochen, fliegende Blöcke, viele Kopien), hilft die Kugel nicht
function stehtStill(vertex, form){
  if (form.mal || form.mitte || form.knochen || form.extra || Object.values(form).some(a => Array.isArray(a) && a[3])) return false;
  let v = vertex.replace(/\/\/[^\n]*/g, ""); const a = v.indexOf("void bloecke(");
  if (a >= 0){ let i = v.indexOf("{", a), tief = 0; do { tief += v[i] === "{" ? 1 : v[i] === "}" ? -1 : 0; i++; } while (tief && i < v.length); v = v.slice(0, a) + v.slice(i); }
  return !/\bu(?!Modell\b|Wehen\b)[A-Z]\w*|gl_(Instance|Vertex)ID/.test(v);
}
// Liegt die Kugel ganz außerhalb von dem, was die Matrix m zeigt?
function draussen(m, k, modell){
  const [x, y, z, r] = k, a = modell, wx = a[0] * x + a[4] * y + a[8] * z + a[12], wy = a[1] * x + a[5] * y + a[9] * z + a[13], wz = a[2] * x + a[6] * y + a[10] * z + a[14];
  const gr = r * Math.sqrt(Math.max(a[0] * a[0] + a[1] * a[1] + a[2] * a[2], a[4] * a[4] + a[5] * a[5] + a[6] * a[6], a[8] * a[8] + a[9] * a[9] + a[10] * a[10]));
  for (let i = 0; i < 3; i++) for (let s = -1; s < 2; s += 2){ const p = m[3] + s * m[i], q = m[7] + s * m[4 + i], t = m[11] + s * m[8 + i]; if (p * wx + q * wy + t * wz + m[15] + s * m[12 + i] < -gr * Math.sqrt(p * p + q * q + t * t)) return true; }
  return false;
}

// Wirft einen Fehler, wenn das Gerät den Film nicht zeigen kann. Dann bleibt das ruhige Bild
export function baueMotor(leinwand, stufeNr = 2){
  const gl = leinwand.getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" });
  if (!gl) throw new Error("Kein 3D");
  const ganzHdr = gl.getExtension("EXT_color_buffer_float"); if (!ganzHdr && !gl.getExtension("EXT_color_buffer_half_float")) throw new Error("Kein HDR");
  gl.getExtension("OES_texture_float_linear"); gl.getExtension("EXT_float_blend");
  const nebenher = gl.getExtension("KHR_parallel_shader_compile"), schief = gl.getExtension("EXT_texture_filter_anisotropic");
  let stufe = STUFEN[stufeNr];

  // ---------- Wenn der Browser die Grafik wegnimmt ----------
  // Das passiert auf Handys, wenn der Speicher knapp wird. Alles auf der Grafikkarte ist dann weg, der Motor malt nichts mehr und meldet es
  let verloren = false, meldung = null;
  const beimVerlust = e => { e.preventDefault(); if (verloren) return; verloren = true; meldung?.(); };
  leinwand.addEventListener("webglcontextlost", beimVerlust);

  // ---------- Programme ----------
  const programme = new Map(), warten = new Set();
  const nummer = f => f.split("\n").map((z, i) => `${i + 1}: ${z}`).join("\n");
  function programm(v, f){
    const schluessel = v + "\0" + f; if (programme.has(schluessel)) return programme.get(schluessel);
    const decke = v === DREIECK, texte = [richteEin(v, false), richteEin(f, decke)], schirm = new Set([...texte[0].schirm, ...texte[1].schirm]), krumm = [...texte[0].krumm, ...texte[1].krumm];
    if (krumm.length) nurGanz(`${krumm} wird im Shader nicht direkt abgefragt`);
    const p = gl.createProgram(), teile = [[gl.VERTEX_SHADER, texte[0].text], [gl.FRAGMENT_SHADER, texte[1].text]].map(([art, text]) => { const s = gl.createShader(art); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s); return s; });
    ORTE.forEach((name, i) => gl.bindAttribLocation(p, i, name)); gl.linkProgram(p); let gefragt = 0;
    // sofort: warten, bis es fertig ist. Sonst lieber ein paar Bilder ohne dieses Netz als ein Ruckler
    const e = { p, werte: null, bilder: null, fassung: -1, fertig(sofort = true){
      if (e.werte) return true; if (verloren) return false;
      if (!sofort && nebenher){ const t = performance.now(); if (t - gefragt < 60) return false; gefragt = t; if (!gl.getProgramParameter(p, nebenher.COMPLETION_STATUS_KHR)) return false; }
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)){ if (gl.isContextLost()) return false; teile.forEach((s, i) => { if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s) + "\n" + nummer(texte[i].text)); }); throw new Error("Shader: " + gl.getProgramInfoLog(p)); }
      e.werte = []; e.bilder = [];
      for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++){
        const u = gl.getActiveUniform(p, i), name = u.name.replace("[0]", ""), wo = gl.getUniformLocation(p, u.name); if (/_(teil|gross)$/.test(name)) continue;
        if (BILDER.has(u.type)) e.bilder.push({ name, wo, einheit: e.bilder.length, schirm: schirm.has(name), teil: gl.getUniformLocation(p, name + "_teil"), gross: gl.getUniformLocation(p, name + "_gross"), w: null, b: 0, h: 0 }); else e.werte.push({ name, art: u.type, wo, zahl: u.size, eigen: true });
      }
      teile.forEach(s => gl.deleteShader(s)); warten.delete(e); return true;
    } };
    warten.add(e); programme.set(schluessel, e); return e;
  }
  const BILDER = new Set([gl.SAMPLER_2D, gl.SAMPLER_2D_ARRAY, gl.SAMPLER_2D_SHADOW, gl.SAMPLER_3D, gl.SAMPLER_CUBE]);
  // Wartet, bis die Grafikkarte alle Programme übersetzt hat, ohne die Seite anzuhalten
  async function bereit(){
    while (nebenher && !verloren && [...warten].some(e => !gl.getProgramParameter(e.p, nebenher.COMPLETION_STATUS_KHR))) await new Promise(r => setTimeout(r, 30));
    for (const e of [...warten]){ e.fertig(); if (!nebenher) await new Promise(r => setTimeout(r)); }
  }
  // Was ist auf der Grafikkarte gerade eingestellt? Nur was sich ändert, wird neu gesetzt. bild() vergisst alles, falls jemand anders dazwischen gemalt hat
  let aktiv = null, notiz = [], an = new Map(), masse = "", misch = "", tiefe = null, fassung = 0;
  const vergiss = () => { aktiv = null; notiz = []; an.clear(); masse = misch = ""; tiefe = null; };
  const schalte = (was, wie) => { if (an.get(was) !== wie){ an.set(was, wie); wie ? gl.enable(was) : gl.disable(was); } };
  const schreibeTiefe = w => { if (tiefe !== w) gl.depthMask(tiefe = w); };
  const mische = (a, b) => { schalte(gl.BLEND, true); if (misch !== a + " " + b){ misch = a + " " + b; gl.blendFunc(a, b); } };
  const rahmen = (b, h) => { if (masse !== b + " " + h){ masse = b + " " + h; gl.viewport(0, 0, b, h); } };
  function setze(u, w){
    switch (u.art){
      case gl.FLOAT: u.zahl > 1 ? gl.uniform1fv(u.wo, w) : gl.uniform1f(u.wo, w); break;
      case gl.FLOAT_VEC2: gl.uniform2fv(u.wo, w); break;
      case gl.FLOAT_VEC3: gl.uniform3fv(u.wo, w); break;
      case gl.FLOAT_VEC4: gl.uniform4fv(u.wo, w); break;
      case gl.FLOAT_MAT4: gl.uniformMatrix4fv(u.wo, false, w); break;
      case gl.FLOAT_MAT3: gl.uniformMatrix3fv(u.wo, false, w); break;
      case gl.INT_VEC2: gl.uniform2iv(u.wo, w); break;
      default: u.zahl > 1 ? gl.uniform1iv(u.wo, w) : gl.uniform1i(u.wo, w);
    }
  }
  // Setzt alle Werte, die das Programm braucht: zuerst die eigenen, sonst die vom ganzen Bild. Die gemeinsamen nur einmal je Programm und Durchgang (fassung)
  function nimm(e, eigene, alle, sofort = true){
    if (!e.fertig(sofort)) return false;
    if (aktiv !== e){ gl.useProgram(e.p); aktiv = e; if (e.fassung < 0) for (const u of e.bilder) gl.uniform1i(u.wo, u.einheit); }
    const neu = e.fassung !== alle.fassung; e.fassung = alle.fassung;
    for (const u of e.werte){
      let w = eigene?.[u.name]; if (w !== undefined && w !== null) u.eigen = true; else { if (!neu && !u.eigen) continue; u.eigen = false; w = alle[u.name]; if (w === undefined || w === null) continue; }
      setze(u, w);
    }
    for (const u of e.bilder){
      const w = eigene?.[u.name] ?? alle[u.name]; if (!w) continue;
      if (notiz[u.einheit] !== w){ gl.activeTexture(gl.TEXTURE0 + u.einheit); gl.bindTexture(w.art, w.t); notiz[u.einheit] = w; }
      if (!u.schirm){ if (w.geteilt) nurGanz(u.name + " ist ein Schirmbild, steht aber nicht in SCHIRM (motor.js)"); continue; }
      const [b, h] = w.geteilt ? benutzt(w) : [0, 0]; if (u.w === w && u.b === b && u.h === h) continue; u.w = w; u.b = b; u.h = h;
      if (u.teil) b ? gl.uniform4f(u.teil, b / w.breite, h / w.hoch, (b - .5) / w.breite, (h - .5) / w.hoch) : gl.uniform4f(u.teil, 1, 1, 1e9, 1e9);
      if (u.gross) gl.uniform2i(u.gross, b, h);
    }
    return true;
  }

  // ---------- Texturen und Bildspeicher ----------
  const klammer = (art, naheliegend, mips, wiederholt) => {
    gl.texParameteri(art, gl.TEXTURE_MAG_FILTER, naheliegend ? gl.NEAREST : gl.LINEAR); gl.texParameteri(art, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : naheliegend ? gl.NEAREST : gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(art, k, wiederholt ? gl.REPEAT : gl.CLAMP_TO_EDGE);
  };
  const binde = x => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(x.art, x.t); notiz[0] = x; gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); return x; };
  // Ein Bild oder Canvas als Textur. farbe: Werte sind sRGB. Oben im Bild ist v = 0. alt: Textur, die ersetzt wird
  function textur(quelle, { farbe = true, pixel = false, mips = false, wiederholt = false, alt = null } = {}){
    const x = binde(alt || { t: gl.createTexture(), art: gl.TEXTURE_2D });
    gl.texImage2D(x.art, 0, farbe ? gl.SRGB8_ALPHA8 : gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, quelle); if (mips) gl.generateMipmap(x.art); klammer(x.art, pixel, mips, wiederholt);
    x.breite = quelle.width; x.hoch = quelle.height; return x;
  }
  // Viele gleich große Bilder übereinander, zum Beispiel alle Blöcke. daten: Uint8Array mit allen Schichten
  function stapel(daten, kante, schichten, { farbe = true } = {}){
    const x = binde({ t: gl.createTexture(), art: gl.TEXTURE_2D_ARRAY });
    gl.texImage3D(x.art, 0, farbe ? gl.SRGB8_ALPHA8 : gl.RGBA8, kante, kante, schichten, 0, gl.RGBA, gl.UNSIGNED_BYTE, daten); gl.generateMipmap(x.art); klammer(x.art, false, true, true);
    if (schief) gl.texParameterf(x.art, schief.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(schief.MAX_TEXTURE_MAX_ANISOTROPY_EXT))); return x;
  }
  function leer(breite, hoch, innen, naheliegend){ const x = binde({ t: gl.createTexture(), art: gl.TEXTURE_2D, breite, hoch }); gl.texStorage2D(x.art, 1, innen, breite, hoch); klammer(x.art, naheliegend, false, false); return x; }
  function speicher(bild, tiefe){
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    if (bild) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, bild.t, 0); else { gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); }
    if (tiefe) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tiefe.t, 0);
    return { f, bild, tiefe, breite: (bild || tiefe).breite, hoch: (bild || tiefe).hoch };
  }
  let malt = false;                                      // true, solange bild() läuft
  const ganzeZahl = w => Math.max(1, Math.round(w));
  // Bildspeicher zum Bemalen mit decke(). Wer ihn beim Malen anlegt (nach.js), bekommt ein Schirmbild, das mit setzeTeil() kleiner benutzt wird. Sonst ist er immer ganz voll
  function flaeche(b, h, { geteilt = malt, art = gl.RGBA16F } = {}){ const bild = leer(ganzeZahl(b), ganzeZahl(h), art, false); bild.geteilt = geteilt; return speicher(bild); }
  function wirfWeg(...ziele){ for (const z of ziele.flat()) if (z?.f){ gl.deleteFramebuffer(z.f); for (const t of [z.bild, z.tiefe]) if (t) gl.deleteTexture(t.t); for (const r of z.puffer || []) gl.deleteRenderbuffer(r); } notiz = []; }
  // Malt ein Dreieck über das ganze Ziel. ziel null: direkt auf die Seite
  const nackt = gl.createVertexArray();
  function decke(f, ziel, werte, mischen){
    const e = typeof f === "string" ? programm(DREIECK, f) : f;
    gl.bindFramebuffer(gl.FRAMEBUFFER, ziel ? ziel.f : null); rahmen(...(!ziel ? [leinwand.width, leinwand.height] : ziel.bild?.geteilt ? benutzt(ziel.bild) : [ziel.breite, ziel.hoch]));
    schalte(gl.DEPTH_TEST, false); schalte(gl.CULL_FACE, false); schreibeTiefe(false); if (mischen) mische(...mischen); else schalte(gl.BLEND, false);
    if (nimm(e, werte, alle)){ gl.bindVertexArray(nackt); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  }

  // ---------- Netze ----------
  // form: { ort: [Float32Array, 3], normale: [Int8Array, 3, true], … , index }. Dritter Wert true: ganze Zahlen werden zu 0 bis 1 (oder -1 bis 1)
  // vertex: GLSL mit void form(inout vec3 ort, inout vec3 normale), darf eigene varyings (out) füllen
  // stoff: GLSL mit void stoff(inout Stoff s). frei: GLSL mit vec4 frei(), dann ohne Licht (Funken, Leuchten), Farbe schon mit Deckkraft malgenommen
  // Netze außerhalb vom Bild werden ausgelassen. Der Motor rechnet dafür eine Kugel um form.ort, wenn der Vertex-Shader die Punkte nicht selbst verschiebt.
  //   kugel: [x, y, z, Radius]: eigene Kugel (vor uModell), auch später über netz.kugel. immer: true: nie auslassen
  // dicht: true: Das Netz hat ganz sicher keine Löcher. Das spart auf Handys viel Zeit
  const netze = [];
  const TYPEN = new Map([[Float32Array, gl.FLOAT], [Int8Array, gl.BYTE], [Uint16Array, gl.UNSIGNED_SHORT], [Uint8Array, gl.UNSIGNED_BYTE]]);
  function puffer(form){
    const vao = gl.createVertexArray(), alt = [], lager = {}; gl.bindVertexArray(vao); let zahl = 0;
    const lege = (name, art, werte) => { const b = gl.createBuffer(); alt.push(b); gl.bindBuffer(art, b); gl.bufferData(art, werte, gl.STATIC_DRAW); lager[name] = { b, art, bytes: werte.byteLength, typ: werte.constructor }; };
    for (const [name, a] of Object.entries(form)) if (name !== "index" && name !== "mal"){
      const [werte, je, voll = false, proStueck = 0] = a, i = ORTE.indexOf(name); if (i < 0) throw new Error("Unbekannt: " + name);
      lege(name, gl.ARRAY_BUFFER, werte); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, je, TYPEN.get(werte.constructor) ?? gl.UNSIGNED_BYTE, voll, 0, 0);
      if (proStueck) gl.vertexAttribDivisor(i, proStueck); else zahl = werte.length / je;
    }
    let typ = 0;
    if (form.index){ lege("index", gl.ELEMENT_ARRAY_BUFFER, form.index); zahl = form.index.length; typ = form.index instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT; }
    gl.bindVertexArray(null); return { vao, zahl, typ, mal: form.mal || 0, alt, lager };
  }
  let nummerNetz = 0;
  function netz({ form, vertex = "", stoff, frei, werte = {}, schatten = !frei, doppelt = false, spaet = !!frei, addieren = false, reihe = 0, sichtbar = true, modell = EINS, loch = false, kugel = null, immer = false, dicht = false }){
    const v = `${KOPF}${VERTEX_KOPF}${vertex || "void form(inout vec3 ort, inout vec3 normale){}"}${VERTEX_HAUPT}`;
    const f = frei ? `${KOPF}${LICHT_GLSL}${FREI_KOPF}${frei}\nvoid main(){ aus = frei(); }` : `${KOPF}${LICHT_GLSL}${FRAGMENT_KOPF}${stoff}${spaet ? FRAGMENT_SPAET : dicht ? FRAGMENT_HAUPT.replace("if (s.deck < .5) discard;", "") : FRAGMENT_HAUPT}`;
    const um = form => immer ? null : kugel || (stehtStill(vertex, form) && form.ort ? kugelUm(form.ort[0]) : null);
    const n = {
      ...puffer(form), nr: ++nummerNetz, stand: 0, warm: false, kugel: um(form), weg_: false, werte: { uModell: modell, ...werte }, sichtbar, doppelt, spaet, addieren, reihe, schatten, haupt: programm(v, f), dunkel: null,
      // Neue Punkte. Sind es gleich viele wie vorher, werden sie nur überschrieben, das ist viel schneller
      tausche(form){
        if (this.weg_) return; this.stand++; this.kugel = um(form); const teile = Object.entries(form).filter(([k]) => k !== "mal").map(([k, a]) => [k, k === "index" ? a : a[0]]);
        if (teile.length === Object.keys(this.lager).length && teile.every(([k, w]) => this.lager[k]?.bytes === w.byteLength && this.lager[k].typ === w.constructor)){ this.mal = form.mal || 0; gl.bindVertexArray(this.vao); for (const [k, w] of teile){ const l = this.lager[k]; gl.bindBuffer(l.art, l.b); gl.bufferSubData(l.art, 0, w); } gl.bindVertexArray(null); }
        else { this.raeume(); Object.assign(this, puffer(form)); }
      },
      raeume(){ gl.deleteVertexArray(this.vao); this.alt.forEach(b => gl.deleteBuffer(b)); this.alt = []; }, weg(){ this.raeume(); },
      entferne(){ if (this.weg_) return; this.weg_ = true; this.raeume(); const i = netze.indexOf(this); if (i >= 0) netze.splice(i, 1); }
    };
    if (schatten) n.dunkel = programm(`${KOPF}#define SCHATTEN_PASS\n${VERTEX_KOPF}${vertex || "void form(inout vec3 ort, inout vec3 normale){}"}${VERTEX_HAUPT}`, loch ? `${KOPF}${LICHT_GLSL}${FRAGMENT_KOPF}${stoff}\nvoid main(){ Stoff s = leererStoff(); stoff(s); if (s.deck < .5) discard; }` : SCHATTEN_F);
    netze.push(n); netze.sort((a, b) => a.reihe - b.reihe); return n;
  }
  function zeichne(n, e, alle, hoechstens = Infinity){
    if (!nimm(e, n.werte, alle, false)) return;
    gl.bindVertexArray(n.vao); schalte(gl.CULL_FACE, !n.doppelt); const zahl = Math.min(n.zahl, hoechstens);
    if (n.typ) n.mal ? gl.drawElementsInstanced(gl.TRIANGLES, zahl, n.typ, 0, n.mal) : gl.drawElements(gl.TRIANGLES, zahl, n.typ, 0);
    else n.mal ? gl.drawArraysInstanced(gl.TRIANGLES, 0, zahl, n.mal) : gl.drawArrays(gl.TRIANGLES, 0, zahl);
  }
  // Viele Grafikkarten bauen ein Programm erst beim ersten Malen ganz fertig, das ruckelt. Darum malt jedes Netz sein erstes Dreieck schon vorher, einen Punkt groß
  let kalt = [];
  function waerme(welche, was, alle){ if (!kalt.length) return; let b = false; for (const n of kalt) if (welche(n)){ if (!b){ b = true; rahmen(1, 1); } was(n); zeichne(n, n[alle.dunkel ? "dunkel" : "haupt"], alle, 3); } }

  // ---------- Alle Bildspeicher, passend zur Größe ----------
  let z = null, karten = [], breite = 0, hoch = 0, wunsch = [2, 2, 1], teil = 1, nb = 0, nh = 0, gewarnt = false;
  // Kann die Grafikkarte dieses Format glätten und danach samt Tiefe in ein normales Bild umrechnen? Antwort: wie viele Proben, 0 für nein
  const geprueft = new Map();
  function proben(farbe, wie){
    const liste = f => [...(gl.getInternalformatParameter(gl.RENDERBUFFER, f, gl.SAMPLES) || [])].filter(n => n > 1), t = liste(gl.DEPTH_COMPONENT24), alle = liste(farbe).filter(n => t.includes(n)), n = alle.find(n => n <= wie) ?? alle.at(-1) ?? 0; if (!n) return 0;
    const k = farbe + " " + n; if (geprueft.has(k)) return geprueft.get(k); const vorher = gl.getError(); if (vorher) console.error("GL-Fehler schon vor dem Anlegen der Bilder: " + vorher);
    const roh = glaettung(farbe, n, 4, 4), ziel = speicher(leer(4, 4, farbe, true), leer(4, 4, gl.DEPTH_COMPONENT24, true)); let gut = true;
    for (const x of [roh, ziel]){ gl.bindFramebuffer(gl.FRAMEBUFFER, x.f); gut &&= gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; }
    if (gut){ rechneUm(roh, ziel, 4, 4); gut = !gl.getError(); } wirfWeg(roh, ziel); geprueft.set(k, gut ? n : 0); return gut ? n : 0;
  }
  function glaettung(farbe, n, b, h){
    const f = gl.createFramebuffer(), puffer = [[farbe, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]].map(([art, an]) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, art, b, h); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, an, gl.RENDERBUFFER, r); return r; });
    return { f, breite: b, hoch: h, puffer };
  }
  // Danach braucht niemand mehr das geglättete Bild. Das Handy spart sich so das Speichern
  function rechneUm(von, nach, b, h){ gl.bindFramebuffer(gl.READ_FRAMEBUFFER, von.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, nach.f); gl.blitFramebuffer(0, 0, b, h, 0, 0, b, h, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]); }
  function messe(b, h, dichte){
    wunsch = [b, h, dichte]; const s = Math.min(dichte, Math.sqrt(stufe.punkte / (b * h))); b = Math.max(2, Math.round(b * s)); h = Math.max(2, Math.round(h * s));
    // Auf Handys geht beim Scrollen die Adresszeile weg: Nur die Höhe ändert sich ein wenig. Dafür lohnt kein neuer Speicher, der Browser zieht das Bild glatt
    if (z && z.stufe === stufe && Math.abs(b / breite - 1) < .08 && Math.abs(h / hoch - 1) < .16 && (b === breite && h === hoch || wunsch[0] === z.von[0] && dichte === z.von[2])) return;
    if (verloren) return; raeume(); if (leinwand.width !== b) leinwand.width = b; if (leinwand.height !== h) leinwand.height = h; breite = b; hoch = h;
    // Ohne Bewegungsunschärfe braucht das Bild keine vierte Zahl je Punkt. Dann reicht das halb so große Format
    let farbe = ganzHdr && !stufe.schleier ? gl.R11F_G11F_B10F : gl.RGBA16F, viele = proben(farbe, stufe.glatt); if (!viele && farbe !== gl.RGBA16F) viele = proben(farbe = gl.RGBA16F, stufe.glatt);
    const schirm = (b, h, art) => flaeche(b, h, { geteilt: true, art }), t = leer(b, h, gl.DEPTH_COMPONENT24, true), bild = leer(b, h, farbe, false); bild.geteilt = t.geteilt = true; const szene = speicher(bild, t);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE && !gl.isContextLost()) throw new Error("Kein HDR");
    let fertig = null;                                   // zweites ganzes Bild, nur wenn nach.js es braucht
    z = { stufe, von: wunsch, szene, roh: viele ? glaettung(farbe, viele, b, h) : szene, volumen: schirm(b / stufe.teiler, h / stufe.teiler), bunt: schirm(b, h, farbe), get fertig(){ return fertig ||= schirm(b, h); }, get alle(){ return [szene, viele ? this.roh : null, this.volumen, this.bunt, fertig]; } };
    messeSchatten();
  }
  function messeSchatten(){
    if (karten.length && karten[0].kante === stufe.schatten && karten[1].kante === (stufe.weitSchatten ? stufe.schatten : 4)) return; wirfWeg(karten);
    karten = [stufe.schatten, stufe.weitSchatten ? stufe.schatten : 4].map(k => { const t = leer(k, k, gl.DEPTH_COMPONENT24, false); gl.texParameteri(t.art, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(t.art, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); return { ...speicher(null, t), kante: k, ab: null, alt: [], neu: [], alter: 0 }; });
  }
  // Gibt die großen Bildspeicher frei, zum Beispiel wenn der Film nicht zu sehen ist. bild() legt sie bei Bedarf wieder an
  function raeume(){ if (z) wirfWeg(z.alle); z = null; }
  messeSchatten();
  // Wie viel von einem Schirmbild wird gerade bemalt?
  const benutzt = x => nb === breite && nh === hoch ? [x.breite, x.hoch] : [Math.min(x.breite, ganzeZahl(x.breite * nb / breite)), Math.min(x.hoch, ganzeZahl(x.hoch * nh / hoch))];
  // s: Kantenlänge .5 bis 1. Kleiner malt schneller, die Speicher bleiben gleich groß. In Achterschritten, damit das Bild nicht ständig zittert
  function rechneTeil(){ const s = gewarnt ? 1 : teil; nb = s >= 1 ? breite : Math.min(breite, Math.max(2, Math.round(breite * s / 8) * 8)); nh = nb === breite ? hoch : Math.max(2, Math.round(hoch * nb / breite)); }
  function nurGanz(grund){ if (gewarnt) return; gewarnt = true; console.warn("Der Film kann nicht kleiner gemalt werden: " + grund); }

  // ---------- Ein ganzes Bild ----------
  let alle = { fassung: 0 }, nach = null, zuletzt = 0, erstes = true;
  const GEDULD = 60;                                     // liegen mehr Millisekunden zwischen zwei Bildern, wird jeder Schatten neu gemalt
  // Sonnensicht auf einen Ausschnitt. Rastet auf ganze Schattenpunkte ein, sonst flimmern die Ränder
  function schattenBlick(mitte, r, sonne, kante){
    const blick = schaue(sonne, [0, 0, 0]), m = [0, 1, 2].map(i => blick[i] * mitte[0] + blick[4 + i] * mitte[1] + blick[8 + i] * mitte[2]), schritt = 2 * r / kante;
    m[0] = Math.round(m[0] / schritt) * schritt; m[1] = Math.round(m[1] / schritt) * schritt; blick[12] = -m[0]; blick[13] = -m[1]; blick[14] = -m[2]; return mal(gerade(r, -160, 160), blick);
  }
  // Hat sich seit der letzten Karte etwas geändert? 0 nichts, 1 nur die Zeit (Wind), 2 ein Netz. Vergleicht alle Werte, die der Schatten-Shader benutzt
  function geaendert(k, liste, werte){
    const neu = k.neu; let i = 0, zeit = 0; const merke = w => { neu[i++] = w; };
    for (const n of liste){
      merke(n.nr); merke(n.stand); if (!n.dunkel.werte){ merke(-1); continue; }
      for (const u of n.dunkel.werte){ if (u.name === "uSichtProj" || u.name === "uFern") continue; if (u.name === "uZeit"){ zeit = 1; continue; } const w = n.werte[u.name] ?? werte[u.name]; if (w?.length) for (let j = 0; j < w.length; j++) merke(w[j]); else merke(w); }
      for (const u of n.dunkel.bilder) merke(n.werte[u.name]);
    }
    neu.length = i; const alt = k.alt; let anders = alt.length !== i; for (let j = 0; j < i && !anders; j++) anders = alt[j] !== neu[j]; return anders ? 2 : zeit;
  }
  // Muss diese Karte neu gemalt werden? Die nahe bei jeder Änderung. Die weite ist grob: bei kleinen Bewegungen reicht jedes zweite Bild, für Wind jedes vierte
  function veraltet(k, weit, ab, r, liste, werte, pause){
    k.alter++; if (pause || !k.ab) return true; let drehung = 0; for (let j = 0; j < 12; j++) drehung = Math.max(drehung, Math.abs(ab[j] - k.ab[j]) * (j % 4 === 2 ? 160 : r)); const weg = Math.max(Math.abs(ab[12] - k.ab[12]), Math.abs(ab[13] - k.ab[13]), Math.abs(ab[14] - k.ab[14])), was = geaendert(k, liste, werte);
    return weit ? drehung > 1e-3 || weg > .05 || k.alter >= 2 && (was === 2 || weg > 0 || drehung > 0) || k.alter >= 4 && was === 1 : drehung > 0 || weg > 0 || was > 0;
  }
  const malbar = [], entfernung = new Map();
  // werte: alles, was die Shader über das Bild wissen müssen (siehe KOPF in licht.js). schatten: [{ mitte, r }, { mitte, r }]
  function bild({ sicht, proj, vorher, werte, schatten }){
    if (verloren) return; if (!z || z.stufe !== stufe) messe(...wunsch); malt = true; vergiss(); rechneTeil();
    const sp = mal(proj, sicht), sonne = werte.uSchattenSonne || werte.uSonne, ab = schatten.slice(0, 2).map(({ mitte, r }, i) => schattenBlick(mitte, r, sonne, karten[i].breite)), jetzt = performance.now(), pause = erstes || jetzt - zuletzt > GEDULD; zuletzt = jetzt;
    const kopf = { ...werte, uSicht: sicht, uProj: proj, uSichtProj: sp, uUmkehr: kehre(sp), uVorher: vorher || sp, uBild: [nb, nh], uSchritte: stufe.schritte, uStufe: STUFEN.indexOf(stufe) }; if (werte.uPixel) kopf.uPixel = werte.uPixel * hoch / nh;
    gl.cullFace(gl.BACK); gl.frontFace(gl.CCW); gl.depthFunc(gl.LEQUAL); gl.clearDepth(1);
    kalt = netze.filter(n => !n.warm).slice(0, erstes ? Infinity : 2);
    // 1. Was sieht die Sonne? Alles andere liegt im Schatten
    for (let i = 0; i < (stufe.weitSchatten && ab[1] ? 2 : 1); i++){
      const k = karten[i]; if ((werte.uSonnenschein ?? 1) <= 0){ k.ab = null; if (!erstes) continue; }
      const liste = netze.filter(n => n.sichtbar && n.dunkel && (i === 0 || n.schatten !== "nah") && !(n.kugel && draussen(ab[i], n.kugel, n.werte.uModell)));
      if (!veraltet(k, i === 1, ab[i], schatten[i].r, liste, werte, pause)) continue; geaendert(k, liste, werte); [k.alt, k.neu] = [k.neu, k.alt]; k.ab = ab[i]; k.alter = 0;
      const dunkel = { ...kopf, uSichtProj: ab[i], uFern: i, fassung: ++fassung, dunkel: true };
      gl.bindFramebuffer(gl.FRAMEBUFFER, k.f); schalte(gl.BLEND, false); schalte(gl.DEPTH_TEST, true); schreibeTiefe(true); schalte(gl.POLYGON_OFFSET_FILL, true); gl.polygonOffset(1.5, 3);
      if (!i) waerme(n => n.dunkel, () => {}, dunkel);
      rahmen(k.breite, k.hoch); gl.clear(gl.DEPTH_BUFFER_BIT); for (const n of liste) zeichne(n, n.dunkel, dunkel);
      schalte(gl.POLYGON_OFFSET_FILL, false);
    }
    const [A, B] = [karten[0].ab || ab[0], karten[1].ab || ab[1] || ab[0]];
    alle = { ...kopf, uSchattenA: A, uSchattenB: B, uSchattenR: [schatten[0].r, (schatten[1] || schatten[0]).r, 1 / karten[0].breite, stufe.weitSchatten ? 1 : 0], uKarteA: karten[0].tiefe, uKarteB: karten[1].tiefe, fassung: ++fassung };
    // 2. Alles Feste mit Licht, das Nahe zuerst (was dahinter liegt, muss die Grafikkarte dann nicht mehr ausrechnen), dann der Himmel
    gl.bindFramebuffer(gl.FRAMEBUFFER, z.roh.f); schalte(gl.DEPTH_TEST, true); schreibeTiefe(true); schalte(gl.BLEND, false); waerme(n => !n.spaet, () => {}, alle);
    rahmen(nb, nh); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    malbar.length = 0; const [ax, ay, az] = werte.uKamera || [0, 0, 0];
    for (const n of netze) if (n.sichtbar && !n.spaet){ const k = n.kugel, m = n.werte.uModell; if (k && draussen(sp, k, m)) continue; malbar.push(n); entfernung.set(n, k ? Math.max(0, Math.floor((Math.hypot(m[0] * k[0] + m[4] * k[1] + m[8] * k[2] + m[12] - ax, m[1] * k[0] + m[5] * k[1] + m[9] * k[2] + m[13] - ay, m[2] * k[0] + m[6] * k[1] + m[10] * k[2] + m[14] - az) - k[3]) / 8)) : 0); }
    malbar.sort((a, b) => a.reihe - b.reihe || entfernung.get(a) - entfernung.get(b)); for (const n of malbar){ zeichne(n, n.haupt, alle); n.warm = true; } entfernung.clear();
    schalte(gl.CULL_FACE, false); schreibeTiefe(false); if (nimm(himmel, null, alle)){ gl.bindVertexArray(nackt); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    if (z.roh !== z.szene) rechneUm(z.roh, z.szene, nb, nh);
    alle.uSzene = z.szene.bild; alle.uTiefe = z.szene.tiefe; alle.uKlein = benutzt(z.volumen.bild); alle.fassung = ++fassung;
    // 3. Wolken, Nebel und Sonnenstrahlen in kleiner Auflösung, dann darüberlegen. Sagt licht.js, dass es gerade nichts davon gibt, genügt eine Kopie
    if (LICHT.volumenAus?.(alle)){ gl.bindFramebuffer(gl.READ_FRAMEBUFFER, z.szene.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, z.bunt.f); gl.blitFramebuffer(0, 0, nb, nh, 0, 0, nb, nh, gl.COLOR_BUFFER_BIT, gl.NEAREST); alle.uVolumen = klar; gl.bindFramebuffer(gl.FRAMEBUFFER, z.bunt.f); }
    else { decke(VOLUMEN_F, z.volumen); alle.uVolumen = z.volumen.bild; decke(MISCHE_F, z.bunt); }
    // 4. Durchsichtiges: Wasser, Funken, Staub. Tiefe wird im Shader verglichen
    schalte(gl.DEPTH_TEST, false); schreibeTiefe(false); const deck = n => mische(gl.ONE, n.addieren ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA); waerme(n => n.spaet, deck, alle); rahmen(nb, nh);
    for (const n of netze) if (n.sichtbar && n.spaet && !(n.kugel && draussen(sp, n.kugel, n.werte.uModell))){ deck(n); zeichne(n, n.haupt, alle); n.warm = true; }
    for (const n of kalt) if (n.haupt.werte) n.warm = true;
    // 5. Linse und Farben
    alle.uSzene = z.bunt.bild; alle.fassung = ++fassung; nach?.(z);
    // Diese Bilder braucht beim nächsten Mal niemand mehr, Handys müssen sie dann nicht erst laden. Nie vor dem Malen aufrufen: Safari würde das neue Bild wegwerfen
    for (const x of z.alle) if (x && x !== z.roh){ gl.bindFramebuffer(gl.FRAMEBUFFER, x.f); gl.invalidateFramebuffer(gl.FRAMEBUFFER, x.tiefe ? [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT] : [gl.COLOR_ATTACHMENT0]); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); malt = erstes = false;
  }
  const himmel = programm(HIMMEL_V, HIMMEL_F); programm(DREIECK, VOLUMEN_F); programm(DREIECK, MISCHE_F);
  const klar = binde({ t: gl.createTexture(), art: gl.TEXTURE_2D, breite: 1, hoch: 1 }); gl.texImage2D(klar.art, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255])); klammer(klar.art, true, false, false);

  // Alles weg, auch der Speicher der Grafikkarte. Danach ist der Motor nicht mehr zu gebrauchen
  function weg(){
    leinwand.removeEventListener("webglcontextlost", beimVerlust); if (!verloren){ for (const n of [...netze]) n.entferne(); raeume(); wirfWeg(karten); for (const e of programme.values()) gl.deleteProgram(e.p); gl.getExtension("WEBGL_lose_context")?.loseContext(); }
    verloren = true; netze.length = 0; programme.clear(); warten.clear();
  }
  return { gl, programm, vorab: f => programm(DREIECK, f), bereit, textur, stapel, flaeche, wirfWeg, decke, netz, messe, bild, raeume, weg,
    setzeNach(f){ nach = f; }, setzeTeil(s){ teil = Math.max(.5, Math.min(1, s)); }, beiVerlust(f){ meldung = f; if (verloren) f(); },
    get verloren(){ return verloren; }, get teil(){ return teil; }, get stufe(){ return stufe; }, get stufeNr(){ return STUFEN.indexOf(stufe); }, setzeStufe(nr){ if (STUFEN[nr] === stufe) return; stufe = STUFEN[nr]; messeSchatten(); },
    get groesse(){ return [breite, hoch]; }, get gemalt(){ return [nb, nh]; },
    get name(){ const x = gl.getExtension("WEBGL_debug_renderer_info"); return String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); } };
}

// ---------- Rahmen für die Shader der Netze ----------
const ORTE = ["ort", "normale", "uv", "daten", "licht", "mitte", "knochen", "extra"];
const VERTEX_KOPF = `in vec3 ort; in vec3 normale; in vec2 uv; in vec4 daten; in vec4 licht; in vec4 mitte; in vec4 knochen; in vec4 extra;
uniform mat4 uModell; uniform float uFern; out vec3 vOrt; out vec3 vNormale; out vec2 vUv;
`;
const VERTEX_HAUPT = `
void main(){
  vec3 o = ort, n = normale; vUv = uv; form(o, n);
  vec4 w = uModell * vec4(o, 1.); vOrt = w.xyz; vNormale = mat3(uModell) * n; gl_Position = uSichtProj * w;
}`;
const FRAGMENT_KOPF = `in vec3 vOrt; in vec3 vNormale; in vec2 vUv; out vec4 aus;
`;
const FREI_KOPF = `in vec3 vOrt; in vec3 vNormale; in vec2 vUv; out vec4 aus;
`;
const FRAGMENT_HAUPT = `
void main(){
  Stoff s = leererStoff(); s.normale = normalize(gl_FrontFacing ? vNormale : -vNormale); s.flach = s.normale; stoff(s);
  if (s.deck < .5) discard;
  aus = vec4(min(nebel(beleuchte(s, vOrt), vOrt), vec3(60.)), s.mit);
}`;
// Durchsichtig mit Licht, zum Beispiel Wasser: s.deck ist die Deckkraft
const FRAGMENT_SPAET = `
void main(){
  if (verdeckt(gl_FragCoord) > .99) discard;
  Stoff s = leererStoff(); s.normale = normalize(gl_FrontFacing ? vNormale : -vNormale); s.flach = s.normale; stoff(s);
  vec4 v = texture(uVolumen, gl_FragCoord.xy / uBild);
  aus = vec4(min(nebel(beleuchte(s, vOrt), vOrt), vec3(60.)) * v.a + v.rgb, 1.) * s.deck;
}`;
