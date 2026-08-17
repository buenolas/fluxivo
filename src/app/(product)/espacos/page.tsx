import type { Metadata } from "next";
import Link from "next/link";
import { EnvelopeOpen, FolderOpen, Plus, WarningCircle } from "@phosphor-icons/react/dist/ssr";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { PageHeader } from "@/components/product/page-header";
import { SpaceCard } from "@/components/product/space-card";
import { StatePanel } from "@/components/product/state-panel";
import { listSpacesOverview } from "@/features/spaces/data";

export const dynamic = "force-dynamic";
import { memberRoleLabels } from "@/features/spaces/domain";

export const metadata: Metadata = { title: "Meus Espaços" };

function relativeExpiry(expiresAt: string) {
  const hours = Math.max(0, Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 3_600_000));
  return hours <= 48 ? `Expira em ${hours} hora${hours === 1 ? "" : "s"}` : `Válido até ${new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium" }).format(new Date(expiresAt))}`;
}

export default async function SpacesPage() {
  let overview: Awaited<ReturnType<typeof listSpacesOverview>>;
  try {
    overview = await listSpacesOverview();
  } catch (error) {
    console.error("Fluxivo spaces overview unavailable", error);
    return (
      <div className="space-y-8">
        <PageHeader description="Seus dados continuam protegidos. Tente carregar novamente em alguns instantes." eyebrow="Visão geral" title="Meus Espaços" />
        <StatePanel action={<Button asChild><Link href="/espacos">Tentar novamente</Link></Button>} description="Não foi possível consultar seus Espaços agora. Nenhuma alteração foi feita." state="error" title="Não foi possível carregar seus Espaços" />
      </div>
    );
  }
  const { financialsAvailable, invitationsAvailable, spaces, invitations } = overview;
  const unavailableData = [
    !financialsAvailable ? "resumos financeiros" : null,
    !invitationsAvailable ? "convites pendentes" : null,
  ].filter((item): item is string => item !== null);
  const active = spaces.filter((space) => !["finalized", "archived"].includes(space.status));
  const closed = spaces.filter((space) => ["finalized", "archived"].includes(space.status));

  return (
    <div className="space-y-10">
      <PageHeader
        action={<Button asChild><Link href="/espacos/novo"><Plus aria-hidden="true" /> Novo Espaço</Link></Button>}
        description="Acompanhe objetivos compartilhados e forme o grupo com papéis claros."
        eyebrow="Visão geral"
        title="Meus Espaços"
      />

      {unavailableData.length ? (
        <Alert aria-live="polite" role="status" variant="default">
          <WarningCircle aria-hidden="true" />
          <AlertTitle>Alguns dados estão indisponíveis</AlertTitle>
          <AlertDescription>
            {unavailableData.join(" e ")} não puderam ser carregados agora. Os demais dados continuam disponíveis.{" "}
            <Link className="font-medium text-primary underline underline-offset-4" href="/espacos">Tentar novamente</Link>
          </AlertDescription>
        </Alert>
      ) : null}

      {invitations.length ? (
        <section aria-labelledby="pending-invitations-title" className="space-y-3">
          <h2 className="text-xl font-semibold" id="pending-invitations-title">Convites pendentes</h2>
          {invitations.map((invitation) => (
            <Card className="border-primary/25 bg-primary/5" key={invitation.invitation_id}>
              <CardContent className="flex items-start gap-4 p-5">
                <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground"><EnvelopeOpen aria-hidden="true" className="size-5" weight="fill" /></div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold">{invitation.space_name}</h3>
                    <Badge variant="secondary">{relativeExpiry(invitation.expires_at)}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{invitation.inviter_name} convidou você como {memberRoleLabels[invitation.role]}. Use o link individual recebido por e-mail para aceitar.</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </section>
      ) : null}

      {!spaces.length ? (
        <StatePanel
          action={<Button asChild><Link href="/espacos/novo"><Plus aria-hidden="true" /> Criar primeiro Espaço</Link></Button>}
          description="Quando você criar ou aceitar um convite, seus objetivos compartilhados aparecerão aqui."
          icon={<FolderOpen className="size-7" weight="fill" />}
          state="empty"
          title="Nenhum Espaço por aqui ainda"
        />
      ) : null}

      {active.length ? (
        <section aria-labelledby="active-spaces-title">
          <div className="mb-5 flex items-center justify-between gap-4">
            <div><h2 className="text-xl font-semibold" id="active-spaces-title">Espaços ativos</h2><p className="mt-1 text-sm text-muted-foreground">Objetivos em planejamento, andamento ou alcançados.</p></div>
            <Badge variant="outline">{active.length}</Badge>
          </div>
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{active.map((space) => <SpaceCard financialsAvailable={financialsAvailable} key={space.id} space={space} />)}</div>
        </section>
      ) : null}

      {closed.length ? (
        <section aria-labelledby="closed-spaces-title">
          <div className="mb-5"><h2 className="text-xl font-semibold" id="closed-spaces-title">Finalizados e arquivados</h2><p className="mt-1 text-sm text-muted-foreground">Preservados como somente leitura até uma reabertura auditada.</p></div>
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{closed.map((space) => <SpaceCard archived financialsAvailable={financialsAvailable} key={space.id} space={space} />)}</div>
        </section>
      ) : null}
    </div>
  );
}
