import type { Page } from "@playwright/test";

import { expect, test } from "./fixtures";

test.setTimeout(180_000);

async function existingSpaceId(page: Page) {
  await page.goto("/espacos");
  const href = await page
    .locator('[data-slot="card"]')
    .filter({ hasText: "Espaço E2E Fluxivo" })
    .getByRole("link", { name: "Abrir Espaço" })
    .getAttribute("href");
  const id = href?.match(/^\/espacos\/([0-9a-f-]+)$/)?.[1];
  expect(id).toBeTruthy();
  return id!;
}

test("Fase 3 forma o grupo, protege links e audita o ciclo de status", async ({ page, anonymousPage }) => {
  const id = await existingSpaceId(page);
  const recipient = `convidada-${Date.now()}@example.test`;

  await test.step("Responsável cria convite e recebe link somente na resposta da ação", async () => {
    await page.goto(`/espacos/${id}/participantes`);
    await page.getByLabel("E-mail da pessoa").fill(recipient);
    await page.getByLabel("Papel inicial").selectOption("collaborator");
    await page.getByRole("button", { name: "Criar convite" }).click();
    await expect(page.getByText(/Convite (enviado|criado; e-mail pendente)/)).toBeVisible();
    await expect(page.getByLabel("Link individual do convite")).toHaveValue(/\/convites\/[0-9a-f]{64}$/);
  });

  const firstLink = await page.getByLabel("Link individual do convite").inputValue();

  await test.step("prévia pública revela apenas dados seguros", async () => {
    await anonymousPage.goto(firstLink);
    await expect(anonymousPage.getByRole("heading", { name: /^Participe de / })).toBeVisible();
    await expect(anonymousPage.getByText("Pendente", { exact: true })).toBeVisible();
    await expect(anonymousPage.getByRole("link", { name: "Entrar para aceitar" })).toBeVisible();
    await expect(anonymousPage.getByText(recipient, { exact: true })).toHaveCount(0);
  });

  await test.step("reenvio rotaciona o token e invalida o link anterior", async () => {
    await page.goto(`/espacos/${id}/participantes`);
    const invitationCard = page.locator('[data-slot="card"]').filter({ hasText: recipient });
    await invitationCard.getByRole("button", { name: "Reenviar" }).click();
    await expect(invitationCard.getByText("Novo link gerado")).toBeVisible();
    const newLink = await invitationCard.getByLabel("Novo link do convite").inputValue();
    expect(newLink).not.toBe(firstLink);

    await anonymousPage.goto(firstLink);
    await expect(anonymousPage.getByRole("heading", { name: "Não encontramos este convite" })).toBeVisible();

    await anonymousPage.goto(newLink);
    await expect(anonymousPage.getByText("Pendente", { exact: true })).toBeVisible();
  });

  await test.step("conta errada não aceita e revogação corta o acesso", async () => {
    const currentLink = await page.getByLabel("Novo link do convite").inputValue();
    await page.goto(currentLink);
    await page.getByRole("button", { name: "Aceitar convite" }).click();
    await expect(page.getByText("Entre com a conta que recebeu este convite.")).toBeVisible();

    await page.goto(`/espacos/${id}/participantes`);
    const invitationCard = page.locator('[data-slot="card"]').filter({ hasText: recipient });
    await invitationCard.getByRole("button", { name: "Revogar" }).click();
    await expect(page.getByText("Convite revogado.")).toBeVisible();

    await anonymousPage.goto(currentLink);
    await expect(anonymousPage.getByText("Revogado", { exact: true })).toBeVisible();
  });

  await test.step("máquina de status finaliza e reabre com histórico", async () => {
    await page.goto(`/espacos/${id}/configuracoes`);
    const currentStatus = await page.getByText(/Planejamento|Em andamento/, { exact: true }).first().textContent();
    if (currentStatus === "Planejamento") {
      await page.getByRole("button", { name: "Em andamento" }).click();
      await expect(page.getByText("Status atualizado e auditado.")).toBeVisible();
    }

    await page.getByRole("button", { name: "Finalizado" }).click();
    await expect(page.getByText("Status atualizado e auditado.")).toBeVisible();
    await expect(page.getByText("Finalizado", { exact: true }).first()).toBeVisible();

    await page.getByRole("button", { name: "Reabrir" }).click();
    await expect(page.getByText("Em andamento", { exact: true }).first()).toBeVisible();
    await page.goto(`/espacos/${id}/historico`);
    await expect(page.getByRole("heading", { name: "Espaço finalizado" }).first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "Espaço reaberto" }).first()).toBeVisible();
  });
});
