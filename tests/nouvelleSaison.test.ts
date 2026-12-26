import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { mailNouvelleSaison, type Vainqueur } from '../lib/emails/nouvelleSaison';
import { jourSemaine, signe, statsDeces } from '../lib/statsDeces';

describe('signe', () => {
  it.each([
    ['1943-05-20', 'Taureau'], ['1930-05-21', 'Gémeaux'], ['1949-01-06', 'Capricorne'],
    ['1950-12-22', 'Capricorne'], ['1930-01-30', 'Verseau'], ['1950-02-19', 'Poissons'], ['1950-03-21', 'Bélier'],
  ])('%s → %s', (ddn, attendu) => expect(signe(ddn)).toBe(attendu));
});

describe('statsDeces', () => {
  it('compte par mois, jour et signe', () => {
    expect(jourSemaine('2026-12-24')).toBe(3); // jeudi
    const st = statsDeces([{ ddn: '1930-05-31', ddd: '2026-12-22' }, { ddn: null, ddd: '2026-06-01' }]);
    expect(st.total).toBe(2);
    expect(st.parMois[11]).toBe(1);
    expect(st.parJour).toEqual([1, 1, 0, 0, 0, 0, 0]);
    expect(st.parSigne.reduce((n, x) => n + x.nb, 0)).toBe(1);
  });
});

describe('mailNouvelleSaison', () => {
  const champion: Vainqueur = { display_name: 'A<b>', total_points: 9, gagnants: [{ nom: 'X', points: 5 }, { nom: 'Y', points: 4 }] };
  // n décès, tous un lundi
  const lundis = (n: number) => statsDeces(Array.from({ length: n }, () => ({ ddn: '1930-05-31', ddd: '2026-06-01' })));
  const mail = (o: Partial<Parameters<typeof mailNouvelleSaison>[0]> = {}) => mailNouvelleSaison({
    saison: 2027, vainqueurs: [champion], morts: [{ id: 1, nom: 'X' }], stats: lundis(31),
    obstines: [{ id: 2, nom: 'Z', age: 80, paris: 12 }], url: 'https://exemple.fr', ...o,
  }).html;

  it('met le champion en avant et échappe son pseudo', () => {
    expect(mail()).toContain('A&lt;b&gt;');
    expect(mail()).toContain('Grâce à X (5) et Y (4)');
  });
  it('gère les ex æquo et une saison sans vainqueur', () => {
    expect(mail({ vainqueurs: [champion, { ...champion, display_name: 'Bob' }] })).toContain('ex æquo');
    expect(mail({ vainqueurs: [] })).toContain("personne n'a marqué de point");
  });
  it("place la salle d'attente avant les cartes", () => {
    const html = mail();
    expect(html.indexOf("Ta salle d'attente 2027")).toBeLessThan(html.indexOf('Ils nous ont quittés'));
  });
  it('affiche les graphiques seulement si le nombre de disparus correspond', () => {
    const images = [...mail().matchAll(/src="https:\/\/exemple\.fr(\/mail\/[^"]+)"/g)].map(m => m[1]);
    expect(images).toHaveLength(2);
    images.forEach(i => expect(existsSync(`public${i}`)).toBe(true));
    expect(mail({ stats: lundis(32) })).not.toContain('/mail/');
    expect(mail({ stats: lundis(32) })).toContain('Quand meurt-on');
  });
  it('retire le bloc du jour miraculé quand tous les jours ont un décès', () => {
    const semaine = statsDeces([1, 2, 3, 4, 5, 6, 7].map(d => ({ ddn: null, ddd: `2026-06-0${d}` })));
    expect(mail({ stats: semaine })).not.toContain('Le miracle du');
  });
  it('tient sans aucune donnée', () => {
    expect(mail({ vainqueurs: [], morts: [], stats: statsDeces([]), obstines: [] })).toContain('Saison 2027');
  });
});
