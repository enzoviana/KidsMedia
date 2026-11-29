import { describe, it, expect } from "vitest";
import { estEspaceDev } from "@/lib/roles";
import { roleNav } from "@/components/dash/nav";

describe("périmètre du rôle développeur", () => {
  it("autorise uniquement la console technique et le compte", () => {
    for (const path of ["/dev", "/dev/configuration", "/dev/base-de-donnees", "/migrations", "/routes-manquantes", "/profil", "/notifications"]) {
      expect(estEspaceDev(path), path).toBe(true);
    }
  });

  it("refuse tous les espaces métier sensibles", () => {
    for (const path of ["/admin", "/admin/utilisateurs", "/admin/vaccins", "/admin/rgpd", "/enfants", "/enfants/123", "/etablissements", "/coordination", "/abonnement", "/documents", "/vaccins-obligatoires"]) {
      expect(estEspaceDev(path), path).toBe(false);
    }
  });

  it("ne confond pas un préfixe avec un chemin autorisé", () => {
    expect(estEspaceDev("/devil")).toBe(false);
    expect(estEspaceDev("/profils")).toBe(false);
    expect(estEspaceDev("/notifications-archivees")).toBe(false);
  });

  it("la sidebar développeur ne contient aucune page métier ou d'administration", () => {
    const liens = roleNav.dev.flatMap((g) => g.items.map((i) => i.to));
    expect(liens.length).toBeGreaterThan(0);
    for (const lien of liens) expect(estEspaceDev(lien), lien).toBe(true);
  });
});
