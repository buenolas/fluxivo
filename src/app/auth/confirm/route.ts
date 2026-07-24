import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

import { getTrustedAppOrigin, sanitizePostAuthPath } from "@/lib/auth/redirects";
import { createRouteClient } from "@/lib/supabase/route";

const supportedTypes = new Set<EmailOtpType>([
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
]);

function authErrorResponse(origin: string) {
  const url = new URL("/login", origin);
  url.searchParams.set("erro", "callback-invalido");
  return NextResponse.redirect(url, { status: 303 });
}

export async function GET(request: NextRequest) {
  const origin = getTrustedAppOrigin(request.nextUrl.origin);
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const rawType = request.nextUrl.searchParams.get("type");
  const nextPath = sanitizePostAuthPath(request.nextUrl.searchParams.get("next"));

  if (!tokenHash || !rawType || !supportedTypes.has(rawType as EmailOtpType)) {
    return authErrorResponse(origin);
  }

  const { supabase, withAuthCookies } = createRouteClient(request);
  const { error } = await supabase.auth.verifyOtp({
    token_hash: tokenHash,
    type: rawType as EmailOtpType,
  });

  if (error) {
    return withAuthCookies(authErrorResponse(origin));
  }

  return withAuthCookies(
    NextResponse.redirect(new URL(nextPath, origin), { status: 303 }),
  );
}
