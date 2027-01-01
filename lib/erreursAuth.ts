// lib/erreursAuth.ts — messages français pour les erreurs Supabase Auth

const MESSAGES: Record<string, string> = {
  invalid_credentials: "Email ou mot de passe incorrect",
  email_not_confirmed: "Ton adresse n'est pas encore confirmée : clique sur le lien reçu par email (regarde aussi les indésirables)",
  user_already_exists: "Cet email est déjà utilisé",
  email_exists: "Cet email est déjà utilisé",
  email_address_invalid: "Email invalide",
  weak_password: "Ce mot de passe est trop simple, choisis-en un autre",
  same_password: "C'est déjà ton mot de passe actuel, choisis-en un autre",
  signup_disabled: "Les inscriptions sont fermées pour le moment",
  over_request_rate_limit: "Trop de tentatives, réessaie dans quelques minutes",
  over_email_send_rate_limit: "Trop d'emails envoyés, réessaie un peu plus tard",
  session_not_found: "Ta session a expiré, reconnecte-toi",
};

export function messageErreurAuth(err: unknown): string {
  const e = (err ?? {}) as { code?: string; name?: string; status?: number };
  if (e.code && MESSAGES[e.code]) return MESSAGES[e.code];
  if (e.name === "AuthRetryableFetchError" || err instanceof TypeError) {
    return "Connexion impossible pour le moment, vérifie ton réseau et réessaie";
  }
  if (e.status === 429) return MESSAGES.over_request_rate_limit;
  return "Une erreur est survenue, réessaie";
}
