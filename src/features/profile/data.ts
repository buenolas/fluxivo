import { requireVerifiedClaims } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export async function getAvatarUrl(userId: string) {
  const supabase = await createClient();
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("avatar_path")
    .eq("id", userId)
    .single();

  if (error || !profile?.avatar_path) return null;

  const { data } = await supabase.storage
    .from("avatars")
    .createSignedUrl(profile.avatar_path, 300);

  return data?.signedUrl ?? null;
}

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

  const { data: signedAvatar } = profile.avatar_path
    ? await supabase.storage.from("avatars").createSignedUrl(profile.avatar_path, 300)
    : { data: null };

  return { claims, profile, preferences, avatarUrl: signedAvatar?.signedUrl ?? null };
}
