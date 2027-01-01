// Alles, was die Admin-Seite kann. Ob jemand Admin ist, prüft server.js vor jedem Aufruf.
// Prüfwert und Salz der Passwörter und die Sitzungen werden hier nie ausgelesen.
import { Fehler } from "./fehler.js";
import { DANILO } from "./profil.js";

const JE_SEITE = 25, PROTOKOLL = 30, TAG = 864e5;
const SORTIERT = { neu: "k.erstellt DESC, k.name", alt: "k.erstellt, k.name", name: "k.name" };

// Mitternacht in Deutschland
function heute(jetzt = Date.now()){
  const t = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Berlin", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" })
    .formatToParts(jetzt).map(p => [p.type, +p.value]));
  return jetzt - ((t.hour * 60 + t.minute) * 60 + t.second) * 1000 - jetzt % 1000;
}
const wort = w => typeof w === "string" ? w : "";
const zahl = w => Number.isSafeInteger(w) && w > 0 ? w : 0;
async function finde(env, d){
  const konto = await env.DB.prepare("SELECT id, name, profil FROM konten WHERE name = ?").bind(wort(d.name)).first();
  if (!konto) throw new Fehler(410, "Dieses Konto gibt es nicht mehr.");
  return konto;
}
// Schreibt nur dann ins Protokoll, wenn der Befehl direkt davor etwas geändert hat
const merke = (env, aktion, konto, was = "") => env.DB.prepare(
  "INSERT INTO protokoll (zeit, aktion, konto, was) SELECT ?, ?, ?, ? WHERE changes() > 0").bind(Date.now(), aktion, konto.name, was);

// Dafür muss Danilo sein Passwort noch einmal eingeben, das prüft server.js
export const MIT_PASSWORT = new Set(["email", "delete"]);
export const ADMIN = {
  // ich: die eigene E-Mail, daraus und aus dem Passwort rechnet der Browser den Schlüssel
  async "GET overview"(env, d, ich){
    const zahlen = await env.DB.prepare(`SELECT COUNT(*) AS konten, COALESCE(SUM(erstellt >= ?1), 0) AS heute, COALESCE(SUM(erstellt >= ?2), 0) AS woche,
      (SELECT COUNT(*) FROM modelle) AS modelle, (SELECT COALESCE(SUM(groesse), 0) FROM modelle) AS bytes FROM konten`)
      .bind(heute(), Date.now() - 7 * TAG).first();
    return { ...zahlen, ich: ich.email };
  },
  // Nach der E-Mail wird nur ganz gesucht. Mit Teilen davon ließe sie sich sonst Zeichen für Zeichen erraten, ohne das Passwort zu kennen
  async "POST accounts"(env, d){
    const suche = wort(d.suche).trim().toLowerCase().slice(0, 200), ab = zahl(d.ab);
    const { results } = await env.DB.prepare(`SELECT k.name, k.erstellt, json_extract(k.profil, '$.mc') AS mc, json_array_length(k.profil, '$.links') AS links,
      (SELECT COUNT(*) FROM modelle m WHERE m.konto_id = k.id) AS modelle, EXISTS (SELECT 1 FROM ausgeblendet a WHERE a.konto_id = k.id) AS ausgeblendet
      FROM konten k WHERE ?1 = '' OR instr(k.name, ?1) OR k.email = ?1
      ORDER BY ${Object.hasOwn(SORTIERT, d.sortieren) ? SORTIERT[d.sortieren] : SORTIERT.neu} LIMIT ?2 OFFSET ?3`).bind(suche, JE_SEITE + 1, ab).all();
    return { konten: results.slice(0, JE_SEITE).map(k => ({ ...k, ausgeblendet: !!k.ausgeblendet, eigen: k.name === DANILO })), mehr: results.length > JE_SEITE };
  },
  async "POST account"(env, d){
    const konto = await finde(env, d);
    const { results } = await env.DB.prepare("SELECT id, name, groesse FROM modelle WHERE konto_id = ? ORDER BY erstellt, id").bind(konto.id).all();
    return { links: JSON.parse(konto.profil).links.map(({ name, url }) => ({ name, url })), modelle: results };
  },
  async "POST email"(env, d){
    const konto = await finde(env, d);
    const [mail] = await env.DB.batch([
      env.DB.prepare("SELECT email FROM konten WHERE id = ?").bind(konto.id),
      env.DB.prepare("INSERT INTO protokoll (zeit, aktion, konto) VALUES (?, 'email', ?)").bind(Date.now(), konto.name)
    ]);
    return { email: mail.results[0]?.email ?? "" };
  },
  async "POST hide"(env, d){
    const konto = await finde(env, d);
    if (konto.name === DANILO) throw new Fehler(403, "Deine eigene Seite kannst du hier nicht ausblenden.");
    await env.DB.batch([env.DB.prepare("INSERT INTO ausgeblendet (konto_id, seit) VALUES (?, ?) ON CONFLICT DO NOTHING").bind(konto.id, Date.now()), merke(env, "ausgeblendet", konto)]);
    return {};
  },
  async "POST show"(env, d){
    const konto = await finde(env, d);
    await env.DB.batch([env.DB.prepare("DELETE FROM ausgeblendet WHERE konto_id = ?").bind(konto.id), merke(env, "eingeblendet", konto)]);
    return {};
  },
  async "POST remove-link"(env, d){
    const konto = await finde(env, d), profil = JSON.parse(konto.profil), link = Number.isInteger(d.nummer) && profil.links[d.nummer];
    const veraltet = () => new Fehler(409, "Die Links wurden gerade geändert. Klapp das Konto zu und wieder auf.");
    if (!link || link.url !== d.url || link.name !== d.link) throw veraltet();
    profil.links.splice(d.nummer, 1);
    // Nur speichern, wenn der Nutzer nicht im selben Moment selbst gespeichert hat
    const [neu] = await env.DB.batch([
      env.DB.prepare("UPDATE konten SET profil = ? WHERE id = ? AND profil = ?").bind(JSON.stringify(profil), konto.id, konto.profil),
      merke(env, "link", konto, `${link.name} (${link.url})`)
    ]);
    if (!neu.meta.changes) throw veraltet();
    return {};
  },
  async "POST remove-model"(env, d, ich, vergiss){
    const konto = await finde(env, d), id = wort(d.id);
    const modell = await env.DB.prepare("SELECT id, name FROM modelle WHERE id = ? AND konto_id = ?").bind(id, konto.id).first();
    if (!modell) throw new Fehler(410, "Dieses Modell gibt es nicht mehr.");
    await env.DB.batch([env.DB.prepare("DELETE FROM modelle WHERE id = ? AND konto_id = ?").bind(id, konto.id), merke(env, "modell", konto, modell.name)]);
    await vergiss([modell]);
    return {};
  },
  async "POST logout"(env, d, ich){
    const konto = await finde(env, d);
    await env.DB.batch([
      env.DB.prepare("DELETE FROM sitzungen WHERE konto_id = ?").bind(konto.id),
      env.DB.prepare("INSERT INTO protokoll (zeit, aktion, konto) VALUES (?, 'abgemeldet', ?)").bind(Date.now(), konto.name)
    ]);
    return { selbst: konto.id === ich.id };
  },
  async "POST delete"(env, d, ich, vergiss){
    const konto = await finde(env, d);
    if (konto.name === DANILO) throw new Fehler(403, "Dein eigenes Konto kannst du hier nicht löschen.");
    if (d.bestaetigung !== konto.name) throw new Fehler(400, "Der Name stimmt nicht. Tipp ihn genau so ein, wie er oben steht.");
    const [modelle] = await env.DB.batch([
      env.DB.prepare("DELETE FROM modelle WHERE konto_id = ? RETURNING id").bind(konto.id),
      env.DB.prepare("DELETE FROM sitzungen WHERE konto_id = ?").bind(konto.id),
      env.DB.prepare("DELETE FROM ausgeblendet WHERE konto_id = ?").bind(konto.id),
      env.DB.prepare("DELETE FROM konten WHERE id = ?").bind(konto.id),
      merke(env, "geloescht", konto)
    ]);
    await vergiss(modelle.results);
    return {};
  },
  async "POST log"(env, d){
    const vor = zahl(d.vor) || Number.MAX_SAFE_INTEGER;
    const { results } = await env.DB.prepare("SELECT id, zeit, aktion, konto, was FROM protokoll WHERE id < ? ORDER BY id DESC LIMIT ?").bind(vor, PROTOKOLL + 1).all();
    return { eintraege: results.slice(0, PROTOKOLL), mehr: results.length > PROTOKOLL };
  }
};
