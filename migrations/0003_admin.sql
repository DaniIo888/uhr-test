-- Für die Admin-Seite. Eigene Tabellen, damit an den bestehenden Konten nichts geändert werden muss.
-- Seiten, die Danilo ausgeblendet hat
CREATE TABLE ausgeblendet (
  konto_id TEXT PRIMARY KEY REFERENCES konten(id) ON DELETE CASCADE,
  seit INTEGER NOT NULL
);
-- Was wann auf der Admin-Seite gemacht wurde. konto ist der Name der Seite und bleibt auch nach dem Löschen stehen
CREATE TABLE protokoll (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  zeit INTEGER NOT NULL,
  aktion TEXT NOT NULL,
  konto TEXT NOT NULL,
  was TEXT NOT NULL DEFAULT ''
);
