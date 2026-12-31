// Was die Anmeldung und die Konto-Seite beide brauchen
const $ = id => document.getElementById(id);

export async function api(weg, methode = "GET", daten){
  let a;
  try {
    a = await fetch("/api/" + weg, { method: methode, ...(daten && { headers: { "content-type": "application/json" }, body: JSON.stringify(daten) }) });
  } catch { throw new Error("Keine Verbindung zum Server."); }
  const antwort = await a.json().catch(() => ({}));
  if (!a.ok) throw Object.assign(new Error(antwort.fehler || "Da ist etwas schiefgelaufen."), { status: a.status });
  return antwort;
}
// Rechnet das Passwort absichtlich langsam in einen Schlüssel um. Das Passwort selbst verlässt den Browser nie.
// Nicht ändern: Sonst passen die gespeicherten Passwörter nicht mehr.
export async function schluessel(email, passwort){
  const text = t => new TextEncoder().encode(t);
  const roh = await crypto.subtle.importKey("raw", text(passwort.normalize("NFKC")), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", iterations: 600000,
    salt: text("danilo888.de:" + email.trim().toLowerCase()) }, roh, 256);
  return [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, "0")).join("");
}
export function melde(id, text, gut){ $(id).textContent = text; $(id).className = "antwort " + (gut ? "gut" : "schlecht"); }
// tun() gibt den Text zurück, der danach unter dem Formular steht. deute(fehler) macht aus einem Fehler einen Text
export function beimSenden(form, meldung, tun, deute = f => f.message){
  $(form).onsubmit = async e => {
    e.preventDefault();
    const knopf = $(form).querySelector("button:not([type=button])");
    const fokus = document.activeElement === knopf;
    knopf.disabled = true; melde(meldung, "Moment …", true);
    try { melde(meldung, await tun() || "", true); }
    catch (f){ melde(meldung, deute(f)); }
    knopf.disabled = false; if (fokus && document.activeElement === document.body) knopf.focus({ preventScroll: true });      // beim Sperren geht er verloren
  };
}
