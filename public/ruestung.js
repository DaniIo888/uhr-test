// Die Netherit-Rüstung: Helm, Brustplatte mit Schultern, Hose und Stiefel, mit Besatz in Wellen und verzaubert.
// Alles ist hier gemalt: Ein Zeichen ist ein Pixel, so groß wie einer vom Skin. gestalt.js baut sie, sobald jemand eine trägt, und biegt sie mit den Gliedern.
const TON = { 0: "#120f10", 1: "#221d1f", 2: "#30292b", 3: "#41383a", 4: "#564b4d", 5: "#7b6e70", 6: "#a89b9b", 7: "#d6cbc8", a: "#b6fbff", b: "#35dcf2", c: "#1a9cf0", d: "#2350d8", e: "#22b9dc" };
const beidseitig = (...zeilen) => zeilen.map(z => z + [...z].reverse().join("")), gedreht = bild => bild.map(z => [...z].reverse().join(""));

// ---------- Gemalt ----------
// Vorne, hinten und oben reicht die linke Hälfte. An den Seiten ist links vorn
const SCHNECKE = ["6555555554", "5444444443", "bebeccc333", "5333333c33", "533bbc33d3", "53b333c3d3", "53b3cc33d3", "433b333d33", "4333ccd333", "3222222222"];      // ein Band, das sich zur Welle einrollt
const HELM = {
  v: beidseitig("4556a", "544cb", "bebe3", "56666", "52...", "52...", "53...", "532..", "433..", "322.."), a: SCHNECKE, h: SCHNECKE,
  o: beidseitig("45555", "54445", "54445", "54445", "54445", "54445", "54445", "54445", "54445", "45555")
};
const BRUST = {
  v: beidseitig("56651", "54455", "4ce34", "4b33d", "4eb3c", "44be3", "544eb", "3544a", "13556", "11344"),
  h: beidseitig("56665", "54445", "4ce34", "4b33d", "4eb3c", "44be3", "544eb", "3544a", "13556", "11344"),
  a: ["566665", "433334", "433334", "433334", "433334", "433334", "433334", "433334", "344443", "133331"],
  o: beidseitig("55555", "54444", "54444", "54444", "54444", "55555")
};
const GURT = { v: beidseitig("12226", "2323b", "34346"), h: beidseitig("12222", "23232", "34343"), a: ["12221", "23232", "34443"] };
const SCHULTER = {
  v: ["566666", "473374", "d33d34", "cc3cc3", "ebbebb"], h: ["666665", "473374", "43d33d", "3cc3cc", "bbebbe"], a: ["566665", "473374", "d33d34", "cc3cc3", "ebbebb"], i: ["566665", "433334", "433334", "333333", "ebbebb"],
  o: ["566666", "543337", "534436", "534436", "543337", "566666"], u: ["111111", "111111"]
};
const SCHIENE = { v: ["344443", "255552"], h: ["344443", "255552"], a: ["344443", "255552"], i: ["344443", "255552"], u: ["111111"] };
const KETTE = ["12121", "21212", "12121", "21212"], AERMEL = { v: KETTE, h: KETTE, a: KETTE, i: KETTE };
const STULPE = { v: ["666666", "d33d34", "cc3cc3", "ebbebb"], h: ["666666", "43d33d", "3cc3cc", "bbebbe"], a: ["666666", "d33d34", "cc3cc3", "ebbebb"], i: ["666666", "433334", "333333", "ebbebb"], o: ["555555", "511115", "511115", "555555"], u: ["222222", "211112", "211112", "222222"] };
const HOSE = {
  v: ["13332", "14443", "14343", "13443", "13332", "12221", "12221", "13332", "13332"], h: ["23331", "34441", "33331", "23331", "23331", "12221", "12221", "23331", "23331"],
  a: ["23332", "33dd3", "3d333", "3c333", "33c32", "122c1", "12bb1", "23332", "23332"], i: ["22222", "22222", "22222", "22222", "12221", "12221", "12221", "22222", "22222"], o: ["2", "2"]
};
const KNIE = { v: ["5665", "5bb5", "4554", "3443"], a: ["5", "4", "4", "3"], i: ["5", "4", "4", "3"], o: ["6666"], u: ["1111"] };
const STIEFEL = {
  v: ["36666", "1d33d", "1cc3c", "1ebbe", "13444"], h: ["66663", "d33d1", "c3cc1", "ebbe1", "44431"], a: ["666666", "d33d34", "cc3cc3", "ebbebb", "344443"], i: ["666666", "433334", "333333", "ebbebb", "344443"],
  o: ["66666", "61116", "61116", "61116", "66666"], u: ["11111", "11111"]
};
const SPITZE = { v: ["45654", "23332"], a: ["4", "2"], i: ["4", "2"], o: ["56665"], u: ["11111"] };

// Ein Kasten: [x, y, z] jeweils von und bis, bild: die gemalten Seiten, starr: dreht sich als Ganzes mit dem Glied (auf dieser Höhe), sonst biegt er sich. a ist außen, i innen (am linken Arm oder Bein ist außen +x)
const arm = b => [
  { ort: [-b - .35, b + .55, -2.3, 2.4, -2.5, 2.5], bild: AERMEL },
  { ort: [-b - .4, b + .85, .7, 2.6, -2.85, 2.85], bild: SCHIENE, starr: 3 },
  { ort: [-b - .45, b + 1.25, 2.3, 7, -3.3, 3.3], bild: SCHULTER, starr: 3 },
  { ort: [-b - .4, b + .9, -4.7, -1.3, -2.9, 2.9], bild: STULPE, starr: -3 }
];
const BEIN = [
  { ort: [-2.3, 2.5, -3, 6, -2.5, 2.5], bild: HOSE },
  { ort: [-1.6, 2.1, -1.7, 1.7, 2.2, 3.15], bild: KNIE, starr: 0 },
  { ort: [-2.35, 2.95, -6.35, -1.7, -2.95, 3.05], bild: STIEFEL, starr: -4 },
  { ort: [-1.8, 2.7, -6.35, -4.6, 3, 4], bild: SPITZE, starr: -4 }
];
const KOPF = [{ ort: [-5, 5, -1, 9, -5, 5], bild: { ...HELM, i: gedreht(HELM.a) } }];
const RUMPF = [{ ort: [-5, 5, -3.6, 6.5, -3.05, 3.05], bild: { ...BRUST, i: gedreht(BRUST.a) } }, { ort: [-4.6, 4.6, -6.45, -3.4, -2.6, 2.6], bild: { ...GURT, i: GURT.a } }];

// ---------- Die Leinwand ----------
const BREIT = 64, HOCH = 128;
let leinwand = null; const platz = new Map();
function male(){
  const x = (leinwand = document.createElement("canvas")).getContext("2d"); leinwand.width = BREIT; leinwand.height = HOCH;
  let l = 0, o = 0, hoch = 0, zahl = 7;
  for (const { bild } of [...KOPF, ...RUMPF, ...arm(2), ...BEIN]) for (const seite of Object.values(bild)){
    if (platz.has(seite)) continue;
    const b = seite[0].length, h = seite.length;
    if (l + b + 2 > BREIT){ l = 0; o += hoch + 2; hoch = 0; }
    platz.set(seite, [l, o, b, h]); hoch = Math.max(hoch, h);
    seite.forEach((zeile, j) => [...zeile].forEach((f, i) => {
      if (f === ".") return;
      zahl = zahl * 16807 % 2147483647; x.fillStyle = TON[f]; x.fillRect(l + i, o + j, 1, 1);
      if (f < "7"){ x.fillStyle = zahl % 2 ? "#0002" : "#fff1"; x.globalAlpha = zahl % 97 / 97 * .8; x.fillRect(l + i, o + j, 1, 1); x.globalAlpha = 1; }      // kein Pixel ist ganz wie der andere
    }));
    l += b + 2;
  }
  return leinwand;
}

// ---------- Verzaubert ----------
// Zwei lila Muster wandern schräg übereinander, wie der Glanz in Minecraft. Blaue Stellen (der Besatz) leuchten dazu ein wenig, alles andere um eigen. uhr.value sind Sekunden
export const uhr = { value: 0 };
export function verzaubert(stoff, stark = 1, eigen = 0){
  stoff.onBeforeCompile = s => {
    s.uniforms.uhr = uhr; s.uniforms.stark = { value: stark }; s.uniforms.eigen = { value: eigen };
    s.vertexShader = "varying vec3 vOrt;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvOrt = position;");
    s.fragmentShader = "varying vec3 vOrt; uniform float uhr, stark, eigen;\n" + s.fragmentShader.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
      vec2 g = vec2(vOrt.x + vOrt.z * .8, vOrt.y);
      float eins = sin(dot(g, vec2(.34, .30)) + 1.3 * sin(dot(g, vec2(-.21, .46)) + uhr * .55) - uhr * 1.5), zwei = sin(dot(g, vec2(-.52, .38)) + 1.1 * sin(dot(g, vec2(.33, .27)) - uhr * .4) + uhr * 1.1);
      totalEmissiveRadiance += stark * vec3(.36, .11, .74) * (.08 + .72 * pow(.5 + .5 * eins, 10.) + .5 * pow(.5 + .5 * zwei, 12.));
      totalEmissiveRadiance += diffuseColor.rgb * max(eigen, .45 * smoothstep(.2, .5, diffuseColor.b - diffuseColor.r));`);
  };
  return stoff;
}

// ---------- Anziehen ----------
// Je Fläche: erste Ecke oben links von außen gesehen, dann nach rechts und nach unten (0 ist das kleinere Ende des Kastens) und wohin sie zeigt
const FLAECHEN = { v: [[0, 1, 1], [1, 0, 0], [0, -1, 0], [0, 0, 1]], h: [[1, 1, 0], [-1, 0, 0], [0, -1, 0], [0, 0, -1]], a: [[1, 1, 1], [0, 0, -1], [0, -1, 0], [1, 0, 0]], i: [[0, 1, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0]], o: [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, 1, 0]], u: [[0, 0, 1], [1, 0, 0], [0, 0, -1], [0, -1, 0]] };
export function baueRuestung({ skin, Netz, Leer, Werte, Stoff, Bild, haut, bogen, BOGEN }){
  const karte = new Bild(leinwand ?? male()); karte.magFilter = karte.minFilter = haut.magFilter; karte.generateMipmaps = false; karte.colorSpace = haut.colorSpace; karte.needsUpdate = true;
  const stoff = verzaubert(new Stoff({ map: karte, alphaTest: .5, side: 2, metalness: .2, roughness: .5 })), netze = [], biegen = [];

  // spiegel: -1 für die rechte Seite
  function zieheAn(ziel, teile, spiegel = 1){
    const ort = [], normale = [], uv = [], index = [], starr = [];
    for (const { ort: [x0, x1, y0, y1, z0, z1], bild, starr: fest } of teile) for (const [seite, zeilen] of Object.entries(bild)){
      const [ecke, rechts, runter, nach] = FLAECHEN[seite], [l, o, b, h] = platz.get(zeilen), mass = [x1 - x0, y1 - y0, z1 - z0], reihen = fest === undefined && runter[1] ? Math.ceil(mass[1]) : 1, da = ort.length / 3;
      for (let r = 0; r <= reihen; r++) for (let q = 0; q < 2; q++){
        const [x, y, z] = [0, 1, 2].map(k => [x0, y0, z0][k] + (ecke[k] + rechts[k] * q + runter[k] * r / reihen) * mass[k]);
        ort.push(x * spiegel, y, z * (spiegel < 0 ? 1.01 : 1)); normale.push(nach[0] * spiegel, nach[1], nach[2]); uv.push((l + .02 + (b - .04) * q) / BREIT, 1 - (o + .02 + (h - .04) * r / reihen) / HOCH); starr.push(fest);
        if (r < reihen && !q){ const i = da + r * 2; index.push(...(spiegel > 0 ? [i, i + 2, i + 1, i + 1, i + 2, i + 3] : [i, i + 1, i + 2, i + 1, i + 3, i + 2])); }
      }
    }
    const form = new Leer(), position = new Werte(ort, 3), normal = new Werte(normale, 3);
    form.setAttribute("position", position); form.setAttribute("normal", normal); form.setAttribute("uv", new Werte(uv, 2)); form.setIndex(index);
    const netz = new Netz(form, stoff); netz.frustumCulled = false; ziel.add(netz); netze.push(netz);
    let davor = 0;
    return { netz, biege(k){
      if (Math.abs(k - davor) < .002) return;
      davor = k; const r = Math.abs(k) < .01 ? 1e9 : 2 * BOGEN / k;
      for (let i = 0; i < starr.length; i++){
        const y = ort[i * 3 + 1], ny = normale[i * 3 + 1], nz = normale[i * 3 + 2], mitte = starr[i] ?? y, [Y, Z, a] = bogen(mitte, k), s = Math.sin(a), c = Math.cos(a); let z = ort[i * 3 + 2];
        if (starr[i] === undefined && Math.abs(y) < BOGEN) z = r > 0 ? Math.min(z, r) : Math.max(z, r);      // in der Beuge bleibt eine Falte
        position.setXYZ(i, ort[i * 3], Y + (y - mitte) * c + z * s, Z - (y - mitte) * s + z * c); normal.setXYZ(i, normale[i * 3], ny * c + nz * s, nz * c - ny * s);
      }
      position.needsUpdate = normal.needsUpdate = true;
    } };
  }
  zieheAn(skin.head, KOPF); zieheAn(skin.body, RUMPF);
  const beine = [zieheAn(skin.leftLeg.innerLayer.parent, BEIN), zieheAn(skin.rightLeg.innerLayer.parent, BEIN, -1)];
  let arme = [], schmal = null;
  return {
    zeige(an){
      if (an && schmal !== skin.slim){      // schmale Arme haben schmale Rüstung
        schmal = skin.slim; for (const { netz } of arme){ netz.removeFromParent(); netz.geometry.dispose(); netze.splice(netze.indexOf(netz), 1); }
        arme = [[skin.leftArm, 1], [skin.rightArm, -1]].map(([teil, s]) => zieheAn(teil.innerLayer.parent, arm(schmal ? 1.5 : 2), s));
      }
      for (const n of netze) n.visible = an;
    },
    biege(links, rechts, beinL, beinR){ arme[0]?.biege(links); arme[1]?.biege(rechts); beine[0].biege(-beinL); beine[1].biege(-beinR); }
  };
}
