import { describe, expect, it } from "vitest";
import { invitationDeliveryDiagnostic, invitationDeliveryMessage } from "../../src/lib/email/invitation-delivery";

describe("diagnóstico seguro de entrega de convite", () => {
  it("propaga somente a categoria sanitizada", async () => {
    const error = { context: Response.json({ diagnostic: "provider-auth", secret: "não propagar" }, { status: 502 }) };
    await expect(invitationDeliveryDiagnostic(error)).resolves.toBe("provider-auth");
    expect(invitationDeliveryMessage("provider-auth")).toBe("O Brevo recusou as credenciais configuradas.");
  });

  it("não propaga códigos arbitrários", async () => {
    await expect(invitationDeliveryDiagnostic({
      context: Response.json({ diagnostic: "BREVO_API_KEY=segredo" }, { status: 502 }),
    })).resolves.toBe("unknown");
  });

  it("reconhece configuração ausente", async () => {
    await expect(invitationDeliveryDiagnostic({
      context: Response.json({ code: "EMAIL_CONFIGURATION_ERROR" }, { status: 503 }),
    })).resolves.toBe("configuration");
  });
});
