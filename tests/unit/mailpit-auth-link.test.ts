import { describe, expect, it } from "vitest";

import { extractLocalSupabaseVerificationUrl } from "../e2e/support/mailpit";

describe("extractLocalSupabaseVerificationUrl", () => {
  it("extrai e decodifica somente o link local de verificação do Supabase", () => {
    const verificationUrl = extractLocalSupabaseVerificationUrl({
      HTML: [
        '<a href="https://docs.example/ajuda">Ajuda</a>',
        '<a href="http://127.0.0.1:54321/auth/v1/verify?token=abc123&amp;type=signup&amp;redirect_to=http%3A%2F%2F127.0.0.1%3A3100%2Fauth%2Fcallback%3Fnext%3D%252Fespacos">Confirmar</a>',
      ].join(""),
      Text: "",
    });
    const url = new URL(verificationUrl);

    expect(url.origin).toBe("http://127.0.0.1:54321");
    expect(url.pathname).toBe("/auth/v1/verify");
    expect(url.searchParams.get("type")).toBe("signup");
    expect(url.searchParams.get("redirect_to")).toBe(
      "http://127.0.0.1:3100/auth/callback?next=%2Fespacos",
    );
  });

  it.each([
    "https://project.supabase.co/auth/v1/verify?token=abc&type=signup&redirect_to=https://fluxivo.example/auth/callback",
    "http://evil.example/auth/v1/verify?token=abc&type=signup&redirect_to=http://127.0.0.1:3100/auth/callback",
    "http://127.0.0.1:54321/auth/v1/verify?type=signup&redirect_to=http://127.0.0.1:3100/auth/callback",
  ])("rejeita link remoto ou incompleto: %s", (candidate) => {
    expect(() =>
      extractLocalSupabaseVerificationUrl({ HTML: candidate, Text: "" }),
    ).toThrow(/link local de verificação/iu);
  });
});
