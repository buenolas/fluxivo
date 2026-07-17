import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

import { expect, test } from "./fixtures";

const publicAuditedRoutes = ["/", "/login"] as const;
const productAuditedRoutes = ["/espacos"] as const;

test.setTimeout(180_000);

async function existingSpaceId(page: Page) {
  await page.goto("/espacos");
  const href = await page.locator('a[href^="/espacos/"]').filter({ hasText: "Abrir Espaço" }).first().getAttribute("href");
  const id = href?.match(/^\/espacos\/([0-9a-f-]+)$/)?.[1];
  expect(id).toBeTruthy();
  return id!;
}

async function auditPage(page: Page) {
  return new AxeBuilder({ page })
    .withTags([
      "wcag2a",
      "wcag2aa",
      "wcag21a",
      "wcag21aa",
      "wcag22a",
      "wcag22aa",
    ])
    .analyze();
}

test.describe("acessibilidade fundamental WCAG A/AA", () => {
  for (const route of publicAuditedRoutes) {
    test(`axe não encontra violações na rota pública ${route}`, async ({
      anonymousPage,
    }, testInfo) => {
      await anonymousPage.goto(route);
      await expect(anonymousPage.locator("main")).toBeVisible();

      const results = await auditPage(anonymousPage);

      await testInfo.attach("axe-results.json", {
        body: JSON.stringify(results, null, 2),
        contentType: "application/json",
      });

      expect(
        results.violations,
        results.violations
          .map((violation) => `${violation.id}: ${violation.help}`)
          .join("\n"),
      ).toEqual([]);
    });
  }

  test("axe não encontra violações no Espaço persistido", async ({ page }, testInfo) => {
    const id = await existingSpaceId(page);
    await page.goto(`/espacos/${id}`);
    const results = await auditPage(page);
    await testInfo.attach("axe-space-results.json", { body: JSON.stringify(results, null, 2), contentType: "application/json" });
    expect(results.violations, results.violations.map((violation) => `${violation.id}: ${violation.help}`).join("\n")).toEqual([]);
  });

  for (const route of productAuditedRoutes) {
    test(`axe não encontra violações na rota autenticada ${route}`, async ({
      page,
    }, testInfo) => {
      await page.goto(route);
      await expect(page.locator('main[data-state="loading"]')).toHaveCount(0);
      await expect(page.locator("main")).toHaveCount(1);
      await expect(page.locator("main")).toBeVisible();

      const results = await auditPage(page);

      await testInfo.attach("axe-results.json", {
        body: JSON.stringify(results, null, 2),
        contentType: "application/json",
      });

      expect(
        results.violations,
        results.violations
          .map((violation) => `${violation.id}: ${violation.help}`)
          .join("\n"),
      ).toEqual([]);
    });
  }

  test("menu móvel aberto permanece sem violações A/AA", async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width: 360, height: 800 });
    const id = await existingSpaceId(page);
    await page.goto(`/espacos/${id}`);
    await page
      .getByRole("navigation", { name: "Navegação móvel" })
      .getByRole("button", { name: "Menu" })
      .click();
    await expect(
      page.getByRole("dialog", { name: "Menu do Fluxivo" }),
    ).toBeVisible();

    const results = await auditPage(page);

    await testInfo.attach("axe-mobile-menu-results.json", {
      body: JSON.stringify(results, null, 2),
      contentType: "application/json",
    });
    expect(
      results.violations,
      results.violations
        .map((violation) => `${violation.id}: ${violation.help}`)
        .join("\n"),
    ).toEqual([]);
  });

  test("skip link é o primeiro foco e alcança o conteúdo", async ({
    anonymousPage,
  }) => {
    await anonymousPage.goto("/");
    await anonymousPage.keyboard.press("Tab");

    const skipLink = anonymousPage.locator('a[href="#conteudo-principal"]');
    await expect(skipLink).toBeFocused();
    await expect(skipLink).toBeVisible();
    await expect(skipLink).toBeInViewport();

    const focusIsVisible = await skipLink.evaluate((element) => {
      const styles = window.getComputedStyle(element);
      const outlineIsVisible =
        styles.outlineStyle !== "none" && Number.parseFloat(styles.outlineWidth) > 0;
      const ringIsVisible = styles.boxShadow !== "none";
      return outlineIsVisible || ringIsVisible;
    });
    expect(focusIsVisible).toBe(true);

    await anonymousPage.keyboard.press("Enter");
    await expect(anonymousPage).toHaveURL(/#conteudo-principal$/);
    await expect(anonymousPage.locator("#conteudo-principal")).toBeVisible();
  });

  test("ação de login funciona somente com teclado", async ({
    anonymousPage,
  }) => {
    await anonymousPage.goto("/");
    const loginLink = anonymousPage.locator('a[href="/login"]:visible').first();

    await loginLink.focus();
    await expect(loginLink).toBeFocused();
    await anonymousPage.keyboard.press("Enter");
    await expect(anonymousPage).toHaveURL(/\/login$/);
  });
});
