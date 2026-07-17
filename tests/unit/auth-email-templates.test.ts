import { describe, expect, it } from "vitest";

import { buildAuthEmailMessages } from "../../supabase/functions/_shared/auth-email-templates";

const baseInput = {
  appUrl: "https://app.fluxivo.test",
  supabaseUrl: "https://project.supabase.co",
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
    expect(message.html).toContain("token=signup-hash");
    expect(message.html).toContain("type=signup");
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
    expect(messages[0].html).toContain("token=current-address-hash");
    expect(messages[1].to).toBe("novo@example.com");
    expect(messages[1].html).toContain("token=new-address-hash");
  });
});
