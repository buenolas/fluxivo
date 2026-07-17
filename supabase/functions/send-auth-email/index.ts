import { createClient } from "npm:@supabase/supabase-js@2.110.6";
import { Webhook } from "npm:standardwebhooks@1.0.0";

import { buildAuthEmailMessages, type AuthEmailAction } from "../_shared/auth-email-templates.ts";
import { BrevoError, sendBrevoEmail } from "../_shared/brevo.ts";
import { recordEmailDelivery } from "../_shared/delivery-tracking.ts";
import { getSupabaseEnvironmentKey } from "../_shared/supabase-env.ts";

type HookPayload = {
  email_data: {
    email_action_type: AuthEmailAction;
    redirect_to: string;
    token: string;
    token_hash: string;
    token_hash_new?: string;
    token_new?: string;
  };
  user: {
    email: string;
    id: string;
    new_email?: string;
  };
};

function hookError(status: number, message: string) {
  return Response.json(
    { error: { http_code: status, message } },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

Deno.serve(async (request) => {
  if (request.method !== "POST") return hookError(405, "METHOD_NOT_ALLOWED");

  const hookSecret = Deno.env.get("SEND_EMAIL_HOOK_SECRET");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const appUrl = Deno.env.get("APP_URL");
  const secretKey = getSupabaseEnvironmentKey("SUPABASE_SECRET_KEYS", "SUPABASE_SERVICE_ROLE_KEY");
  if (!hookSecret || !supabaseUrl || !appUrl || !secretKey) {
    return hookError(503, "EMAIL_CONFIGURATION_ERROR");
  }

  const rawBody = await request.text();
  let payload: HookPayload;
  try {
    const verifier = new Webhook(hookSecret.replace(/^v1,whsec_/, ""));
    payload = verifier.verify(rawBody, Object.fromEntries(request.headers)) as HookPayload;
  } catch {
    return hookError(401, "INVALID_HOOK_SIGNATURE");
  }

  let messages;
  try {
    messages = buildAuthEmailMessages({
      appUrl,
      emailData: payload.email_data,
      supabaseUrl,
      user: payload.user,
    });
  } catch {
    return hookError(400, "INVALID_HOOK_PAYLOAD");
  }

  const admin = createClient(supabaseUrl, secretKey, { auth: { persistSession: false } });
  try {
    for (const message of messages) {
      const { messageId } = await sendBrevoEmail({
        html: message.html,
        idempotencySource: message.idempotencySource,
        subject: message.subject,
        tags: ["fluxivo", "auth", message.messageKind.replace("auth.", "")],
        to: message.to,
        trackingReference: `${message.messageKind}:${payload.user.id}`,
      });

      await recordEmailDelivery(admin, {
        authUserId: payload.user.id,
        messageKind: message.messageKind,
        providerMessageId: messageId,
        recipient: message.to,
        source: "auth",
      });
    }
  } catch (error) {
    const code = error instanceof BrevoError ? error.code : "EMAIL_DELIVERY_FAILED";
    return hookError(502, code);
  }

  return Response.json({}, { status: 200, headers: { "Cache-Control": "no-store" } });
});
