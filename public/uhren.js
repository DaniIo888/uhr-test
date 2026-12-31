// Alle Uhren zur Auswahl, Pixel für Pixel auf ein kleines Bild gemalt. Herkunft der Bilder: siehe uhren/QUELLEN.md
const ZIFFERN = ["0111010001100111010111001100010111000000", "0010001100001000010000100001001111100000", "0111010001000010011001000100011111100000", "0111010001000010011000001100010111000000",
  "0001100101010011000111111000010000100000", "1111110000111100000100001100010111000000", "0011001000100001111010001100010111000000", "1111110001000010001000100001000010000000",
  "0111010001100010111010001100010111000000", "0111010001100010111100001000100110000000"];
const KLEIN = ["111101101101111", "010110010010111", "111001111100111", "111001111001111", "101101111001001", "111100111001111", "111100111101111", "111001001001001", "111101111101111", "111101111001111"];
const zwei = n => String(n).padStart(2, "0");
const uhrzeit = z => zwei(z.getHours()) + ":" + zwei(z.getMinutes());

const buehne = document.getElementById("uhr");
const bilder = new Image(); bilder.src = "/uhren/uhren.png";          // 64 Uhren, darunter Bretter, Goldbarren, Redstone
const teil = (c, x, y, b, h, zx, zy) => c.drawImage(bilder, x, y, b, h, zx, zy, b, h);
// Die Uhr aus dem Spiel: mittags ist die Sonne oben, um Mitternacht der Mond
const spieluhr = (c, zeit, x, y) => {
  const n = (Math.round((zeit.getHours() + zeit.getMinutes() / 60) / 24 * 64) + 32) % 64;
  teil(c, n % 8 * 16, (n >> 3) * 16, 16, 16, x, y);
};
const kasten = (c, farbe, x, y, b, h) => { c.fillStyle = farbe; c.fillRect(x, y, b, h); };
function bretter(c, x, y, b, h){
  c.save(); c.beginPath(); c.rect(x, y, b, h); c.clip();
  for (let i = 0; i < b; i += 16) for (let j = 0; j < h; j += 16) teil(c, 0, 128, 16, 16, x + i, y + j);
  c.restore();
}
// Schreibt Ziffern und Doppelpunkte, 5x7 Pixel groß
const breite = text => [...text].reduce((b, z) => b + (z === ":" ? 2 : 6), -1);
function schreibe(c, text, x, y, farbe){
  c.fillStyle = farbe;
  for (const z of text){
    if (z === ":"){ c.fillRect(x, y + 2, 1, 1); c.fillRect(x, y + 5, 1, 1); x += 2; continue; }
    [...ZIFFERN[z]].forEach((p, i) => p === "1" && c.fillRect(x + i % 5, y + (i / 5 | 0), 1, 1));
    x += 6;
  }
}
const umrandet = (c, text, x, y, farbe) => {
  for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) schreibe(c, text, x + i, y + j, "#0c0d12");
  schreibe(c, text, x, y, farbe);
};

function klapptafel(){
  let vorher = "", jetzt = "", seit = 0;
  const platte = (c, z, x, y) => {
    kasten(c, "#0c0d12", x, y, 9, 13); kasten(c, "#363b4b", x, y, 9, 12); kasten(c, "#454b5e", x, y, 9, 1); kasten(c, "#2b2f3d", x, y + 6, 9, 6);
    if (z) schreibe(c, z, x + 2, y + 3, "#f2f4f8");
    kasten(c, "#0c0d1280", x, y + 6, 9, 1);
  };
  return (c, zeit, ruhig) => {
    const text = uhrzeit(zeit) + ":" + zwei(zeit.getSeconds());
    if (text !== jetzt){ vorher = jetzt; jetzt = text; seit = performance.now(); }
    const schritt = ruhig || !vorher ? 4 : Math.min(4, (performance.now() - seit) / 60 | 0);
    kasten(c, "#0c0d12", 0, 0, 75, 23); bretter(c, 1, 1, 73, 21); kasten(c, "#ffffff30", 1, 1, 73, 1); kasten(c, "#00000059", 1, 21, 73, 1);
    kasten(c, "#0c0d12", 3, 4, 69, 15);
    let x = 4;
    [...text].forEach((z, i) => {
      if (z === ":"){ kasten(c, "#ffd66b", x + 1, 9, 1, 1); kasten(c, "#ffd66b", x + 1, 13, 1, 1); x += 4; return; }
      platte(c, z, x, 5);
      if (schritt < 4 && vorher[i] !== z){                 // die obere Hälfte klappt nach unten
        const halb = (oben, was) => { c.save(); c.beginPath(); c.rect(x, oben ? 5 : 11, 9, oben ? 6 : 7); c.clip(); platte(c, was, x, 5); c.restore(); };
        halb(false, vorher[i]);
        if (schritt < 2){ halb(true, z); kasten(c, "#5a6178", x, 5 + schritt * 3, 9, 6 - schritt * 3); }
        else kasten(c, "#5a6178", x, 11, 9, (schritt - 1) * 3);
      }
      x += 10;
    });
    return schritt < 4;
  };
}
function wanduhr(c, zeit){
  const M = 16, kreis = (r, malen) => { c.save(); c.beginPath(); for (let y = 0; y < 33; y++) for (let x = 0; x < 33; x++) if ((x - M) ** 2 + (y - M) ** 2 <= r * r) c.rect(x, y, 1, 1); c.clip(); malen(); c.restore(); };
  kreis(16.4, () => kasten(c, "#0c0d12", 0, 0, 33, 33));
  kreis(15.4, () => { bretter(c, 0, 0, 33, 33); });
  kreis(12.4, () => kasten(c, "#0c0d12", 0, 0, 33, 33));
  kreis(11.4, () => { kasten(c, "#e6dcc3", 0, 0, 33, 33); kasten(c, "#cfc3a5", 0, 22, 33, 11); });
  const punkt = (w, r) => [Math.round(M + Math.sin(w * Math.PI / 6) * r), Math.round(M - Math.cos(w * Math.PI / 6) * r)];
  for (let i = 0; i < 12; i++) kasten(c, i % 3 ? "#8b7f66" : "#0c0d12", ...punkt(i, 10), 1, 1);
  const zeiger = (w, laenge, farbe) => { for (let r = 0; r <= laenge; r += .5) kasten(c, farbe, ...punkt(w, r), 1, 1); };
  const s = zeit.getSeconds(), m = zeit.getMinutes(), h = zeit.getHours() % 12 + m / 60;
  zeiger(s / 5, 9, "#d23a2e"); zeiger(m / 5, 8, "#4a4f60"); zeiger(h, 5, "#0c0d12");
  kasten(c, "#ffd66b", M, M, 1, 1);
}
function lampen(c, zeit){
  kasten(c, "#0c0d12", 0, 0, 96, 36);
  const an = new Set(); let x = 1;
  for (const z of uhrzeit(zeit)){
    if (z === ":"){ if (zeit.getSeconds() % 2 === 0) an.add(x + ",2").add(x + ",4"); x += 2; continue; }
    [...KLEIN[z]].forEach((p, i) => p === "1" && an.add(x + i % 3 + "," + (1 + (i / 3 | 0))));
    x += 4;
  }
  for (let y = 0; y < 7; y++) for (let i = 0; i < 19; i++){
    const lampe = an.has(i + "," + y) ? ["#e8842c", "#ffc65c", "#fff0b8"] : ["#2e1c16", "#46291d", "#5a3526"];
    lampe.forEach((farbe, k) => kasten(c, farbe, 1 + i * 5 + (k + 1 >> 1), 1 + y * 5 + (k + 1 >> 1), [4, 2, 1][k], [4, 2, 1][k]));
  }
}
function schild(c, zeit){
  const text = uhrzeit(zeit);
  for (const x of [6, 33]) for (let y = 0; y < 6; y++) kasten(c, y % 2 ? "#4b5165" : "#8a91a6", x, y, 1, 1);       // Kette
  kasten(c, "#0c0d12", 0, 6, 40, 19); bretter(c, 1, 7, 38, 17); kasten(c, "#ffdca038", 1, 7, 38, 17); kasten(c, "#ffffff30", 1, 7, 38, 1); kasten(c, "#00000059", 1, 23, 38, 1);
  schreibe(c, text, Math.round((40 - breite(text)) / 2), 12, "#1a1206");
}
function erfahrung(c, zeit){
  const text = uhrzeit(zeit), s = zeit.getSeconds();
  umrandet(c, text, Math.round((62 - breite(text)) / 2), 1, "#80ff20");
  kasten(c, "#0c0d12", 0, 10, 62, 7); kasten(c, "#2b3a1a", 1, 11, 60, 5); kasten(c, "#3d5226", 1, 11, 60, 1);
  kasten(c, "#8fe03c", 1, 11, s + 1, 5); kasten(c, "#c8ff8a", 1, 11, s + 1, 1); kasten(c, "#5d9a24", 1, 15, s + 1, 1);
  for (let i = 1; i < 12; i++) kasten(c, "#0c0d1280", i * 5, 11, 1, 5);
}
function schnellleiste(c, zeit){
  kasten(c, "#0c0d12", 1, 1, 62, 22);
  [zeit.getHours(), zeit.getMinutes(), zeit.getSeconds()].forEach((zahl, i) => {
    const x = 2 + i * 20;
    kasten(c, "#c6c9d4", x, 2, 20, 20); kasten(c, "#4b5165", x + 1, 3, 19, 19); kasten(c, "#767c90", x + 1, 3, 18, 18);
    if (i) teil(c, i * 16, 128, 16, 16, x + 2, 4); else spieluhr(c, zeit, x + 2, 4);
  });
  for (const [b, f] of [[0, "#0c0d12"], [1, "#fff"]]){ const x = 40 + b, g = 24 - b * 2; kasten(c, f, x, b, g, 1); kasten(c, f, x, b + g - 1, g, 1); kasten(c, f, x, b, 1, g); kasten(c, f, x + g - 1, b, 1, g); }
  [zeit.getHours(), zeit.getMinutes(), zeit.getSeconds()].forEach((zahl, i) => umrandet(c, zwei(zahl), 8 + i * 20, 13, "#fff"));
}

// Name, Breite und Höhe in Pixeln, Malfunktion
export const UHREN = {
  spieluhr: ["Uhr aus dem Spiel", 16, 16, (c, zeit) => spieluhr(c, zeit, 0, 0)],
  klapptafel: ["Klapptafel", 75, 23, klapptafel()],
  wanduhr: ["Wanduhr", 33, 33, wanduhr],
  lampen: ["Redstone-Lampen", 96, 36, lampen],
  schild: ["Holzschild", 40, 25, schild],
  erfahrung: ["XP-Leiste", 62, 17, erfahrung],
  schnellleiste: ["Schnellleiste", 64, 24, schnellleiste]
};

// Zeigt eine Uhr und die Knöpfe zum Wechseln. beiWahl(id) wird aufgerufen, wenn der Besucher eine andere anklickt.
export function baueUhr(start, beiWahl = () => {}){
  const liste = document.getElementById("uhren"), datum = document.getElementById("datum");
  const bild = document.createElement("canvas"), c = bild.getContext("2d"), ruhig = matchMedia("(prefers-reduced-motion:reduce)");
  let aktiv = null, sekunde = null, minute = null, sichtbar = true, bewegt = false;
  bild.setAttribute("role", "img"); buehne.append(bild);
  // Jeder Pixel der Uhr wird gleich groß, sonst sieht sie schief aus
  function passe(){
    const [, b, h] = aktiv, d = devicePixelRatio || 1;
    const mal = Math.max(1, Math.floor(Math.min(Math.min(buehne.clientWidth - 12, 440) / b, buehne.clientHeight / h) * d)) / d;
    bild.style.width = b * mal + "px"; bild.style.height = h * mal + "px";
  }
  function waehle(id){
    aktiv = UHREN[id]; sekunde = minute = null;
    bild.width = aktiv[1]; bild.height = aktiv[2]; passe();
    for (const b of liste.children) b.setAttribute("aria-pressed", b.dataset.id === id);
  }
  for (const [id, [name]] of Object.entries(UHREN)){
    const b = document.createElement("button");
    b.type = "button"; b.textContent = name; b.dataset.id = id;
    b.onclick = () => { waehle(id); beiWahl(id); };
    liste.append(b);
  }
  buehne.hidden = datum.hidden = false;
  waehle(Object.hasOwn(UHREN, start) ? start : "spieluhr");
  new ResizeObserver(passe).observe(buehne);
  new IntersectionObserver(e => { sichtbar = e.at(-1).isIntersecting; }).observe(buehne);
  function schleife(){
    requestAnimationFrame(schleife);
    if (!sichtbar || !bilder.complete) return;
    const zeit = new Date(), s = Math.floor(zeit / 1000), m = Math.floor(s / 60);
    if (s === sekunde && !bewegt) return;
    c.clearRect(0, 0, bild.width, bild.height);
    bewegt = aktiv[3](c, zeit, ruhig.matches) === true;
    if (m !== minute){
      bild.setAttribute("aria-label", "Es ist " + uhrzeit(zeit) + " Uhr");
      datum.textContent = zeit.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    }
    sekunde = s; minute = m;
  }
  bilder.decode().catch(e => console.warn(e)).then(schleife);
}

// Für die Profilseite. start: die Uhr, die im Profil eingestellt ist
export function starteUhr(start){
  // Auswahl merken, bis im Profil eine andere Uhr eingestellt wird
  // (falls der Browser das Speichern blockiert, geht die Seite trotzdem)
  const merker = "uhr:" + location.pathname;
  let auswahl = null;
  try {
    const [vorher, id] = (localStorage.getItem(merker) || "").split(":");
    if (vorher === start) auswahl = id; else localStorage.removeItem(merker);
  } catch {}
  if (!Object.hasOwn(UHREN, auswahl)) auswahl = start;

  baueUhr(auswahl, id => { try { localStorage.setItem(merker, start + ":" + id); } catch {} });

  const menu = document.getElementById("uhrMenu"), knopf = document.getElementById("uhrKnopf");
  function schalte(auf){
    menu.hidden = !auf; knopf.setAttribute("aria-expanded", auf);
    if (!auf) return;
    menu.querySelector("[aria-pressed=true]").focus({ preventScroll: true });
    // Das Menü liegt unten am Bildschirm. Die Uhr so weit schieben, dass sie darüber zu sehen ist.
    const u = buehne.getBoundingClientRect(), unten = document.getElementById("datum").getBoundingClientRect().bottom - menu.getBoundingClientRect().top + 12;
    if (unten > 0 || u.top < 0) scrollBy(0, u.top < 0 ? u.top - 12 : Math.min(unten, u.top));
  }
  knopf.onclick = () => schalte(menu.hidden);
  document.getElementById("uhrZu").onclick = () => { schalte(false); knopf.focus({ preventScroll: true }); };
  addEventListener("keydown", e => { if (e.key === "Escape" && !menu.hidden){ schalte(false); knopf.focus({ preventScroll: true }); } });
  menu.addEventListener("focusout", e => { if (e.relatedTarget && !e.relatedTarget.closest("#uhrMenu,#uhrKnopf")) schalte(false); });      // sonst verdeckt es, wo man ist
  addEventListener("click", e => { if (!menu.hidden && !e.target.closest("#uhrMenu,#uhrKnopf")) schalte(false); });
}
