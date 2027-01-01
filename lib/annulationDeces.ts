// lib/annulationDeces.ts
//
// Lien « Annuler ce décès » envoyé à l'administrateur. Il est signé avec
// CRON_SECRET : sans la signature, l'API refuse. Les paramètres sont placés
// après le « # » pour ne partir ni dans les journaux ni dans PostHog.

import { createHmac, timingSafeEqual } from 'crypto';

function signer(id: number, ddd: string): string | null {
  const secret = process.env.CRON_SECRET;
  if (!secret) return null;
  return createHmac('sha256', secret).update(`annuler-deces:${id}:${ddd}`).digest('hex');
}

export function lienAnnulation(baseUrl: string, id: number, ddd: string): string | null {
  const sig = signer(id, ddd);
  return sig && `${baseUrl}/admin/annuler-deces#${new URLSearchParams({ id: String(id), ddd, sig })}`;
}

export function signatureValide(id: number, ddd: string, sig: string): boolean {
  const attendue = signer(id, ddd);
  if (!attendue) return false;
  const a = Buffer.from(attendue), b = Buffer.from(sig);
  return a.length === b.length && timingSafeEqual(a, b);
}
