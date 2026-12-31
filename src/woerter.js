// Namen, die hier niemand haben darf: Beschimpfungen und Nazi-Namen, auch mit Zahlen statt Buchstaben oder Strichen dazwischen.
const ZAHLEN = { 0: "o", 3: "e", 4: "a", 5: "s", 6: "g", 7: "t", 8: "b", 9: "g", "@": "a", "$": "s", "!": "i", "|": "l", "€": "e" };
// Überall im Namen verboten. Ein + heißt: Der Buchstabe darf öfter dastehen. Erlaubt bleiben zum Beispiel Nigeria, Montenegro und Schwarzenegger
const IMMER = /n+i+g{2,}(e+r|a|u+h)|n+i+ge+r+(?!i)|n+e+ge+r|n+a+t+z+i|h+i+t+l+e+r|s+i+e+g+h+e+i+l|h+i+m{2,}l+e+r|g+o+e+b{2,}e+l+s|a+u+s+c+h+w+i+t+z|h+o+l+o+c+a+u+s+t|j+u+d+e+n+s+a+u|f+a+g{2,}o+t|k+a+n+a+k+e|s+c+h+w+u+c+h+t+e+l|h+u+r+e+n+s+o+h+n|f+o+t+z+e/;
const NAZI = /n+a+z+i+(?![mroaehfk])/;                 // die Namen Nazim, Nazir und Ignazio sind in Ordnung

export function schlimm(name){
  const klein = String(name).toLowerCase().replace(/ö/g, "oe").normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
  if (/(^|\D)1488(\D|$)/.test(klein)) return true;
  for (const eins of ["i", "l"]){                      // die 1 kann beides sein
    const text = klein.replace(/1/g, eins).replace(/[03-9@$!|€]/g, z => ZAHLEN[z]).replace(/[^a-z]+/g, " ").trim(), ganz = text.replace(/ /g, "");
    if (IMMER.test(ganz) || NAZI.test(text) || /^(neo)?n+a+z+i+s?$/.test(ganz)) return true;
  }
  return false;
}
