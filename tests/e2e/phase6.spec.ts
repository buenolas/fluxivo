import { expect, test } from "./fixtures";

test.setTimeout(180_000);

test("Fase 6 salva perfil e preferências reais", async ({ page }) => {
  await page.goto("/perfil");
  await expect(page.getByRole("heading", { name: "Meu perfil" })).toBeVisible();

  const name = page.getByLabel("Nome completo");
  const originalName = await name.inputValue();
  await name.fill(`${originalName} E2E`);
  await page.getByLabel("Fuso horário").selectOption("America/Manaus");
  await page.getByRole("button", { name: "Salvar perfil" }).click();
  await expect(page.getByText("Perfil atualizado.")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByLabel("Nome completo")).toHaveValue(`${originalName} E2E`);
  await expect(page.getByLabel("Fuso horário")).toHaveValue("America/Manaus");

  const deadlines = page.getByLabel("Lembretes de prazo");
  const transactions = page.getByLabel("Atualizações de movimentações");
  const summary = page.getByLabel("Resumo semanal");
  if (await deadlines.isChecked()) await deadlines.uncheck(); else await deadlines.check();
  if (await transactions.isChecked()) await transactions.uncheck(); else await transactions.check();
  if (await summary.isChecked()) await summary.uncheck(); else await summary.check();
  const expected = {
    deadlines: await deadlines.isChecked(),
    transactions: await transactions.isChecked(),
    summary: await summary.isChecked(),
  };
  await page.getByRole("button", { name: "Salvar preferências" }).click();
  await expect(page.getByText("Preferências de e-mail atualizadas.")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByLabel("Lembretes de prazo")).toBeChecked({ checked: expected.deadlines });
  await expect(page.getByLabel("Atualizações de movimentações")).toBeChecked({ checked: expected.transactions });
  await expect(page.getByLabel("Resumo semanal")).toBeChecked({ checked: expected.summary });
  await expect(page.getByText(/não habilita alterações offline/i)).toBeVisible();

  await page.getByLabel("Nome completo").fill(originalName);
  await page.getByLabel("Fuso horário").selectOption("America/Sao_Paulo");
  await page.getByRole("button", { name: "Salvar perfil" }).click();
  await expect(page.getByText("Perfil atualizado.")).toBeVisible({ timeout: 30_000 });
});
