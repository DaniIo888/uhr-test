// Alles, was fliegt, glüht und staubt: Blüten, Schnee und Glühwürmchen, Grashalme beim Abheben, der Strahl der Rakete, die Glut beim Sturz, der Aufprall, Funken im Schacht.
// Kein Teilchen hat ein Gedächtnis: Der Shader rechnet jedes aus seiner Nummer, der Zeit und der Stelle im Film aus. Deshalb läuft alles auch rückwärts richtig.
import { schaue } from "/film/motor.js";
import { szene, K } from "/film/drehbuch.js";
import { weich, misch, klemme } from "/film/ablauf.js";

const BAHN = 32, DP = .0011, UHR = 45;                 // so viele Stellen der Flugbahn kennt der Shader, ihr Abstand in p, Sekunden je p

// ---------- Werkzeug für die Shader ----------
const GLUT = `
// 1: weißglühend, .6: orange, .3: dunkelrot, 0: aus
vec3 glut(float h){ h = clamp(h, 0., 1.); return vec3(9., 5.8, 4.2) * pow(vec3(h), vec3(1.5, 2.8, 5.8)); }
`;
const GRUND = `${GLUT}
uniform vec3 uBildRechts, uBildHoch, uSonne, uSonneFarbe, uGesicht, uHuefte; uniform float uPixel, uLeucht, uKnall, uArt, uMenge, uZahl;
uniform vec3 uVon, uAchse, uTonA, uTonB; uniform vec4 uMass, uLauf; uniform vec4 uBahn[${BAHN}], uSpur[${BAHN}];
float streu(ivec3 p){ uvec3 u = uvec3(p + ivec3(101, 211, 307)); uint h = u.x * 374761393u ^ u.y * 668265263u ^ u.z * 1274126177u; h = (h ^ (h >> 13)) * 1274126177u; return float((h ^ (h >> 16)) >> 8) / 16777216.; }
vec4 wurf(int nr, int satz){ return vec4(streu(ivec3(nr, satz, 0)), streu(ivec3(nr, satz, 1)), streu(ivec3(nr, satz, 2)), streu(ivec3(nr, satz, 3))); }
// Geworfen mit Luftwiderstand k und Schwerkraft g
vec3 bogen(vec3 v, float k, float g, float t){ float e = (1. - exp(-k * t)) / k; return v * e - vec3(0., g * (t - e) / k, 0.); }
// Wirbel aus Wellen. Jede Richtung hängt nur von den beiden anderen ab, deshalb klumpt nichts zusammen
vec3 wirbel(vec3 p, float t){ return .5 * vec3(sin(p.y * 1.7 + t) + sin(p.z * 2.3 - t * .7), sin(p.z * 1.9 - t * .8) + sin(p.x * 2.1 + t * .6), sin(p.x * 1.6 + t * .9) + sin(p.y * 2.6 - t * .5)); }
mat3 dreh(vec3 a, float w){ float c = cos(w), s = sin(w); vec3 b = a * (1. - c); return mat3(b * a.x + vec3(c, s * a.z, -s * a.y), b * a.y + vec3(-s * a.z, c, s * a.x), b * a.z + vec3(s * a.y, -s * a.x, c)); }
void quere(vec3 v, out vec3 a, out vec3 b){ a = normalize(abs(v.y) > .9 ? cross(v, vec3(0, 0, 1)) : cross(v, vec3(0, 1, 0))); b = cross(v, a); }
// 0, wo etwas stören würde: direkt vor der Linse oder zwischen Kamera und Gesicht
float davor(vec3 m, vec3 ziel, float breit){ vec3 a = m - uKamera, b = ziel - uKamera; float t = dot(a, b) / dot(b, b), r = breit * max(t, .25); return mix(1., smoothstep(r * .55, r, length(a - b * t)), smoothstep(0., .05, t) * smoothstep(1.12, 1., t)); }
float platz(vec3 m, float nah, float breit){ return smoothstep(nah * .5, nah, distance(m, uKamera)) * davor(m, uGesicht, breit); }
// Licht von den bewegten Lampen: Rakete, Glut, Blitz
vec3 lampen(vec3 m){ vec3 c = vec3(0.); for (int i = 0; i < 4; i++) if (uLampe[i].w > 0.){ float d = distance(uLampe[i].xyz, m), a = max(1. - d / uLampe[i].w, 0.); c += uLampenfarbe[i] * a * a / (.6 + d * d * .12); } return c; }
// Im Schacht scheint die Sonne nur durch das Loch herein
float oben(vec3 m){ return uTiefeUnten <= 0. ? uSonnenschein : mix(uSonnenschein, smoothstep(3.4, .8, length(m.xz)) * exp(min(m.y, 0.) * .05), uTiefeUnten); }
`;
const VIERECK = { ort: [new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3], index: new Uint16Array([0, 1, 2, 0, 2, 3]) };
// Ein Rohr oder Band: ort.x läuft außen herum, ort.y der Länge nach, beide 0 bis 1
function gitter(b, h){
  const ort = [], index = [];
  for (let j = 0; j <= h; j++) for (let i = 0; i <= b; i++) ort.push(i / b, j / h, 0);
  for (let j = 0; j < h; j++) for (let i = 0; i < b; i++){ const a = j * (b + 1) + i, c = a + b + 1; index.push(a, a + 1, c + 1, a, c + 1, c); }
  return { ort: [new Float32Array(ort), 3], index: new Uint16Array(index) };
}

// ---------- Kleine Teilchen: Pixelbilder, Striche und leuchtende Punkte ----------
// Die Bilder sind 8 x 8 Pixel groß und stehen als Zahlen im Shader: Blüte, Blatt, Flocke, kleine Flocke, Asche, Punkt, Kringel, Quadrat, Halm
const LUFT = 0, WUERMCHEN = 1, HALME = 2, STRAHL = 3, REGEN = 4, KRUEMEL = 5, WIND = 6, GLUTREGEN = 7, TROPFEN = 8;
const KORN_V = `${GRUND}
flat out uvec2 vForm; out vec4 vFarbe; out vec2 vEcke; uniform vec3 uKasten, uFall; uniform vec2 uFormen;
const uvec2 FORMEN[9] = uvec2[9](uvec2(0x7e3c1800u, 0x387c7eu), uvec2(0x7e7c7040u, 0x1023c3eu), uvec2(0x7f1c2a08u, 0x82a1cu), uvec2(0x3e1c0800u, 0x81cu), uvec2(0x7c1e0c00u, 0x3078u), uvec2(0x3c3c0000u, 0x3c3cu), uvec2(0x22361c00u, 0x1c36u), uvec2(0xffffffffu, 0xffffffffu), uvec2(0x18181818u, 0x8081810u));
const uvec2 STRICH = uvec2(0u, 1u), PUNKT = uvec2(0u, 2u);
vec2 E; vec3 O;                                        // Ecke des Vierecks, fertiger Ort
// Streifen von ende nach kopf, zeigt immer zur Kamera. Nie schmaler als ein Bildpunkt, dafür blasser: So flimmert nichts
void strich(vec3 kopf, vec3 ende, float dick, vec4 farbe){
  vec3 m = mix(ende, kopf, E.y * .5 + .5), quer = cross(kopf - ende, uKamera - m); float d = max(dick, uPixel * distance(m, uKamera) * .8);
  O = m + quer / max(length(quer), 1e-5) * E.x * d; vForm = STRICH; vFarbe = farbe * min(1., dick / d);
}
void bildchen(vec3 m, vec3 a, vec3 b, float g, int form, vec4 farbe){
  float d = max(g, uPixel * distance(m, uKamera) * .75); O = m + (a * E.x + b * E.y) * d; vForm = FORMEN[form]; vFarbe = farbe * min(1., g * g / (d * d));
}
// Ein heller Pixel mit einem Hof darum
void punkt(vec3 m, float g, vec3 farbe){
  float d = max(g, uPixel * distance(m, uKamera) * .6); O = m + (uBildRechts * E.x + uBildHoch * E.y) * d * 5.; vForm = PUNKT; vFarbe = vec4(farbe * min(1., g * g / (d * d)), .5);
}
vec3 beschienen(vec3 m, vec3 n, float stark){ return uSonneFarbe * oben(m) * (.3 + .7 * abs(dot(n, uSonne))) * stark + mix(uLichtUnten, uLichtOben, .6) + lampen(m); }
void form(inout vec3 ort, inout vec3 normale){
  int i = gl_InstanceID, art = int(uArt + .5); E = ort.xy; vEcke = E; O = vec3(0.); vForm = STRICH; vFarbe = vec4(0.); vec4 z = wurf(i, art * 2), y = wurf(i, art * 2 + 1);
  if (art == ${LUFT}){                                 // ein Kasten vor der Kamera, der sich endlos wiederholt: Die Teilchen stehen in der Welt, die Kamera fliegt hindurch
    vec3 wo = uKamera - cross(uBildRechts, uBildHoch) * uKasten * .42, o = z.xyz * uKasten + uFall * uZeit * (.7 + .6 * y.x), rel = mod(o - wo, uKasten) - uKasten * .5, m = wo + rel + wirbel(z.xyz * 11., uZeit * (.5 + .5 * y.y)) * uMass.y, rand = abs(rel) / uKasten;
    float weit = distance(m, uKamera), da = smoothstep(.5, .38, max(rand.x, max(rand.y, rand.z))) * platz(m, uMass.w, .5) * uMenge * smoothstep(-.02, .06, m.y + 40. * uTiefeUnten + 4. * step(m.y, -.5)); mat3 d = mat3(uBildRechts, uBildHoch, cross(uBildRechts, uBildHoch));
    if (uLauf.z > 0.) d = dreh(normalize(y.xyz - .5), uZeit * uLauf.z * (y.z - .5) * 2. + y.w * 6.3);
    vec3 ton = mix(uTonA, uTonB, y.x); float gegen = uLauf.y * pow(max(dot(normalize(m - uKamera), uSonne), 0.), 5.), flackern = .6 + .4 * sin(uZeit * (2. + 4. * y.y) + z.x * 60.);
    if (uLauf.x > 0.) punkt(m, uMass.x * (.6 + .8 * z.w), ton * uLauf.x * uLeucht * flackern * da);
    else bildchen(m, d[0], d[1], min(uMass.x * (.6 + .8 * z.w), weit * (uMass.x < .02 ? .006 : .025)), int(y.y < .7 ? uFormen.x : uFormen.y), vec4(ton * (beschienen(m, d[2], 1.) + uSonneFarbe * oben(m) * gegen), 1.) * da * uLauf.w);
  }
  else if (art == ${WUERMCHEN}){                       // jedes hat ein Zuhause auf der Wiese und blinkt für sich
    float t = uZeit * (.25 + .3 * z.w), w = z.x * 2. * PI, r = 2.2 + 13. * sqrt(z.y), an = pow(max(sin(uZeit * (.7 + .8 * y.x) + y.y * 6.3), 0.), 2.5);
    vec3 m = vec3(cos(w) * r, .5 + 1.9 * z.z * z.z + .08 * r * z.w, sin(w) * r - 3.) + vec3(sin(t * 2.1 + z.y * 40.) + .5 * sin(t * 4.7), .45 * sin(t * 3.1 + z.x * 40.), cos(t * 1.7 + z.z * 40.) + .5 * sin(t * 3.9 + 2.)) * .9;
    punkt(m, .03, mix(uTonA, uTonB, y.w) * uLeucht * 1.7 * an * platz(m, 1.4, .6) * uMenge);
  }
  else if (art == ${HALME}){                           // aus dem Boden gerissen, wo er dicht darüber fliegt
    int s = i % ${BAHN - 1}; vec4 a = uBahn[s + 1], b = uBahn[s], k = uSpur[s + 1]; int nr = int(k.x) * 41 + i / ${BAHN - 1}; z = wurf(nr, 11); y = wurf(nr, 12); vec4 o = mix(a, b, z.x); float t = o.w, leben = .7 + .9 * y.w;
    if (t > 0. && t < leben && k.y > z.w){
      vec3 vor = b.xyz - a.xyz; vor = vec3(vor.x, 0., vor.z) / max(length(vor.xz), .01); float seite = z.y * 2. - 1.;
      vec3 v = vec3(vor.z, 0., -vor.x) * seite * (1.6 + 3.4 * y.x) + vor * (1. + 4. * y.y) + vec3(0., 2.4 + 4.4 * z.z, 0.), m = vec3(o.x, .04, o.z) + vec3(vor.z, 0., -vor.x) * seite * .7 + bogen(v, 1.9, 7., t) + wirbel(z.xyz * 13., uZeit + t * 4.) * .16 * min(t * 3., 1.);
      m.y = max(m.y, .04); mat3 d = dreh(normalize(y.xyz - .5), y.w * 6.3 + t * (6. + 9. * y.x) + uZeit * .6); vec3 ton = mix(uTonA, uTonB, y.z);
      int bildnr = int(y.y < .7 ? uFormen.x : uFormen.y); bildchen(m, d[0], d[1], (.045 + .045 * y.z) * (bildnr == 7 ? .4 : 1.), bildnr, vec4(ton * beschienen(m, d[2], .1 + .5 * max(uSonne.y, 0.)), 1.) * smoothstep(leben, leben * .7, t) * platz(m, .9, .5) * uMenge);
    }
  }
  else if (art == ${STRAHL}){                          // fliegt aus der Düse, jede Runde neu gewürfelt
    float leben = .25 + .5 * z.x, uhr = uZeit / leben + z.y * 7., t = fract(uhr), alter = t * leben; y = wurf(i, 100 + int(mod(uhr, 997.))); vec3 a, b; quere(uAchse, a, b); float w = y.x * 2. * PI; vec3 quer = a * cos(w) + b * sin(w);
    vec3 v = uAchse * uMass.z * (.5 + .6 * y.z) + quer * uMass.y * y.w, von = uVon + quer * uMass.x * sqrt(y.y), k = von + bogen(v, 2.6, 2.5, alter) + wirbel(von + z.xyz * 9., uZeit * 3.) * .4 * alter, e = von + bogen(v, 2.6, 2.5, max(alter - .022, 0.)) + wirbel(von + z.xyz * 9., uZeit * 3.) * .4 * alter;
    float h = 1. - t; strich(k, e, uMass.w * (.4 + z.w), vec4(glut(.3 + .66 * h) * uLeucht * (.7 + .3 * sin(uZeit * 31. + z.w * 60.)) * smoothstep(0., .08, t) * smoothstep(0., .3, h), .3 * h) * platz(k, 1.1, .7) * uMenge);
  }
  else if (art == ${REGEN}){                           // Funken vom Aufprall. Unter dem Boden wird gespiegelt: Sie prallen einmal ab
    float w = z.x * 2. * PI, leben = .5 + 1.1 * z.w * z.w, t = uKnall - .015; if (t > 0. && t < leben){
      vec3 v = vec3(cos(w) * (2.5 + 13. * z.y), 5. + 14. * z.z, sin(w) * (2.5 + 13. * z.y)), k = bogen(v, 1.1, 22., t), e = bogen(v, 1.1, 22., max(t - .03, 0.)); k.y = k.y < 0. ? min(-k.y * .35, .4 + y.x) : k.y; e.y = e.y < 0. ? min(-e.y * .35, .4 + y.x) : e.y; vec3 fuss = vec3(0., .25, 0.); float h = 1. - t / leben;
      strich(fuss + k, fuss + e, .012 + .02 * y.y, vec4(glut(.34 + .56 * h) * uLeucht * 1.5 * (.7 + .3 * sin(uZeit * 40. + y.z * 90.)), .4) * smoothstep(0., .25, h) * platz(k, 2., .9) * uMenge);
    }
  }
  else if (art == ${KRUEMEL}){                         // Bröckchen der Blöcke, wie beim Abbauen
    float w = z.x * 2. * PI, leben = 1. + .9 * z.w, t = uKnall - .01; if (t > 0. && t < leben){
      vec3 v = vec3(cos(w) * (1.5 + 8. * z.y), 4. + 11. * z.z, sin(w) * (1.5 + 8. * z.y)), m = vec3(cos(w), .2, sin(w)) * vec3(1.4, 1., 1.4) + bogen(v, .5, 21., t); m.y = max(m.y, .06); vec3 n = normalize(uKamera - m);
      bildchen(m, uBildRechts, uBildHoch, .022 + .045 * y.x * y.x, 7, vec4(mix(uTonA, uTonB, step(.45, y.y)) * (.6 + .5 * y.z) * (uSonneFarbe * oben(m) * (.12 + .7 * max(dot(n, uSonne), 0.)) + uLichtOben * .7 + lampen(m)) + glut(.5 * exp(-t * 3.)) * uLeucht * step(.8, y.w), 1.) * smoothstep(leben, leben - .25, t) * platz(m, 2.4, 1.1) * uMenge);
    }
  }
  else if (art == ${WIND}){                            // Striche an der Kamera vorbei. uMass: Radius innen, außen, Länge des Raums, Dicke. uLauf: Weg, Tempo, Strichlänge, Deckkraft
    vec3 a, b; quere(uAchse, a, b); float w = z.x * 2. * PI, r = mix(uMass.x, uMass.y, sqrt(z.y)), l = uMass.z, lauf = mod(z.z * l - uLauf.x - uZeit * uLauf.y * (.7 + .6 * y.x), l) - l * .5; vec3 m = uKamera + (a * cos(w) + b * sin(w)) * r + uAchse * lauf;
    strich(m, m - uAchse * uLauf.z * (.4 + y.y), uMass.w * (.3 + z.w * z.w) * (1. + r * .03), vec4(mix(uTonA, uTonB, y.z) * uLeucht, uLauf.w) * (.25 + z.w) * smoothstep(.5, .36, abs(lauf / l)) * platz(m, 1.3, 1.) * uMenge);
  }
  else if (art == ${GLUTREGEN}){                       // Glut steigt aus der Tiefe auf. uMass: Radius, Höhe, Dauer, Größe
    float uhr = uZeit / (uMass.z * (.7 + .6 * z.x)) + z.y * 9., t = fract(uhr); y = wurf(i, 300 + int(mod(uhr, 997.))); float w = y.x * 2. * PI; vec3 m = uVon + vec3(cos(w), 0., sin(w)) * uMass.x * sqrt(y.y) * (1. + .5 * t) + vec3(0., uMass.y * t * (.5 + .7 * y.z), 0.);
    m += wirbel(vec3(y.xyz * 7.) + vec3(0., t * 2., 0.), uZeit * 1.3) * (.15 + .7 * t); punkt(m, uMass.w * (.5 + z.w), glut(mix(.92, .3, t) + .12 * sin(uZeit * 13. + z.w * 60.)) * uLeucht * smoothstep(0., .06, t) * smoothstep(1., .75, t) * platz(m, 1.4, .7) * uMenge);
  }
  else {                                               // Lava tropft an der Wand herunter. Er fällt schneller, deshalb ziehen die Tropfen nach oben
    float w = z.x * 2. * PI, l = 22., h = mod(z.z * l - uKamera.y - uZeit * (3. + 3. * y.x), l) - l * .5; vec3 m = vec3(cos(w) * (2.1 + .7 * z.y), uKamera.y + h, sin(w) * (2.1 + .7 * z.y));
    strich(m, m + vec3(0., .16 + .3 * y.y, 0.), .01 + .014 * y.z, vec4(glut(.6 + .2 * y.w) * uLeucht * 1.2, .6) * smoothstep(.5, .4, abs(h / l)) * platz(m, 2., .8) * uMenge);
  }
  if (vFarbe.a < .003 && dot(vFarbe.rgb, vec3(1.)) < .002) O = uKamera;                   // nichts zu sehen: alle Ecken auf einen Punkt
  ort = O;
}`;
const KORN_F = `flat in uvec2 vForm; in vec4 vFarbe; in vec2 vEcke;
vec4 frei(){
  if (verdeckt(gl_FragCoord) > .99) discard;
  if (vForm.y == 1u){ float l = vEcke.y * .5 + .5; return vFarbe * l * l * (1. - vEcke.x * vEcke.x); }
  if (vForm.y == 2u){ float hof = max(1. - dot(vEcke, vEcke), 0.), kern = step(max(abs(vEcke.x), abs(vEcke.y)), .2); return vec4(vFarbe.rgb * (kern + hof * hof * hof * .06), vFarbe.a * kern * min(1., dot(vFarbe.rgb, vec3(1.)))); }
  ivec2 q = clamp(ivec2((vEcke * .5 + .5) * 8.), 0, 7); uint b = q.y < 4 ? vForm.x : vForm.y; if ((b >> uint((q.y & 3) * 8 + q.x) & 1u) == 0u) discard;
  return vec4(vFarbe.rgb * (.84 + .16 * float(q.x + q.y & 1)), vFarbe.a);
}`;

// ---------- Rauch und Staub: eckige Wölkchen, die Licht annehmen ----------
const FAHNE = 0, SPRUNG = 1, RING = 2, SAEULE = 3, SCHWELEN = 4;
const RAUCH_V = `${GRUND}
out vec2 vEcke, vHin; out vec4 vArt; out vec3 vTon, vWarm, vGlut; out float vDick, vSonne, vZart;
void form(inout vec3 ort, inout vec3 normale){
  int i = gl_InstanceID, art = int(uArt + .5); vec4 z = wurf(i, 20 + art), y = wurf(i, 30 + art); vec2 e = ort.xy; vec3 m = vec3(0.); float g = 0., da = 0., t = 0., roll = 0., flach = 1., huefte = 0., sonnig = 1., zart = 0.; vGlut = vec3(0.); vTon = mix(uTonA, uTonB, y.y);
  if (art == ${FAHNE}){                                // jedes Wölkchen gehört zu einer festen Stelle der Bahn. Beim Zurückspulen verschwindet genau dieses wieder in der Düse
    int s = i % ${BAHN - 1}; vec4 a = uBahn[s + 1], b = uBahn[s], k = uSpur[s + 1]; int nr = int(k.x) * 41 + i / ${BAHN - 1}; z = wurf(nr, 21); y = wurf(nr, 22); vec4 o = mix(a, b, z.x); t = o.w; vec3 vor = b.xyz - a.xyz, weit = vec3(vor.z, 0., -vor.x) / max(length(vor.xz), .01) * (z.y < .5 ? -1. : 1.); float staub = step(k.z, k.y), kraft = max(k.y * .7, k.z);
    if (t > 0.){
      m = mix(o.xyz + uVon, vec3(o.x, .08, o.z) + weit * .42, staub) + bogen((vec3(y.x, z.z, y.z) - .5) * mix(vec3(3.2, 1.6, 3.2), vec3(1.6, 0., 1.6), staub) + staub * (weit * (2.2 + 3. * y.z) + vec3(0., .35 + .5 * z.z, 0.)), 1.9, -.12, t) + wirbel(o.xyz * .4 + z.xyz * 3., uZeit * .35) * .22 * min(t * 2., 1.);
      g = mix(.22, .2, staub) + mix(.55 + .5 * z.w, .5 + .45 * z.w, staub) * (1. - exp(-1.7 * t)); flach = mix(1., .5, staub); huefte = staub; da = kraft * smoothstep(0., .06, t) * smoothstep(1.45, .2, t) * .68; vGlut = glut(.72 * exp(-t * 9.)) * k.z * uLeucht; vTon = mix(vec3(.62, .6, .58) * (.8 + .3 * y.y), vTon, staub); roll = t;
    }
  }
  else if (art == ${SPRUNG}){ t = uLauf.x;             // Absprung: Ein Ring läuft über das Gras
    float w = (float(i) + z.x) / uZahl * 2. * PI, weg = .7 + (2.6 + 1.6 * z.y) * (1. - exp(-2.6 * t)); g = .16 + (.42 + .4 * z.z) * (1. - exp(-2.4 * t)); m = uVon + vec3(cos(w) * weg, g * .4 + .25 * z.w * t, sin(w) * weg); da = smoothstep(0., .05, t) * smoothstep(1.5, .15, t) * .7; roll = t * 1.4; flach = .6; huefte = 1.;
  }
  else if (art == ${RING}){ t = max(uKnall, 0.);       // Aufprall: Die Wand aus Staub rollt flach nach außen. Hinten zuerst gemalt, vorn zuletzt
    float w = PI * (float(i) + z.x) / uZahl * (i % 2 == 0 ? 1. : -1.), e1 = 1. - exp(-2.1 * t), weg = 1.4 + (9.5 + 4.5 * z.y) * e1, vorn = smoothstep(.1, .95, dot(vec2(sin(w), -cos(w)), uKamera.xz) / max(length(uKamera.xz), .01)); g = (.5 + (1.75 + 1.2 * z.z) * (1. - exp(-1.9 * t))) * (1. - .3 * vorn); flach = 1. - .5 * vorn;   // zur Kamera hin niedriger, sonst verdeckt der Staub alles
    m = vec3(sin(w) * weg, g * .3 + .9 * z.w * (1. - exp(-1.3 * t)), -cos(w) * weg) + wirbel(vec3(w * 3., t * .4, y.x * 5.), uZeit * .3) * .35 * min(t, 1.); da = smoothstep(0., .05, t) * smoothstep(1., .28, t / (2.3 + y.w)) * (.92 - .7 * vorn); vGlut = glut(.55 * exp(-t * 11.)) * uLeucht; roll = t * 1.1; sonnig = .3 + .7 * smoothstep(-.7, .8, dot(vec3(sin(w), .5 * z.w, -cos(w)), uSonne));
  }
  else if (art == ${SAEULE}){ t = max(uKnall - .03, 0.);  // hinter ihm steigt der Rauch auf, innen glüht er noch
    float q = (float(i) + z.x) / uZahl * 2. - 1., auf = (1. - exp(-1.15 * t)) * (2.2 + 6.2 * z.y * z.y), breit = 1.1 + .22 * auf; g = .4 + (.95 + 1.1 * z.z) * (1. - exp(-1.6 * t)) * (.7 + .08 * auf);
    m = vec3((y.x * 2. - 1.) * breit * sqrt(1. - q * q), .15 + auf, q * breit - 1.7) + wirbel(vec3(y.xz * 5., auf * .5), uZeit * .4) * .4 * min(t, 1.); da = smoothstep(0., .07, t) * smoothstep(1., .35, t / (2.8 + y.w)) * .9; vGlut = glut(.95 * exp(-t * 2.6) * (1. - auf * .07) * (.45 + .55 * step(.5, y.w))) * uLeucht; vTon = mix(vTon, vec3(.22, .2, .19), .65) * .7; roll = -t * .5; sonnig = .1 + .9 * smoothstep(-.35, 1.1, dot(vec3((y.x * 2. - 1.) * sqrt(1. - q * q), .3 * z.y, q), uSonne) + .25 * z.y);
  }
  else { t = 4.5 * fract(uZeit * .16 + z.x);           // danach schwelt der Krater weiter
    float auf = t * 1.1; g = .4 + .34 * t; m = uVon + vec3((y.x - .5) * 2.2 + t * .3, .2 + auf, (y.z - .5) * 2.) + wirbel(vec3(y.xz * 5., auf * .4), uZeit * .3) * .3; da = smoothstep(0., .8, t) * smoothstep(4.5, 1.2, t) * .55; vTon = mix(vTon, vec3(.2), .7) * .6; roll = -t * .3; zart = .85; sonnig = .3 + .5 * smoothstep(0., 3., t);
  }
  bool gross = art == ${RING} || art == ${SAEULE}; da *= uMenge * platz(m, gross ? 3.6 : 1.8, art == ${FAHNE} ? .8 : gross ? 1.5 + g : 1.25); if (gross) da *= smoothstep(3., 14., distance(m, uKamera)); if (gross || huefte > .5) da *= davor(m, uHuefte, gross ? 1.3 + g : 1.1); if (da < .01) g = 0.;
  vZart = max(huefte, zart); vEcke = e; vArt = vec4(z.zw, roll, clamp(floor(g * 15.), 8., 20.)); vDick = da; vSonne = oben(m) * sonnig; vHin = vec2(dot(uSonne, uBildRechts), dot(uSonne, uBildHoch)); vWarm = lampen(m); vWarm *= (zart > 0. ? .25 : .6) / (1. + dot(vWarm, vec3(.16))); ort = g > 0. ? m + (uBildRechts * e.x * (1. + .3 * y.w) + uBildHoch * e.y * flach) * g : uKamera;
}`;
const RAUCH_F = `in vec2 vEcke, vHin; in vec4 vArt; in vec3 vTon, vWarm, vGlut; in float vDick, vSonne, vZart; uniform vec3 uBildRechts, uBildHoch;
float dichte(vec2 q){ return hRausch(vec3(q * .17 + vArt.xy, vArt.x * 7. - vArt.z * .16)) * .62 + hRausch(vec3(q * .47 - vArt.yx, vArt.y * 5. - vArt.z * .3 + uZeit * .02)) * .38; }
vec4 frei(){
  if (verdeckt(gl_FragCoord) > .99) discard;
  vec2 q = (floor(vEcke * vArt.w) + .5) / vArt.w; float r = dot(q, q); if (r > 1.) discard;                 // man soll die Pixel sehen
  float n = dichte(q), voll = (1. - r) * 1.05 + (n - .5) * mix(2.5, 1.7, vZart) - .14 - (1. - vDick) * .75, d = smoothstep(0., mix(.42, .9, vZart), voll) * smoothstep(0., .2, vDick) * mix(1., .62, vZart); if (d < .01) discard;
  d *= clamp(luft(gl_FragCoord) * 2.2, 0., 1.);                                                            // wird weich, wo es den Boden berührt
  vec3 raus = normalize(uBildRechts * q.x + uBildHoch * q.y + cross(uBildRechts, uBildHoch) * sqrt(1. - r) + 1e-4), blick = normalize(vOrt - uKamera); float schatt = clamp((n - dichte(q + vHin * .3)) * mix(2.4, 1., vZart) + .5, 0., 1.);
  float seite = mix(dot(raus, uSonne) * .5 + .5, .72, vZart * .8), durch = hKeule(dot(blick, uSonne), .5) * (1. - .93 * smoothstep(.05, .95, voll));      // dünne Ränder leuchten im Gegenlicht
  vec3 c = vTon * (uSonneFarbe * vSonne * (1.05 * seite * seite * seite * (.1 + 1.2 * schatt) + durch * .2) + mix(uLichtUnten, uLichtOben, raus.y * .5 + .5) * (.4 + .75 * schatt) + vWarm * (.35 + .65 * schatt)) + vGlut * smoothstep(.46, .74, n) * (1.15 - r);
  return vec4(c, 1.) * d;
}`;

// ---------- Flamme, Glutschild, Druckkegel und Stoßring: Rohre aus einem Gitter ----------
const FLAMME = 0, SCHILD = 1, KEGEL = 2, STOSS = 3;
const ROHR_V = `${GRUND}
out vec2 vEcke, vQuer; out vec3 vRaus; out float vDa;
void form(inout vec3 ort, inout vec3 normale){
  float w = ort.x * 2. * PI, u = ort.y, r = 0.; int art = int(uArt + .5); vec3 a, b, m; quere(uAchse, a, b); vec3 quer = a * cos(w) + b * sin(w); vEcke = ort.xy; vQuer = vec2(cos(w), sin(w)); vRaus = quer; vDa = uMenge;
  if (art == ${FLAMME}){ float flackern = 1. + .14 * sin(uZeit * 43. - u * 14.) + .09 * sin(uZeit * 71. + w * 2.); r = uMass.x * (.5 + 1.7 * u) * pow(1. - u, .6) * flackern; m = uVon + uAchse * u * uMass.y * (.9 + .1 * sin(uZeit * 37.)); }
  else if (art == ${SCHILD}){ r = uMass.x * pow(u, .62) * (1. + .05 * sin(w * 5. + uZeit * 17.) * u); m = uVon - uAchse * (r * r * .55 + max(u - .6, 0.) * uMass.y); vRaus = normalize(quer * 1.1 * r + uAchse); }
  else if (art == ${KEGEL}){ r = .25 + uMass.x * pow(u, .75) * (1. + .03 * sin(w * 7. + uZeit * 23.)); m = uVon - uAchse * (u * u * uMass.y); vRaus = normalize(quer + uAchse * .7); }
  else { r = .8 + 15. * (1. - exp(-2.8 * uKnall)) - (1. - u) * 1.1; m = vec3(0., .02 + u * u * .28 * (1. + .4 * sin(w * 13.)), 0.); }
  ort = m + quer * r; vDa *= smoothstep(1.2, 3., distance(ort, uKamera));
}`;
const ROHR_F = `${GLUT}in vec2 vEcke, vQuer; in vec3 vRaus; in float vDa; uniform float uArt, uLeucht, uKnall; uniform vec4 uMass; uniform vec3 uTonA;
vec4 frei(){
  if (verdeckt(gl_FragCoord) > .99) discard;
  int art = int(uArt + .5); float u = vEcke.y, zu = abs(dot(normalize(vRaus), normalize(uKamera - vOrt))), weich = clamp(luft(gl_FragCoord) * 2.5, 0., 1.);
  if (art == ${FLAMME}){
    float s = floor(u * uMass.y * 9.) / (uMass.y * 9.), n = hRausch(vec3(floor(vQuer * 5.) * .07, s * uMass.y * .16 - uZeit * 1.7)) * .6 + hRausch(vec3(floor(vQuer * 7.) * .13 + .4, s * uMass.y * .37 - uZeit * 2.9)) * .4;
    float knoten = .8 + .45 * pow(.5 + .5 * cos(s * uMass.y * 5.5), 4.) * exp(-s * 4.), h = pow(zu, 1.3) * (1.12 - s) * knoten * (.35 + 1.15 * n), an = smoothstep(.1, .3, h) * weich * vDa; return vec4(glut(h * uMass.z) * uLeucht * uMass.w, .75 * smoothstep(.1, .6, h)) * an;
  }
  if (art == ${SCHILD}){
    float n = hRausch(vec3(vQuer * .45, u * .5 - uZeit * 1.5)) * .6 + hRausch(vec3(vQuer * 1.1, u * 1.1 - uZeit * 2.6)) * .4, rand = pow(1. - zu, 2.), nase = exp(-u * 5.), kragen = smoothstep(1., .5, u), faden = smoothstep(.48, .74, n + (1. - u) * .12);
    float h = kragen * (nase * .8 + rand * (.35 + .75 * faden) + faden * .4) * vDa; return vec4((glut(h) * 1.5 + vec3(1.5, .16, .8) * rand * kragen * (1. - nase) * (.2 + n) * vDa) * uLeucht, .6 * smoothstep(.1, .7, h)) * smoothstep(0., .04, u) * smoothstep(.02, .3, h);
  }
  // Druckkegel und Stoßring: feuchte Luft und Staub, vom Tageslicht beschienen
  float n = art == ${KEGEL} ? hRausch(vec3(vQuer * .9, u * .7 - uZeit * 2.2)) * .55 + hRausch(vec3(vQuer * 2.3, u * .4 - uZeit * 3.1)) * .45 : hRausch(vec3(vQuer * 1.6, u * .5 - uKnall)) * .5 + hRausch(vec3(vQuer * 4.1, u * .9 + uKnall * .7)) * .5;
  float a = (art == ${KEGEL} ? smoothstep(.46, .74, n + pow(1. - zu, 2.) * .3) * smoothstep(0., .3, u) * smoothstep(1., .5, u) * (.12 + .4 * pow(1. - zu, 1.5)) : u * u * smoothstep(1., .82, u) * smoothstep(.3, .62, n) * 1.3) * vDa * weich;
  vec3 c = uTonA * (uSonneFarbe * uSonnenschein * (.35 + .5 * hKeule(dot(normalize(vOrt - uKamera), uSonne), .4) * .5) + uLichtOben * .8); return vec4(c, 1.) * a;
}`;

// ---------- Bänder an den Flügelspitzen ----------
const BAND_V = `uniform float uPixel, uMenge; uniform vec4 uSpitzen[${BAHN * 2}]; out vec2 vEcke; out float vDa;
void form(inout vec3 ort, inout vec3 normale){
  int i = int(ort.x * ${BAHN - 1}. + .5), s = gl_InstanceID * ${BAHN}; vec4 h = uSpitzen[s + i]; vec3 vor = uSpitzen[s + max(i - 1, 0)].xyz - uSpitzen[s + min(i + 1, ${BAHN - 1})].xyz, quer = cross(vor, uKamera - h.xyz);
  float alt = ort.x, d = .012 + .05 * alt, breit = max(d, uPixel * distance(h.xyz, uKamera)); vEcke = ort.xy; vDa = h.w * min(1., d / breit) * pow(1. - alt, 1.4) * smoothstep(0., .04, alt) * smoothstep(.8, 1.8, distance(h.xyz, uKamera)) * uMenge;
  ort = h.xyz + quer / max(length(quer), 1e-4) * (ort.y * 2. - 1.) * breit + vec3(sin(uZeit * 2.1 + alt * 9.), cos(uZeit * 1.7 + alt * 11.), 0.) * .03 * alt;
}`;
const BAND_F = `in vec2 vEcke; in float vDa;
vec4 frei(){ if (verdeckt(gl_FragCoord) > .99) discard; float q = vEcke.y * 2. - 1., a = vDa * (1. - q * q) * (.7 + .3 * sin(vEcke.x * 40. + uZeit * 9.)); return vec4((uSonneFarbe * uSonnenschein * (.3 + .4 * hKeule(dot(normalize(vOrt - uKamera), uSonne), .5)) + uLichtOben) * a, a * .75); }`;

// ---------- Was in welcher Welt durch die Luft schwebt ----------
// zahl: niedrig, mittel, hoch. mass: Größe, Schaukeln, -, Abstand zur Linse. lauf: leuchtet, heller im Gegenlicht, dreht sich, Deckkraft
const POLLEN = { zahl: [130, 380, 750], kasten: [14, 7, 14], fall: [.12, -.03, .07], mass: [.011, .5, 0, 1.2], lauf: [0, 5, 0, .75], a: [.95, .8, .45], b: [1, .95, .75], formen: [5, 7] };
const BLUETEN = { zahl: [30, 80, 140], kasten: [18, 9, 18], fall: [.7, -.45, .3], mass: [.05, .5, 0, 1.6], lauf: [0, 1.2, 1.6, 1], a: [.9, .4, .5], b: [.95, .85, .8], formen: [0, 0] };
const LUEFTE = {
  wiese: [BLUETEN, POLLEN],
  wueste: [{ zahl: [150, 450, 850], kasten: [16, 5, 16], fall: [5, -.1, 1.2], mass: [.016, .25, 0, 1.4], lauf: [0, 2.5, 0, .8], a: [.75, .5, .26], b: [.9, .68, .4], formen: [7, 5] }, null],
  schnee: [{ zahl: [350, 1000, 1900], kasten: [18, 12, 18], fall: [.35, -1.3, .2], mass: [.034, .4, 0, 1.1], lauf: [0, 1.2, .5, .95], a: [.8, .86, 1], b: [.9, .94, 1], formen: [2, 3] }, null],
  nether: [{ zahl: [110, 280, 520], kasten: [15, 9, 15], fall: [.25, -.35, .1], mass: [.032, .6, 0, 1.3], lauf: [0, 0, 1.2, 1], a: [.05, .04, .04], b: [.18, .14, .13], formen: [4, 4] }, { zahl: [60, 150, 280], kasten: [15, 9, 15], fall: [.2, .8, .1], mass: [.013, .7, 0, 1.3], lauf: [3.4, 0, 0, 1], a: [1, .24, .03], b: [1, .5, .1], formen: [5, 5] }],
  ende: [{ zahl: [70, 180, 320], kasten: [14, 8, 14], fall: [0, .12, 0], mass: [.05, .8, 0, 1.3], lauf: [0, 0, .4, 1], a: [.3, .1, .6], b: [.6, .25, .9], formen: [6, 6] }, { zahl: [60, 150, 280], kasten: [14, 8, 14], fall: [.05, .2, 0], mass: [.012, .8, 0, 1.3], lauf: [2.4, 0, 0, 1], a: [.4, .1, 1], b: [.85, .3, 1.1], formen: [5, 5] }]
};
const SCHACHT = { zahl: [100, 260, 480], kasten: [7, 9, 7], fall: [.05, .5, .04], mass: [.012, .4, 0, 1], lauf: [0, 2, 0, .8], a: [.9, .75, .55], b: [1, .95, .85], formen: [5, 7] };
const STAUB = { wiese: [[.34, .25, .16], [.42, .33, .22]], wueste: [[.72, .55, .33], [.8, .65, .42]], schnee: [[.78, .83, .92], [.9, .93, 1]], nether: [[.26, .09, .07], [.34, .15, .12]], ende: [[.6, .58, .4], [.72, .7, .5]] };
const HALM = { wiese: [[.1, .25, .04], [.21, .37, .08], [8, 1]], wueste: [[.72, .52, .28], [.9, .7, .42], [7, 7]], schnee: [[.82, .88, 1], [.95, .97, 1], [2, 3]], nether: [[.3, .04, .04], [.45, .1, .06], [8, 4]], ende: [[.6, .58, .38], [.45, .15, .6], [7, 6]] };
const KRUME = { wiese: [[.13, .25, .05], [.2, .12, .07]], wueste: [[.7, .54, .32], [.6, .44, .25]], schnee: [[.8, .86, .95], [.2, .13, .08]], nether: [[.2, .03, .03], [.1, .02, .02]], ende: [[.66, .65, .42], [.5, .48, .3]] };
const BLENDE = { tag: .82, morgen: 1, abend: 1.15, nacht: 5.5, nether: 1.5, ende: 3.4 };        // wie in stimmung.js: Ist die Blende weit offen, darf Feuer nicht so hell sein

// ---------- Rechnen ----------
const quer = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], weiter = (o, v, l) => o.map((x, i) => x + v[i] * l), laenge = v => Math.hypot(...v);
// Wohin zeigen Kopf, Gesicht und linke Seite der Figur?
function achsen(f){
  const [cd, sd, cn, sn, cs, ss] = [f.dreh, f.neigung, f.schraube].flatMap(w => [Math.cos(w), Math.sin(w)]), d = ([x, y, z]) => [x * cd + z * sd, y, z * cd - x * sd];
  return { kopf: d([0, cn, sn]), vorn: d([ss, -cs * sn, cs * cn]), links: d([cs, ss * sn, -ss * cn]) };
}
const innen = (f, a, ort) => { const d = ort.map((x, i) => x - f.mitte[i]); return [a.links, a.kopf, a.vorn].map(v => v[0] * d[0] + v[1] * d[1] + v[2] * d[2]); }, aussen = (mitte, a, [x, y, z]) => weiter(weiter(weiter(mitte, a.links, x), a.kopf, y), a.vorn, z);
// Falls skin.js nicht sagt, wo die Flügelspitzen sind (von der Körpermitte aus: links, hoch, nach vorn)
const ersatz = (f, seite) => [seite * (.45 + 1.15 * f.offen), .1 + .3 * f.offen, -.3];

export function baueFunken(motor, kacheln){
  const netze = [];
  const netz = (was, form, vertex, frei, reihe) => { const n = motor.netz({ form, vertex, frei, doppelt: true, reihe, sichtbar: false, werte: { uArt: was, uAchse: [0, 1, 0], uVon: [0, 0, 0], uTonA: [1, 1, 1], uTonB: [1, 1, 1], uMass: [0, 0, 0, 0], uLauf: [0, 0, 0, 0], uKasten: [1, 1, 1], uFall: [0, 0, 0], uFormen: [0, 0] } }); netze.push(n); return n; };
  const korn = was => netz(was, { ...VIERECK, mal: 1 }, KORN_V, KORN_F, 23), rauch = was => netz(was, { ...VIERECK, mal: 1 }, RAUCH_V, RAUCH_F, 21), rohr = (was, b = 28, h = 12) => netz(was, gitter(b, h), ROHR_V, ROHR_F, 22);
  const n = {
    fahne: rauch(FAHNE), sprung: rauch(SPRUNG), saeule: rauch(SAEULE), ring: rauch(RING), schwelen: rauch(SCHWELEN), stoss: rohr(STOSS, 72, 5), schweif: rohr(FLAMME), flamme: rohr(FLAMME), schild: rohr(SCHILD), kegel: rohr(KEGEL), band: netz(0, { ...gitter(BAHN - 1, 1), mal: 2 }, BAND_V, BAND_F, 22),
    luftA: korn(LUFT), luftB: korn(LUFT), wuermchen: korn(WUERMCHEN), halme: korn(HALME), kruemel: korn(KRUEMEL), regen: korn(REGEN), strahl: korn(STRAHL), wind: korn(WIND), glut: korn(GLUTREGEN), tropfen: korn(TROPFEN)
  };
  // Schaltet einen Effekt an: menge 0 bis 1, zahl je Stufe [niedrig, mittel, hoch]
  function zeige(netz, menge, zahl, werte){
    netz.sichtbar = menge > .01; if (!netz.sichtbar) return;
    if (zahl) netz.mal = netz.werte.uZahl = zahl[motor.stufeNr] ?? zahl.at(-1); netz.werte.uMenge = menge; Object.assign(netz.werte, werte);
  }
  const luefte = (netz, menge, l) => zeige(netz, l ? menge : 0, l?.zahl, l && { uKasten: l.kasten, uFall: l.fall, uMass: l.mass, uLauf: l.lauf, uTonA: l.a, uTonB: l.b, uFormen: l.formen });

  // ---------- Die Flugbahn: An festen Stellen einmal ausgerechnet und gemerkt ----------
  const bekannt = new Map(), stelle = nr => {
    let e = bekannt.get(nr); if (e) return e;
    const s = szene(klemme(nr * DP), 0), f = s.figur, a = achsen(f); e = { ort: f.mitte, y: s.y, rakete: f.rakete * (1 - s.all), offen: f.offen * (1 - s.all), achsen: a }; bekannt.set(nr, e); return e;
  };
  let absprung = .02; while (absprung < .5 && K.HOEHE(absprung) < .04) absprung += .0005;             // da verlassen die Füße den Boden
  const bahn = new Float32Array(BAHN * 4), spur = new Float32Array(BAHN * 4), spitzen = new Float32Array(BAHN * 8);

  function bild(s){
    const f = s.figur, k = s.kamera, a = achsen(f), blick = schaue(k.ort, k.ziel, k.rolle), hell = misch(misch(BLENDE[s.art] || 1, .95, weich(.3, .85, s.all)), 2.2, s.unten), leucht = hell ** -.85, welt = STAUB[s.welt] ? s.welt : "wiese", [staubA, staubB] = STAUB[welt];
    Object.assign(s.werte, { uBildRechts: [blick[0], blick[4], blick[8]], uBildHoch: [blick[1], blick[5], blick[9]], uGesicht: weiter(f.mitte, a.kopf, .62), uHuefte: weiter(f.mitte, a.kopf, -.4), uLeucht: leucht, uKnall: s.knall });
    const unten = 1 - weich(18, 55, s.y), hier = unten * (1 - weich(.02, .4, s.unten)) * (1 - s.sturz), heiss = f.glut, vorher = s.knall < 0;

    // Was in der Luft dieser Welt schwebt. Im Schacht nur Staub
    const nachts = s.art === "nacht" && welt === "wiese", abends = s.art === "abend" && welt === "wiese", tief = weich(.35, .8, s.unten);
    if (tief > 0){ luefte(n.luftA, 0); luefte(n.luftB, tief, SCHACHT); } else { luefte(n.luftA, nachts ? 0 : hier, LUEFTE[welt][0]); luefte(n.luftB, hier * (nachts ? .5 : 1), LUEFTE[welt][1]); }
    zeige(n.wuermchen, nachts ? hier : abends ? hier * .6 : 0, nachts ? [45, 120, 200] : [12, 30, 48], { uTonA: [2.6, 3.4, .5], uTonB: [3.6, 2.9, .4] });

    // Flugbahn für Rauchfahne, Halme und Bänder
    const nr = Math.floor(s.p / DP), orte = f.orte || {}, enden = [0, 1].map(j => orte.spitzen?.[j] ? innen(f, a, orte.spitzen[j]) : ersatz(f, j ? -1 : 1)); let rauchig = 0, amBoden = 0, streifen = 0;
    if (s.p > .05 && s.p < .4 && s.all < .95){
      for (let i = 0; i < BAHN; i++){
        const e = stelle(nr + 1 - i), v = stelle(nr - i), tempo = Math.hypot(...e.ort.map((x, j) => x - v.ort[j])) / DP, tiefe = Math.exp(-Math.max(e.y - .1, 0) * .75) * weich(60, 260, tempo) * (e.y < 6 ? 1 : 0);
        bahn.set([...e.ort, (s.p - (nr + 1 - i) * DP) * UHR], i * 4); spur.set([nr + 1 - i, tiefe, e.rakete, 0], i * 4); rauchig = Math.max(rauchig, e.rakete, tiefe * .6); amBoden = Math.max(amBoden, tiefe);
        for (const [j, seite] of [[0, 0], [1, BAHN]]) spitzen.set([...aussen(i ? e.ort : f.mitte, i ? e.achsen : a, enden[j]), weich(.45, .9, e.offen) * weich(150, 420, tempo) * weich(.15, .8, e.y)], (seite + i) * 4);
        streifen = Math.max(streifen, spitzen[i * 4 + 3]);
      }
    }
    // Der Strahl geht für die Kamera immer vom Körper weg, sonst liefe er über den Skin
    const duese = orte.rakete || weiter(weiter(f.mitte, a.kopf, .88), a.links, -.37), zurSeite = quer(a.kopf, k.ort.map((x, i) => x - f.mitte[i])), breit = laenge(zurSeite) || 1, neben = duese.reduce((l, x, i) => l + (x - f.mitte[i]) * zurSeite[i] / breit, 0), schraeg = weiter(weiter(a.kopf.map(x => -x), a.links, -.12), zurSeite, .19 * neben / (Math.abs(neben) + .08) / breit), weg = schraeg.map(x => x / laenge(schraeg)), feuer = f.rakete * Math.max(s.schub, 1 - s.all);
    zeige(n.fahne, rauchig > .02 ? 1 : 0, [31, 62, 124], { uBahn: bahn, uSpur: spur, uVon: weiter(duese, weg, 3).map((x, i) => x - f.mitte[i]), uTonA: staubA, uTonB: staubB });
    zeige(n.halme, amBoden > .05 ? 1 : 0, [62, 155, 310], { uBahn: bahn, uSpur: spur, uTonA: HALM[welt][0], uTonB: HALM[welt][1], uFormen: HALM[welt][2] });
    zeige(n.band, streifen * .55, null, { uSpitzen: spitzen });
    const seit = (s.p - absprung) * UHR; zeige(n.sprung, seit > 0 && seit < 1.5 ? 1 : 0, [12, 20, 30], { uLauf: [seit, 0, 0, 0], uVon: [K.FX(absprung), 0, K.FZ(absprung)], uTonA: staubA, uTonB: staubB });

    // Rakete: Strahl, Funken und ihr Licht. Im All ist der Strahl länger
    const gross = s.schub, flacker = .85 + .15 * Math.sin(s.zeit * 41) * Math.sin(s.zeit * 23);
    zeige(n.flamme, feuer, null, { uVon: duese, uAchse: weg, uMass: [misch(.18, .26, gross), misch(4.4, 7, gross), misch(1.45, 1, gross), 1.4] });
    zeige(n.strahl, Math.max(feuer, heiss), heiss > feuer ? [30, 80, 150] : [36, 90, 170], heiss > feuer ? { uVon: weiter(f.mitte, [0, -1, 0], .9), uAchse: [0, 1, 0], uMass: [1.1, 3, 24, .022] } : { uVon: duese, uAchse: weg, uMass: [.05, 2.2, misch(15, 24, gross), .018] });
    if (feuer > .05) s.lampen.push({ ort: weiter(duese, weg, 2.4), weit: 13, farbe: [4.5, 2, .7].map(x => x * feuer * flacker * leucht) });

    // Sturz: Vor ihm glüht die Luft, hinter ihm bleibt eine Feuerspur. Kurz vor dem Boden schiebt er einen Kegel aus Luft vor sich her
    const nase = [f.mitte[0] + a.kopf[0] * .75, f.mitte[1] - 1.75, f.mitte[2] + a.kopf[2] * .75], druck = vorher && s.sturz > 0 ? weich(48, 14, s.y) * weich(0, 2.5, s.y) : 0;
    zeige(n.schild, heiss, null, { uVon: nase, uAchse: [0, -1, 0], uMass: [1.75, 3.2, 0, 0] });
    zeige(n.schweif, heiss * .8, null, { uVon: weiter(f.mitte, [0, 1, 0], -.4), uAchse: [0, 1, 0], uMass: [.95, 9, .74, 1] });
    zeige(n.kegel, druck, null, { uVon: weiter(nase, [0, -1, 0], .35), uAchse: [0, -1, 0], uMass: [2.5, 2.6, 0, 0], uTonA: [.9, .92, .96] });
    if (heiss > .05) s.lampen.push({ ort: nase, weit: 10, farbe: [4.5, 1.8, .5].map(x => x * heiss * flacker * leucht) });

    // Luftstreifen: weiß beim Fliegen, blau auf dem Weg ins All, glühend beim Sturz, braun im Schacht
    const flug = weich(.4, 1.5, s.y) * (1 - weich(.15, .5, s.all)) * f.wind * (s.sturz > 0 || !vorher ? 0 : 1), schnell = Math.max(s.schub, s.sturz, s.unten * .9, flug * .5), tempo = s.schub > 0 || s.sturz > 0 || s.unten > 0;
    const richtung = tempo ? [0, s.schub > 0 ? 1 : -1, 0] : (e => { const d = e.ort.map((x, i) => x - stelle(nr - 1).ort[i]), l = laenge(d); return l > .001 ? d.map(x => x / l) : [0, 1, 0]; })(stelle(nr + 1));
    zeige(n.wind, schnell, s.schub > 0 ? [60, 150, 280] : [26, 60, 110], {
      uAchse: richtung, uMass: s.schub > 0 ? [2.2, 26, 90, .022] : s.unten > 0 ? [1, 3, 16, .006] : [1.8, 10, 34, .012], uLauf: [tempo ? Math.abs(s.y) : s.y - f.mitte[2], s.schub > 0 ? 70 : s.unten > 0 ? 9 : s.sturz > 0 ? 42 : 13, s.schub > 0 ? 9 : s.unten > 0 ? 1.2 : s.sturz > 0 ? 4.5 : 1.8, s.schub > 0 ? .1 : .3],
      uTonA: s.schub > 0 ? [.7, 1.5, 3.2] : s.unten > 0 ? [.16, .12, .09] : [misch(.55, 2.4, heiss), misch(.62, .95, heiss), misch(.75, .3, heiss)], uTonB: s.schub > 0 ? [2.6, 2.6, 3] : s.unten > 0 ? [.34, .24, .15] : [.8, .82, .85]
    });

    // Aufprall. Läuft in echten Sekunden. Zuerst das Licht, dann Staub und Funken, zuletzt der Rauch
    const wucht = vorher ? 0 : 1, tief2 = 1 - weich(.1, .6, s.unten);
    zeige(n.stoss, wucht && s.knall < 1.4 ? Math.exp(-s.knall * 2.6) : 0, null, { uTonA: staubB.map(x => x * .5 + .5) });
    zeige(n.ring, wucht && s.knall < 3.4 ? tief2 : 0, [16, 30, 50], { uTonA: staubA, uTonB: staubB });
    zeige(n.saeule, wucht && s.knall < 3.9 ? tief2 : 0, [9, 16, 28], { uTonA: staubA, uTonB: staubB });
    zeige(n.schwelen, wucht ? weich(1.8, 3.6, s.knall) * tief2 : 0, [6, 11, 16], { uVon: [1, -1.8, -4], uTonA: staubA, uTonB: staubB });
    zeige(n.regen, wucht && s.knall < 1.7 ? 1 : 0, [50, 120, 230]);
    zeige(n.kruemel, wucht && s.knall < 2 ? 1 : 0, [40, 100, 190], { uTonA: KRUME[welt][0], uTonB: KRUME[welt][1] });
    // Nur der kurze Blitz. Das Nachglühen macht krater.js
    if (wucht && s.knall < .35) s.lampen.unshift({ ort: [0, 1.1, 0], weit: 24, farbe: [28, 20, 12].map(x => x * Math.exp(-s.knall * 15) * leucht) });
    // Glut: steigt nach dem Aufprall aus dem Krater auf, im Schacht aus der Lava ganz unten
    if (s.unten > .4) zeige(n.glut, s.unten, [16, 36, 64], { uVon: [f.mitte[0], k.ort[1] - 9, f.mitte[2]], uMass: [2.3, 17, 2.6, .011] });
    else zeige(n.glut, wucht * (.35 + .65 * Math.exp(-s.knall * .5)) * weich(.05, .5, s.knall) * tief2, [14, 36, 70], { uVon: [0, -.3, -1.2], uMass: [2, 6.5, 2.4, .014] });
    zeige(n.tropfen, tief * .9, [8, 18, 30]);
  }
  return { bild, entferne(){ for (const x of netze) x.entferne(); } };
}
