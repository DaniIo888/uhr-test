// Hilfen, um Seiten auf dem Server fertig zu machen
import { PFADE } from "../public/icons.js";

export const esc = text => String(text).replace(/[&<>"']/g, z => `&#${z.charCodeAt()};`);
// wie icon() in public/icons.js
export const icon = name => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${PFADE[name] || PFADE.link}"/></svg>`;
// Angaben für die Skripte der Seite, zu lesen mit JSON.parse()
export const angaben = daten => `<script type="application/json" id="angaben">${JSON.stringify(daten).replace(/</g, "\\u003c")}</script>`;

// Füllt eine Seite aus. teile: Selektor → { text, innen, danach, …Attribute }. innen und danach sind fertiges HTML, false nimmt ein Attribut weg
export function fuelle(html, teile, status = 200, kopf = {}){
  const seite = new HTMLRewriter(), neu = new Headers(html.headers);
  neu.delete("etag"); neu.set("cache-control", "no-store");
  for (const [name, wert] of Object.entries(kopf)) neu.set(name, wert);
  for (const [wo, { text, innen, danach, ...attribute }] of Object.entries(teile)) seite.on(wo, { element(e){
    if (text !== undefined) e.setInnerContent(text);
    if (innen !== undefined) e.setInnerContent(innen, { html: true });
    if (danach !== undefined) e.append(danach, { html: true });
    for (const [name, wert] of Object.entries(attribute)) wert === false ? e.removeAttribute(name) : e.setAttribute(name, wert === true ? "" : esc(wert));
  } });
  return seite.transform(new Response(html.body, { status, headers: neu }));
}
