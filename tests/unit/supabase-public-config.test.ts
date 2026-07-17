import { afterEach, describe, expect, it, vi } from "vitest";

import { isGoogleAuthEnabled } from "@/lib/supabase/config";

describe("configuração pública de provedores", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("mantém Google desabilitado quando a variável é ambígua", () => {
    vi.stubEnv("NEXT_PUBLIC_AUTH_GOOGLE_ENABLED", "TRUE");
    expect(isGoogleAuthEnabled()).toBe(false);
  });

  it("habilita Google somente com o valor público explícito true", () => {
    vi.stubEnv("NEXT_PUBLIC_AUTH_GOOGLE_ENABLED", "true");
    expect(isGoogleAuthEnabled()).toBe(true);
  });
});
