import { describe, expect, it } from "vitest";

import { buildInvitationEmail, buildTransactionalEmail } from "../../supabase/functions/_shared/email-templates";

describe("template de convite", () => {
  it("gera versões HTML e texto com CTA e papel", () => {
    const result = buildInvitationEmail({ eventType: "invitation.created", expiresAt: "2026-07-20T12:00:00Z", invitationUrl: "https://fluxivo.example/convites/abc", inviterName: "Ana", role: "collaborator", spaceName: "Viagem" });
    expect(result.subject).toContain("Viagem");
    expect(result.text).toContain("Colaborador");
    expect(result.html).toContain("Abrir convite");
    expect(result.html).toContain("https://fluxivo.example/convites/abc");
  });

  it("escapa conteúdo dinâmico no HTML", () => {
    const result = buildInvitationEmail({ eventType: "invitation.resent", expiresAt: "2026-07-20T12:00:00Z", invitationUrl: "https://fluxivo.example/convites/abc", inviterName: "<script>Ana</script>", role: "viewer", spaceName: "A&B" });
    expect(result.html).not.toContain("<script>Ana</script>");
    expect(result.html).toContain("A&amp;B");
    expect(result.text).toContain("Visualizador");
  });
});

describe("templates transacionais", () => {
  it.each([
    ["space.achieved", "Objetivo alcançado"],
    ["member.role_changed", "Papel atualizado"],
    ["member.removed", "Acesso removido"],
  ])("gera %s com versão acessível em texto", (eventType, title) => {
    const result = buildTransactionalEmail({ eventType, payload: { spaceName: "Viagem", role: "Colaborador" }, actionUrl: "https://fluxivo.example/espacos/1" });
    expect(result.html).toContain(title);
    expect(result.text).toContain(title);
    expect(result.subject).toContain("Viagem");
  });
});
