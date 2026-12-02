// Liens publics de téléchargement de l'application mobile.
//
// Les deux URL sont enregistrées par le développeur dans « Application & liens »
// (PUT /api/developer/config, clés MOBILE_ANDROID_APK_URL et
// MOBILE_IOS_TESTFLIGHT_URL) et relues ici via la route publique
// GET /api/public/app-links, sans session. En cas d'API indisponible, les valeurs
// de build (VITE_*) puis les valeurs par défaut prennent le relais : le site ne
// casse jamais à cause de ce bloc.
import { useEffect, useState } from "react";
import { API_BASE } from "./api";

export type Platform = "android" | "ios";

export interface AppLinks {
  android: string;
  ios: string;
  version: string;
  /** `true` quand les valeurs proviennent de l'espace développeur (API). */
  source: "api" | "build";
}

const BUILD_ANDROID =
  (import.meta.env["VITE_ANDROID_APK_URL"] as string | undefined) ??
  "https://github.com/enzoviana/KidsMedia/releases/download/apk-v1.0.0/kidsmed-android.apk";
const BUILD_IOS = (import.meta.env["VITE_IOS_TESTFLIGHT_URL"] as string | undefined) ?? "https://testflight.apple.com/join/4y5ZmMQk";

export const FALLBACK_LINKS: AppLinks = { android: BUILD_ANDROID, ios: BUILD_IOS, version: "", source: "build" };

const CACHE_KEY = "kidsmed_app_links";
const CACHE_TTL = 5 * 60 * 1000;

let memory: { at: number; links: AppLinks } | null = null;

/** Origine publique du site : les aperçus Lovable et localhost pointent vers la production. */
export function siteOrigin(): string {
  if (typeof window === "undefined") return "https://kidsmedia.vercel.app";
  const host = window.location.hostname;
  return host.startsWith("id-preview--") || host === "localhost" ? "https://kidsmedia.vercel.app" : window.location.origin;
}

/** Transforme un chemin servi par le site (/downloads/app.apk) en URL absolue. */
export function absoluteUrl(url: string): string {
  const v = (url ?? "").trim();
  if (!v) return "";
  if (/^(https?:|itms-|mailto:)/i.test(v)) return v;
  return `${siteOrigin()}${v.startsWith("/") ? v : `/${v}`}`;
}

function normalize(raw: unknown): AppLinks {
  const d = (raw ?? {}) as { android?: { url?: unknown }; ios?: { url?: unknown }; version?: unknown };
  const android = typeof d.android?.url === "string" ? d.android.url.trim() : "";
  const ios = typeof d.ios?.url === "string" ? d.ios.url.trim() : "";
  return {
    android: android || FALLBACK_LINKS.android,
    ios: ios || FALLBACK_LINKS.ios,
    version: typeof d.version === "string" ? d.version.trim() : "",
    source: android || ios ? "api" : "build",
  };
}

function readCache(): AppLinks | null {
  if (memory && Date.now() - memory.at < CACHE_TTL) return memory.links;
  if (typeof sessionStorage === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { at: number; links: AppLinks };
    if (!parsed?.at || Date.now() - parsed.at > CACHE_TTL) return null;
    memory = parsed;
    return parsed.links;
  } catch {
    return null;
  }
}

function writeCache(links: AppLinks) {
  memory = { at: Date.now(), links };
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify(memory));
  } catch {
    /* mode privé : cache mémoire seulement */
  }
}

/** Invalide le cache (après un enregistrement depuis l'espace développeur). */
export function clearAppLinksCache() {
  memory = null;
  try {
    sessionStorage.removeItem(CACHE_KEY);
  } catch {
    /* ignoré */
  }
}

/** Lit les liens depuis l'API publique, avec repli silencieux sur les valeurs de build. */
export async function fetchAppLinks(force = false): Promise<AppLinks> {
  if (!force) {
    const cached = readCache();
    if (cached) return cached;
  }
  try {
    const r = await fetch(`${API_BASE}/public/app-links`, { headers: { Accept: "application/json" } });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const j = (await r.json().catch(() => ({}))) as { data?: unknown } & Record<string, unknown>;
    const links = normalize(j?.data ?? j);
    writeCache(links);
    return links;
  } catch {
    return FALLBACK_LINKS;
  }
}

/** Hook React : renvoie les liens courants (valeur de build pendant le chargement). */
export function useAppLinks(force = false): { links: AppLinks; loading: boolean } {
  const [links, setLinks] = useState<AppLinks>(() => readCache() ?? FALLBACK_LINKS);
  const [loading, setLoading] = useState(!readCache());
  useEffect(() => {
    let alive = true;
    setLoading(true);
    void fetchAppLinks(force).then((l) => {
      if (!alive) return;
      setLinks(l);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [force]);
  return { links, loading };
}

export const PLATFORM_LABEL: Record<Platform, string> = { android: "Android", ios: "iPhone / iPad" };
