// Ein Blitz schlägt ein: aus Pixeln gemalt, dazu Licht, Funken und Donner. Den ruft der Skin mit seinem Hammer
import { bau } from "/blockwelt.js";
import { welt, ebene, ruhig, zufall } from "/leben.js";

const PIXEL = 4;
export const STROM = ["#ffffff", "#c9f4ff", "#6fd6ff", "#3b8dff"];
// x, y: wo er trifft, gezählt wie w.x und w.y. vor: in welcher Ebene er liegt
export function schlageEin(x, y, { laut = 1, vor = ebene } = {}){
  const B = welt.block, oben = Math.min(scrollY - welt.oben - 20, y - 5 * B), breit = Math.ceil(7 * B / PIXEL), hoch = Math.max(8, Math.ceil((y - oben) / PIXEL)), bild = bau("canvas", "blitzschlag"), c = bild.getContext("2d");
  bild.width = breit; bild.height = hoch;
  // Der Weg von unten nach oben, zackig. Ab und zu zweigt ein kleiner Ast ab
  const aeste = [], zacken = (x0, y0, bis, drift, dick) => {
    const punkte = [[x0, y0]];
    for (let [a, b] = punkte[0]; b > bis;){ b -= zufall(4, 11); a += zufall(-6, 6) + drift + (breit / 2 - a) * .06; punkte.push([a, b]); if (dick > 1 && Math.random() < .28) aeste.push([a, b, Math.random() < .5 ? -1 : 1]); }
    return { punkte, dick };
  };
  const wege = [zacken(breit / 2, hoch, 0, 0, 2)];
  for (const [a, b, seite] of aeste.slice(0, 7)){ const punkte = [[a, b]]; for (let i = 0, u = a, v = b; i < 4; i++){ u += seite * zufall(2, 6); v += zufall(3, 8); punkte.push([u, v]); } wege.push({ punkte, dick: 1 }); }
  for (const [farbe, dazu] of [["rgba(70,150,255,.22)", 8], ["rgba(120,205,255,.5)", 4], ["#ffffff", 0]]){
    c.fillStyle = farbe;
    for (const { punkte, dick } of wege) for (let i = 1; i < punkte.length; i++){
      const [a, b] = punkte[i - 1], [d, e] = punkte[i], n = Math.ceil(Math.max(Math.abs(d - a), Math.abs(e - b))), g = dick + dazu * dick / 2;
      for (let k = 0; k < n; k++) c.fillRect(Math.round(a + (d - a) * k / n - g / 2), Math.round(b + (e - b) * k / n), Math.round(g), 1);
    }
  }
  Object.assign(bild.style, { left: x - breit * PIXEL / 2 + "px", top: welt.oben + y - hoch * PIXEL + "px", width: breit * PIXEL + "px", height: hoch * PIXEL + "px" });
  const licht = bau("div", "blitzlicht"); Object.assign(licht.style, { left: x + "px", top: welt.oben + y + "px" }); licht.style.setProperty("--b", B + "px");
  vor.prepend(licht); vor.append(bild); setTimeout(() => { bild.remove(); licht.remove(); }, 700);
  if (!ruhig.matches) welt.funken(x, y, STROM, 26);
  welt.klang("donner", x, y, { laut });
}
// Ein Ring, der sich am Boden ausbreitet
export function welle(x, y, vor = ebene, art = ""){
  if (ruhig.matches) return;
  const ring = bau("div", "druckwelle " + art); Object.assign(ring.style, { left: x + "px", top: welt.oben + y + "px" }); ring.style.setProperty("--b", welt.block + "px");
  vor.append(ring); setTimeout(() => ring.remove(), 600);
}
