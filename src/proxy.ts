import { NextResponse, type NextRequest } from "next/server";

import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith("/api/espacos/")) {
    return NextResponse.next({ request });
  }
  return updateSession(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|brand/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|webmanifest|js|css|html|txt|xml)$).*)"],
};
