// Was in einem Profil stehen darf. Alles andere wird abgelehnt oder weggelassen.
export const NAME_REGEL = /^[a-z0-9_-]{3,20}$/;
export const VERBOTENE_NAMEN = new Set(["api", "konto", "datenschutz", "impressum", "index", "admin", "login", "uhren",
  "modelle", "skin", "links", "profil", "seite", "static", "assets", "www", "test", "hilfe", "support", "danilo",
  "account", "privacy", "profile", "me", "register", "logout", "settings", "home", "about", "news", "help", "imprint", "terms"]);
export const UHREN = ["wecker", "standuhr", "kaminuhr", "navy", "gold", "blush", "ocean", "roman", "nixie", "klapptafel", "vfd", "led", "wort"];
export const MODELLE = ["anarchy", "xp", "briefkasten", "hut", "figur"];
export const ICONS = ["link", "web", "youtube", "twitch", "instagram", "video", "chat", "github", "twitter", "reddit",
  "steam", "spotify", "minecraft", "musik", "email", "spiel", "herz", "shop"];
export const NEUES_PROFIL = {
  titel: "", bio: "", mc: "", cape: "", elytra: false, links: [],
  akzent: "#ffd66b", hintergrund: "#10141c", uhr: "", truthaehne: false, modelle: ["anarchy", "xp", "briefkasten", "hut"]
};
// Cape: nrc:<Hash> oder capes:<Hash>
export const CAPE_REGEL = /^(nrc:[0-9a-f]{32}|capes:[0-9a-f]{40,128})$/;

const text = (wert, laenge) => (typeof wert === "string" ? wert : "").replace(/[\u0000-\u0009\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, "").trim().slice(0, laenge).toWellFormed();
const farbe = wert => { if (!/^#[0-9a-f]{6}$/i.test(wert)) throw new Error("Eine Farbe ist ungültig."); return wert.toLowerCase(); };

export function pruefeProfil(p){
  const titel = text(p.titel, 40), mc = text(p.mc, 16), cape = text(p.cape, 140), uhr = text(p.uhr, 20);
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
    if (url.href.length > 1000) throw new Error(`Die Adresse von „${name || "Link"}“ ist zu lang.`);
    if (!name) throw new Error("Jeder Link braucht einen Namen.");
    return { name, url: url.href, icon: ICONS.includes(l.icon) ? l.icon : "link" };
  });
  return {
    titel, bio: text(p.bio, 200), mc, cape, elytra: p.elytra === true, links,
    akzent: farbe(p.akzent), hintergrund: farbe(p.hintergrund), uhr, truthaehne: p.truthaehne === true,
    modelle: MODELLE.filter(m => Array.isArray(p.modelle) && p.modelle.includes(m))
  };
}
