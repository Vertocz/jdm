// app/hooks/useOuvrirAuth.ts
import { useEffect } from "react";

type Mode = "signin" | "signup";
const EVENEMENT = "jdm:auth";

/** Ouvre le panneau de connexion ou d'inscription depuis n'importe quelle page. */
export function ouvrirAuth(mode: Mode) {
  window.dispatchEvent(new CustomEvent<Mode>(EVENEMENT, { detail: mode }));
}

/** À utiliser par le composant qui affiche le panneau. */
export function useOuvrirAuth(onOuvrir: (mode: Mode) => void) {
  useEffect(() => {
    const handler = (e: Event) => onOuvrir((e as CustomEvent<Mode>).detail);
    window.addEventListener(EVENEMENT, handler);
    return () => window.removeEventListener(EVENEMENT, handler);
  }, [onOuvrir]);
}
