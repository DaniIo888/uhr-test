// Zeigt Blockbench-Modelle in 3D. Jedes bekommt eine Karte (<figure>), drehbar mit Maus, Finger oder Pfeiltasten.
// Wie groß eine Karte ist, bestimmt das CSS der Seite: figure.klein, figure.mittel, figure.gross.
// Danilos eigene Modelle. Neues Modell: Datei nach public/modelle/ legen, hier und im Server eintragen. Kürzel: [Datei, Name]
export const MODELLE = {
  figur:       ["skin.bbmodel",               "Danilos Figur"],
  anarchy:     ["anarchy_trophy.bbmodel",     "Anarchy Trophy"],
  xp:          ["xp_trophy.bbmodel",          "XP Trophy"],
  briefkasten: ["briefkasten.bbmodel",        "Briefkasten"],
  hut:         ["silvester_hut_2027.bbmodel", "Silvester-Hut 2027"]
};

// liste: [{id, name, groesse}], mit {daten} auch ein Modell, das noch nicht hochgeladen ist. weg() räumt alles wieder auf.
export function zeigeModelle(liste, ziel){
  const flaeche = document.createElement("canvas"), gl = liste.length ? flaeche.getContext("webgl") : null;   // ein WebGL-Bild für alle Karten
  if (!gl) return { weg(){} };   // ohne 3D bleibt der Platz einfach leer
  const ruhig = matchMedia("(prefers-reduced-motion:reduce)"), ende = new AbortController(), { signal } = ende;
  const karten = new Map();      // canvas → Karte
  let programm = starteGl(gl), auftrag = 0, vorher = 0;

  // Erst laden, wenn die Karte bald zu sehen ist, und nur zeichnen, was gerade zu sehen ist
  const lader = new IntersectionObserver(e => { for (const { target, isIntersecting } of e) if (isIntersecting){ lader.unobserve(target); lade(karten.get(target)); } }, { rootMargin: "600px" });
  const seher = new IntersectionObserver(e => { for (const { target, isIntersecting } of e) if (karten.has(target)) karten.get(target).sichtbar = isIntersecting; wach(); });
  const mass = new ResizeObserver(e => { for (const { target, contentRect } of e) if (karten.has(target)) karten.get(target).breite = contentRect.width; wach(); });

  for (const m of liste){
    const rahmen = document.createElement("figure"), bild = document.createElement("canvas"), titel = document.createElement("figcaption");
    const name = m.name || (Object.hasOwn(MODELLE, m.id) ? MODELLE[m.id][1] : "");
    rahmen.className = ["klein", "mittel", "gross"].includes(m.groesse) ? m.groesse : "mittel";
    bild.style.cssText = "display:block;width:100%;aspect-ratio:1;touch-action:pan-y pinch-zoom;-webkit-user-select:none;user-select:none";   // senkrecht wischen scrollt weiter die Seite
    bild.tabIndex = 0; bild.setAttribute("role", "img"); bild.setAttribute("aria-label", (name || "3D-Modell") + ", mit den Pfeiltasten drehbar");
    titel.textContent = name; titel.hidden = !name;
    rahmen.append(bild, titel); ziel.append(rahmen);
    const k = { m, rahmen, bild, stift: bild.getContext("2d"), netze: null, winkel: .6 + Math.PI, tempo: 0, haelt: false, sichtbar: false, breite: 0 };
    karten.set(bild, k); drehbar(k);
    for (const o of [lader, seher, mass]) o.observe(bild);
  }

  async function lade(k){
    try {
      const { netze, zoom } = baueNetze(await hole(k.m));
      for (const n of netze){ n.bild = new Image(); n.bild.src = n.quelle; await n.bild.decode(); }
      if (signal.aborted) return;
      k.netze = netze; k.zoom = zoom; wach();
    } catch (e){                 // kaputt oder gelöscht: nur diese Karte verschwindet
      if (signal.aborted) return;
      console.warn(e); entferne(k);
    }
  }
  async function hole({ id, daten }){
    if (daten) return daten;
    const eigenes = Object.hasOwn(MODELLE, id);
    const antwort = await fetch(eigenes ? "/modelle/" + MODELLE[id][0] : "/api/model/" + encodeURIComponent(id), { signal });
    if (!antwort.ok) throw new Error(`Modell ${id}: ${antwort.status}`);
    const m = await antwort.json();
    return eigenes ? (await import("/modell-datei.js")).wandle(m) : m;   // Danilos Dateien kommen direkt aus Blockbench
  }
  function entferne(k){
    for (const o of [lader, seher, mass]) o.unobserve(k.bild);
    karten.delete(k.bild); k.rahmen.remove();
    if (!karten.size) ziel.dispatchEvent(new Event("leer"));
  }

  // winkel in Bogenmaß, tempo = Schwung in Bogenmaß pro Millisekunde
  function drehbar(k){
    let x = null, zeit = 0;
    k.bild.addEventListener("pointerdown", e => {
      if (e.button || x !== null) return;
      x = e.clientX; zeit = e.timeStamp; k.haelt = true; k.tempo = 0; k.bild.setPointerCapture(e.pointerId);
    });
    k.bild.addEventListener("pointermove", e => {
      if (x === null || !k.bild.hasPointerCapture(e.pointerId)) return;
      const weite = (e.clientX - x) * .012;
      k.winkel += weite; k.tempo = weite / Math.max(8, e.timeStamp - zeit); x = e.clientX; zeit = e.timeStamp; wach();
    });
    k.bild.addEventListener("lostpointercapture", e => {
      if (e.timeStamp - zeit > 90) k.tempo = 0;      // erst angehalten, dann losgelassen
      x = null; k.haelt = false; wach();
    });
    k.bild.addEventListener("keydown", e => {
      const seite = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (!seite || e.altKey || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      if (ruhig.matches) k.winkel += seite * .3; else k.tempo = seite * .0025;
      wach();
    });
  }

  function wach(){ if (!auftrag && !signal.aborted) auftrag = requestAnimationFrame(male); }
  function male(jetzt){
    const dt = Math.min(50, jetzt - vorher);
    let weiter = false;
    auftrag = 0; vorher = jetzt;
    if (gl.isContextLost()) return;
    for (const k of karten.values()){
      if (!k.netze || !k.sichtbar || !k.breite) continue;
      if (ruhig.matches) k.tempo = 0;                // dann bewegt sich nur, was man selbst dreht
      else {
        if (!k.haelt){ k.winkel += dt / 1600 + k.tempo * dt; k.tempo *= Math.exp(-dt / 325); }   // dreht nach dem Loslassen noch aus
        weiter = true;
      }
      const g = Math.max(1, Math.min(1024, Math.round(k.breite * Math.min(2, devicePixelRatio))));
      if (k.bild.height !== g) k.bild.width = k.bild.height = g;      // die Höhe zählt: neue Canvas sind 300x150
      if (flaeche.width < g || flaeche.height < g) flaeche.width = flaeche.height = g;
      gl.viewport(0, flaeche.height - g, g, g);      // oben links in der gemeinsamen Fläche
      programm(k);
      k.stift.clearRect(0, 0, g, g); k.stift.drawImage(flaeche, 0, 0, g, g, 0, 0, g, g);
    }
    if (weiter) wach();
  }

  // Das Handy kann der Seite die Grafik wegnehmen, danach alles neu hochladen
  flaeche.addEventListener("webglcontextlost", e => { if (!signal.aborted) e.preventDefault(); });
  flaeche.addEventListener("webglcontextrestored", () => {
    if (signal.aborted) return;
    for (const k of karten.values()) for (const n of k.netze || []) n.tex = null;
    programm = starteGl(gl); wach();
  });
  ruhig.addEventListener("change", wach, { signal });

  return { weg(){
    if (signal.aborted) return;
    ende.abort(); cancelAnimationFrame(auftrag);
    for (const o of [lader, seher, mass]) o.disconnect();
    for (const k of karten.values()) k.rahmen.remove();
    karten.clear(); gl.getExtension("WEBGL_lose_context")?.loseContext();
  } };
}

// Ecken je Seite: oben links, oben rechts, unten rechts, unten links (von außen gesehen)
// 0 = "from", 1 = "to"
const SEITEN = {
  north: [[1,1,0],[0,1,0],[0,0,0],[1,0,0]], south: [[0,1,1],[1,1,1],[1,0,1],[0,0,1]],
  east:  [[1,1,1],[1,1,0],[1,0,0],[1,0,1]], west:  [[0,1,0],[0,1,1],[0,0,1],[0,0,0]],
  up:    [[0,1,0],[1,1,0],[1,1,1],[0,1,1]], down:  [[0,0,1],[1,0,1],[1,0,0],[0,0,0]]
};
const NORMALEN = { north:[0,0,-1], south:[0,0,1], east:[1,0,0], west:[-1,0,0], up:[0,1,0], down:[0,-1,0] };

function drehe([x,y,z], [a,b,c]){          // wie Blockbench: erst X, dann Y, dann Z
  const r = Math.PI/180;
  [y,z] = [y*Math.cos(a*r) - z*Math.sin(a*r), y*Math.sin(a*r) + z*Math.cos(a*r)];
  [x,z] = [x*Math.cos(b*r) + z*Math.sin(b*r), -x*Math.sin(b*r) + z*Math.cos(b*r)];
  [x,y] = [x*Math.cos(c*r) - y*Math.sin(c*r), x*Math.sin(c*r) + y*Math.cos(c*r)];
  return [x,y,z];
}

// Gespeichertes Modell → Dreiecke je Textur, je Ecke 8 Zahlen: Ort, Texturstelle, Richtung der Fläche
export function baueNetze(m){
  const teile = m.textures.map(() => ({ normal: [], huelle: [] })), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const e of m.elements){
    const i = e.inflate || 0, grenzen = [e.from.map(v => v - i), e.to.map(v => v + i)];
    // erst der Würfel um seinen Punkt, dann seine Gruppen von innen nach außen
    const drehungen = [{ origin: e.origin || [0,0,0], rotation: e.rotation }, ...(e.gruppen || [])].filter(d => d.rotation?.some(Boolean));
    // Umgestülpte Würfel („to“ kleiner als „from“) sind Umrisse, von ihnen sieht man nur die Rückwand
    const huelle = [0,1,2].filter(a => grenzen[1][a] < grenzen[0][a]).length % 2 === 1;
    for (const [name, seite] of Object.entries(e.faces)){
      const tex = m.textures[seite.texture];
      const breit = tex.uv_width || m.resolution.width, hoch = tex.uv_height || m.resolution.height;
      const [u1,v1,u2,v2] = seite.uv, uv = [[u1,v1],[u2,v1],[u2,v2],[u1,v2]], schritte = (seite.rotation || 0) / 90;
      const n = drehungen.reduce((r, d) => drehe(r, d.rotation), NORMALEN[name]);
      const punkte = SEITEN[name].map((wahl, k) => {
        const p = drehungen.reduce((p, d) => drehe(p.map((v, a) => v - d.origin[a]), d.rotation).map((v, a) => v + d.origin[a]), wahl.map((w, a) => grenzen[w][a]));
        p.forEach((v, a) => { min[a] = Math.min(min[a], v); max[a] = Math.max(max[a], v); });
        const [u, v] = uv[(k - schritte + 4) % 4];
        return [...p, u/breit, v/hoch, ...n];
      });
      for (const k of [0,1,2,0,2,3]) teile[seite.texture][huelle ? "huelle" : "normal"].push(punkte[k]);
    }
  }
  // Modell mittig setzen und so skalieren, dass es beim Drehen nie abgeschnitten wird
  const mitte = min.map((v, a) => (v + max[a]) / 2);
  let radius = 0;
  const netze = teile.map(({ normal, huelle }, nr) => {
    const daten = new Float32Array([...normal, ...huelle].flat());
    for (let i = 0; i < daten.length; i += 8){
      for (const a of [0,1,2]) daten[i + a] -= mitte[a];
      radius = Math.max(radius, Math.hypot(daten[i], daten[i + 1], daten[i + 2]));
    }
    return { quelle: m.textures[nr].source, daten, normal: normal.length, huelle: huelle.length };
  }).filter(n => n.daten.length);
  if (!(radius > 0 && radius < Infinity) || netze.some(n => !n.daten.every(Number.isFinite) || !/^data:image\//.test(n.quelle))) throw new Error("Modell ist kaputt");
  return { netze, zoom: .95 / radius };
}

// Richtet die Grafik ein. Zurück kommt eine Funktion, die eine Karte zeichnet.
function starteGl(gl){
  const prog = gl.createProgram();
  for (const [art, quelle] of [[gl.VERTEX_SHADER, `attribute vec3 p; attribute vec2 t; attribute vec3 n;
    uniform float w, z; varying vec2 vt; varying float licht;
    mat3 dreh(float a){ return mat3(cos(a),0,-sin(a), 0,1,0, sin(a),0,cos(a)); }
    mat3 kipp(float a){ return mat3(1,0,0, 0,cos(a),sin(a), 0,-sin(a),cos(a)); }
    void main(){
      vec3 q = kipp(0.45) * dreh(w) * p * z;
      vec3 m = normalize(dreh(w) * n);
      licht = 0.62 + 0.38 * max(dot(m, normalize(vec3(0.3,0.8,0.55))), 0.0);
      vt = t; gl_Position = vec4(q.xy, -q.z * 0.5, 1.0);
    }`], [gl.FRAGMENT_SHADER, `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    uniform sampler2D bild; uniform float glas; varying vec2 vt; varying float licht;
    void main(){ vec4 f = texture2D(bild, vt); if (f.a < 0.1 || (f.a < 0.99) != (glas > 0.5)) discard; gl_FragColor = vec4(f.rgb * licht, f.a); }`]]){
    const s = gl.createShader(art); gl.shaderSource(s, quelle); gl.compileShader(s); gl.attachShader(prog, s);
  }
  gl.linkProgram(prog); gl.useProgram(prog); gl.enable(gl.DEPTH_TEST);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.frontFace(gl.CW);   // die Ecken in SEITEN laufen im Uhrzeigersinn
  const uW = gl.getUniformLocation(prog, "w"), uZ = gl.getUniformLocation(prog, "z"), uGlas = gl.getUniformLocation(prog, "glas");
  const orte = [["p",3,0], ["t",2,12], ["n",3,20]].map(([name, zahl, start]) => [gl.getAttribLocation(prog, name), zahl, start]);
  const schalte = (an, ...arten) => { for (const a of arten) an ? gl.enable(a) : gl.disable(a); };

  function ladeHoch(n){
    n.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, n.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, n.bild);
    for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST],
                          [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
      gl.texParameteri(gl.TEXTURE_2D, a, b);
    n.puffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, n.puffer);
    gl.bufferData(gl.ARRAY_BUFFER, n.daten, gl.STATIC_DRAW);
  }
  return ({ netze, winkel, zoom }) => {
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(uW, winkel % (2 * Math.PI)); gl.uniform1f(uZ, zoom);
    // Erst alles Deckende, dann das Halbdurchsichtige darüber (nur Vorderseiten)
    for (const glas of [false, true]){
      gl.uniform1f(uGlas, glas ? 1 : 0); gl.depthMask(!glas);
      schalte(glas, gl.BLEND, gl.CULL_FACE);
      for (const n of netze){
        if (!n.tex) ladeHoch(n);
        gl.bindTexture(gl.TEXTURE_2D, n.tex); gl.bindBuffer(gl.ARRAY_BUFFER, n.puffer);
        for (const [ort, zahl, start] of orte){ gl.enableVertexAttribArray(ort); gl.vertexAttribPointer(ort, zahl, gl.FLOAT, false, 32, start); }
        gl.drawArrays(gl.TRIANGLES, 0, n.normal);
        if (!n.huelle) continue;
        gl.enable(gl.CULL_FACE); gl.drawArrays(gl.TRIANGLES, n.normal, n.huelle); schalte(glas, gl.CULL_FACE);
      }
    }
    gl.depthMask(true);   // sonst löscht gl.clear die Tiefe nicht
  };
}
