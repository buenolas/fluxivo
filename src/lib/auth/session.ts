import type { JwtPayload } from "@supabase/supabase-js";
import { cache } from "react";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

import { sanitizePostAuthPath } from "./redirects";

export type AuthIdentity = {
  id: string;
  email: string;
  name: string;
  initials: string;
};

export const getVerifiedClaims = cache(async (): Promise<JwtPayload | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims?.sub) {
    return null;
  }

  return data.claims;
});

export async function requireVerifiedClaims(nextPath = "/espacos"): Promise<JwtPayload> {
  const claims = await getVerifiedClaims();

  if (!claims) {
    const loginUrl = new URL("/login", "https://fluxivo.local");
    loginUrl.searchParams.set("next", sanitizePostAuthPath(nextPath));
    redirect(`${loginUrl.pathname}${loginUrl.search}`);
  }

  return claims;
}

export function identityFromClaims(claims: JwtPayload): AuthIdentity {
  const rawName = claims.user_metadata?.full_name ?? claims.user_metadata?.name;
  const email = typeof claims.email === "string" ? claims.email : "Conta Fluxivo";
  const name = typeof rawName === "string" && rawName.trim() ? rawName.trim() : email.split("@")[0] || "Conta Fluxivo";
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toLocaleUpperCase("pt-BR"))
    .join("");

  return { id: claims.sub, email, name, initials: initials || "FL" };
}
