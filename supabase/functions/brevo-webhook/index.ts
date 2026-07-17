import { createClient } from "npm:@supabase/supabase-js@2.110.6";

import { getSupabaseEnvironmentKey } from "../_shared/supabase-env.ts";

type BrevoWebhookPayload = {
  email?: unknown;
  event?: unknown;
  messageId?: unknown;
  "message-id"?: unknown;
  reason?: unknown;
  ts?: unknown;
  ts_event?: unknown;
};

const eventMap: Record<string, string> = {
  request: "sent",
  sent: "sent",
  delivered: "delivered",
  deferred: "deferred",
  softbounce: "soft_bounce",
  soft_bounce: "soft_bounce",
  hardbounce: "hard_bounce",
  hard_bounce: "hard_bounce",
  blocked: "blocked",
  invalid: "invalid",
  spam: "spam",
  complaint: "spam",
  error: "error",
  unsubscribed: "unsubscribed",
};

function secureEqual(actual: string, expected: string) {
  const left = new TextEncoder().encode(actual);
  const right = new TextEncoder().encode(expected);
  let difference = left.length ^ right.length;
  const length = Math.max(left.length, right.length);
  for (let index = 0; index < length; index += 1) {
    difference |= (left[index] ?? 0) ^ (right[index] ?? 0);
  }
  return difference === 0;
}

function reply(body: Record<string, unknown>, status: number) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

Deno.serve(async (request) => {
  if (request.method !== "POST") return reply({ code: "METHOD_NOT_ALLOWED" }, 405);

  const webhookToken = Deno.env.get("BREVO_WEBHOOK_TOKEN");
  const authorization = request.headers.get("Authorization") ?? "";
  if (!webhookToken || !secureEqual(authorization, `Bearer ${webhookToken}`)) {
    return reply({ code: "UNAUTHORIZED" }, 401);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const secretKey = getSupabaseEnvironmentKey("SUPABASE_SECRET_KEYS", "SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !secretKey) return reply({ code: "WEBHOOK_CONFIGURATION_ERROR" }, 503);

  const parsed = await request.json().catch(() => null) as BrevoWebhookPayload | BrevoWebhookPayload[] | null;
  if (!parsed) return reply({ code: "VALIDATION_ERROR" }, 400);

  const events = Array.isArray(parsed) ? parsed : [parsed];
  const admin = createClient(supabaseUrl, secretKey, { auth: { persistSession: false } });
  let processed = 0;

  for (const item of events) {
    const providerMessageId = typeof item["message-id"] === "string"
      ? item["message-id"]
      : typeof item.messageId === "string"
        ? item.messageId
        : null;
    const rawEvent = typeof item.event === "string" ? item.event.replaceAll("-", "_").toLowerCase() : "";
    const eventType = eventMap[rawEvent];
    const timestamp = typeof item.ts_event === "number"
      ? item.ts_event
      : typeof item.ts === "number"
        ? item.ts
        : null;

    if (!providerMessageId || !eventType || timestamp === null || !Number.isFinite(timestamp)) continue;

    const occurredAt = new Date(timestamp * 1000);
    if (Number.isNaN(occurredAt.getTime())) continue;

    const { error } = await admin.rpc("record_email_delivery_event", {
      p_provider_message_id: providerMessageId,
      p_event_type: eventType,
      p_occurred_at: occurredAt.toISOString(),
      p_reason: typeof item.reason === "string" ? item.reason : null,
    });

    if (!error) processed += 1;
  }

  return reply({ accepted: true, processed }, 200);
});
