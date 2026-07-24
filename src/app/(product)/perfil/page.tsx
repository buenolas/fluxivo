import type { Metadata } from "next";
import { CheckCircle, DownloadSimple, FloppyDisk, Info, Trash, UserCircle } from "@phosphor-icons/react/dist/ssr";

import { SubmitButton } from "@/components/forms/submit-button";
import { AvatarUploadForm } from "@/components/profile/avatar-upload-form";
import { PageFeedback } from "@/components/product/page-feedback";
import { PageHeader } from "@/components/product/page-header";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateNotificationPreferencesAction, updateProfileAction } from "@/features/profile/actions";
import { getProfileWithPreferences } from "@/features/profile/data";
import { identityFromClaims } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Meu perfil" };

const timezones = ["America/Sao_Paulo", "America/Manaus", "America/Cuiaba", "America/Recife", "America/Fortaleza", "America/Belem", "America/Rio_Branco"];

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ sucesso?: string; erro?: string }> }) {
  const [{ avatarUrl, claims, profile, preferences }, feedback] = await Promise.all([getProfileWithPreferences(), searchParams]);
  const identity = identityFromClaims(claims);

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <PageHeader description="Ajuste como seu nome, fuso e comunicações aparecem nos objetivos compartilhados." eyebrow="Sua conta" title="Meu perfil" />
      <PageFeedback error={feedback.erro} success={feedback.sucesso} />

      <Card>
        <CardHeader><CardTitle>Foto do perfil</CardTitle><CardDescription>Personalize como você aparece nos espaços compartilhados.</CardDescription></CardHeader>
        <CardContent><AvatarUploadForm currentAvatarUrl={avatarUrl} initials={identity.initials} name={identity.name} /></CardContent>
      </Card>

      <Card>
        <form action={updateProfileAction}>
          <CardHeader className="flex flex-row items-center gap-4 border-b pb-5">
            <Avatar className="size-16"><AvatarImage alt={`Avatar de ${identity.name}`} src={avatarUrl ?? undefined} /><AvatarFallback className="bg-primary/10 text-lg font-bold text-primary">{identity.initials}</AvatarFallback></Avatar>
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <CardTitle className="min-w-0">{profile.full_name}</CardTitle>
                <Badge className="h-6 gap-1.5 px-2.5 text-xs font-medium" variant="outline"><CheckCircle aria-hidden="true" className="size-3.5 text-primary" weight="fill" />Conta autenticada</Badge>
              </div>
              <CardDescription className="truncate">{identity.email}</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="grid gap-5 pt-1 sm:grid-cols-2">
            <div className="space-y-2"><Label htmlFor="profile-name">Nome completo</Label><Input defaultValue={profile.full_name} id="profile-name" maxLength={120} minLength={2} name="fullName" required /></div>
            <div className="space-y-2"><Label htmlFor="profile-timezone">Fuso horário</Label><select className="h-11 w-full rounded-xl border bg-background px-3 text-sm" defaultValue={profile.timezone} id="profile-timezone" name="timezone">{timezones.map((timezone) => <option key={timezone} value={timezone}>{timezone}</option>)}</select></div>
          </CardContent>
          <CardFooter className="justify-end border-t"><SubmitButton pendingLabel="Salvando…"><UserCircle aria-hidden="true" /> Salvar perfil</SubmitButton></CardFooter>
        </form>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <form action={updateNotificationPreferencesAction}>
            <CardHeader><CardTitle>Preferências de e-mail</CardTitle><CardDescription>Mensagens essenciais de segurança e participação permanecem ativas.</CardDescription></CardHeader>
            <CardContent className="space-y-3">
              <Preference checked disabled label="Convites, papéis e remoções" name="essentialMembership" />
              <Preference checked disabled label="Objetivo alcançado" name="essentialGoal" />
              <Preference checked={preferences.email_deadlines} label="Lembretes de prazo" name="emailDeadlines" />
              <Preference checked={preferences.email_transactions} label="Atualizações de movimentações" name="emailTransactions" />
              <Preference checked={preferences.email_weekly_summary} description="Segunda-feira, 08:00 no seu fuso" label="Resumo semanal" name="emailWeeklySummary" />
            </CardContent>
            <CardFooter className="justify-end border-t"><SubmitButton pendingLabel="Salvando…" variant="outline"><FloppyDisk aria-hidden="true" /> Salvar preferências</SubmitButton></CardFooter>
          </form>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Seus dados</CardTitle><CardDescription>Controles de portabilidade e minimização conforme a LGPD.</CardDescription></CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start gap-3 rounded-xl bg-muted p-3 text-sm text-muted-foreground"><Info aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" weight="fill" /><p>A exclusão de conta será uma solicitação revisada: sessões são revogadas e a identidade minimizada sem apagar histórico financeiro auditável.</p></div>
            <div className="grid gap-3 sm:grid-cols-2"><Button disabled variant="outline"><DownloadSimple aria-hidden="true" /> Solicitar exportação — fase futura</Button><Button disabled variant="destructive"><Trash aria-hidden="true" /> Solicitar exclusão — fase futura</Button></div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Preference({ checked, description, disabled = false, label, name }: { checked: boolean; description?: string; disabled?: boolean; label: string; name: string }) {
  return <label className="flex min-h-14 items-center justify-between gap-4 rounded-xl border p-3 text-sm"><span><span className="block font-medium">{label}</span>{description ? <span className="mt-0.5 block text-xs text-muted-foreground">{description}</span> : null}</span><input aria-label={label} className="size-5 accent-primary" defaultChecked={checked} disabled={disabled} name={name} type="checkbox" /></label>;
}
