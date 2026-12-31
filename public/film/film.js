// Der Film ganz oben auf der Startseite: Das Scrollrad spult ihn vor und zurück.
// Der Skin hebt ab, fliegt durch die Wolken bis zu den Sternen, stürzt mit dem Hammer zurück und fällt durch das Loch in die Blockwelt der Seite.
// drehbuch.js sagt, was passiert. land.js, krater.js, inseln.js, skin.js und funken.js bauen, was man sieht. motor.js, licht.js, himmel.js und nach.js malen es.
import { ladeBild, ladeCape, maleFluegel } from "/figur.js";
import { himmelArt } from "/welt.js";
import { ton } from "/sounds.js";
import { baueMotor, perspektive, schaue, mal, norm } from "/film/motor.js";
import { baueNach } from "/film/nach.js";
import { baueRegler, ersteStufe } from "/film/regler.js";
import { stimmungFuer, himmelBilder } from "/film/stimmung.js";
import { ladeKacheln } from "/film/bloecke.js";
import { baueLand } from "/film/land.js";
import { baueKrater } from "/film/krater.js";
import { baueInseln } from "/film/inseln.js";
import { baueSkin } from "/film/skin.js";
import { baueFunken } from "/film/funken.js";
import { szene, KNALL, ENDE, hoeheFuer, misch, klemme, weich, zwischen } from "/film/drehbuch.js";

const ruhig = matchMedia("(prefers-reduced-motion:reduce)"), handy = matchMedia("(max-width:760px)");

// Zeigt den Film. Nimmt der Browser ihm die Grafik weg (das machen Handys, wenn der Speicher knapp wird), wird er neu gebaut. Beim dritten Mal bleibt das ruhige Bild, auch wenn das Gerät viel zu langsam ist
// Antwortet wie baueFigur() mit skin, cape und winken, dazu aendere({ welt, himmel })
export async function starteFilm(film, d){
  const skin = { ...d }, welt = {}; let f = null, cape = null, kaputt = 0;
  async function baue(){ const neu = await baueFilm(film, skin, { weg: nochmal, aus }); if (neu.motor.verloren) return neu.weg(); f = neu; if (cape) f.cape(...cape); f.aendere(welt); }
  async function nochmal(){
    f?.weg(); f = null; const alt = film.querySelector(".buehne canvas"); alt.replaceWith(alt.cloneNode()); film.querySelector(".buehne").classList.remove("bereit"); if (++kaputt > 2) return aus();
    while (document.hidden) await new Promise(r => document.addEventListener("visibilitychange", r, { once: true }));
    try { await baue(); } catch (e){ console.warn(e); aus(); }
  }
  // Ohne Film ist die Seite viel kürzer. Wer schon weiter unten ist, soll dort bleiben
  function aus(){
    f?.weg(); f = null; const seite = document.documentElement, hoch = seite.scrollHeight, y = scrollY; film.classList.add("ohne"); seite.classList.remove("im-film");
    if (y > 0) scrollTo({ top: Math.max(0, y - hoch + seite.scrollHeight), behavior: "instant" });
  }
  await baue();
  return {
    winken(){ f?.winken(); }, aendere(neu){ Object.assign(welt, neu); f?.aendere(neu); }, async skin(d){ delete skin.datei; Object.assign(skin, d); return f?.skin(d); }, async cape(...neu){ cape = neu; return f ? f.cape(...neu) : false; },
    male(...w){ f?.male(...w); }, get motor(){ return f?.motor; }
  };
}

// melde.weg(): Die Grafik ist weg. melde.aus(): Das Gerät ist zu langsam
async function baueFilm(film, d, melde){
  const buehne = film.querySelector(".buehne"), leinwand = buehne.querySelector("canvas"), hoehe = buehne.querySelector(".hoehe b"), balken = buehne.querySelector(".hoehe i");
  const szenen = [...buehne.querySelectorAll("[data-von]")].map(e => ({ e, von: +e.dataset.von, bis: +e.dataset.bis, war: -1 })), wurzel = document.documentElement;
  // data-stufe legt die Qualität fest, zum Beispiel für Prüfbilder. Sonst wird sie geraten und danach nach der gemessenen Zeit geregelt
  const fest = film.dataset.stufe, motor = baueMotor(leinwand, +(fest || 0)); if (!fest) motor.setzeStufe(ersteStufe(motor.name, handy.matches || navigator.maxTouchPoints > 1 && innerWidth < 1100));
  const linse = baueNach(motor), regler = fest || ruhig.matches ? null : baueRegler({ stufe: motor.stufeNr, hoechste: handy.matches ? 1 : 2 }), ende = new AbortController(); motor.setzeNach(linse.nach);
  const [kacheln, blatt, skinBild] = await Promise.all([ladeKacheln(motor), ladeBild("/figuren/gegenstaende.png"), ladeBild(d.datei || "/api/image/" + d.skin)]);
  const bilder = himmelBilder(motor), wunsch = { welt: "wiese", himmel: "auto" }; let art = himmelArt(wunsch.welt, wunsch.himmel), erde = [baueLand, baueKrater].map(f => f(motor, kacheln, wunsch.welt)), weltJetzt = wunsch.welt;
  const skin = baueSkin(motor, { blatt, fluegel: maleFluegel() }), teile = [baueInseln(motor, kacheln), skin, baueFunken(motor, kacheln)];
  skin.skin(skinBild, d.schmal);
  let faellig = true, breite = 1, hoch = 1, winkt = 0, nrSkin = 0, nrCape = 0;
  if (d.cape) ladeCape(d.cape).then(c => { if (!nrCape){ skin.cape(c.bild, c.elytra, false); faellig = true; } }).catch(e => console.warn(e));
  await motor.bereit();

  // ---------- Ein Bild ----------
  const sichtVon = s => { const k = s.kamera; return { sicht: schaue(k.ort, k.ziel, k.rolle), proj: perspektive(k.winkel, breite / hoch, .1, 1400, k.sx, k.sy) }; };
  function male(p, zeit, { tempo = 0, knall = p < KNALL ? -1 : 99, maus = [0, 0] } = {}){
    const wie = { seiten: breite / hoch, handy: handy.matches, winkt, knall, maus }, s = szene(p, zeit, wie); s.art = art; s.welt = weltJetzt;
    const st = stimmungFuer(art, s, s.kamera.winkel, motor.groesse[1]), { sicht, proj } = sichtVon(s), mitte = s.figur.mitte;
    s.lampen = []; s.werte = { uKamera: s.kamera.ort, uZeit: zeit % 3600, uAll: s.all, uTiefeUnten: s.unten, uSonnenschein: 1 - s.unten, uWehen: s.schub, ...st.werte, ...bilder };
    for (const t of [...erde, ...teile]) t.bild(s);
    const w = s.werte.uWolken; verdeckt = s.unten > .95 || !!w && w[3] > 0 && s.kamera.ort[1] > w[0] && s.kamera.ort[1] < w[1];      // in den Wolken und im Schacht merkt niemand, wenn die Qualität wechselt
    s.werte.uLampe = [0, 1, 2, 3].flatMap(i => s.lampen[i] ? [...s.lampen[i].ort, s.lampen[i].weit] : [0, 0, 0, 0]); s.werte.uLampenfarbe = [0, 1, 2, 3].flatMap(i => s.lampen[i]?.farbe || [0, 0, 0]);
    // Bewegungsunschärfe: so weit, wie die Kamera im letzten Augenblick geflogen ist. In den schnellen Szenen auch, wenn gerade niemand scrollt
    const v = Math.max(-.004, Math.min(.004, tempo || (s.schub + s.sturz) * .0011)), vorher = v ? sichtVon(szene(klemme(p - v), zeit - .008, wie)) : null;
    Object.assign(linse.werte, { uSchleier: v ? 1 : 0, uLinse: s.linse, ...st.nach, uStoss: s.knall > 0 ? s.knall / 1.1 : 0, ...s.nach });
    motor.bild({ sicht, proj, vorher: vorher && mal(vorher.proj, vorher.sicht), werte: s.werte, schatten: s.schatten || [{ mitte, r: 7 }, { mitte: [mitte[0], Math.max(mitte[1] - 8, -4), mitte[2] - 12], r: 52 }] });
  }
  function aendere(neu = {}){
    Object.assign(wunsch, neu); art = himmelArt(wunsch.welt, wunsch.himmel);
    if (wunsch.welt !== weltJetzt){ weltJetzt = wunsch.welt; for (const e of erde) e.entferne(); erde = [baueLand, baueKrater].map(f => f(motor, kacheln, weltJetzt)); }
    faellig = true; motor.bereit().then(() => { faellig = true; }, e => console.warn(e));      // neue Shader sind vielleicht erst später fertig
  }

  // ---------- Scrollen ----------
  let ist = null, vorher = null, uhr = 0, laeuft = 0, zuletzt = 0, weite = innerWidth, verdeckt = false, frisch = 0, schlaf = 0, tempo = 0, krach = null, maus = [0, 0], wohin = [0, 0];
  const ziel = () => ruhig.matches ? 0 : klemme(-film.getBoundingClientRect().top / Math.max(1, film.offsetHeight - buehne.offsetHeight));
  function messe(){
    breite = buehne.clientWidth || 1; hoch = buehne.clientHeight || 1; motor.messe(breite, hoch, Math.min(devicePixelRatio || 1, 2)); faellig = true;
    if (laeuft && ist !== null && ist < .986) male(ist, ruhig.matches ? 0 : uhr / 1000, { knall: krach === null ? -1 : uhr / 1000 - krach, maus });      // die neue Größe leert das Bild
  }
  const KLAENGE = [[.102, "rakete", .5], [.455, "rakete", .8], [.68, "metall", .5], [KNALL, "explosion", 1], [KNALL + .012, "bruch-block", .8]];
  function schrift(p){
    for (const s of szenen){ const an = zwischen(p, s.von, s.bis, .018); if (an !== s.war){ s.war = an; s.e.style.opacity = an; s.e.style.translate = `0 ${(1 - an) * (p < (s.von + s.bis) / 2 ? 26 : -26)}px`; } }
    leinwand.style.opacity = 1 - weich(ENDE, .985, p);
    hoehe.textContent = "Höhe " + Math.round(hoeheFuer(p)).toLocaleString("de-DE"); balken.style.width = p * 100 + "%";
    buehne.classList.toggle("los", p > .025); buehne.classList.toggle("vorbei", p > .95); buehne.classList.toggle("leise", p > .455 && p < .56 || p > .79 && p < .9);
    wurzel.classList.toggle("im-film", !ruhig.matches && p < .95);
  }
  function bild(jetzt){
    laeuft = requestAnimationFrame(bild);
    if (regler && (ist === null || ist < .986)){       // schafft das Gerät es nicht, wird das Bild kleiner oder einfacher gemalt
      const r = regler.takt(jetzt, verdeckt || frisch > 0); if (r.aus) return melde.aus(); if (!r.malen) return;
      frisch--; motor.setzeTeil(r.s); if (r.stufe !== motor.stufeNr){ motor.setzeStufe(r.stufe); motor.messe(breite, hoch, Math.min(devicePixelRatio || 1, 2)); }
    }
    const dt = Math.min(.1, (jetzt - uhr) / 1000); uhr = jetzt;
    if (innerWidth !== weite){                         // Handy gedreht: an derselben Stelle im Film bleiben
      weite = innerWidth;
      if (zuletzt > 0 && zuletzt < 1) scrollTo({ top: film.offsetTop + zuletzt * (film.offsetHeight - buehne.offsetHeight), behavior: "instant" });
    }
    const z = zuletzt = ziel(); ist = ist === null ? z : Math.abs(z - ist) < .0002 ? z : misch(ist, z, 1 - Math.exp(-dt * 5.5));
    if (vorher !== null && ist > vorher && ist - vorher < .05) for (const [wann, name, laut] of KLAENGE) if (vorher < wann && ist >= wann) ton(name, { laut });
    tempo = vorher === null ? 0 : misch(tempo, (ist - vorher) / Math.max(dt, .004) / 60, .5); schrift(ist); vorher = ist;
    if (ist < KNALL) krach = null; else if (krach === null) krach = ist > KNALL + .03 ? -99 : jetzt / 1000;      // die Explosion läuft von selbst ab, sobald er aufschlägt
    maus = maus.map((w, i) => misch(w, wohin[i], 1 - Math.exp(-dt * 4.5)));
    if (ist < .986 && (faellig || !ruhig.matches)){ male(ist, ruhig.matches ? 0 : jetzt / 1000, { tempo, knall: krach === null ? -1 : jetzt / 1000 - krach, maus }); faellig = false; }
  }
  const sieh = () => {
    const an = sichtbar && !document.hidden;
    if (!sichtbar){ ist = vorher = null; schrift(ziel()); }
    clearTimeout(schlaf); if (an && !laeuft){ frisch = 3; uhr = performance.now(); weite = innerWidth; laeuft = requestAnimationFrame(bild); }
    if (!an){ cancelAnimationFrame(laeuft); laeuft = 0; if (handy.matches) schlaf = setTimeout(() => motor.raeume(), 8000); }      // auf dem Handy den Speicher hergeben, bild() legt ihn wieder an
  };
  let sichtbar = false;
  if (matchMedia("(hover:hover)").matches) addEventListener("pointermove", e => { wohin = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]; }, { passive: true, signal: ende.signal });   // die Kamera folgt ein wenig der Maus
  messe();
  const waechter = [new IntersectionObserver(e => { sichtbar = e.at(-1).isIntersecting; sieh(); }), new ResizeObserver(messe)]; waechter[0].observe(film); waechter[1].observe(buehne);
  document.addEventListener("visibilitychange", sieh, { signal: ende.signal }); const minute = setInterval(() => aendere(), 60000);
  function weg(){ if (ende.signal.aborted) return; ende.abort(); waechter.forEach(w => w.disconnect()); clearInterval(minute); clearTimeout(schlaf); cancelAnimationFrame(laeuft); laeuft = 0; motor.weg(); }
  motor.beiVerlust(() => { if (!ende.signal.aborted) melde.weg(); });
  requestAnimationFrame(() => buehne.classList.add("bereit"));

  return {
    winken(){ winkt = performance.now() / 1000 + 2.4; }, aendere, male, motor, weg,
    async skin(d){ const n = ++nrSkin, bild = await ladeBild(d.datei || "/api/image/" + d.skin); if (n === nrSkin){ skin.skin(bild, d.schmal); faellig = true; } },
    // Antwortet mit true, wenn es das Cape auch als Elytra gibt. elytra: Der Besucher will die Flügel auch am Boden sehen
    async cape(id, elytra){
      const n = ++nrCape, c = id ? await ladeCape(id).catch(e => console.warn(e)) : null; if (n !== nrCape) return false;
      skin.cape(c?.bild || null, !!c?.elytra, elytra); faellig = true; return !!c?.elytra;                  // fehlt das Bild, bleibt der Rücken frei
    }
  };
}
