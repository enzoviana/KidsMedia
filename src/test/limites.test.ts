import { describe, it, expect } from "vitest";
import { bandeauQuota } from "@/lib/limites";

describe("bandeauQuota", () => {
  it("ne montre rien pour une formule active sous ses plafonds", () => {
    expect(bandeauQuota({ actif: true, enfantsMax: 60, enfantsUtilises: 42, quotaAtteint: false })).toBeNull();
  });

  it("signale le quota atteint sur une formule active", () => {
    const bandeau = bandeauQuota({ actif: true, plan: "Premium", enfantsMax: 60, enfantsUtilises: 60, quotaAtteint: true });
    expect(bandeau?.tone).toBe("warning");
    expect(bandeau?.message).toContain("60 / 60");
  });

  it("explique le mode découverte sans abonnement", () => {
    const bandeau = bandeauQuota({ actif: false, enfantsMax: 1, enfantsUtilises: 1, enfantsBloques: 0 });
    expect(bandeau?.tone).toBe("warning");
    expect(bandeau?.message).toContain("1 enfant");
  });

  it("bloque les dossiers au-delà du premier après résiliation", () => {
    const bandeau = bandeauQuota({ actif: false, statut: "resilie", enfantsMax: 1, enfantsUtilises: 12, enfantsBloques: 11 });
    expect(bandeau?.tone).toBe("danger");
    expect(bandeau?.titre).toContain("11 dossier");
    expect(bandeau?.message).toContain("premier");
  });

  it("adapte le message aux crèches", () => {
    const bandeau = bandeauQuota({ actif: true, plan: "Pack 50", etablissementsMax: 50, etablissementsUtilises: 50, quotaAtteint: true }, "creche");
    expect(bandeau?.message).toContain("50 / 50 crèches");
  });
});
