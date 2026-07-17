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

test.describe("PWA inicial", () => {
  test("publica manifest instalável e os quatro ícones obrigatórios", async ({
    request,
  }) => {
    const response = await request.get("/manifest.webmanifest");

    expect(response.ok()).toBe(true);
    const manifest = (await response.json()) as {
      name?: string;
      short_name?: string;
      display?: string;
      start_url?: string;
      icons?: Array<{ src: string; sizes?: string; purpose?: string }>;
    };

    expect(manifest.name).toContain("Fluxivo");
    expect(manifest.short_name).toBe("Fluxivo");
    expect(manifest.display).toBe("standalone");
    expect(manifest.start_url).toBe("/");

    const expectedIcons = [
      ["/brand/icons/pwa-192.png", "192x192", "any"],
      ["/brand/icons/pwa-512.png", "512x512", "any"],
      ["/brand/icons/pwa-maskable-192.png", "192x192", "maskable"],
      ["/brand/icons/pwa-maskable-512.png", "512x512", "maskable"],
    ] as const;

    for (const [src, sizes, purpose] of expectedIcons) {
      expect(manifest.icons).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ src, sizes, purpose }),
        ]),
      );
      expect((await request.get(src)).ok()).toBe(true);
    }
  });

  test("publica service worker e fallback offline", async ({ request }) => {
    expect((await request.get("/sw.js")).ok()).toBe(true);
    expect((await request.get("/offline.html")).ok()).toBe(true);
  });
});

test.describe("responsividade sem rolagem horizontal", () => {
  const viewports = [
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
      for (const route of ["/espacos", `/espacos/${id}`] as const) {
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
