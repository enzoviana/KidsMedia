// Téléchargement de l'application mobile : choix Android / iPhone puis QR code.
//
// - Android : QR code vers le fichier APK (lien configurable par le développeur).
// - iPhone  : QR code vers le lien public TestFlight (lien configurable par le développeur).
// Les deux URL sont modifiables sans redéploiement depuis « Clés API & messages ».
import { useEffect, useMemo, useState } from "react";
import { Apple, Check, Copy, Download, ExternalLink, Info, Loader2, QrCode, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { qrDataUrl } from "@/lib/qr";
import { absoluteUrl, useAppLinks, type Platform } from "@/lib/app-links";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const isIosDevice = () =>
  typeof navigator !== "undefined" && /iphone|ipad|ipod/i.test(navigator.userAgent);

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Plateforme présélectionnée (par défaut celle du visiteur). */
  initial?: Platform;
}

export function AppDownloadDialog({ open, onOpenChange, initial }: Props) {
  const [platform, setPlatform] = useState<Platform>(() => initial ?? (isIosDevice() ? "ios" : "android"));
  const [qr, setQr] = useState("");
  const [copied, setCopied] = useState(false);
  const { links, loading } = useAppLinks();

  useEffect(() => {
    if (!open) return;
    setCopied(false);
    if (initial) setPlatform(initial);
  }, [open, initial]);

  const raw = platform === "android" ? links.android : links.ios;
  const url = useMemo(() => absoluteUrl(raw), [raw]);

  useEffect(() => {
    if (!open || !url) {
      setQr("");
      return;
    }
    try {
      setQr(qrDataUrl(url, 320, 1));
    } catch {
      setQr("");
    }
  }, [open, url]);

  async function copy() {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Lien copié");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Copie impossible : sélectionnez le lien à la main.");
    }
  }

  const android = platform === "android";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Download className="h-5 w-5 text-brand-blue" />
            Télécharger l'application
          </DialogTitle>
          <DialogDescription>
            Choisissez votre téléphone, puis scannez le QR code avec l'appareil photo.
          </DialogDescription>
        </DialogHeader>

        <div role="tablist" aria-label="Système du téléphone" className="grid grid-cols-2 gap-2 rounded-2xl bg-muted p-1.5">
          {([
            { key: "android" as Platform, label: "Android", hint: "Fichier APK", icon: Smartphone },
            { key: "ios" as Platform, label: "iPhone", hint: "TestFlight", icon: Apple },
          ]).map((t) => {
            const active = platform === t.key;
            return (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setPlatform(t.key)}
                className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                  active ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <t.icon className="h-4 w-4" />
                <span className="flex flex-col items-start leading-tight">
                  {t.label}
                  <span className="text-[11px] font-normal text-muted-foreground">{t.hint}</span>
                </span>
              </button>
            );
          })}
        </div>

        {url ? (
          <div className="space-y-3 text-center">
            <div className="mx-auto grid w-fit place-items-center rounded-3xl border bg-card p-4 shadow-sm">
              {qr ? (
                <img src={qr} alt={`QR code ${android ? "Android (APK)" : "iPhone (TestFlight)"}`} className="h-56 w-56" />
              ) : (
                <div className="grid h-56 w-56 place-items-center text-muted-foreground"><QrCode className="h-10 w-10" /></div>
              )}
            </div>
            <p className="text-sm font-medium">
              {android ? "APK Android" : "TestFlight iOS"}
              {links.version ? ` · version ${links.version}` : ""}
            </p>
            <p className="break-all rounded-xl bg-muted/60 px-3 py-2 text-xs text-muted-foreground">{url}</p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button variant="outline" className="flex-1" onClick={copy}>
                {copied ? <Check className="mr-1.5 h-4 w-4" /> : <Copy className="mr-1.5 h-4 w-4" />}
                {copied ? "Copié" : "Copier le lien"}
              </Button>
              <Button asChild className="flex-1">
                <a href={url} target="_blank" rel="noreferrer noopener">
                  <ExternalLink className="mr-1.5 h-4 w-4" />Ouvrir
                </a>
              </Button>
            </div>
            {android ? (
              <p className="text-left text-xs text-muted-foreground">
                Sur Android, ouvrez le fichier téléchargé puis autorisez « Installer des applications inconnues » pour
                Kids'Med IA si Android le demande.
              </p>
            ) : (
              <p className="text-left text-xs text-muted-foreground">
                Le lien ouvre TestFlight : installez l'application TestFlight, puis acceptez l'invitation Kids'Med IA
                pour recevoir les versions de test.
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-3 rounded-2xl border border-warning/40 bg-warning/10 p-4 text-sm">
            <p className="flex items-center gap-2 font-semibold"><Info className="h-4 w-4" />Lien {android ? "APK" : "TestFlight"} pas encore publié</p>
            <p className="text-muted-foreground">
              {android
                ? "Le fichier APK n'est pas encore disponible. Il sera publié ici dès que la version Android sera construite."
                : "L'application iPhone n'est pas encore ouverte au test. Le lien TestFlight apparaîtra ici dès sa publication."}
            </p>
            <p className="text-xs text-muted-foreground">
              Le développeur renseigne ce lien dans <b>Développement → Clés API &amp; messages → Application &amp; liens</b>.
            </p>
          </div>
        )}

        {loading && (
          <p className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />Chargement des liens…
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Bouton + fenêtre de choix Android / iPhone (remplace l'ancien QR unique). */
export function MobileDownloadButton({ className, label = "Application mobile" }: { className?: string | undefined; label?: string | undefined }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outline" size="sm" className={className} onClick={() => setOpen(true)}>
        <Smartphone className="mr-1 h-4 w-4" />
        {label}
      </Button>
      <AppDownloadDialog open={open} onOpenChange={setOpen} />
    </>
  );
}

/** Lien « Télécharger l'app » pour les pages publiques (vitrine, connexion). */
export function AppDownloadLink({ className = "", label = "Télécharger l'app", tone = "light" }: { className?: string; label?: string; tone?: "light" | "dark" }) {
  const [open, setOpen] = useState(false);
  const styles =
    tone === "dark"
      ? "inline-flex items-center gap-2 rounded-full border border-white/20 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10"
      : "inline-flex items-center gap-2 rounded-full border-2 border-brand-blue px-5 py-2.5 text-sm font-semibold text-brand-blue transition hover:bg-brand-blue/10";
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={`${styles} ${className}`}>
        <Smartphone className="h-4 w-4" />
        {label}
      </button>
      <AppDownloadDialog open={open} onOpenChange={setOpen} />
    </>
  );
}
