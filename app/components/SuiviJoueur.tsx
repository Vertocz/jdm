// app/components/SuiviJoueur.tsx
"use client";

import { useEffect } from "react";
import { supabase } from "@/lib/supabaseClient";
import { identifierJoueur, oublierJoueur } from "@/lib/analytics";

/** Associe la mesure d'audience au joueur connecté, et l'oublie à la déconnexion. */
export default function SuiviJoueur() {
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") oublierJoueur();
      else if (session?.user) identifierJoueur(session.user.id);
    });
    return () => subscription.unsubscribe();
  }, []);

  return null;
}
