import type { Metadata } from "next";
import { ClockCountdown, ShieldCheck, Trash, UsersThree } from "@phosphor-icons/react/dist/ssr";

import { SubmitButton } from "@/components/forms/submit-button";
import { InvitationForm } from "@/components/spaces/invitation-form";
import { ResendInvitationButton } from "@/components/spaces/resend-invitation-button";
import { PageFeedback } from "@/components/product/page-feedback";
import { PageHeader } from "@/components/product/page-header";
import { SpaceHeader } from "@/components/product/space-header";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { listMemberAvatarUrls, listSpaceInvitations } from "@/features/spaces/data";
import { updateExpectedContributionAction } from "@/features/finance/actions";
import { memberRoleLabels } from "@/features/spaces/domain";
import { removeMemberAction, revokeInvitationAction, updateMemberRoleAction } from "@/features/spaces/actions";
import { requireSpace, type SpaceRouteProps } from "@/lib/spaces/require-space";

export const metadata: Metadata = { title: "Participantes" };

function initials(name: string) { return name.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "FL"; }
function invitationState(invitation: { accepted_at: string | null; revoked_at: string | null; expires_at: string }) { if (invitation.accepted_at) return "Aceito"; if (invitation.revoked_at) return "Revogado"; if (new Date(invitation.expires_at) <= new Date()) return "Expirado"; return "Pendente"; }

export default async function ParticipantsPage({ params, searchParams }: SpaceRouteProps & { searchParams: Promise<{ sucesso?: string; erro?: string }> }) {
  const { space, memberships, currentMembership } = await requireSpace(params);
  const [avatarUrls, invitations, feedback] = await Promise.all([
    listMemberAvatarUrls(memberships.map((member) => member.user_id)),
    listSpaceInvitations(space.id),
    searchParams,
  ]);
  const isOwner = currentMembership.role === "owner";
  const pendingInvitations = invitations.filter((invitation) => invitationState(invitation) === "Pendente");

  return (
    <div className="space-y-8">
      <SpaceHeader current="Participantes" id={space.id} name={space.name} role={currentMembership.role} status={space.status} />
      <PageHeader description="Papéis claros e acesso revogável mantêm o grupo seguro." eyebrow={space.name} title="Participantes" />
      <PageFeedback error={feedback.erro} success={feedback.sucesso} />
      {isOwner ? <Card><CardHeader><CardTitle>Convidar pessoa</CardTitle><CardDescription>O convite é enviado por e-mail. O link individual dura 7 dias e só funciona para a conta convidada.</CardDescription></CardHeader><CardContent><InvitationForm spaceId={space.id} /></CardContent></Card> : null}

      {isOwner && pendingInvitations.length ? <section aria-labelledby="pending-title" className="space-y-3"><h2 className="text-xl font-semibold" id="pending-title">Convites pendentes</h2>{pendingInvitations.map((invitation) => { const revoke = revokeInvitationAction.bind(null, space.id, invitation.id); return <Card className="border-warning bg-warning/10" key={invitation.id}><CardContent className="grid gap-4 p-5 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,28rem)]"><div className="flex items-start gap-3"><ClockCountdown aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-brand-deep" weight="fill" /><div><p className="font-semibold text-brand-deep">{invitation.email}</p><p className="mt-1 text-sm text-brand-deep">{memberRoleLabels[invitation.role]} · expira em {new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium" }).format(new Date(invitation.expires_at))}</p><form action={revoke} className="mt-3"><SubmitButton pendingLabel="Revogando…" size="sm" variant="destructive"><Trash aria-hidden="true" /> Revogar</SubmitButton></form></div></div><ResendInvitationButton invitationId={invitation.id} spaceId={space.id} /></CardContent></Card>; })}</section> : null}

      <section aria-labelledby="members-heading"><div className="mb-5 flex items-end justify-between gap-4"><div><h2 className="text-xl font-semibold" id="members-heading">Pessoas com acesso</h2><p className="mt-1 text-sm text-muted-foreground">Nomes são snapshots preservados para o histórico.</p></div><Badge variant="outline"><UsersThree aria-hidden="true" /> {memberships.length}</Badge></div><div className="grid gap-4 xl:grid-cols-2">{memberships.map((member) => { const updateRole = updateMemberRoleAction.bind(null, space.id, member.id); const updateContribution = updateExpectedContributionAction.bind(null, space.id, member.id); const remove = removeMemberAction.bind(null, space.id, member.id); return <Card key={member.id}><CardHeader className="flex flex-row items-center gap-4 border-b pb-4"><Avatar className="size-11"><AvatarImage alt={`Avatar de ${member.display_name_snapshot}`} src={avatarUrls.get(member.user_id)} /><AvatarFallback className="bg-primary/10 font-semibold text-primary">{initials(member.display_name_snapshot)}</AvatarFallback></Avatar><div className="min-w-0 flex-1"><CardTitle className="truncate text-base">{member.display_name_snapshot}</CardTitle><CardDescription>{member.user_id === currentMembership.user_id ? "Você" : "Participante ativo"}</CardDescription></div><Badge variant={member.role === "owner" ? "default" : "secondary"}>{memberRoleLabels[member.role]}</Badge></CardHeader>{isOwner ? <CardContent className="flex flex-wrap items-end gap-3 pt-1"><form action={updateRole} className="flex items-end gap-2"><label className="space-y-1 text-xs"><span className="block text-muted-foreground">Alterar papel</span><select className="h-9 rounded-lg border bg-background px-3 text-sm" defaultValue={member.role} name="role"><option value="owner">Responsável</option><option value="collaborator">Colaborador</option><option value="viewer">Visualizador</option></select></label><SubmitButton pendingLabel="Salvando…" size="sm" variant="outline">Salvar</SubmitButton></form><form action={updateContribution} className="flex items-end gap-2"><label className="space-y-1 text-xs"><span className="block text-muted-foreground">Cota esperada opcional</span><Input className="h-9 w-36" defaultValue={member.expected_contribution_cents ? (member.expected_contribution_cents / 100).toFixed(2).replace(".", ",") : ""} inputMode="decimal" name="expectedContribution" placeholder="Sem cota" /></label><SubmitButton pendingLabel="Salvando…" size="sm" variant="outline">Salvar cota</SubmitButton></form><form action={remove}><SubmitButton pendingLabel="Removendo…" size="sm" variant="destructive"><Trash aria-hidden="true" /> Remover</SubmitButton></form></CardContent> : null}</Card>; })}</div></section>
      <Card className="bg-muted/30"><CardContent className="flex items-start gap-3 p-5 text-sm text-muted-foreground"><ShieldCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-success" weight="fill" /><p>O último Responsável é protegido no banco. Remoções cortam acesso imediatamente e preservam autoria histórica.</p></CardContent></Card>
    </div>
  );
}
