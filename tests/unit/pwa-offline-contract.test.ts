import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

const offlinePage = readFileSync(
  resolve(process.cwd(), "public", "offline.html"),
  "utf8",
);
const registrationComponent = readFileSync(
  resolve(
    process.cwd(),
    "src",
    "components",
    "pwa",
    "service-worker-register.tsx",
  ),
  "utf8",
);

describe("contrato de experiência offline", () => {
  it("explica em pt-BR que alterações financeiras não são armazenadas", () => {
    expect(offlinePage).toContain('<html lang="pt-BR">');
    expect(offlinePage).toContain("Você está sem conexão");
    expect(offlinePage).toContain("não são salvos neste dispositivo");
    expect(offlinePage).not.toContain("<form");
  });

  it("expõe estados acessíveis de conexão e atualização", () => {
    expect(registrationComponent).toContain('role="status"');
    expect(registrationComponent).toContain(
      "Uma nova versão do Fluxivo está disponível.",
    );
    expect(registrationComponent).toContain("Atualizar agora");
  });

  it("não usa armazenamento local para rascunhos", () => {
    expect(registrationComponent).not.toMatch(
      /indexedDB|localStorage|sessionStorage/,
    );
  });
});
