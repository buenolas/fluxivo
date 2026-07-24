import { defineConfig, devices } from "@playwright/test";
import { randomUUID } from "node:crypto";
import path from "node:path";

const baseURL = process.env.FLUXIVO_E2E_BASE_URL ?? "http://127.0.0.1:3100";
const port = Number(new URL(baseURL).port || (baseURL.startsWith("https:") ? 443 : 80));
const authStatePath = path.join(process.cwd(), "playwright", ".auth", "user.json");
const e2eRunId = process.env.FLUXIVO_E2E_RUN_ID ?? randomUUID();

process.env.FLUXIVO_E2E_RUN_ID = e2eRunId;

const serverCommand = process.env.CI
  ? `npm run start -- --hostname 127.0.0.1 --port ${port}`
  : `npm run dev -- --hostname 127.0.0.1 --port ${port}`;

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 180_000,
  expect: {
    timeout: 30_000,
  },
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI
    ? [["line"], ["html", { open: "never" }]]
    : [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "on-first-retry",
  },
  projects: [
    {
      name: "auth-setup",
      testMatch: /auth\.setup\.ts/,
      retries: 0,
      use: {
        ...devices["Desktop Chrome"],
        trace: "retain-on-failure",
        video: "retain-on-failure",
      },
    },
    {
      name: "chromium",
      dependencies: ["auth-setup"],
      testIgnore: /auth\.setup\.ts/,
      use: {
        ...devices["Desktop Chrome"],
        storageState: authStatePath,
      },
    },
  ],
  webServer: {
    command: serverCommand,
    env: {
      ...process.env,
      NEXT_PUBLIC_APP_URL: baseURL,
    },
    url: baseURL,
    // A reutilização silenciosa de um Next antigo mascarou alterações e criou
    // medições inconsistentes durante a auditoria. Só reutilize quando isso
    // for explicitamente solicitado pelo executor.
    reuseExistingServer: process.env.FLUXIVO_REUSE_SERVER === "true",
    timeout: 120_000,
    stdout: "ignore",
    stderr: "pipe",
  },
});
