// lib/anneeUrl.ts — garde l'année affichée dans l'adresse (?annee=2026), pour
// la retrouver avec le bouton retour ou en partageant le lien.

/** Année demandée dans l'adresse si elle existe dans la liste, sinon `defaut`. */
export function lireAnnee(annees: number[], defaut: number): number {
  const a = Number(new URLSearchParams(window.location.search).get("annee"));
  return annees.includes(a) ? a : defaut;
}

export function ecrireAnnee(annee: number) {
  const url = new URL(window.location.href);
  url.searchParams.set("annee", String(annee));
  window.history.replaceState(null, "", url);
}
