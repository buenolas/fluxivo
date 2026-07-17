import type { Metadata } from "next";
import { ClockCounterClockwise, ShieldCheck } from "@phosphor-icons/react/dist/ssr";

import { PageHeader } from "@/components/product/page-header";
import { SpaceHeader } from "@/components/product/space-header";
import { StatePanel } from "@/components/product/state-panel";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { listSpaceAudit } from "@/features/spaces/data";
import { requireSpace, type SpaceRouteProps } from "@/lib/spaces/require-space";

export const metadata: Metadata = { title: "Histórico" };

const actionLabels: Record<string, string> = {
  "space.created": "Espaço criado", "space.updated": "Espaço atualizado", "space.activated": "Espaço colocado em andamento",
  "space.reopened": "Espaço reaberto", "space.finalized": "Espaço finalizado", "space.archived": "Espaço arquivado", "space.achieved": "Objetivo alcançado",
  "member.added": "Participante adicionado", "member.updated": "Participante atualizado", "member.removed": "Participante removido", "member.reactivated": "Participante reativado", "member.role_changed": "Papel de participante alterado",
  "invitation.created": "Convite criado", "invitation.resent": "Convite reenviado", "invitation.revoked": "Convite revogado", "invitation.accepted": "Convite aceito",
  "budget_item.created": "Item de orçamento criado", "budget_item.updated": "Item de orçamento atualizado", "budget_item.archived": "Item de orçamento arquivado",
  "transaction.created": "Movimentação registrada", "transaction.updated": "Movimentação editada", "transaction.confirmed": "Movimentação confirmada", "transaction.cancelled": "Movimentação cancelada",
  "attachment.added": "Comprovante adicionado", "attachment.updated": "Comprovante atualizado", "attachment.removed": "Comprovante removido",
};

export default async function HistoryPage({ params }: SpaceRouteProps) {
  const { space, currentMembership } = await requireSpace(params);
  const events = await listSpaceAudit(space.id);
  return (
    <div className="space-y-8">
      <SpaceHeader current="Histórico" id={space.id} name={space.name} role={currentMembership.role} status={space.status} />
      <PageHeader description="Registro append-only das mudanças relevantes, sem tokens ou segredos." eyebrow={space.name} title="Histórico" />
      {events.length ? <ol className="relative space-y-4 before:absolute before:bottom-5 before:left-5 before:top-5 before:w-px before:bg-border">{events.map((event) => <li className="relative pl-12" key={event.id}><span className="absolute left-3 top-5 z-10 grid size-4 place-items-center rounded-full bg-primary ring-4 ring-background" /><Card><CardContent className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between"><div><div className="flex flex-wrap items-center gap-2"><h2 className="font-semibold">{actionLabels[event.action] ?? "Alteração registrada"}</h2><Badge variant="outline">{event.entity_type}</Badge></div><p className="mt-2 text-xs text-muted-foreground">Entidade {event.entity_id}</p>{event.before_data && event.after_data ? <p className="mt-2 text-xs text-muted-foreground">Valores anteriores e novos preservados para auditoria.</p> : null}</div><time className="shrink-0 font-mono text-xs text-muted-foreground" dateTime={event.created_at}>{new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(event.created_at))}</time></CardContent></Card></li>)}</ol> : <StatePanel description="As mudanças relevantes aparecerão aqui automaticamente." icon={<ClockCounterClockwise className="size-7" weight="fill" />} state="empty" title="Nenhum evento registrado" />}
      <Card className="bg-muted/30"><CardContent className="flex items-start gap-3 p-5 text-sm text-muted-foreground"><ShieldCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-success" weight="fill" /><p>Eventos não podem ser editados nem apagados pelo aplicativo.</p></CardContent></Card>
    </div>
  );
}
