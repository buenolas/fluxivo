import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";

import { createRouteClient } from "@/lib/supabase/route";

const allowedTypes: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const maxBytes = 5 * 1024 * 1024;

function respond(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  const { supabase, withAuthCookies } = createRouteClient(request);
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (claimsError || !userId) return withAuthCookies(respond({ message: "Sessão expirada." }, 401));

  const file = (await request.formData()).get("avatar");
  if (!(file instanceof File) || !file.size || file.size > maxBytes || !allowedTypes[file.type]) {
    return withAuthCookies(respond({ message: "Envie JPG, PNG ou WebP de até 5 MB." }, 400));
  }

  const { data: profile, error: profileError } = await supabase.from("profiles").select("avatar_path").eq("id", userId).single();
  if (profileError || !profile) return withAuthCookies(respond({ message: "Perfil não encontrado." }, 404));

  const storagePath = `${userId}/${randomUUID()}.${allowedTypes[file.type]}`;
  const bytes = new Uint8Array(await file.arrayBuffer());
  const { error: uploadError } = await supabase.storage.from("avatars").upload(storagePath, bytes, { contentType: file.type, upsert: false });
  if (uploadError) return withAuthCookies(respond({ message: "Não foi possível enviar o avatar.", code: "STORAGE_UPLOAD_FAILED" }, 403));

  const { error: updateError } = await supabase.from("profiles").update({ avatar_path: storagePath }).eq("id", userId);
  if (updateError) {
    await supabase.storage.from("avatars").remove([storagePath]);
    return withAuthCookies(respond({ message: "O avatar foi limpo porque o perfil não pôde ser atualizado." }, 500));
  }
  if (profile.avatar_path) await supabase.storage.from("avatars").remove([profile.avatar_path]);
  return withAuthCookies(respond({ message: "Avatar atualizado." }));
}

export async function DELETE(request: NextRequest) {
  const { supabase, withAuthCookies } = createRouteClient(request);
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (claimsError || !userId) return withAuthCookies(respond({ message: "Sessão expirada." }, 401));

  const { data: profile, error: profileError } = await supabase.from("profiles").select("avatar_path").eq("id", userId).single();
  if (profileError || !profile) return withAuthCookies(respond({ message: "Perfil não encontrado." }, 404));
  if (profile.avatar_path) await supabase.storage.from("avatars").remove([profile.avatar_path]);
  const { error } = await supabase.from("profiles").update({ avatar_path: null }).eq("id", userId);
  if (error) return withAuthCookies(respond({ message: "Não foi possível remover o avatar." }, 500));
  return withAuthCookies(respond({ message: "Avatar removido." }));
}
