import { afterEach, describe, expect, it, vi } from "vitest";
import { absoluteUrl, clearAppLinksCache, fetchAppLinks, FALLBACK_LINKS, siteOrigin } from "@/lib/app-links";

const jsonResponse = (body: unknown) => ({ ok: true, status: 200, json: async () => body }) as Response;

afterEach(() => {
  vi.unstubAllGlobals();
  clearAppLinksCache();
});

describe("absoluteUrl", () => {
  it("conserve une URL https complète", () => {
    expect(absoluteUrl("https://testflight.apple.com/join/ABC123")).toBe("https://testflight.apple.com/join/ABC123");
  });
  it("rend absolu un chemin servi par le site", () => {
    expect(absoluteUrl("/downloads/kidsmed-android.apk")).toBe(`${siteOrigin()}/downloads/kidsmed-android.apk`);
  });
  it("ajoute la barre oblique manquante", () => {
    expect(absoluteUrl("downloads/app.apk")).toBe(`${siteOrigin()}/downloads/app.apk`);
  });
  it("renvoie une chaîne vide pour un lien absent", () => {
    expect(absoluteUrl("  ")).toBe("");
  });
});

describe("fetchAppLinks", () => {
  it("lit les liens enregistrés dans l'espace développeur", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse({
          success: true,
          data: { android: { url: "https://cdn.kidsmed.fr/app.apk", configure: true }, ios: { url: "https://testflight.apple.com/join/XYZ", configure: true }, version: "1.0.1" },
        }),
      ),
    );
    const links = await fetchAppLinks(true);
    expect(links.android).toBe("https://cdn.kidsmed.fr/app.apk");
    expect(links.ios).toBe("https://testflight.apple.com/join/XYZ");
    expect(links.version).toBe("1.0.1");
    expect(links.source).toBe("api");
  });

  it("retombe sur les valeurs de build si l'API est injoignable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    const links = await fetchAppLinks(true);
    expect(links).toEqual(FALLBACK_LINKS);
  });

  it("fusionne les liens manquants avec les valeurs par défaut", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ data: { android: { url: "https://cdn.kidsmed.fr/app.apk" }, ios: { url: "" } } })),
    );
    const links = await fetchAppLinks(true);
    expect(links.android).toBe("https://cdn.kidsmed.fr/app.apk");
    expect(links.ios).toBe(FALLBACK_LINKS.ios);
  });
});
