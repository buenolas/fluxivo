import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import type { Database } from "@/types/database";

import { getSupabasePublicConfig } from "./config";

type PendingCookie = { name: string; value: string; options: CookieOptions };

export function createRouteClient(request: NextRequest) {
  const { url, publishableKey } = getSupabasePublicConfig();
  let pendingCookies: PendingCookie[] = [];
  let pendingHeaders: Record<string, string> = {};

  const supabase = createServerClient<Database>(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        pendingCookies = cookiesToSet;
        pendingHeaders = headers;
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
      },
    },
  });

  function withAuthCookies<T extends NextResponse>(response: T) {
    pendingCookies.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
    Object.entries(pendingHeaders).forEach(([name, value]) => response.headers.set(name, value));
    return response;
  }

  return { supabase, withAuthCookies };
}
