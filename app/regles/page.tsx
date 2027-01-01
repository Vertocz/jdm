// app/regles/page.tsx
import Link from "next/link";
import { pointsPourAge } from "@/lib/regles";

export const metadata = { title: "Les règles — Le Jeu de la Mort" };

// Un âge représentatif par tranche : les points viennent de lib/regles.ts.
const BAREME: Array<[string, number]> = [
  ["Moins de 55 ans", 54],
  ["55 à 64 ans", 64],
  ["65 à 74 ans", 74],
  ["75 à 79 ans", 79],
  ["80 à 84 ans", 84],
  ["85 à 89 ans", 89],
  ["90 ans et plus", 90],
];

const ETAPES = [
  ["Remplis ta salle d'attente", "Choisis jusqu'à 10 personnalités vivantes. Réfléchis bien : un pari est définitif."],
  ["Attends", "La saison dure du 1er janvier au 31 décembre. Tu peux ajouter des paris toute l'année, tant qu'il reste de la place."],
  ["Marque des points", "Si l'une d'elles meurt pendant la saison, tu marques des points et sa place se libère. Il faut avoir parié avant le jour du décès."],
  ["Recommence", "Au 1er janvier, les compteurs repartent à zéro et ta salle d'attente est à remplir."],
];

export default function Regles() {
  return (
    <div className="regles">
      <h1>Les règles</h1>
      <p className="regles-sous">Simples et de mauvais goût</p>

      <ol className="regles-etapes">
        {ETAPES.map(([titre, texte], i) => (
          <li key={titre}>
            <span className="regles-num">{i + 1}</span>
            <div><h2>{titre}</h2><p>{texte}</p></div>
          </li>
        ))}
      </ol>

      <h2 className="regles-titre">Combien ça rapporte</h2>
      <p className="regles-intro">Plus la personnalité est jeune, plus le pari paie.</p>
      <table className="regles-bareme">
        <thead><tr><th scope="col">Âge au décès</th><th scope="col">Points</th></tr></thead>
        <tbody>
          {BAREME.map(([label, age]) => {
            const pts = pointsPourAge(age);
            return (
              <tr key={label}>
                <td>{label}</td>
                <td><div><span style={{ width: `${pts * 8}%` }} aria-hidden="true" /><b>{pts}</b></div></td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <h2 className="regles-titre">En cas d&apos;égalité</h2>
      <p className="regles-intro">
        On compare le nombre de paris gagnants, puis la moyenne d&apos;âge des disparus, la plus basse
        l&apos;emporte. Si ça ne suffit pas, c&apos;est celui qui a le disparu le plus jeune qui gagne.
      </p>

      <Link href="/" className="invitation-btn regles-retour">Choisir une personnalité</Link>
    </div>
  );
}
