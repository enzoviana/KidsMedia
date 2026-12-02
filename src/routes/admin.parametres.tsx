import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  CreditCard,
  Eye,
  EyeOff,
  ExternalLink,
  KeyRound,
  Loader2,
  Save,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/dash/shell";
import { Panel, Pill } from "@/components/dash/widgets";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { specs } from "@/lib/specs";
import { send } from "@/lib/mutate";
import { useApiOrDemo } from "@/lib/use-api";

export const Route = createFileRoute("/admin/parametres")({
  head: () => ({
    meta: [
      { title: "Paramètres de paiement — Kids'Med IA" },
      {
        name: "description",
        content: "Clé secrète Stripe de la plateforme, réservée à l'administration.",
      },
      { property: "og:title", content: "Paramètres de paiement — Kids'Med IA" },
      {
        property: "og:description",
        content: "Gérer la clé secrète Stripe utilisée pour les paiements.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

type StripeKeyState = {
  configuree: boolean;
  cleMasquee: string;
  mode: "live" | "test" | "inconnu" | "absent";
  source: "base" | "environnement" | "défaut";
};

const demo: StripeKeyState = {
  configuree: false,
  cleMasquee: "",
  mode: "absent",
  source: "défaut",
};

const STRIPE_KEYS_URL = "https://dashboard.stripe.com/acct_1Ug1Tk1esBeNZNRY/apikeys";

const modeLabel: Record<StripeKeyState["mode"], string> = {
  live: "Production (live)",
  test: "Test",
  inconnu: "Format inconnu",
  absent: "Non configurée",
};

/** Valide une clé secrète Stripe (sk_live_…, sk_test_…, clé restreinte rk_…). */
const CLE_STRIPE = /^(sk|rk)_(live|test)_[A-Za-z0-9]{10,}$/;

function Page() {
  const qc = useQueryClient();
  const r = useApiOrDemo<StripeKeyState>(specs.adminStripeKey, demo);
  const [cle, setCle] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);

  // Une réponse vide (API indisponible) ne doit jamais afficher une clé fictive.
  const configuree = r.data?.configuree === true;
  const mode = r.data?.mode ?? "absent";
  const masquee = r.data?.cleMasquee ?? "";
  const source = r.data?.source ?? "—";

  const modifier = cle.trim().length > 0;
  const valide = CLE_STRIPE.test(cle.trim());

  async function enregistrer() {
    const valeur = cle.trim();
    if (!valeur) {
      toast.error("Renseignez la clé secrète Stripe.");
      return;
    }
    if (!CLE_STRIPE.test(valeur)) {
      toast.error("Clé invalide : elle doit commencer par sk_live_ ou sk_test_.");
      return;
    }
    setBusy(true);
    try {
      const res = await send<{
        enregistre: boolean;
        cleMasquee: string;
        mode: StripeKeyState["mode"];
      }>("PUT", specs.adminStripeKeySet.path, { cle: valeur });
      setCle("");
      setVisible(false);
      toast.success(`Clé secrète Stripe enregistrée${res.demo ? " (démo)" : ""}`, {
        description: res.demo
          ? "Aucune clé réelle n'est modifiée en mode démonstration."
          : "Elle est appliquée immédiatement, sans redémarrage du serveur.",
      });
      if (!res.demo) await qc.invalidateQueries({ queryKey: ["api", specs.adminStripeKey.id] });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <DashboardShell
      role="admin"
      title="Paramètres de paiement"
      actions={
        <Button onClick={enregistrer} disabled={busy || !modifier || !valide}>
          {busy ? (
            <Loader2 className="mr-1 h-4 w-4 animate-spin" />
          ) : (
            <Save className="mr-1 h-4 w-4" />
          )}
          Enregistrer la clé
        </Button>
      }
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel
          title="Clé secrète Stripe"
          icon={KeyRound}
          spec={specs.adminStripeKey}
          demo={r.demo}
          reason={r.reason}
        >
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2 rounded-xl border p-3 text-sm">
              {configuree ? (
                <span className="flex items-center gap-1.5 font-medium text-success">
                  <CheckCircle2 className="h-4 w-4" />
                  Clé configurée
                </span>
              ) : (
                <span className="flex items-center gap-1.5 font-medium text-muted-foreground">
                  <XCircle className="h-4 w-4" />
                  Aucune clé enregistrée
                </span>
              )}
              <Pill tone={mode === "live" ? "success" : mode === "test" ? "warning" : "default"}>
                {modeLabel[mode]}
              </Pill>
              {configuree && (
                <code
                  className="ml-auto rounded bg-muted px-2 py-1 font-mono text-xs"
                  title="La clé complète n'est jamais affichée"
                >
                  {masquee}
                </code>
              )}
            </div>

            <label className="block space-y-1.5 text-sm">
              <span className="font-medium">Nouvelle clé secrète</span>
              <div className="flex gap-2">
                <Input
                  type={visible ? "text" : "password"}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder={
                    configuree
                      ? "Laisser vide pour conserver la clé actuelle"
                      : "sk_live_… ou sk_test_…"
                  }
                  value={cle}
                  onChange={(e) => setCle(e.target.value)}
                  className="font-mono"
                  aria-describedby="cle-stripe-aide"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => setVisible((v) => !v)}
                  aria-label={visible ? "Masquer la clé" : "Afficher la clé"}
                >
                  {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
              <span id="cle-stripe-aide" className="block text-xs text-muted-foreground">
                Collez la clé <strong>sk_live_…</strong> créée dans Stripe. Elle est stockée côté
                serveur et n'est plus jamais réaffichée en clair.
              </span>
              {modifier && !valide && (
                <span className="block text-xs text-destructive">
                  Format attendu : sk_live_… ou sk_test_…
                </span>
              )}
            </label>

            <div className="flex flex-wrap items-center gap-3 rounded-xl bg-muted/60 p-3 text-xs text-muted-foreground">
              <CreditCard className="h-4 w-4 shrink-0" />
              <span className="min-w-0 flex-1">
                Créez ou copiez la clé secrète depuis Stripe → Développeurs → Clés API. Origine
                actuelle : <strong className="text-foreground">{source}</strong>.
              </span>
              <Button size="sm" variant="outline" asChild>
                <a href={STRIPE_KEYS_URL} target="_blank" rel="noopener noreferrer">
                  Ouvrir Stripe <ExternalLink className="ml-1 h-3.5 w-3.5" />
                </a>
              </Button>
            </div>

            <Button
              onClick={enregistrer}
              disabled={busy || !modifier || !valide}
              className="w-full sm:w-auto"
            >
              {busy ? (
                <Loader2 className="mr-1 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-1 h-4 w-4" />
              )}
              Enregistrer la clé secrète
            </Button>
          </div>
        </Panel>

        <div className="space-y-4">
          <Panel title="Sécurité" icon={ShieldAlert}>
            <ul className="space-y-3 text-sm">
              <li className="flex gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                <span>
                  Seule la <strong>clé secrète Stripe</strong> est modifiable depuis cet espace
                  d'administration.
                </span>
              </li>
              <li className="flex gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                <span>
                  La clé est enregistrée côté serveur et <strong>jamais renvoyée en clair</strong>{" "}
                  au navigateur.
                </span>
              </li>
              <li className="flex gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                <span>Le remplacement est immédiat : aucun redémarrage n'est nécessaire.</span>
              </li>
              <li className="flex gap-2">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                <span>
                  Une clé <strong>sk_live_…</strong> agit sur les vrais paiements. Utilisez{" "}
                  <strong>sk_test_…</strong> pour tester.
                </span>
              </li>
              <li className="flex gap-2">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                <span>
                  La clé publique Stripe et le secret du webhook restent gérés par le développeur.
                  Sans clé publique, le formulaire de paiement intégré n'est pas disponible.
                </span>
              </li>
            </ul>
          </Panel>

          <Panel title="Bon à savoir" icon={CreditCard}>
            <div className="space-y-2 text-sm text-muted-foreground">
              <p>
                La clé secrète permet au serveur de créer les abonnements, les factures et le
                portail client Stripe. Elle ne doit jamais être partagée ni saisie ailleurs que dans
                cet écran.
              </p>
              <p>
                Si vous changez de compte Stripe, remplacez la clé ici, puis vérifiez que la clé
                publique et le webhook ont bien été mis à jour dans la console développeur.
              </p>
            </div>
          </Panel>
        </div>
      </div>
    </DashboardShell>
  );
}
