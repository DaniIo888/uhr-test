// Anmelden und Konto erstellen. Die Seite zum Bearbeiten schickt der Server erst, wenn man angemeldet ist.
import { baueBlockwelt, ohneLeerzeichen } from "/blockwelt.js";
import { api, schluessel, beimSenden, melde } from "/zugang.js";

const $ = id => document.getElementById(id);
const welt = baueBlockwelt({ boden: document.querySelector(".kopf"), hoehlen: document.querySelectorAll(".hoehle") });
new ResizeObserver(() => welt.aendere({})).observe(document.querySelector(".hoehle"));      // die Höhle wächst mit ihrem Inhalt

let neu = false;
// Von der Startseite kommt /account#name=…, bei reservierten Namen zusätzlich mit &code=…
const geheim = new URLSearchParams(location.hash.slice(1));
function codeFeld(an){ $("codeFeld").hidden = $("code").disabled = !an; $("code").value = ""; }
function modus(istNeu){
  neu = istNeu;
  codeFeld(false);
  $("zugangTitel").textContent = $("zugangLos").textContent = neu ? "Konto erstellen" : "Anmelden";
  $("zuNeu").setAttribute("aria-pressed", neu); $("zuAnmelden").setAttribute("aria-pressed", !neu);
  $("namensFeld").hidden = $("passwortHinweis").hidden = !neu; $("neuName").required = neu; $("neuName").disabled = !neu;
  $("passwort").autocomplete = neu ? "new-password" : "current-password";
  melde("zugangMeldung", "");
}
$("zuNeu").onclick = () => modus(true); $("zuAnmelden").onclick = () => modus(false);
ohneLeerzeichen($("neuName"));
$("neuName").oninput = () => $("adresse").textContent = location.host + "/" + ($("neuName").value.toLowerCase() || "name");
addEventListener("hashchange", () => location.reload());
if (location.hash === "#new") modus(true);
if (geheim.has("name")){ modus(true); $("neuName").value = geheim.get("name") ?? ""; }
$("neuName").oninput();
beimSenden("zugangForm", "zugangMeldung", async () => {
  const email = $("email").value, daten = { email, schluessel: await schluessel(email, $("passwort").value) };
  const code = $("code").value;
  if (code) daten.code = code;
  const { codeFehlt } = await api(neu ? "register" : "login", "POST", neu ? { ...daten, name: $("neuName").value, code: geheim.get("code") ?? undefined } : daten);
  if (codeFehlt){
    codeFeld(true); setTimeout(() => $("code").focus());
    return "Gib jetzt noch den Code aus deiner App ein.";
  }
  $("passwort").value = "";
  history.replaceState(null, "", location.pathname);      // sonst steht hier nach dem Abmelden wieder „Konto erstellen“
  location.reload();
  return new Promise(() => {});                           // bis die neue Seite da ist, bleibt „Moment …“ stehen
});
