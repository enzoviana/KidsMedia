import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Baby, Pill as PillIcon, ScrollText, BrainCircuit, NotebookPen, FileText, QrCode, Printer, CalendarX } from "lucide-react";
import { DashboardShell } from "@/components/dash/shell";
import { EnfantPhoto } from "@/components/dash/enfant-photo";
import { DataPanel, Pill, Empty, fullName, fmtDate } from "@/components/dash/widgets";
import { Button } from "@/components/ui/button";
import { specs } from "@/lib/specs";
import { toList, getSession } from "@/lib/api";
import { useEffect, useState } from "react";
import { Link2, CheckCircle2, Circle } from "lucide-react";
import { demoEnfant, docsInscription, documentsLibres } from "@/lib/demo-enfants";
import { LiaisonPanel } from "@/components/dash/liaison";
import { UploadDocButton } from "@/components/dash/upload";
import { useApiOrDemo } from "@/lib/use-api";
import { Panel } from "@/components/dash/widgets";
import { VaccinPanel, ConsentPanel, AccesHistorique, AccessGuard, SignalerButton, SosHistorique } from "@/components/dash/medical";
import { MedicalExchanges } from "@/components/dash/coordination";
import { useCoordination } from "@/lib/coordination";
import { diagnosticLabel, symptomLabel } from "@/lib/diagnostics-format";

export const Route = createFileRoute("/enfants/$enfantId")({
  head: () => ({
    meta: [
      { title: "Dossier enfant — Kids'Med IA" },
      { name: "description", content: "Fiche, santé, traitements, transmissions et documents de l'enfant." },
      { property: "og:title", content: "Dossier enfant — Kids'Med IA" },
      { property: "og:description", content: "Le dossier complet d'un enfant." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: EnfantPage,
});

const _old = { prenom: "Léa", nom: "Martin", dateNaissance: "2024-03-12", sexe: "F", section: "Bébés", groupeSanguin: "A+", allergies: ["Arachide"], antecedents: ["Bronchiolite (2025)"], pai: true, parents: [{ prenom: "Claire", nom: "Martin", tel: "06 11 22 33 44", email: "claire.martin@exemple.fr" }], codeLiaison: "LEA-4821" };
const demoMedic = [{ nom: "Doliprane 2,4 %", posologie: "5 ml si fièvre", actif: true }];
const demoOrdo = [{ medicaments: [{ nom: "Doliprane" }], dateDebut: "2026-09-01", dateFin: "2027-03-01", medecin: { prenom: "Dr", nom: "Moreau" } }];
const demoDiag = [{ symptomes: ["fièvre", "toux"], resultat: "Rhinopharyngite probable", confiance: 0.82, createdAt: "2026-10-03" }];
const demoTrans = [{ type: "repas", contenu: "A bien mangé.", createdAt: new Date().toISOString() }, { type: "sante", contenu: "37,9 °C, parents prévenus.", createdAt: new Date().toISOString() }];
const demoPresences = [{ _id: "demo-presence-1", date: new Date().toISOString(), present: false, motif: "Rendez-vous médical", auteur: { prenom: "Claire", nom: "Martin", role: "parent" } }];
const demoDocs = [{ type: "PAI", statut: "valide" }, { type: "Carnet de vaccination", statut: "en_attente" }];
const demoDossier = docsInscription.map((type, i) => ({ _id: `demo-oblig-${i}`, type, description: "", validiteMois: 12 }));
const normType = (s: unknown) => String(s ?? "").trim().toLowerCase();
function sameType(a: unknown, b: unknown) {
  const x = normType(a);
  const y = normType(b);
  return x === y || (x.startsWith("pai") && y.startsWith("pai"));
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return <div className="flex justify-between gap-4 border-b py-2 text-sm last:border-0"><span className="text-muted-foreground">{k}</span><span className="text-right font-medium">{v}</span></div>;
}



function EnfantPage() {
  const { enfantId } = Route.useParams();
  const navigate = useNavigate();
  // Ancien QR d'urgence (`/enfants/<id>?urgence=<code>`) : sans session réelle,
  // on redirige vers la fiche publique au lieu de laisser l'app en mode démo.
  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("urgence");
    if (!code) return;
    const session = getSession();
    if (!session || session.demo) {
      navigate({ to: "/urgence/$code", params: { code }, replace: true });
    }
  }, [navigate]);
  const v = { enfantId };
  const isDemo = !!getSession()?.demo;
  // En session réelle, aucun parent / médecin fictif ne doit apparaître dans le dossier.
  const demoE = isDemo ? demoEnfant(enfantId) : {};
  const demoLiens = isDemo ? [
    ...(demoE.parents ?? []).map((p: any) => ({ _id: `p-${p.prenom}`, user: { ...p }, role: "parent" })),
    { _id: "m-1", user: { prenom: "Dr Paul", nom: "Moreau", email: "p.moreau@cabinet.fr" }, role: "medecin" },
    { _id: "c-1", user: { prenom: "Crèche", nom: "Les Petits Soleils", email: "contact@petits-soleils.fr" }, role: "creche" },
  ] : [];
  const liensR = useApiOrDemo<unknown>(specs.liensEnfant, demoLiens, v);
  const enfantR = useApiOrDemo<any>(specs.enfant, demoE, v);
  const enf = (enfantR.data as any) ?? demoE;
  const dossierR = useApiOrDemo<unknown>(specs.docsObligEnfant, demoDossier, v, { fallbackToDemo: !!getSession()?.demo });
  const requiredTypes = toList(dossierR.data).map((r) => String(r.type ?? "").trim()).filter(Boolean);
  const docsR = useApiOrDemo<unknown>(specs.enfantDocs, demoDocs, v);
  const alertesR = useApiOrDemo<unknown>(specs.alertesDocuments, [], v, { fallbackToDemo: !!getSession()?.demo });
  const alertes = toList(alertesR.data);
  const presencesR = useApiOrDemo<unknown>(specs.enfantPresences, demoPresences, v);
  const [extraDocs, setExtraDocs] = useState<any[]>([]);
  const store = useCoordination();
  const allDocs = [...store.documents.filter((d) => d.enfant?._id === enfantId), ...extraDocs, ...toList(docsR.data)].filter((d, i, a) => !d._id || a.findIndex((x) => x._id === d._id) === i);
  const otherDocs = allDocs.filter((d) => !requiredTypes.some((t) => sameType(t, d.type ?? d.nom)));
  const has = (t: string) => allDocs.some((d) => sameType(d.type ?? d.nom, t));
  return (
    <DashboardShell title="Dossier enfant" actions={<div className="flex flex-wrap gap-2 print:hidden"><Button variant="outline" onClick={() => window.print()}><Printer className="mr-1 h-4 w-4" />Exporter le dossier en PDF</Button><SignalerButton enfantId={enfantId} /><UploadDocButton enfantId={enfantId} label="Ajouter un document" types={documentsLibres} onUploaded={(d) => setExtraDocs((x) => [d, ...x])} /><Button variant="outline" asChild><Link to="/enfants"><ArrowLeft className="mr-1 h-4 w-4" />Retour</Link></Button></div>}>
      <AccessGuard enfantId={enfantId}>
      <EnfantPhoto enfantId={enfantId} photoUrl={enf.photoUrl} nom={[enf.prenom, enf.nom].filter(Boolean).join(" ")} />
      <div className="grid gap-4 lg:grid-cols-3">
        <DataPanel title="Identité" icon={Baby} spec={specs.enfant} demoData={demoE} vars={v} className="lg:col-span-1">
          {(e: any) => (
            <div>
              <p className="mb-3 font-display text-2xl font-semibold">{fullName(e)}</p>
              <Row k="Naissance" v={fmtDate(e.dateNaissance)} />
              <Row k="Section" v={typeof e.section === "object" ? e.section?.nom : e.section ?? "—"} />
              <Row k="Groupe sanguin" v={e.groupeSanguin ?? "—"} />
              <Row k="Allergies" v={(e.allergies ?? []).length ? <Pill tone="danger">{e.allergies.join(", ")}</Pill> : "Aucune"} />
              <Row k="PAI" v={e.pai ? <Pill tone="warning">Oui</Pill> : "Non"} />
              <Row k="Antécédents" v={(e.antecedents ?? []).join(", ") || "—"} />
              <p className="mb-1 mt-4 text-xs uppercase tracking-wider text-muted-foreground">Parents</p>
              {(e.parents ?? []).map((p: any, i: number) => <p key={i} className="text-sm">{fullName(p)} · <span className="text-muted-foreground">{p.tel ?? p.email}</span></p>)}
            </div>
          )}
        </DataPanel>
        <div className="grid gap-4 lg:col-span-2 md:grid-cols-2">
          <DataPanel title="Traitements" icon={PillIcon} spec={specs.enfantMedic} demoData={demoMedic} vars={v}>
            {(d) => toList(d).length ? toList(d).map((m, i) => <Row key={i} k={m.nom} v={m.posologie ?? "—"} />) : <Empty />}
          </DataPanel>
          <DataPanel title="Ordonnances" icon={ScrollText} spec={specs.enfantOrdo} demoData={demoOrdo} vars={v}>
            {(d) => [...store.documents.filter((x) => x.enfant?._id === enfantId && x.type === "Ordonnance"), ...toList(d)].map((o, i) => {
              const url = o.url ?? o.lien ?? "";
              return <Row key={i} k={o.nom ?? (o.medicaments ?? []).map((m: any) => m.nom ?? m).join(", ")} v={<span className="inline-flex items-center gap-2">→ {fmtDate(o.dateFin ?? o.dateValidite)}{url && <a href={url} target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline underline-offset-2">Ouvrir</a>}</span>} />;
            })}
          </DataPanel>
          <DataPanel title="Diagnostics IA" icon={BrainCircuit} spec={specs.enfantDiag} demoData={demoDiag} vars={v}>
            {(d) => toList(d).length ? toList(d).map((x, i) => <Row key={i} k={`${fmtDate(x.createdAt)} · ${symptomLabel(x)}`} v={diagnosticLabel(x)} />) : <Empty />}
          </DataPanel>
          <DataPanel title="Transmissions" icon={NotebookPen} spec={specs.enfantTrans} demoData={demoTrans} vars={v}>
            {(d) => toList(d).length ? toList(d).map((t, i) => <Row key={i} k={t.type} v={t.contenu ?? t.message} />) : <Empty />}
          </DataPanel>
          <DataPanel title="Absences & présences" icon={CalendarX} spec={specs.enfantPresences} demoData={demoPresences} vars={v}>
            {(d) => toList(d).length ? toList(d).map((p, i) => (
              <Row
                key={p._id ?? p.id ?? i}
                k={`${fmtDate(p.date)}${p.dateFin && p.dateFin !== p.date ? ` → ${fmtDate(p.dateFin)}` : ""}`}
                v={(
                  <span className="inline-flex flex-wrap items-center justify-end gap-2">
                    <Pill tone={p.present === false ? "danger" : "success"}>{p.present === false ? "Absent(e)" : "Présent(e)"}</Pill>
                    {p.motif && <span>{p.motif}</span>}
                    {p.auteur && <span className="text-xs text-muted-foreground">par {fullName(p.auteur)}</span>}
                  </span>
                )}
              />
            )) : <Empty text="Aucune absence signalée pour cet enfant." />}
          </DataPanel>
          <Panel title="Documents" icon={FileText} spec={specs.enfantDocs} demo={docsR.demo} reason={docsR.reason}>
            {otherDocs.length ? otherDocs.map((x, i) => {
              const url = x.url ?? x.lien ?? "";
              return <Row key={i} k={x.type ?? x.nom} v={<span className="inline-flex items-center gap-2"><Pill tone={x.statut === "valide" ? "success" : x.statut === "rejete" ? "danger" : "warning"}>{String(x.statut ?? "en_attente").replace("_", " ")}</Pill>{url && <a href={url} target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline underline-offset-2">Ouvrir</a>}</span>} />;
            }) : <Empty text="Aucun document libre. Utilisez « Ajouter un document » pour un PAI, une autorisation de sortie, une ordonnance…" />}
          </Panel>
          <Panel title="Dossier d'inscription" icon={QrCode} spec={specs.docsOblig} demo={dossierR.demo} reason={dossierR.reason}>
            {requiredTypes.length ? (
              <ul className="space-y-2 text-sm">
                {requiredTypes.map((d) => {
                  const alert = alertes.find((a: any) => sameType(a.type, d));
                  const motif = alert?.motif ? String(alert.motif) : "";
                  const tone = motif === "expiration_proche" ? "warning" : motif ? "danger" : "success";
                  const label = motif === "manquant" ? "Manquante" : motif === "rejete" ? "Rejetée" : motif === "expire" ? "Expirée" : motif === "expiration_proche" ? "Expire bientôt" : "Présente";
                  return (
                    <li key={d} className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2">{has(d) ? <CheckCircle2 className="h-4 w-4 text-success" /> : <Circle className="h-4 w-4 text-muted-foreground" />}{d}</span>
                      <span className="flex items-center gap-2">
                        <Pill tone={tone as "success" | "warning" | "danger"}>{label}</Pill>
                        {(!has(d) || ["rejete", "expire", "expiration_proche"].includes(motif)) && (
                          <UploadDocButton size="sm" label={has(d) ? "Remplacer" : "Ajouter"} enfantId={enfantId} defaultType={d} types={requiredTypes} onUploaded={(doc) => setExtraDocs((x) => [doc, ...x])} />
                        )}
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : <Empty text="Aucun document d'inscription exigé par la crèche pour le moment." />}
          </Panel>
        </div>
      </div>
      <div className="mt-4">
        <Panel title="Liaison & accès — crèche, parents, médecins" icon={Link2} spec={specs.liensEnfant} demo={liensR.demo} reason={liensR.reason}>
          <LiaisonPanel enfantId={enfantId} code={enf.codeLiaison} prenom={enf.prenom} liens={toList(liensR.data)} />
        </Panel>
      </div>
      <div className="mt-4"><VaccinPanel enfantId={enfantId} /></div>
      <MedicalExchanges enfantId={enfantId} />
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <ConsentPanel enfantId={enfantId} />
        <AccesHistorique enfantId={enfantId} />
      </div>
      <div className="mt-4"><SosHistorique enfantId={enfantId} /></div>
      </AccessGuard>
    </DashboardShell>
  );
}
