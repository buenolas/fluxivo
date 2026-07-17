import type { Metadata } from "next";
import Link from "next/link";
import { ClockCountdown, EnvelopeOpen, ShieldCheck, WarningCircle } from "@phosphor-icons/react/dist/ssr";

import { AuthCard } from "@/components/auth/auth-card";
import { SubmitButton } from "@/components/forms/submit-button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { acceptInvitationAction } from "@/features/spaces/actions";
import { memberRoleLabels } from "@/features/spaces/domain";
import { getVerifiedClaims } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Convite" };

export default async function InvitationPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ erro?: string }> }) {
  const [{ token }, { erro }, claims] = await Promise.all([params, searchParams, getVerifiedClaims()]);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_invitation_preview", { p_token: token });
  const preview = data?.[0];

  if (error || !preview) {
    return <AuthCard description="O link pode estar incorreto ou ter sido substituído por um reenvio." eyebrow="Convite indisponível" icon={<WarningCircle aria-hidden="true" className="size-6" weight="fill" />} title="Não encontramos este convite"><Alert variant="destructive"><AlertTitle>Link inválido</AlertTitle><AlertDescription>Peça ao Responsável um novo convite. Nenhum acesso foi concedido.</AlertDescription></Alert><Button asChild className="w-full"><Link href="/espacos">Ir para Meus Espaços</Link></Button></AuthCard>;
  }

  const pending = preview.state === "pending";
  const accept = acceptInvitationAction.bind(null, token);
  const next = `/convites/${encodeURIComponent(token)}`;

  return (
    <AuthCard description="Confira o objetivo, quem convidou e a conta correta antes de aceitar." eyebrow="Convite individual" icon={<EnvelopeOpen aria-hidden="true" className="size-6" weight="fill" />} title={`Participe de ${preview.space_name}`}>
      {erro ? <Alert variant="destructive"><WarningCircle aria-hidden="true" /><AlertTitle>Convite não aceito</AlertTitle><AlertDescription>{erro}</AlertDescription></Alert> : null}
      <Card><CardContent className="space-y-4 p-5"><div className="flex flex-wrap gap-2"><Badge>{memberRoleLabels[preview.role]}</Badge><Badge variant={pending ? "secondary" : "outline"}>{preview.state === "accepted" ? "Já aceito" : preview.state === "revoked" ? "Revogado" : preview.state === "expired" ? "Expirado" : "Pendente"}</Badge></div><dl className="grid gap-3 text-sm"><div><dt className="text-muted-foreground">Convidado por</dt><dd className="font-medium">{preview.inviter_name}</dd></div><div><dt className="text-muted-foreground">Conta destinatária</dt><dd className="font-mono text-xs">{preview.recipient_hint}</dd></div><div><dt className="flex items-center gap-1 text-muted-foreground"><ClockCountdown aria-hidden="true" /> Validade</dt><dd>{new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeStyle: "short" }).format(new Date(preview.expires_at))}</dd></div></dl></CardContent></Card>
      {!claims ? <div className="space-y-3"><Alert><ShieldCheck aria-hidden="true" /><AlertTitle>Entre com o e-mail convidado</AlertTitle><AlertDescription>O banco compara o e-mail autenticado antes de conceder acesso.</AlertDescription></Alert><Button asChild className="w-full"><Link href={`/login?next=${encodeURIComponent(next)}`}>Entrar para aceitar</Link></Button></div> : pending ? <form action={accept}><SubmitButton className="w-full" pendingLabel="Validando convite…">Aceitar convite</SubmitButton></form> : <Button asChild className="w-full"><Link href="/espacos">Ver meus Espaços</Link></Button>}
    </AuthCard>
  );
}

