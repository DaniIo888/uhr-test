// Zeigt den Flug Bild für Bild, im Takt des Bildschirms. Ausgepackt und gemalt wird nebenan in arbeiter.js, damit die Seite nicht ruckelt. Kann der Browser das nicht, übernimmt abspieler.js.
export const kannSpulen = () => "VideoDecoder" in self && "transferControlToOffscreen" in HTMLCanvasElement.prototype;

// kaputt(fehler): wenn es mittendrin nicht mehr geht
export function baueSpuler(kiste, kaputt){
  const leinwand = document.createElement("canvas"), arbeiter = new Worker("/film/arbeiter.js", { type: "module" }); let da = false, letztes = null, masse = [16, 9], bericht = null;
  const schief = e => kaputt(new Error(e));
  arbeiter.onmessage = ({ data: d }) => { if (d.fehler) schief(d.fehler); if (d.da) da = true; if (d.mess) bericht?.(d); };
  arbeiter.onerror = e => schief(e.message || "Der Worker geht nicht");
  const draussen = leinwand.transferControlToOffscreen(); arbeiter.postMessage({ leinwand: draussen }, [draussen]); kiste.append(leinwand);
  // Nie mehr Punkte malen, als man sieht, und nie mehr, als das Video hat
  const miss = () => { const [b, h] = masse, k = Math.min(1, Math.max(kiste.clientWidth / b, kiste.clientHeight / h) * 1.035 * devicePixelRatio); arbeiter.postMessage({ groesse: [b * k, h * k] }); };
  const waechter = new ResizeObserver(miss); waechter.observe(kiste);
  return {
    // klein: der ganze Film in klein, scharf: in voller Größe. breit, hoch: so groß ist der scharfe
    async lade(klein, scharf, breit, hoch){
      masse = [breit, hoch]; miss(); const schick = async (art, datei) => { const d = await (await datei).arrayBuffer(); arbeiter.postMessage({ [art]: d }, [d]); };
      await schick("klein", klein); await schick("scharf", scharf);
    },
    zeige(soll, dt, fliegt){ leinwand.classList.toggle("an", fliegt); if (soll !== letztes) arbeiter.postMessage({ soll: letztes = soll }); },
    get da(){ return da; },
    steh(){ arbeiter.postMessage({ steh: true }); },
    miss: () => new Promise(gut => { bericht = gut; arbeiter.postMessage({ miss: true }); }),      // für messung.js
    weg(){ waechter.disconnect(); arbeiter.terminate(); leinwand.remove(); }
  };
}
