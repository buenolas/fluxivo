import type { Page } from "@playwright/test";

import { expect, test } from "./fixtures";

const publicRoutes = [
  "/",
  "/login",
  "/cadastro",
  "/recuperar-senha",
  "/convites/convite-fase-1",
  "/privacidade",
  "/termos",
] as const;

const globalProductRoutes = [
  ["/espacos", "Meus Espaços"],
  ["/espacos/novo", "Criar novo Espaço"],
  ["/perfil", "Meu perfil"],
  ["/notificacoes", "Notificações"],
] as const;

async function existingSpaceId(page: Page) {
  await page.goto("/espacos");
  const href = await page
    .locator('[data-slot="card"]')
    .filter({ hasText: "Espaço E2E Fluxivo" })
    .getByRole("link", { name: "Abrir Espaço" })
    .getAttribute("href");
  const id = href?.match(/^\/espacos\/([0-9a-f-]+)$/)?.[1];
  expect(id, "A conta E2E deveria possuir um Espaço criado no setup").toBeTruthy();
  return id!;
}

async function expectDocumentFoundation(page: Page, path: string) {
  const response = await page.goto(path);

  expect(response, `A rota ${path} não respondeu`).not.toBeNull();
  expect(response?.status(), `A rota ${path} retornou erro HTTP`).toBeLessThan(400);
  await expect(page.locator("main")).toHaveCount(1);
  await expect(page.locator("main")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}

async function expectNoHorizontalOverflow(page: Page) {
  const dimensions = await page.evaluate(() => ({
    viewport: window.innerWidth,
    document: document.documentElement.scrollWidth,
  }));

  expect(
    dimensions.document,
    `Documento com ${dimensions.document}px excede viewport de ${dimensions.viewport}px`,
  ).toBeLessThanOrEqual(dimensions.viewport + 1);
}

test.describe("fundação navegável", () => {
  for (const route of publicRoutes) {
    test(`rota pública ${route}`, async ({ anonymousPage }) => {
      await expectDocumentFoundation(anonymousPage, route);
    });
  }

  test("login permanece hidratado e não serializa credenciais na URL", async ({
    anonymousPage,
  }) => {
    await anonymousPage.goto("/login");
    await anonymousPage
      .getByLabel("E-mail", { exact: true })
      .fill("diagnostico.inexistente@example.com");
    await anonymousPage
      .getByLabel("Senha", { exact: true })
      .fill("SenhaFicticia#2026");
    await anonymousPage
      .getByRole("button", { name: "Entrar", exact: true })
      .click();

    const authForm = anonymousPage.getByRole("form", {
      name: "Formulário de autenticação",
    });
    await expect(authForm.getByRole("alert")).toContainText(
      "E-mail ou senha inválidos.",
    );
    await expect(anonymousPage).toHaveURL((url) => {
      return (
        url.pathname === "/login" &&
        !url.searchParams.has("login-email") &&
        !url.searchParams.has("login-password")
      );
    });
  });

  for (const [route, title] of globalProductRoutes) {
    test(`shell de produto ${route}`, async ({ page }) => {
      await expectDocumentFoundation(page, route);
      await expect(
        page.getByRole("heading", { level: 1, name: title }),
      ).toBeVisible();
      await expect(
        page.getByRole("navigation", { name: "Navegação principal" }),
      ).toBeVisible();
    });
  }

  test("logout global pede confirmação antes de agir", async ({ page }) => {
    await page.goto("/espacos");
    await page.getByRole("button", { name: "Abrir menu da conta" }).click();

    await page.getByRole("menuitem", { name: "Sair de todos os dispositivos" }).click();
    const confirmation = page.getByRole("alertdialog", { name: "Encerrar sessão em todos os dispositivos?" });
    await expect(confirmation).toBeVisible();
    await expect(confirmation).toContainText("Será necessário entrar novamente");

    await confirmation.getByRole("button", { name: "Cancelar" }).click();
    await expect(confirmation).not.toBeVisible();
  });

  test("rotas do Espaço usam dados persistidos", async ({ page }) => {
    const id = await existingSpaceId(page);
    const routes = [[`/espacos/${id}`, "Espaço E2E Fluxivo"], [`/espacos/${id}/orcamento`, "Orçamento"], [`/espacos/${id}/movimentacoes`, "Movimentações"], [`/espacos/${id}/participantes`, "Participantes"], [`/espacos/${id}/historico`, "Histórico"], [`/espacos/${id}/configuracoes`, "Configurações"]] as const;
    for (const [route, title] of routes) {
      await expectDocumentFoundation(page, route);
      await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    }
  });

  test("landing anônima navega para o login", async ({ anonymousPage }) => {
    await anonymousPage.goto("/");
    const loginLink = anonymousPage.locator('a[href="/login"]:visible').first();

    await expect(loginLink).toBeVisible();
    await loginLink.click();
    await expect(anonymousPage).toHaveURL(/\/login$/);
  });

  test("landing redireciona a sessão autenticada para Meus Espaços", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/espacos$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Meus Espaços" }),
    ).toBeVisible();
  });

  test("navegação do Espaço preserva seu identificador", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const id = await existingSpaceId(page);
    await page.goto(`/espacos/${id}`);
    const budgetLink = page
      .locator(`a[href="/espacos/${id}/orcamento"]:visible`)
      .first();

    await expect(budgetLink).toBeVisible();
    await budgetLink.click();
    await expect(page).toHaveURL(new RegExp(`/espacos/${id}/orcamento$`));
    await expect(
      page.getByRole("heading", { level: 1, name: "Orçamento" }),
    ).toBeVisible();
  });

  test("navegação móvel mantém ações primárias e abre rotas secundárias", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    const id = await existingSpaceId(page);
    await page.goto(`/espacos/${id}`);

    const mobileNavigation = page.getByRole("navigation", {
      name: "Navegação móvel",
    });
    await expect(mobileNavigation).toBeVisible();
    await expect(
      mobileNavigation.getByRole("link", { name: "Visão" }),
    ).toBeVisible();
    await expect(
      mobileNavigation.getByRole("link", { name: "Orçamento" }),
    ).toBeVisible();
    await expect(
      mobileNavigation.getByRole("link", { name: "Movimentações" }),
    ).toBeVisible();

    await mobileNavigation.getByRole("button", { name: "Menu" }).click();
    const sheet = page.getByRole("dialog", { name: "Menu do Fluxivo" });
    await expect(sheet).toBeVisible();
    await expect(
      sheet.getByRole("link", { name: "Participantes" }),
    ).toBeVisible();
    await expect(
      sheet.getByRole("link", { name: "Histórico" }),
    ).toBeVisible();
    await expect(
      sheet.getByRole("link", { name: "Configurações" }),
    ).toBeVisible();
  });

  test("exibe Espaços persistidos e acesso à criação", async ({ page }) => {
    await page.goto("/espacos");
    await expect(
      page.getByRole("heading", { name: "Espaços ativos" }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Novo Espaço" })).toBeVisible();
    await expect(page.getByText("Espaço E2E Fluxivo", { exact: true })).toBeVisible();
  });

  test("valida a meta no navegador antes de enviar o formulário", async ({ page }) => {
    await page.goto("/espacos/novo");
    const targetAmount = page.getByLabel("Meta total", { exact: true });

    await targetAmount.fill("abc");
    expect(await targetAmount.evaluate((element) => (element as HTMLInputElement).validity.valid)).toBe(false);

    await targetAmount.fill("35.000,00");
    expect(await targetAmount.evaluate((element) => (element as HTMLInputElement).validity.valid)).toBe(true);
  });

  test("formulário de Espaço mostra somente informações acionáveis", async ({ page }) => {
    await page.goto("/espacos/novo");

    await expect(page.getByRole("heading", { name: "O que será preparado" })).toHaveCount(0);
    for (const text of [
      "Um objetivo em Planejamento",
      "Você como primeiro Responsável",
      "Isolamento por RLS",
      "Auditoria desde a criação",
    ]) {
      await expect(page.getByText(text, { exact: true })).toHaveCount(0);
    }
    await expect(page.getByRole("heading", { level: 1, name: "Criar novo Espaço" })).toBeVisible();
    await expect(page.locator("form")).toBeVisible();
  });

  test("a ação Configurações permanece legível sem hover", async ({ page }) => {
    const id = await existingSpaceId(page);
    await page.goto(`/espacos/${id}`);

    const settingsLink = page.locator("main").getByRole("link", { name: "Configurações" });
    await expect(settingsLink).toBeVisible();
    const colors = await settingsLink.evaluate((element) => {
      const style = getComputedStyle(element);
      return { color: style.color, backgroundColor: style.backgroundColor };
    });

    expect(colors.backgroundColor).toBe("rgb(255, 255, 255)");
    expect(colors.color).not.toBe("rgb(255, 255, 255)");
  });

  test("visão geral não consulta anexos que não exibe", async ({ page }) => {
    const id = await existingSpaceId(page);
    const attachmentRequests: string[] = [];
    page.on("request", (request) => {
      if (new URL(request.url()).pathname.endsWith("/attachments")) attachmentRequests.push(request.url());
    });

    await page.goto(`/espacos/${id}`);
    await expect(page.getByText("Visão geral do grupo", { exact: true })).toBeVisible();

    expect(attachmentRequests).toEqual([]);
  });

  test("responde com 404 para uma rota inexistente", async ({ page }) => {
    const response = await page.goto("/rota-inexistente-fase-1");

    expect(response?.status()).toBe(404);
    await expect(page.locator("main")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("exibe um estado não indexável para um Espaço inexistente", async ({ page }) => {
    const response = await page.goto("/espacos/nao-existe");

    expect(response?.status()).toBeLessThan(400);
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Espaço não encontrado",
      }),
    ).toBeVisible();
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute(
      "content",
      /noindex/,
    );
  });
});

test.describe("execução exclusivamente web", () => {
  test("não publica manifesto instalável nem fallback offline", async ({
    request,
  }) => {
    expect((await request.get("/manifest.webmanifest")).status()).toBe(404);
    expect((await request.get("/offline.html")).status()).toBe(404);

    const cleanupWorker = await request.get("/sw.js");
    expect(cleanupWorker.ok()).toBe(true);
    expect(await cleanupWorker.text()).toContain(
      "self.registration.unregister()",
    );
  });
});

test.describe("responsividade sem rolagem horizontal", () => {
  const viewports = [
    { width: 320, height: 800 },
    { width: 360, height: 800 },
    { width: 768, height: 900 },
    { width: 1024, height: 900 },
    { width: 1440, height: 900 },
  ] as const;

  for (const viewport of viewports) {
    test(`${viewport.width}px`, async ({ anonymousPage, page }) => {
      await page.setViewportSize(viewport);
      await anonymousPage.setViewportSize(viewport);

      await expectDocumentFoundation(anonymousPage, "/");
      await expectNoHorizontalOverflow(anonymousPage);

      const id = await existingSpaceId(page);
      for (const route of ["/espacos", "/espacos/novo", `/espacos/${id}`] as const) {
        await expectDocumentFoundation(page, route);
        await expectNoHorizontalOverflow(page);
      }

      if (viewport.width === 360) {
        await expect(
          page.getByRole("navigation", { name: "Navegação móvel" }),
        ).toBeVisible();
      }

      if (viewport.width === 768) {
        await expect(
          page.getByRole("button", { name: "Abrir navegação principal" }),
        ).toBeVisible();
      }

      if (viewport.width >= 1024) {
        await expect(
          page.getByRole("navigation", { name: "Navegação principal" }),
        ).toBeVisible();
      }
    });
  }
});
