import "server-only";

import type { createClient } from "@/lib/supabase/server";

export async function deliverPendingSpaceEmails(
  supabase: Awaited<ReturnType<typeof createClient>>,
  spaceId: string,
) {
  if (process.env.EMAIL_DELIVERY_ENABLED !== "true") return false;
  const { data, error } = await supabase.rpc("list_pending_transactional_emails", { p_space_id: spaceId });
  if (error) return false;
  const results = await Promise.all((data ?? []).map(({ outbox_id: outboxId }) =>
    supabase.functions.invoke("send-transactional-email", { body: { outboxId } })));
  return results.every((result) => !result.error);
}
