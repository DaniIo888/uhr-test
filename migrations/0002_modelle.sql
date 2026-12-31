-- Selbst hochgeladene 3D-Modelle. daten steht hinten, damit die Datenbank es beim Zählen und Auflisten nicht mitlesen muss.
CREATE TABLE modelle (
  id TEXT PRIMARY KEY,
  konto_id TEXT NOT NULL REFERENCES konten(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  groesse INTEGER NOT NULL,
  erstellt INTEGER NOT NULL,
  daten TEXT NOT NULL
);
CREATE INDEX modelle_konto ON modelle(konto_id, groesse);
