import { afterEach, describe, expect, it, vi } from "vitest";

import {
  createAuthCallbackUrl,
  createAuthSwitchPath,
  getTrustedAppOrigin,
  sanitizePostAuthPath,
} from "@/lib/auth/redirects";

const FALLBACK_PATH = "/espacos";
const SECURE_INVITATION_TOKEN = "AbC123_-xyZ98765Qwer";
const MAXIMUM_LENGTH_INVITATION_TOKEN = "a".repeat(256);

describe("sanitizePostAuthPath", () => {
  it.each([null, undefined, "", "   "])(
    "usa /espacos quando o destino esta ausente (%s)",
    (value) => {
      expect(sanitizePostAuthPath(value)).toBe(FALLBACK_PATH);
    },
  );

  it.each([
    "/espacos",
    "/espacos/novo",
    "/espacos/01948f4c-6f92-7f42-87c9-16cbf2d6f76f",
    "/espacos/01948f4c-6f92-7f42-87c9-16cbf2d6f76f/movimentacoes",
    "/perfil",
    "/notificacoes",
    "/recuperar-senha",
    `/convites/${SECURE_INVITATION_TOKEN}`,
    `/convites/${MAXIMUM_LENGTH_INVITATION_TOKEN}`,
  ])("mantem o destino interno permitido %s", (path) => {
    expect(sanitizePostAuthPath(path)).toBe(path);
  });

  it.each([
    "/espacos?ordem=recentes&pagina=2",
    "/perfil?aba=seguranca",
    "/notificacoes?filtro=nao-lidas",
    "/recuperar-senha?modo=redefinir",
    `/convites/${SECURE_INVITATION_TOKEN}?origem=email&utm_source=convite`,
  ])("preserva uma query string valida em %s", (path) => {
    expect(sanitizePostAuthPath(path)).toBe(path);
  });

  it.each([
    "https://evil.example/espacos",
    "http://evil.example/espacos",
    "javascript:alert(1)",
    "data:text/html,malicioso",
    "//evil.example/espacos",
    "///evil.example/espacos",
    "https://fluxivo.local@evil.example/espacos",
    "//usuario:senha@evil.example/espacos",
  ])("rejeita URL externa, relativa a protocolo ou com credenciais: %s", (path) => {
    expect(sanitizePostAuthPath(path)).toBe(FALLBACK_PATH);
  });

  it.each([
    "\\\\evil.example\\espacos",
    "/\\evil.example/espacos",
    "/espacos\\movimentacoes",
    "/espacos/%5cmovimentacoes",
    "/%5cevil.example/espacos",
    "/espacos/%2f%2fevil.example",
  ])("rejeita barras invertidas ou separadores codificados: %s", (path) => {
    expect(sanitizePostAuthPath(path)).toBe(FALLBACK_PATH);
  });

  it.each([
    "/",
    "/login",
    "/cadastro",
    "/redefinir-senha",
    "/admin",
    "/api/espacos",
    "/espacos-malicioso",
    "/perfil/administracao",
    "/notificacoes/todas",
    "/recuperar-senha/confirmar",
    "/ESPACOS",
  ])("redireciona um caminho fora da allowlist para o fallback: %s", (path) => {
    expect(sanitizePostAuthPath(path)).toBe(FALLBACK_PATH);
  });

  it.each([
    "/espacos/../admin",
    "/espacos/%2e%2e/admin",
    "/espacos/%2E%2E%2Fadmin",
    "/espacos//movimentacoes",
    "/espacos/./movimentacoes",
    "/espacos/%00movimentacoes",
    "/espacos/movimentacoes#segredo",
    "/espacos?filtro=ativas\r\nX-Injected: sim",
  ])("rejeita um caminho ambiguo ou malformado: %s", (path) => {
    expect(sanitizePostAuthPath(path)).toBe(FALLBACK_PATH);
  });

  it.each([
    "/convites/a",
    "/convites/token-curto",
    "/convites/abcdefghijklmnopqrs",
    "/convites/abcdefghijklmnopqrst!",
    "/convites/abcdefghijklmnopqrst/aceitar",
    "/convites/abcdefghijklmnopqrst%2faceitar",
    "/convites/convite com espaco",
    "/convites/convite-com-acentuação-a",
    `/convites/${"a".repeat(257)}`,
  ])("rejeita token de convite curto, inseguro ou com rota adicional: %s", (path) => {
    expect(sanitizePostAuthPath(path)).toBe(FALLBACK_PATH);
  });
});

describe("callback de autenticação", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("codifica somente um destino interno permitido", () => {
    const callback = new URL(createAuthCallbackUrl("https://fluxivo.example", "/perfil?aba=seguranca"));
    expect(callback.origin).toBe("https://fluxivo.example");
    expect(callback.pathname).toBe("/auth/callback");
    expect(callback.searchParams.get("next")).toBe("/perfil?aba=seguranca");
  });

  it("substitui um destino externo pelo fallback", () => {
    const callback = new URL(createAuthCallbackUrl("https://fluxivo.example", "https://evil.example"));
    expect(callback.searchParams.get("next")).toBe("/espacos");
  });

  it("usa exclusivamente a origem HTTPS configurada", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://app.fluxivo.example");
    expect(getTrustedAppOrigin("https://host-injetado.example")).toBe("https://app.fluxivo.example");
  });

  it.each([
    "http://app.fluxivo.example",
    "https://usuario:senha@app.fluxivo.example",
    "https://app.fluxivo.example/subdiretorio",
    "https://app.fluxivo.example?redirect=evil",
  ])("rejeita uma origem configurada insegura ou ambígua: %s", (origin) => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", origin);
    expect(() => getTrustedAppOrigin("https://app.fluxivo.example")).toThrow();
  });
});

describe("alternância entre login e cadastro", () => {
  it("preserva o destino interno com sua query string", () => {
    expect(createAuthSwitchPath("/cadastro", "/perfil?aba=seguranca")).toBe(
      "/cadastro?next=%2Fperfil%3Faba%3Dseguranca",
    );
  });

  it("substitui um destino externo pelo fallback seguro", () => {
    expect(createAuthSwitchPath("/login", "https://evil.example")).toBe("/login?next=%2Fespacos");
  });
});
