import { createFileRoute, Link } from "@tanstack/react-router";
import { Baby, Plus } from "lucide-react";
import { ListPage, type Col } from "@/components/dash/list-page";
import { Pill, fullName, fmtDate } from "@/components/dash/widgets";
import { specs } from "@/lib/specs";
import { demoEnfants } from "@/lib/demo-enfants";
import type { Crud } from "@/components/dash/crud";
import { EnfantLink } from "@/components/dash/crud";
import { LierCodeButton, ScanQrButton } from "@/components/dash/liaison";
import { QuotaBanner } from "@/components/dash/quota-banner";
import { Button } from "@/components/ui/button";
import { getSession, roleToKey } from "@/lib/api";
import { useApiOrDemo } from "@/lib/use-api";

export const Route = createFileRoute("/enfants/")({
  head: () => ({
    meta: [
      { title: "Enfants — Kids'Med IA" },
      { name: "description", content: 'Liste des enfants avec allergies, section et accès au dossier.' },
      { property: "og:title", content: "Enfants — Kids'Med IA" },
      { property: "og:description", content: 'Liste des enfants avec allergies, section et accès au dossier.' },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

const demo: any[] = demoEnfants;
const demoLimites = { actif: true, statut: "actif", plan: "Crèche Premium", enfantsMax: 60, enfantsUtilises: 42, enfantsVisibles: 42, enfantsBloques: 0, etablissementsMax: 1, etablissementsUtilises: 1, etablissementsVisibles: 1, etablissementsBloques: 0, quotaAtteint: false, verrou: false };
const cols: Col[] = [{label:"Enfant",render:(r)=><EnfantLink e={r} />},{label:"Naissance",render:(r)=>fmtDate(r.dateNaissance)},{label:"Section",render:(r)=>typeof r.section==="object"?r.section?.nom:r.section??"—"},{label:"Allergies",render:(r)=>(r.allergies??[]).length?<Pill tone="danger">{(r.allergies??[]).join(", ")}</Pill>:<Pill tone="success">Aucune</Pill>}];

const crud: Crud = { entity: "un enfant", base: "/enfants", view: "enfant", noCreate: true, fields: [{name:"prenom",label:"Prénom",required:true},{name:"nom",label:"Nom",required:true},{name:"dateNaissance",label:"Naissance",type:"date"},{name:"section",label:"Section"},{name:"groupeSanguin",label:"Groupe sanguin"}] };

function Page() {
  void Link; void Pill; void fullName; void fmtDate;
  const role = roleToKey(getSession()?.user.role);
  // Le parent voit ses enfants liés ; crèche, RSAI, médecin, admin et dev utilisent
  // /enfants, qui applique le périmètre côté serveur. On évite ainsi d'exiger un
  // etablissementId absent (admin multi-crèches, RSAI sans affectation unique).
  const spec = role === "parent" ? specs.parentEnfants : specs.enfants;
  // Un administrateur / développeur peut aussi inscrire un enfant (supervision),
  // à condition de choisir sa crèche de rattachement.
  const canCreate = role === "creche" || role === "parent" || role === "admin" || role === "dev";
  // Quotas d'abonnement : visibles pour les comptes soumis aux plafonds.
  const limites = useApiOrDemo<any>(specs.limitesAbo, demoLimites);
  const quotaVisible = role === "creche" || role === "parent";
  return <ListPage crud={role === "directeur" ? undefined : crud} title="Enfants" spec={spec} demo={demo} cols={cols} icon={Baby} realOnly={!getSession()?.demo} before={quotaVisible ? <QuotaBanner limites={limites.data} type="enfant" /> : undefined} actions={canCreate ? <><ScanQrButton /><LierCodeButton /><Button asChild><Link to="/enfants/nouveau"><Plus className="mr-1 h-4 w-4"/>Ajouter</Link></Button></> : undefined} />;
}
