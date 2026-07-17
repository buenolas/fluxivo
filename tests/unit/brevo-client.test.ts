import { afterEach, describe, expect, it, vi } from "vitest";

import { BrevoError, deterministicUuid, sendBrevoEmail } from "../../supabase/functions/_shared/brevo";

const environment: Record<string, string> = {
  BREVO_API_KEY: "test-key",
  EMAIL_FROM: "fluxivo@bubassoftware.com.br",
  EMAIL_FROM_NAME: "Fluxivo",
};

describe("cliente Brevo", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("gera UUID determinístico para idempotência", async () => {
    const first = await deterministicUuid("outbox:42");
    expect(await deterministicUuid("outbox:42")).toBe(first);
    expect(first).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });

  it("envia o contrato esperado e retorna messageId", async () => {
    vi.stubGlobal("Deno", { env: { get: (name: string) => environment[name] } });
    const fetchMock = vi.fn().mockResolvedValue(Response.json(
      { messageId: "<brevo-message-id>" },
      { status: 201 },
    ));
    vi.stubGlobal("fetch", fetchMock);

    await expect(sendBrevoEmail({
      html: "<p>Olá</p>",
      idempotencySource: "outbox:42",
      subject: "Teste Fluxivo",
      tags: ["fluxivo", "test"],
      to: "destino@example.com",
      trackingReference: "fluxivo-outbox-42",
    })).resolves.toEqual({ messageId: "<brevo-message-id>" });

    const request = fetchMock.mock.calls[0][1] as RequestInit;
    const body = JSON.parse(String(request.body));
    expect(request.headers).toMatchObject({ "api-key": "test-key" });
    expect(body.sender).toEqual({ email: "fluxivo@bubassoftware.com.br", name: "Fluxivo" });
    expect(body.to).toEqual([{ email: "destino@example.com" }]);
    expect(body.headers["Idempotency-Key"]).toBeTruthy();
  });

  it("normaliza falhas HTTP sem expor a resposta", async () => {
    vi.stubGlobal("Deno", { env: { get: (name: string) => environment[name] } });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(
      { message: "credencial inválida" },
      { status: 401 },
    )));

    await expect(sendBrevoEmail({
      html: "<p>Olá</p>",
      idempotencySource: "outbox:42",
      subject: "Teste Fluxivo",
      tags: ["fluxivo"],
      to: "destino@example.com",
      trackingReference: "fluxivo-outbox-42",
    })).rejects.toMatchObject({ code: "BREVO_401", status: 401 } satisfies Partial<BrevoError>);
  });
});
