import { createClient } from "npm:@supabase/supabase-js@2.110.6";

import { BrevoError, sendBrevoEmail } from "../_shared/brevo.ts";
import { recordEmailDelivery } from "../_shared/delivery-tracking.ts";
import { buildTransactionalEmail } from "../_shared/email-templates.ts";
import { getSupabaseEnvironmentKey } from "../_shared/supabase-env.ts";

function reply(body: Record<string, unknown>, status: number) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

Deno.serve(async (request) => {
  if (request.method !== "POST") return reply({ code: "METHOD_NOT_ALLOWED" }, 405);

  const authorization = request.headers.get("Authorization");
  const url = Deno.env.get("SUPABASE_URL");
  const publishable = getSupabaseEnvironmentKey("SUPABASE_PUBLISHABLE_KEYS", "SUPABASE_ANON_KEY");
  const secret = getSupabaseEnvironmentKey("SUPABASE_SECRET_KEYS", "SUPABASE_SERVICE_ROLE_KEY");
  if (!authorization || !url || !publishable || !secret) {
    return reply({ code: "EMAIL_CONFIGURATION_ERROR" }, 503);
  }

  const body = await request.json().catch(() => ({})) as { outboxId?: number };
  if (!Number.isSafeInteger(body.outboxId)) return reply({ code: "VALIDATION_ERROR" }, 400);

  const user = createClient(url, publishable, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false },
  });
  const admin = createClient(url, secret, { auth: { persistSession: false } });
  const { data, error } = await user.rpc("prepare_transactional_email", { p_outbox_id: body.outboxId });
  const delivery = data?.[0] as {
    event_type: string;
    outbox_id: number;
    payload: Record<string, unknown>;
    recipient: string;
  } | undefined;
  if (error || !delivery) return reply({ code: "FORBIDDEN" }, 403);

  const finish = (success: boolean, providerId?: string, failure?: string) =>
    admin.rpc("finish_email_delivery", {
      p_outbox_id: delivery.outbox_id,
      p_success: success,
      p_provider_message_id: providerId,
      p_error: failure,
    });

  const appUrl = Deno.env.get("APP_URL");
  if (!Deno.env.get("BREVO_API_KEY") || !Deno.env.get("EMAIL_FROM") || !appUrl) {
    await finish(false, undefined, "EMAIL_CONFIGURATION_ERROR");
    return reply({ code: "EMAIL_CONFIGURATION_ERROR", persisted: true }, 503);
  }

  const actionUrl = new URL(
    delivery.event_type === "member.removed"
      ? "/espacos"
      : `/espacos/${String(delivery.payload.spaceId ?? "")}`,
    appUrl,
  ).toString();
  const email = buildTransactionalEmail({
    eventType: delivery.event_type,
    payload: delivery.payload,
    actionUrl,
  });

  let messageId: string;
  try {
    ({ messageId } = await sendBrevoEmail({
      html: email.html,
      idempotencySource: `outbox:${delivery.outbox_id}`,
      subject: email.subject,
      tags: ["fluxivo", "transactional"],
      to: delivery.recipient,
      trackingReference: `fluxivo-outbox-${delivery.outbox_id}`,
    }));
  } catch (providerError) {
    const failure = providerError instanceof BrevoError
      ? providerError.code
      : "EMAIL_PROVIDER_UNAVAILABLE";
    await finish(false, undefined, failure);
    return reply({ code: "EMAIL_DELIVERY_FAILED", persisted: true }, 502);
  }

  await recordEmailDelivery(admin, {
    messageKind: delivery.event_type,
    outboxId: delivery.outbox_id,
    providerMessageId: messageId,
    recipient: delivery.recipient,
    source: "outbox",
  });
  await finish(true, messageId);
  return reply({ delivered: true }, 200);
});
