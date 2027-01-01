// lib/analytics.ts
// Mesure d'audience PostHog (navigateur). Sans les variables d'environnement
// POSTHOG_* (exposées par next.config.ts), rien n'est chargé ni envoyé.
import posthog, { type CaptureResult } from "posthog-js";

type Evenement = "inscription" | "connexion" | "pari_ajoute";

// Les liens Supabase (confirmation d'email, mot de passe oublié) ramènent sur
// le site avec un jeton de session après le « # » : il ne doit jamais partir.
export function retirerFragments<T>(valeur: T): T {
  if (typeof valeur === "string") {
    return (/^https?:\/\//i.test(valeur) ? valeur.split("#")[0] : valeur) as T;
  }
  if (Array.isArray(valeur)) return valeur.map(retirerFragments) as T;
  if (valeur && Object.getPrototypeOf(valeur) === Object.prototype) {
    return Object.fromEntries(
      Object.entries(valeur).map(([cle, v]) => [cle, retirerFragments(v)])
    ) as T;
  }
  return valeur;
}

export function demarrerAnalytics() {
  const token = process.env.POSTHOG_PROJECT_TOKEN;
  const host = process.env.POSTHOG_HOST;
  if (!token || !host) return;

  posthog.init(token, {
    api_host: host,
    defaults: "2026-08-30",
    // Ni cookie ni stockage local : un visiteur non connecté est compté comme
    // nouveau à chaque rechargement complet de la page.
    persistence: "memory",
    person_profiles: "identified_only",
    disable_session_recording: true,
    before_send: (evenement: CaptureResult | null) =>
      evenement && {
        ...evenement,
        properties: retirerFragments(evenement.properties),
        $set: retirerFragments(evenement.$set),
        $set_once: retirerFragments(evenement.$set_once),
      },
  });
}

export function suivre(evenement: Evenement, proprietes?: Record<string, string | number | boolean>) {
  if (posthog.__loaded) posthog.capture(evenement, proprietes);
}

/** Relie les événements au joueur par son identifiant Supabase (ni email ni pseudo). */
export function identifierJoueur(userId: string) {
  if (posthog.__loaded && posthog.get_distinct_id() !== userId) posthog.identify(userId);
}

export function oublierJoueur() {
  if (posthog.__loaded) posthog.reset();
}
