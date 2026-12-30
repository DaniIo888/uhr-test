// Truthähne im Kritzel-Stil: flache Farben, schiefe Linien, jeder etwas anders
// Jede Feder: [Winkel, Länge, Farbe]; hinten eine lange, davor eine kurze Reihe
function schwanzfeder([w, l, farbe]){
  const t = -l, kerben = [.36,.5,.64].map(a => {
    const y = (t*a).toFixed(1);
    return `M0 ${y}q-6-2-11-10M0 ${y}q6-3 10-11`;
  }).join("");
  return `<g transform="translate(100 120) rotate(${w})">
    <path d="M-5 0C-10 ${t*.35} -23 ${t*.62} -18 ${t*.86}C-14 ${t*1.03} 11 ${t*1.05} 17 ${t*.88}C24 ${t*.66} 11 ${t*.35} 6 0Z" fill="${farbe}"/>
    <path d="M-17 ${t*.83}C-13 ${t*1.03} 11 ${t*1.05} 17 ${t*.85}Q9 ${t*.9} 6 ${t*.83}Q0 ${t*.91} -6 ${t*.83}Q-10 ${t*.89} -17 ${t*.83}Z" fill="#f4e3bd" stroke-width="2"/>
    <ellipse cx="0" cy="${t*.73}" rx="7" ry="8.5" fill="#3f6f73" stroke-width="2"/>
    <ellipse cx="1" cy="${t*.73}" rx="3" ry="4" fill="#e7b95a" stroke="none"/>
    <path d="M0 -8Q3 ${t*.35} 0 ${t*.62}${kerben}" fill="none" stroke-width="1.5" opacity=".65"/>
  </g>`;
}
const SCHWANZ = [
  [-96,82,"#a9472f"], [-70,89,"#d98e3f"], [-43,86,"#b5533c"], [-14,92,"#d07a35"],
  [15,88,"#a9472f"], [44,91,"#d98e3f"], [71,84,"#b5533c"], [97,81,"#d07a35"],
  [-83,57,"#7d4a30"], [-55,61,"#8c5536"], [-27,58,"#7d4a30"], [1,62,"#8c5536"],
  [29,59,"#7d4a30"], [57,62,"#8c5536"], [84,56,"#7d4a30"]
].map(schwanzfeder).join("");
const AUGEN = {
  offen: `<g class="auge"><ellipse cx="87" cy="103" rx="3.6" ry="4.8" fill="#3b2418"/></g><g class="auge"><ellipse cx="111" cy="101" rx="3.4" ry="4.4" fill="#3b2418"/></g>`,
  froh:  `<path d="M81 104q6-8 12-1M105 102q6-8 12 0" fill="none"/>`,
  zu:    `<path d="M81 101q6 6 12 0M105 100q6 6 12-1" fill="none"/>`
};
const EXTRA = {
  muetze: `<path d="M77 82C80 56 108 48 124 62L142 58C138 68 130 70 122 80Z" fill="#c5473f"/><path d="M74 84q24-10 51-5l-1 9q-26-3-49 5Z" fill="#f4ead8"/><circle cx="143" cy="58" r="6" fill="#f4ead8"/>`,
  schal:  `<path d="M74 130q25 13 53-2l2 11q-28 17-55 2Z" fill="#4f8f7b"/><path d="M113 140l6 27 13-3-7-28Z" fill="#4f8f7b"/>`,
  nichts: ""
};
function truthahn(augen, extra){
  return `<svg viewBox="0 20 200 180" xmlns="http://www.w3.org/2000/svg">
    <g stroke="#3b2418" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
      <g class="schwanz">${SCHWANZ}</g>
      <path d="M87 174l-3 16m-9 3l9-3 5 6M112 175l4 15m-7 5l7-5 10 2" fill="none" stroke="#d98e3f"/>
      <path d="M100 78C125 77 131 100 128 117C145 130 148 160 126 171C110 180 81 180 68 167C53 151 57 130 72 119C68 98 76 79 100 78Z" fill="#9c6644"/>
      <path d="M68 132C52 136 52 158 72 160Q71 152 78 154Q79 145 83 146" fill="#83502f"/>
      <path d="M131 130C148 137 145 158 127 161Q129 153 121 154Q121 146 117 146" fill="#83502f"/>
      ${AUGEN[augen]}
      <path d="M92 111Q100 106 109 110L101 122Z" fill="#efab3d"/>
      <path d="M106 115c8 4 5 11 7 16c1 7-9 8-9 0c0-5 3-8 2-16Z" fill="#c5473f" stroke-width="2.4"/>
      ${EXTRA[extra]}
    </g>
    <g fill="#e8796f" opacity=".55"><ellipse cx="79" cy="113" rx="6" ry="3.5"/><ellipse cx="121" cy="110" rx="6" ry="3.5"/></g>
    <path d="M87 148q4 4 8 0M101 156q4 4 8 0M94 164q4 4 7 0" fill="none" stroke="#c99470" stroke-width="2.4" stroke-linecap="round"/>
  </svg>`;
}
function setze(ziel, klasse, augen, extra, warte = 0, spiegel = false){
  const p = document.createElement("div");
  p.className = "truthahn " + klasse; p.setAttribute("aria-hidden", "true"); p.innerHTML = truthahn(augen, extra);
  p.style.setProperty("--d", `-${warte}s`);
  if (spiegel) p.firstElementChild.style.transform = "scaleX(-1)";
  ziel.append(p);
  return p;
}
// gras: Element, dessen Unterkante auf dem Gras liegt. hoehlen: dort steht je einer unten auf einem Brett.
export function zeigeTruthaehne(gras, hoehlen){
  setze(gras, "links", "offen", "muetze", 0);
  setze(gras, "rechts", "froh", "nichts", 1.7, true);
  setze(gras, "aussen", "zu", "schal", .8);
  const bretter = hoehlen.map((h, i) => {
    const brett = document.createElement("div");
    brett.className = "brett"; h.append(brett); h.classList.add("mit-truthahn");
    setze(brett, "", ...[["froh", "schal", .5], ["zu", "nichts", 1.2, true], ["offen", "muetze", .3]][i % 3]);
    return brett;
  });
  // Die Bretter liegen genau im Raster der Blöcke (siehe vermessen() in welt.js) auf dem Boden der Höhle
  function ausrichten(){
    const S = innerWidth <= 760 ? 2 : 3, block = 16 * S;
    const oben = Math.round((gras.getBoundingClientRect().bottom + scrollY) / S) * S - scrollY;
    for (const brett of bretter){
      const r = brett.parentElement.getBoundingClientRect(), wo = parseFloat(getComputedStyle(brett).getPropertyValue("--wo"));
      if (!r.height) continue;                             // Höhle ist noch zu
      brett.style.left = Math.round((r.left + r.width * wo) / block) * block - block - r.left + "px";
      brett.style.top = oben + Math.ceil((r.bottom - oben) / block) * block - r.top + "px";
    }
  }
  ausrichten(); new ResizeObserver(ausrichten).observe(document.querySelector("main"));
  addEventListener("resize", ausrichten);
}
// Ein einzelner großer für Seiten, die es nicht gibt
export const zeigeVerirrten = gras => setze(gras, "gross", "offen", "muetze");
