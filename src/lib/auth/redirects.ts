const DEFAULT_POST_AUTH_PATH = "/espacos";

const allowedPathPatterns = [
  /^\/espacos$/,
  /^\/espacos\/novo$/,
  /^\/espacos\/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}(?:\/(?:orcamento|movimentacoes|participantes|historico|configuracoes))?$/i,
  /^\/(?:perfil|notificacoes|recuperar-senha)$/,
  /^\/convites\/[A-Za-z0-9_-]{20,256}$/,
] as const;

export function sanitizePostAuthPath(value: string | null | undefined): string {
  if (
    !value ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    value.includes("#") ||
    /[\u0000-\u0020\u007f]/.test(value)
  ) {
    return DEFAULT_POST_AUTH_PATH;
  }

  let candidate: URL;

  try {
    candidate = new URL(value, "https://fluxivo.local");
  } catch {
    return DEFAULT_POST_AUTH_PATH;
  }

  if (candidate.origin !== "https://fluxivo.local" || !allowedPathPatterns.some((pattern) => pattern.test(candidate.pathname))) {
    return DEFAULT_POST_AUTH_PATH;
  }

  return `${candidate.pathname}${candidate.search}`;
}

export function createAuthCallbackUrl(origin: string, nextPath: string): string {
  const callback = new URL("/auth/callback", origin);
  callback.searchParams.set("next", sanitizePostAuthPath(nextPath));
  return callback.toString();
}

export function createAuthSwitchPath(target: "/login" | "/cadastro", nextPath: string): string {
  const params = new URLSearchParams({ next: sanitizePostAuthPath(nextPath) });
  return `${target}?${params.toString()}`;
}

export function getTrustedAppOrigin(requestOrigin: string): string {
  const configuredOrigin = process.env.NEXT_PUBLIC_APP_URL;

  if (configuredOrigin) {
    const parsed = new URL(configuredOrigin);
    const localDevelopment = parsed.protocol === "http:" && ["localhost", "127.0.0.1"].includes(parsed.hostname);

    if (
      (parsed.protocol !== "https:" && !localDevelopment) ||
      parsed.username ||
      parsed.password ||
      parsed.pathname !== "/" ||
      parsed.search ||
      parsed.hash
    ) {
      throw new Error("NEXT_PUBLIC_APP_URL deve ser uma origem HTTPS sem caminho, credenciais, query ou fragmento.");
    }

    return parsed.origin;
  }

  const requestUrl = new URL(requestOrigin);
  const localDevelopment = requestUrl.protocol === "http:" && ["localhost", "127.0.0.1"].includes(requestUrl.hostname);

  if (process.env.NODE_ENV === "development" && localDevelopment) {
    return requestUrl.origin;
  }

  throw new Error("NEXT_PUBLIC_APP_URL é obrigatória para callbacks de autenticação.");
}
