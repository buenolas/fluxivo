import type { Metadata } from "next";
import Link from "next/link";
import { ChartBar, GearSix, Info, TrendUp, Warning } from "@phosphor-icons/react/dist/ssr";

import { PageFeedback } from "@/components/product/page-feedback";
import { PageHeader } from "@/components/product/page-header";
import { SpaceHeader } from "@/components/product/space-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { buildFinancialAlerts, calculateFinancialSummary } from "@/features/finance/calculations";
import { getFinancialWorkspace, hasExpiringInvitation } from "@/features/spaces/data";
import { formatMoney } from "@/lib/money";
import { requireSpace, type SpaceRouteProps } from "@/lib/spaces/require-space";

export const metadata: Metadata = { title: "Visão geral" };

export default async function SpacePage({ params, searchParams }: SpaceRouteProps & { searchParams: Promise<{ sucesso?: string; erro?: string }> }) {
  const { space, memberships, currentMembership } = await requireSpace(params);
  const [{ budgetItems, transactions }, feedback, expiringInvitation] = await Promise.all([
    getFinancialWorkspace(space.id, { includeAttachments: false }),
    searchParams,
    currentMembership.role === "owner" ? hasExpiringInvitation(space.id) : Promise.resolve(false),
  ]);
  const summary = calculateFinancialSummary(space.target_amount_cents, budgetItems, transactions, memberships);
  const alerts = buildFinancialAlerts(space.target_amount_cents, space.target_date, space.status, summary, transactions);
  if (expiringInvitation) alerts.push({ level: "warning", title: "Convite expirando", body: "Há convite pendente que expira nas próximas 48 horas." });
  const maxContribution = Math.max(...summary.contributions.map((item) => Math.max(item.confirmed, item.expected ?? 0)), 1);

  const metrics = [
    ["Meta total", space.target_amount_cents], ["Total recebido", summary.totalReceived],
    ["Total gasto", summary.totalSpent], ["Saldo atual", summary.balance],
    ["Falta arrecadar", summary.missing],
  ] as const;

  return (
    <div className="space-y-8">
      <SpaceHeader id={space.id} name={space.name} role={currentMembership.role} status={space.status} />
      <PageHeader
        action={currentMembership.role === "owner" ? <Button asChild variant="outline"><Link href={`/espacos/${space.id}/configuracoes`}><GearSix aria-hidden="true" /> Configurações</Link></Button> : null}
        description={space.description || "Objetivo financeiro compartilhado."}
        eyebrow="Visão geral do grupo"
        title={space.name}
      />
      <PageFeedback error={feedback.erro} success={feedback.sucesso} />

      <section aria-label="Indicadores oficiais" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {metrics.map(([label, value]) => <Card key={label}><CardHeader><CardDescription>{label}</CardDescription><CardTitle className="font-mono text-2xl">{formatMoney(value, space.currency)}</CardTitle></CardHeader></Card>)}
        <Card><CardHeader><CardDescription>Progresso confirmado</CardDescription><CardTitle className="font-mono text-2xl">{summary.progress.toFixed(1)}%</CardTitle></CardHeader><CardContent><div aria-label={`${summary.progress.toFixed(1)}% da meta confirmado`} className="h-3 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(summary.visualProgress)}><div className="h-full rounded-full bg-primary" style={{ width: `${summary.visualProgress}%` }} /></div>{summary.surplus > 0 ? <p className="mt-2 text-sm text-success">Excedente de {formatMoney(summary.surplus, space.currency)}</p> : null}</CardContent></Card>
      </section>

      <Card className="border-primary/20 bg-primary/[0.035]"><CardHeader><div className="flex items-start gap-3"><Info aria-hidden="true" className="mt-0.5 size-5 text-primary" weight="fill" /><div><CardTitle className="text-base">Projeção separada dos totais oficiais</CardTitle><CardDescription>Previstos e Pendentes entram somente aqui. Cancelados não entram.</CardDescription></div></div></CardHeader><CardContent className="grid gap-4 sm:grid-cols-3"><Projection label="Entradas projetadas" value={formatMoney(summary.projectedReceived, space.currency)} /><Projection label="Saídas projetadas" value={formatMoney(summary.projectedSpent, space.currency)} /><Projection label="Saldo projetado" value={formatMoney(summary.projectedBalance, space.currency)} /></CardContent></Card>

      {alerts.length ? <section aria-labelledby="alerts-title"><h2 className="mb-4 text-xl font-semibold" id="alerts-title">Pontos de atenção</h2><div className="grid gap-3 lg:grid-cols-2">{alerts.map((alert) => <Card className={alert.level === "success" ? "border-success/40 bg-success/10" : "border-warning bg-warning/10"} key={alert.title}><CardContent className="flex items-start gap-3 p-5">{alert.level === "success" ? <TrendUp aria-hidden="true" className="mt-0.5 size-5 text-success" weight="fill" /> : <Warning aria-hidden="true" className="mt-0.5 size-5 text-warning" weight="fill" />}<div><h3 className="font-semibold">{alert.title}</h3><p className={`mt-1 text-sm ${alert.level === "success" ? "text-foreground" : "text-muted-foreground"}`}>{alert.body}</p></div></CardContent></Card>)}</div></section> : null}

      <div className="grid gap-6 xl:grid-cols-2">
        <Card><CardHeader><CardTitle>Planejado versus realizado</CardTitle><CardDescription>Saídas confirmadas por item · o preenchimento mostra quanto do próprio item já foi realizado · {space.currency}</CardDescription></CardHeader><CardContent className="space-y-5">{summary.budget.map((item) => { const planned = Math.max(item.planned_amount_cents, 1); const percentage = (item.realized / planned) * 100; const visualPercentage = Math.min(Math.max(percentage, 0), 100); return <div className="space-y-2" key={item.id}><div className="flex justify-between gap-4 text-sm"><span className="font-medium">{item.name}</span><span className="font-mono">{formatMoney(item.realized, space.currency)} / {formatMoney(item.planned_amount_cents, space.currency)}</span></div><div aria-label={`${item.name}: ${percentage.toFixed(1)}% do orçamento realizado`} aria-valuemax={100} aria-valuemin={0} aria-valuenow={Math.round(visualPercentage)} className="relative h-3 rounded-full bg-muted" role="progressbar"><div className="absolute h-3 w-full rounded-full bg-primary/15" /><div className={`absolute h-3 rounded-full ${percentage > 100 ? "bg-destructive" : "bg-primary"}`} style={{ width: `${visualPercentage}%` }} /></div>{percentage > 100 ? <p className="text-xs text-destructive">Acima do planejado em {formatMoney(item.realized - item.planned_amount_cents, space.currency)}.</p> : null}</div>; })}{!summary.budget.length ? <p className="text-sm text-muted-foreground">Adicione itens de orçamento para visualizar a comparação.</p> : null}</CardContent></Card>

        <Card><CardHeader><CardTitle>Contribuições por pessoa</CardTitle><CardDescription>Entradas confirmadas e cota esperada opcional · {space.currency}</CardDescription></CardHeader><CardContent className="space-y-5">{summary.contributions.map((item) => <div className="space-y-2" key={item.name}><div className="flex justify-between gap-4 text-sm"><span className="font-medium">{item.name}</span><span className="font-mono">{formatMoney(item.confirmed, space.currency)}</span></div><div className="h-3 rounded-full bg-muted"><div className="h-3 rounded-full bg-success" style={{ width: `${item.confirmed / maxContribution * 100}%` }} /></div>{item.expected !== null ? <p className="text-xs text-muted-foreground">Esperado: {formatMoney(item.expected, space.currency)} · diferença: {formatMoney(item.difference ?? 0, space.currency)}</p> : <p className="text-xs text-muted-foreground">Sem cota definida</p>}</div>)}</CardContent></Card>
      </div>

      <Card><CardHeader><div className="flex items-start gap-3"><ChartBar aria-hidden="true" className="mt-0.5 size-5 text-primary" /><div><CardTitle>Evolução financeira</CardTitle><CardDescription>Entradas, saídas e arrecadação acumulada confirmadas por data · {space.currency}</CardDescription></div></div></CardHeader><CardContent>{summary.timeline.length ? <div className="overflow-x-auto"><table className="w-full min-w-[38rem] text-sm"><thead><tr className="border-b text-left text-muted-foreground"><th className="py-3">Data</th><th className="py-3 text-right">Entradas</th><th className="py-3 text-right">Saídas</th><th className="py-3 text-right">Arrecadação acumulada</th></tr></thead><tbody>{summary.timeline.map((day) => <tr className="border-b last:border-0" key={day.date}><td className="py-3 font-mono">{day.date}</td><td className="py-3 text-right font-mono text-success">{formatMoney(day.income, space.currency)}</td><td className="py-3 text-right font-mono text-destructive">{formatMoney(day.expense, space.currency)}</td><td className="py-3 text-right font-mono font-semibold">{formatMoney(day.cumulativeIncome, space.currency)}</td></tr>)}</tbody></table></div> : <p className="text-sm text-muted-foreground">Confirme movimentações para iniciar a série histórica.</p>}</CardContent></Card>
    </div>
  );
}

function Projection({ label, value }: { label: string; value: string }) {
  return <div><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 font-mono text-lg font-semibold">{value}</p></div>;
}
