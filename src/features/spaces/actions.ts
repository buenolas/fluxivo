"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { domainErrorMessage } from "@/features/spaces/errors";
import type { MemberRole, SpaceStatus } from "@/features/spaces/domain";
import { parseMoneyToCents } from "@/lib/money";
import { deliverPendingSpaceEmails } from "@/lib/email/delivery";
import { invitationDeliveryDiagnostic, invitationDeliveryMessage } from "@/lib/email/invitation-delivery";
import { requireVerifiedClaims } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export type InvitationActionState = {
  status: "idle" | "success" | "error";
  message?: string;
  invitationUrl?: string;
  emailDelivered?: boolean;
};

export type SpaceStatusActionState = {
  status: "idle" | "success" | "error";
  message?: string;
};

function text(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function optionalText(formData: FormData, name: string) {
  return text(formData, name) || null;
}

function withMessage(path: string, kind: "sucesso" | "erro", message: string) {
  const url = new URL(path, "https://fluxivo.local");
  url.searchParams.set(kind, message);
  return `${url.pathname}${url.search}`;
}

function invitationUrl(token: string) {
  const origin = process.env.NEXT_PUBLIC_APP_URL;
  if (!origin) throw new Error("NEXT_PUBLIC_APP_URL ausente");
  return new URL(`/convites/${encodeURIComponent(token)}`, origin).toString();
}

async function deliverInvitationEmail(
  supabase: Awaited<ReturnType<typeof createClient>>,
  invitationId: string,
  token: string,
) {
  if (process.env.EMAIL_DELIVERY_ENABLED !== "true") return { delivered: false, diagnostic: "configuration" as const };

  const { data: outboxId, error: outboxError } = await supabase.rpc(
    "get_invitation_email_outbox",
    { p_invitation_id: invitationId },
  );
  if (outboxError || !outboxId) return { delivered: false, diagnostic: "unknown" as const };

  const { error } = await supabase.functions.invoke("send-invitation-email", {
    body: { outboxId, token },
  });
  if (!error) return { delivered: true as const };
  return { delivered: false as const, diagnostic: await invitationDeliveryDiagnostic(error) };
}

function validDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null;
}

export async function createSpaceAction(formData: FormData) {
  await requireVerifiedClaims("/espacos/novo");
  const name = text(formData, "name");
  const description = optionalText(formData, "description");
  const icon = optionalText(formData, "icon");
  const targetAmount = parseMoneyToCents(formData.get("targetAmount"));
  const currency = text(formData, "currency").toUpperCase();
  const rawTargetDate = text(formData, "targetDate");
  const targetDate = rawTargetDate ? validDate(rawTargetDate) : null;

  if (
    name.length < 2 ||
    name.length > 100 ||
    (description?.length ?? 0) > 1000 ||
    !targetAmount ||
    !/^[A-Z]{3}$/.test(currency) ||
    (rawTargetDate && !targetDate)
  ) {
    redirect(withMessage("/espacos/novo", "erro", "Revise nome, meta, moeda e data-alvo."));
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_space", {
    p_name: name,
    p_description: description ?? undefined,
    p_icon: icon ?? undefined,
    p_target_amount_cents: targetAmount,
    p_currency: currency,
    p_target_date: targetDate ?? undefined,
  });

  if (error || !data) {
    redirect(
      withMessage(
        "/espacos/novo",
        "erro",
        domainErrorMessage(error, "Não foi possível criar o Espaço. Tente novamente."),
      ),
    );
  }

  revalidatePath("/espacos");
  redirect(withMessage(`/espacos/${data}`, "sucesso", "Espaço criado com você como primeiro Responsável."));
}

export async function updateSpaceAction(spaceId: string, formData: FormData) {
  await requireVerifiedClaims(`/espacos/${spaceId}/configuracoes`);
  const name = text(formData, "name");
  const description = optionalText(formData, "description");
  const icon = optionalText(formData, "icon");
  const targetAmount = parseMoneyToCents(formData.get("targetAmount"));
  const currency = text(formData, "currency").toUpperCase();
  const rawTargetDate = text(formData, "targetDate");
  const targetDate = rawTargetDate ? validDate(rawTargetDate) : null;

  if (
    name.length < 2 ||
    name.length > 100 ||
    (description?.length ?? 0) > 1000 ||
    !targetAmount ||
    !/^[A-Z]{3}$/.test(currency) ||
    (rawTargetDate && !targetDate)
  ) {
    redirect(withMessage(`/espacos/${spaceId}/configuracoes`, "erro", "Revise os campos informados."));
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("spaces")
    .update({
      name,
      description,
      icon,
      target_amount_cents: targetAmount,
      currency,
      target_date: targetDate,
    })
    .eq("id", spaceId);

  if (error) {
    redirect(
      withMessage(
        `/espacos/${spaceId}/configuracoes`,
        "erro",
        domainErrorMessage(error, "Não foi possível salvar as configurações."),
      ),
    );
  }

  await deliverPendingSpaceEmails(supabase, spaceId);
  revalidatePath(`/espacos/${spaceId}`, "layout");
  revalidatePath("/espacos");
  redirect(withMessage(`/espacos/${spaceId}/configuracoes`, "sucesso", "Configurações salvas."));
}

export async function transitionSpaceStatusAction(
  spaceId: string,
  status: SpaceStatus,
  _previousState: SpaceStatusActionState,
): Promise<SpaceStatusActionState> {
  void _previousState;
  await requireVerifiedClaims(`/espacos/${spaceId}/configuracoes`);
  const supabase = await createClient();
  const { error } = await supabase.rpc("transition_space_status", {
    p_space_id: spaceId,
    p_status: status,
  });

  if (error) {
    return {
      status: "error",
      message: domainErrorMessage(error, "Não foi possível alterar o status."),
    };
  }

  await deliverPendingSpaceEmails(supabase, spaceId);
  return { status: "success", message: "Status atualizado e auditado." };
}

export async function createInvitationAction(
  spaceId: string,
  _previousState: InvitationActionState,
  formData: FormData,
): Promise<InvitationActionState> {
  void _previousState;
  await requireVerifiedClaims(`/espacos/${spaceId}/participantes`);
  const email = text(formData, "email").toLocaleLowerCase("pt-BR");
  const role = text(formData, "role") as MemberRole;

  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !["collaborator", "viewer"].includes(role)) {
    return { status: "error", message: "Informe um e-mail válido e o papel inicial." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_invitation", {
    p_space_id: spaceId,
    p_email: email,
    p_role: role,
  });

  const token = data?.[0]?.token;
  if (error || !token) {
    return {
      status: "error",
      message: domainErrorMessage(error, "Não foi possível criar o convite."),
    };
  }

  const delivery = await deliverInvitationEmail(supabase, data[0].invitation_id, token);
  revalidatePath(`/espacos/${spaceId}/participantes`);
  return {
    status: "success",
    message: delivery.delivered
      ? "Convite criado e enviado por e-mail. O link expira em 7 dias."
      : `Convite criado, mas o e-mail não foi entregue. ${invitationDeliveryMessage(delivery.diagnostic)} O registro foi preservado; use Reenviar ou compartilhe o link individual.`,
    invitationUrl: invitationUrl(token),
    emailDelivered: delivery.delivered,
  };
}

export async function resendInvitationAction(
  spaceId: string,
  invitationId: string,
  _previousState: InvitationActionState,
): Promise<InvitationActionState> {
  void _previousState;
  await requireVerifiedClaims(`/espacos/${spaceId}/participantes`);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("resend_invitation", {
    p_invitation_id: invitationId,
  });

  const token = data?.[0]?.token;
  if (error || !token) {
    return {
      status: "error",
      message: domainErrorMessage(error, "Não foi possível reenviar o convite."),
    };
  }

  const delivery = await deliverInvitationEmail(supabase, data[0].invitation_id, token);
  return {
    status: "success",
    message: delivery.delivered
      ? "Novo link gerado e enviado por e-mail; o link anterior deixou de funcionar."
      : `Novo link gerado, mas o e-mail não foi entregue. ${invitationDeliveryMessage(delivery.diagnostic)} O link anterior deixou de funcionar; tente Reenviar novamente ou copie este link.`,
    invitationUrl: invitationUrl(token),
    emailDelivered: delivery.delivered,
  };
}

export async function revokeInvitationAction(spaceId: string, invitationId: string) {
  await requireVerifiedClaims(`/espacos/${spaceId}/participantes`);
  const supabase = await createClient();
  const { error } = await supabase.rpc("revoke_invitation", {
    p_invitation_id: invitationId,
  });

  if (error) {
    redirect(
      withMessage(
        `/espacos/${spaceId}/participantes`,
        "erro",
        domainErrorMessage(error, "Não foi possível revogar o convite."),
      ),
    );
  }

  revalidatePath(`/espacos/${spaceId}/participantes`);
  redirect(withMessage(`/espacos/${spaceId}/participantes`, "sucesso", "Convite revogado."));
}

export async function updateMemberRoleAction(
  spaceId: string,
  memberId: string,
  formData: FormData,
) {
  await requireVerifiedClaims(`/espacos/${spaceId}/participantes`);
  const role = text(formData, "role") as MemberRole;
  if (!["owner", "collaborator", "viewer"].includes(role)) {
    redirect(withMessage(`/espacos/${spaceId}/participantes`, "erro", "Papel inválido."));
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("update_member_role", {
    p_member_id: memberId,
    p_role: role,
  });

  if (error) {
    redirect(
      withMessage(
        `/espacos/${spaceId}/participantes`,
        "erro",
        domainErrorMessage(error, "Não foi possível alterar o papel."),
      ),
    );
  }

  await deliverPendingSpaceEmails(supabase, spaceId);
  revalidatePath(`/espacos/${spaceId}`, "layout");
  redirect(withMessage(`/espacos/${spaceId}/participantes`, "sucesso", "Papel atualizado e auditado."));
}

export async function removeMemberAction(spaceId: string, memberId: string) {
  await requireVerifiedClaims(`/espacos/${spaceId}/participantes`);
  const supabase = await createClient();
  const { error } = await supabase.rpc("remove_member", { p_member_id: memberId });

  if (error) {
    redirect(
      withMessage(
        `/espacos/${spaceId}/participantes`,
        "erro",
        domainErrorMessage(error, "Não foi possível remover o participante."),
      ),
    );
  }

  await deliverPendingSpaceEmails(supabase, spaceId);
  revalidatePath(`/espacos/${spaceId}`, "layout");
  redirect(withMessage(`/espacos/${spaceId}/participantes`, "sucesso", "Acesso removido imediatamente."));
}

export async function acceptInvitationAction(token: string) {
  await requireVerifiedClaims(`/convites/${encodeURIComponent(token)}`);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("accept_invitation", { p_token: token });

  if (error || !data) {
    redirect(
      withMessage(
        `/convites/${encodeURIComponent(token)}`,
        "erro",
        domainErrorMessage(error, "Não foi possível aceitar este convite."),
      ),
    );
  }

  revalidatePath("/espacos");
  redirect(withMessage(`/espacos/${data}`, "sucesso", "Convite aceito. Bem-vindo ao Espaço."));
}
