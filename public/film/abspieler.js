// Der einfache Weg, wenn der Browser den Film nicht Bild für Bild auspacken kann (siehe spuler.js): zwei <video>, die vor- und zurückgespult werden.
import { klemme } from "/film/ablauf.js";

const BILDER = 30;                                     // Bilder je Sekunde
export function baueAbspieler(kiste){
  const videos = [..."rf"].map(() => { const v = document.createElement("video"); Object.assign(v, { muted: true, playsInline: true, disablePictureInPicture: true, disableRemotePlayback: true, tabIndex: -1 }); kiste.append(v); return v; }), [ruhe, flug] = videos;
  ruhe.loop = true;
  if (!flug.canPlayType('video/mp4; codecs="avc1.640028"')) throw new Error("Der Browser kann das Video nicht abspielen");
  let quellen = [], da = false, zu = false, spielt = true, sollte = 0;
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
    async lade(i, datei){
      const v = videos[i]; if (zu) return;
      await new Promise((gut, schlecht) => { v.onloadeddata = gut; v.onerror = () => schlecht(v.error || new Error("Video kaputt")); v.src = quellen[i] = URL.createObjectURL(datei); v.load(); });
      if (zu) return;
      if (i){ await v.play().then(() => v.pause()).catch(() => { spielt = false; }); da = true; }      // manche Handys zeigen erst etwas, wenn das Video einmal lief
      else v.play().then(() => ruhe.classList.add("an")).catch(() => {});
    },
    zeige(soll, dt, fliegt){
      if (da) spule(soll);
      flug.classList.toggle("an", fliegt);
      if (fliegt !== ruhe.paused && ruhe.src) fliegt ? ruhe.pause() : ruhe.play().catch(() => {});
    },
    get da(){ return da; },
    winken(){ if (ruhe.src && !ruhe.paused) ruhe.currentTime = .3; },
    steh(){ ruhe.pause(); flug.pause(); },
    weg(){ zu = true; da = false; for (const v of videos){ v.onerror = null; v.pause(); v.removeAttribute("src"); v.load(); v.remove(); } for (const q of quellen) if (q) URL.revokeObjectURL(q); }
  };
}
