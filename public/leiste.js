// Die Hotbar unten am Bildschirm: Schwert (1), alles wieder heil (8), Orbital-Schlag (9), der Rest ist noch frei.
// Links daneben, wo im Spiel die zweite Hand ist, geht der Ton an und aus. Aussehen: leiste.css
import { bau } from "/blockwelt.js";
import { icon } from "/icons.js";
import { schwert, ruhig } from "/leben.js";
import { orbital, stelleHer, beschaedigt, laeuft } from "/kanone.js";
import { tonAn, schalteTon, erlaubeTon, ton } from "/sounds.js";

// bereit: wartet, bis man das Ziel sieht (nur auf der Startseite nötig)
export function baueLeiste(bereit = async () => {}){
  const leiste = bau("div"), schild = bau("span", "name"), wurzel = document.documentElement;
  leiste.id = "leiste"; leiste.dataset.fest = ""; leiste.setAttribute("role", "toolbar"); leiste.setAttribute("aria-label", "Hotbar");
  schild.setAttribute("aria-hidden", "true");
  let weg = 0;
  const sage = text => { schild.textContent = text; schild.classList.add("an"); clearTimeout(weg); weg = setTimeout(() => schild.classList.remove("an"), 1800); };
  const knopf = (nr, name, bild, tun) => {
    const b = bau("button", "fach", bild); b.type = "button"; b.setAttribute("aria-label", name); b.title = nr ? `${name} (Taste ${nr})` : name; b.onclick = tun;
    if (nr) b.append(bau("small", "", nr));
    return b;
  };
  const ding = nr => { const i = bau("i", "ding"); i.style.backgroundPositionX = nr * 10 + "%"; return i; };       // aus gegenstaende.png

  const schwertbild = () => bau("i", "ding schwertbild");

  // ---------- Schwert ----------
  const klinge = bau("div", "klinge", schwertbild()); klinge.setAttribute("aria-hidden", "true");
  const folge = e => { klinge.style.translate = `${e.clientX}px ${e.clientY}px`; };
  function ziehe(an){
    if (schwert.an === an) return;
    schwert.an = an; wurzel.classList.toggle("schwert", an); faecher[0].setAttribute("aria-pressed", an); klinge.classList.remove("da"); ton(an ? "schwert-raus" : "schwert-weg");
    if (an) sage("Schwert");
  }
  schwert.beiTod = orbital;                             // ein toter Truthahn wird gerächt
  schwert.hieb = e => {
    if (e.target instanceof Element && e.target.closest("a,button,input,select,label")) return;
    folge(e); klinge.classList.add("da"); ton("hieb");
    if (!ruhig.matches) klinge.firstChild.animate([{ rotate: "0deg" }, { rotate: "-75deg", offset: .35 }, { rotate: "0deg" }], { duration: 230 });
    if (e.pointerType === "touch") setTimeout(() => klinge.classList.remove("da"), 260);
  };
  addEventListener("pointermove", e => {
    if (!schwert.an || e.pointerType === "touch") return;
    folge(e); klinge.classList.toggle("da", !(e.target instanceof Element && e.target.closest("#leiste")));
  }, { passive: true });
  wurzel.addEventListener("pointerleave", () => klinge.classList.remove("da"));

  // ---------- Die beiden Knöpfe rechts ----------
  const blinke = b => { b.classList.remove("gewaehlt"); void b.offsetWidth; b.classList.add("gewaehlt"); setTimeout(() => b.classList.remove("gewaehlt"), 500); };
  let wartet = false;
  async function schlag(){
    blinke(faecher[8]); sage(laeuft() ? "Es kracht noch" : "Orbital-Schlag");
    if (wartet) return;
    wartet = true;
    try { await bereit(); orbital(); } catch (e){ console.warn(e); } finally { wartet = false; }
  }
  function heile(){ blinke(faecher[7]); sage("Alles wieder heil"); stelleHer(); }

  const tun = [() => ziehe(!schwert.an), , , , , , , heile, schlag];
  const faecher = Array.from({ length: 9 }, (_, i) => {
    if (i === 0) return knopf(1, "Schwert", schwertbild(), tun[0]);
    if (i === 7) return knopf(8, "Alles wieder heil machen", icon("zurueck"), heile);
    if (i === 8) return knopf(9, "Orbital-Schlag", ding(10), schlag);
    const leer = bau("span", "fach leer"); leer.setAttribute("aria-hidden", "true"); leer.onclick = () => ziehe(false);
    return leer;
  });
  faecher[0].setAttribute("aria-pressed", "false");
  addEventListener("keydown", e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || (e.target instanceof Element && e.target.closest("input,textarea,select,[contenteditable]"))) return;
    if (e.key === "Escape") return ziehe(false);
    if (!/^[1-9]$/.test(e.key) || document.documentElement.classList.contains("im-film")) return;      // im Film auf der Startseite ist die Leiste weg
    ton("fach"); (tun[e.key - 1] ?? (() => ziehe(false)))();
  });

  // ---------- Ton ----------
  const lauter = knopf(0, "Ton", "", () => { schalteTon(!tonAn()); zeigeTon(); sage(tonAn() ? "Ton an" : "Ton aus"); });
  lauter.classList.add("ton");
  function zeigeTon(){ lauter.replaceChildren(icon(tonAn() ? "tonAn" : "tonAus")); lauter.setAttribute("aria-pressed", tonAn()); lauter.title = tonAn() ? "Ton ausmachen" : "Ton anmachen"; }
  zeigeTon();

  leiste.append(schild, lauter, bau("div", "faecher", ...faecher)); leiste.addEventListener("click", () => ton("fach"));
  document.getElementById("xp").after(leiste); document.body.append(klinge); document.body.classList.add("mit-leiste");
  erlaubeTon();
  setInterval(() => faecher[7].classList.toggle("ruft", beschaedigt()), 500);      // leuchtet, solange etwas kaputt ist
}
