// Zeigt unter /?stats oben links, wie gut der Film auf diesem Rechner läuft. Nur zum Nachsehen, wenn es bei jemandem ruckelt.
export function zeigeMessung(miss){
  const feld = document.createElement("pre"); feld.style.cssText = "position:fixed;left:8px;top:8px;z-index:99;margin:0;padding:8px 10px;background:#000c;color:#fff;font:12px/1.5 monospace;white-space:pre-wrap;max-width:min(90vw,420px);pointer-events:none"; document.body.append(feld);
  let takte = 0, seit = performance.now(), schlimm = 0; const zahl = () => { takte++; requestAnimationFrame(zahl); }; zahl();
  setInterval(async () => {
    const jetzt = performance.now(), seite = takte / (jetzt - seit) * 1000; takte = 0; seit = jetzt; const d = await miss(); if (!d) return feld.textContent = `Seite: ${seite.toFixed(0)} Bilder/s\nFilm: einfacher Weg oder noch nicht da`;
    const l = d.mess, neu = l.filter((x, i) => i && Math.abs(x[1] - l[i - 1][1]) > .02), dauer = (l.at(-1)?.[0] - l[0]?.[0]) / 1000 || 1;
    for (let i = 2; i < neu.length - 1; i++) schlimm = Math.max(schlimm, neu[i][0] - neu[i - 1][0]);
    feld.textContent = `Seite: ${seite.toFixed(0)} Bilder/s\nFilm: ${neu.length > 3 ? (neu.length / dauer).toFixed(0) + " neue Bilder/s" : "steht"}\nscharf: ${l.length ? (l.reduce((a, x) => a + x[2], 0) / l.length * 100).toFixed(0) : 100} %\nlängster Hänger: ${schlimm.toFixed(0)} ms\nschafft: ${d.grenze.toFixed(0)} Bilder/s\nmalt: ${d.malt.join("×")} (${d.fein.toFixed(2)})\n${d.grafik}\n${navigator.hardwareConcurrency} Kerne, ${innerWidth}×${innerHeight} · ${devicePixelRatio}`;
  }, 1000);
}
