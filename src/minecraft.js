// Skin und Capes zu einem Minecraft-Namen. Quellen:
//   playerdb.co / Mojang (Skin), capes.dev (Vanilla, LabyMod, OptiFine und andere), norisk.gg (NoRisk Client)
const KOPF = { "user-agent": "test.danilo888.de/1.0 (+https://test.danilo888.de)" };
const hole = (url, ms = 8000) => fetch(url, { headers: KOPF, signal: AbortSignal.timeout(ms) });
const STEVE = "1a4af718455d4aab528e7a61f86fa25e6a369d1768dcb13f7df319a713eb810b";      // für Accounts ohne eigenen Skin
const QUELLEN = { minecraft: "Vanilla", labymod: "LabyMod", optifine: "OptiFine", minecraftcapes: "MinecraftCapes", "5zig": "5zig",
  cloaksplus: "Cloaks+", skinmc: "SkinMC" };
// Das Standard-Cape von LabyMod: steht bei fast jedem im Verlauf, obwohl er es nie ausgesucht hat
const LABY_STANDARD = "e14937d0c4966ed35e07de780a1824a8279624ce9b386c57ac596c5ea96b5523ed380b6ae20bd96107afb33e80be43e427634475495ec73cee86026cc63b93d3";

async function profil(name){
  let eigenschaften, id, echterName;
  try {
    const a = await hole("https://playerdb.co/api/player/minecraft/" + name), d = await a.json();
    if (d.code === "minecraft.invalid_username") return null;
    const p = d.data.player;
    [id, echterName, eigenschaften] = [p.raw_id, p.username, p.properties];
    if (!Array.isArray(eigenschaften)) throw new Error("ohne Skin-Daten");
  } catch {                                   // Ersatzweg direkt über Mojang
    const a = await hole("https://api.mojang.com/users/profiles/minecraft/" + name);
    if (a.status === 404 || a.status === 204) return null;
    if (!a.ok) throw new Error("Mojang antwortet mit " + a.status);
    id = (await a.json()).id;
    const b = await hole("https://sessionserver.mojang.com/session/minecraft/profile/" + id);
    if (!b.ok) throw new Error("Mojang antwortet mit " + b.status);
    const p = await b.json();
    [echterName, eigenschaften] = [p.name, p.properties];
  }
  if (!/^[0-9a-f]{32}$/.test(id)) throw new Error("Unerwartete Antwort");
  const wert = eigenschaften.find(e => e.name === "textures")?.value;
  const skin = wert ? JSON.parse(atob(wert)).textures?.SKIN : null;
  const hash = skin?.url.match(/\/texture\/([0-9a-f]{40,64})$/)?.[1];
  return { name: echterName, id, skin: "skin/" + (hash || STEVE), schmal: skin?.metadata?.model === "slim" };
}

async function nrc(id){
  const mit = id.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
  const a = await hole(`https://api.norisk.gg/api/v1/cosmetics/user/${mit}/cape`);
  if (a.status === 404) return [];             // kein Cape oder kein NRC-Spieler
  if (!a.ok) throw new Error("NRC " + a.status);
  const hash = (await a.text()).trim().replaceAll('"', "");
  return /^[0-9a-f]{32}$/.test(hash) ? [{ id: "nrc:" + hash, quelle: "NoRisk Client", aktuell: true }] : [];
}
// Liefert { liste, fehlt }. Der Dienst ist manchmal langsam, deshalb zählt auch, was nur zur Hälfte ankommt.
async function capesDev(id){
  const teile = await Promise.allSettled(["load/" + id, `history/${id}/all?limit=500`].map(async weg => {
    const a = await hole("https://api.capes.dev/" + weg, 15000);
    if (!a.ok) throw new Error("capes.dev " + a.status);
    return a.json();
  }));
  const [jetzt, frueher] = teile.map(t => t.value);
  teile.forEach(t => t.reason && console.warn(String(t.reason)));
  const liste = [];
  const dazu = (c, aktuell) => {
    if (!c?.exists || !QUELLEN[c.type] || !/^[0-9a-f]{40,128}$/.test(c.imageHash || "") || c.imageExpired) return;
    if (!aktuell && c.imageHash === LABY_STANDARD) return;
    const kennung = "capes:" + c.imageHash, quelle = QUELLEN[c.type], schon = liste.find(x => x.id === kennung);
    if (!schon) liste.push({ id: kennung, quelle, aktuell });
    else if (aktuell && !schon.quelle.includes(quelle)) schon.quelle += " + " + quelle;     // gleiches Bild an zwei Stellen
  };
  Object.keys(QUELLEN).forEach(art => dazu(jetzt?.[art], true));
  (frueher?.history || []).forEach(c => dazu(c, false));
  return { liste, fehlt: [!jetzt && "Vanilla, LabyMod und OptiFine", !frueher && "frühere Capes"].filter(Boolean) };
}

const merkbar = (daten, sekunden) => Response.json(daten, { headers: { "cache-control": `public, max-age=${sekunden}` } });
// Skin und Capes getrennt: Der Skin ist schnell da, die Cape-Suche dauert manchmal ein paar Sekunden
export async function spieler(name){
  if (!/^[A-Za-z0-9_]{1,16}$/.test(name)) return null;
  const p = await profil(name);
  return p && merkbar(p, 600);
}
export async function capes(id){
  if (!/^[0-9a-f]{32}$/.test(id)) return null;
  const [eigene, andere] = await Promise.all([nrc(id).catch(e => { console.warn(String(e)); return null; }), capesDev(id)]);
  const liste = [...(eigene || []), ...andere.liste].sort((a, b) => b.aktuell - a.aktuell).slice(0, 40);
  const fehlt = [...(eigene ? [] : ["NoRisk Client"]), ...andere.fehlt];
  return merkbar({ capes: liste, fehlt }, fehlt.length ? 30 : 600);
}

const BILDER = [
  [/^skin\/([0-9a-f]{40,64})$/, h => "https://textures.minecraft.net/texture/" + h],
  [/^nrc\/([0-9a-f]{32})$/, h => `https://cdn.norisk.gg/capes/prod/${h}.png`],
  [/^capes\/([0-9a-f]{40,128})$/, h => `https://api.capes.dev/img/${h}?still`]
];
// Reicht nur Bilder von diesen drei Stellen weiter, und nur echte PNGs
export async function bild(weg){
  for (const [regel, adresse] of BILDER){
    const treffer = weg.match(regel);
    if (!treffer) continue;
    const a = await hole(adresse(treffer[1]));
    if (a.status === 404) return null;
    if (!a.ok) throw new Error(`Bild ${a.status}: ${weg.slice(0, 20)}`);      // der Browser versucht es dann noch einmal
    const daten = await a.arrayBuffer(), anfang = new Uint8Array(daten, 0, Math.min(8, daten.byteLength));
    if (daten.byteLength > 4e6 || anfang.join() !== "137,80,78,71,13,10,26,10") return null;
    return new Response(daten, { headers: { "content-type": "image/png", "cache-control": "public, max-age=604800, immutable", "x-content-type-options": "nosniff" } });
  }
  return null;
}
