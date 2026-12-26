// lib/statsDeces.ts
//
// Statistiques sur les candidats décédés, pour le mail de nouvelle saison.
// Dates en chaînes "YYYY-MM-DD" (voir lib/regles.ts).

export const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
export const SIGNES = ['Bélier', 'Taureau', 'Gémeaux', 'Cancer', 'Lion', 'Vierge', 'Balance', 'Scorpion', 'Sagittaire', 'Capricorne', 'Verseau', 'Poissons'];

// Premier jour (MMJJ) de chaque signe, dans l'ordre de l'année civile.
const DEBUTS: [number, string][] = [
  [120, 'Verseau'], [219, 'Poissons'], [321, 'Bélier'], [420, 'Taureau'], [521, 'Gémeaux'], [622, 'Cancer'],
  [723, 'Lion'], [823, 'Vierge'], [923, 'Balance'], [1023, 'Scorpion'], [1122, 'Sagittaire'], [1222, 'Capricorne'],
];

export function signe(ddn: string): string {
  const mmjj = Number(ddn.slice(5, 7)) * 100 + Number(ddn.slice(8, 10));
  return DEBUTS.filter(([debut]) => debut <= mmjj).pop()?.[1] ?? 'Capricorne';
}

/** Jour de la semaine, 0 = lundi. */
export function jourSemaine(iso: string): number {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
}

export interface StatsDeces {
  total: number;
  parMois: number[];
  parJour: number[];
  parSigne: { signe: string; nb: number }[];
}

export function statsDeces(morts: { ddn: string | null; ddd: string }[]): StatsDeces {
  const parMois = Array<number>(12).fill(0);
  const parJour = Array<number>(7).fill(0);
  const signes = new Map(SIGNES.map(s => [s, 0]));
  for (const { ddn, ddd } of morts) {
    parMois[Number(ddd.slice(5, 7)) - 1]++;
    parJour[jourSemaine(ddd)]++;
    if (ddn) signes.set(signe(ddn), signes.get(signe(ddn))! + 1);
  }
  return { total: morts.length, parMois, parJour, parSigne: SIGNES.map(s => ({ signe: s, nb: signes.get(s)! })) };
}
