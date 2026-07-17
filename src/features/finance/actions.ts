"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { domainErrorMessage } from "@/features/spaces/errors";
import { requireVerifiedClaims } from "@/lib/auth/session";
import { parseMoneyToCents } from "@/lib/money";
import { createClient } from "@/lib/supabase/server";
import { deliverPendingSpaceEmails } from "@/lib/email/delivery";
import type { Database } from "@/types/database";

type TransactionInsert = Database["public"]["Tables"]["transactions"]["Insert"];
type TransactionUpdate = Database["public"]["Tables"]["transactions"]["Update"];
type TransactionStatus = Database["public"]["Enums"]["transaction_status"];

export type TransactionConfirmationState = {
  status: "idle" | "success" | "error";
  message?: string;
};

const paymentMethods = ["pix", "bank_transfer", "cash", "card", "boleto", "other"] as const;
const transactionStatuses: TransactionStatus[] = ["planned", "pending", "confirmed"];

function field(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function nullable(formData: FormData, name: string) {
  return field(formData, name) || null;
}

function dateOrNull(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null;
}

function messageUrl(path: string, kind: "sucesso" | "erro", message: string) {
  const url = new URL(path, "https://fluxivo.local");
  url.searchParams.set(kind, message);
  return `${url.pathname}${url.search}`;
}

function fail(path: string, error: unknown, fallback: string): never {
  redirect(messageUrl(path, "erro", domainErrorMessage(error, fallback)));
}

async function transactionInput(spaceId: string, formData: FormData) {
  const type = field(formData, "type");
  const status = field(formData, "status") as TransactionStatus;
  const amount = parseMoneyToCents(formData.get("amount"));
  const description = field(formData, "description");
  const paymentMethod = field(formData, "paymentMethod");
  const plannedDateValue = field(formData, "plannedDate");
  const plannedDate = plannedDateValue ? dateOrNull(plannedDateValue) : null;
  const budgetItemId = nullable(formData, "budgetItemId");
  const contributorMemberId = nullable(formData, "contributorMemberId");
  const externalContributorName = nullable(formData, "externalContributorName");
  const paidByMemberId = nullable(formData, "paidByMemberId");

  if (
    !["income", "expense"].includes(type) ||
    !transactionStatuses.includes(status) ||
    !amount ||
    !description ||
    !paymentMethods.includes(paymentMethod as (typeof paymentMethods)[number]) ||
    (plannedDateValue && !plannedDate)
  ) {
    throw new Error("VALIDATION_ERROR");
  }

  if (type === "income" && Number(Boolean(contributorMemberId)) + Number(Boolean(externalContributorName)) !== 1) {
    throw new Error("VALIDATION_ERROR");
  }
  if (type === "expense" && !budgetItemId) throw new Error("BUDGET_ITEM_REQUIRED");

  const supabase = await createClient();
  const { data: space, error } = await supabase.from("spaces").select("status").eq("id", spaceId).single();
  if (error) throw error;

  return {
    type: type as "income" | "expense",
    status: space.status === "planning" ? "planned" : status,
    amount_cents: amount,
    description,
    payment_method: paymentMethod,
    planned_date: plannedDate,
    budget_item_id: type === "expense" ? budgetItemId : null,
    contributor_member_id: type === "income" ? contributorMemberId : null,
    external_contributor_name: type === "income" ? externalContributorName : null,
    paid_by_member_id: type === "expense" ? paidByMemberId : null,
  } satisfies TransactionUpdate;
}

export async function createBudgetItemAction(spaceId: string, formData: FormData) {
  const claims = await requireVerifiedClaims(`/espacos/${spaceId}/orcamento`);
  const name = field(formData, "name");
  const amount = parseMoneyToCents(formData.get("amount"));
  const targetDateValue = field(formData, "targetDate");
  const targetDate = targetDateValue ? dateOrNull(targetDateValue) : null;
  if (!name || name.length > 120 || !amount || (targetDateValue && !targetDate)) fail(`/espacos/${spaceId}/orcamento`, new Error("VALIDATION_ERROR"), "Revise o item de orçamento.");

  const supabase = await createClient();
  const { error } = await supabase.from("budget_items").insert({ space_id: spaceId, name, planned_amount_cents: amount, target_date: targetDate, created_by: claims.sub });
  if (error) fail(`/espacos/${spaceId}/orcamento`, error, "Não foi possível criar o item.");
  revalidatePath(`/espacos/${spaceId}`);
  redirect(messageUrl(`/espacos/${spaceId}/orcamento`, "sucesso", "Item de orçamento criado e auditado."));
}

export async function updateBudgetItemAction(spaceId: string, itemId: string, formData: FormData) {
  await requireVerifiedClaims(`/espacos/${spaceId}/orcamento`);
  const name = field(formData, "name");
  const amount = parseMoneyToCents(formData.get("amount"));
  const targetDateValue = field(formData, "targetDate");
  const targetDate = targetDateValue ? dateOrNull(targetDateValue) : null;
  if (!name || !amount || (targetDateValue && !targetDate)) fail(`/espacos/${spaceId}/orcamento`, new Error("VALIDATION_ERROR"), "Revise o item.");
  const supabase = await createClient();
  const { error } = await supabase.from("budget_items").update({ name, planned_amount_cents: amount, target_date: targetDate }).eq("id", itemId).eq("space_id", spaceId);
  if (error) fail(`/espacos/${spaceId}/orcamento`, error, "Não foi possível atualizar o item.");
  revalidatePath(`/espacos/${spaceId}`);
  redirect(messageUrl(`/espacos/${spaceId}/orcamento`, "sucesso", "Item atualizado e auditado."));
}

export async function archiveBudgetItemAction(spaceId: string, itemId: string) {
  await requireVerifiedClaims(`/espacos/${spaceId}/orcamento`);
  const supabase = await createClient();
  const { error } = await supabase.from("budget_items").update({ archived_at: new Date().toISOString() }).eq("id", itemId).eq("space_id", spaceId);
  if (error) fail(`/espacos/${spaceId}/orcamento`, error, "Não foi possível arquivar o item.");
  revalidatePath(`/espacos/${spaceId}`);
  redirect(messageUrl(`/espacos/${spaceId}/orcamento`, "sucesso", "Item arquivado; o histórico foi preservado."));
}

export async function createTransactionAction(spaceId: string, formData: FormData) {
  const claims = await requireVerifiedClaims(`/espacos/${spaceId}/movimentacoes`);
  let input: TransactionUpdate;
  try { input = await transactionInput(spaceId, formData); } catch (error) { fail(`/espacos/${spaceId}/movimentacoes`, error, "Revise a movimentação."); }
  const supabase = await createClient();
  const payload: TransactionInsert = { ...(input as Omit<TransactionInsert, "space_id" | "created_by">), space_id: spaceId, created_by: claims.sub };
  const { error } = await supabase.from("transactions").insert(payload);
  if (error) fail(`/espacos/${spaceId}/movimentacoes`, error, "Não foi possível registrar a movimentação.");
  await deliverPendingSpaceEmails(supabase, spaceId);
  revalidatePath(`/espacos/${spaceId}`);
  redirect(messageUrl(`/espacos/${spaceId}/movimentacoes`, "sucesso", "Movimentação registrada e auditada."));
}

export async function updateTransactionAction(spaceId: string, transactionId: string, formData: FormData) {
  await requireVerifiedClaims(`/espacos/${spaceId}/movimentacoes`);
  let input: TransactionUpdate;
  try { input = await transactionInput(spaceId, formData); } catch (error) { fail(`/espacos/${spaceId}/movimentacoes`, error, "Revise a movimentação."); }
  const supabase = await createClient();
  const { error } = await supabase.from("transactions").update(input).eq("id", transactionId).eq("space_id", spaceId);
  if (error) fail(`/espacos/${spaceId}/movimentacoes`, error, "Não foi possível editar a movimentação.");
  await deliverPendingSpaceEmails(supabase, spaceId);
  revalidatePath(`/espacos/${spaceId}`);
  redirect(messageUrl(`/espacos/${spaceId}/movimentacoes`, "sucesso", "Movimentação atualizada e auditada."));
}

export async function confirmTransactionAction(
  spaceId: string,
  transactionId: string,
  _previousState: TransactionConfirmationState,
): Promise<TransactionConfirmationState> {
  void _previousState;
  await requireVerifiedClaims(`/espacos/${spaceId}/movimentacoes`);
  const supabase = await createClient();
  const { error } = await supabase.rpc("confirm_transaction", {
    p_space_id: spaceId,
    p_transaction_id: transactionId,
  });
  if (error) {
    return {
      status: "error",
      message: domainErrorMessage(error, "Não foi possível confirmar a movimentação."),
    };
  }
  await deliverPendingSpaceEmails(supabase, spaceId);
  return {
    status: "success",
    message: "Movimentação confirmada; totais oficiais foram atualizados.",
  };
}

export async function cancelTransactionAction(spaceId: string, transactionId: string, formData: FormData) {
  await requireVerifiedClaims(`/espacos/${spaceId}/movimentacoes`);
  const reason = field(formData, "reason");
  if (!reason) fail(`/espacos/${spaceId}/movimentacoes`, new Error("VALIDATION_ERROR"), "Informe o motivo do cancelamento.");
  const supabase = await createClient();
  const { error } = await supabase.from("transactions").update({ status: "cancelled", cancelled_at: new Date().toISOString(), cancellation_reason: reason }).eq("id", transactionId).eq("space_id", spaceId);
  if (error) fail(`/espacos/${spaceId}/movimentacoes`, error, "Não foi possível cancelar a movimentação.");
  await deliverPendingSpaceEmails(supabase, spaceId);
  revalidatePath(`/espacos/${spaceId}`);
  redirect(messageUrl(`/espacos/${spaceId}/movimentacoes`, "sucesso", "Movimentação cancelada sem apagar o histórico."));
}

export async function updateExpectedContributionAction(spaceId: string, memberId: string, formData: FormData) {
  await requireVerifiedClaims(`/espacos/${spaceId}/participantes`);
  const raw = field(formData, "expectedContribution");
  const amount = raw ? parseMoneyToCents(raw) : null;
  if (raw && !amount) fail(`/espacos/${spaceId}/participantes`, new Error("VALIDATION_ERROR"), "Informe uma cota positiva ou deixe em branco.");
  const supabase = await createClient();
  const { error } = await supabase.from("space_members").update({ expected_contribution_cents: amount }).eq("id", memberId).eq("space_id", spaceId);
  if (error) fail(`/espacos/${spaceId}/participantes`, error, "Não foi possível atualizar a cota.");
  revalidatePath(`/espacos/${spaceId}`);
  redirect(messageUrl(`/espacos/${spaceId}/participantes`, "sucesso", "Cota esperada atualizada."));
}

export async function removeReceiptAction(spaceId: string, attachmentId: string) {
  await requireVerifiedClaims(`/espacos/${spaceId}/movimentacoes`);
  const supabase = await createClient();
  const { data: attachment, error: readError } = await supabase.from("attachments").select("storage_path").eq("id", attachmentId).eq("space_id", spaceId).single();
  if (readError) fail(`/espacos/${spaceId}/movimentacoes`, readError, "Comprovante não encontrado.");
  const { error: metadataError } = await supabase.from("attachments").update({ removed_at: new Date().toISOString() }).eq("id", attachmentId);
  if (metadataError) fail(`/espacos/${spaceId}/movimentacoes`, metadataError, "Não foi possível remover o comprovante.");
  const { error: storageError } = await supabase.storage.from("receipts").remove([attachment.storage_path]);
  if (storageError) fail(`/espacos/${spaceId}/movimentacoes`, storageError, "O vínculo foi removido, mas a limpeza do arquivo precisa ser repetida.");
  revalidatePath(`/espacos/${spaceId}/movimentacoes`);
  redirect(messageUrl(`/espacos/${spaceId}/movimentacoes`, "sucesso", "Comprovante removido."));
}
