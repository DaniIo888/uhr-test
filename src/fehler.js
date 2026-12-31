// Ein Fehler mit einem Text, den Besucher sehen dürfen
export class Fehler extends Error { constructor(status, text){ super(text); this.status = status; } }
