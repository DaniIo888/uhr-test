CREATE TABLE konten (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL UNIQUE,
  salz TEXT NOT NULL,
  pruefwert TEXT NOT NULL,
  profil TEXT NOT NULL,
  erstellt INTEGER NOT NULL
);
CREATE TABLE sitzungen (
  token_hash TEXT PRIMARY KEY,
  konto_id TEXT NOT NULL REFERENCES konten(id) ON DELETE CASCADE,
  ablauf INTEGER NOT NULL
);
CREATE INDEX sitzungen_konto ON sitzungen(konto_id);
CREATE INDEX sitzungen_ablauf ON sitzungen(ablauf);
-- Namen, die man nur mit einem geheimen Code belegen kann (gespeichert als SHA-256)
CREATE TABLE reserviert (
  name TEXT PRIMARY KEY,
  code_hash TEXT NOT NULL
);
