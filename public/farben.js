// Farben ausrechnen, im Browser und auf dem Server. farbe: zum Beispiel "#10141c"
export const rgb = farbe => [1, 3, 5].map(i => parseInt(farbe.slice(i, i + 2), 16));
// 0 (schwarz) bis 1 (weiß)
export const helligkeit = c => c.map(w => (w /= 255) <= .04045 ? w / 12.92 : ((w + .055) / 1.055) ** 2.4).reduce((s, w, i) => s + w * [.2126, .7152, .0722][i], 0);
// Welche Schrift auf einer Farbe besser zu lesen ist
export const schriftAuf = farbe => helligkeit(rgb(farbe)) > .179 ? "#000" : "#fff";
export function aufhellen(farbe){                        // damit dunkle Akzentfarben auf dunklem Grund zu sehen sind
  let c = rgb(farbe);
  while (helligkeit(c) < .25) c = c.map(w => w + (255 - w) * .15);
  return `rgb(${c.map(Math.round)})`;
}
