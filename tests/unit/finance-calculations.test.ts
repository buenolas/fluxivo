import { describe, expect, it } from "vitest";

import { buildFinancialAlerts, calculateFinancialSummary } from "@/features/finance/calculations";
import type { Database } from "@/types/database";

type BudgetItem = Database["public"]["Tables"]["budget_items"]["Row"];
type Member = Database["public"]["Tables"]["space_members"]["Row"];
type Transaction = Database["public"]["Tables"]["transactions"]["Row"];

const member = {
  id: "member-1", display_name_snapshot: "Ana", expected_contribution_cents: 8_000,
} as Member;
const budget = {
  id: "budget-1", name: "Hospedagem", planned_amount_cents: 7_000, archived_at: null,
} as BudgetItem;

function transaction(overrides: Partial<Transaction>): Transaction {
  return {
    id: crypto.randomUUID(), type: "income", status: "confirmed", amount_cents: 1_000,
    contributor_member_id: "member-1", external_contributor_name: null,
    budget_item_id: null, confirmed_date: "2026-07-10", planned_date: null,
    created_at: "2026-07-10T12:00:00Z",
    ...overrides,
  } as Transaction;
}

describe("cálculos financeiros oficiais", () => {
  it("usa somente Confirmados nos totais oficiais", () => {
    const result = calculateFinancialSummary(10_000, [budget], [
      transaction({ amount_cents: 6_000 }),
      transaction({ status: "pending", amount_cents: 3_000 }),
      transaction({ status: "planned", amount_cents: 2_000 }),
      transaction({ status: "cancelled", amount_cents: 9_000 }),
      transaction({ type: "expense", amount_cents: 1_500, contributor_member_id: null, budget_item_id: "budget-1" }),
    ], [member]);

    expect(result.totalReceived).toBe(6_000);
    expect(result.totalSpent).toBe(1_500);
    expect(result.balance).toBe(4_500);
    expect(result.missing).toBe(4_000);
    expect(result.projectedReceived).toBe(11_000);
  });

  it("limita o progresso visual e expõe excedente", () => {
    const result = calculateFinancialSummary(10_000, [], [transaction({ amount_cents: 12_500 })], [member]);
    expect(result.progress).toBe(125);
    expect(result.visualProgress).toBe(100);
    expect(result.surplus).toBe(2_500);
  });

  it("calcula realizado por item e diferença da cota", () => {
    const result = calculateFinancialSummary(10_000, [budget], [
      transaction({ amount_cents: 6_000 }),
      transaction({ type: "expense", amount_cents: 8_000, contributor_member_id: null, budget_item_id: "budget-1" }),
    ], [member]);
    expect(result.budget[0]).toMatchObject({ realized: 8_000, difference: -1_000 });
    expect(result.contributions[0]).toMatchObject({ name: "Ana", confirmed: 6_000, difference: 2_000 });
  });

  it("gera alertas acionáveis sem misturar projeções", () => {
    const oldPending = transaction({ status: "pending", created_at: "2026-06-01T12:00:00Z" });
    const result = calculateFinancialSummary(10_000, [budget], [oldPending], [member]);
    const alerts = buildFinancialAlerts(10_000, "2026-07-20", "active", result, [oldPending], new Date("2026-07-16T12:00:00Z"));
    expect(alerts.map((alert) => alert.title)).toEqual(expect.arrayContaining([
      "Orçamento diferente da meta", "Lançamento pendente antigo", "Meta próxima do prazo",
    ]));
  });
});
