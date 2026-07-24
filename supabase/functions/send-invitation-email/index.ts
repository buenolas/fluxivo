import { createClient } from "npm:@supabase/supabase-js@2.110.6";

import { BrevoError, sendBrevoEmail } from "../_shared/brevo.ts";
import { recordEmailDelivery } from "../_shared/delivery-tracking.ts";
import { buildInvitationEmail } from "../_shared/email-templates.ts";
import { getSupabaseEnvironmentKey } from "../_shared/supabase-env.ts";

type Delivery = {
  attempt: number;
  event_type: "invitation.created" | "invitation.resent";
  expires_at: string;
  invitation_role: "collaborator" | "viewer";
  inviter_name: string;
  outbox_id: number;
  recipient: string;
  space_name: string;
};

function response(body: Record<string, unknown>, status: number) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function safeDiagnostic(error: BrevoError) {
  if (error.code === "EMAIL_CONFIGURATION_ERROR") return "configuration";
  if (error.code === "EMAIL_PROVIDER_UNAVAILABLE") return "provider-unavailable";
  if (error.status === 401 || error.status === 403) return "provider-auth";
  return "provider-rejected";
}

Deno.serve(async (request) => {
  if (request.method !== "POST") return response({ code: "METHOD_NOT_ALLOWED" }, 405);

  const authorization = request.headers.get("Authorization");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const publishableKey = getSupabaseEnvironmentKey("SUPABASE_PUBLISHABLE_KEYS", "SUPABASE_ANON_KEY");
  const secretKey = getSupabaseEnvironmentKey("SUPABASE_SECRET_KEYS", "SUPABASE_SERVICE_ROLE_KEY");
  if (!authorization || !supabaseUrl || !publishableKey || !secretKey) return response({ code: "EMAIL_CONFIGURATION_ERROR" }, 503);

  let body: { outboxId?: number; token?: string };
  try { body = await request.json(); } catch { return response({ code: "VALIDATION_ERROR" }, 400); }
  if (!Number.isSafeInteger(body.outboxId) || typeof body.token !== "string" || body.token.length < 32) return response({ code: "VALIDATION_ERROR" }, 400);

  const userClient = createClient(supabaseUrl, publishableKey, { global: { headers: { Authorization: authorization } }, auth: { persistSession: false } });
  const adminClient = createClient(supabaseUrl, secretKey, { auth: { persistSession: false } });
  const { data, error } = await userClient.rpc("prepare_invitation_email", { p_outbox_id: body.outboxId, p_token: body.token });
  const delivery = data?.[0] as Delivery | undefined;
  if (error || !delivery) return response({ code: "FORBIDDEN" }, 403);

  const finish = async (success: boolean, providerId?: string, failure?: string) => {
    await adminClient.rpc("finish_invitation_email", { p_outbox_id: delivery.outbox_id, p_success: success, p_provider_message_id: providerId, p_error: failure });
  };

  const appUrl = Deno.env.get("APP_URL");
  if (!Deno.env.get("BREVO_API_KEY") || !Deno.env.get("EMAIL_FROM") || !appUrl) {
    await finish(false, undefined, "EMAIL_CONFIGURATION_ERROR");
    return response({ code: "EMAIL_CONFIGURATION_ERROR", persisted: true }, 503);
  }

  const invitationUrl = new URL(`/convites/${encodeURIComponent(body.token)}`, appUrl).toString();
  const email = buildInvitationEmail({ eventType: delivery.event_type, expiresAt: delivery.expires_at, invitationUrl, inviterName: delivery.inviter_name, role: delivery.invitation_role, spaceName: delivery.space_name });
  let messageId: string;
  try {
    ({ messageId } = await sendBrevoEmail({
      html: email.html,
      idempotencySource: `outbox:${delivery.outbox_id}`,
      subject: email.subject,
      tags: ["fluxivo", "invitation"],
      to: delivery.recipient,
      trackingReference: `fluxivo-outbox-${delivery.outbox_id}`,
    }));
  } catch (error) {
    const failure = error instanceof BrevoError ? error.code : "EMAIL_PROVIDER_UNAVAILABLE";
    await finish(false, undefined, failure);
    const diagnostic = error instanceof BrevoError ? safeDiagnostic(error) : "provider-unavailable";
    return response({ code: "EMAIL_DELIVERY_FAILED", diagnostic, persisted: true }, 502);
  }

  await recordEmailDelivery(adminClient, {
    messageKind: delivery.event_type,
    outboxId: delivery.outbox_id,
    providerMessageId: messageId,
    recipient: delivery.recipient,
    source: "outbox",
  });
  await finish(true, messageId);
  return response({ delivered: true }, 200);
});
