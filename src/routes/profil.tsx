import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { UserRound, KeyRound, Download, Camera, ShieldCheck } from "lucide-react";
import { SecuritySettings } from "@/components/auth/security-settings";
import { UserAvatar, useSessionUser, patchSessionUser } from "@/components/dash/beta";
import { send } from "@/lib/mutate";
import { RgpdButton } from "@/components/dash/medical";
import { toast } from "sonner";
import { DashboardShell } from "@/components/dash/shell";
import { DataPanel, Panel, fullName } from "@/components/dash/widgets";
import { DemoBadge } from "@/components/dash/demo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { specs } from "@/lib/specs";
import { apiFetch, getSession } from "@/lib/api";

export const Route = createFileRoute("/profil")({
  head: () => ({
    meta: [
      { title: "Mon profil — Kids'Med IA" },
      { name: "description", content: "Informations du compte, mot de passe et données personnelles." },
      { property: "og:title", content: "Mon profil — Kids'Med IA" },
      { property: "og:description", content: "Gérer mon compte Kids'Med IA." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Profil,
});

const demo = { prenom: "Inès", nom: "Moreau", email: "ines@soleils.fr", tel: "06 12 34 56 78", role: "creche" };

function PhotoPanel() {
  const user = useSessionUser();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  async function onFile(f: File | undefined) {
    if (!f) return;
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { toast.error("Format accepté : JPG, PNG ou WebP."); return; }
    if (f.size > 2 * 1024 * 1024) { toast.error("Image trop lourde (2 Mo maximum)."); return; }
    setBusy(true);
    try {
      const fd = new FormData(); fd.append("photo", f);
      let url: string | undefined;
      if (specs.avatar.status === "ok" && !getSession()?.demo) url = (await send<{ avatarUrl: string }>("POST", specs.avatar.path, fd)).data.avatarUrl;
      else url = await new Promise<string>((res) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.readAsDataURL(f); });
      patchSessionUser({ avatarUrl: url });
      qc.invalidateQueries({ queryKey: ["api", specs.profile.id] });
      toast.success("Photo de profil mise à jour");
    } catch (e) { toast.error("Photo refusée", { description: (e as Error).message }); } finally { setBusy(false); }
  }
  async function removePhoto() {
    setBusy(true);
    try {
      if (!getSession()?.demo) await send("DELETE", specs.avatarDelete.path);
      patchSessionUser({ avatarUrl: undefined });
      qc.invalidateQueries({ queryKey: ["api", specs.profile.id] });
      toast.success("Photo de profil retirée");
    } catch (e) { toast.error("Retrait impossible", { description: (e as Error).message }); } finally { setBusy(false); }
  }
  return (
    <Panel title="Photo de profil" icon={Camera}>
      <div className="flex items-center gap-4">
        <UserAvatar user={user} className="h-20 w-20 text-2xl" />
        <div className="flex flex-col gap-2">
          <Button asChild variant="outline" disabled={busy}><label className="cursor-pointer">Changer la photo<input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} /></label></Button>
          {user?.avatarUrl ? <Button variant="ghost" size="sm" onClick={removePhoto} disabled={busy}>Retirer</Button> : null}
          <p className="text-xs text-muted-foreground">JPG, PNG ou WebP — 2 Mo maximum. Disponible pour tous les comptes.</p>
        </div>
      </div>
    </Panel>
  );
}

function InfoForm({ u }: { u: any }) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const body = { prenom: String(f.get("prenom") ?? ""), nom: String(f.get("nom") ?? ""), telephone: String(f.get("telephone") ?? "") };
    setBusy(true);
    try {
      const res = await send<any>("PUT", specs.profileUpdate.path, body);
      const updated = res.data && typeof res.data === "object" && !Array.isArray(res.data) ? res.data : body;
      patchSessionUser({ prenom: updated.prenom ?? body.prenom, nom: updated.nom ?? body.nom, telephone: updated.telephone ?? body.telephone } as any);
      qc.setQueryData(["api", specs.profile.id, null], (old: any) => old ? { ...old, data: { ...(old.data ?? {}), ...updated } } : old);
      if (!res.demo) qc.invalidateQueries({ queryKey: ["api", specs.profile.id] });
      toast.success(res.demo ? "Coordonnées mises à jour (démo)" : "Coordonnées enregistrées");
    } catch (err) { toast.error((err as Error).message); } finally { setBusy(false); }
  }
  return (
    <form onSubmit={save} className="space-y-3 text-sm">
      <p className="font-display text-2xl font-semibold">{fullName(u)}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5"><Label htmlFor="prenom">Prénom</Label><Input id="prenom" name="prenom" defaultValue={u.prenom ?? ""} required /></div>
        <div className="space-y-1.5"><Label htmlFor="nom">Nom</Label><Input id="nom" name="nom" defaultValue={u.nom ?? ""} required /></div>
      </div>
      <div className="space-y-1.5"><Label htmlFor="telephone">Téléphone</Label><Input id="telephone" name="telephone" type="tel" defaultValue={u.telephone ?? u.tel ?? ""} /></div>
      <p><span className="text-muted-foreground">E-mail :</span> {u.email ?? "—"} · <span className="text-muted-foreground">Rôle :</span> {u.role ?? "—"}</p>
      <Button type="submit" disabled={busy}>Enregistrer</Button>
    </form>
  );
}

function Profil() {
  const [busy, setBusy] = useState(false);
  const sessionUser = getSession()?.user;
  // En session réelle, aucune valeur de démonstration ne complète le profil.
  const profileFallback = getSession()?.demo ? { ...demo, ...(sessionUser as any) } : { ...(sessionUser as any) };
  async function changePwd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (getSession()?.demo) { toast.info("Mode démo : mot de passe non modifié."); return; }
    setBusy(true);
    try {
      await apiFetch("/auth/change-password", { method: "POST", body: JSON.stringify({ currentPassword: f.get("current"), newPassword: f.get("next") }) });
      toast.success("Mot de passe modifié");
      e.currentTarget.reset();
    } catch (err) { toast.error((err as Error).message); } finally { setBusy(false); }
  }
  return (
    <DashboardShell title="Paramètres du compte">
      <div className="grid gap-4 lg:grid-cols-2">
        <PhotoPanel />
        <Panel title="Sécurité de connexion" icon={ShieldCheck}><SecuritySettings /></Panel>
        <DataPanel title="Mes informations" icon={UserRound} spec={specs.profile} demoData={profileFallback}>
          {(u: any) => {
            const merged = { ...profileFallback, ...(u && !Array.isArray(u) ? u : {}) };
            return <InfoForm key={`${merged._id ?? merged.id ?? "me"}-${merged.prenom ?? ""}-${merged.nom ?? ""}`} u={merged} />;
          }}
        </DataPanel>
        <Panel title="Changer le mot de passe" icon={KeyRound}>
          <form onSubmit={changePwd} className="space-y-3">
            <div className="space-y-1.5"><Label htmlFor="current">Mot de passe actuel</Label><Input id="current" name="current" type="password" required /></div>
            <div className="space-y-1.5"><Label htmlFor="next">Nouveau mot de passe</Label><Input id="next" name="next" type="password" required minLength={8} /></div>
            <Button type="submit" disabled={busy}>Modifier</Button>
          </form>
        </Panel>
        <Panel title="Mes données (RGPD)" icon={Download} actions={specs.exportData.status !== "ok" ? <DemoBadge spec={specs.exportData} reason="Export RGPD indisponible sur cette version de l'API." /> : undefined}>
          <p className="mb-3 text-sm text-muted-foreground">Demandez l'accès, la rectification, l'effacement ou l'anonymisation de vos données.</p>
          <RgpdButton />
        </Panel>
      </div>
    </DashboardShell>
  );
}
