// Blockwelt hinter der Startseite: oben Himmel, darunter Gras, Erde, Stein und Tiefenstein.
// Alles wird klein gezeichnet und dann vergrößert, deshalb sieht es nach Pixeln aus. Die Muster sind selbst erzeugt.
const B = 16;                                        // ein Block ist 16 kleine Pixel breit
const FARBEN = {                                     // hell, normal, normal, dunkel
  gras:   ["#7fbf5a", "#6bab49", "#62a042", "#4f8736"],
  erde:   ["#8a6244", "#7a5439", "#704c33", "#5c3d29"],
  stein:  ["#858b99", "#747a88", "#6c717f", "#585d6a"],
  tiefe:  ["#4d5268", "#424658", "#3b3f50", "#2e3140"],
  grund:  ["#3a3e4d", "#262933", "#1c1e26", "#101116"]
};
// Name: [helle Farbe, dunkle Farbe, Schichten, Häufigkeit, Punkte]
const ERZE = {
  kohle:   ["#3a3d47", "#1d1f26", ["stein"], .05, 2],
  eisen:   ["#f0cdb0", "#c4956f", ["stein"], .035, 3],
  gold:    ["#ffe27a", "#d99e2b", ["stein", "tiefe"], .022, 4],
  lapis:   ["#6f92ff", "#2c4fc4", ["tiefe"], .03, 4],
  rubin:   ["#ff7d86", "#c2283d", ["tiefe"], .03, 4],
  diamant: ["#b5fff4", "#3fcdc4", ["tiefe"], .028, 8]
};
const FEUERWERK = ["#ffd66b", "#ff7d86", "#7fe3ff", "#b79bff", "#8be0a4", "#ffffff"];

// Immer dieselbe Zufallszahl (0 bis 1) für dieselbe Stelle, damit die Welt beim Neuzeichnen gleich bleibt
function streu(x, y, z = 0){
  let h = Math.imul(x + 101, 374761393) ^ Math.imul(y + 211, 668265263) ^ Math.imul(z + 307, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const kacheln = new Map();
function kachel(schicht, erz, art){
  const name = schicht + erz + art;
  if (kacheln.has(name)) return kacheln.get(name);
  const bild = document.createElement("canvas"), c = bild.getContext("2d");
  bild.width = bild.height = B;
  const punkt = (x, y, farbe) => { c.fillStyle = farbe; c.fillRect(x, y, 1, 1); };
  const muster = schicht.length * 7 + art;
  for (let y = 0; y < B; y++) for (let x = 0; x < B; x++){
    const oben = schicht === "gras" && y < 4 + streu(x >> 1, art, 9) * 4;
    const f = FARBEN[schicht === "gras" && !oben ? "erde" : schicht];
    const w = streu(x >> 1, y >> 1, muster) * .65 + streu(x, y, muster + 50) * .35;
    let ton = w > .68 ? 0 : w > .46 ? 1 : w > .3 ? 2 : 3;
    if (y === 0 || x === 0) ton = Math.max(0, ton - 1);              // Kanten, damit man einzelne Blöcke erkennt
    if (y === B - 1 || x === B - 1) ton = Math.min(3, ton + 1);
    punkt(x, y, f[ton]);
  }
  if (erz) for (let i = 0; i < 5; i++){
    const x = 2 + Math.floor(streu(i, art, 70) * 10), y = 2 + Math.floor(streu(i, art, 80) * 10), [hell, dunkel] = ERZE[erz];
    for (const [a, b, d] of [[0,0,0],[1,0,0],[0,1,0],[1,1,1],[2,1,1],[1,2,1]]) punkt(x + a, y + b, d ? dunkel : hell);
  }
  kacheln.set(name, bild);
  return bild;
}

// Farben des Himmels nach der Uhrzeit des Besuchers
export function himmelJetzt(){
  const t = new Date(), h = t.getHours() + t.getMinutes() / 60;
  return h < 6 || h >= 21 ? "nacht" : h < 8.5 ? "morgen" : h < 17 ? "tag" : "abend";
}

// Welten zur Auswahl
export const WELTEN = { wiese: "Wiese", wueste: "Wüste", schnee: "Schnee", nether: "Nether", ende: "Das Ende" };
// Welcher Himmel gerade zu sehen ist. Nether und Ende haben ihren eigenen.
export function himmelArt(welt, himmel){
  if (himmel === "farbe") return "farbe";
  if (welt === "nether" || welt === "ende") return welt;
  return himmel === "auto" ? himmelJetzt() : himmel;
}

// boden: Element, an dessen Unterkante die Erde anfängt. hoehlen: Elemente, um die herum frei gegraben ist (beides Funktionen).
// ziel(): Stelle auf dem Bildschirm, zu der die Punkte fliegen. beiPunkt() wird für jeden Punkt aufgerufen.
export function starteWelt({ canvas, boden, hoehlen, ziel, beiPunkt, welt = "wiese", himmel: himmelWahl = "auto" }){
  const fels = document.createElement("canvas"), f = fels.getContext("2d");      // nur die Blöcke, wird seltener neu gemalt
  const c = canvas.getContext("2d"), ruhig = matchMedia("(prefers-reduced-motion:reduce)");
  const weg = new Set(), teilchen = [];
  let S, BC, breite, hoehe, oben, spalten, reihen, luft = new Set(), fackeln = [], lage = 0, neu = true;
  let maus = null, graebt = false, begann = false, letzterAbbau = 0, letztesBild = 0, vorher = 0;
  const schluessel = (x, y) => x + "," + y;

  function vermessen(){
    S = innerWidth <= 760 ? 2 : 3; BC = B * S;
    const seite = canvas.parentElement, hier = scrollY;
    breite = document.documentElement.clientWidth; hoehe = seite.offsetHeight;
    oben = Math.round((boden().getBoundingClientRect().bottom + hier) / S) * S;
    spalten = Math.ceil(breite / BC); reihen = Math.ceil((hoehe - oben) / BC);
    const w = Math.ceil(breite / S), h = Math.ceil(Math.min(innerHeight * 2, hoehe) / S);
    if (canvas.width !== w) canvas.width = w;                       // auch gleiche Werte würden das Bild kurz löschen
    if (canvas.height !== h) canvas.height = h;
    canvas.style.width = canvas.width * S + "px"; canvas.style.height = canvas.height * S + "px";
    luft = new Set(); fackeln = [];
    let davor = null;
    for (const e of hoehlen()){
      const r = e.getBoundingClientRect();
      const x1 = Math.floor(r.left / BC), x2 = Math.ceil(r.right / BC) - 1;
      const y1 = Math.floor((r.top + hier - oben) / BC), y2 = Math.ceil((r.bottom + hier - oben) / BC) - 1;
      for (let y = y1 - 1; y <= y2 + 1; y++) for (let x = x1 - 1; x <= x2 + 1; x++){
        const rand = x < x1 || x > x2 || y < y1 || y > y2;
        if (y > 0 && (!rand || streu(x, y, 3) < .34)) luft.add(schluessel(x, y));
      }
      for (const x of [Math.max(0, x1), Math.min(Math.floor(breite / BC) - 1, x2)]) fackeln.push([x * B + 8, (y1 + 1) * B + oben / S + 6]);
      // Schacht von der Höhle darüber (oder von der Oberfläche) herunter
      const mitte = Math.floor(breite / 2 / BC);
      for (let y = davor ?? 0; y < y1; y++){
        const x = mitte + Math.round((streu(0, y >> 1, 4) - .5) * 2);
        luft.add(schluessel(x, y)); luft.add(schluessel(x - 1, y));
      }
      davor = y2 + 1;
    }
    lage = -1; neu = true;
  }

  function block(x, y){
    let schicht = "gras", erz = "";
    if (y >= reihen - 1 || (y === reihen - 2 && streu(x, y, 5) < .5)) schicht = "grund";
    else if (y > 0){
      const tiefe = (y + (streu(x, y, 1) - .5) * 3) / reihen;
      schicht = tiefe < .2 ? "erde" : tiefe < .6 ? "stein" : "tiefe";
      let w = streu(x, y, 2);
      for (const [name, [, , wo, anteil]] of Object.entries(ERZE)) if (wo.includes(schicht)){
        if (w < anteil){ erz = name; break; }
        w -= anteil;
      }
    }
    return { schicht, erz, art: Math.floor(streu(x, y, 6) * 4) };
  }
  const fest = (x, y) => y >= 0 && y < reihen && x >= 0 && x < spalten && !weg.has(schluessel(x, y)) && !luft.has(schluessel(x, y));
  const zelle = m => [Math.floor(m.x / BC), Math.floor((m.y + scrollY - oben) / BC)];

  // ---------- Zeichnen ----------
  function himmel(jetzt){
    const art = himmelArt(welt, himmelWahl), b = canvas.width, boden = oben / S, t = new Date();
    if (art !== "tag") for (let i = 0; i < Math.min(90, b * boden / 1500); i++){
      const x = Math.floor(streu(i, 1, 20) * b), y = Math.floor(streu(i, 2, 20) * boden * (art === "nacht" ? .9 : .45));
      c.globalAlpha = .35 + .5 * Math.abs(Math.sin(jetzt / 1400 + i)); c.fillStyle = "#fff"; c.fillRect(x, y, 1 + (i % 7 === 0), 1 + (i % 7 === 0));
    }
    c.globalAlpha = 1;
    const h = t.getHours() + t.getMinutes() / 60, nacht = art === "nacht";
    const weg = nacht ? ((h + 3) % 24) / 9 : (h - 6) / 15;           // 0 = geht links auf, 1 = geht rechts unter
    const x = Math.round((.54 + .42 * weg) * b), bogen = Math.sin(Math.PI * weg);
    const y = Math.round(boden * (S === 2 ? .8 - .06 * bogen : .62 - .5 * bogen));      // am Handy neben der Figur statt hinter dem Text
    c.fillStyle = nacht ? "#dfe6f5" : "#ffe9a3"; c.fillRect(x - 11, y - 11, 22, 22);
    c.fillStyle = nacht ? "#c3cde3" : "#fff7d6";
    if (nacht) for (const [a, d, g] of [[-7,-6,5],[2,1,6],[-5,5,3],[5,-8,3]]) c.fillRect(x + a, y + d, g, g);
    else c.fillRect(x - 7, y - 7, 14, 14);
    c.fillStyle = "#fff"; c.globalAlpha = { tag: .8, nacht: .07, morgen: .15, abend: .12 }[art];
    for (let i = 0; i < 6; i++){
      const w = 34 + streu(i, 0, 30) * 40, lauf = (streu(i, 1, 30) * (b + 160) + (ruhig.matches ? 0 : jetzt / 260) * (.6 + streu(i, 3, 30))) % (b + 160) - 100;
      const cy = Math.round(boden * (.06 + .5 * streu(i, 2, 30)));
      c.fillRect(Math.round(lauf), cy, w, 8); c.fillRect(Math.round(lauf) + 8, cy - 6, w * .5, 6); c.fillRect(Math.round(lauf) + 14, cy + 8, w * .55, 4);
    }
    c.globalAlpha = 1;
  }

  function male(jetzt){
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height);
    c.translate(0, -lage / S);
    if (lage < oben) himmel(jetzt);
    if (neu) maleFels();                                            // sonst bewegen sich nur Himmel, Licht und Teilchen
    c.drawImage(fels, 0, lage / S);
    const o = oben / S;
    for (const [x, y] of fackeln){
      if (y < lage / S - 90 || y > lage / S + canvas.height + 90) continue;
      const flackern = ruhig.matches ? 1 : .88 + .12 * Math.sin(jetzt / 90 + x) * Math.sin(jetzt / 230 + y), r = 95 * flackern;
      const schein = c.createRadialGradient(x, y, 0, x, y, r);
      schein.addColorStop(0, `rgba(255,170,70,${.42 * flackern})`); schein.addColorStop(.4, `rgba(255,130,40,${.15 * flackern})`); schein.addColorStop(1, "rgba(255,110,30,0)");
      c.globalCompositeOperation = "lighter"; c.fillStyle = schein; c.fillRect(x - r, y - r, 2 * r, 2 * r);
      c.globalCompositeOperation = "source-over";
      c.fillStyle = "#8a5f38"; c.fillRect(x - 1, y + 2, 3, 10); c.fillStyle = "#ff9a2e"; c.fillRect(x - 2, y - 3, 5, 5);
      c.fillStyle = "#fff0a8"; c.fillRect(x - 1, y - 2 - (flackern > .9), 3, 3);
    }
    if (maus && !maus.finger && maus.frei){
      const [x, y] = zelle(maus);
      if (fest(x, y)){ c.strokeStyle = "rgba(255,255,255,.8)"; c.strokeRect(x * B + .5, y * B + o + .5, B - 1, B - 1); }
    }
    for (const t of teilchen){
      c.globalAlpha = Math.min(1, t.leben * 3); c.fillStyle = t.farbe;
      c.fillRect(Math.round(t.x), Math.round(t.y), t.gross, t.gross);
    }
    c.globalAlpha = 1;
  }

  function maleFels(){
    fels.width = canvas.width; fels.height = canvas.height; f.translate(0, -lage / S);
    // Licht: Fackel am Mauszeiger, ohne Maus in der Mitte des Bildschirms
    const m = maus || { x: breite / 2, y: innerHeight * .55 }, fx = m.x / BC - .5, fy = (m.y + scrollY - oben) / BC - .5;
    const von = Math.max(0, Math.floor((lage - oben) / BC)), bis = Math.min(reihen, Math.ceil((lage + canvas.height * S - oben) / BC));
    const o = oben / S;
    for (let y = von; y < bis; y++) for (let x = 0; x < spalten; x++){
      const { schicht, erz, art } = block(x, y), massiv = fest(x, y), px = x * B, py = y * B + o;
      if (!massiv && y === 0) continue;                             // Loch im Gras: Himmel
      f.drawImage(kachel(schicht, massiv ? erz : "", art), px, py);
      let dunkel = Math.min(.64, y * .11);
      if (massiv){
        const licht = Math.max(0, 1 - Math.hypot(x - fx, y - fy) / (maus ? 6.5 : 9));
        const offen = !fest(x, y - 1) || !fest(x, y + 1) || (x > 0 && !fest(x - 1, y)) || (x < spalten - 1 && !fest(x + 1, y));
        dunkel *= 1 - licht;
        if (offen) dunkel = Math.min(dunkel, .42);
        if (erz) dunkel = Math.min(dunkel, .5);
      } else dunkel = .8;                                           // Rückwand der Höhle
      f.fillStyle = `rgba(10,10,18,${dunkel.toFixed(2)})`; f.fillRect(px, py, B, B);
      if (!massiv && fest(x, y - 1)){ f.fillStyle = "rgba(0,0,0,.4)"; f.fillRect(px, py, B, 3); }
    }
  }

  // ---------- Bewegung ----------
  function schritt(dt){
    const z = ziel(), zx = z.x / S, zy = (z.y + scrollY) / S;
    for (let i = teilchen.length - 1; i >= 0; i--){
      const t = teilchen[i];
      t.alter += dt;
      if (t.punkt && t.alter > .35){                                // Punkte fliegen zur Leiste
        const dx = zx - t.x, dy = zy - t.y, weit = Math.hypot(dx, dy), schnell = 260 + t.alter * 420;
        if (weit < schnell * dt + 4){ teilchen.splice(i, 1); beiPunkt(); continue; }
        t.x += dx / weit * schnell * dt; t.y += dy / weit * schnell * dt;
        continue;
      }
      t.vy += t.schwer * dt; t.vx *= 1 - t.bremse * dt; t.vy *= 1 - t.bremse * dt;
      t.x += t.vx * dt; t.y += t.vy * dt;
      if (!t.punkt) t.leben -= dt;
      if (t.leben <= 0){ teilchen.splice(i, 1); if (t.rakete) platzen(t.x, t.y); }
    }
  }
  const dazu = t => { if (teilchen.length < 500) teilchen.push({ alter: 0, gross: 2, schwer: 0, bremse: 0, leben: 1, vx: 0, vy: 0, ...t }); };
  function platzen(x, y){
    const farben = [0, 1].map(() => FEUERWERK[Math.floor(Math.random() * FEUERWERK.length)]);
    for (let i = 0; i < 60; i++){
      const w = Math.random() * Math.PI * 2, v = 30 + Math.random() * 85;
      dazu({ x, y, vx: Math.cos(w) * v, vy: Math.sin(w) * v, schwer: 45, bremse: 1.3, leben: .7 + Math.random() * .7, farbe: farben[i % 2] });
    }
  }
  function feuerwerk(x, y){                                         // Stelle auf dem Bildschirm
    if (ruhig.matches) return;
    const zy = (y + scrollY) / S, start = Math.max(zy + 40, Math.min(oben, scrollY + innerHeight) / S);
    dazu({ x: x / S, y: start, vy: (zy - start) / .4, leben: .4, farbe: "#fff2c4", rakete: true });
  }

  function abbauen(x, y){
    if (!fest(x, y)) return false;
    const { schicht, erz } = block(x, y), mx = x * B + 8, my = y * B + oben / S + 8;
    if (schicht === "grund") return false;                          // Grundgestein hält alles aus
    weg.add(schluessel(x, y)); neu = true;
    const punkte = erz ? ERZE[erz][4] : 1;
    if (ruhig.matches){ for (let i = 0; i < punkte; i++) beiPunkt(); return true; }
    const farben = erz ? [...ERZE[erz].slice(0, 2), ...FARBEN[schicht]] : FARBEN[schicht];
    for (let i = 0; i < 16; i++)
      dazu({ x: mx + Math.random() * 12 - 6, y: my + Math.random() * 12 - 6, vx: Math.random() * 90 - 45, vy: -Math.random() * 80,
             schwer: 260, leben: .5 + Math.random() * .3, farbe: farben[i % farben.length], gross: 2 + (i % 2) });
    for (let i = 0; i < punkte; i++)
      dazu({ x: mx, y: my, vx: Math.random() * 70 - 35, vy: -20 - Math.random() * 50, schwer: 60, punkt: true, farbe: i % 2 ? "#d8ff6b" : "#8fe03c", gross: 3 });
    return true;
  }

  // ---------- Eingaben ----------
  // Nur freie Flächen zählen, nicht Knöpfe, Texte oder Vorführungen
  const istFrei = e => e.target instanceof Element && !e.target.closest("a,button,input,select,label,h1,h2,h3,p,li,figure,canvas,form,[data-fest]");
  addEventListener("pointermove", e => {
    if (e.pointerType === "touch") return;
    maus = { x: e.clientX, y: e.clientY, frei: istFrei(e) }; neu = true;
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => { maus = null; graebt = false; neu = true; });
  addEventListener("mousedown", e => {
    begann = !e.button && istFrei(e);
    if (!begann) return;
    e.preventDefault(); getSelection().removeAllRanges();           // sonst wird beim Ziehen Text markiert
    graebt = maus && zelle(maus)[1] >= 0;
  });
  addEventListener("pointerup", () => { graebt = false; });
  // Safari auf dem iPhone meldet Tippen sonst nur auf Knöpfen und Links
  for (const e of document.body.children) e.addEventListener("click", () => {});
  addEventListener("click", e => {
    if (!begann || !istFrei(e)) return;                             // zum Beispiel nach dem Markieren von Text
    const m = { x: e.clientX, y: e.clientY }, [x, y] = zelle(m);
    if (e.pointerType === "touch"){ maus = { ...m, finger: true }; neu = true; }
    if (y < 0) feuerwerk(m.x, m.y); else abbauen(x, y);
  });
  addEventListener("scroll", () => { neu = true; }, { passive: true });

  function schleife(jetzt){
    requestAnimationFrame(schleife);
    const dt = Math.min(.05, (jetzt - vorher) / 1000); vorher = jetzt;
    // Die Zeichenfläche ist zwei Bildschirme hoch und rückt beim Scrollen nach. So bleibt alles fest am Text.
    const spiel = canvas.height * S - innerHeight, ende = Math.floor((hoehe - canvas.height * S) / S) * S;
    if (lage < 0 || (scrollY < lage + spiel * .15 && lage > 0) || (scrollY > lage + spiel * .85 && lage < ende)){
      const l = Math.max(0, Math.min(hoehe - canvas.height * S, scrollY - spiel / 2));
      lage = Math.floor(l / S) * S; canvas.style.top = lage + "px"; neu = true;
    }
    if (graebt && maus?.frei && jetzt - letzterAbbau > 130 && abbauen(...zelle(maus))) letzterAbbau = jetzt;
    const bewegt = teilchen.length > 0;
    if (bewegt) schritt(dt);
    const lebt = !ruhig.matches && jetzt - letztesBild > 70;          // Wolken und Fackeln
    if (neu || bewegt || lebt){ male(jetzt); neu = false; letztesBild = jetzt; }
  }
  vermessen();
  new ResizeObserver(vermessen).observe(canvas.parentElement);
  addEventListener("resize", vermessen);
  requestAnimationFrame(schleife);
  return {
    feuerwerk,
    aendere(d){ welt = d.welt ?? welt; himmelWahl = d.himmel ?? himmelWahl; vermessen(); }
  };
}
