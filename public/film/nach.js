// Nach dem Malen: Linse (Unschärfe, Bewegung, Leuchten) und Farben wie im Kino.
import { KOPF } from "/film/licht.js";
const F = `in vec2 vUv; out vec4 aus; uniform sampler2D uSzene, uTiefe, uGlanz, uUnscharf;
vec3 ortAus(vec2 uv, float t){ vec4 p = uUmkehr * vec4(vec3(uv, t) * 2. - 1., 1.); return p.xyz / p.w; }
float hell(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
`;
// Bewegungsunschärfe: Wo war dieser Punkt kurz vorher? Was mit der Kamera fliegt (a = 1), bleibt scharf und wird auch nicht in die Umgebung gewischt
const SCHLEIER = `${KOPF}${F}uniform float uSchleier;
void main(){
  vec4 s = texture(uSzene, vUv), q = uVorher * vec4(ortAus(vUv, texture(uTiefe, vUv).r), 1.); vec2 w = (vUv - (q.xy / q.w * .5 + .5)) * uSchleier; float l = length(w * uBild) / uBild.y; w *= min(1., .045 / max(l, 1e-5)); l = min(l, .045) * uBild.y;
  if (l < .75 || s.a > .99){ aus = s; return; }
  float zahl = clamp(ceil(l * .5), 4., uStufe > 1.5 ? 14. : 9.), r = korn(gl_FragCoord.xy) - .5; vec4 c = vec4(s.rgb, 1.) * .5;
  for (float i = 0.; i < zahl; i++){ vec4 t = textureLod(uSzene, vUv + w * ((i + .5 + r) / zahl - .5), 0.); c += vec4(min(t.rgb, vec3(30.)), 1.) * (1. - t.a); }
  aus = vec4(mix(c.rgb / c.a, s.rgb, s.a), s.a);
}`;
// Tiefenunschärfe in halber Auflösung. uLinse: Abstand der scharfen Ebene, Stärke. In a steht: über 0 = unscharfer Vordergrund liegt darüber, unter 0 = so unscharf ist der Hintergrund hier
const ZERSTREUT = `uniform float uAll; vec2 zerstreut(vec2 uv){ float t = textureLod(uTiefe, uv, 0.).r, d = distance(uKamera, ortAus(uv, t)); return vec2(clamp((d - uLinse.x) / d * uLinse.y, -1., 1.) * (t < 1. ? 1. : 1. - .9 * uAll), d); }`;      // wie unscharf, wie weit weg.      // Der Himmel im All bleibt fast scharf, sonst werden Sterne zu Krümeln
const BLENDE = `${KOPF}${F}uniform vec2 uLinse; ${ZERSTREUT}
void main(){
  vec2 hier = zerstreut(vUv); float k = hier.x, g = 0., dreh = korn(gl_FragCoord.xy) * 6.2832; vec2 weit = uBild.y / 720. * 14. / uBild; vec4 c = vec4(min(textureLod(uSzene, vUv, 0.).rgb, vec3(16.)), 1.) * .6;
  for (float i = 0.; i < 28.; i++){
    float w = i * 2.39996 + dreh, r = sqrt((i + .5) / 28.); vec2 q = vUv + vec2(cos(w), sin(w)) * r * weit, e = zerstreut(q); bool davor = e.y < hier.y * .97;
    float a = smoothstep(r - .14, r + .07, abs(davor ? e.x : k)); vec3 t = min(textureLod(uSzene, q, 0.).rgb, vec3(16.));      // Was davor liegt, läuft so weit über, wie es unscharf ist. Sonst zählt, wie unscharf es hier ist
    c += vec4(t, 1.) * a * (1. + .25 * hell(t)); if (davor) g += a / 14.;
  }
  g = min(g, 1.); aus = vec4(c.rgb / c.a, k < 0. ? max(g, -k) : g > .03 ? g : -k);
}`;
// Leuchten: Bild immer wieder halbieren und beim Vergrößern mischen, so wird es groß und weich. Am Anfang zählt fast nur, was hell ist: kein grauer Schleier über allem
const RUNTER = `${KOPF}${F}uniform float uErstes, uHell;
vec4 n(vec2 o, vec2 p){ vec3 c = texture(uSzene, vUv + o * p).rgb; if (uErstes < .5) return vec4(c, 1.); c = min(c, vec3(60.)); float h = max(c.r, max(c.g, c.b)) * uHell; return vec4(c * h / (h + 1.1), 1.) / (1. + h * .25); }
void main(){ vec2 p = 1. / vec2(textureSize(uSzene, 0)); vec4 c = n(vec2(0.), p) * .125;
  c += (n(vec2(-1., -1.), p) + n(vec2(1., -1.), p) + n(vec2(-1., 1.), p) + n(vec2(1., 1.), p)) * .125;
  c += (n(vec2(-2., 0.), p) + n(vec2(2., 0.), p) + n(vec2(0., -2.), p) + n(vec2(0., 2.), p)) * .0625 + (n(vec2(-2., -2.), p) + n(vec2(2., -2.), p) + n(vec2(-2., 2.), p) + n(vec2(2., 2.), p)) * .03125; aus = vec4(c.rgb / c.a, 1.); }`;
const HOCH = `${KOPF}${F}
void main(){ vec2 p = 1. / vec2(textureSize(uSzene, 0)); vec3 c = vec3(0.); for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) c += texture(uSzene, vUv + vec2(x, y) * p).rgb * float((2 - abs(x)) * (2 - abs(y))) / 16.; aus = vec4(c, .68); }`;
const ENDE = `${KOPF}${F}uniform vec2 uLinse; uniform float uHell, uGlanzStark, uStoss, uSatt, uScharfAn; uniform vec3 uTon, uSchattenTon; ${ZERSTREUT}
// Filmkurve (Form nach Uchimura): dunkel ein Fuß, in der Mitte gerade, oben eine weiche Schulter
vec3 kurve(vec3 x){ const float P = 1.04, a = 1.12, m = .2, l = .34, c = 1.3; const float l0 = (P - m) * l / a, S = m + l0, S1 = m + a * l0, C = a * P / (P - S1);
  vec3 w0 = 1. - smoothstep(0., m, x), w2 = step(m + l0, x), w1 = 1. - w0 - w2; return m * pow(x / m, vec3(c)) * w0 + (m + a * (x - m)) * w1 + (P - (P - S1) * exp(-C * (x - S) / P)) * w2; }
// Jede Farbe für sich gibt schönes Weiß im Hellsten, alle zusammen hält den Farbton. Eine Mischung lässt den Himmel an der Sonne satt
vec3 film(vec3 x){ float g = max(max(x.r, x.g), max(x.b, 1e-4)); return clamp(mix(kurve(x), x / g * kurve(vec3(g)).r, .55 - .4 * smoothstep(1.5, 9., g)), 0., 1.); }
void main(){
  vec2 m = vUv - .5, px = 1. / uBild; float r2 = dot(m, m); vec2 uv = vUv; float seiten = uBild.x / uBild.y;
  if (uStoss > 0. && uStoss < 1.){ float r = length(m * vec2(seiten, 1.)), w = r - uStoss * 1.3; uv -= normalize(m + 1e-4) * .035 * exp(-w * w * 160.) * (1. - uStoss); }
  vec2 ca = m * r2 * .003; vec3 c = texture(uSzene, uv).rgb;
  if (uStufe > .5){      // Farbsaum am Rand des Bildes und leicht nachschärfen, nie heller oder dunkler als die Nachbarn
    c = vec3(texture(uSzene, uv + ca).r, c.g, texture(uSzene, uv - ca).b);
    vec3 a = texture(uSzene, uv + vec2(px.x, 0.)).rgb, b = texture(uSzene, uv - vec2(px.x, 0.)).rgb, d = texture(uSzene, uv + vec2(0., px.y)).rgb, e = texture(uSzene, uv - vec2(0., px.y)).rgb;
    c = clamp(c + (c - (a + b + d + e) * .25) * .35, min(c, min(min(a, b), min(d, e))), max(c, max(max(a, b), max(d, e)))); }
  if (uScharfAn > .5){      // von den neun kleinen Bildpunkten zählt nur, was gleich unscharf ist: kein Rand um den Skin
    float k = zerstreut(uv).x, g = 0., h = 0.; vec2 gr = vec2(textureSize(uUnscharf, 0)), o = uv * gr - 1., f = fract(o) + .5; ivec2 i = ivec2(floor(o)), rand = ivec2(gr) - 1; vec4 s = vec4(0.);
    for (int y = 0; y < 3; y++) for (int x = 0; x < 3; x++){ ivec2 e = ivec2(x, y); vec4 t = texelFetch(uUnscharf, clamp(i + e, ivec2(0), rand), 0); vec2 u = max(1.5 - abs(vec2(e) - f), 0.); float w = min(u.x, 1.) * min(u.y, 1.) + .001; g += max(t.a, 0.) * w; h += w; w *= t.a > 0. ? 1. : .02 / (.02 + abs(-t.a - max(k, 0.))); s += vec4(t.rgb, 1.) * w; }
    c = mix(c, s.rgb / s.a, smoothstep(.05, .28, max(abs(k), g / h))); }
  c += texture(uGlanz, uv).rgb * uGlanzStark; float v = 1. / (1. + r2 * 1.1); c *= uHell * 1.12 * mix(1., v * v, .6);
  c = film(c); float gr = max(c.g - max(c.r, c.b), 0.); c += vec3(.07, -.12, 0.) * gr * smoothstep(.02, .3, c.g);      // reines Grün wirkt schnell giftig
  float l = hell(c); c = max(mix(vec3(l), c, uSatt), 0.); c = mix(c * uTon, c + uSchattenTon * (1. - l) * (1. - l) * smoothstep(0., .06, l + .02), .5);
  c = pow(clamp(c, 0., 1.), vec3(1. / 2.2)); l = hell(c); vec2 p = gl_FragCoord.xy + fract(uZeit) * 61.; float z = zufall(p) + zufall(p + 17.3) - 1.;
  aus = vec4(c + z * (1. / 255. + .012 * l * (1. - l) * 4. * step(.5, uStufe)), 1.);      // Dreieck-Rauschen gegen Streifen im Himmel, dazu ein Hauch Filmkorn
}`;
// Baut die Kette und gibt eine Funktion zurück, die film.js an motor.setzeNach() gibt
export function baueNach(motor){
  let kette = [], halb = null, fuer = "";
  const werte = { uSchleier: 0, uLinse: [6, 0], uHell: 1, uGlanzStark: .06, uStoss: 0, uSatt: 1, uTon: [1, 1, 1], uSchattenTon: [0, 0, 0] };
  const nach = z => {
    const [b, h] = motor.groesse, st = motor.stufe, art = b + "x" + h + st.name;
    if (art !== fuer){ fuer = art; motor.wirfWeg(kette, halb); kette = Array.from({ length: st.glanz }, (_, i) => motor.flaeche(b >> i + 1, h >> i + 1)); halb = st.scharf ? motor.flaeche(b / 2, h / 2) : null; }
    let bild = z.bunt.bild; const gl = motor.gl, misch = [gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA];
    if (st.schleier && werte.uSchleier > 0){ motor.decke(SCHLEIER, z.fertig, { ...werte, uSzene: bild }); bild = z.fertig.bild; }
    const scharf = halb && werte.uLinse[1] > .01; if (scharf) motor.decke(BLENDE, halb, { ...werte, uSzene: bild });
    kette.forEach((k, i) => motor.decke(RUNTER, k, { uSzene: i ? kette[i - 1].bild : bild, uErstes: i ? 0 : 1, uHell: werte.uHell }));
    for (let i = kette.length - 1; i; i--) motor.decke(HOCH, kette[i - 1], { uSzene: kette[i].bild }, misch);
    motor.decke(ENDE, null, { ...werte, uSzene: bild, uGlanz: kette[0].bild, uUnscharf: scharf ? halb.bild : bild, uScharfAn: scharf ? 1 : 0 });
  };
  for (const f of [SCHLEIER, BLENDE, RUNTER, HOCH, ENDE]) motor.vorab(f);
  return { nach, werte };
}
