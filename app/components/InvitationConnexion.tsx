// app/components/InvitationConnexion.tsx
"use client";

import { ouvrirAuth } from "@/app/hooks/useOuvrirAuth";

/** Page réservée aux joueurs connectés : explique pourquoi et propose d'entrer. */
export default function InvitationConnexion({ texte }: { texte: string }) {
  return (
    <div className="invitation">
      <p>{texte}</p>
      <button className="invitation-btn" onClick={() => ouvrirAuth("signin")}>Se connecter</button>
      <button className="invitation-lien" onClick={() => ouvrirAuth("signup")}>Pas encore de compte ? <span>Inscris-toi</span></button>
    </div>
  );
}
