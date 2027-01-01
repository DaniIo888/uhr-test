-- Wie viele Konten und Modelle je Anschluss an einem Tag dazukamen. wer ist ein Prüfwert, nie die Internet-Adresse selbst.
-- Beide Tabellen werden geleert, sobald ein neuer Tag beginnt und wieder gezählt wird (siehe tagesgrenze() in src/server.js)
CREATE TABLE tageslimit (
  wer TEXT PRIMARY KEY,
  tag INTEGER NOT NULL,
  anzahl INTEGER NOT NULL
);
CREATE TABLE tagessalz (
  tag INTEGER PRIMARY KEY,
  salz TEXT NOT NULL
);
