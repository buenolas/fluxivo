import { createClient } from "@/lib/supabase/server";

export async function listNotifications() {
  const supabase = await createClient();
  const { data, error } = await supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(100);
  if (error) throw error;
  return data ?? [];
}

export async function countUnreadNotifications() {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .is("read_at", null);

  if (error) {
    console.error("Fluxivo unread notifications count unavailable", error);
    return null;
  }

  return count ?? 0;
}
