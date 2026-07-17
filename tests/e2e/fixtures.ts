import {
  expect,
  test as base,
  type BrowserContext,
  type Page,
} from "@playwright/test";

type FluxivoFixtures = {
  anonymousPage: Page;
};

export const test = base.extend<FluxivoFixtures>({
  anonymousPage: async ({ browser, baseURL }, provide) => {
    let context: BrowserContext | undefined;

    try {
      context = await browser.newContext({
        baseURL,
        locale: "pt-BR",
        storageState: { cookies: [], origins: [] },
        timezoneId: "America/Sao_Paulo",
      });
      await provide(await context.newPage());
    } finally {
      await context?.close();
    }
  },
});

export { expect };
