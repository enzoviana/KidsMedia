import { createFileRoute, Link } from "@tanstack/react-router";
import { Percent } from "lucide-react";
import { ListPage, type Col } from "@/components/dash/list-page";
import { EnfantLink, type Crud } from "@/components/dash/crud";
import { Pill, fullName, fmtDate } from "@/components/dash/widgets";
import { specs } from "@/lib/specs";

export const Route = createFileRoute("/admin/promotions")({
  head: () => ({
    meta: [
      { title: "Promotions — Kids'Med IA" },
      { name: "description", content: "Promotions globales et ciblées sur les abonnements Kids'Med IA." },
      { property: "og:title", content: "Promotions — Kids'Med IA" },
      { property: "og:description", content: "Promotions globales et ciblées sur les abonnements Kids'Med IA." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

const demo: any[] = [
  { _id: "promo-black-friday", nom: "Black Friday", type: "globale", pourcentage: 50, cibleLibelle: "Toutes les structures et tous les comptes", dateDebut: "2026-11-24", dateFin: "2026-12-01", actif: true },
  { _id: "promo-parents", nom: "Parents -20 %", type: "ciblee", pourcentage: 20, cible: "role", roleCible: "parent", cibleLibelle: "Parents", actif: true },
  { _id: "promo-petits-loups", nom: "Les Petits Loups -10 %", type: "ciblee", pourcentage: 10, cible: "etablissement", cibleLibelle: "Les Petits Loups", actif: true },
];

const typeLabel: Record<string, string> = { globale: "Globale", ciblee: "Ciblée" };
const roleLabel: Record<string, string> = { tous: "Tous", creche: "Crèches", rsai: "RSAI", medecin: "Médecins", directeur: "Directeurs", parent: "Parents" };

const cols: Col[] = [
  { label: "Promotion", render: (r) => <span className="font-medium">{r.nom}</span> },
  { label: "Type", render: (r) => <Pill tone={r.type === "globale" ? "success" : "warning"}>{typeLabel[r.type] ?? "Globale"}</Pill> },
  { label: "Remise", render: (r) => <span className="font-semibold">{r.pourcentage} %</span> },
  { label: "Cible", render: (r) => <span>{r.cibleLibelle ?? roleLabel[r.roleCible] ?? "Tous"}</span> },
  { label: "Période", render: (r) => <span>{r.dateDebut ? fmtDate(r.dateDebut) : "—"} → {r.dateFin ? fmtDate(r.dateFin) : "—"}</span> },
  { label: "Statut", render: (r) => <Pill tone={r.actif === false ? "danger" : "success"}>{r.actif === false ? "Désactivée" : "Active"}</Pill> },
];

const crud: Crud = { entity: "une promotion", base: "/promotions", fields: [
  { name: "nom", label: "Nom de la promotion", type: "text", required: true },
  { name: "type", label: "Type de promotion", type: "select", options: ["globale", "ciblee"], required: true },
  { name: "pourcentage", label: "Réduction (%)", type: "number", required: true },
  { name: "roleCible", label: "Rôle ciblé (promotion ciblée)", type: "select", options: ["tous", "creche", "rsai", "medecin", "directeur", "parent"] },
  { name: "groupeId", label: "Groupe territorial ciblé", lookup: "groupe" },
  { name: "etablissementId", label: "Crèche ciblée", lookup: "etablissement" },
  { name: "userId", label: "Compte ciblé", lookup: "user" },
  { name: "code", label: "Code promotionnel (facultatif)", type: "text" },
  { name: "dateDebut", label: "Début", type: "date" },
  { name: "dateFin", label: "Fin", type: "date" },
  { name: "description", label: "Description commerciale", type: "textarea" },
  { name: "actif", label: "Active", type: "checkbox" },
] };

function Page() {
  void Link; void EnfantLink; void Pill; void fullName; void fmtDate;
  return <ListPage role="admin" crud={crud} title="Promotions" spec={specs.promotions} demo={demo} cols={cols} icon={Percent} />;
}
