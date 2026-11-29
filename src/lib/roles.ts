/**
 * Périmètre du rôle Développeur.
 *
 * Le développeur est un rôle strictement technique : il ne doit jamais ouvrir
 * un espace métier (dossiers enfants, vaccinations, utilisateurs, abonnements,
 * crèches, RGPD…) ni déclencher un changement de rôle/thème dans l'interface.
 */
export const DEV_ALLOWED_PATHS = ["/dev", "/migrations", "/routes-manquantes", "/profil", "/notifications"] as const;

export function estEspaceDev(pathname: string): boolean {
  return DEV_ALLOWED_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}
