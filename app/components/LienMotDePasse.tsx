// app/components/LienMotDePasse.tsx
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

// Écoute dès le chargement du module : Supabase peut lire le lien et émettre
// l'événement avant que React ait monté le composant.
let recuperation = false;
let prevenir: (() => void) | null = null;
if (typeof window !== "undefined") {
  supabase.auth.onAuthStateChange(event => {
    if (event === "PASSWORD_RECOVERY") { recuperation = true; prevenir?.(); }
    if (event === "SIGNED_OUT" || event === "USER_UPDATED") recuperation = false;
  });
}

/** Le joueur vient-il d'ouvrir un lien « mot de passe oublié » valide ? */
export const recuperationEnCours = () => recuperation;

/**
 * Supabase renvoie vers la page d'accueil quand l'adresse demandée n'est pas
 * autorisée : où qu'il arrive, le joueur est conduit vers /reset-password.
 */
export default function LienMotDePasse() {
  const router = useRouter();

  useEffect(() => {
    if (new URLSearchParams(window.location.hash.slice(1)).has("error_code")) {
      // Rechargement complet : passe avant les redirections des pages réservées.
      window.location.replace("/reset-password?lien=invalide");
      return;
    }
    const versFormulaire = () => {
      if (window.location.pathname !== "/reset-password") router.replace("/reset-password");
    };
    if (recuperation) versFormulaire();
    prevenir = versFormulaire;
    return () => { prevenir = null; };
  }, [router]);

  return null;
}
