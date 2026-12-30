// Zeigt Blockbench-Modelle (.bbmodel), die sich im Hintergrund drehen.
// Neues Modell: Datei nach public/modelle/ legen, hier und in src/profil.js (MODELLE) eintragen:
// Kürzel: [Datei, Name, Größe in vmin, [links %, oben %] am Computer, [links %, oben %] am Handy] (Mitte des Modells)
export const MODELLE = {
  figur:       ["skin.bbmodel",              "Danilos Figur",      48, [23.5, 44], [82, 88]],
  anarchy:     ["anarchy_trophy.bbmodel",    "Anarchy Trophy",     30, [76, 19], [13, 17]],
  xp:          ["xp_trophy.bbmodel",         "XP Trophy",          30, [75, 81], [10, 62]],
  briefkasten: ["briefkasten.bbmodel",       "Briefkasten",        28, [76, 50], [88, 24]],
  hut:         ["silvester_hut_2027.bbmodel", "Silvester-Hut 2027", 26, [24, 86], [20, 92]]
};
// Ohne ziel stehen die Modelle fest im Hintergrund. Mit ziel kommen sie dort hinein und lassen sich mit Maus oder Finger drehen.
export function zeigeModelle(auswahl, ziel){
  const liste = auswahl.map(m => MODELLE[m]).filter(Boolean);
  if (!liste.length) return;
  const flaeche = document.createElement("canvas");   // ein WebGL-Bild für alle Modelle
  flaeche.width = flaeche.height = 440;
  const gl = flaeche.getContext("webgl");
  if (!gl) return;   // ohne 3D bleibt der Hintergrund einfach leer

  function shader(art, quelle){
    const s = gl.createShader(art); gl.shaderSource(s, quelle); gl.compileShader(s); gl.attachShader(prog, s);
  }
  const prog = gl.createProgram();
  shader(gl.VERTEX_SHADER, `attribute vec3 p; attribute vec2 t; attribute vec3 n;
    uniform float w, z; varying vec2 vt; varying float licht;
    mat3 dreh(float a){ return mat3(cos(a),0,-sin(a), 0,1,0, sin(a),0,cos(a)); }
    mat3 kipp(float a){ return mat3(1,0,0, 0,cos(a),sin(a), 0,-sin(a),cos(a)); }
    void main(){
      vec3 q = kipp(0.45) * dreh(w) * p * z;
      vec3 m = normalize(dreh(w) * n);
      licht = 0.62 + 0.38 * max(dot(m, normalize(vec3(0.3,0.8,0.55))), 0.0);
      vt = t; gl_Position = vec4(q.xy, -q.z * 0.5, 1.0);
    }`);
  shader(gl.FRAGMENT_SHADER, `precision mediump float; uniform sampler2D bild; uniform float glas; varying vec2 vt; varying float licht;
    void main(){ vec4 f = texture2D(bild, vt); if (f.a < 0.1 || (f.a < 0.99) != (glas > 0.5)) discard; gl_FragColor = vec4(f.rgb * licht, f.a); }`);
  gl.linkProgram(prog); gl.useProgram(prog); gl.enable(gl.DEPTH_TEST);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.frontFace(gl.CW);   // die Ecken in SEITEN laufen im Uhrzeigersinn
  const ort = name => gl.getAttribLocation(prog, name);
  const uW = gl.getUniformLocation(prog, "w"), uZ = gl.getUniformLocation(prog, "z"), uGlas = gl.getUniformLocation(prog, "glas");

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

  async function lade(datei){
    const antwort = await fetch(datei);
    if (!antwort.ok) throw new Error(antwort.status);
    const m = await antwort.json();
    const teile = m.textures.map(() => []), ecken = [];
    for (const e of m.elements){
      if (!e.from || e.export === false || e.visibility === false) continue;
      const i = e.inflate || 0, grenzen = [e.from.map(v => v - i), e.to.map(v => v + i)];
      const o = e.origin || [0,0,0], dreh = e.rotation || [0,0,0];
      for (const [name, seite] of Object.entries(e.faces)){
        if (seite.texture === null || seite.texture === undefined) continue;
        const tex = m.textures[seite.texture];
        const breit = tex.uv_width || m.resolution.width, hoch = tex.uv_height || m.resolution.height;
        const [u1,v1,u2,v2] = seite.uv;
        let uv = [[u1,v1],[u2,v1],[u2,v2],[u1,v2]];
        const schritte = (seite.rotation || 0) / 90;
        uv = uv.map((_, k) => uv[(k - schritte + 4) % 4]);
        const n = drehe(NORMALEN[name], dreh);
        const punkte = SEITEN[name].map((wahl, k) => {
          const p = drehe(wahl.map((w, achse) => grenzen[w][achse] - o[achse]), dreh).map((v, achse) => v + o[achse]);
          ecken.push(p);
          return [...p, uv[k][0]/breit, uv[k][1]/hoch, ...n];
        });
        for (const k of [0,1,2,0,2,3]) teile[seite.texture].push(punkte[k]);
      }
    }
    // Modell mittig setzen und so skalieren, dass es beim Drehen nie abgeschnitten wird
    const mitte = [0,1,2].map(a => (Math.min(...ecken.map(p => p[a])) + Math.max(...ecken.map(p => p[a]))) / 2);
    const radius = Math.max(...ecken.map(p => Math.hypot(...p.map((v, a) => v - mitte[a]))));
    const netze = await Promise.all(teile.map(async (liste, nr) => {
      const bild = new Image(); bild.src = m.textures[nr].source; await bild.decode();
      const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bild);
      for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST],
                            [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
        gl.texParameteri(gl.TEXTURE_2D, a, b);
      const puffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, puffer);
      const daten = liste.flatMap(p => [...[0,1,2].map(a => p[a] - mitte[a]), ...p.slice(3)]);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(daten), gl.STATIC_DRAW);
      return { tex, puffer, anzahl: liste.length };
    }));
    return { netze, zoom: .95 / radius };
  }

  const ruhig = matchMedia("(prefers-reduced-motion:reduce)");
  const karten = liste.map(([datei, name, groesse, pc, handy]) => {
    const bild = document.createElement("canvas"); bild.width = bild.height = 440;
    const k = { stift: bild.getContext("2d"), modell: null, winkel: 0, schwung: 0, sichtbar: true };
    if (ziel){
      const rahmen = document.createElement("figure"), titel = document.createElement("figcaption");
      bild.setAttribute("role", "img"); bild.setAttribute("aria-label", name + ", drehbar");
      titel.textContent = name; rahmen.append(bild, titel); ziel.append(rahmen);
      drehbar(bild, k);
      new IntersectionObserver(e => { k.sichtbar = e.at(-1).isIntersecting; }).observe(bild);
    } else {
      bild.className = "modell"; bild.setAttribute("aria-hidden", "true");
      bild.style.cssText = `width:${groesse}vmin;--pc-x:${pc[0]}%;--pc-y:${pc[1]}%;--handy-x:${handy[0]}%;--handy-y:${handy[1]}%`;
      document.body.append(bild);
    }
    lade("/modelle/" + datei).then(modell => k.modell = modell).catch(() => (bild.closest("figure") || bild).remove());
    return k;
  });

  function drehbar(bild, k){
    let x = null;
    bild.addEventListener("pointerdown", e => { x = e.clientX; bild.setPointerCapture(e.pointerId); });
    bild.addEventListener("pointermove", e => {
      if (x === null) return;
      k.schwung = (e.clientX - x) * .012; k.winkel += k.schwung; x = e.clientX;
    });
    for (const ende of ["pointerup", "pointercancel"]) bild.addEventListener(ende, () => { x = null; });
  }

  function male(jetzt){
    for (const k of karten){
      const { stift, modell } = k;
      if (!modell || !k.sichtbar) continue;
      k.winkel += k.schwung *= .95;                // dreht nach dem Loslassen noch aus
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(uW, (ruhig.matches ? 0 : jetzt / 1600) + .6 + k.winkel); gl.uniform1f(uZ, modell.zoom);
      // Erst alles Deckende, dann das Halbdurchsichtige darüber (nur Vorderseiten)
      for (const glas of [false, true]){
        gl.uniform1f(uGlas, glas ? 1 : 0); gl.depthMask(!glas);
        for (const art of [gl.BLEND, gl.CULL_FACE]) glas ? gl.enable(art) : gl.disable(art);
        for (const n of modell.netze){
          gl.bindTexture(gl.TEXTURE_2D, n.tex); gl.bindBuffer(gl.ARRAY_BUFFER, n.puffer);
          for (const [name, zahl, start] of [["p",3,0], ["t",2,12], ["n",3,20]]){
            gl.enableVertexAttribArray(ort(name)); gl.vertexAttribPointer(ort(name), zahl, gl.FLOAT, false, 32, start);
          }
          gl.drawArrays(gl.TRIANGLES, 0, n.anzahl);
        }
      }
      gl.depthMask(true);   // sonst löscht gl.clear die Tiefe nicht
      stift.clearRect(0, 0, 440, 440); stift.drawImage(flaeche, 0, 0);
    }
    requestAnimationFrame(male);
  }
  requestAnimationFrame(male);
}
