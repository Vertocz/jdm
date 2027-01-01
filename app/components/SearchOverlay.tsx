// app/components/SearchOverlay.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchCandidats } from "@/app/hooks/useSearchCandidats";
import { CandidatRecherche } from "@/types";
import { calculAge, formatFr, formatNomCarte, pointsPourAge } from "@/utils/fonctions";

/* ══ Carte de résultat de recherche (style panini complet) ═══════════════ */
function SearchResultCard({
  candidat,
  onClick,
  animDelay,
}: {
  candidat: CandidatRecherche;
  onClick: () => void;
  animDelay: number;
}) {
  const age  = calculAge(candidat.ddn, null);
  const pts  = pointsPourAge(age);
  const { display, fontSize, letterSpacing } = formatNomCarte(candidat.nom);
  const photoUrl = candidat.photo
    ? `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(candidat.photo.replace(/ /g, "_"))}`
    : null;

  return (
    <div
      onClick={onClick}
      style={{
        cursor: "pointer",
        opacity: 0,
        transform: "translateY(20px) scale(.96)",
        animation: `srCardIn .35s cubic-bezier(.23,1,.32,1) ${animDelay}ms forwards`,
      }}
    >
      <div
        className="panini-card"
        style={{ transition: "transform .3s cubic-bezier(.23,1,.32,1), box-shadow .3s ease" }}
        onMouseOver={e => {
          (e.currentTarget as HTMLElement).style.transform = "translateY(-10px) scale(1.025)";
          (e.currentTarget as HTMLElement).style.boxShadow = "0 12px 40px rgba(219,135,143,.25), 0 30px 80px rgba(0,0,0,.5)";
        }}
        onMouseOut={e => {
          (e.currentTarget as HTMLElement).style.transform = "";
          (e.currentTarget as HTMLElement).style.boxShadow = "";
        }}
      >
        <div className="pc-bg" />
        <div className="pc-strip">
          <span className="pc-vname" style={{ fontSize, letterSpacing }}>{display}</span>
        </div>

        <div className="pc-photo-zone">
          <div className="pc-placeholder" id={`sr-ph-${candidat.id}`}>◆</div>
          {photoUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={photoUrl}
              alt={candidat.nom}
              onLoad={e => {
                (e.target as HTMLImageElement).style.display = "block";
                const ph = document.getElementById(`sr-ph-${candidat.id}`);
                if (ph) ph.style.display = "none";
              }}
              onError={e => { (e.target as HTMLImageElement).style.display = "none"; }}
              style={{
                display: "none", position: "absolute", inset: 0,
                width: "100%", height: "100%",
                objectFit: "cover", objectPosition: "center top",
              }}
            />
          )}
        </div>

        <div className="pc-pts">
          <span className="pn">{pts}</span>
          <span className="pl">{pts > 1 ? "pts" : "pt"}</span>
        </div>

        <div className="pc-info">
          <div className="pc-dates">
            <div className="pc-date-item">
              <span className="pc-date-lbl">Naissance</span>
              <span className="pc-date-val">{formatFr(candidat.ddn)}</span>
            </div>
          </div>
          {age !== null && <div className="pc-age">{age} ans</div>}
          {candidat.description && (
            <p style={{
              fontFamily: "'Outfit', sans-serif",
              fontSize: ".5rem", fontWeight: 300,
              color: "rgba(241,235,219,.6)",
              fontStyle: "italic", lineHeight: 1.4,
              marginTop: 3,
              overflow: "hidden",
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
            } as React.CSSProperties}>
              {candidat.description.charAt(0).toUpperCase() + candidat.description.slice(1)}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

/* ══ OVERLAY DE RECHERCHE ════════════════════════════════════════════════ */
export default function SearchOverlay({
  onSelect,
  onClose,
}: {
  onSelect: (c: CandidatRecherche) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const [echelle, setEchelle] = useState(1);
  const { suggestions, loading } = useSearchCandidats(query);

  useEffect(() => {
    // Focus auto sur le champ dès l'ouverture
    const t = setTimeout(() => inputRef.current?.focus(), 50);
    return () => clearTimeout(t);
  }, []);

  // Mobile : deux cartes par ligne (210 px de large à l'échelle 1)
  useEffect(() => {
    const maj = () => setEchelle(window.innerWidth > 640 ? 1 : Math.min(1, (window.innerWidth - 32 - 12) / 2 / 210));
    maj();
    window.addEventListener("resize", maj);
    return () => window.removeEventListener("resize", maj);
  }, []);

  // La page derrière ne défile pas pendant la recherche
  useEffect(() => {
    const avant = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = avant; };
  }, []);

  // Echap pour fermer
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const handleSelect = (c: CandidatRecherche) => {
    onSelect(c);
    onClose();
  };

  const hasQuery    = query.trim().length >= 2;
  const hasResults  = suggestions.length > 0;

  return (
    <>
      <style>{`
        @keyframes srOverlayIn {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
        @keyframes srPanelIn {
          from { opacity: 0; transform: translateY(-16px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes srCardIn {
          from { opacity: 0; transform: translateY(20px) scale(.96); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
        .sr-input:focus { outline: none; }
        .sr-input::placeholder { color: rgba(241,235,219,.55); }
        .sr-input:-webkit-autofill { -webkit-box-shadow: 0 0 0 999px rgba(13,13,24,0) inset !important; }
      `}</style>

      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: "fixed", inset: 0, zIndex: 1100,
          background: "rgba(8,8,16,.92)",
          backdropFilter: "blur(12px)",
          animation: "srOverlayIn .25s ease forwards",
        }}
      />

      {/* Panel */}
      <div
        style={{
          position: "fixed", inset: 0, zIndex: 1200,
          display: "flex", flexDirection: "column", alignItems: "center",
          paddingTop: "clamp(64px, 10vh, 80px)",
          animation: "srPanelIn .3s cubic-bezier(.23,1,.32,1) forwards",
          pointerEvents: "none",
        }}
      >
        <button className="recherche-fermer" onClick={onClose} aria-label="Fermer la recherche">✕</button>

        {/* Champ de recherche géant */}
        <div
          style={{
            width: "100%", maxWidth: 680,
            padding: "0 24px",
            pointerEvents: "auto",
          }}
          onClick={e => e.stopPropagation()}
        >
          <div style={{ position: "relative" }}>
            {/* Requête en grand en filigrane */}
            {query && (
              <div style={{
                position: "absolute",
                top: "50%", left: 0, right: 48,
                transform: "translateY(-50%)",
                fontFamily: "'Outfit', sans-serif",
                fontSize: "clamp(2.5rem, 8vw, 5rem)",
                fontWeight: 900,
                letterSpacing: "-2px",
                color: "rgba(241,235,219,.04)",
                pointerEvents: "none",
                userSelect: "none",
                overflow: "hidden",
                whiteSpace: "nowrap",
                textOverflow: "clip",
              }}>
                {query}
              </div>
            )}

            <input
              ref={inputRef}
              className="sr-input"
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Rechercher une personnalité vivante…"
              autoComplete="off"
              style={{
                width: "100%",
                padding: "20px 56px 20px 0",
                fontFamily: "'Outfit', sans-serif",
                fontSize: "clamp(1.4rem, 4vw, 2.2rem)",
                fontWeight: 700,
                letterSpacing: "-0.5px",
                background: "transparent",
                border: "none",
                borderBottom: "2px solid rgba(219,135,143,.4)",
                color: "var(--cream)",
                caretColor: "var(--rose)",
              }}
            />

            {/* Indicateur de chargement / icône */}
            <div style={{
              position: "absolute", right: 4, top: "50%",
              transform: "translateY(-50%)",
            }}>
              {loading ? (
                <div style={{
                  width: 20, height: 20,
                  border: "2px solid rgba(219,135,143,.25)",
                  borderTopColor: "var(--rose)",
                  borderRadius: "50%",
                  animation: "hSpin .7s linear infinite",
                }} />
              ) : (
                <span style={{ color: "rgba(241,235,219,.55)", fontSize: "1.4rem" }}>⌕</span>
              )}
            </div>
          </div>

          {/* Hint sous la barre */}
          <p className="recherche-echap" style={{
            fontFamily: "'Outfit', sans-serif",
            fontSize: ".7rem", fontWeight: 300,
            letterSpacing: "2px", textTransform: "uppercase",
            color: "rgba(241,235,219,.55)",
            marginTop: 10,
            textAlign: "right",
          }}>
            Échap pour fermer
          </p>
        </div>

        {/* Résultats en cartes */}
        {hasQuery && (
          <div
            className="recherche-resultats"
            onClick={e => { if (!(e.target as HTMLElement).closest(".recherche-carte")) onClose(); }}
          >
            {hasResults ? (
              <div style={{
                display: "flex",
                flexWrap: "wrap",
                gap: echelle < 1 ? 12 : 20,
                justifyContent: "center",
                padding: echelle < 1 ? "8px 16px 60px" : "16px 24px 60px",
                maxWidth: 1200,
                margin: "0 auto",
              }}>
                {suggestions.map((c, i) => (
                  <div key={c.id} className="recherche-carte" style={{ width: 210 * echelle, height: 300 * echelle }}>
                    <div style={{ width: 210, transform: `scale(${echelle})`, transformOrigin: "top left" }}>
                      <SearchResultCard candidat={c} onClick={() => handleSelect(c)} animDelay={i * 60} />
                    </div>
                  </div>
                ))}
              </div>
            ) : !loading && (
              <p style={{
                fontFamily: "'Outfit', sans-serif",
                fontSize: ".78rem", fontWeight: 300,
                letterSpacing: "2px", textTransform: "uppercase",
                color: "rgba(241,235,219,.55)",
                textAlign: "center",
                marginTop: 40,
              }}>
                Aucune personnalité vivante trouvée
              </p>
            )}
          </div>
        )}
      </div>
    </>
  );
}
