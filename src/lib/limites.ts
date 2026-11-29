export interface LimitesAbonnement {
  actif?: boolean;
  statut?: string;
  plan?: string | null;
  enfantsMax?: number | null;
  enfantsUtilises?: number;
  enfantsVisibles?: number;
  enfantsBloques?: number;
  etablissementsMax?: number | null;
  etablissementsUtilises?: number;
  etablissementsVisibles?: number;
  etablissementsBloques?: number;
  engagementMinMois?: number | null;
  quotaAtteint?: boolean;
  verrou?: boolean;
}

export interface BandeauQuota {
  tone: "warning" | "danger";
  titre: string;
  message: string;
}

const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? "s" : ""}`;
const plafond = (n: number | null | undefined) => (n == null ? "illimité" : String(n));

/**
 * Message affiché au-dessus des listes d'enfants et de crèches.
 * `null` quand la formule est active et que les quotas ne sont pas atteints.
 */
export function bandeauQuota(limites: LimitesAbonnement | null | undefined, type: "enfant" | "creche" = "enfant"): BandeauQuota | null {
  if (!limites || limites.actif === undefined) return null;
  const estCreche = type === "creche";
  const bloques = estCreche ? limites.etablissementsBloques ?? 0 : limites.enfantsBloques ?? 0;
  const utilises = estCreche ? limites.etablissementsUtilises ?? 0 : limites.enfantsUtilises ?? 0;
  const max = estCreche ? limites.etablissementsMax : limites.enfantsMax;
  const nom = estCreche ? "crèche" : "enfant";

  if (!limites.actif) {
    if (bloques > 0) {
      const autres = `${bloques} autre${bloques > 1 ? "s" : ""} ${nom}${bloques > 1 ? "s" : ""}`;
      return {
        tone: "danger",
        titre: `Abonnement inactif — ${pluriel(bloques, "dossier")} bloqué${bloques > 1 ? "s" : ""}`,
        message: `Seul${estCreche ? "e" : ""} votre premier${estCreche ? "e" : ""} ${nom} reste visible. ${autres} ${bloques > 1 ? "sont bloqués" : "est bloqué"} jusqu'à la reprise de votre abonnement.`,
      };
    }
    return {
      tone: "warning",
      titre: "Mode découverte",
      message: `Sans abonnement, vous disposez de 1 ${nom} pour tester la plateforme. Passez à une formule pour en ajouter davantage.`,
    };
  }

  if (limites.quotaAtteint && max != null) {
    return {
      tone: "warning",
      titre: `Quota ${nom} atteint`,
      message: `Vous utilisez ${utilises} / ${plafond(max)} ${nom}s avec la formule « ${limites.plan ?? "actuelle"} ». Passez à une formule ou à un pack supérieur pour en ajouter.`,
    };
  }

  return null;
}
