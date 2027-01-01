-- Zweiter Faktor beim Anmelden, zurzeit nur für Danilos Konto (siehe src/zweifaktor.js).
-- aktiv ist 0, solange das Einrichten noch nicht mit einem Code bestätigt ist. letzter: Zeitschritt des letzten benutzten Codes, damit keiner zweimal geht
CREATE TABLE zweifaktor (
  konto_id TEXT PRIMARY KEY REFERENCES konten(id) ON DELETE CASCADE,
  geheimnis TEXT NOT NULL,
  aktiv INTEGER NOT NULL DEFAULT 0,
  letzter INTEGER NOT NULL DEFAULT 0,
  versuche INTEGER NOT NULL DEFAULT 0,
  seit INTEGER NOT NULL DEFAULT 0
);
-- Notfallcodes, falls das Handy weg ist. Jeder geht einmal, gespeichert ist nur der Prüfwert
CREATE TABLE notfallcodes (
  konto_id TEXT NOT NULL REFERENCES konten(id) ON DELETE CASCADE,
  code_hash TEXT NOT NULL,
  PRIMARY KEY (konto_id, code_hash)
);
