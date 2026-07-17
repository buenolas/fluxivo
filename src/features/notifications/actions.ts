"use server";

import { revalidatePath } from "next/cache";

import { requireVerifiedClaims } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export async function markNotificationReadAction(notificationId: string) {
  await requireVerifiedClaims("/notificacoes");
  const supabase = await createClient();
  const { error } = await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("id", notificationId);
  if (error) throw error;
  revalidatePath("/notificacoes");
}

export async function markAllNotificationsReadAction() {
  await requireVerifiedClaims("/notificacoes");
  const supabase = await createClient();
  const { error } = await supabase.from("notifications").update({ read_at: new Date().toISOString() }).is("read_at", null);
  if (error) throw error;
  revalidatePath("/notificacoes");
}
