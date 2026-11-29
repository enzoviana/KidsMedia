import { Link } from "@tanstack/react-router";
import { AlertTriangle, ArrowRight, Lock } from "lucide-react";
import { bandeauQuota, type LimitesAbonnement } from "@/lib/limites";

/** Bandeau d'information sur le quota enfants / crèches de l'abonnement. */
export function QuotaBanner({ limites, type = "enfant" }: { limites: LimitesAbonnement | null | undefined; type?: "enfant" | "creche" }) {
  const bandeau = bandeauQuota(limites, type);
  if (!bandeau) return null;
  const danger = bandeau.tone === "danger";
  const Icone = danger ? Lock : AlertTriangle;
  return (
    <div className={`flex flex-wrap items-start justify-between gap-3 rounded-xl border p-4 text-sm ${danger ? "border-destructive/30 bg-destructive/10" : "border-warning/40 bg-warning/10"}`}>
      <div className="flex items-start gap-3">
        <Icone className={`mt-0.5 h-5 w-5 shrink-0 ${danger ? "text-destructive" : "text-warning"}`} />
        <div>
          <p className="font-medium">{bandeau.titre}</p>
          <p className="text-muted-foreground">{bandeau.message}</p>
        </div>
      </div>
      <Link to="/abonnement" className="inline-flex items-center gap-1 rounded-md border bg-background px-3 py-1.5 text-xs font-medium hover:bg-accent">
        Voir les formules <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}
