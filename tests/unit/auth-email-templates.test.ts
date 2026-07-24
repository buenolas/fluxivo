import { describe, expect, it } from "vitest";

import { buildAuthEmailMessages } from "../../supabase/functions/_shared/auth-email-templates";

const baseInput = {
  appUrl: "https://app.fluxivo.test",
  user: { email: "pessoa@example.com", id: "10000000-0000-4000-8000-000000000001" },
};

describe("templates de autenticação", () => {
  it("gera confirmação de cadastro com hash e redirecionamento", () => {
    const [message] = buildAuthEmailMessages({
      ...baseInput,
      emailData: {
        email_action_type: "signup",
        redirect_to: "https://app.fluxivo.test/auth/callback",
        token: "123456",
        token_hash: "signup-hash",
      },
    });

    expect(message.to).toBe("pessoa@example.com");
    expect(message.messageKind).toBe("auth.signup");
    expect(message.html).toContain("token_hash=signup-hash");
    expect(message.html).toContain("type=signup");
    expect(message.html).toContain("https://app.fluxivo.test/auth/confirm");
    expect(message.html).toContain("token_hash=signup-hash");
    expect(message.html).not.toContain("kong");
  });

  it("gera um link local na aplicação, sem vazar hosts de infraestrutura", () => {
    const [message] = buildAuthEmailMessages({
      ...baseInput,
      appUrl: "http://127.0.0.1:3000",
      emailData: {
        email_action_type: "signup",
        redirect_to: "http://127.0.0.1:3000/auth/callback?next=%2Fespacos",
        token: "123456",
        token_hash: "local-hash",
      },
    });

    expect(message.html).toContain("http://127.0.0.1:3000/auth/confirm");
    expect(message.html).toContain("next=%2Fespacos");
    expect(message.html).not.toContain("kong:8000");
  });

  it("descarta redirect_to externo e mantém o callback na aplicação", () => {
    const [message] = buildAuthEmailMessages({
      ...baseInput,
      emailData: {
        email_action_type: "signup",
        redirect_to: "https://captura.example/auth/callback",
        token: "123456",
        token_hash: "safe-redirect-hash",
      },
    });

    const href = message.html.match(/href="([^"]+)"/)?.[1].replaceAll("&amp;", "&");
    const confirmation = new URL(href!);
    expect(confirmation.origin).toBe("https://app.fluxivo.test");
    expect(confirmation.pathname).toBe("/auth/confirm");
    expect(confirmation.searchParams.get("next")).toBe("/espacos");
  });

  it.each([
    "http://kong:8000",
    "http://host.docker.internal:3000",
    "javascript:alert(1)",
    "https://app.fluxivo.test/caminho",
  ])("recusa origem pública da aplicação insegura ou interna: %s", (appUrl) => {
    expect(() => buildAuthEmailMessages({
      ...baseInput,
      appUrl,
      emailData: {
        email_action_type: "signup",
        redirect_to: "https://app.fluxivo.test/auth/callback",
        token: "123456",
        token_hash: "invalid-origin-hash",
      },
    })).toThrow("INVALID_APP_URL");
  });

  it("gera código de reautenticação sem link", () => {
    const [message] = buildAuthEmailMessages({
      ...baseInput,
      emailData: {
        email_action_type: "reauthentication",
        redirect_to: "https://app.fluxivo.test",
        token: "654321",
        token_hash: "reauth-hash",
      },
    });

    expect(message.html).toContain("654321");
    expect(message.html).not.toContain("/auth/v1/verify");
  });

  it("mapeia os hashes invertidos da confirmação dupla", () => {
    const messages = buildAuthEmailMessages({
      ...baseInput,
      user: { ...baseInput.user, new_email: "novo@example.com" },
      emailData: {
        email_action_type: "email_change",
        redirect_to: "https://app.fluxivo.test/auth/callback",
        token: "111111",
        token_hash: "new-address-hash",
        token_new: "222222",
        token_hash_new: "current-address-hash",
      },
    });

    expect(messages).toHaveLength(2);
    expect(messages[0].to).toBe("pessoa@example.com");
    expect(messages[0].html).toContain("token_hash=current-address-hash");
    expect(messages[1].to).toBe("novo@example.com");
    expect(messages[1].html).toContain("token_hash=new-address-hash");
  });
});
