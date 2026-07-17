import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import type { Database } from "@/types/database";
import { getTrustedAppOrigin, sanitizePostAuthPath } from "@/lib/auth/redirects";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

function authErrorResponse(origin: string) {
  const url = new URL("/login", origin);
  url.searchParams.set("erro", "callback-invalido");
  return NextResponse.redirect(url, { status: 303 });
}

function copyAuthState(source: NextResponse, destination: NextResponse) {
  source.cookies.getAll().forEach((cookie) => destination.cookies.set(cookie));
  for (const name of ["cache-control", "expires", "pragma"] as const) {
    const value = source.headers.get(name);
    if (value) destination.headers.set(name, value);
  }
  return destination;
}

export async function GET(request: NextRequest) {
  const origin = getTrustedAppOrigin(request.nextUrl.origin);
  const code = request.nextUrl.searchParams.get("code");
  const nextPath = sanitizePostAuthPath(request.nextUrl.searchParams.get("next"));

  if (!code) {
    return authErrorResponse(origin);
  }

  const destination = new URL(nextPath, origin);
  let response = NextResponse.redirect(destination, { status: 303 });
  const { url, publishableKey } = getSupabasePublicConfig();
  const supabase = createServerClient<Database>(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers).forEach(([name, value]) => response.headers.set(name, value));
      },
    },
  });

  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    response = copyAuthState(response, authErrorResponse(origin));
  }

  return response;
}
