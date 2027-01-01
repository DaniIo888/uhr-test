// Der einfache Weg, wenn der Browser den Flug nicht Bild für Bild auspacken kann (siehe spuler.js): ein <video>, das vor- und zurückgespult wird.
import { klemme } from "/film/ablauf.js";

const BILDER = 30;                                     // Bilder je Sekunde
export function baueAbspieler(kiste, neuesVideo){
  const flug = neuesVideo(); let da = false, zu = false, spielt = true, sollte = 0;
  if (!flug.canPlayType('video/mp4; codecs="avc1.640028"')) throw new Error("Der Browser kann das Video nicht abspielen");
  function spule(soll){
    const weit = soll + .5 - flug.currentTime * BILDER, zurueck = soll < sollte; sollte = soll;
    if (spielt && weit > 1 && weit < 60){              // nach vorn: abspielen, so schnell es gerade passt
      const tempo = klemme(weit / 4, .25, 8); if (Math.abs(tempo / flug.playbackRate - 1) > .25) flug.playbackRate = tempo;      // nicht ständig ändern, das ruckelt
      if (flug.paused) flug.play().catch(e => { if (e.name === "NotAllowedError") spielt = false; });
      return;
    }
    if (!flug.paused) flug.pause();
    if ((weit > .6 || weit < (zurueck || !spielt ? -.6 : -2.5)) && !flug.seeking) flug.currentTime = (soll + .5) / BILDER;
  }
  return {
    async lade(klein, scharf){
      await flug.lade(await scharf); if (zu) return;
      await flug.play().then(() => flug.pause()).catch(() => { spielt = false; }); da = true;      // manche Handys zeigen erst etwas, wenn das Video einmal lief
    },
    zeige(soll, dt, fliegt){ if (da) spule(soll); flug.classList.toggle("an", fliegt); },
    get da(){ return da; },
    steh(){ flug.pause(); },
    weg(){ zu = true; da = false; flug.weg(); }
  };
}
