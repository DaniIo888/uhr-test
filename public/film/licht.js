// Licht im Film: Sonne, Schatten, Himmelslicht, Leuchtblöcke, Nebel und Sonnenstrahlen. Wird von motor.js in jeden Shader eingesetzt.
import { HIMMEL_UNIFORMS, HIMMEL_GLSL, WOLKENSCHATTEN_GLSL, WOLKEN_GLSL } from "/film/himmel.js";

// Steht am Anfang jedes Shaders. Alle Werte hier gelten für das ganze Bild und kommen aus film.js (werte)
export const KOPF = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DArray; precision highp sampler2DShadow;
uniform mat4 uSichtProj, uUmkehr, uVorher, uSchattenA, uSchattenB;
uniform vec4 uSchattenR;                 // Radius nah, Radius weit, 1 / Kartengröße, gibt es die weite Karte?
uniform vec3 uKamera; uniform vec2 uBild, uKlein; uniform float uZeit, uStufe, uSchritte;
uniform float uSonnenschein;             // 1: Sonne oder Mond scheint, 0: nicht (Nether, Schacht)
uniform vec3 uLichtOben, uLichtUnten;    // Licht vom Himmel und zurückgeworfen vom Boden
uniform vec4 uNebel;                     // Dichte, ab welcher Höhe dünner, wie schnell dünner, höchstens so dicht
uniform float uTiefeUnten;               // 1: im Schacht, kein Himmel zu sehen
uniform vec4 uLampe[4]; uniform vec3 uLampenfarbe[4];      // bewegte Lichter: Ort und Reichweite
#define PI 3.14159265
float zufall(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float zufall(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
vec3 zufall3(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float rausch(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(zufall(i), zufall(i + vec3(1, 0, 0)), f.x), mix(zufall(i + vec3(0, 1, 0)), zufall(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(zufall(i + vec3(0, 0, 1)), zufall(i + vec3(1, 0, 1)), f.x), mix(zufall(i + vec3(0, 1, 1)), zufall(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
// Rauschen, das von Bildpunkt zu Bildpunkt gut verteilt ist
float korn(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
`;

export const SCHATTEN_F = `#version 300 es
precision mediump float; void main(){}`;

const SCHATTEN_GLSL = `${WOLKENSCHATTEN_GLSL}
uniform sampler2DShadow uKarteA, uKarteB; uniform sampler2D uTiefe, uSzene, uVolumen;
// Entfernung zur Kamera aus der Tiefe. ebene: nur geradeaus gemessen, dafür viel schneller
vec3 ortAus(vec2 uv, float t){ vec4 p = uUmkehr * vec4(vec3(uv, t) * 2. - 1., 1.); return p.xyz / p.w; }
float lEbene(float t){ return 1. / (uUmkehr[2][3] * (t * 2. - 1.) + uUmkehr[3][3]); }
float verdeckt(vec4 f){ return step(texelFetch(uTiefe, ivec2(f.xy), 0).r, f.z); }                    // 1: dahinter
// Wie viel Luft ist zwischen hier und dem, was dahinter liegt? Für weiche Kanten bei Staub und Rauch
float luft(vec4 f){ return lEbene(texelFetch(uTiefe, ivec2(f.xy), 0).r) - lEbene(f.z); }

// Vier Bildpunkte nebeneinander nehmen verschiedene Proben und teilen sie sich danach: vierfache Güte ohne mehr Arbeit.
// Viele Grafikkarten kennen den Unterschied nur in einer Zeile und einer Spalte. Dann teilen sich drei, und der vierte macht dasselbe wie der gegenüber
struct LVier { vec2 zum, teil; float ab, je; };          // Richtung zum Nachbarn, Anteile, welche Proben, von wie vielen
LVier lVier(){
  vec2 q = mod(floor(gl_FragCoord.xy), 2.), r = 1. - 2. * q, a = vec2(dFdx(q.x), dFdy(q.y)); bool zeile = dFdx(q.x * r.y) * a.x * r.y > .5, spalte = dFdy(q.y * r.x) * a.y * r.x > .5; float e = zeile && spalte ? 1. : 0.; r *= a;
  if (e > .5 && abs(dFdx(e)) + abs(dFdy(e)) < .5) return LVier(r, vec2(0.), q.x + q.y * 2., 4.);
  vec2 teil = zeile ? vec2(spalte ? 1. : 2., 1.) : spalte ? vec2(1., 2.) : vec2(-1.); return LVier(r, teil / 3., zeile == spalte ? 0. : zeile ? 1. : 2., 3.);
}
vec2 lTeile(LVier k, vec2 w){ vec2 x = dFdx(w) * k.zum.x, y = dFdy(w) * k.zum.y, m = w + x * .5; m += dFdy(m) * k.zum.y * .5; return k.je > 3.5 ? m : w + x * k.teil.x + y * k.teil.y; }
vec2 lSpirale(float i, float n, float dreh){ float w = i * 2.39996 + dreh; return vec2(cos(w), sin(w)) * sqrt((i + .5) / n); }

// Wo liegt der Punkt in der Schattenkarte, wie kippt seine Fläche darin? weite: Bild je Block, rund: Blöcke je Kartenpunkt
struct LKarte { bool fern; vec3 ort; vec2 kipp; float weite, rund, rand; };
LKarte lKarte(vec3 ort, vec3 n, float wurf){
  LKarte k; k.ort = (uSchattenA * vec4(ort, 1.)).xyz * .5 + .5; float rand = max(abs(k.ort.x - .5), abs(k.ort.y - .5)) * 2.;
  k.fern = uSchattenR.w > .5 && rand > .84 + .12 * wurf; mat4 m = uSchattenA; float r = uSchattenR.x;
  if (k.fern){ m = uSchattenB; r = uSchattenR.y; k.ort = (m * vec4(ort, 1.)).xyz * .5 + .5; rand = max(abs(k.ort.x - .5), abs(k.ort.y - .5)) * 2.; }
  float steil = dot(n, uSonne); if (steil < 0.){ n = -n; steil = -steil; }
  k.kipp = vec2(m[0][0] * n.x + m[1][0] * n.y + m[2][0] * n.z, m[0][1] * n.x + m[1][1] * n.y + m[2][1] * n.z) * r / max(steil, .04);
  k.weite = .5 / r; k.rund = 2. * r * uSchattenR.z; k.rand = k.fern || uSchattenR.w < .5 ? smoothstep(.8, .99, rand) : 0.; if (abs(k.ort.z - .5) > .499) k.rand = 1.; return k;
}
const float L_TIEF = 1. / 320.;            // ein Block in der Tiefe der Schattenkarte
float lProbe(LKarte k, vec2 o, float naeher){ vec3 p = vec3(k.ort.xy + o * k.weite, k.ort.z + (dot(o, k.kipp) - naeher) * L_TIEF); return k.fern ? textureLod(uKarteB, p, 0.) : textureLod(uKarteA, p, 0.); }
float lSuche(LKarte k){ return max(uStufe > .5 ? .24 : .13, k.rund * 2.5); }
// Steht etwas zwischen hier und der Sonne (y)? Wenn weit: auch, wie weit weg es ist (x). Die Karte sagt nur ja oder nein, darum wird die Entfernung eingekreist
vec2 lSperre(LKarte k, bool weit, float dreh, float wurf, float ab, float je, float zahl){
  vec2 s = vec2(0.); float r = lSuche(k);
  for (float i = 0.; i < zahl; i++){ vec2 o = lSpirale(i * je + ab, zahl * je, dreh) * r; float da = 1. - lProbe(k, o, .006); s.y += da; if (weit && da > .5){ float u = .5, w = .25; for (int j = 0; j < 4; j++){ u += lProbe(k, o, 16. * u * u) < .5 ? w : -w; w *= .5; } s.x += 16. * u * u * da; } }
  return s / zahl;
}
// Je weiter der Schatten geworfen wird, desto weicher ist sein Rand
float lWeichheit(LKarte k, vec2 s){ return clamp(s.x / max(s.y, .02) * .05, max(k.rund * 1.5, .018), lSuche(k)); }
float lFiltere(LKarte k, float r, float dreh, float ab, float je, float zahl){ float s = 0.; for (float i = 0.; i < zahl; i++) s += lProbe(k, lSpirale(i * je + ab, zahl * je, dreh) * r, .006); return s / zahl; }
float lWolkig(vec3 ort){ return uStufe > .5 && uWolkenStark > 0. ? wolkenSchatten(ort) : 1.; }
// Wie viel Sonne kommt an? schatten (mit Wolken) und schatten0 (ohne) dürfen überall stehen, beleuchte() nimmt die feinere mit geteilten Proben
float schatten0(vec3 ort, vec3 n){
  if (uSonnenschein <= 0.) return 0.;
  float wurf = korn(gl_FragCoord.xy), dreh = wurf * 6.2832; LKarte k = lKarte(ort, n, wurf); if (k.rand >= 1.) return 1.;
  vec2 s = lSperre(k, true, dreh, wurf, 0., 1., 5.); if (s.y < .01) return 1.;
  return mix(lFiltere(k, lWeichheit(k, s), dreh, 0., 1., uStufe > .5 ? 10. : 6.), 1., k.rand);
}
float schatten(vec3 ort, vec3 n){ float a = schatten0(ort, n); return a > 0. ? a * lWolkig(ort) : 0.; }
float lSchatten(vec3 ort, vec3 n, bool braucht){
  LVier q = lVier(); float wurf = korn(floor(gl_FragCoord.xy * .5) + 7.), dreh = wurf * 6.2832, a = 1.; LKarte k = lKarte(ort, n, wurf); braucht = braucht && k.rand < 1.;
  float zahl = uStufe > .5 ? 4. : 3., da = lTeile(q, braucht ? lSperre(k, false, dreh, wurf, q.ab, q.je, zahl) : vec2(0.)).y; bool halb = da > .015 && da < .985;      // nur am Rand des Schattens lohnt sich die Mühe
  float r = max(k.rund * 1.5, .05); if (uStufe > .5) r = lWeichheit(k, lTeile(q, halb ? lSperre(k, true, dreh, wurf, q.ab, q.je, zahl) : vec2(0.)));      // auf dem Handy überall gleich weich
  if (da >= .985) a = 0.; if (halb) a = lFiltere(k, r, dreh, q.ab, q.je, uStufe > 1.5 ? 8. : uStufe > .5 ? 6. : 4.);
  a = mix(a, clamp(lTeile(q, vec2(a)).x, 0., 1.), smoothstep(1.5, 5., r / (distance(uKamera, ort) * uPixel)));      // schmale Ränder nicht teilen, sonst werden sie eckig
  return mix(a, 1., k.rand);
}
`;

export const LICHT_GLSL = `${HIMMEL_UNIFORMS}${SCHATTEN_GLSL}${HIMMEL_GLSL}
struct Stoff {
  vec3 farbe; float deck;                // linear, Deckkraft (unter .5: Loch)
  vec3 normale, flach;                   // mit und ohne feine Struktur
  float rau, metall, durch;              // durch: Licht scheint hindurch (Blätter, Stoff, Flügel)
  vec3 leuchten;                         // leuchtet selbst, darf über 1 sein
  float ecke, frei; vec3 warm;           // Ecken-Schatten, sieht der Punkt den Himmel?, Licht von Leuchtblöcken
  float mit;                             // 1: bewegt sich mit der Kamera, bleibt bei Tempo scharf
  vec4 spiegel;                          // Spiegelbild statt Himmel, a: wie viel davon (kommt aus lSpiegelung())
};
Stoff leererStoff(){ return Stoff(vec3(.5), 1., vec3(0, 1, 0), vec3(0, 1, 0), .85, 0., 0., vec3(0), 1., 1., vec3(0), 0., vec4(0)); }
float helligkeit(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
float glanz(float nh, float nl, float nv, float r){ float a = r * r, a2 = a * a, d = nh * nh * (a2 - 1.) + 1., k = a * .5; return a2 / (PI * d * d) * .25 / ((nl * (1. - k) + k) * (nv * (1. - k) + k)); }
vec3 beleuchte(Stoff s, vec3 ort){
  // Steht die Sonne ganz tief, scheint sie zum Malen etwas steiler, sonst bleibt der Boden dunkel. Die Schatten bleiben lang
  vec3 v = normalize(uKamera - ort), n = s.normale, l = normalize(vec3(uSonne.x, max(uSonne.y, .2), uSonne.z)), h = normalize(v + l), f0 = mix(vec3(.04), s.farbe, s.metall), matt = s.farbe * (1. - s.metall);
  float zur = dot(s.flach, uSonne), nl = max(dot(n, l), 0.) * smoothstep(-.01, .03, zur), nv = max(dot(n, v), .02), a = 0.;
  // Laub und Stoff fragen ein Stück weiter vorn, sonst liegen sie immer in ihrem eigenen Schatten
  bool halm = s.durch > 0. && s.flach.y > .95; if (uSonnenschein > 0.) a = lSchatten(ort + uSonne * (halm ? .2 : s.durch > 0. ? zur < 0. ? .45 : .07 : 0.), halm ? uSonne : s.flach, s.frei > .01 && (zur > 0. || s.durch > 0.)) * step(.01, s.frei) * uSonnenschein * lWolkig(ort);
  vec3 sonne = uSonneFarbe * mix(vec3(a), vec3(sqrt(a), a, a * a), .32), fres = f0 + (1. - f0) * pow(1. - max(dot(h, v), 0.), 5.);      // Rand des Schattens warm
  vec3 c = sonne * nl * (matt + min(fres * glanz(max(dot(n, h), 0.), nl, nv, max(s.rau, .06)) * PI, vec3(9.)));
  // Licht, das durch Blätter und Stoff scheint: satter als von vorn, am stärksten im Gegenlicht
  if (s.durch > 0.){ float m = max(matt.r, max(matt.g, matt.b)); c += s.durch * matt * mix(vec3(1.), matt / max(m, .001), .25) * sonne * (.35 * max(-zur, 0.) + .16 + .75 * pow(max(dot(-v, uSonne), 0.), 5.)); }
  // Himmel von oben, Widerschein vom Boden von unten, dazu Sonne, die von der Umgebung gegenüber zurückkommt
  vec3 um = mix(uLichtUnten, uLichtOben, n.y * .5 + .5) * (.86 + .14 * abs(n.x)); float rueck = .5 + .5 * dot(n, normalize(vec3(-uSonne.x, -.45, -uSonne.z)));
  float tief = smoothstep(.45, .12, uSonne.y) * (1. - uNacht) * (1. - uAll) * uSonnenschein; um *= mix(vec3(1.), vec3(.74, .92, 1.30), tief);      // Steht die Sonne tief, sind Schatten kühl und blau
  um += uSonneFarbe * uSonnenschein * vec3(.050, .046, .034) * (1. - .5 * tief) * rueck * rueck;
  // Ecken werden dunkler, helle und bunte Farben aber weniger: dort springt das Licht hin und her
  vec3 e1 = 2.0404 * matt - .3324, e2 = -4.7951 * matt + .6417, e3 = 2.7552 * matt + .6903, ecke = max(vec3(s.ecke), ((s.ecke * e1 + e2) * s.ecke + e3) * s.ecke);
  c += matt * um * ecke * s.frei;
  // Der Himmel spiegelt sich auf glatten Flächen, flach angeschaut auch auf rauen ein wenig
  vec3 rand = f0 + (max(vec3(1. - s.rau), f0) - f0) * pow(1. - nv, 5.); float glatt = 1. - s.rau; vec3 r = reflect(-v, n);
  if (s.rau < .7) c += rand * mix(himmel(r) * min(s.frei, 1.), s.spiegel.rgb, s.spiegel.a) * glatt * mix(glatt, 1., s.metall) * s.ecke; else c += rand * um * .5 * s.ecke * min(s.frei, 1.);
  c += matt * s.warm * mix(s.ecke, 1., .4);
  for (int i = 0; i < 4; i++) if (uLampe[i].w > 0.){ vec3 z = uLampe[i].xyz - ort; float d = length(z); z /= d; float w = max(1. - d / uLampe[i].w, 0.), zl = max(dot(n, z), 0.); if (w > 0.) c += (matt * (zl * .8 + .2) + min(fres * glanz(max(dot(n, normalize(z + v)), 0.), zl, nv, max(s.rau, .15)) * zl, vec3(6.))) * uLampenfarbe[i] * w * w / (.6 + d * d * .12) * s.ecke; }
  return c + s.leuchten;
}
// Luft zwischen Kamera und Ort: nimmt die Farbe des Himmels dahinter an
vec3 nebel(vec3 c, vec3 ort){
  vec3 weg = ort - uKamera; float d = length(weg); weg /= max(d, .001);
  float a = uKamera.y - uNebel.y, b = ort.y - uNebel.y, dicht = abs(b - a) < .01 ? exp(-max(a, 0.) * uNebel.z) : (exp(-max(a, 0.) * uNebel.z) + exp(-max(b, 0.) * uNebel.z) + 2. * exp(-max((a + b) * .5, 0.) * uNebel.z)) * .25;
  float t = min(1. - exp(-pow(d * uNebel.x, 1.35) * dicht), uNebel.w);
  if (t < .002) return c;
  vec3 farbe = mix(himmel(normalize(vec3(weg.x, max(weg.y, .02) * .5, weg.z))), uDunst * .15, uTiefeUnten);
  return mix(c, farbe, t);
}

// ---------- Wasser ----------
// Im Netz mit spaet: true:  void stoff(inout Stoff s){ lWasser(s, vOrt); }   Zeigt den Grund gebrochen und gefärbt, spiegelt Himmel und (Stufe 2) das Bild
#define WASSER
const vec4 L_WELLE[5] = vec4[5](vec4(.94, .34, 1.5, .030), vec4(-.55, .84, 2.6, .017), vec4(.21, -.98, 4.3, .0095), vec4(-.90, -.44, 7.1, .0052), vec4(.72, -.69, 11.7, .0028));      // Richtung, Wellenzahl, Höhe
void lWellen(vec2 p, out vec2 steig, out vec3 krumm){
  steig = vec2(0.); krumm = vec3(0.);
  for (int i = 0; i < 5; i++){ vec4 w = L_WELLE[i]; float k = w.z, f = dot(w.xy, p) * k + sqrt(9.81 * k) * uZeit * .45 + float(i) * 1.7, s = sin(f), c = cos(f); p += w.xy * c * w.w * .6; steig += w.xy * c * w.w * k; krumm -= vec3(w.x * w.x, w.y * w.y, w.x * w.y) * s * w.w * k * k; }
}
// Sucht im fertigen Bild, was ein gespiegelter Strahl trifft. Kleine Schritte zuerst, dann genauer. a: wie sicher
vec4 lSpiegelung(vec3 ort, vec3 r){
  if (uStufe < 1.5) return vec4(0.);
  float t = .1 + .3 * korn(gl_FragCoord.xy), vor = 0., schritt = .3; vec2 uv; bool da = false;
  for (int i = 0; i < 20; i++){ vec4 c = uSichtProj * vec4(ort + r * t, 1.); uv = c.xy / c.w * .5 + .5; if (c.w < .1 || any(greaterThan(abs(uv - .5), vec2(.5)))) break; float tiefer = c.w - lEbene(textureLod(uTiefe, uv, 0.).r); if (tiefer > 0. && tiefer < schritt * 1.8 + .3){ da = true; break; } vor = t; t += schritt; schritt *= 1.24; }
  if (!da) return vec4(0.);
  for (int i = 0; i < 4; i++){ float m = (vor + t) * .5; vec4 c = uSichtProj * vec4(ort + r * m, 1.); uv = c.xy / c.w * .5 + .5; if (c.w > lEbene(textureLod(uTiefe, uv, 0.).r)) t = m; else vor = m; }
  vec2 rand = smoothstep(vec2(.5), vec2(.4), abs(uv - .5)); return vec4(min(textureLod(uSzene, uv, 0.).rgb, vec3(12.)), rand.x * rand.y);
}
void lWasser(inout Stoff s, vec3 ort){
  vec2 st, uv = gl_FragCoord.xy / uBild; vec3 kr; lWellen(ort.xz, st, kr); float weg = distance(uKamera, ort), hier = lEbene(gl_FragCoord.z);
  s.normale = normalize(vec3(-st.x, 1. + weg * .02, -st.y)); s.flach = vec3(0, 1, 0); s.farbe = vec3(0.); s.rau = .06; s.deck = 1.;      // in der Ferne flacher, sonst glitzert es
  vec3 v = (uKamera - ort) / weg; float dick = lEbene(texelFetch(uTiefe, ivec2(gl_FragCoord.xy), 0).r) - hier;
  vec2 q = uv + s.normale.xz * min(dick, 1.5) * .22 / (hier * uPixel * uBild.y) * vec2(uBild.y / uBild.x, 1.); float t = textureLod(uTiefe, q, 0.).r, d = lEbene(t) - hier; if (d < 0.){ q = uv; d = dick; t = textureLod(uTiefe, q, 0.).r; }      // nichts von vor dem Wasser holen
  vec3 unten = ortAus(q, t), grund = textureLod(uSzene, q, 0.).rgb, durch = exp(-d * vec3(.42, .11, .075)); float tief = max(ort.y - unten.y, 0.);
  // Helle Lichtlinien am Grund: wo sich die Wellen krümmen, bündeln sie die Sonne
  if (uStufe > .5 && uSonnenschein > 0. && tief > .02){ vec2 p2; vec3 k2; lWellen((unten.xz + uSonne.xz / max(uSonne.y, .3) * tief * .75) * 1.6, p2, k2); float e = min(tief, 2.5) * .9; grund *= mix(1., min(1. / max(abs((1. + e * k2.x) * (1. + e * k2.y) - e * e * k2.z * k2.z), .16), 4.) * .8, .65 * exp(-tief * .15) * smoothstep(.02, .25, helligkeit(grund))); }
  float f = .02 + .98 * pow(1. - max(dot(s.normale, v), 0.), 5.);
  vec3 trueb = vec3(.012, .075, .095) * (uSonneFarbe * uSonnenschein * max(uSonne.y, .15) * .55 + uLichtOben * 1.4 * s.frei);
  s.leuchten = (grund * durch + trueb * (1. - durch)) * (1. - f);
  vec3 r = reflect(-v, s.normale); r.y = abs(r.y); s.spiegel = lSpiegelung(ort, r);
  float saum = smoothstep(.3, .0, dick) * smoothstep(-.2, .7, sin(ort.x * 9. + st.x * 40.) * sin(ort.z * 9. + st.y * 40.)); s.leuchten += saum * .28 * (uSonneFarbe * uSonnenschein * max(uSonne.y, .15) + uLichtOben) * s.frei;      // Schaum am Ufer
}
`;

export const HIMMEL_V = `${KOPF}out vec2 vUv; void main(){ vUv = vec2(gl_VertexID << 1 & 2, gl_VertexID & 2); gl_Position = vec4(vUv * 2. - 1., 1., 1.); }`;
export const HIMMEL_F = `${KOPF}${LICHT_GLSL}
in vec2 vUv; out vec4 aus;
void main(){ vec3 r = normalize(ortAus(vUv, 1.) - uKamera); aus = vec4(min(mix(hintergrund(r, korn(gl_FragCoord.xy)), uDunst * .1, uTiefeUnten), vec3(60.)), 0.); }`;

// Kleine Auflösung: rgb ist dazugekommenes Licht, a ist, wie viel vom Bild dahinter noch durchkommt
export const VOLUMEN_F = `${KOPF}${LICHT_GLSL}${WOLKEN_GLSL}
in vec2 vUv; out vec4 aus; uniform float uStrahlen;
// Dunkle Ecken: Wie viel ragt rundherum über die Fläche hinaus? Sonnige Stellen bleiben hell
vec3 lDort(vec2 uv){ ivec2 p = clamp(ivec2(uv * uBild), ivec2(0), ivec2(uBild) - 1); return ortAus((vec2(p) + .5) / uBild, texelFetch(uTiefe, p, 0).r); }
float lWinkel(float d, float wurf){
  vec3 ort = lDort(vUv); vec2 px = 2. / uBild; vec3 x1 = lDort(vUv + vec2(px.x, 0.)) - ort, x2 = ort - lDort(vUv - vec2(px.x, 0.)), y1 = lDort(vUv + vec2(0., px.y)) - ort, y2 = ort - lDort(vUv - vec2(0., px.y));
  vec3 n = normalize(cross(dot(x1, x1) < dot(x2, x2) ? x1 : x2, dot(y1, y1) < dot(y2, y2) ? y1 : y2)); float r = min(.85 / (d * uPixel * uBild.y), .12), s = 0.;
  for (float i = 0.; i < 8.; i++){ vec3 w = lDort(vUv + lSpirale(i, 8., wurf * 6.2832) * r * vec2(uBild.y / uBild.x, 1.)) - ort; float l = dot(w, w); s += max(dot(w, n) - .02 - .004 * d, 0.) / (l + .04) * smoothstep(1.2, .3, l); }
  return max(1. - s * .2, 0.);
}
void main(){
  float t = textureLod(uTiefe, vUv, 0.).r; vec3 ziel = ortAus(vUv, t), weg = ziel - uKamera; float d = length(weg), r = korn(gl_FragCoord.xy); weg /= d;
  vec4 c = vec4(0, 0, 0, 1);
  if (uStufe > (uAll > .95 ? 1.5 : .5) && t < 1. && d < 60.){ float hell = helligkeit(textureLod(uSzene, vUv, 0.).rgb), sonnig = hell / (hell + helligkeit(uSonneFarbe) * .12 + .02); c.a = mix(mix(1., lWinkel(d, r), smoothstep(60., 25., d)), 1., sonnig * .7); }
  if (uStrahlen > 0. && uSonnenschein > 0.){                  // Sonnenstrahlen: Wo unterwegs scheint die Sonne auf den Dunst?
    float n = uSchritte, ende = min(d, 64.), m = dot(weg, uSonne), l = 0.; bool fern = uSchattenR.w > .5; mat4 karte = fern ? uSchattenB : uSchattenA;
    for (float i = 0.; i < n; i++){                           // vorn feine Schritte, hinten grobe
      vec2 a = vec2(i, i + 1.) / n; a *= a * ende; vec3 p = uKamera + weg * mix(a.x, a.y, r), b = (karte * vec4(p, 1.)).xyz * .5 + .5; float hier = 1.;
      if (all(lessThan(abs(b - .5), vec3(.499)))) hier = fern ? textureLod(uKarteB, b, 0.) : textureLod(uKarteA, b, 0.);
      if (uStufe > 1.5) hier *= .55 + .9 * textureLod(uRausch, p * .021 + vec3(uZeit * .004, 0., 0.), 0.).r;
      l += hier * exp(-max(p.y - uNebel.y, 0.) * .12) * (a.y - a.x);
    }
    c.rgb += uSonneFarbe * l * (.05 + .030 * hKeule(m, .72) + .03 * hKeule(m, -.2)) * uStrahlen * uSonnenschein * mix(.012, .005, smoothstep(.2, .6, uSonne.y));      // mittags ist die Luft klar
  }
  if (uWolkenStark > 0.){ vec4 w = wolken(uKamera, weg, d, r) * uWolkenStark; c.rgb = c.rgb * (1. - w.a) + w.rgb; c.a *= 1. - w.a; }
  aus = c;
}`;
// Legt das kleine Bild über das große. Kanten bleiben scharf, weil nur Nachbarn mit ähnlicher Tiefe zählen.
// Die Gewichte (1-f, 1, 1, f) mitteln über genau drei kleine Punkte: so verschwindet das Muster aus korn() ganz
export const MISCHE_F = `${KOPF}${HIMMEL_UNIFORMS}${SCHATTEN_GLSL}
in vec2 vUv; out vec4 aus;
void main(){
  vec4 s = texelFetch(uSzene, ivec2(gl_FragCoord.xy), 0), v = vec4(0.); float d = lEbene(texelFetch(uTiefe, ivec2(gl_FragCoord.xy), 0).r), g = 0.;
  vec2 p = vUv * uKlein - .5, i = floor(p), f = p - i; vec4 gx = vec4(1. - f.x, 1., 1., f.x), gy = vec4(1. - f.y, 1., 1., f.y);
  for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++){ vec2 q = (i + vec2(x, y) - .5) / uKlein; float e = lEbene(textureLod(uTiefe, q, 0.).r), w = (gx[x] * gy[y] + .001) / (.02 + abs(d - e) / (d + e)); v += textureLod(uVolumen, q, 0.) * w; g += w; }
  v /= g; aus = vec4(s.rgb * v.a + v.rgb, s.a);
}`;
// Gibt es gerade weder Strahlen noch Wolken noch dunkle Ecken? Dann spart sich der Motor beides
export const volumenAus = w => !(w.uStrahlen > 0 && w.uSonnenschein > 0) && !(w.uWolkenStark > 0) && (w.uStufe < .5 || w.uStufe < 1.5 && w.uAll > .95);
