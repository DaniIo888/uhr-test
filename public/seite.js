// Baut die Profilseite auf: test.danilo888.de zeigt Danilos Seite, test.danilo888.de/<name> die von <name>
import { icon } from "/icons.js";
import { zeigeModelle } from "/modelle.js";
import { baueFigur, holeSpieler, holeCapes, zeigeCapes } from "/figur.js";

const HAUPTSEITE = "danilo888";
// Steht auf der Hauptseite, solange es dort noch kein Konto gibt
const VORLAGE = { titel: "Danilo888", bio: "", mc: "", cape: "", links: [], akzent: "#ffd66b", hintergrund: "#10141c",
  uhr: "navy", truthaehne: true, modelle: ["anarchy", "xp", "briefkasten", "hut"] };
const $ = id => document.getElementById(id);
const istStart = location.pathname === "/";
const name = istStart ? HAUPTSEITE : location.pathname.slice(1).toLowerCase();

function farben(p){
  const [r, g, b] = [1, 3, 5].map(i => parseInt(p.hintergrund.slice(i, i + 2), 16));
  const hell = (r * 299 + g * 587 + b * 114) / 1000 > 140, stil = document.documentElement.style;
  stil.setProperty("--grund", p.hintergrund); stil.setProperty("--akzent", p.akzent);
  stil.setProperty("--schrift", hell ? "#10141c" : "#e8edf5");
}
function links(liste){
  $("links").replaceChildren(...liste.map(l => {
    const a = document.createElement("a");
    a.href = l.url; a.target = "_blank"; a.rel = "noopener nofollow ugc";
    a.append(icon(l.icon), l.name);
    return a;
  }));
}

async function figur(p){
  const box = $("figur"), eigene = !p.mc && istStart;
  if (!p.mc && !eigene) return;
  box.hidden = false;
  if (eigene) return (await baueFigur(box)).skin({ datei: "/skin.png", schmal: true });
  const [f, daten] = await Promise.all([baueFigur(box), holeSpieler(p.mc)]);
  await f.skin(daten);
  let cape = p.cape, elytra = p.elytra;
  const zeige = async zeigen => {
    const id = cape;
    $("elytraKnopf").setAttribute("aria-pressed", elytra);
    const geht = await f.cape(id, elytra, zeigen).catch(e => { console.warn(e); return false; });
    if (id === cape) $("elytraKnopf").hidden = !geht;
  };
  $("figurKnoepfe").hidden = false;
  $("capeKnopf").prepend(icon("umhang"), " "); $("elytraKnopf").prepend(icon("fluegel"), " ");
  let geladen = false;
  $("capeKnopf").onclick = async () => {
    $("capes").hidden = !$("capes").hidden;
    $("capeKnopf").setAttribute("aria-expanded", !$("capes").hidden);
    if (geladen) return;
    geladen = true;
    $("capes").replaceChildren(Object.assign(document.createElement("p"), { className: "hinweis", textContent: "Sucht Capes …" }));
    zeigeCapes($("capes"), await holeCapes(daten.id), cape, id => { cape = id; zeige(true); });
  };
  $("elytraKnopf").onclick = () => { elytra = !elytra; zeige(true); };
  zeige(false);
}

async function start(){
  $("kontoKnopf").prepend(icon("konto"), " ");
  const antwort = await fetch("/api/profil/" + encodeURIComponent(name)).catch(() => null);
  let p = antwort?.ok ? (await antwort.json()).profil : null;
  if (!p && istStart) p = VORLAGE;
  if (!p){
    $("titel").textContent = antwort?.status === 404 ? "Diese Seite gibt es noch nicht" : "Die Seite lädt gerade nicht";
    if (antwort?.status === 404) links([{ name: "Eigene Seite erstellen", url: "/konto#neu", icon: "konto" }]);
    $("links").querySelector("a")?.removeAttribute("target");
    return;
  }
  document.title = p.titel; $("titel").textContent = p.titel;
  $("bio").textContent = p.bio; $("bio").hidden = !p.bio;
  farben(p); links(p.links); zeigeModelle(p.modelle);
  if (p.truthaehne) import("/truthaehne.js").then(m => m.zeigeTruthaehne());
  if (p.uhr) import("/uhren.js").then(m => m.starteUhr(p.uhr));
  figur(p).catch(e => { console.warn(e); if (!$("figur").querySelector("canvas") || $("figurKnoepfe").hidden) $("figur").hidden = true; });
}
start();
