// Was in einem Profil stehen darf. Alles andere wird abgelehnt oder weggelassen.
export const NAME_REGEL = /^[a-z0-9_-]{3,20}$/;
export const VERBOTENE_NAMEN = new Set(["api", "konto", "datenschutz", "impressum", "index", "admin", "login", "uhren",
  "modelle", "skin", "links", "profil", "seite", "static", "assets", "www", "test", "hilfe", "support", "danilo", "danilo888",
  "account", "privacy", "profile", "me", "register", "logout", "settings", "home", "about", "news", "help", "imprint", "terms",
  "models", "model", "bloecke", "schrift", "skinview3d", "sounds", "figuren", "film"]);
const UHREN = ["spieluhr", "klapptafel", "wanduhr", "lampen", "schild", "erfahrung", "schnellleiste"];
// Diese Uhren gibt es nicht mehr. Wer eine davon hatte, bekommt die Uhr aus dem Spiel
const ALTE_UHREN = ["wecker", "standuhr", "kaminuhr", "navy", "gold", "blush", "ocean", "roman", "nixie", "vfd", "led", "wort"];
const neueUhr = id => ALTE_UHREN.includes(id) ? "spieluhr" : id;
const WELTEN = ["wiese", "wueste", "schnee", "nether", "ende"], HIMMEL = ["auto", "morgen", "tag", "abend", "nacht", "farbe"];
const KNOEPFE = ["stein", "holz", "farbe"], GROESSEN = ["klein", "mittel", "gross"];
// Danilos Konto: Nur hier gibt es seine eigenen Modelle und die Admin-Seite
export const DANILO = "_danilo";
const DANILOS_MODELLE = ["anarchy", "xp", "briefkasten", "hut", "figur"];
const ICONS = ["link", "web", "youtube", "twitch", "instagram", "video", "chat", "github", "twitter", "reddit",
  "steam", "spotify", "minecraft", "musik", "email", "spiel", "herz", "shop"];
export const NEUES_PROFIL = {
  titel: "", bio: "", mc: "", cape: "", elytra: false, links: [],
  akzent: "#ffd66b", hintergrund: "#10141c", uhr: "", truthaehne: false,
  welt: "wiese", himmel: "auto", knoepfe: "stein", modelle: []
};
// Cape: nrc:<Hash> oder capes:<Hash>
const CAPE_REGEL = /^((nrc|laby):[0-9a-f]{32}|vanilla:[0-9a-f]{40,64}|capes:[0-9a-f]{40,128}|optifine:\w{1,16})$/;

export const text = (wert, laenge) => (typeof wert === "string" ? wert : "").replace(/[\u0000-\u0009\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, "").trim().slice(0, laenge).toWellFormed();
const farbe = wert => { if (!/^#[0-9a-f]{6}$/i.test(wert)) throw new Error("Eine Farbe ist ungültig."); return wert.toLowerCase(); };

const eins = (liste, wert, was) => { if (!liste.includes(wert)) throw new Error(was + " gibt es nicht. Lade die Seite neu."); return wert; };

// Welche Modelle auf dieser Seite stehen dürfen. eigene = Nummern der hochgeladenen Modelle dieses Kontos
export const erlaubteModelle = (name, eigene) => name === DANILO ? [...DANILOS_MODELLE, ...eigene] : eigene;

// Macht aus dem gespeicherten Text ein Profil. Alte Profile kennen welt, himmel und knoepfe noch nicht,
// ihre Modelle sind nur eine Liste von Kürzeln, und ihre Uhr gibt es vielleicht nicht mehr. In der Datenbank bleibt alles, wie es ist.
export function leseProfil(gespeichert, erlaubt){
  const p = JSON.parse(gespeichert);
  const modelle = p.modelle.map(m => typeof m === "string" ? { id: m, name: "", groesse: "mittel" } : m).filter(m => erlaubt.includes(m.id));
  return { welt: "wiese", himmel: p.hintergrund === NEUES_PROFIL.hintergrund ? "auto" : "farbe", knoepfe: "stein", ...p, uhr: neueUhr(p.uhr), modelle };
}

export function pruefeProfil(p, erlaubt){
  if (!p.welt) throw new Error("Die Seite wurde erneuert. Kopier dir, was du geändert hast, und lade sie dann neu.");      // kommt aus einem alten Tab
  const titel = text(p.titel, 40), mc = text(p.mc, 16), cape = text(p.cape, 140), uhr = neueUhr(text(p.uhr, 20));
  if (!titel) throw new Error("Gib bitte einen Anzeigenamen ein.");
  if (mc && !/^[A-Za-z0-9_]{1,16}$/.test(mc)) throw new Error("Der Minecraft-Name ist ungültig.");
  if (cape && !CAPE_REGEL.test(cape)) throw new Error("Das Cape ist ungültig.");
  if (uhr && !UHREN.includes(uhr)) throw new Error("Diese Uhr gibt es nicht.");
  if (!Array.isArray(p.links) || p.links.length > 20) throw new Error("Höchstens 20 Links sind möglich.");
  const links = p.links.map(l => {
    const name = text(l?.name, 40);
    let url;
    try { url = new URL(text(l?.url, 2000)); } catch { throw new Error(`Die Adresse von „${name || "Link"}“ ist ungültig.`); }
    if (!["https:", "http:", "mailto:"].includes(url.protocol)) throw new Error(`Die Adresse von „${name || "Link"}“ muss mit https:// beginnen.`);
    if (url.protocol === "mailto:" ? !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(url.pathname) : !/[^.]\.[^.]/.test(url.hostname))
      throw new Error(`Die Adresse von „${name || "Link"}“ ist unvollständig. Kopiere den ganzen Link, zum Beispiel https://www.tiktok.com/@name.`);
    url.username = url.password = "";        // https://youtube.com@boese.de sieht sonst aus wie YouTube
    if (url.href.length > 1000) throw new Error(`Die Adresse von „${name || "Link"}“ ist zu lang.`);
    if (!name) throw new Error("Jeder Link braucht einen Namen.");
    return { name, url: url.href, icon: ICONS.includes(l.icon) ? l.icon : "link" };
  });
  if (!Array.isArray(p.modelle) || p.modelle.length > 8) throw new Error("Höchstens 8 Modelle sind möglich.");
  // Hochgeladene Modelle, die es nicht mehr gibt (in einem anderen Tab gelöscht), fallen weg
  const modelle = p.modelle.filter(m => erlaubt.includes(m?.id) || !/^[0-9a-f]{32}$/.test(m?.id)).map(m => {
    if (!erlaubt.includes(m?.id)) throw new Error(DANILOS_MODELLE.includes(m?.id) ? "Dieses Modell gibt es nur auf Danilos Seite." : "Eins der Modelle gibt es nicht mehr. Lade die Seite neu.");
    return { id: m.id, name: text(m.name, 40), groesse: eins(GROESSEN, m.groesse, "Diese Größe") };
  });
  return {
    titel, bio: text(p.bio, 200), mc, cape, elytra: p.elytra === true, links,
    akzent: farbe(p.akzent), hintergrund: farbe(p.hintergrund), uhr, truthaehne: p.truthaehne === true,
    welt: eins(WELTEN, p.welt, "Diese Welt"), himmel: eins(HIMMEL, p.himmel, "Diesen Himmel"), knoepfe: eins(KNOEPFE, p.knoepfe, "Diesen Knopf-Stil"), modelle
  };
}
