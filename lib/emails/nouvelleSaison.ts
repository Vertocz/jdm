// lib/emails/nouvelleSaison.ts
//
// Email d'ouverture de saison : vainqueur de la saison passée, mosaïque des
// personnalités mortes pendant l'année, invitation à remplir sa salle d'attente.
// Les vrais carrousels ne fonctionnent pas dans la plupart des messageries
// (Gmail, Outlook) : les cartes sont donc disposées en grille.

import { escapeHtml } from '@/lib/deathCard';
import { JOURS, MOIS, type StatsDeces } from '@/lib/statsDeces';

export interface Vainqueur {
  display_name: string;
  total_points: number;
  /** Paris gagnants de la saison, du plus au moins rentable. */
  gagnants: { nom: string; points: number }[];
}

export interface MortDeLAnnee {
  id: number;
  nom: string;
}

export interface Obstine {
  id: number;
  nom: string;
  age: number | null;
  paris: number;
}

const OR = '#c8af5a';
const CREME = '#f1ebdb';
const ROSE = '#db878f';
const PAR_LIGNE = 4;

const s = (n: number, mot: string) => `${n} ${mot}${n > 1 ? 's' : ''}`;

/** « A », « A et B », « A, B et C ». */
function joindre(noms: string[]): string {
  return noms.length <= 1 ? (noms[0] ?? '') : `${noms.slice(0, -1).join(', ')} et ${noms[noms.length - 1]}`;
}

function blocVainqueur(vainqueurs: Vainqueur[], saisonPassee: number): string {
  if (vainqueurs.length === 0) {
    return `<p style="margin:0 0 32px;font-size:0.9rem;color:rgba(241,235,219,0.6);line-height:1.7;">${saisonPassee} est terminée, et personne n'a marqué de point. Tout le monde repart à égalité.</p>`;
  }
  const exAequo = vainqueurs.length > 1;
  const noms = vainqueurs.map(v => `
      <div style="margin:6px 0;font-size:${exAequo ? '1.9rem' : '2.6rem'};line-height:1.15;font-weight:900;letter-spacing:-1px;color:${OR};word-break:break-word;">${escapeHtml(v.display_name)}</div>`).join('');
  const gagnants = exAequo || vainqueurs[0].gagnants.length === 0 ? '' : `
      <div style="margin-top:8px;font-size:0.85rem;line-height:1.6;color:rgba(241,235,219,0.7);">Grâce à ${joindre(vainqueurs[0].gagnants.map(g => `${escapeHtml(g.nom)} (${g.points})`))}</div>`;
  return `<table width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 32px;"><tr>
    <td align="center" style="padding:26px 16px;border:2px solid ${OR};border-radius:16px;background:#25221d;">
      <div style="font-size:0.75rem;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:${CREME};">${exAequo ? 'Champions' : 'Remporte la saison'} ${saisonPassee}${exAequo ? ', ex æquo' : ''}</div>${noms}
      <div style="font-size:1.1rem;font-weight:700;color:${CREME};">${s(vainqueurs[0].total_points, 'point')}</div>${gagnants}
    </td></tr></table>`;
}

function blocMorts(morts: MortDeLAnnee[], saisonPassee: number, url: string): string {
  if (morts.length === 0) return '';
  const cellules = morts.map(m => `
      <td class="jdm-c" width="25%" align="center" style="padding:3px;">
        <a href="${url}/candidat/${m.id}">
          <img class="jdm-i" src="${url}/api/og/card?id=${m.id}" width="120" alt="${escapeHtml(m.nom)}"
            style="display:block;width:100%;max-width:120px;height:auto;border-radius:10px;border:0;">
        </a>
      </td>`);
  while (cellules.length % PAR_LIGNE !== 0) cellules.push('<td class="jdm-v" width="25%"></td>');
  const lignes: string[] = [];
  for (let i = 0; i < cellules.length; i += PAR_LIGNE) {
    lignes.push(`<tr>${cellules.slice(i, i + PAR_LIGNE).join('')}</tr>`);
  }

  return `<p style="margin:0 0 4px;font-size:0.72rem;font-weight:600;color:${ROSE};letter-spacing:2px;text-transform:uppercase;">
      Ils nous ont quittés en ${saisonPassee}
    </p>
    <p style="margin:0 0 14px;font-size:0.72rem;color:rgba(241,235,219,0.3);">${s(morts.length, 'personnalité')}</p>
    <table class="jdm-cartes" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 8px;">${lignes.join('')}</table>
    <p style="margin:0 0 32px;text-align:center;font-size:0.75rem;">
      <a href="${url}/in-memoriam" style="color:rgba(241,235,219,0.45);">Voir l'In memoriam</a>
    </p>`;
}

const titreBloc = (texte: string, sousTitre: string) => `
    <p style="margin:0 0 4px;font-size:0.72rem;font-weight:600;color:${OR};letter-spacing:2px;text-transform:uppercase;">${texte}</p>
    <p style="margin:0 0 16px;font-size:0.85rem;color:rgba(241,235,219,0.65);line-height:1.6;">${sousTitre}</p>`;

const fort = (texte: string) => `<strong style="color:${CREME};">${texte}</strong>`;

/** Barres en tableau : ni SVG ni CSS avancé, refusés par Gmail et Outlook. */
function blocMois({ parMois, total }: StatsDeces): string {
  const max = Math.max(...parMois);
  const tetes = MOIS.filter((_, i) => parMois[i] === max);
  const barres = parMois.map((n, i) => `
      <td valign="bottom" align="center" style="padding:0 2px;">
        <div style="font-size:12px;font-weight:700;color:${CREME};line-height:20px;">${n || ''}</div>
        <div style="height:${Math.max(2, Math.round(n / max * 80))}px;background:${n === max ? OR : '#6e613a'};border-radius:4px;font-size:0;line-height:0;">&nbsp;</div>
        <div style="font-size:11px;color:rgba(241,235,219,0.6);line-height:20px;">${MOIS[i][0].toUpperCase()}</div>
      </td>`).join('');
  const accroche = tetes.length > 2 ? `Pic à ${max} décès par mois.`
    : `${joindre(tetes.map(fort))} en tête, avec ${max} décès${tetes.length > 1 ? ' chacun' : ''}.`;
  return titreBloc('Quand meurt-on ?', `${total} disparus depuis le début du jeu. ${accroche.charAt(0) === '<' ? accroche.replace(/>([a-zà-ÿ])/, (_, c) => '>' + c.toUpperCase()) : accroche}`)
    + `<table width="100%" cellpadding="0" cellspacing="0" style="table-layout:fixed;margin:0 0 32px;"><tr>${barres}</tr></table>`;
}

/** Seulement s'il reste au moins un jour de la semaine sans aucun décès. */
function blocJour({ parJour, total }: StatsDeces): string {
  const epargnes = JOURS.filter((_, i) => parJour[i] === 0);
  if (total === 0 || epargnes.length === 0) return '';
  const cellules = parJour.map((n, i) => `
      <td align="center" style="padding:0 2px;">
        <div style="padding:8px 0;border-radius:8px;background:${n ? 'rgba(241,235,219,0.06)' : ROSE};">
          <div style="font-size:11px;line-height:16px;color:${n ? 'rgba(241,235,219,0.6)' : '#0d0d18'};">${JOURS[i].slice(0, 3)}.</div>
          <div style="font-size:17px;line-height:22px;font-weight:800;color:${n ? CREME : '#0d0d18'};">${n}</div>
        </div>
      </td>`).join('');
  return titreBloc(`Le miracle du ${epargnes[0]}`, `Sur ${total} disparus, aucun n'est mort un ${joindre(epargnes.map(fort)).replace(' et ', ' ni un ')}.`)
    + `<table width="100%" cellpadding="0" cellspacing="0" style="table-layout:fixed;margin:0 0 32px;"><tr>${cellules}</tr></table>`;
}

function blocZodiaque({ parSigne }: StatsDeces): string {
  const max = Math.max(...parSigne.map(x => x.nb));
  const tetes = parSigne.filter(x => x.nb === max).map(x => fort(x.signe));
  const absents = parSigne.filter(x => x.nb === 0).map(x => fort(x.signe));
  const cellules = parSigne.map(({ signe, nb }) => `
      <td width="25%" align="center" style="padding:3px;">
        <div style="padding:10px 0;border-radius:10px;background:${nb === max ? OR : 'rgba(241,235,219,0.06)'};">
          <div style="font-size:20px;line-height:24px;font-weight:800;color:${nb === max ? '#0d0d18' : CREME};">${nb}</div>
          <div style="font-size:12px;line-height:16px;color:${nb === max ? '#0d0d18' : 'rgba(241,235,219,0.65)'};">${signe}</div>
        </div>
      </td>`);
  const lignes = [0, 4, 8].map(i => `<tr>${cellules.slice(i, i + 4).join('')}</tr>`).join('');
  return titreBloc('Les astres ont parlé', `Les plus touchés : ${joindre(tetes)}.${absents.length ? ` Toujours épargnés : ${joindre(absents)}.` : ''}`)
    + `<table width="100%" cellpadding="0" cellspacing="0" style="table-layout:fixed;margin:0 0 32px;">${lignes}</table>`;
}

function blocObstines(obstines: Obstine[], url: string): string {
  if (obstines.length === 0) return '';
  const lignes = obstines.map(o => `
      <tr>
        <td style="padding:12px 0;border-bottom:1px solid rgba(241,235,219,0.1);font-size:0.95rem;">
          <a href="${url}/candidat/${o.id}" style="color:${CREME};font-weight:700;text-decoration:none;">${escapeHtml(o.nom)}</a>${o.age === null ? '' : `<span style="color:rgba(241,235,219,0.6);">, ${o.age} ans</span>`}
        </td>
        <td align="right" style="padding:12px 0;border-bottom:1px solid rgba(241,235,219,0.1);font-size:0.95rem;font-weight:800;color:${ROSE};white-space:nowrap;">${s(o.paris, 'pari')}</td>
      </tr>`).join('');
  return titreBloc("Ils s'obstinent à vivre", 'Les candidats les plus pariés depuis le début du jeu, toujours là.')
    + `<table width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 32px;">${lignes}</table>`;
}

// Graphiques fixes (public/mail/), dessinés pour ce nombre de disparus. S'il a
// changé à l'envoi, le mail affiche les blocs calculés plutôt qu'une image périmée.
const GRAPHIQUES_TOTAL = 31;

function blocGraphique(titre: string, texte: string, fichier: string, url: string): string {
  const src = `${url}/mail/${fichier}-${GRAPHIQUES_TOTAL}.png`;
  return titreBloc(titre, texte)
    + `<a href="${src}"><img src="${src}" width="420" alt="" style="display:block;width:100%;height:auto;border:0;margin:0 0 32px;"></a>`;
}

function blocsStats(stats: StatsDeces, url: string): string {
  if (stats.total === 0) return '';
  if (stats.total !== GRAPHIQUES_TOTAL) return blocMois(stats) + blocJour(stats) + blocZodiaque(stats);
  return blocGraphique("L'été meurtrier", `${fort('13 des 31 candidats décédés')} depuis le début du jeu sont partis entre juin et août. Un point = un candidat : jour du décès et année de naissance.`, 'ete-meurtrier', url)
    + blocJour(stats)
    + blocGraphique('La roue du zodiaque', `${fort('Taureaux')} et ${fort('Gémeaux')} tombent le plus. Aucun ${fort('Poissons')} pour l'instant.`, 'roue-du-zodiaque', url);
}

export function mailNouvelleSaison(opts: {
  saison: number;
  vainqueurs: Vainqueur[];
  morts: MortDeLAnnee[];
  stats: StatsDeces;
  obstines: Obstine[];
  url: string;
}): { subject: string; html: string } {
  const { saison, vainqueurs, morts, stats, obstines, url } = opts;
  const saisonPassee = saison - 1;

  const html = `<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/>
<style>
  @media (max-width: 480px) {
    .jdm-fond  { padding: 24px 10px !important; }
    .jdm-carte { padding: 28px 18px !important; }
  }
</style>
<!-- Carrousel à faire glisser sur Mail (iPhone, iPad). Bloc séparé : Gmail peut
     supprimer tout un bloc <style> dont il refuse une règle ; la grille reste. -->
<style>
  @supports (-webkit-touch-callout: none) {
    /* sans largeur fixe, la rangée de cartes élargirait tout le mail */
    .jdm-fond, .jdm-colonne { table-layout: fixed !important; }
    .jdm-cartes, .jdm-cartes tbody { display: flex !important; }
    .jdm-cartes { overflow-x: auto !important; -webkit-overflow-scrolling: touch; }
    .jdm-cartes tr { display: flex !important; }
    .jdm-c { display: block !important; flex: none !important; width: 150px !important; padding: 0 10px 0 0 !important; }
    .jdm-i { width: 150px !important; max-width: 150px !important; }
    .jdm-v { display: none !important; }
  }
</style>
</head>
<body style="margin:0;padding:0;background:#0d0d18;font-family:'Helvetica Neue',Arial,sans-serif;">
  <table class="jdm-fond" width="100%" cellpadding="0" cellspacing="0" style="background:#0d0d18;padding:48px 16px;">
    <tr><td align="center">
      <table class="jdm-colonne" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;">

        <tr><td class="jdm-carte" style="background:rgba(241,235,219,0.04);border:1px solid rgba(241,235,219,0.08);border-radius:16px;padding:40px 30px;">
          <p style="margin:0 0 6px;font-size:1.4rem;font-weight:800;color:${CREME};letter-spacing:-0.4px;">
            Saison ${saison}<span style="color:${ROSE};">.</span>
          </p>
          <p style="margin:0 0 32px;font-size:0.72rem;font-weight:300;color:rgba(241,235,219,0.3);letter-spacing:1px;text-transform:uppercase;">
            Les compteurs sont à zéro
          </p>

          ${blocVainqueur(vainqueurs, saisonPassee)}
          <p style="margin:0 0 18px;font-size:0.9rem;color:rgba(241,235,219,0.6);line-height:1.7;">
            Ta salle d'attente ${saison} est vide : tes paris de l'an dernier ne sont pas reconduits.
            Choisis jusqu'à <strong style="color:${CREME};">10 personnalités</strong>, des anciennes ou des nouvelles.
          </p>
          <p style="margin:0;font-size:0.9rem;color:rgba(241,235,219,0.6);line-height:1.7;">
            Plus ton candidat est jeune, plus il rapporte : jusqu'à <strong style="color:${CREME};">10 points</strong>.
            Et un pari ne compte que s'il est posé avant le décès. Ne traîne pas trop.
          </p>

          <table cellpadding="0" cellspacing="0" width="100%" style="margin:26px 0 40px;"><tr><td align="center">
            <a href="${url}/salle-attente"
              style="display:inline-block;padding:14px 22px;background:${ROSE};color:#0d0d18;font-size:0.75rem;font-weight:700;letter-spacing:1.5px;line-height:1.4;text-transform:uppercase;text-decoration:none;border-radius:10px;">
              Remplir ma salle d'attente
            </a>
          </td></tr></table>

          ${blocMorts(morts, saisonPassee, url)}
          ${blocsStats(stats, url)}
          ${blocObstines(obstines, url)}

          <table cellpadding="0" cellspacing="0" width="100%"><tr><td align="center">
            <a href="${url}/salle-attente" style="color:${ROSE};font-size:0.95rem;font-weight:700;">Remplir ma salle d'attente ${saison}</a>
          </td></tr></table>

          <p style="margin:20px 0 0;text-align:center;font-size:0.75rem;">
            <a href="${url}/classement" style="color:rgba(241,235,219,0.45);">Voir le classement ${saisonPassee}</a>
          </p>
        </td></tr>

        <tr><td align="center" style="padding-top:24px;">
          <p style="margin:0;font-size:0.65rem;color:rgba(241,235,219,0.25);letter-spacing:0.5px;">
            Le Jeu de la Mort · <a href="${url}/gestion" style="color:rgba(241,235,219,0.35);">Gérer mes alertes</a>
          </p>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;

  return { subject: `La saison ${saison} est ouverte`, html };
}
