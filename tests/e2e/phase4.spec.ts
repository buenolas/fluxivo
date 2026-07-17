import path from "node:path";
import type { Page } from "@playwright/test";

import { expect, test } from "./fixtures";

test.setTimeout(180_000);

async function expectSuccess(page: Page, message: string) {
  await expect.poll(
    () => new URL(page.url()).searchParams.get("sucesso"),
    { timeout: 30_000 },
  ).toBe(message);
  await expect(page.getByText(message)).toBeVisible();
}

test("Fase 4 conclui o ciclo financeiro com orçamento, cotas, auditoria e comprovante privado", async ({ page }) => {
  const spaceName = `Financeiro E2E ${Date.now()}`;

  await test.step("cria e ativa um Espaço isolado para o cenário", async () => {
    await page.goto("/espacos/novo");
    await page.getByLabel("Nome do Espaço").fill(spaceName);
    await page.getByLabel("Meta total").fill("100,00");
    await page.getByRole("button", { name: "Criar Espaço" }).click();
    await expect(page).toHaveURL(/\/espacos\/[0-9a-f-]+\?sucesso=/, { timeout: 30_000 });
  });

  const spaceId = new URL(page.url()).pathname.split("/").at(-1);
  expect(spaceId).toMatch(/^[0-9a-f-]{36}$/);

  await page.goto(`/espacos/${spaceId}/configuracoes`);
  await page.getByRole("button", { name: "Em andamento" }).click();
  await expectSuccess(page, "Status atualizado e auditado.");

  await test.step("orçamento divergente é salvo e sinalizado", async () => {
    await page.goto(`/espacos/${spaceId}/orcamento`);
    await page.getByLabel("Nome", { exact: true }).fill("Hospedagem");
    await page.getByLabel("Valor planejado").fill("70,00");
    await page.getByRole("button", { name: "Criar item" }).click();
    await expectSuccess(page, "Item de orçamento criado e auditado.");
    await expect(page.getByText("Orçamento detalhado diferente da meta")).toBeVisible();
    await expect(page.getByText("Hospedagem", { exact: true })).toBeVisible();
  });

  await test.step("cota esperada é definida manualmente", async () => {
    await page.goto(`/espacos/${spaceId}/participantes`);
    const ownCard = page.locator('[data-slot="card"]').filter({ hasText: "Conta E2E Fluxivo" });
    await ownCard.getByPlaceholder("Sem cota").fill("50,00");
    await ownCard.getByRole("button", { name: "Salvar cota" }).click();
    await expectSuccess(page, "Cota esperada atualizada.");
    await expect(ownCard.getByPlaceholder("Sem cota")).toHaveValue("50,00");
  });

  await test.step("entrada externa é registrada, confirmada, editada e recebe comprovante", async () => {
    await page.goto(`/espacos/${spaceId}/movimentacoes`);
    await page.getByLabel("Status").selectOption("pending");
    await page.getByLabel("Valor", { exact: true }).fill("100,00");
    await page.getByLabel("Descrição", { exact: true }).fill("Apoio externo");
    await page.getByLabel("Contribuinte membro (entrada)").selectOption("");
    await page.getByLabel("Nome externo (entrada)").fill("Patrocinador local");
    await page.getByRole("button", { name: "Registrar movimentação" }).click();
    await expectSuccess(page, "Movimentação registrada e auditada.");

    let card = page.locator('[data-slot="card"]').filter({ hasText: "Apoio externo" });
    await card.getByRole("button", { name: "Confirmar" }).click();
    await expectSuccess(page, "Movimentação confirmada; totais oficiais foram atualizados.");
    card = page.locator('[data-slot="card"]').filter({ hasText: "Apoio externo" });
    await expect(card.locator('[data-slot="badge"]').filter({ hasText: /^Confirmado$/ })).toBeVisible();

    await card.getByText("Editar dados").click();
    await expect(card.getByLabel("Status editado")).toHaveValue("confirmed");
    await card.getByLabel("Descrição editada").fill("Apoio externo corrigido");
    await card.getByLabel("Valor editado").fill("90,00");
    await card.getByRole("button", { name: "Salvar edição" }).click();
    await expectSuccess(page, "Movimentação atualizada e auditada.");

    card = page.locator('[data-slot="card"]').filter({ hasText: "Apoio externo corrigido" });
    await card.locator('input[type="file"]').setInputFiles(path.join(process.cwd(), "public", "brand", "icons", "favicon-16.png"));
    await card.getByRole("button", { name: "Anexar" }).click();
    await expectSuccess(page, "Comprovante privado anexado.");

    card = page.locator('[data-slot="card"]').filter({ hasText: "Apoio externo corrigido" });
    const receipt = card.getByRole("link", { name: "favicon-16.png" });
    await expect(receipt).toBeVisible();
    const response = await page.request.get((await receipt.getAttribute("href"))!, { failOnStatusCode: false, maxRedirects: 0 });
    expect(response.status()).toBe(307);
    expect(response.headers().location).toContain("/storage/v1/object/sign/receipts/");

    await card.getByRole("button", { name: "Remover favicon-16.png" }).click();
    await expectSuccess(page, "Comprovante removido.");
    await expect(page.getByRole("link", { name: "favicon-16.png" })).toHaveCount(0);
  });

  await test.step("saída exige item e cancelamento preserva o histórico", async () => {
    await page.getByLabel("Tipo").selectOption("expense");
    await page.getByLabel("Status", { exact: true }).selectOption("confirmed");
    await page.getByLabel("Valor", { exact: true }).fill("20,00");
    await page.getByLabel("Descrição", { exact: true }).fill("Diária paga");
    await page.getByLabel("Item de orçamento (saída)").selectOption({ label: "Hospedagem" });
    await page.getByRole("button", { name: "Registrar movimentação" }).click();
    await expectSuccess(page, "Movimentação registrada e auditada.");
    await expect(page.locator('[data-slot="card"]').filter({ hasText: "Diária paga" }).locator('[data-slot="badge"]').filter({ hasText: /^Confirmado$/ })).toBeVisible();

    const incomeCard = page.locator('[data-slot="card"]').filter({ hasText: "Apoio externo corrigido" });
    await incomeCard.getByLabel("Motivo para cancelar").fill("Valor devolvido");
    await incomeCard.getByRole("button", { name: "Cancelar" }).click();
    await expectSuccess(page, "Movimentação cancelada sem apagar o histórico.");
    await expect(page.locator('[data-slot="card"]').filter({ hasText: "Apoio externo corrigido" }).getByText("Cancelado", { exact: true })).toBeVisible();
  });

  await test.step("histórico registra edição, comprovante e cancelamento", async () => {
    await page.goto(`/espacos/${spaceId}/historico`);
    await expect(page.getByRole("heading", { name: "Movimentação editada" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Movimentação cancelada" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Comprovante adicionado" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Comprovante removido" })).toBeVisible();
  });
});
