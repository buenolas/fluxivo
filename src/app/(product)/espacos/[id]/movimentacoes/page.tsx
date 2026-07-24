import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  Paperclip,
  PencilSimple,
  Prohibit,
  Trash,
} from "@phosphor-icons/react/dist/ssr";

import { ConfirmTransactionButton } from "@/components/finance/confirm-transaction-button";
import { ReceiptUploadForm } from "@/components/finance/receipt-upload-form";
import { TransactionForm } from "@/components/finance/transaction-form";
import { SubmitButton } from "@/components/forms/submit-button";
import { PageFeedback } from "@/components/product/page-feedback";
import { PageHeader } from "@/components/product/page-header";
import { SpaceHeader } from "@/components/product/space-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  cancelTransactionAction,
  createTransactionAction,
  removeReceiptAction,
  updateTransactionAction,
} from "@/features/finance/actions";
import { getFinancialWorkspace } from "@/features/spaces/data";
import { isSpaceReadOnly } from "@/features/spaces/domain";
import { formatMoney } from "@/lib/money";
import { requireSpace, type SpaceRouteProps } from "@/lib/spaces/require-space";

export const metadata: Metadata = { title: "Movimentações" };
const statusLabels = {
  planned: "Previsto",
  pending: "Pendente",
  confirmed: "Confirmado",
  cancelled: "Cancelado",
} as const;
const paymentLabels = {
  pix: "Pix",
  bank_transfer: "Transferência bancária",
  cash: "Dinheiro",
  card: "Cartão",
  boleto: "Boleto",
  other: "Outro",
} as const;

export default async function TransactionsPage({
  params,
  searchParams,
}: SpaceRouteProps & {
  searchParams: Promise<{ sucesso?: string; erro?: string }>;
}) {
  const { space, memberships, currentMembership } = await requireSpace(params);
  const [{ budgetItems, transactions, attachments }, feedback] =
    await Promise.all([getFinancialWorkspace(space.id), searchParams]);
  const canWrite =
    currentMembership.role !== "viewer" && !isSpaceReadOnly(space.status);
  const isOwner = currentMembership.role === "owner";
  const activeBudget = budgetItems.filter((item) => !item.archived_at);
  const createAction = createTransactionAction.bind(null, space.id);

  return (
    <div className="space-y-8">
      <SpaceHeader
        current="Movimentações"
        id={space.id}
        name={space.name}
        role={currentMembership.role}
        status={space.status}
      />
      <PageHeader
        description="Somente Confirmados afetam os totais oficiais. Cancelar preserva o registro."
        eyebrow={space.name}
        title="Movimentações"
      />
      <PageFeedback error={feedback.erro} success={feedback.sucesso} />
      {canWrite ? <TransactionForm action={createAction} activeBudget={activeBudget} currentMemberId={currentMembership.id} isOwner={isOwner} memberships={memberships} paymentLabels={paymentLabels} /> : null}
      {false && canWrite ? (
        <Card>
          <form action={createAction}>
            <CardHeader>
              <CardTitle>Registrar movimentação</CardTitle>
              <CardDescription>
                Em Planejamento, o banco mantém novos registros como Previstos.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-2">
                <Label htmlFor="tx-type">Tipo</Label>
                <select
                  className="h-11 w-full rounded-xl border bg-background px-3 text-sm"
                  id="tx-type"
                  name="type"
                >
                  <option value="income">Entrada</option>
                  <option value="expense">Saída</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="tx-status">Status</Label>
                <select
                  className="h-11 w-full rounded-xl border bg-background px-3 text-sm"
                  defaultValue="planned"
                  id="tx-status"
                  name="status"
                >
                  <option value="planned">Previsto</option>
                  <option value="pending">Pendente</option>
                  {isOwner ? (
                    <option value="confirmed">Confirmado</option>
                  ) : null}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="tx-amount">Valor</Label>
                <Input
                  id="tx-amount"
                  inputMode="decimal"
                  name="amount"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="tx-date">Data prevista</Label>
                <Input id="tx-date" name="plannedDate" type="date" />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="tx-description">Descrição</Label>
                <Input id="tx-description" name="description" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="tx-payment">Forma de pagamento</Label>
                <select
                  className="h-11 w-full rounded-xl border bg-background px-3 text-sm"
                  id="tx-payment"
                  name="paymentMethod"
                >
                  {Object.entries(paymentLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="tx-budget">Item de orçamento (saída)</Label>
                <select
                  className="h-11 w-full rounded-xl border bg-background px-3 text-sm"
                  id="tx-budget"
                  name="budgetItemId"
                >
                  <option value="">Selecione</option>
                  {activeBudget.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="tx-contributor">
                  Contribuinte membro (entrada)
                </Label>
                <select
                  className="h-11 w-full rounded-xl border bg-background px-3 text-sm"
                  defaultValue={currentMembership.id}
                  id="tx-contributor"
                  name="contributorMemberId"
                >
                  <option value="">Contribuinte externo</option>
                  {memberships.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.display_name_snapshot}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="tx-external">Nome externo (entrada)</Label>
                <Input
                  id="tx-external"
                  name="externalContributorName"
                  placeholder="Preencha se não escolher membro"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="tx-paid-by">Pago por (saída)</Label>
                <select
                  className="h-11 w-full rounded-xl border bg-background px-3 text-sm"
                  id="tx-paid-by"
                  name="paidByMemberId"
                >
                  <option value="">Não informado</option>
                  {memberships.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.display_name_snapshot}
                    </option>
                  ))}
                </select>
              </div>
            </CardContent>
            <CardFooter className="justify-end border-t">
              <SubmitButton pendingLabel="Registrando…">
                Registrar movimentação
              </SubmitButton>
            </CardFooter>
          </form>
        </Card>
      ) : null}
      <section aria-labelledby="transactions-list">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold" id="transactions-list">
            Registros
          </h2>
          <Badge variant="outline">{transactions.length}</Badge>
        </div>
        <div className="space-y-4">
          {transactions.map((transaction) => {
            const transactionAttachments = attachments.filter(
              (attachment) => attachment.transaction_id === transaction.id,
            );
            const canEdit =
              canWrite &&
              (isOwner ||
                transaction.created_by === currentMembership.user_id) &&
              transaction.status !== "cancelled";
            const cancel = cancelTransactionAction.bind(
              null,
              space.id,
              transaction.id,
            );
            const update = updateTransactionAction.bind(
              null,
              space.id,
              transaction.id,
            );
            return (
              <Card key={transaction.id}>
                <CardHeader className="flex-row items-start gap-4">
                  <div
                    className={`grid size-10 shrink-0 place-items-center rounded-xl ${transaction.type === "income" ? "bg-success/15 text-success" : "bg-destructive/10 text-destructive"}`}
                  >
                    {transaction.type === "income" ? (
                      <ArrowUp aria-hidden="true" />
                    ) : (
                      <ArrowDown aria-hidden="true" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <CardTitle className="text-base">
                      {transaction.description}
                    </CardTitle>
                    <CardDescription>
                      {
                        paymentLabels[
                          transaction.payment_method as keyof typeof paymentLabels
                        ]
                      }{" "}
                      · {transaction.planned_date ?? "sem data prevista"}
                    </CardDescription>
                  </div>
                  <div className="text-right">
                    <p className="font-mono font-semibold">
                      {transaction.type === "income" ? "+" : "−"}{" "}
                      {formatMoney(transaction.amount_cents, space.currency)}
                    </p>
                    <Badge
                      className="mt-2"
                      variant={
                        transaction.status === "confirmed"
                          ? "default"
                          : transaction.status === "cancelled"
                            ? "destructive"
                            : "secondary"
                      }
                    >
                      {statusLabels[transaction.status]}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {transaction.cancellation_reason ? (
                    <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
                      Motivo: {transaction.cancellation_reason}
                    </p>
                  ) : null}
                  {transactionAttachments.length ? (
                    <div className="flex flex-wrap gap-2">
                      {transactionAttachments.map((attachment) => {
                        const remove = removeReceiptAction.bind(
                          null,
                          space.id,
                          attachment.id,
                        );
                        return (
                          <div
                            className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm"
                            key={attachment.id}
                          >
                            <Paperclip aria-hidden="true" />
                            <Button asChild size="sm" variant="link">
                              <Link
                                href={`/api/espacos/${space.id}/comprovantes/${attachment.id}`}
                                target="_blank"
                              >
                                {attachment.file_name}
                              </Link>
                            </Button>
                            {canEdit ? (
                              <form action={remove}>
                                <SubmitButton
                                  aria-label={`Remover ${attachment.file_name}`}
                                  pendingLabel="…"
                                  size="icon-xs"
                                  variant="destructive"
                                >
                                  <Trash aria-hidden="true" />
                                </SubmitButton>
                              </form>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  ) : null}
                  {canEdit ? (
                    <div className="grid gap-4 border-t pt-4 lg:grid-cols-2">
                      <ReceiptUploadForm
                        action={`/api/espacos/${space.id}/movimentacoes/${transaction.id}/comprovantes`}
                        spaceId={space.id}
                      />
                      <div className="flex flex-wrap items-end gap-2">
                        {isOwner && transaction.status !== "confirmed" ? (
                          <ConfirmTransactionButton
                            spaceId={space.id}
                            transactionId={transaction.id}
                          />
                        ) : null}
                        <form action={cancel} className="flex items-end gap-2">
                          <label className="space-y-1 text-xs">
                            <span className="block text-muted-foreground">
                              Motivo para cancelar
                            </span>
                            <Input name="reason" required />
                          </label>
                          <SubmitButton
                            pendingLabel="Cancelando…"
                            variant="destructive"
                          >
                            <Prohibit aria-hidden="true" /> Cancelar
                          </SubmitButton>
                        </form>
                      </div>
                    </div>
                  ) : null}
                  {canEdit ? (
                    <details className="rounded-xl border p-4">
                      <summary className="flex cursor-pointer items-center gap-2 text-sm font-medium">
                        <PencilSimple aria-hidden="true" /> Editar dados
                      </summary>
                      <form
                        action={update}
                        className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
                      >
                        <input
                          name="type"
                          type="hidden"
                          value={transaction.type}
                        />
                        <input
                          name="budgetItemId"
                          type="hidden"
                          value={transaction.budget_item_id ?? ""}
                        />
                        <input
                          name="contributorMemberId"
                          type="hidden"
                          value={transaction.contributor_member_id ?? ""}
                        />
                        <input
                          name="externalContributorName"
                          type="hidden"
                          value={transaction.external_contributor_name ?? ""}
                        />
                        <input
                          name="paidByMemberId"
                          type="hidden"
                          value={transaction.paid_by_member_id ?? ""}
                        />
                        <Input
                          aria-label="Descrição editada"
                          defaultValue={transaction.description}
                          name="description"
                          required
                        />
                        <Input
                          aria-label="Valor editado"
                          defaultValue={(transaction.amount_cents / 100)
                            .toFixed(2)
                            .replace(".", ",")}
                          name="amount"
                          required
                        />
                        <select
                          aria-label="Status editado"
                          className="h-11 rounded-xl border bg-background px-3 text-sm"
                          defaultValue={transaction.status}
                          key={transaction.status}
                          name="status"
                        >
                          <option value="planned">Previsto</option>
                          <option value="pending">Pendente</option>
                          {isOwner ? (
                            <option value="confirmed">Confirmado</option>
                          ) : null}
                        </select>
                        <select
                          aria-label="Pagamento editado"
                          className="h-11 rounded-xl border bg-background px-3 text-sm"
                          defaultValue={transaction.payment_method}
                          name="paymentMethod"
                        >
                          {Object.entries(paymentLabels).map(
                            ([value, label]) => (
                              <option key={value} value={value}>
                                {label}
                              </option>
                            ),
                          )}
                        </select>
                        <Input
                          aria-label="Data prevista editada"
                          defaultValue={transaction.planned_date ?? ""}
                          name="plannedDate"
                          type="date"
                        />
                        <SubmitButton pendingLabel="Salvando…">
                          Salvar edição
                        </SubmitButton>
                      </form>
                    </details>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
          {!transactions.length ? (
            <Card>
              <CardContent className="p-8 text-center text-sm text-muted-foreground">
                Nenhuma movimentação registrada.
              </CardContent>
            </Card>
          ) : null}
        </div>
      </section>
    </div>
  );
}
