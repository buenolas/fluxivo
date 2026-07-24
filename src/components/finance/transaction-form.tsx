"use client";

import { useState } from "react";

import { SubmitButton } from "@/components/forms/submit-button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Member = { id: string; display_name_snapshot: string };
type BudgetItem = { id: string; name: string };

export function TransactionForm({
  action,
  activeBudget,
  currentMemberId,
  isOwner,
  memberships,
  paymentLabels,
}: {
  action: (formData: FormData) => void | Promise<void>;
  activeBudget: BudgetItem[];
  currentMemberId: string;
  isOwner: boolean;
  memberships: Member[];
  paymentLabels: Record<string, string>;
}) {
  const [type, setType] = useState<"income" | "expense">("income");
  const isIncome = type === "income";

  return (
    <Card>
      <form action={action}>
        <CardHeader className="border-b pb-5">
          <CardTitle>Registrar movimentação</CardTitle>
          <CardDescription>Escolha Entrada ou Saída para mostrar somente os campos necessários.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5 pt-1 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-2">
            <Label htmlFor="tx-type">Tipo</Label>
            <select className="h-11 w-full rounded-xl border bg-background px-3 text-sm" id="tx-type" name="type" onChange={(event) => setType(event.target.value as "income" | "expense")} value={type}>
              <option value="income">Entrada</option>
              <option value="expense">Saída</option>
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="tx-status">Status</Label>
            <select className="h-11 w-full rounded-xl border bg-background px-3 text-sm" defaultValue="planned" id="tx-status" name="status">
              <option value="planned">Previsto</option>
              <option value="pending">Pendente</option>
              {isOwner ? <option value="confirmed">Confirmado</option> : null}
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="tx-amount">Valor</Label>
            <Input id="tx-amount" inputMode="decimal" name="amount" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="tx-date">Data prevista</Label>
            <Input id="tx-date" name="plannedDate" type="date" />
          </div>
          <div className="space-y-2 sm:col-span-2 lg:col-span-3">
            <Label htmlFor="tx-description">Descrição</Label>
            <Input id="tx-description" name="description" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="tx-payment">Forma de pagamento</Label>
            <select className="h-11 w-full rounded-xl border bg-background px-3 text-sm" id="tx-payment" name="paymentMethod">
              {Object.entries(paymentLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
          {isIncome ? (
            <>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="tx-contributor">Contribuinte membro (entrada)</Label>
                <select className="h-11 w-full rounded-xl border bg-background px-3 text-sm" defaultValue={currentMemberId} id="tx-contributor" name="contributorMemberId">
                  <option value="">Contribuinte externo</option>
                  {memberships.map((member) => <option key={member.id} value={member.id}>{member.display_name_snapshot}</option>)}
                </select>
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="tx-external">Nome externo (entrada)</Label>
                <Input id="tx-external" name="externalContributorName" placeholder="Preencha se não escolher membro" />
              </div>
            </>
          ) : (
            <>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="tx-budget">Item de orçamento (saída)</Label>
                <select className="h-11 w-full rounded-xl border bg-background px-3 text-sm" id="tx-budget" name="budgetItemId" required>
                  <option value="">Selecione</option>
                  {activeBudget.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="tx-paid-by">Pago por (saída)</Label>
                <select className="h-11 w-full rounded-xl border bg-background px-3 text-sm" id="tx-paid-by" name="paidByMemberId">
                  <option value="">Não informado</option>
                  {memberships.map((member) => <option key={member.id} value={member.id}>{member.display_name_snapshot}</option>)}
                </select>
              </div>
            </>
          )}
        </CardContent>
        <CardFooter className="justify-end border-t">
          <SubmitButton pendingLabel="Registrando…">Registrar movimentação</SubmitButton>
        </CardFooter>
      </form>
    </Card>
  );
}
