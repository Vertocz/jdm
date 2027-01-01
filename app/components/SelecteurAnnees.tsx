// app/components/SelecteurAnnees.tsx
"use client";

import { useEffect, useRef, useState } from "react";

interface Props {
  annees: number[];
  annee: number;
  onChange: (annee: number) => void;
  /** plein : pastille rose pleine · rose : contour rose · or : contour doré */
  variante?: "plein" | "rose" | "or";
  /** Saisons remportées, toujours affichées en doré. */
  anneesGagnees?: Set<number>;
  /** Petit texte doré à côté d'une année (ex. « WIN » sur la fiche candidat). */
  mention?: { annee: number; texte: string };
  /** Padding horizontal du parent, à annuler pour que la bande aille de bord à bord. */
  debord?: number;
  margeBas?: number;
}

/** Années sur une seule ligne : centrées si elles tiennent, sinon bande à faire glisser. */
export default function SelecteurAnnees({
  annees, annee, onChange, variante = "rose", anneesGagnees, mention, debord = 0, margeBas = 32,
}: Props) {
  const bande = useRef<HTMLDivElement>(null);
  const dejaCentre = useRef(false);
  const [fondu, setFondu] = useState({ gauche: false, droite: false });

  // Fondu uniquement du côté où il reste des années à découvrir
  useEffect(() => {
    const el = bande.current;
    if (!el) return;
    const maj = () => {
      const gauche = el.scrollLeft > 2;
      const droite = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
      setFondu(f => (f.gauche === gauche && f.droite === droite ? f : { gauche, droite }));
    };
    maj();
    el.addEventListener("scroll", maj, { passive: true });
    const ro = new ResizeObserver(maj);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => { el.removeEventListener("scroll", maj); ro.disconnect(); };
  }, []);

  // Garde l'année choisie au centre (sans faire défiler la page, contrairement à scrollIntoView)
  useEffect(() => {
    const el = bande.current;
    const actif = el?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!el || !actif) return;
    const b = el.getBoundingClientRect();
    const a = actif.getBoundingClientRect();
    const doux = dejaCentre.current && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({
      left: el.scrollLeft + a.left + a.width / 2 - (b.left + b.width / 2),
      behavior: doux ? "smooth" : "auto",
    });
    dejaCentre.current = true;
  }, [annee, annees]);

  return (
    <div
      ref={bande}
      role="group"
      aria-label="Choisir une année"
      className={`annees${fondu.gauche ? " fondu-gauche" : ""}${fondu.droite ? " fondu-droite" : ""}`}
      style={{ margin: `0 ${-debord}px ${margeBas}px` }}
    >
      <div className="annees-ligne">
        {annees.map(a => (
          <button
            key={a}
            type="button"
            aria-pressed={a === annee}
            className={`year-pill ${variante}${anneesGagnees?.has(a) ? " gagnee" : ""}${a === annee ? " active" : ""}`}
            onClick={() => onChange(a)}
          >
            {a}
            {mention?.annee === a && <span className="year-pill-mention">{mention.texte}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}
