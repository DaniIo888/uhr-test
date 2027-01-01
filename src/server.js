// Server der Seite: Konten, Profile und die Seiten unter test.danilo888.de/<name>.
// Die Seiten kommen fertig ausgefüllt beim Besucher an. Die Startseite selbst (public/index.html) kommt ohne diesen Server aus.
import { pruefeProfil, leseProfil, erlaubteModelle, text, NEUES_PROFIL, NAME_REGEL, VERBOTENE_NAMEN, DANILO } from "./profil.js";
import { schlimm } from "./woerter.js";
import { pruefeModell, MODELL_GROESSE } from "./modelle.js";
import { spieler, capes, bild } from "./minecraft.js";
import { kontoSeite } from "./konto-seite.js";
import { nutzerSeite, keineSeite } from "./nutzer-seite.js";
import { fuelle } from "./html.js";
import { Fehler } from "./fehler.js";
import { ADMIN } from "./admin.js";
import * as zweifaktor from "./zweifaktor.js";

const SITZUNG_TAGE = 30;
const COOKIE = "__Host-sitzung";
const KONTEN_JE_TAG = 10, UPLOADS_JE_TAG = 30;          // je Anschluss, damit niemand allein den Platz für alle verbraucht
const MODELLE_JE_KONTO = 6, MODELLE_ALLE = 300e6;      // Bytes für alle Modelle zusammen, die Datenbank fasst 500 MB

const json = (daten, status = 200, kopf = {}) =>
  Response.json(daten, { status, headers: { "cache-control": "no-store", ...kopf } });

// ---------- Hilfen ----------
const hex = puffer => [...new Uint8Array(puffer)].map(b => b.toString(16).padStart(2, "0")).join("");
const sha256 = async text => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
const zufall = (bytes = 32) => hex(crypto.getRandomValues(new Uint8Array(bytes)));
function gleich(a, b){
  const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b);
  return x.length === y.length && crypto.subtle.timingSafeEqual(x, y);
}
// Bei IPv6 hat ein Anschluss sehr viele Adressen, deshalb zählt dort nur der vordere Teil (/64)
function netz(ip){
  if (!ip.includes(":")) return ip;
  const [vorn, hinten] = ip.split("::").map(t => t.split(":").filter(Boolean));
  const teile = hinten ? [...vorn, ...Array(Math.max(0, 8 - vorn.length - hinten.length)).fill("0"), ...hinten] : vorn;
  return teile.slice(0, 4).map(t => parseInt(t, 16)).join(":");
}
async function bremse(limit, request, art){
  if (!(await limit.limit({ key: art + ":" + netz(request.headers.get("cf-connecting-ip") || "lokal") })).success) throw new Fehler(429, "Zu viele Versuche. Warte bitte eine Minute.");
}
// Zählt je Anschluss und Tag (UTC). Die Internet-Adresse steht nie in der Datenbank, nur ein Prüfwert mit einem Zufallswert, der jeden Tag neu ist.
// Gibt eine Funktion zurück, die das Mitzählen zurücknimmt, wenn danach doch nichts gespeichert wurde.
async function tagesgrenze(env, request, art, grenze){
  const tag = Math.floor(Date.now() / 864e5);
  try {
    const [,,, { results: [{ salz }] }] = await env.DB.batch([
      env.DB.prepare("DELETE FROM tageslimit WHERE tag < ?").bind(tag),
      env.DB.prepare("DELETE FROM tagessalz WHERE tag < ?").bind(tag),
      env.DB.prepare("INSERT INTO tagessalz (tag, salz) VALUES (?, ?) ON CONFLICT DO NOTHING").bind(tag, zufall()),
      env.DB.prepare("SELECT salz FROM tagessalz WHERE tag = ?").bind(tag)
    ]);
    const wer = await sha256(salz + art + ":" + netz(request.headers.get("cf-connecting-ip") || "lokal"));
    // Prüfen und zählen in einem Befehl, damit gleichzeitige Anfragen die Grenze nicht umgehen
    const { meta } = await env.DB.prepare("INSERT INTO tageslimit (wer, tag, anzahl) VALUES (?1, ?2, 1) ON CONFLICT (wer) DO UPDATE SET anzahl = anzahl + 1 WHERE anzahl < ?3")
      .bind(wer, tag, grenze).run();
    if (!meta.changes) throw new Fehler(429, "Für heute ist hier die Grenze erreicht. Versuch es morgen noch einmal.");
    return () => env.DB.prepare("UPDATE tageslimit SET anzahl = anzahl - 1 WHERE wer = ?").bind(wer).run();
  } catch (e){
    // Ohne migrations/0004_tageslimit.sql geht alles weiter wie vorher, nur ohne Tagesgrenze
    if (!/no such table/.test(e.message)) throw e;
    console.error(e);
    return async () => {};
  }
}
async function koerper(request, grenze = 40000, zuViel = "Zu viele Daten."){
  if (!(request.headers.get("content-type") || "").startsWith("application/json")) throw new Fehler(415, "Falsches Format.");
  const lesen = new TextDecoder();
  let text = "", groesse = 0;
  for await (const teil of request.body ?? []){       // hört auf, sobald es zu viel wird
    if ((groesse += teil.byteLength) > grenze) throw new Fehler(413, zuViel);
    text += lesen.decode(teil, { stream: true });
  }
  try { const d = JSON.parse(text); if (d && typeof d === "object") return d; } catch {}
  throw new Fehler(400, "Falsches Format.");
}
function pruefe(tun){
  try { return tun(); }
  catch (e){ throw new Fehler(400, e instanceof TypeError ? "Falsches Format." : e.message); }
}
function email(wert){
  const e = (typeof wert === "string" ? wert : "").trim().toLowerCase();
  if (e.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) throw new Fehler(400, "Das ist keine gültige E-Mail.");
  return e;
}
// Der Browser schickt nie das Passwort, sondern einen daraus langsam berechneten Schlüssel (PBKDF2, siehe zugang.js).
// Gespeichert wird davon nur ein gesalzener Prüfwert.
function schluessel(wert){
  if (typeof wert !== "string" || !/^[0-9a-f]{64}$/.test(wert)) throw new Fehler(400, "Falsches Format.");
  return wert;
}

// ---------- Sitzungen ----------
const cookie = (wert, sekunden) => `${COOKIE}=${wert}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${sekunden}`;
function token(request){
  return (request.headers.get("cookie") || "").split(/;\s*/).find(c => c.startsWith(COOKIE + "="))?.slice(COOKIE.length + 1);
}
async function anmelden(env, kontoId){
  const t = zufall(), jetzt = Date.now();
  await env.DB.batch([
    env.DB.prepare("DELETE FROM sitzungen WHERE ablauf < ?").bind(jetzt),
    env.DB.prepare("INSERT INTO sitzungen (token_hash, konto_id, ablauf) VALUES (?,?,?)")
      .bind(await sha256(t), kontoId, jetzt + SITZUNG_TAGE * 864e5)
  ]);
  return { "set-cookie": cookie(t, SITZUNG_TAGE * 86400) };
}
async function ich(env, request){
  const t = token(request);
  const konto = t && await env.DB.prepare(
    "SELECT k.* FROM sitzungen s JOIN konten k ON k.id = s.konto_id WHERE s.token_hash = ? AND s.ablauf > ?")
    .bind(await sha256(t), Date.now()).first();
  if (!konto) throw new Fehler(401, "Bitte melde dich an.");
  return konto;
}
// Nur Danilos Konto. Alle anderen bekommen dieselbe Antwort wie bei einer Adresse, die es nicht gibt
async function admin(env, request){
  const konto = await ich(env, request).catch(e => { if (e instanceof Fehler) return null; throw e; });
  if (konto?.name !== DANILO) throw new Fehler(404, "Gibt es nicht.");
  return konto;
}
const eigeneModelle = async (env, konto) =>
  (await env.DB.prepare("SELECT id, name FROM modelle WHERE konto_id = ? ORDER BY erstellt, id").bind(konto.id).all()).results;
const erlaubt = (konto, modelle) => erlaubteModelle(konto.name, modelle.map(m => m.id));
const passt = async (konto, key) => gleich(await sha256(konto.salz + key), konto.pruefwert);

// ---------- API ----------
const API = {
  async "POST register"(env, request){
    await bremse(env.BREMSE_KONTO, request, "neu");
    const d = await koerper(request), mail = email(d.email), key = schluessel(d.schluessel);
    const name = (typeof d.name === "string" ? d.name : "").trim().toLowerCase();
    if (!NAME_REGEL.test(name)) throw new Fehler(400, "Der Name braucht 3 bis 20 Zeichen: a-z, 0-9, _ oder -.");
    if (VERBOTENE_NAMEN.has(name)) throw new Fehler(409, "Dieser Name ist nicht verfügbar.");
    if (schlimm(name)) throw new Fehler(400, "Dieser Name ist hier nicht erlaubt. Nimm bitte einen anderen.");
    const reserviert = await env.DB.prepare("SELECT code_hash FROM reserviert WHERE name = ?").bind(name).first();
    // Danilos Name ist immer geschützt, auch wenn die Reservierung einmal fehlen sollte
    if ((reserviert || name === DANILO) &&
        !(reserviert && typeof d.code === "string" && gleich(await sha256(d.code), reserviert.code_hash))) throw new Fehler(409, "Dieser Name ist reserviert.");
    const zurueck = await tagesgrenze(env, request, "neu", KONTEN_JE_TAG), id = crypto.randomUUID(), salz = zufall();
    try {
      await env.DB.prepare("INSERT INTO konten (id, email, name, salz, pruefwert, profil, erstellt) VALUES (?,?,?,?,?,?,?)")
        .bind(id, mail, name, salz, await sha256(salz + key), JSON.stringify({ ...NEUES_PROFIL, titel: name }), Date.now()).run();
    } catch (e){
      await zurueck();
      if (!/UNIQUE/.test(e.message)) throw e;
      throw new Fehler(409, /konten\.name/.test(e.message) ? "Dieser Name ist schon vergeben." : "Mit dieser E-Mail gibt es schon ein Konto. Geh oben auf „Anmelden“.");
    }
    return json({ name }, 201, await anmelden(env, id));
  },
  async "POST login"(env, request){
    await bremse(env.BREMSE_KONTO, request, "login");
    const d = await koerper(request), mail = email(d.email), key = schluessel(d.schluessel);
    if (!(await env.BREMSE_LOGIN.limit({ key: mail })).success) throw new Fehler(429, "Zu viele Versuche. Warte bitte eine Minute.");
    const konto = await env.DB.prepare("SELECT * FROM konten WHERE email = ?").bind(mail).first();
    if (!konto || !(await passt(konto, key))) throw new Fehler(401, "E-Mail oder Passwort stimmt nicht.");
    if (konto.name === DANILO && await zweifaktor.istAktiv(env, konto)){
      if (!d.code) return json({ codeFehlt: true });        // noch nicht angemeldet, die Seite fragt jetzt nach dem Code
      await zweifaktor.pruefeAnmeldung(env, konto, d.code);
    }
    return json({ name: konto.name }, 200, await anmelden(env, konto.id));
  },
  async "POST logout"(env, request){
    const t = token(request);
    if (t) await env.DB.prepare("DELETE FROM sitzungen WHERE token_hash = ?").bind(await sha256(t)).run();
    return json({}, 200, { "set-cookie": cookie("", 0) });
  },
  async "GET me"(env, request){
    return json({ name: (await ich(env, request)).name });
  },
  async "PUT me"(env, request){
    const konto = await ich(env, request);
    await bremse(env.BREMSE_ABFRAGE, request, "speichern");
    const d = await koerper(request);
    // In einem alten Tab kann noch die Seite eines anderen Kontos offen sein
    if (d.name !== konto.name) throw new Fehler(409, "Du bist inzwischen mit einem anderen Konto angemeldet. Lade die Seite neu.");
    const erlaubte = erlaubt(konto, await eigeneModelle(env, konto)), profil = pruefe(() => pruefeProfil(d, erlaubte));
    await env.DB.batch([
      env.DB.prepare("UPDATE konten SET profil = ? WHERE id = ?").bind(JSON.stringify(profil), konto.id),
      // der Name bleibt so auch, wenn das Modell gerade nicht auf der Seite steht
      ...profil.modelle.filter(m => m.name).map(m => env.DB.prepare("UPDATE modelle SET name = ? WHERE id = ? AND konto_id = ?").bind(m.name, m.id, konto.id))
    ]);
    return json({ name: konto.name, profil });
  },
  async "POST models"(env, request){
    await bremse(env.BREMSE_KONTO, request, "hochladen");
    const konto = await ich(env, request);
    const d = await koerper(request, MODELL_GROESSE + 2000, `Das Modell ist zu groß. Erlaubt sind höchstens ${MODELL_GROESSE / 1024} KB.`);
    const daten = pruefe(() => pruefeModell(d.modell)), name = text(d.name, 40) || "Modell", id = zufall(16);
    const zurueck = await tagesgrenze(env, request, "hochladen", UPLOADS_JE_TAG);
    // Prüfen und speichern in einem Befehl, damit gleichzeitige Anfragen die Grenzen nicht umgehen
    const { meta } = await env.DB.prepare(`INSERT INTO modelle (id, konto_id, name, groesse, erstellt, daten) SELECT ?1, ?2, ?3, ?4, ?5, ?6
      WHERE (SELECT COUNT(*) FROM modelle WHERE konto_id = ?2) < ?7 AND (SELECT COALESCE(SUM(groesse), 0) FROM modelle) + ?4 <= ?8`)
      .bind(id, konto.id, name, daten.length, Date.now(), daten, MODELLE_JE_KONTO, MODELLE_ALLE).run();
    if (!meta.changes){
      await zurueck();
      throw (await eigeneModelle(env, konto)).length < MODELLE_JE_KONTO
        ? new Fehler(507, "Gerade ist kein Platz für neue Modelle. Versuch es später noch einmal.")
        : new Fehler(409, `Du hast schon ${MODELLE_JE_KONTO} eigene Modelle. Lösche zuerst eins davon.`);
    }
    return json({ id, name }, 201);
  },
  async "POST password"(env, request){
    await bremse(env.BREMSE_KONTO, request, "login");
    const konto = await ich(env, request), d = await koerper(request);
    if (!(await passt(konto, schluessel(d.alt)))) throw new Fehler(403, "Das alte Passwort stimmt nicht.");
    const salz = zufall();
    await env.DB.batch([           // danach sind alle anderen Geräte abgemeldet
      env.DB.prepare("UPDATE konten SET salz = ?, pruefwert = ? WHERE id = ?").bind(salz, await sha256(salz + schluessel(d.neu)), konto.id),
      env.DB.prepare("DELETE FROM sitzungen WHERE konto_id = ?").bind(konto.id)
    ]);
    return json({}, 200, await anmelden(env, konto.id));
  },
  async "POST delete"(env, request){
    await bremse(env.BREMSE_KONTO, request, "login");
    const konto = await ich(env, request), d = await koerper(request);
    if (!(await passt(konto, schluessel(d.schluessel)))) throw new Fehler(403, "Das Passwort stimmt nicht.");
    const [modelle] = await env.DB.batch([
      env.DB.prepare("DELETE FROM modelle WHERE konto_id = ? RETURNING id").bind(konto.id),
      env.DB.prepare("DELETE FROM sitzungen WHERE konto_id = ?").bind(konto.id),
      env.DB.prepare("DELETE FROM konten WHERE id = ?").bind(konto.id)
    ]);
    await vergiss(request, modelle.results);
    return json({}, 200, { "set-cookie": cookie("", 0) });
  }
};

// Den zweiten Faktor einrichten. Das geht als Einziges auf der Admin-Seite auch ohne ihn
const FAKTOR = {
  "GET 2fa": async (env, konto) => json(await zweifaktor.zustand(env, konto)),
  "POST 2fa/start": async (env, konto) => json(await zweifaktor.beginne(env, konto)),
  "POST 2fa/confirm": async (env, konto, d) => json(await zweifaktor.bestaetige(env, konto, d.code), 200, await anmelden(env, konto.id)),
  "POST 2fa/remove": async (env, konto, d) => json(await zweifaktor.entferne(env, konto, d.code))
};

// ---------- Modelle ----------
async function modell(env, id){
  const m = /^[0-9a-f]{32}$/.test(id) && await env.DB.prepare("SELECT daten FROM modelle WHERE id = ?").bind(id).first();
  return m && new Response(m.daten, { headers: { "content-type": "application/json", "cache-control": "public, max-age=86400", "x-content-type-options": "nosniff" } });
}
async function loescheModell(env, request, id){
  await bremse(env.BREMSE_ABFRAGE, request, "loeschen");
  const konto = await ich(env, request);
  const { results } = await env.DB.prepare("DELETE FROM modelle WHERE id = ? AND konto_id = ? RETURNING id").bind(id, konto.id).all();
  if (!results.length) throw new Fehler(404, "Dieses Modell gibt es nicht mehr.");
  await vergiss(request, results);
  return json({});
}
// Gelöschte Modelle auch aus dem Zwischenspeicher nehmen. Das wirkt nur im selben Rechenzentrum, sonst sind sie nach einem Tag weg.
const vergiss = (request, modelle) => Promise.all(modelle.map(m => caches.default.delete(new URL("/api/model/" + m.id, request.url).href)));

// Ist dieser Name noch zu haben? Für das Namensfeld auf der Startseite
async function frei(env, name){
  if (!NAME_REGEL.test(name) || VERBOTENE_NAMEN.has(name) || schlimm(name) || name === DANILO) return false;
  return !(await env.DB.prepare("SELECT 1 FROM konten WHERE name = ?1 UNION ALL SELECT 1 FROM reserviert WHERE name = ?1").bind(name).first());
}
// Ausgeblendete Seiten sind für Besucher so, als gäbe es sie nicht
const suche = (env, name) => env.DB.prepare(
  "SELECT name, profil, (SELECT group_concat(id) FROM modelle WHERE konto_id = konten.id) AS modelle FROM konten WHERE name = ? AND id NOT IN (SELECT konto_id FROM ausgeblendet)").bind(name).first();

async function api(request, env, ctx, url){
  const weg = url.pathname.slice(5), methode = request.method;
  // Nur die eigene Seite darf etwas ändern (Schutz vor fremden Webseiten)
  if (methode !== "GET" && request.headers.get("origin") !== url.origin) throw new Fehler(403, "Nicht erlaubt.");
  if (weg.startsWith("admin/")){
    const konto = await admin(env, request), was = methode + " " + weg.slice(6), tun = ADMIN[was];
    if (FAKTOR[was]){
      if (methode !== "GET") await bremse(env.BREMSE_KONTO, request, "2fa");
      return FAKTOR[was](env, konto, methode === "GET" ? {} : await koerper(request));
    }
    if (!tun) throw new Fehler(404, "Gibt es nicht.");
    if (!(await zweifaktor.istAktiv(env, konto))) throw new Fehler(403, "Richte zuerst den zweiten Faktor ein. Lade dafür die Seite neu.");
    return json(await tun(env, methode === "GET" ? {} : await koerper(request), konto, modelle => vergiss(request, modelle)));
  }
  const fertig = API[methode + " " + weg];
  if (fertig) return fertig(env, request);
  if (methode === "DELETE" && weg.startsWith("models/")) return loescheModell(env, request, weg.slice(7));
  if (methode !== "GET") throw new Fehler(404, "Gibt es nicht.");
  const [, art, rest] = weg.match(/^(available|player|capes|image|model)\/(.+)$/) || [];
  if (art === "available"){
    await bremse(env.BREMSE_ABFRAGE, request, art);
    return json({ frei: await frei(env, rest.toLowerCase()) });
  }
  const quelle = { player: spieler, capes, image: bild, model: id => modell(env, id) }[art];
  if (quelle){
    const merker = url.origin + (art === "player" ? url.pathname.toLowerCase() : url.pathname);
    const fund = await caches.default.match(merker);
    if (fund) return fund;
    await bremse(art === "image" || art === "model" ? env.BREMSE_BILD : env.BREMSE_ABFRAGE, request, art);
    const antwort = await quelle(rest);
    if (!antwort) throw new Fehler(404, "Nicht gefunden.");
    if (antwort.ok) ctx.waitUntil(caches.default.put(merker, antwort.clone()));
    return antwort;
  }
  throw new Fehler(404, "Gibt es nicht.");
}

// ---------- Seiten ----------
const datei = (env, url, pfad) => env.ASSETS.fetch(url.origin + pfad);
async function geheim(env, url){                          // Dateien, die nur Angemeldete bekommen, dürfen in keinem Zwischenspeicher liegen
  const d = await datei(env, url, url.pathname), kopf = new Headers(d.headers);
  kopf.set("cache-control", "no-store"); kopf.delete("etag");
  return new Response(d.body, { status: d.status, headers: kopf });
}
async function konto(env, request, url){
  try {
    const wer = await ich(env, request), eigene = await eigeneModelle(env, wer);
    const weg = !!await env.DB.prepare("SELECT 1 FROM ausgeblendet WHERE konto_id = ?").bind(wer.id).first();
    return kontoSeite(await datei(env, url, "/account"), url, wer, leseProfil(wer.profil, erlaubt(wer, eigene)), eigene, weg);
  } catch (e){
    const da = e instanceof Fehler;                       // nicht angemeldet, sonst antwortet die Datenbank nicht
    if (!da) console.error(e);
    return fuelle(await datei(env, url, "/login"), da ? {} : { "#zugangMeldung": { text: "Das geht gerade nicht. Versuch es in einer Minute noch einmal.", class: "antwort schlecht" } }, da ? 200 : 503);
  }
}
async function seite(request, env, url){
  if (!["GET", "HEAD"].includes(request.method)) return new Response("Nicht erlaubt", { status: 405 });
  const pfad = url.pathname;
  if (pfad.length > 1 && pfad.endsWith("/")) return Response.redirect(url.origin + "/" + pfad.replace(/^\/+|\/+$/g, ""), 301);
  if (pfad === "/account") return konto(env, request, url);
  if (pfad === "/login") return Response.redirect(url.origin + "/account", 301);
  // Wer nicht angemeldet oder nicht Danilo ist, landet unten bei „Diese Seite gibt es nicht“
  if (pfad === "/konto.js" && await ich(env, request).catch(() => null)) return geheim(env, url);
  if (["/admin", "/admin.js", "/admin.css"].includes(pfad) && await admin(env, request).catch(() => null)) return geheim(env, url);
  const name = pfad.slice(1).toLowerCase(), html = await datei(env, url, "/profile");
  try {
    const wer = NAME_REGEL.test(name) && await suche(env, name);
    if (wer) return nutzerSeite(html, leseProfil(wer.profil, erlaubteModelle(wer.name, wer.modelle?.split(",") ?? [])));
    return keineSeite(html, url, name, await frei(env, name) ? "frei" : "unbekannt");
  } catch (e){
    console.error(e);
    return keineSeite(html, url, name, "gestoert");         // die Seite selbst geht auch ohne Datenbank
  }
}

export default {
  async fetch(request, env, ctx){
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/")) return seite(request, env, url);
    try { return await api(request, env, ctx, url); }
    catch (e){
      if (e instanceof Fehler) return json({ fehler: e.message }, e.status);
      console.error(e);
      return json({ fehler: "Da ist etwas schiefgelaufen. Versuch es später noch einmal." }, 500);
    }
  }
};
