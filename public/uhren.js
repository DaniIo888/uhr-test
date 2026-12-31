// Alle Uhren zur Auswahl. Herkunft und Lizenzen: siehe uhren/QUELLEN.md
import { createNixieRow } from "/uhren/nixie/index.js";
import { createSplitFlap, DRUM_DIGITS } from "/uhren/klapptafel/index.js";
import { createSevenSegment } from "/uhren/segment/index.js";

const buehne = document.getElementById("uhr"), wortuhr = document.getElementById("wortuhr");
const text = zeit => zeit.toTimeString().slice(0, 8);
const element = (art, klasse) => {
  const e = document.createElement(art); e.className = klasse; buehne.append(e); return e;
};

// Jede Bauanleitung liefert: stellen(zeit) und weg() zum Aufräumen
function analog(name){
  const box = element("div", "analog");
  let zeiger;
  fetch(`/uhren/analog/${name}.svg`).then(a => { if (!a.ok) throw new Error(a.status); return a.text(); }).then(svg => {
    box.innerHTML = svg;
    zeiger = ["hour", "minute", "second"].map(z => box.querySelector(`.${z}-hand`));
  }).catch(() => { box.textContent = "Diese Uhr lädt gerade nicht."; });
  return {
    stellen(zeit){
      if (!zeiger) return;
      const s = zeit.getSeconds() + zeit.getMilliseconds()/1000;
      const m = zeit.getMinutes() + s/60, h = zeit.getHours()%12 + m/60;
      [h*30, m*6, s*6].forEach((w, i) => zeiger[i].setAttribute("transform", `rotate(${w} 118 118)`));
    },
    weg(){}
  };
}
function nixie(){
  const u = createNixieRow(element("div", "nixie"), { value: text(new Date()), label: "Uhr" });
  return { stellen: zeit => u.setValue(text(zeit)), weg: () => u.dispose() };
}
function klapptafel(){
  const u = createSplitFlap(element("canvas", "klapptafel"), { cols: 8, rows: 1, charset: DRUM_DIGITS, shaded: true, label: "Uhr" });
  return { stellen: zeit => u.setText(text(zeit)), weg: () => u.dispose() };
}
function segment(style){
  const reihe = element("div", "segment");
  reihe.setAttribute("role", "img"); reihe.setAttribute("aria-label", "Uhr");
  const ziffern = [...text(new Date())].map(z => {
    const c = document.createElement("canvas");
    if (z === ":") c.className = "punkte";
    reihe.append(c);
    return createSevenSegment(c, { value: z, style });
  });
  return {
    stellen: zeit => [...text(zeit)].forEach((z, i) => ziffern[i].setValue(z)),
    weg: () => ziffern.forEach(z => z.dispose())
  };
}
function dreiD(name){
  const box = element("div", "dreid " + name);
  box.setAttribute("role", "img"); box.setAttribute("aria-label", "3D-Uhr");
  box.textContent = "Uhr wird geladen …";
  let uhr = null, beendet = false;
  import("/uhren/3d/uhr3d.js").then(m => m.lade3d(name)).then(u => {
    if (beendet) return u.weg();        // inzwischen wurde eine andere Uhr gewählt
    uhr = u; box.replaceChildren(u.canvas);
  }).catch(() => { box.textContent = "Dein Browser kann diese 3D-Uhr nicht anzeigen."; });
  return { stellen: zeit => uhr?.stellen(zeit), weg(){ beendet = true; uhr?.weg(); } };
}
function wort(){          // stellt sich selbst, wird hier nur ein- und ausgeblendet
  wortuhr.hidden = false;
  return { stellen(){}, weg(){ wortuhr.hidden = true; } };
}

const UHREN = {
  wecker:   ["Wecker 3D", () => dreiD("wecker")],
  standuhr: ["Standuhr 3D", () => dreiD("standuhr")],
  kaminuhr: ["Kaminuhr 3D", () => dreiD("kaminuhr")],
  navy:  ["Nachtblau", () => analog("navy")],
  gold:  ["Gold", () => analog("gold")],
  blush: ["Roségold", () => analog("blush")],
  ocean: ["Ozean", () => analog("ocean")],
  roman: ["Römisch", () => analog("roman")],
  nixie: ["Nixie-Röhren", nixie],
  klapptafel: ["Klapptafel", klapptafel],
  vfd:   ["Leuchtziffern", () => segment("vfd")],
  led:   ["Radiowecker", () => segment("led")],
  wort:  ["Wortuhr", wort]
};

// Zeigt eine Uhr und die Knöpfe zum Wechseln. beiWahl(id) wird aufgerufen, wenn der Besucher eine andere anklickt.
export function baueUhr(start, beiWahl = () => {}){
  const liste = document.getElementById("uhren"), datum = document.getElementById("datum");
  let aktiv = null, sekunde = null, sichtbar = true;
  function waehle(id){
    aktiv?.weg();
    buehne.replaceChildren(wortuhr);
    aktiv = UHREN[id][1](); sekunde = null;
    for (const b of liste.children) b.setAttribute("aria-pressed", b.dataset.id === id);
  }
  for (const [id, [name]] of Object.entries(UHREN)){
    const b = document.createElement("button");
    b.type = "button"; b.textContent = name; b.dataset.id = id;
    b.onclick = () => { waehle(id); beiWahl(id); };
    liste.append(b);
  }
  waehle(start);
  buehne.hidden = datum.hidden = false;
  new IntersectionObserver(e => { sichtbar = e.at(-1).isIntersecting; }).observe(buehne);
  function schleife(){
    requestAnimationFrame(schleife);
    if (!sichtbar) return;
    const zeit = new Date(), s = Math.floor(zeit / 1000);
    // Analoge Zeiger und 3D-Uhren laufen weich, alles andere ändert sich nur jede Sekunde
    if (s !== sekunde || buehne.querySelector(".analog,.dreid")) aktiv.stellen(zeit);
    if (s !== sekunde) datum.textContent =
      zeit.toLocaleDateString("de-DE", {weekday:"long", day:"numeric", month:"long", year:"numeric"});
    sekunde = s;
  }
  schleife();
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
