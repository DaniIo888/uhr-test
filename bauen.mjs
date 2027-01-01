// Macht aus public/ und modelle/ den Ordner dist/, den die Besucher bekommen: Code klein und zusammengefasst, ohne Kommentare,
// Icons und Neuigkeiten schon in der Seite, Modelle fertig ausgerechnet. wrangler ruft das vor jedem Veröffentlichen selbst auf (siehe wrangler.jsonc).
import { build, transform } from "esbuild";
import { createHash } from "node:crypto";
import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { dirname, extname, join, resolve } from "node:path";
import { esc, icon } from "./src/html.js";
import { DANILOS_MODELLE } from "./src/profil.js";
import { NEUES, AUSSERDEM } from "./public/neues.js";
import { wandle } from "./public/modell-datei.js";
import { baueNetze } from "./public/modelle.js";

const hier = import.meta.dirname, VON = join(hier, "public"), NACH = join(hier, "dist");
const SEITEN = ["start", "seite", "login", "konto", "admin", "film/arbeiter"];      // je Seite ein Skript, was mehrere brauchen, landet in js/. film/arbeiter läuft neben der Startseite her

await rm(NACH, { recursive: true, force: true });

// ---------- Geräusche ----------
// Jede Gruppe wird eine Datei: 4 Bytes, wie lang das Verzeichnis ist, das Verzeichnis { Name: [Bytes je Fassung] }, dann alle mp3 hintereinander
const klaenge = {};
await mkdir(join(NACH, "js"), { recursive: true });
for (const gruppe of (await readdir(join(VON, "sounds"), { withFileTypes: true })).filter(d => d.isDirectory()).map(d => d.name)){
  const ordner = join(VON, "sounds", gruppe), teile = [], liste = {};
  for (const d of (await readdir(ordner)).sort((a, b) => a.localeCompare(b, "en", { numeric: true }))){ const mp3 = await readFile(join(ordner, d)); (liste[d.replace(/-\d+\.mp3$/, "")] ??= []).push(mp3.length); teile.push(mp3); }
  const kopf = Buffer.from(JSON.stringify(liste)), lang = Buffer.alloc(4); lang.writeUInt32LE(kopf.length);
  const alles = Buffer.concat([lang, kopf, ...teile]), datei = `/js/${gruppe}-${createHash("sha256").update(alles).digest("hex").slice(0, 8)}.bin`;
  await writeFile(join(NACH, datei), alles); klaenge[gruppe] = datei;
}

// ---------- Skripte ----------
const { metafile } = await build({
  entryPoints: SEITEN.map(s => join(VON, s + ".js")), outdir: NACH, absWorkingDir: hier, chunkNames: "js/[hash]",
  bundle: true, splitting: true, format: "esm", minify: true, charset: "utf8", target: "es2022", metafile: true, logLevel: "warning",
  define: { KLANG_DATEIEN: JSON.stringify(klaenge) },
  plugins: [{ name: "adressen", setup: b => b.onResolve({ filter: /^\// }, a => a.kind === "entry-point" ? null : { path: join(VON, a.path) }) }]
});
// Was ein Skript sofort braucht, soll der Browser gleich mitladen
function braucht(datei, fund = new Set()){
  for (const { path, kind } of metafile.outputs[datei].imports) if (kind === "import-statement" && !fund.has(path)) braucht(path, fund.add(path));
  return fund;
}

// ---------- Seiten ----------
const zeile = e => `<li>${icon(e.icon)}<b>${e.ort ? `<a href="${esc(e.ort)}">${esc(e.titel)}</a>` : esc(e.titel)}</b>${esc(e.text)}</li>`;
const tage = Object.entries(Object.groupBy(NEUES, e => e.datum)).map(([tag, liste]) =>
  `<h3>${new Date(tag + "T12:00").toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" })}</h3><ul>${liste.map(zeile).join("")}</ul>`);
function seite(html){
  const skript = html.match(/<script type="module" src="\/(\w+\.js)">/)?.[1];
  const vorab = skript ? [...braucht("dist/" + skript)].map(p => `<link rel="modulepreload" href="${p.replace("dist", "")}">`).join("") : "";
  return html.replace(/<!--.*?-->/gs, "").replace("</head>", () => vorab + "</head>")
    .replace(/(<\w+[^>]*?) data-icon="(\w+)"([^>]*>)/g, (_, vorn, name, hinten) => vorn + hinten + icon(name) + " ")
    .replace('<div id="neues">', a => a + tage.join("")).replace('<ul id="ausserdem" class="liste">', a => a + AUSSERDEM.map(zeile).join(""));
}

// ---------- Alles andere ----------
for (const datei of await readdir(VON, { recursive: true, withFileTypes: true })){
  if (!datei.isFile()) continue;
  const von = join(datei.parentPath, datei.name), nach = join(NACH, von.slice(VON.length)), art = extname(von);
  if (art === ".js" && datei.name !== "skinview3d.js" || art === ".mp3") continue;      // steckt schon oben in den Skripten und Geräuschen. Nur die 3D-Bibliothek lädt figur.js einzeln
  await mkdir(dirname(nach), { recursive: true });
  if (art === ".css") await writeFile(nach, (await transform(await readFile(von, "utf8"), { loader: "css", minify: true, charset: "utf8" })).code);
  else if (art === ".html" && !datei.name.startsWith("google")) await writeFile(nach, seite(await readFile(von, "utf8")));
  else await cp(von, nach);
}

// ---------- Danilos Modelle ----------
await mkdir(join(NACH, "modelle"));
for (const id of Object.keys(DANILOS_MODELLE)){
  const { netze, zoom } = baueNetze(wandle(JSON.parse(await readFile(resolve(hier, "modelle", id + ".bbmodel"), "utf8"))));
  await writeFile(join(NACH, "modelle", id + ".json"), JSON.stringify({ zoom, netze: netze.map(n => ({ ...n, daten: Buffer.from(n.daten.buffer).toString("base64") })) }));
}
