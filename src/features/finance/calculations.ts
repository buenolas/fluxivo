import type { Database } from "@/types/database";

type BudgetItem = Database["public"]["Tables"]["budget_items"]["Row"];
type Member = Database["public"]["Tables"]["space_members"]["Row"];
type Transaction = Database["public"]["Tables"]["transactions"]["Row"];

export function calculateFinancialSummary(
  targetAmountCents: number,
  budgetItems: BudgetItem[],
  transactions: Transaction[],
  members: Member[],
) {
  const confirmed = transactions.filter((transaction) => transaction.status === "confirmed");
  const projected = transactions.filter((transaction) => transaction.status !== "cancelled");
  const totalReceived = sum(confirmed, "income");
  const totalSpent = sum(confirmed, "expense");
  const projectedReceived = sum(projected, "income");
  const projectedSpent = sum(projected, "expense");
  const progress = targetAmountCents > 0 ? (totalReceived / targetAmountCents) * 100 : 0;
  const activeBudget = budgetItems.filter((item) => !item.archived_at);
  const memberNames = new Map(members.map((member) => [member.id, member.display_name_snapshot]));

  const budget = activeBudget.map((item) => {
    const itemTransactions = transactions.filter((transaction) => transaction.budget_item_id === item.id && transaction.type === "expense");
    const realized = itemTransactions.filter((transaction) => transaction.status === "confirmed").reduce((total, transaction) => total + transaction.amount_cents, 0);
    const projection = itemTransactions.filter((transaction) => transaction.status !== "cancelled").reduce((total, transaction) => total + transaction.amount_cents, 0);
    return { ...item, realized, projection, difference: item.planned_amount_cents - realized };
  });

  const contributionMap = new Map<string, { name: string; confirmed: number; expected: number | null }>();
  for (const member of members) {
    contributionMap.set(`member:${member.id}`, {
      name: member.display_name_snapshot,
      confirmed: 0,
      expected: member.expected_contribution_cents,
    });
  }
  for (const transaction of confirmed.filter((item) => item.type === "income")) {
    const key = transaction.contributor_member_id
      ? `member:${transaction.contributor_member_id}`
      : `external:${transaction.external_contributor_name}`;
    const current = contributionMap.get(key) ?? {
      name: transaction.external_contributor_name ?? memberNames.get(transaction.contributor_member_id ?? "") ?? "Contribuinte",
      confirmed: 0,
      expected: null,
    };
    current.confirmed += transaction.amount_cents;
    contributionMap.set(key, current);
  }

  const dailyMap = new Map<string, { income: number; expense: number }>();
  for (const transaction of confirmed) {
    const date = transaction.confirmed_date ?? transaction.planned_date ?? transaction.created_at.slice(0, 10);
    const day = dailyMap.get(date) ?? { income: 0, expense: 0 };
    day[transaction.type] += transaction.amount_cents;
    dailyMap.set(date, day);
  }
  let cumulativeIncome = 0;
  const timeline = [...dailyMap.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, values]) => {
    cumulativeIncome += values.income;
    return { date, ...values, cumulativeIncome };
  });

  return {
    totalReceived,
    totalSpent,
    balance: totalReceived - totalSpent,
    missing: Math.max(targetAmountCents - totalReceived, 0),
    surplus: Math.max(totalReceived - targetAmountCents, 0),
    progress,
    visualProgress: Math.min(progress, 100),
    projectedReceived,
    projectedSpent,
    projectedBalance: projectedReceived - projectedSpent,
    plannedBudgetTotal: activeBudget.reduce((total, item) => total + item.planned_amount_cents, 0),
    budget,
    contributions: [...contributionMap.values()].map((contribution) => ({
      ...contribution,
      difference: contribution.expected === null ? null : contribution.expected - contribution.confirmed,
    })).sort((a, b) => b.confirmed - a.confirmed),
    timeline,
  };
}

function sum(transactions: Transaction[], type: Transaction["type"]) {
  return transactions.filter((transaction) => transaction.type === type).reduce((total, transaction) => total + transaction.amount_cents, 0);
}

export function buildFinancialAlerts(
  targetAmountCents: number,
  targetDate: string | null,
  status: Database["public"]["Enums"]["space_status"],
  summary: ReturnType<typeof calculateFinancialSummary>,
  transactions: Transaction[],
  now = new Date(),
) {
  const alerts: Array<{ level: "info" | "warning" | "success"; title: string; body: string }> = [];
  const budgetDifference = summary.plannedBudgetTotal - targetAmountCents;
  if (budgetDifference !== 0) alerts.push({ level: "warning", title: "Orçamento diferente da meta", body: "Revise a diferença entre os itens detalhados e a meta global." });
  if (summary.budget.some((item) => item.realized > item.planned_amount_cents)) alerts.push({ level: "warning", title: "Item acima do planejado", body: "Há despesa confirmada que ultrapassou o valor do item." });
  const sevenDaysAgo = new Date(now); sevenDaysAgo.setUTCDate(sevenDaysAgo.getUTCDate() - 7);
  if (transactions.some((transaction) => transaction.status === "pending" && new Date(transaction.created_at) < sevenDaysAgo)) alerts.push({ level: "warning", title: "Lançamento pendente antigo", body: "Há movimentação pendente há mais de 7 dias." });
  if (targetDate) {
    const days = Math.ceil((new Date(`${targetDate}T00:00:00Z`).getTime() - now.getTime()) / 86_400_000);
    if (days >= 0 && days <= 14 && summary.missing > 0) alerts.push({ level: "warning", title: "Meta próxima do prazo", body: `Faltam ${days} dia${days === 1 ? "" : "s"} e ainda há valor a arrecadar.` });
  }
  if (status === "achieved") alerts.push({ level: "success", title: "Objetivo alcançado", body: "As entradas confirmadas atingiram a meta. A finalização continua manual." });
  return alerts;
}
