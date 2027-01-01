// app/api/admin/annuler-deces/route.ts
//
// POST { id, ddd, sig, confirmer? } — lien reçu par l'administrateur.
// Sans « confirmer », renvoie seulement le nom du candidat.
// Avec : le candidat redevient vivant, ses paris de la saison repassent en
// cours et le classement est recalculé (fonction SQL annuler_deces).

import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabaseServerClient';
import { signatureValide } from '@/lib/annulationDeces';

export async function POST(request: NextRequest): Promise<NextResponse> {
  const body = await request.json().catch(() => null);
  const id = Number(body?.id);
  const ddd = body?.ddd, sig = body?.sig;
  if (!Number.isInteger(id) || typeof ddd !== 'string' || typeof sig !== 'string' || !signatureValide(id, ddd, sig)) {
    return NextResponse.json({ error: 'Lien invalide' }, { status: 403 });
  }

  const supabase = createServerClient();
  const { data: candidat, error } = await supabase
    .from('candidats').select('nom, ddd').eq('id', id).maybeSingle();
  if (error) {
    console.error('[annuler-deces] lecture :', error);
    return NextResponse.json({ error: 'Une erreur est survenue, réessaie' }, { status: 500 });
  }
  if (!candidat) return NextResponse.json({ error: 'Candidat introuvable' }, { status: 404 });
  if (candidat.ddd !== ddd) return NextResponse.json({ nom: candidat.nom, statut: 'deja_annule' });
  if (body.confirmer !== true) return NextResponse.json({ nom: candidat.nom, statut: 'a_confirmer' });

  const { error: ae } = await supabase.rpc('annuler_deces', { p_candidat: id, p_ddd: ddd });
  if (ae) {
    console.error('[annuler-deces] annulation :', ae);
    return NextResponse.json({ error: "L'annulation a échoué, rien n'a été modifié" }, { status: 500 });
  }
  return NextResponse.json({ nom: candidat.nom, statut: 'annule' });
}
