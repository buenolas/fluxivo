import { requireVerifiedClaims } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export async function getProfileWithPreferences() {
  const claims = await requireVerifiedClaims("/perfil");
  const supabase = await createClient();
  const [{ data: profile, error: profileError }, { data: preferences, error: preferencesError }] =
    await Promise.all([
      supabase.from("profiles").select("*").eq("id", claims.sub).single(),
      supabase.from("notification_preferences").select("*").eq("user_id", claims.sub).single(),
    ]);

  if (profileError || preferencesError || !profile || !preferences) {
    throw new Error("Não foi possível carregar o perfil e suas preferências.");
  }

  return { claims, profile, preferences };
}
