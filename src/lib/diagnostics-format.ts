/**
 * Le backend peut renvoyer un diagnostic sous plusieurs formes :
 * - `diagnosticSuggere` : texte simple ;
 * - `resultat` : tableau d'objets `{ nom, confiance }` (table diagnostics_ia) ;
 * - `resultat` : texte simple (routes de liste).
 * On normalise toujours en texte pour éviter « Objects are not valid as a React child ».
 */
export function diagnosticLabel(value: any): string {
  if (!value) return "—";
  if (typeof value === "string") return value;
  if (value.diagnosticSuggere) return String(value.diagnosticSuggere);
  const resultat = value.resultat ?? value.diagnostic;
  if (Array.isArray(resultat)) {
    return resultat
      .map((item: any) => (typeof item === "string" ? item : item?.nom))
      .filter(Boolean)
      .join(", ") || "—";
  }
  if (resultat && typeof resultat === "object") {
    return String(resultat.nom ?? resultat.diagnostic ?? "—");
  }
  return resultat != null ? String(resultat) : "—";
}

export function symptomLabel(value: any): string {
  const list = Array.isArray(value) ? value : Array.isArray(value?.symptomes) ? value.symptomes : [];
  return list
    .map((item: any) => (typeof item === "string" ? item : item?.nom))
    .filter(Boolean)
    .join(", ");
}
