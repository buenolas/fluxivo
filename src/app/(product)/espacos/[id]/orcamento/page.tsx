import type { Metadata } from "next";
import { Archive, FloppyDisk, Plus, Warning } from "@phosphor-icons/react/dist/ssr";

import { SubmitButton } from "@/components/forms/submit-button";
import { PageFeedback } from "@/components/product/page-feedback";
import { PageHeader } from "@/components/product/page-header";
import { SpaceHeader } from "@/components/product/space-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { archiveBudgetItemAction, createBudgetItemAction, updateBudgetItemAction } from "@/features/finance/actions";
import { getFinancialWorkspace } from "@/features/spaces/data";
import { isSpaceReadOnly } from "@/features/spaces/domain";
import { formatMoney } from "@/lib/money";
import { requireSpace, type SpaceRouteProps } from "@/lib/spaces/require-space";

export const metadata: Metadata = { title: "Orçamento" };

export default async function BudgetPage({ params, searchParams }: SpaceRouteProps & { searchParams: Promise<{ sucesso?: string; erro?: string }> }) {
  const { space, currentMembership } = await requireSpace(params);
  const [{ budgetItems, transactions }, feedback] = await Promise.all([getFinancialWorkspace(space.id), searchParams]);
  const isOwner = currentMembership.role === "owner";
  const readOnly = isSpaceReadOnly(space.status);
  const activeItems = budgetItems.filter((item) => !item.archived_at);
  const archivedItems = budgetItems.filter((item) => item.archived_at);
  const plannedTotal = activeItems.reduce((sum, item) => sum + item.planned_amount_cents, 0);
  const difference = plannedTotal - space.target_amount_cents;
  const createAction = createBudgetItemAction.bind(null, space.id);

  return <div className="space-y-8"><SpaceHeader current="Orçamento" id={space.id} name={space.name} role={currentMembership.role} status={space.status} /><PageHeader description="A soma detalhada pode divergir da meta; o Fluxivo alerta sem bloquear." eyebrow={space.name} title="Orçamento" /><PageFeedback error={feedback.erro} success={feedback.sucesso} />{difference !== 0 ? <Card className="border-warning bg-warning/10"><CardContent className="flex items-start gap-3 p-5"><Warning aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-warning" weight="fill" /><div><p className="font-semibold">Orçamento detalhado diferente da meta</p><p className="mt-1 text-sm text-muted-foreground">Itens: {formatMoney(plannedTotal, space.currency)} · meta: {formatMoney(space.target_amount_cents, space.currency)} · diferença: {formatMoney(Math.abs(difference), space.currency)} {difference > 0 ? "acima" : "abaixo"}.</p></div></CardContent></Card> : null}{isOwner && !readOnly ? <Card><form action={createAction}><CardHeader><CardTitle>Novo item</CardTitle><CardDescription>Use itens para categorizar toda saída.</CardDescription></CardHeader><CardContent className="grid gap-4 sm:grid-cols-3"><div className="space-y-2"><Label htmlFor="budget-name">Nome</Label><Input id="budget-name" name="name" required /></div><div className="space-y-2"><Label htmlFor="budget-amount">Valor planejado</Label><Input id="budget-amount" inputMode="decimal" name="amount" required /></div><div className="space-y-2"><Label htmlFor="budget-date">Data-alvo</Label><Input id="budget-date" name="targetDate" type="date" /></div></CardContent><CardFooter className="justify-end border-t"><SubmitButton pendingLabel="Criando…"><Plus aria-hidden="true" /> Criar item</SubmitButton></CardFooter></form></Card> : null}<section aria-labelledby="budget-active"><div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-semibold" id="budget-active">Itens ativos</h2><Badge variant="outline">{activeItems.length}</Badge></div>{activeItems.length ? <div className="grid gap-4 lg:grid-cols-2">{activeItems.map((item) => { const realized = transactions.filter((transaction) => transaction.budget_item_id === item.id && transaction.type === "expense" && transaction.status === "confirmed").reduce((sum, transaction) => sum + transaction.amount_cents, 0); const update = updateBudgetItemAction.bind(null, space.id, item.id); const archive = archiveBudgetItemAction.bind(null, space.id, item.id); return <Card key={item.id}><CardHeader><div className="flex items-start justify-between gap-3"><div><CardTitle>{item.name}</CardTitle><CardDescription>{item.target_date ?? "Sem data-alvo"}</CardDescription></div>{realized > item.planned_amount_cents ? <Badge variant="destructive">Acima do planejado</Badge> : <Badge variant="secondary">Ativo</Badge>}</div></CardHeader><CardContent><dl className="grid grid-cols-2 gap-4"><div><dt className="text-xs text-muted-foreground">Planejado</dt><dd className="font-mono font-semibold">{formatMoney(item.planned_amount_cents, space.currency)}</dd></div><div><dt className="text-xs text-muted-foreground">Realizado confirmado</dt><dd className="font-mono font-semibold">{formatMoney(realized, space.currency)}</dd></div></dl>{isOwner && !readOnly ? <details className="mt-5 rounded-xl border p-4"><summary className="cursor-pointer text-sm font-medium">Editar item</summary><form action={update} className="mt-4 grid gap-3 sm:grid-cols-3"><Input aria-label={`Nome de ${item.name}`} defaultValue={item.name} name="name" required /><Input aria-label={`Valor de ${item.name}`} defaultValue={(item.planned_amount_cents / 100).toFixed(2).replace(".", ",")} name="amount" required /><Input aria-label={`Data de ${item.name}`} defaultValue={item.target_date ?? ""} name="targetDate" type="date" /><SubmitButton pendingLabel="Salvando…" size="sm"><FloppyDisk aria-hidden="true" /> Salvar</SubmitButton></form><form action={archive} className="mt-3"><SubmitButton pendingLabel="Arquivando…" size="sm" variant="destructive"><Archive aria-hidden="true" /> Arquivar</SubmitButton></form></details> : null}</CardContent></Card>; })}</div> : <Card><CardContent className="p-8 text-center text-sm text-muted-foreground">Nenhum item ativo.</CardContent></Card>}</section>{archivedItems.length ? <section aria-labelledby="budget-archived"><h2 className="mb-4 text-xl font-semibold" id="budget-archived">Itens arquivados</h2><div className="flex flex-wrap gap-2">{archivedItems.map((item) => <Badge key={item.id} variant="outline">{item.name}</Badge>)}</div></section> : null}</div>;
}

