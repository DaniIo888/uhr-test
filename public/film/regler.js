// Regelt, wie genau der Film gemalt wird, damit er flüssig bleibt. Kennt kein WebGL, darum ohne Browser prüfbar.
// Bei jedem requestAnimationFrame: const { malen, s, stufe, aus } = regler.takt(zeitstempel, schnitt)
//   zeitstempel: der Wert, den requestAnimationFrame übergibt (nicht performance.now())
//   schnitt: true, wenn ein Stufenwechsel gerade nicht auffällt (in den Wolken, im Schacht)
//   malen: false heißt, dieses Bild auslassen. s: Kantenlänge für motor.setzeTeil(). stufe: 0 bis 2. aus: Das Gerät schafft es gar nicht, lieber das ruhige Bild zeigen

// Welche Stufe zuerst? name: motor.name. Falsch geraten ist nicht schlimm, danach wird gemessen
export function ersteStufe(name, handy){
  if (/swiftshader|llvmpipe|software|basic render/i.test(name)) return 0;
  if (handy) return /adreno.{0,6} (6[5-9]|[78]\d)\d|mali-g(7[1-9]|6[15])\d|immortalis|xclipse/i.test(name) || /apple/i.test(name) && "gpu" in navigator ? 1 : 0;   // iPhones verraten ihr Modell nicht. Mit WebGPU sind sie neu genug
  if (/rtx|gtx 1[06-9]\d\d|radeon.{0,6} rx (5[67]|[679]\d)\d\d|apple m\d|arc.{0,6} [ab]\d/i.test(name)) return 2;
  return /intel.*?hd graphics|mali|adreno|powervr|videocore/i.test(name) ? 0 : 1;
}

export function baueRegler({ stufe = 1, hoechste = 2, s = .85 } = {}){
  const FENSTER = 30, LANG = 1.4, kleinste = () => stufe ? .6 : .5, mitte = a => [...a].sort((x, y) => x - y)[a.length >> 1];
  let letzte = 0, gemalt = 0, takte = [], gezaehlt = 0, takt1 = 1000 / 60, jedes = 1, gedrosselt = false, schnelle = 0;       // Anzeige: alle takt1 ms ein Bild, davon jedes zweite, dritte … malen
  let spaet = [], zeiten = [], reihe = 0, lahm = 0, matt = 0, aus = false;                                                // zu späte Bilder
  let soll = s, ist = s, ruhigSeit = 0, sperre = 0, warte = 3000, hochUm = -1e9, vorHoch = s, vergeblich = 0, vorher = s, mZuvor = 0;
  let probe = [], probeUm = -1e9, runter = false, hoch = false, zuViel = 0, verboten = 9;                       // fängt mit einer Probe an: Da steht das erste Bild schon und nichts bewegt sich
  const leere = () => { spaet = []; zeiten = []; reihe = 0; }, ziel = () => gedrosselt ? takt1 : jedes * takt1, antwort = malen => ({ malen, s: ist, stufe, aus });
  function neu(jetzt){ letzte = gemalt = jetzt; leere(); ruhigSeit = jetzt; sperre = jetzt + 1000; }
  // Wie schnell ist die Anzeige? 120 Hz: jedes zweite Bild malen, 144 Hz auch, 240 Hz: jedes vierte. So sind es nie viel mehr als 60 je Sekunde
  // Der kleinste Wert zählt: Bei viel Arbeit kommen die Takte später, die Anzeige ist aber nicht langsamer geworden
  function anzeige(t){ if (gedrosselt) return; if (t < 13.5) takt1 = Math.min(takt1, Math.max(4, t)); jedes = Math.max(1, Math.floor(1000 / takt1 / 60 + .35)); }
  function takt(jetzt, schnitt = false){
    const dt = letzte ? jetzt - letzte : 0; letzte = jetzt; if (!dt){ gemalt = jetzt; ruhigSeit = jetzt; return antwort(true); }
    // Lange Pause: Der Tab war weg oder etwas hat gehakt, das zählt nicht. Kommt es aber immer wieder, ist das Gerät viel zu langsam
    if (dt > 250){ probe = null; if (++lahm >= 9) aus = true; if (lahm === 3){ stufe = 0; soll = ist = kleinste(); hoechste = 0; } neu(jetzt); return antwort(true); }
    // Probe: drei Takte nichts malen. Kommen sie trotzdem nur alle 33 ms, bremst das System (Strom sparen, zu heiß). Dann hilft es nicht, das Bild zu verkleinern
    if (probe){
      probe.push(dt); if (probe.length < 3) return antwort(false);
      const war = gedrosselt, frei = Math.min(...probe.slice(1)); gedrosselt = frei > 28; if (gedrosselt){ takt1 = Math.min(40, frei); if (!war){ soll = Math.max(soll, vorher); runter = false; } } else { if (war) takt1 = 1000 / 60; anzeige(frei); }
      probe = null; probeUm = jetzt; vergeblich = 0; if (gedrosselt || !zeiten.length) neu(jetzt); else gemalt = jetzt; return antwort(true);
    }
    if (dt < 60){ takte.push(dt); if (takte.length > 90) takte.shift(); if (++gezaehlt % 30 === 0) anzeige([...takte].sort((x, y) => x - y)[Math.floor(takte.length / 5)]); }
    if (gedrosselt && (schnelle = dt < 24 ? schnelle + 1 : 0) > 5){ gedrosselt = false; takt1 = 1000 / 60; schnelle = 0; takte = []; leere(); }
    if (jetzt - gemalt < (ziel() / takt1 - .5) * takt1) return antwort(false);
    const d = jetzt - gemalt, zuSpaet = d > ziel() * LANG; gemalt = jetzt; zeiten.push(d); spaet.push(zuSpaet ? 1 : 0); if (spaet.length > FENSTER){ spaet.shift(); zeiten.shift(); }
    if (d < 120) lahm = 0; reihe = zuSpaet && d > 30 && d < 36.5 ? reihe + 1 : 0;
    const n = spaet.reduce((a, b) => a + b, 0), schnell = !gedrosselt && ziel() < 15.5, viele = schnell ? 18 : 8; if (zuSpaet && n > (schnell ? 13 : 2)) ruhigSeit = jetzt;      // Anzeigen mit 75, 90 oder 144 Hz: Ein ausgelassener Takt ist dort noch nicht schlimm
    if (!gedrosselt && reihe >= 8 && (jetzt - probeUm > 60000 || vergeblich > 1 && jetzt - probeUm > 8000)){ probe = []; if (!vergeblich) vorher = soll; return antwort(true); }
    if (jetzt > sperre && n >= viele){
      const m = mitte(zeiten.filter((_, i) => spaet[i])), schnitt = zeiten.reduce((a, b) => a + b, 0) / zeiten.length; matt = !stufe && soll <= kleinste() && m > 85 ? matt + 1 : 0; if (matt > 2) aus = true;
      if (mZuvor && jetzt - zuViel < 4000 && m > mZuvor * .95) vergeblich++; else { vergeblich = 0; vorher = soll; } mZuvor = m; zuViel = jetzt;
      if (jetzt - hochUm < 6000){ warte = Math.min(64000, warte * 2); soll = Math.min(soll, vorHoch); }           // das Hochgehen war zu viel: länger warten bis zum nächsten Versuch
      if (soll <= kleinste() + .001) runter = stufe > 0;
      soll = Math.max(kleinste(), soll * Math.max(.75, Math.min(.93, Math.sqrt(.85 * Math.max(ziel(), 1000 / 60) / schnitt)))); hoch = false; hochUm = -1e9; sperre = jetzt + 500; ruhigSeit = jetzt; leere();
    } else if (!gedrosselt && jetzt - ruhigSeit > warte && jetzt > sperre){
      if (soll < 1){ vorHoch = soll; soll = Math.min(1, soll * 1.05); hochUm = ruhigSeit = jetzt; }
      else if (jetzt - ruhigSeit > Math.max(12000, warte) && stufe < Math.min(hoechste, verboten - 1)) hoch = true;
    }
    // Stufe wechseln: hoch nur an einer verdeckten Stelle, runter dort oder spätestens nach 3 Sekunden
    if (runter && (schnitt || jetzt - ruhigSeit < 200 && n + spaet.length === 0 && soll <= kleinste() || jetzt - zuViel > 3000)){ verboten = stufe; stufe--; soll = Math.max(soll, .8); ist = Math.min(1, Math.max(ist, .7)); runter = false; mZuvor = 0; neu(jetzt); }
    else if (hoch && schnitt){ stufe++; soll = .8; ist = Math.min(ist, .75); hoch = false; vorHoch = soll; hochUm = jetzt; neu(jetzt); }
    // Nie springen: runter höchstens 2,5 % je Bild (bei sehr langsamen Bildern mehr), hoch höchstens 0,5 %
    ist = ist > soll ? Math.max(soll, ist * (1 - Math.max(.025, Math.min(.12, d / 1200)))) : Math.min(soll, ist * 1.005); return antwort(true);
  }
  return { takt, get stand(){ return { stufe, s: ist, soll, ziel: ziel(), hz: 1000 / takt1, jedes, gedrosselt, warte, aus }; } };
}
