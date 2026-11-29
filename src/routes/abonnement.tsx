import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CreditCard, Receipt, CalendarClock, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/dash/shell";
import { DataPanel, Pill, fmtDate } from "@/components/dash/widgets";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { specs } from "@/lib/specs";
import { getSession, roleToKey } from "@/lib/api";
import { useHydrated } from "@/lib/use-hydrated";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useApiOrDemo } from "@/lib/use-api";
import { toList } from "@/lib/api";
import { forfaitsPourRole, demoTarifs } from "@/lib/forfaits";
import { send } from "@/lib/mutate";


export const Route = createFileRoute("/abonnement")({
  head: () => ({
    meta: [
      { title: "Mon abonnement — Kids'Med IA" },
      { name: "description", content: "Votre formule, vos quotas, votre échéance et vos factures." },
      { property: "og:title", content: "Mon abonnement — Kids'Med IA" },
      { property: "og:description", content: "Suivez votre abonnement Kids'Med IA." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

const demo = {
  plan: "premium", statut: "actif", prixMensuel: 149, dateDebut: "2026-01-01", dateFin: "2027-01-01",
  quota: { enfantsMax: 60, enfantsInscrits: 42, etablissementsMax: 1, etablissementsInscrits: 1, utilisateursMax: 15, utilisateurs: 9 },
  limites: { actif: true, plan: "premium", enfantsMax: 60, enfantsUtilises: 42, etablissementsMax: 1, etablissementsUtilises: 1, engagementMinMois: 0, enfantsBloques: 0, etablissementsBloques: 0 },
  promotion: { nom: "Black Friday", pourcentage: 50, dateFin: "2026-12-01" },
  factures: [{ _id: "f1", date: "2026-10-01", montant: 149 }, { _id: "f2", date: "2026-09-01", montant: 149 }, { _id: "f3", date: "2026-08-01", montant: 149 }],
};

function Box({ label, value }: { label: string; value: string }) {
  return <div className="rounded-xl border bg-muted/40 p-4"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 font-display text-xl font-semibold">{value}</p></div>;
}

const statutLabel: Record<string, string> = { actif: "Actif", essai: "Essai", suspendu: "Suspendu", resilie: "Résilié", annule: "Annulé", en_attente: "En attente", sans_abonnement: "Sans abonnement" };

function Page() {
  const hydrated = useHydrated();
  const k = hydrated ? roleToKey(getSession()?.user.role) : null;
  const spec = k === "creche" || k === "rsai" ? specs.aboEtab : specs.aboMe;
  const [portalBusy, setPortalBusy] = useState(false);
  const [annulation, setAnnulation] = useState(false);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const tarifs = useApiOrDemo<unknown>(specs.tarifsAll, demoTarifs);
  const offres = forfaitsPourRole(toList(tarifs.data), k);
  const abonnement = useApiOrDemo<any>(spec, demo);
  const statutActuel: string | null = abonnement.data?.statut ?? null;
  // Seul un abonnement réellement actif est présenté comme « formule actuelle ».
  // Un paiement en attente ne doit jamais verrouiller la formule.
  const planActuel: string | null = statutActuel === "actif" || statutActuel === "essai"
    ? (abonnement.data?.plan ?? abonnement.data?.tarif?.nom ?? null)
    : null;

  useEffect(() => {
    const p = new URLSearchParams(window.location.search).get("paiement");
    if (p === "ok") toast.success("Paiement confirmé — votre abonnement est actif.");
    if (p === "annule") toast.info("Paiement annulé.");
  }, []);

  async function ouvrirPortail() {
    const s = getSession();
    if (!s || s.demo) { toast.info("Portail Stripe indisponible en mode démonstration."); return; }
    setPortalBusy(true);
    try {
      const r = await send<{ url: string }>("POST", specs.stripePortal.path);
      if (r.data?.url) window.location.href = r.data.url;
      else throw new Error("Lien du portail indisponible.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Portail indisponible.");
    } finally { setPortalBusy(false); }
  }

  async function annulerPaiement() {
    const id = abonnement.data?.id ?? abonnement.data?._id;
    if (!id) return;
    setAnnulation(true);
    try {
      await send("POST", specs.paiementAbandonner.path, { abonnementId: id });
      toast.success("Paiement en attente annulé. Vous pouvez choisir une autre formule.");
      await qc.invalidateQueries({ queryKey: ["api", spec.id] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Annulation impossible.");
    } finally { setAnnulation(false); }
  }
  return (
    <DashboardShell title="Mon abonnement">
      <DataPanel title="Formule" icon={CreditCard} spec={spec} demoData={demo}>
        {(a: any) => {
          if (!a) return <p className="text-sm text-muted-foreground">Aucun abonnement actif. Choisissez une formule ci-dessous pour commencer.</p>;
          const q = a.quota ?? {};
          return (
            <div className="space-y-6">
              {a.statut === "en_attente" && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-warning/15 p-3 text-sm">
                  <span>Paiement en attente : choisissez votre formule ci-dessous pour le finaliser.</span>
                  <Button size="sm" variant="outline" disabled={annulation} onClick={annulerPaiement}>
                    {annulation && <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" />}Annuler le paiement
                  </Button>
                </div>
              )}
              {a.statut === "essai" && (
                <p className="rounded-lg bg-success/10 p-3 text-sm text-success">
                  Essai gratuit en cours{a.dateFin ? ` jusqu'au ${fmtDate(a.dateFin)}` : ""}. La facturation démarre à la fin de l'essai.
                </p>
              )}
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-display text-3xl font-semibold capitalize">{a.plan ?? "Aucune formule"}</p>
                  <p className="text-muted-foreground">{a.plan ? `${a.prixMensuel ?? a.tarif?.prixMensuel ?? "—"} € / mois` : "Choisissez une formule pour activer votre abonnement."}</p>
                </div>
                <Pill tone={a.statut === "actif" ? "success" : "warning"}>{statutLabel[a.statut] ?? a.statut}</Pill>
              </div>
              {(a.groupe || a.groupeId || a.herite) && (
                <p className="rounded-lg bg-accent/60 p-3 text-sm">
                  Abonnement de groupe : il couvre toutes les crèches rattachées. Aucun abonnement individuel n'est nécessaire.
                </p>
              )}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Box label="Enfants inscrits" value={`${q.enfantsInscrits ?? 0} / ${q.enfantsMax ?? "∞"}`} />
                <Box label="Crèches" value={`${q.etablissementsInscrits ?? 0} / ${q.etablissementsMax ?? "∞"}`} />
                <Box label="Utilisateurs" value={`${q.utilisateurs ?? "—"} / ${q.utilisateursMax ?? "—"}`} />
                <Box label="Renouvellement" value={fmtDate(a.dateFin)} />
              </div>
              {a.promotion && (
                <p className="rounded-lg bg-success/10 p-3 text-sm text-success">
                  Promotion « {a.promotion.nom} » appliquée : −{a.promotion.pourcentage} %{a.promotion.dateFin ? ` jusqu'au ${fmtDate(a.promotion.dateFin)}` : ""}. La remise est calculée automatiquement sur votre formule.
                </p>
              )}
              {a.limites && !a.limites.actif && (
                <div className="rounded-lg border border-warning/40 bg-warning/10 p-3 text-sm">
                  <p className="font-medium">
                    {a.limites.statut === "resilie" ? "Abonnement résilié" : "Mode découverte sans abonnement"}
                  </p>
                  <p className="text-muted-foreground">
                    1 enfant et 1 crèche sont accessibles pour tester la plateforme.
                    {(a.limites.enfantsBloques > 0 || a.limites.etablissementsBloques > 0)
                      ? ` ${a.limites.enfantsBloques + a.limites.etablissementsBloques} dossier(s) restent bloqués jusqu'à la reprise de l'abonnement.`
                      : " Au-delà, une formule est nécessaire."}
                  </p>
                </div>
              )}
              {a.limites?.engagementMinMois > 0 && (
                <p className="rounded-lg bg-accent/60 p-3 text-sm">
                  Engagement minimum : {a.limites.engagementMinMois} mois. La résiliation anticipée reste possible depuis le portail de facturation selon les conditions de votre formule.
                </p>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <div><p className="mb-1 text-sm text-muted-foreground">Utilisation du quota enfants : {q.enfantsMax ? Math.round(((q.enfantsInscrits ?? 0) / q.enfantsMax) * 100) : 0} %</p><Progress value={q.enfantsMax ? Math.round(((q.enfantsInscrits ?? 0) / q.enfantsMax) * 100) : 0} /></div>
                {q.etablissementsMax ? <div><p className="mb-1 text-sm text-muted-foreground">Utilisation du quota crèches : {Math.round(((q.etablissementsInscrits ?? 0) / q.etablissementsMax) * 100)} %</p><Progress value={Math.round(((q.etablissementsInscrits ?? 0) / q.etablissementsMax) * 100)} /></div> : null}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" disabled={portalBusy} onClick={ouvrirPortail}>{portalBusy && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}Gérer ma carte et mes factures</Button>
                <Button variant="outline" onClick={() => toast.info("Demande de résiliation envoyée.")}><CalendarClock className="mr-1 h-4 w-4" />Résilier</Button>
              </div>
              <div>
                <p className="mb-2 flex items-center gap-1.5 text-sm font-medium"><Receipt className="h-4 w-4" />Factures</p>
                <ul className="divide-y text-sm">{(a.factures ?? []).map((f: any) => <li key={f._id} className="flex justify-between py-2"><span>{fmtDate(f.date)}</span><span className="font-medium">{f.montant} €</span></li>)}</ul>
              </div>
            </div>
          );
        }}
      </DataPanel>
      <div>
        <h2 className="mb-3 font-display text-xl font-semibold">Changer de formule</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {offres.length === 0 && <p className="text-sm text-muted-foreground">Aucun forfait n'est proposé pour votre rôle pour le moment.</p>}
          {offres.map((p) => {
            const courant = planActuel === p.nom || planActuel === p.id;
            return (
              <div key={p.id} className={`rounded-2xl border bg-card p-5 ${courant ? "ring-2 ring-primary" : ""}`}>
                <div className="flex items-start justify-between gap-2">
                  <p className="font-display text-xl font-semibold">{p.nom}</p>
                  {p.categorie === "promotion" && <Pill tone="warning">Promo</Pill>}
                  {p.categorie === "one_shot" && <Pill tone="success">One-shot</Pill>}
                </div>
                <p className="mb-3 text-2xl font-bold">{p.prix} €<span className="text-sm font-normal text-muted-foreground"> / mois</span></p>
                {p.prixAnnuel ? <p className="mb-2 text-sm text-muted-foreground">ou {p.prixAnnuel} € / an{p.engagementMois ? ` · engagement ${p.engagementMois} mois` : ""}</p> : null}
                {(p.maxEnfants || p.maxEtablissements || p.engagementMinMois) ? (
                  <p className="mb-2 text-xs text-muted-foreground">
                    {p.maxEnfants ? `Jusqu'à ${p.maxEnfants} enfants` : "Enfants illimités"}
                    {p.maxEtablissements ? ` · ${p.maxEtablissements} crèches` : ""}
                    {p.engagementMinMois ? ` · engagement minimum ${p.engagementMinMois} mois` : ""}
                  </p>
                ) : null}
                {p.dureeMois ? <p className="mb-2 text-xs text-muted-foreground">Durée : {p.dureeMois} mois</p> : null}
                {p.description && <p className="mb-2 text-sm text-muted-foreground">{p.description}</p>}
                {p.joursEssai > 0 && <p className="mb-2 text-xs font-medium text-success">{p.joursEssai} jours d'essai gratuit</p>}
                <ul className="mb-4 space-y-1 text-sm text-muted-foreground">{p.inclus.map((x) => <li key={x}>✓ {x}</li>)}</ul>
                {courant
                  ? <Pill tone="success">Formule actuelle</Pill>
                  : p.categorie === "one_shot"
                    ? <Button variant="outline" className="w-full" disabled>Offre ponctuelle — sur devis</Button>
                    : <Button className="w-full" onClick={() => navigate({ to: "/abonnement/paiement", search: { plan: p.id, nom: p.nom, periodicite: p.engagementMois === 12 ? "annuel" : "mensuel" } })}>Choisir {p.nom}</Button>}
              </div>
            );
          })}
        </div>
      </div>
    </DashboardShell>
  );
}
