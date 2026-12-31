// Skin und Capes zu einem Minecraft-Namen. Quellen:
//   playerdb.co / Mojang (Skin und das getragene Vanilla-Cape), laby.net (alle früheren Vanilla-Capes), optifine.net,
//   norisk.gg (NoRisk Client), capes.dev (LabyMod und andere, dazu Ersatz für Laby.net und OptiFine)
// Lunar, Feather und Badlion geben ihre Capes nur an den eigenen Client heraus, eine öffentliche Abfrage gibt es nicht.
const KOPF = { "user-agent": "test.danilo888.de/1.0 (+https://test.danilo888.de)" };
const hole = (url, ms = 8000) => fetch(url, { headers: KOPF, signal: AbortSignal.timeout(ms) });
const STEVE = "1a4af718455d4aab528e7a61f86fa25e6a369d1768dcb13f7df319a713eb810b";      // für Accounts ohne eigenen Skin
const QUELLEN = { minecraft: "Vanilla", labymod: "LabyMod", optifine: "OptiFine", minecraftcapes: "MinecraftCapes", "5zig": "5zig",
  cloaksplus: "Cloaks+", skinmc: "SkinMC" };
// Das Standard-Cape von LabyMod: steht bei fast jedem im Verlauf, obwohl er es nie ausgesucht hat
const LABY_STANDARD = "e14937d0c4966ed35e07de780a1824a8279624ce9b386c57ac596c5ea96b5523ed380b6ae20bd96107afb33e80be43e427634475495ec73cee86026cc63b93d3";

const mitStrichen = id => id.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");

// name: Minecraft-Name oder Spieler-ID (32 Zeichen, so lang ist kein Name)
async function profil(name){
  let eigenschaften, id, echterName;
  try {
    const a = await hole("https://playerdb.co/api/player/minecraft/" + name), d = await a.json();
    if (d.code === "minecraft.invalid_username") return null;
    const p = d.data.player;
    [id, echterName, eigenschaften] = [p.raw_id, p.username, p.properties];
    if (!Array.isArray(eigenschaften)) throw new Error("ohne Skin-Daten");
  } catch {                                   // Ersatzweg direkt über Mojang
    if (name.length === 32) id = name;
    else {
      const a = await hole("https://api.mojang.com/users/profiles/minecraft/" + name);
      if (a.status === 404 || a.status === 204) return null;
      if (!a.ok) throw new Error("Mojang antwortet mit " + a.status);
      id = (await a.json()).id;
    }
    const b = await hole("https://sessionserver.mojang.com/session/minecraft/profile/" + id);
    if (!b.ok) throw new Error("Mojang antwortet mit " + b.status);
    const p = await b.json();
    [echterName, eigenschaften] = [p.name, p.properties];
  }
  if (!/^[0-9a-f]{32}$/.test(id)) throw new Error("Unerwartete Antwort");
  const wert = eigenschaften.find(e => e.name === "textures")?.value;
  const { SKIN: skin, CAPE: cape } = (wert && JSON.parse(atob(wert)).textures) || {};
  const hash = t => t?.url.match(/\/texture\/([0-9a-f]{40,64})$/)?.[1];
  return { name: echterName, id, skin: "skin/" + (hash(skin) || STEVE), schmal: skin?.metadata?.model === "slim", cape: hash(cape) };
}

async function nrc(id){
  const a = await hole(`https://api.norisk.gg/api/v1/cosmetics/user/${mitStrichen(id)}/cape`);
  if (a.status === 404) return [];             // kein Cape oder kein NRC-Spieler
  if (!a.ok) throw new Error("NRC " + a.status);
  const hash = (await a.text()).trim().replaceAll('"', "");
  return /^[0-9a-f]{32}$/.test(hash) ? [{ id: "nrc:" + hash, quelle: "NoRisk Client", aktuell: true }] : [];
}
// Alle Vanilla-Capes, die der Spieler je getragen hat, das neueste zuerst
async function laby(id){
  const a = await hole(`https://laby.net/api/user/${mitStrichen(id)}/get-textures`);
  if (a.status === 404) return [];
  if (!a.ok) throw new Error("Laby.net " + a.status);
  return ((await a.json()).CAPE || []).filter(c => c.type === "CAPE" && /^[0-9a-f]{32}$/.test(c.image_hash))
    .map(c => ({ id: "laby:" + c.image_hash, quelle: "Vanilla", aktuell: !!c.active, datei: c.file_hash }));
}
// Was der Spieler gerade trägt, weiß Mojang am besten. Laby.net nennt zu jedem Bild die MD5-Summe der Datei, daran erkennt man es wieder.
async function vanilla(id, wer){
  const [liste, spieler] = await Promise.all([laby(id), wer.catch(() => null)]);
  if (!spieler) return liste;
  let datei;
  if (spieler.cape) try {
    const a = await hole("https://textures.minecraft.net/texture/" + spieler.cape);
    if (!a.ok) throw new Error("Mojang-Bild " + a.status);
    datei = [...new Uint8Array(await crypto.subtle.digest("MD5", await a.arrayBuffer()))].map(b => b.toString(16).padStart(2, "0")).join("");
  } catch (e){ console.warn(String(e)); return liste; }
  for (const c of liste) c.aktuell = c.datei === datei;
  if (datei && !liste.some(c => c.aktuell)) liste.unshift({ id: "vanilla:" + spieler.cape, quelle: "Vanilla", aktuell: true });     // ganz neu, Laby.net kennt es noch nicht
  return liste;
}
// OptiFine kennt nur Namen (Groß- und Kleinschreibung zählt) und hat kein https
const optifineBild = name => `http://s.optifine.net/capes/${name}.png`;
async function optifine(wer){
  const { name } = await wer;
  if (!/^\w{1,16}$/.test(name)) return [];
  const a = await hole(optifineBild(name));
  await a.body?.cancel();
  if (a.status === 404) return [];
  if (!a.ok) throw new Error("OptiFine " + a.status);
  return [{ id: "optifine:" + name, quelle: "OptiFine", aktuell: true }];
}
// Liefert { liste, jetzt, frueher }. ohne: Arten, die schon direkt gefunden wurden.
// Der Dienst ist manchmal langsam, deshalb zählt auch, was nur zur Hälfte ankommt.
async function capesDev(id, ohne){
  const teile = await Promise.allSettled(["load/" + id, `history/${id}/all?limit=500`].map(async weg => {
    const a = await hole("https://api.capes.dev/" + weg, 15000);
    if (!a.ok) throw new Error("capes.dev " + a.status);
    return a.json();
  }));
  const [jetzt, frueher] = teile.map(t => t.value);
  teile.forEach(t => t.reason && console.warn(String(t.reason)));
  const liste = [], schon = await ohne, doppelt = schon.includes("optifine") && jetzt?.optifine?.imageHash;      // steht im Verlauf noch einmal
  const dazu = (c, aktuell) => {
    if (!c?.exists || (schon.includes(c.type) && (aktuell || c.type === "minecraft")) || c.imageHash === doppelt || !QUELLEN[c.type] || !/^[0-9a-f]{40,128}$/.test(c.imageHash || "") || c.imageExpired) return;
    if (!aktuell && c.imageHash === LABY_STANDARD) return;
    const kennung = "capes:" + c.imageHash, quelle = QUELLEN[c.type], gleich = liste.find(x => x.id === kennung);
    if (!gleich) liste.push({ id: kennung, quelle, aktuell });
    else if (aktuell && !gleich.quelle.includes(quelle)) gleich.quelle += " + " + quelle;     // gleiches Bild an zwei Stellen
  };
  Object.keys(QUELLEN).forEach(art => dazu(jetzt?.[art], true));
  (frueher?.history || []).forEach(c => dazu(c, false));
  return { liste, jetzt: !!jetzt, frueher: !!frueher };
}

const merkbar = (daten, sekunden) => Response.json(daten, { headers: { "cache-control": `public, max-age=${sekunden}` } });
// Skin und Capes getrennt: Der Skin ist schnell da, die Cape-Suche dauert manchmal ein paar Sekunden
export async function spieler(name){
  if (!/^[A-Za-z0-9_]{1,16}$/.test(name)) return null;
  const p = await profil(name);
  if (!p) return null;
  const { cape, ...rest } = p;
  return merkbar(rest, 600);
}
export async function capes(id){
  if (!/^[0-9a-f]{32}$/.test(id)) return null;
  const wer = profil(id).then(p => p || Promise.reject(new Error("Spieler unbekannt")));
  const oderNull = p => p.catch(e => { console.warn(String(e)); return null; });
  const direkt = [nrc(id), vanilla(id, wer), optifine(wer)].map(oderNull);
  const ohne = Promise.all(direkt).then(([, v, o]) => [v && "minecraft", o && "optifine"].filter(Boolean));
  const [eigene, echte, vonOptifine, andere] = await Promise.all([...direkt, capesDev(id, ohne)]);
  const liste = [...(eigene || []), ...(echte || []), ...(vonOptifine || []), ...andere.liste]
    .sort((a, b) => b.aktuell - a.aktuell).slice(0, 60).map(({ id, quelle, aktuell }) => ({ id, quelle, aktuell }));
  // Laby.net antwortet fremden Servern nur mit Freigabe. Ohne sie springt capes.dev ein, das ist keine Meldung wert.
  const fehlt = [!eigene && "NoRisk Client", !vonOptifine && !andere.jetzt && "OptiFine",
    !andere.jetzt && "LabyMod", !andere.frueher && "frühere Capes"].filter(Boolean);
  return merkbar({ capes: liste, fehlt }, fehlt.length ? 30 : 600);
}

const BILDER = [
  [/^skin\/([0-9a-f]{40,64})$/, h => "https://textures.minecraft.net/texture/" + h],
  [/^vanilla\/([0-9a-f]{40,64})$/, h => "https://textures.minecraft.net/texture/" + h],
  [/^laby\/([0-9a-f]{32})$/, h => `https://laby.net/texture/${h}.png`],
  [/^optifine\/(\w{1,16})$/, optifineBild, 3600],                         // hier kann sich das Bild ändern
  [/^nrc\/([0-9a-f]{32})$/, h => `https://cdn.norisk.gg/capes/prod/${h}.png`],
  [/^capes\/([0-9a-f]{40,128})$/, h => `https://api.capes.dev/img/${h}?still`]
];
// Reicht nur Bilder von diesen Stellen weiter, und nur echte PNGs
export async function bild(weg){
  for (const [regel, adresse, sekunden] of BILDER){
    const treffer = weg.match(regel);
    if (!treffer) continue;
    const a = await hole(adresse(treffer[1]));
    if (a.status === 404) return null;
    if (!a.ok) throw new Error(`Bild ${a.status}: ${weg.slice(0, 20)}`);      // der Browser versucht es dann noch einmal
    const daten = await a.arrayBuffer(), anfang = new Uint8Array(daten, 0, Math.min(8, daten.byteLength));
    if (daten.byteLength > 4e6 || anfang.join() !== "137,80,78,71,13,10,26,10") return null;
    return new Response(daten, { headers: { "content-type": "image/png", "cache-control": sekunden ? "public, max-age=" + sekunden : "public, max-age=604800, immutable", "x-content-type-options": "nosniff" } });
  }
  return null;
}
