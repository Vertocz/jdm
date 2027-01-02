// app/in-memoriam/page.tsx
"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { supabase } from "@/lib/supabaseClient";
import { ecrireAnnee, lireAnnee } from "@/lib/anneeUrl";
import SelecteurAnnees from "@/app/components/SelecteurAnnees";
import CandidatCard from "@/app/components/CandidatCard";
import { Candidat } from "@/types";
import { annee } from "@/lib/regles";

/* ── Carrousel ─────────────────────────────────────────────────────────────
   - Une seule carte visible à la fois, centrée
   - Rotation automatique toutes les INTERVAL ms
   - Pause au survol souris ou toucher mobile
   - Navigation par flèches ou points
   - Transition slide smooth
────────────────────────────────────────────────────────────────────────── */
const INTERVAL = 3500; // ms entre chaque carte

function Carousel({ items }: { items: Candidat[] }) {
  const [idx,       setIdx]       = useState(0);
  const [direction, setDirection] = useState<"next" | "prev">("next");
  const [animating, setAnimating] = useState(false);
  const pausedRef   = useRef(false);
  const timerRef    = useRef<ReturnType<typeof setInterval> | null>(null);

  const go = useCallback((newIdx: number, dir: "next" | "prev") => {
    if (animating || items.length <= 1) return;
    setDirection(dir);
    setAnimating(true);
    setTimeout(() => {
      setIdx(newIdx);
      setAnimating(false);
    }, 380);
  }, [animating, items.length]);

  const next = useCallback(() => go((idx + 1) % items.length, "next"), [go, idx, items.length]);
  const prev = useCallback(() => go((idx - 1 + items.length) % items.length, "prev"), [go, idx, items.length]);

  // Auto-rotation
  useEffect(() => {
    if (items.length <= 1) return;
    timerRef.current = setInterval(() => {
      if (!pausedRef.current) next();
    }, INTERVAL);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [next, items.length]);

  // Reset idx quand les items changent (changement d'année)
  useEffect(() => { setIdx(0); }, [items]);

  if (items.length === 0) return null;

  // Slide : entrant arrive de droite (next) ou gauche (prev), sortant part à gauche (next) ou droite (prev)
  const enterFrom = direction === "next" ? "translateX(60px)" : "translateX(-60px)";

  return (
    <div
      style={{ position: "relative", userSelect: "none" }}
      onMouseEnter={() => { pausedRef.current = true; }}
      onMouseLeave={() => { pausedRef.current = false; }}
      onTouchStart={() => { pausedRef.current = true; }}
      onTouchEnd={() => { setTimeout(() => { pausedRef.current = false; }, 2000); }}
    >
      <style>{`
        @keyframes slideIn {
          from { opacity: 0; transform: ${enterFrom} scale(.95); }
          to   { opacity: 1; transform: translateX(0) scale(1); }
        }
        @keyframes slideOut {
          from { opacity: 1; transform: translateX(0) scale(1); }
          to   { opacity: 0; transform: ${direction === "next" ? "translateX(-60px)" : "translateX(60px)"} scale(.95); }
        }
      `}</style>

      {/* Carte */}
      <div style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        minHeight: 300,
        position: "relative",
      }}>
        <div
          key={`${idx}-${animating}`}
          style={{
            animation: animating ? "slideOut .38s ease forwards" : "slideIn .38s ease forwards",
          }}
        >
          <CandidatCard candidat={items[idx]} showDescription={false} />
        </div>
      </div>

      {/* Description : 3 lignes réservées (au-delà, « … »), pour que les flèches
          restent en place. Le texte complet est sur la fiche du candidat. */}
      <div style={{ textAlign: "center", marginTop: 16, fontSize: ".78rem", lineHeight: 1.6, minHeight: "4.8em" }}>
        {items[idx].description && (
          <p style={{
            fontFamily: "'Outfit', sans-serif",
            fontWeight: 300,
            color: "rgba(200,175,90,.8)",
            fontStyle: "italic",
            maxWidth: 340,
            margin: "0 auto",
            display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: 3, overflow: "hidden",
          }}>
            {items[idx].description.charAt(0).toUpperCase() + items[idx].description.slice(1)}
          </p>
        )}
      </div>

      {/* Flèches + points — seulement si > 1 carte */}
      {items.length > 1 && (
        <div style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 20,
          marginTop: 8,
        }}>
          {/* Flèche précédent */}
          <button onClick={prev} style={btnStyle} aria-label="Précédent">
            <Fleche sens="gauche" />
          </button>

          {/* Points de navigation */}
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            {items.map((_, i) => (
              <button
                key={i}
                onClick={() => go(i, i > idx ? "next" : "prev")}
                style={{
                  width: i === idx ? 20 : 6,
                  height: 6, borderRadius: 3,
                  background: i === idx ? "rgba(200,175,90,.8)" : "rgba(241,235,219,.2)",
                  border: "none", cursor: "pointer", padding: 0,
                  transition: "all .3s ease",
                  flexShrink: 0,
                }}
              />
            ))}
          </div>

          {/* Flèche suivant */}
          <button onClick={next} style={btnStyle} aria-label="Suivant">
            <Fleche sens="droite" />
          </button>
        </div>
      )}
    </div>
  );
}

/** En SVG : le caractère « ← » n'est pas centré en hauteur dans toutes les polices. */
function Fleche({ sens }: { sens: "gauche" | "droite" }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor"
      strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={sens === "gauche" ? "M12 7H2M5.5 3.5 2 7l3.5 3.5" : "M2 7h10M8.5 3.5 12 7l-3.5 3.5"} />
    </svg>
  );
}

const btnStyle: React.CSSProperties = {
  width: 36, height: 36,
  borderRadius: "50%",
  border: "1px solid rgba(200,175,90,.25)",
  background: "rgba(200,175,90,.06)",
  color: "rgba(200,175,90,.8)",
  fontFamily: "'Outfit', sans-serif",
  fontSize: "1rem",
  cursor: "pointer",
  display: "flex", alignItems: "center", justifyContent: "center",
  transition: "all .2s ease",
  flexShrink: 0,
  padding: 0,
};

/* ── Page principale ────────────────────────────────────────────────────── */
export default function InMemoriam() {
  const [grouped, setGrouped] = useState<Record<number, Candidat[]>>({});
  const [years,   setYears]   = useState<number[]>([]);
  const [year,    setYear]    = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState<string | null>(null);

  const doLoad = async () => {
    setError(null); setLoading(true);
    try {
      const { data, error: e } = await supabase
        .from("candidats").select("*").not("ddd", "is", null);
      if (e) throw e;

      const g: Record<number, Candidat[]> = {};
      (data ?? []).forEach((c: Candidat) => {
        const y = annee(c.ddd!);
        if (!g[y]) g[y] = [];
        g[y].push(c);
      });

      const ly = Object.keys(g).map(Number).sort((a, b) => b - a);
      setGrouped(g); setYears(ly); setYear(ly.length ? lireAnnee(ly, ly[0]) : null);
    } catch { setError("Impossible de charger les données."); }
    finally  { setLoading(false); }
  };

  useEffect(() => { doLoad(); }, []);

  if (loading) return <div className="page-loading">Chargement…</div>;
  if (error)   return (
    <div className="page-error">
      <p>{error}</p>
      <button className="btn-retry" onClick={doLoad}>Réessayer</button>
    </div>
  );
  if (!year) return (
    <div className="page-wrapper">
      <div className="page-container">
        <p className="empty-state">Aucun décès enregistré.</p>
      </div>
    </div>
  );

  const liste = grouped[year] ?? [];

  return (
    <div style={{ background: "var(--bg)", paddingBottom: 20 }}>

      {/* ── EN-TÊTE ── */}
      <div style={{ padding: "28px 24px 24px", textAlign: "center" }}>
        <h1 style={{
          fontFamily: "'Outfit', sans-serif",
          fontSize: "clamp(2rem,5vw,3.2rem)",
          fontWeight: 900, lineHeight: 1,
          letterSpacing: "-1px", color: "var(--cream)", margin: "0 0 10px",
        }}>
          In Memoriam
        </h1>
        <p style={{
          fontFamily: "'Outfit', sans-serif",
          fontSize: ".7rem", fontWeight: 300,
          letterSpacing: "5px", textTransform: "uppercase",
          color: "rgba(200,175,90,.8)", margin: "0 0 18px",
        }}>
          Ils nous ont quittés
        </p>

        <SelecteurAnnees annees={years} annee={year} onChange={a => { setYear(a); ecrireAnnee(a); }} variante="or" debord={24} margeBas={0} />
      </div>

      {/* ── SÉPARATEUR ── */}
      <div style={{
        display: "flex", alignItems: "center", gap: 16,
        maxWidth: 400, margin: "0 auto 26px",
        padding: "0 24px",
      }}>
        <div style={{ flex: 1, height: 1, background: "linear-gradient(90deg, transparent, rgba(200,175,90,.25))" }} />
        <span style={{ fontFamily:"'Space Mono',monospace", fontSize:".7rem", color:"rgba(200,175,90,.8)", letterSpacing:"2px", whiteSpace:"nowrap" }}>
          {liste.length} DISPARU{liste.length > 1 ? "S" : ""}
        </span>
        <div style={{ flex: 1, height: 1, background: "linear-gradient(90deg, rgba(200,175,90,.25), transparent)" }} />
      </div>

      {/* ── CARROUSEL ── */}
      <div style={{ maxWidth: 420, margin: "0 auto", padding: "0 24px" }}>
        {/* key : remonte le carrousel à chaque année, sinon idx peut dépasser la nouvelle liste */}
        <Carousel key={year} items={liste} />
      </div>
    </div>
  );
}