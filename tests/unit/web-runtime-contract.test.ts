import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

const layoutSource = readFileSync(
  resolve(process.cwd(), "src", "app", "layout.tsx"),
  "utf8",
);
const cleanupSource = readFileSync(
  resolve(
    process.cwd(),
    "src",
    "components",
    "runtime",
    "legacy-pwa-cleanup.tsx",
  ),
  "utf8",
);
const workerSource = readFileSync(
  resolve(process.cwd(), "public", "sw.js"),
  "utf8",
);
const nextConfigSource = readFileSync(
  resolve(process.cwd(), "next.config.ts"),
  "utf8",
);
const profileSource = readFileSync(
  resolve(
    process.cwd(),
    "src",
    "app",
    "(product)",
    "perfil",
    "page.tsx",
  ),
  "utf8",
);

describe("contrato de execução exclusivamente web", () => {
  it("não publica manifesto nem interface de instalação", () => {
    expect(layoutSource).not.toContain('manifest: "/manifest.webmanifest"');
    expect(profileSource).not.toContain("InstallCard");
    expect(profileSource).not.toContain("Instalar o Fluxivo");
  });

  it("aceita a origem canônica do ambiente de desenvolvimento", () => {
    expect(nextConfigSource).toContain(
      'allowedDevOrigins: ["127.0.0.1"]',
    );
  });

  it("limpa automaticamente workers e caches legados antes da hidratação", () => {
    expect(layoutSource).toContain("<LegacyPwaCleanup />");
    expect(cleanupSource).toContain("getRegistrations");
    expect(cleanupSource).toContain("registration.unregister()");
    expect(cleanupSource).toContain('cacheName.indexOf("fluxivo-static-")');
    expect(cleanupSource).toContain("window.location.reload()");
  });

  it("mantém o endpoint legado como worker autodestrutivo", () => {
    expect(workerSource).toContain("self.registration.unregister()");
    expect(workerSource).not.toContain('addEventListener("fetch"');
    expect(workerSource).not.toContain("offline.html");
  });
});
