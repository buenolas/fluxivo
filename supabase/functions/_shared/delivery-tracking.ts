type RpcClient = {
  rpc: (
    name: string,
    parameters: Record<string, unknown>,
  ) => PromiseLike<{ data: unknown; error: unknown }>;
};

export async function recordEmailDelivery(
  admin: RpcClient,
  input: {
    authUserId?: string;
    messageKind: string;
    outboxId?: number;
    providerMessageId: string;
    recipient: string;
    source: "auth" | "outbox";
  },
) {
  const { error } = await admin.rpc("record_email_delivery", {
    p_provider_message_id: input.providerMessageId,
    p_source: input.source,
    p_outbox_id: input.outboxId ?? null,
    p_auth_user_id: input.authUserId ?? null,
    p_recipient: input.recipient,
    p_message_kind: input.messageKind,
  });

  return !error;
}
