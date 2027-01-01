// app/salle-attente/page.tsx
"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useSupabaseAuth } from "@/app/hooks/useSupabaseAuth";
import InvitationConnexion from "@/app/components/InvitationConnexion";
import { ecrireAnnee, lireAnnee } from "@/lib/anneeUrl";
import SearchOverlay from "@/app/components/SearchOverlay";
import SelecteurAnnees from "@/app/components/SelecteurAnnees";
import CandidatCard from "@/app/components/CandidatCard";
import CandidatCardModal from "@/app/components/CandidatCardModal";
import { coupDePoker as trouverCoupDePoker, calculAge, pointsPourAge, pariGagnant, pariEnCours, saisonEnCours } from "@/utils/fonctions";
import { Pari, CandidatRecherche } from "@/types";

/* ══ PAGE PRINCIPALE ═════════════════════════════════════════════════════ */
/** Nombre maximum de paris en cours par saison. */
const MAX_PARIS = 10;

export default function SalleAttente() {
  const { user, loading: authLoading } = useSupabaseAuth();
  const [profile,              setProfile]              = useState<{ display_name: string } | null>(null);
  const [victoiresClassement,  setVictoiresClassement]  = useState<number>(0);
  const [victoiresSaisons,     setVictoiresSaisons]     = useState<Set<number>>(new Set());
  const [paris,                setParis]                = useState<Pari[]>([]);
  const [selectedYear,  setSelectedYear]  = useState<number>(() => saisonEnCours());
  const [years,         setYears]         = useState<number[]>([]);
  const [loading,       setLoading]       = useState(true);
  const [error,         setError]         = useState<string | null>(null);
  const [confirmation,  setConfirmation]  = useState<string | null>(null);
  useEffect(() => {
    if (!confirmation) return;
    const t = setTimeout(() => setConfirmation(null), 4000);
    return () => clearTimeout(t);
  }, [confirmation]);
  const [searchOpen,    setSearchOpen]    = useState(false);
  const [screenW,      setScreenW]      = useState(800);

  useEffect(() => {
    const check = () => setScreenW(window.innerWidth);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);
  const [selected,      setSelected]      = useState<CandidatRecherche | null>(null);
  const yearInitialized = useRef(false);

  const loadParis = useCallback(async (userId: string) => {
    const { data, error: e } = await supabase.from("paris")
      .select("id, mort, saison, created_at, candidat_id, candidats ( id, nom, ddn, ddd, description, photo, wikidata_id )")
      .eq("joueur", userId);
    if (e) throw e;
    const data_ = (data ?? []) as unknown as Pari[];
    setParis(data_);
    const cur = saisonEnCours();
    const uy = [...new Set(data_.map(p => p.saison))].sort((a, b) => b - a);
    if (!uy.includes(cur)) uy.unshift(cur);
    setYears(uy);
    if (!yearInitialized.current) { setSelectedYear(lireAnnee(uy, cur)); yearInitialized.current = true; }
  }, []);

  const doInit = useCallback(async (userId: string) => {
    setError(null); setLoading(true);
    try {
      const { data: prof } = await supabase.from("profiles").select("display_name").eq("user_id", userId).maybeSingle();
      setProfile(prof);

      // Victoires au classement général (saisons terminées uniquement)
      const currentYear = saisonEnCours();
      const { data: victoiresData } = await supabase
        .from("victoires")
        .select("saison")
        .eq("joueur_id", userId)
        .eq("rang", 1)
        .lt("saison", currentYear);
      const saisons = (victoiresData ?? []).map((v: any) => v.saison as number);
      setVictoiresClassement(saisons.length);
      setVictoiresSaisons(new Set(saisons));

      await loadParis(userId);
    } catch { setError("Impossible de charger ta salle d'attente."); }
    finally { setLoading(false); }
  }, [loadParis]);

  useEffect(() => {
    if (!authLoading && user) doInit(user.id);
    else if (!authLoading && !user) setLoading(false);
  }, [authLoading, user, doInit]);

  const handleAdded = async () => {
    setConfirmation(selected?.nom ?? null);
    setSelected(null);
    setSelectedYear(saisonEnCours());
    if (user) { try { await loadParis(user.id); } catch {} }
  };

  if (authLoading || loading) return <div className="page-loading">Chargement…</div>;
  if (error) return (
    <div className="page-error">
      <p>{error}</p>
      <button className="btn-retry" onClick={() => user && doInit(user.id)}>Réessayer</button>
    </div>
  );
  if (!user) return (
    <InvitationConnexion texte="Connecte-toi pour retrouver ta salle d'attente." />
  );

  const parisForYear   = paris.filter(p => p.saison === selectedYear);
  const enCours        = parisForYear.filter(p => pariEnCours(p, p.candidats));
  const gagnants       = parisForYear.filter(p => pariGagnant(p, p.candidats));
  const enCoursAvecAge = enCours.map(p => ({ ...p, age: calculAge(p.candidats.ddn, p.candidats.ddd) }));
  const totalPoints    = gagnants.reduce((s, p) => s + pointsPourAge(calculAge(p.candidats.ddn, p.candidats.ddd)), 0);
  const coupDePoker    = trouverCoupDePoker(enCoursAvecAge);
  const moyenneAge     = enCoursAvecAge.length > 0 ? Math.round(enCoursAvecAge.reduce((s, p) => s + (p.age ?? 0), 0) / enCoursAvecAge.length) : 0;
  // Les nouveaux paris vont toujours sur la saison du jour, même si l'onglet
  // affiché est une saison passée ou si la page est restée ouverte à minuit.
  const saison         = saisonEnCours();
  const parisSaison    = paris.filter(p => p.saison === saison);
  const actifsSaison   = parisSaison.filter(p => pariEnCours(p, p.candidats)).length;
  // Un pari gagnant libère une place : seuls les paris en cours comptent.
  const salleComplete  = actifsSaison >= MAX_PARIS;
  // Les ajouts vont dans la saison en cours : rien à ajouter depuis une saison passée.
  const peutAjouter    = !salleComplete && selectedYear === saison;
  const existingIds    = parisSaison.map(p => p.candidats?.wikidata_id).filter(Boolean) as string[];

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)" }}>

      {/* ── Pari enregistré ── */}
      <div role="status" className={`pari-ok${confirmation ? " visible" : ""}`}>
        {confirmation && <><b>{confirmation}</b> rejoint ta salle d&apos;attente. <span>{actifsSaison}/{MAX_PARIS}</span></>}
      </div>

      {/* ── OVERLAY DE RECHERCHE ── */}
      {searchOpen && peutAjouter && (
        <SearchOverlay
          onSelect={c => setSelected(c)}
          onClose={() => setSearchOpen(false)}
        />
      )}

      {/* ── EN-TÊTE ── */}
      <div style={{ padding: "48px 0 0", textAlign: "center" }}>
        <h1 style={{
          fontFamily: "'Outfit', sans-serif",
          fontSize: "clamp(2rem,5vw,3.2rem)",
          fontWeight: 900, lineHeight: 1,
          letterSpacing: "-1px", color: "var(--cream)",
          marginBottom: 6,
        }}>
          Ma salle d&apos;attente
        </h1>
        {profile && (
          <div style={{ marginBottom: 28 }}>
            <p style={{
              fontFamily: "'Outfit', sans-serif",
              fontSize: ".7rem", fontWeight: 300,
              letterSpacing: "5px", textTransform: "uppercase",
              color: "rgba(219,135,143,.8)", marginBottom: victoiresClassement > 0 ? 8 : 0,
            }}>
              {profile.display_name}
            </p>
            {victoiresClassement > 0 && (
              <div style={{ display: "flex", justifyContent: "center", gap: 4 }}>
                {Array.from({ length: victoiresClassement }).map((_, i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={i}
                    src="/etoile.png"
                    alt="victoire"
                    title={`${victoiresClassement} victoire${victoiresClassement > 1 ? "s" : ""} au classement général`}
                    style={{ width: 14, height: 14, objectFit: "contain", opacity: 0.85 }}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        <SelecteurAnnees annees={years} annee={selectedYear} onChange={a => { setSelectedYear(a); ecrireAnnee(a); }} anneesGagnees={victoiresSaisons} />
      </div>

      {/* ── STATS ── grille responsive ── */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: 10,
        maxWidth: 500,
        margin: "0 auto 36px",
        padding: "0 16px",
      }}>
        <StatTile value={totalPoints} label={`Pt${totalPoints > 1 ? "s" : ""} en ${selectedYear}`} accent />
        <StatTile value={moyenneAge ? `${moyenneAge} ans` : "—"} label="Moyenne d'âge" />
        {coupDePoker && (
          <StatTile
            value={coupDePoker.candidats.nom.split(" ").slice(-1)[0]}
            label={`Coup de poker · ${coupDePoker.age} ans`}
            small
            wide
          />
        )}
      </div>

      {/* ── BOUTON RECHERCHE ── masqué si la salle est complète ou la saison passée ── */}
      {peutAjouter && (
        <div style={{ maxWidth: 480, margin: "0 auto 52px", padding: "0 20px" }}>
          <p style={{
            fontFamily: "'Outfit', sans-serif",
            fontSize: ".7rem", fontWeight: 300,
            letterSpacing: "3px", textTransform: "uppercase",
            color: "rgba(241,235,219,.55)",
            textAlign: "center", marginBottom: 12,
          }}>
            Ajouter un candidat
          </p>
          <button
            onClick={() => setSearchOpen(true)}
            style={{
              width: "100%", padding: "16px 20px",
              display: "flex", alignItems: "center", justifyContent: "space-between",
              fontFamily: "'Outfit', sans-serif", fontSize: ".9rem", fontWeight: 400,
              background: "rgba(241,235,219,.04)",
              border: "1px solid rgba(241,235,219,.12)",
              borderRadius: 40, color: "rgba(241,235,219,.55)",
              cursor: "pointer",
              transition: "border-color .2s, background .2s, color .2s",
            }}
            onMouseOver={e => {
              const el = e.currentTarget;
              el.style.borderColor = "rgba(219,135,143,.45)";
              el.style.background  = "rgba(241,235,219,.06)";
              el.style.color       = "rgba(241,235,219,.5)";
            }}
            onMouseOut={e => {
              const el = e.currentTarget;
              el.style.borderColor = "rgba(241,235,219,.12)";
              el.style.background  = "rgba(241,235,219,.04)";
              el.style.color       = "rgba(241,235,219,.3)";
            }}
          >
            <span>Rechercher une personnalité vivante…</span>
            <span style={{ color: "rgba(241,235,219,.55)", fontSize: "1.1rem" }}>⌕</span>
          </button>
        </div>
      )}

      {/* ── CARTES ── */}
      <div style={{ padding: "0 24px 60px", maxWidth: 1200, margin: "0 auto" }}>
        <SectionHeader label="Paris en cours" count={enCours.length} max={MAX_PARIS} />
        {enCours.length === 0 ? (
          <EmptySection label={`Aucun pari en cours pour ${selectedYear}.`} cta={!peutAjouter ? undefined : "Clique sur le champ ci-dessus pour ajouter une personnalité."} />
        ) : (
          <CardGrid items={enCours.map(p => p.candidats)} screenW={screenW} />
        )}

        <SectionHeader label="Paris gagnants" count={gagnants.length} style={{ marginTop: 60 }} />
        {gagnants.length === 0 ? (
          <EmptySection label={`Aucun pari gagnant en ${selectedYear} pour l'instant.`} />
        ) : (
          <CardGrid items={gagnants.map(p => p.candidats)} screenW={screenW} />
        )}
      </div>

      {selected && (
        <CandidatCardModal
          candidat={selected}
          onClose={() => setSelected(null)}
          user={user}
          saison={saison}
          parisEnCours={actifsSaison}
          existingPariIds={existingIds}
          onCandidatAdded={handleAdded}
        />
      )}
    </div>
  );
}

/* ── Grille de cartes : 2 colonnes sur mobile avec scale, flex sur desktop ── */
function CardGrid({ items, screenW }: { items: any[]; screenW: number }) {
  const CARD_W    = 210;
  const CARD_H    = 300;
  const GAP       = 12;
  const PAD       = 32; // padding total gauche+droite
  const COLS      = 2;
  // Espace disponible pour 2 cartes + 1 gap
  const available = screenW - PAD - GAP;
  const colW      = available / COLS;
  // Scale pour que la carte tienne dans la colonne
  const scale     = colW < CARD_W ? Math.max(0.45, colW / CARD_W) : 1;
  const isMobile  = scale < 1;

  if (!isMobile) {
    // Desktop : flex wrap centré normal
    return (
      <div style={{ display:"flex", flexWrap:"wrap", gap:20, justifyContent:"center", marginBottom:8 }}>
        {items.map((c: any) => <CandidatCard key={c.id} candidat={c} />)}
      </div>
    );
  }

  // Mobile : grille 2 colonnes avec scale
  const scaledW = Math.round(CARD_W * scale);
  const scaledH = Math.round(CARD_H * scale);
  const rowGap  = Math.round(GAP * scale);

  return (
    <div style={{
      display: "grid",
      gridTemplateColumns: `repeat(${COLS}, ${scaledW}px)`,
      gap: `${rowGap}px ${GAP}px`,
      justifyContent: "center",
      marginBottom: 8,
    }}>
      {items.map((cand: any) => (
        <div key={cand.id} style={{ width: scaledW, height: scaledH, position:"relative", overflow:"visible" }}>
          <div style={{
            position: "absolute", top: 0, left: 0,
            transformOrigin: "top left",
            transform: `scale(${scale})`,
          }}>
            <CandidatCard candidat={cand} />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ── Composants locaux ───────────────────────────────────────────────────── */
function StatTile({ value, label, accent = false, small = false, wide = false }: {
  value: string | number; label: string; accent?: boolean; small?: boolean; wide?: boolean;
}) {
  return (
    <div style={{
      gridColumn: wide ? "1 / -1" : undefined,
      flexShrink: 0,
      minWidth: 120,
      background: accent ? "rgba(219,135,143,.1)" : "rgba(241,235,219,.03)",
      border: `1px solid ${accent ? "rgba(219,135,143,.22)" : "rgba(241,235,219,.07)"}`,
      borderRadius: 14,
      padding: "16px 20px",
      textAlign: "center",
      display: "flex", flexDirection: "column", justifyContent: "center", gap: 4,
    }}>
      <div style={{
        fontFamily: "'Outfit',sans-serif",
        fontSize: small ? ".9rem" : "1.5rem",
        fontWeight: 800, lineHeight: 1,
        color: accent ? "var(--rose)" : "var(--cream)",
      }}>
        {value}
      </div>
      <div style={{
        fontFamily: "'Outfit',sans-serif",
        fontSize: ".7rem", fontWeight: 300,
        letterSpacing: "1px", textTransform: "uppercase",
        color: "rgba(241,235,219,.55)",
        marginTop: 2,
      }}>
        {label}
      </div>
    </div>
  );
}

function SectionHeader({ label, count, max, style: s = {} }: {
  label: string; count: number; max?: number; style?: React.CSSProperties;
}) {
  return (
    <div style={{ display:"flex", alignItems:"center", gap:14, marginBottom:24, ...s }}>
      <h2 style={{ fontFamily:"'Outfit',sans-serif", fontSize:"1rem", fontWeight:700, color:"var(--cream)", margin:0 }}>{label}</h2>
      <div style={{ flex:1, height:1, background:"linear-gradient(90deg, rgba(241,235,219,.12), transparent)" }} />
      <span style={{ fontFamily:"'Outfit',sans-serif", fontSize:".7rem", fontWeight:600, color:"rgba(219,135,143,.8)", background:"rgba(219,135,143,.1)", border:"1px solid rgba(219,135,143,.2)", borderRadius:20, padding:"3px 10px" }}>
        {count}{max ? `/${max}` : ""}
      </span>
    </div>
  );
}

function EmptySection({ label, cta }: { label: string; cta?: string }) {
  return (
    <div style={{ textAlign:"center", padding:"32px 0", borderRadius:16, background:"rgba(241,235,219,.02)", border:"1px dashed rgba(241,235,219,.08)", marginBottom:8 }}>
      <p style={{ fontFamily:"'Outfit',sans-serif", fontSize:".88rem", fontWeight:300, color:"rgba(241,235,219,.55)" }}>{label}</p>
      {cta && <p style={{ fontFamily:"'Outfit',sans-serif", fontSize:".72rem", fontWeight:300, color:"rgba(241,235,219,.55)", marginTop:6 }}>{cta}</p>}
    </div>
  );
}