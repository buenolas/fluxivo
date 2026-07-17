import { expect, test } from "./fixtures";

test.setTimeout(180_000);

test("Fase 5 apresenta indicadores, projeções, transparência e alertas reais", async ({ page }) => {
  const spaceName = `Dashboard E2E ${Date.now()}`;
  await page.goto("/espacos/novo");
  await page.getByLabel("Nome do Espaço").fill(spaceName);
  await page.getByLabel("Meta total").fill("100,00");
  await page.getByRole("button", { name: "Criar Espaço" }).click();
  await expect(page).toHaveURL(/\/espacos\/[0-9a-f-]+\?sucesso=/, { timeout: 30_000 });
  const spaceId = new URL(page.url()).pathname.split("/").at(-1)!;

  await page.goto(`/espacos/${spaceId}/configuracoes`);
  await page.getByRole("button", { name: "Em andamento" }).click();
  await expect(page.getByText("Status atualizado e auditado.")).toBeVisible({ timeout: 30_000 });

  await page.goto(`/espacos/${spaceId}/orcamento`);
  await page.getByLabel("Nome", { exact: true }).fill("Hospedagem");
  await page.getByLabel("Valor planejado").fill("70,00");
  await page.getByRole("button", { name: "Criar item" }).click();
  await expect(page.getByText("Item de orçamento criado e auditado.")).toBeVisible({ timeout: 30_000 });

  await page.goto(`/espacos/${spaceId}/movimentacoes`);
  await page.getByLabel("Status", { exact: true }).selectOption("confirmed");
  await page.getByLabel("Valor", { exact: true }).fill("120,00");
  await page.getByLabel("Descrição", { exact: true }).fill("Arrecadação confirmada");
  await page.getByRole("button", { name: "Registrar movimentação" }).click();
  await expect(page.getByText("Movimentação registrada e auditada.")).toBeVisible({ timeout: 30_000 });

  await page.getByLabel("Tipo").selectOption("expense");
  await page.getByLabel("Status", { exact: true }).selectOption("confirmed");
  await page.getByLabel("Valor", { exact: true }).fill("20,00");
  await page.getByLabel("Descrição", { exact: true }).fill("Diária confirmada");
  await page.getByLabel("Item de orçamento (saída)").selectOption({ label: "Hospedagem" });
  await page.getByRole("button", { name: "Registrar movimentação" }).click();
  await expect(page.getByText("Movimentação registrada e auditada.")).toBeVisible({ timeout: 30_000 });

  await page.goto(`/espacos/${spaceId}`);
  const official = page.getByRole("region", { name: "Indicadores oficiais" });
  await expect(official.locator('[data-slot="card"]').filter({ hasText: "Total recebido" })).toContainText("R$ 120,00");
  await expect(official.locator('[data-slot="card"]').filter({ hasText: "Total gasto" })).toContainText("R$ 20,00");
  await expect(official.locator('[data-slot="card"]').filter({ hasText: "Saldo atual" })).toContainText("R$ 100,00");
  await expect(official.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "100");
  await expect(page.getByText("Excedente de R$ 20,00")).toBeVisible();
  await expect(page.getByText("Projeção separada dos totais oficiais")).toBeVisible();
  await expect(page.getByText("Orçamento diferente da meta")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Objetivo alcançado" })).toBeVisible();
  await expect(page.getByText("Planejado versus realizado")).toBeVisible();
  await expect(page.getByText("Contribuições por pessoa")).toBeVisible();
  await expect(page.getByText("Evolução financeira")).toBeVisible();

  await page.goto("/notificacoes");
  const achievementNotification = page.locator("article").filter({
    has: page.locator(`a[href="/espacos/${spaceId}"]`),
  });
  await expect(achievementNotification.getByRole("heading", { name: "Objetivo alcançado" })).toBeVisible();
  await expect(achievementNotification.getByRole("link", { name: "Abrir" })).toHaveAttribute("href", `/espacos/${spaceId}`);

  await page.goto(`/espacos/${spaceId}/historico`);
  await expect(page.getByRole("heading", { name: "Movimentação registrada" })).toHaveCount(2);
  await expect(page.getByRole("heading", { name: "Objetivo alcançado" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Item de orçamento criado" })).toBeVisible();
});
