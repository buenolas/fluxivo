"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireVerifiedClaims } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

function text(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function checked(formData: FormData, name: string) {
  return formData.get(name) === "on";
}

function feedback(kind: "sucesso" | "erro", message: string) {
  const url = new URL("/perfil", "https://fluxivo.local");
  url.searchParams.set(kind, message);
  return `${url.pathname}${url.search}`;
}

function isValidTimezone(timezone: string) {
  try {
    new Intl.DateTimeFormat("pt-BR", { timeZone: timezone }).format();
    return true;
  } catch {
    return false;
  }
}

export async function updateProfileAction(formData: FormData) {
  const claims = await requireVerifiedClaims("/perfil");
  const fullName = text(formData, "fullName");
  const timezone = text(formData, "timezone");

  if (fullName.length < 2 || fullName.length > 120 || !isValidTimezone(timezone)) {
    redirect(feedback("erro", "Revise o nome e o fuso horário informados."));
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: fullName, timezone })
    .eq("id", claims.sub);

  if (error) {
    redirect(feedback("erro", "Não foi possível salvar seu perfil."));
  }

  revalidatePath("/perfil");
  revalidatePath("/espacos", "layout");
  redirect(feedback("sucesso", "Perfil atualizado."));
}

export async function updateNotificationPreferencesAction(formData: FormData) {
  const claims = await requireVerifiedClaims("/perfil");
  const supabase = await createClient();
  const { error } = await supabase
    .from("notification_preferences")
    .update({
      email_transactions: checked(formData, "emailTransactions"),
      email_deadlines: checked(formData, "emailDeadlines"),
      email_weekly_summary: checked(formData, "emailWeeklySummary"),
    })
    .eq("user_id", claims.sub);

  if (error) {
    redirect(feedback("erro", "Não foi possível salvar as preferências de e-mail."));
  }

  revalidatePath("/perfil");
  redirect(feedback("sucesso", "Preferências de e-mail atualizadas."));
}
