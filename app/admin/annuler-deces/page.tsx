// app/admin/annuler-deces/page.tsx
"use client";

import { useEffect, useState } from "react";
import { formatFr } from "@/utils/fonctions";

interface Reponse { nom?: string; statut?: "a_confirmer" | "annule" | "deja_annule"; error?: string }

async function appeler(confirmer: boolean): Promise<Reponse> {
  const params = Object.fromEntries(new URLSearchParams(window.location.hash.slice(1)));
  try {
    const res = await fetch("/api/admin/annuler-deces", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...params, confirmer }),
    });
    return await res.json();
  } catch {
    return { error: "Connexion impossible, réessaie" };
  }
}

export default function AnnulerDeces() {
  const [reponse, setReponse] = useState<Reponse | null>(null);
  const [ddd, setDdd] = useState("");
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    appeler(false).then(r => {
      setDdd(new URLSearchParams(window.location.hash.slice(1)).get("ddd") ?? "");
      setReponse(r);
    });
  }, []);

  if (!reponse) return <div className="page-loading">Chargement…</div>;
  const { nom, statut, error } = reponse;

  return (
    <div className="invitation">
      {error && <p>{error}</p>}
      {statut === "a_confirmer" && <>
        <p><b>{nom}</b> est noté comme décédé le {formatFr(ddd)}.</p>
        <p>Annuler retire les points marqués, recalcule le classement et remet ses paris en cours.</p>
        <button className="invitation-btn" disabled={envoi}
          onClick={async () => { setEnvoi(true); setReponse(await appeler(true)); setEnvoi(false); }}>
          {envoi ? "Annulation…" : "Annuler ce décès"}
        </button>
      </>}
      {statut === "annule" && <p><b>{nom}</b> est de nouveau en vie. Pense à corriger aussi Wikidata, sinon le décès sera redétecté cette nuit.</p>}
      {statut === "deja_annule" && <p>Ce décès n&apos;est plus enregistré pour <b>{nom}</b> : il n&apos;y a rien à annuler.</p>}
    </div>
  );
}
