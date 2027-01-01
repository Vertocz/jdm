-- Le classement est réservé aux joueurs connectés : sans compte, la fonction
-- n'est plus appelable via l'API. La clé de service (crons, emails) garde l'accès.
-- Les paris restent lisibles sans compte (fiches joueur publiques).
grant execute on function public.classement(int) to authenticated, service_role;
revoke execute on function public.classement(int) from public, anon;
