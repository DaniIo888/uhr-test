// Zweiter Faktor: sechsstellige Codes aus einer Authenticator-App (TOTP, RFC 6238) und Notfallcodes, falls das Handy weg ist.
// Sind Handy und Notfallcodes weg, hilft nur die Datenbank: die Zeile des Kontos in zweifaktor löschen und danach neu einrichten.
import { Fehler } from "./fehler.js";

const SCHRITT = 30, VERSUCHE = 5, SPERRE = 15 * 60e3, NOTFALLCODES = 8;
const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

const sha256 = async text => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)))].map(b => b.toString(16).padStart(2, "0")).join("");
function neuesGeheimnis(){                                // 32 Zeichen aus 32 möglichen, also 160 Bit
  return [...crypto.getRandomValues(new Uint8Array(32))].map(b => ABC[b & 31]).join("");
}
function notfallcode(){                                   // nur Ziffern, damit am Handy die Zahlentastatur reicht
  let z = "";
  while (z.length < 16) for (const b of crypto.getRandomValues(new Uint8Array(32))) if (b < 250 && z.length < 16) z += b % 10;
  return z;
}
export function base32(text){
  const bytes = [];
  let rest = 0, bits = 0;
  for (const z of text){
    rest = rest << 5 | ABC.indexOf(z); bits += 5;
    if (bits >= 8){ bits -= 8; bytes.push(rest >> bits & 255); rest &= (1 << bits) - 1; }
  }
  return new Uint8Array(bytes);
}
export async function totp(geheimnis, schritt){
  const key = await crypto.subtle.importKey("raw", base32(geheimnis), { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const zeit = new DataView(new ArrayBuffer(8)); zeit.setBigUint64(0, BigInt(schritt));
  const h = new DataView(await crypto.subtle.sign("HMAC", key, zeit.buffer));
  return String((h.getUint32(h.getUint8(19) & 15) & 0x7fffffff) % 1e6).padStart(6, "0");
}

export const istAktiv = async (env, konto) => !!await env.DB.prepare("SELECT 1 FROM zweifaktor WHERE konto_id = ? AND aktiv = 1").bind(konto.id).first();

// Wirft einen Fehler, wenn der Code nicht stimmt. Jeder Code geht nur einmal. aktiv: für das Anmelden 1, beim Einrichten 0
async function pruefeCode(env, konto, eingabe, aktiv = 1){
  const code = typeof eingabe === "string" ? eingabe.replace(/[\s-]/g, "") : "", jetzt = Date.now();
  if (!/^(\d{6}|\d{16})$/.test(code)) throw new Fehler(400, "Der Code hat 6 Ziffern, ein Notfallcode 16.");
  // Erst zählen, dann prüfen, damit gleichzeitige Anfragen die Grenze nicht umgehen
  const zeile = await env.DB.prepare(`UPDATE zweifaktor SET versuche = CASE WHEN seit < ?2 THEN 1 ELSE versuche + 1 END, seit = CASE WHEN seit < ?2 THEN ?3 ELSE seit END
    WHERE konto_id = ?1 AND aktiv = ?4 AND (versuche < ?5 OR seit < ?2) RETURNING geheimnis`).bind(konto.id, jetzt - SPERRE, jetzt, aktiv, VERSUCHE).first();
  if (!zeile){
    if (await env.DB.prepare("SELECT 1 FROM zweifaktor WHERE konto_id = ? AND aktiv = ?").bind(konto.id, aktiv).first()) throw new Fehler(429, "Zu viele falsche Codes. Warte bitte 15 Minuten.");
    throw new Fehler(409, "Das hat sich inzwischen geändert. Lade die Seite neu.");
  }
  if (code.length === 16){
    const [weg] = aktiv ? await env.DB.batch([
      env.DB.prepare("DELETE FROM notfallcodes WHERE konto_id = ? AND code_hash = ?").bind(konto.id, await sha256(konto.id + code)),
      env.DB.prepare("INSERT INTO protokoll (zeit, aktion, konto) SELECT ?, 'notfallcode', ? WHERE changes() > 0").bind(jetzt, konto.name)
    ]) : [];
    if (!weg?.meta.changes) throw new Fehler(403, "Der Code stimmt nicht.");
    await env.DB.prepare("UPDATE zweifaktor SET versuche = 0 WHERE konto_id = ?").bind(konto.id).run();
    return;
  }
  const nun = Math.floor(jetzt / 1000 / SCHRITT);
  for (const schritt of [nun, nun - 1, nun + 1]){         // die Uhr im Handy darf etwas falsch gehen
    if (await totp(zeile.geheimnis, schritt) !== code) continue;
    const { meta } = await env.DB.prepare("UPDATE zweifaktor SET letzter = ?1, versuche = 0 WHERE konto_id = ?2 AND geheimnis = ?3 AND letzter < ?1").bind(schritt, konto.id, zeile.geheimnis).run();
    if (!meta.changes) throw new Fehler(403, "Dieser Code wurde schon benutzt. Warte auf den nächsten.");
    return zeile.geheimnis;
  }
  throw new Fehler(403, "Der Code stimmt nicht.");
}
export const pruefeAnmeldung = (env, konto, code) => pruefeCode(env, konto, code);

export async function zustand(env, konto){
  const aktiv = await istAktiv(env, konto);
  return { aktiv, notfallcodes: aktiv ? (await env.DB.prepare("SELECT COUNT(*) AS n FROM notfallcodes WHERE konto_id = ?").bind(konto.id).first()).n : 0 };
}
// Jedes Mal ein neues Geheimnis. Sonst könnte jemand, der nur das Passwort kennt, es vorher auslesen und später mitbenutzen
export async function beginne(env, konto){
  const geheimnis = neuesGeheimnis();
  const { meta } = await env.DB.prepare("INSERT INTO zweifaktor (konto_id, geheimnis) VALUES (?, ?) ON CONFLICT (konto_id) DO UPDATE SET geheimnis = excluded.geheimnis, letzter = 0 WHERE aktiv = 0")
    .bind(konto.id, geheimnis).run();
  if (!meta.changes) throw new Fehler(409, "Der zweite Faktor ist schon eingerichtet. Lade die Seite neu.");
  return { geheimnis, adresse: `otpauth://totp/Danilo888:${encodeURIComponent(konto.name)}?secret=${geheimnis}&issuer=Danilo888` };
}
// Danach sind alle Geräte abgemeldet, auch solche, die nur mit dem Passwort hineingekommen sind
export async function bestaetige(env, konto, code){
  const geheimnis = await pruefeCode(env, konto, code, 0);
  // Nur genau das Geheimnis einschalten, zu dem der Code gehört, falls gerade jemand anders ein neues angefangen hat
  const { meta } = await env.DB.prepare("UPDATE zweifaktor SET aktiv = 1 WHERE konto_id = ? AND geheimnis = ? AND aktiv = 0").bind(konto.id, geheimnis).run();
  if (!meta.changes) throw new Fehler(409, "Das hat sich inzwischen geändert. Lade die Seite neu.");
  const codes = Array.from({ length: NOTFALLCODES }, notfallcode), werte = await Promise.all(codes.map(c => sha256(konto.id + c)));
  await env.DB.batch([
    env.DB.prepare("DELETE FROM notfallcodes WHERE konto_id = ?").bind(konto.id),
    ...werte.map(w => env.DB.prepare("INSERT INTO notfallcodes (konto_id, code_hash) VALUES (?, ?)").bind(konto.id, w)),
    env.DB.prepare("DELETE FROM sitzungen WHERE konto_id = ?").bind(konto.id),
    env.DB.prepare("INSERT INTO protokoll (zeit, aktion, konto) VALUES (?, 'faktorAn', ?)").bind(Date.now(), konto.name)
  ]);
  return { notfallcodes: codes.map(c => c.match(/.{4}/g).join("-")) };
}
export async function entferne(env, konto, code){
  await pruefeCode(env, konto, code);
  await env.DB.batch([
    env.DB.prepare("DELETE FROM notfallcodes WHERE konto_id = ?").bind(konto.id),
    env.DB.prepare("DELETE FROM zweifaktor WHERE konto_id = ?").bind(konto.id),
    env.DB.prepare("INSERT INTO protokoll (zeit, aktion, konto) VALUES (?, 'faktorAus', ?)").bind(Date.now(), konto.name)
  ]);
  return {};
}
