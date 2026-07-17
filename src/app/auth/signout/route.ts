import { NextResponse, type NextRequest } from "next/server";

import { createRouteClient } from "@/lib/supabase/route";

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (origin && (!host || new URL(origin).host !== host)) {
    return NextResponse.json({ code: "FORBIDDEN" }, { status: 403 });
  }

  const authCookieNames = request.cookies
    .getAll()
    .map(({ name }) => name)
    .filter((name) => name.startsWith("sb-") && name.includes("auth-token"));
  const { supabase, withAuthCookies } = createRouteClient(request);
  const { error } = await supabase.auth.signOut({ scope: "global" });
  if (error) {
    return withAuthCookies(NextResponse.json({ code: "SIGNOUT_FAILED" }, { status: 502 }));
  }

  const response = withAuthCookies(NextResponse.json({ signedOut: true }, { headers: { "Cache-Control": "no-store" } }));
  authCookieNames.forEach((name) => response.cookies.set(name, "", { maxAge: 0, path: "/" }));
  return response;
}
