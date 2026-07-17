import { mkdir } from "node:fs/promises";
import path from "node:path";

import { expect, test, type Page } from "@playwright/test";

import {
  extractLocalSupabaseVerificationUrl,
  waitForAuthEmail,
} from "./support/mailpit";

const AUTH_STATE_PATH = path.join(
  process.cwd(),
  "playwright",
  ".auth",
  "user.json",
);
const CONFIRMATION_SUBJECT = "Confirme seu e-mail no Fluxivo";
const RECOVERY_SUBJECT = "Redefina sua senha do Fluxivo";
const INITIAL_PASSWORD = "FluxivoE2E9!";
const UPDATED_PASSWORD = "FluxivoNova8!";

function testAccount() {
  const runId = (process.env.FLUXIVO_E2E_RUN_ID ?? "local")
    .toLocaleLowerCase("en-US")
    .replaceAll(/[^a-z0-9-]/gu, "-")
    .slice(0, 64);

  return {
    email: `fluxivo-e2e-${runId}@example.test`,
    name: "Conta E2E Fluxivo",
  };
}

async function fillLogin(page: Page, email: string, password: string) {
  await page.getByLabel("E-mail", { exact: true }).fill(email);
  await page.getByLabel("Senha", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
}

async function openAccountMenuAndLogout(page: Page) {
  await page.getByRole("button", { name: "Abrir menu da conta" }).click();
  await page
    .getByRole("menuitem", { name: "Sair de todos os dispositivos" })
    .click();
}

async function followLocalVerificationUrl(
  page: Page,
  value: string,
  expectedCallbackOrigin: string,
) {
  const target = new URL(value);

  if (
    target.protocol !== "http:" ||
    !["127.0.0.1", "localhost"].includes(target.hostname) ||
    target.pathname !== "/auth/v1/verify"
  ) {
    throw new Error("O E2E aceita somente um link local de verificação do Supabase.");
  }

  const response = await page.request.get(target.toString(), {
    failOnStatusCode: false,
    maxRedirects: 0,
  });

  expect(response.status()).toBe(303);

  const location = response.headers().location;
  if (!location) {
    throw new Error("O Supabase não retornou o callback da verificação.");
  }

  const callback = new URL(location, target);
  expect(callback.origin).toBe(expectedCallbackOrigin);
  expect(callback.pathname).toBe("/auth/callback");

  const callbackResponse = await page.request.get(callback.toString(), {
    failOnStatusCode: false,
    maxRedirects: 0,
  });

  expect([302, 303, 307, 308]).toContain(callbackResponse.status());

  const destinationLocation = callbackResponse.headers().location;
  if (!destinationLocation) {
    throw new Error("O callback não retornou o destino autenticado.");
  }

  const destination = new URL(destinationLocation, callback);
  expect(destination.origin).toBe(expectedCallbackOrigin);

  await gotoLocalIdempotentUrl(page, destination.toString());
}

async function gotoLocalIdempotentUrl(page: Page, value: string) {
  const target = new URL(value);
  const maximumAttempts = 10;

  if (
    target.protocol !== "http:" ||
    !["127.0.0.1", "localhost"].includes(target.hostname)
  ) {
    throw new Error("O retry de navegação aceita somente uma origem HTTP local.");
  }

  for (let attempt = 1; attempt <= maximumAttempts; attempt += 1) {
    try {
      await page.goto(target.toString());
      return;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const retryable =
        (message.includes("net::ERR_CONNECTION_REFUSED") ||
          message.includes("net::ERR_INSUFFICIENT_RESOURCES")) &&
        message.includes(target.origin);

      if (!retryable || attempt === maximumAttempts) throw error;
      await page.waitForTimeout(Math.min(attempt * 250, 1_000));
    }
  }
}

test.setTimeout(360_000);

test("fluxo real de autenticação por e-mail mantém redirects e sessões seguros", async ({
  baseURL,
  browser,
  page,
}) => {
  if (!baseURL) throw new Error("O baseURL do Playwright é obrigatório para o E2E de Auth.");

  const account = testAccount();

  // O servidor de desenvolvimento compila rotas sob demanda neste filesystem.
  // Aquecer o destino evita que o overlay de compilação intercepte o primeiro clique.
  await page.goto("/cadastro");
  await expect(page.getByRole("heading", { name: "Comece pelo cadastro" })).toBeVisible({ timeout: 30_000 });

  await test.step("visitante recebe um next interno e destinos externos são descartados", async () => {
    await page.goto("/espacos?estado=vazio");
    await expect(page).toHaveURL((url) => {
      return (
        url.pathname === "/login" &&
        url.searchParams.get("next") === "/espacos?estado=vazio"
      );
    });

    await page.goto("/login?next=https%3A%2F%2Ffora.example%2Fcaptura");
    await expect(
      page.getByRole("link", { name: "Criar uma conta" }),
    ).toHaveAttribute("href", "/cadastro?next=%2Fespacos");

    await page.goto("/espacos?estado=vazio");
    await page.getByRole("link", { name: "Criar uma conta" }).click();
    await expect(page).toHaveURL((url) => {
      return (
        url.pathname === "/cadastro" &&
        url.searchParams.get("next") === "/espacos?estado=vazio"
      );
    });
  });

  const confirmationRequestedAt = Date.now() - 2_000;

  await test.step("cadastro exige senha forte e solicita confirmação", async () => {
    await page.getByLabel("Nome", { exact: true }).fill(account.name);
    await page.getByLabel("E-mail", { exact: true }).fill(account.email);
    await page.getByLabel("Senha", { exact: true }).fill(INITIAL_PASSWORD);
    await page
      .getByLabel("Confirmar senha", { exact: true })
      .fill(INITIAL_PASSWORD);
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Criar conta" }).click();

    const confirmationStatus = page
      .getByRole("status")
      .filter({ hasText: "Confirme seu e-mail" });

    await expect(confirmationStatus).toContainText("Confirme seu e-mail");
    await expect(confirmationStatus).toContainText(
      "Abra-o neste navegador",
    );
  });

  await test.step("link real do Mailpit confirma a conta no mesmo navegador", async () => {
    const confirmationEmail = await waitForAuthEmail({
      after: confirmationRequestedAt,
      recipient: account.email,
      subject: CONFIRMATION_SUBJECT,
    });
    const confirmationUrl = extractLocalSupabaseVerificationUrl(confirmationEmail);
    const redirectUrl = new URL(
      new URL(confirmationUrl).searchParams.get("redirect_to") ?? "",
    );

    expect(redirectUrl.origin).toBe(baseURL);
    expect(redirectUrl.pathname).toBe("/auth/callback");
    expect(redirectUrl.searchParams.get("next")).toBe(
      "/espacos?estado=vazio",
    );

    await followLocalVerificationUrl(page, confirmationUrl, baseURL);
    await expect(page).toHaveURL((url) => {
      return (
        url.pathname === "/espacos" &&
        url.searchParams.get("estado") === "vazio"
      );
    });
    await expect(
      page.getByRole("heading", { level: 1, name: "Meus Espaços" }),
    ).toBeVisible();
  });

  const isolatedContext = await browser.newContext({
    baseURL,
    locale: "pt-BR",
    storageState: { cookies: [], origins: [] },
    timezoneId: "America/Sao_Paulo",
  });
  const isolatedPage = await isolatedContext.newPage();

  try {
    await test.step("uma segunda sessão começa isolada e faz login por senha", async () => {
      await isolatedPage.goto("/espacos?estado=vazio");
      await expect(isolatedPage).toHaveURL((url) => {
        return (
          url.pathname === "/login" &&
          url.searchParams.get("next") === "/espacos?estado=vazio"
        );
      });

      await fillLogin(isolatedPage, account.email, INITIAL_PASSWORD);
      await expect(isolatedPage).toHaveURL((url) => {
        return (
          url.pathname === "/espacos" &&
          url.searchParams.get("estado") === "vazio"
        );
      });
      await expect(
        isolatedPage.getByRole("heading", { level: 1, name: "Meus Espaços" }),
      ).toBeVisible();
    });

    await test.step("logout usa escopo global e remove a sessão atual", async () => {
      const logoutRequest = isolatedPage.waitForRequest((request) => {
        const url = new URL(request.url());
        return request.method() === "POST" && url.pathname === "/auth/v1/logout";
      });

      await openAccountMenuAndLogout(isolatedPage);

      expect(new URL((await logoutRequest).url()).searchParams.get("scope")).toBe(
        "global",
      );
      await expect(isolatedPage).toHaveURL((url) => {
        return (
          url.pathname === "/login" &&
          url.searchParams.get("status") === "sessao-encerrada"
        );
      });
      await expect(isolatedPage.getByText("Sessão encerrada")).toBeVisible();
    });

    const recoveryRequestedAt = Date.now() - 2_000;

    await test.step("recuperação envia um link real para o Mailpit", async () => {
      await isolatedPage
        .getByRole("link", { name: "Esqueci minha senha" })
        .click();
      await expect(
        isolatedPage.getByRole("heading", { level: 1, name: "Recupere seu acesso" }),
      ).toBeVisible();
      await isolatedPage
        .getByLabel("E-mail", { exact: true })
        .fill(account.email);
      await isolatedPage
        .getByRole("button", { name: "Enviar instruções" })
        .click();
      await expect(isolatedPage.getByRole("status")).toContainText(
        "Verifique seu e-mail",
      );
    });

    await test.step("link de recuperação redefine a senha no mesmo navegador", async () => {
      const recoveryEmail = await waitForAuthEmail({
        after: recoveryRequestedAt,
        recipient: account.email,
        subject: RECOVERY_SUBJECT,
      });
      const recoveryUrl = extractLocalSupabaseVerificationUrl(recoveryEmail);
      const redirectUrl = new URL(
        new URL(recoveryUrl).searchParams.get("redirect_to") ?? "",
      );

      expect(redirectUrl.origin).toBe(baseURL);
      expect(redirectUrl.pathname).toBe("/auth/callback");
      expect(redirectUrl.searchParams.get("next")).toBe(
        "/recuperar-senha?modo=redefinir",
      );

      await followLocalVerificationUrl(isolatedPage, recoveryUrl, baseURL);
      await expect(isolatedPage).toHaveURL((url) => {
        return (
          url.pathname === "/recuperar-senha" &&
          url.searchParams.get("modo") === "redefinir"
        );
      });
      await isolatedPage
        .getByLabel("Nova senha", { exact: true })
        .fill(UPDATED_PASSWORD);
      await isolatedPage
        .getByLabel("Confirmar senha", { exact: true })
        .fill(UPDATED_PASSWORD);
      const resetSignOutResponse = isolatedPage.waitForResponse((response) =>
        response.request().method() === "POST" && new URL(response.url()).pathname === "/auth/signout",
      );
      await isolatedPage
        .getByRole("button", { name: "Definir nova senha" })
        .click();

      expect((await resetSignOutResponse).status()).toBe(200);
      const remainingAuthCookies = (await isolatedContext.cookies())
        .map(({ name }) => name)
        .filter((name) => name.startsWith("sb-") && name.includes("auth-token"));
      expect(remainingAuthCookies, `Cookies de Auth remanescentes: ${remainingAuthCookies.join(", ")}`).toEqual([]);

      await expect(isolatedPage).toHaveURL((url) => {
        return (
          url.pathname === "/login" &&
          url.searchParams.get("status") === "senha-atualizada"
        );
      });
      await expect(isolatedPage.getByText("Senha atualizada")).toBeVisible();
    });

    await test.step("a nova senha abre a área protegida e persiste o estado E2E", async () => {
      await fillLogin(isolatedPage, account.email, UPDATED_PASSWORD);
      await expect(isolatedPage).toHaveURL((url) => url.pathname === "/espacos");
      await expect(
        isolatedPage.getByRole("heading", { level: 1, name: "Meus Espaços" }),
      ).toBeVisible();

      await isolatedPage.goto("/espacos/novo");
      await isolatedPage.getByLabel("Nome do Espaço").fill("Espaço E2E Fluxivo");
      await isolatedPage.getByLabel("Meta total").fill("25.000,00");
      await isolatedPage.getByRole("button", { name: "Criar Espaço" }).click();
      await expect(isolatedPage).toHaveURL(/\/espacos\/[0-9a-f-]+\?sucesso=/, { timeout: 30_000 });
      await expect(isolatedPage.getByRole("heading", { level: 1, name: "Espaço E2E Fluxivo" })).toBeVisible();

      await mkdir(path.dirname(AUTH_STATE_PATH), { recursive: true });
      await isolatedContext.storageState({ path: AUTH_STATE_PATH });
    });
  } finally {
    await isolatedContext.close();
  }
});
